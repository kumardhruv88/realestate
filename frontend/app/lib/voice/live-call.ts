'use client';

import { GoogleGenAI, type LiveServerMessage, type Session } from '@google/genai';
import { mergeRequirements, runAgentTool } from './agent-tools';
import { checkAgentLine, classifyCaller, redactContacts } from './safety';
import { INPUT_SAMPLE_RATE, OUTPUT_SAMPLE_RATE, arrayBufferToBase64, base64ToFloat32 } from './audio-utils';
import type { CallState, HandoffRequest, LeadRequirements, OpeningLanguage, ToolInvocation, TranscriptTurn } from './types';

export interface LiveCallEvents {
  onState?: (state: CallState) => void;
  onTranscript?: (turns: TranscriptTurn[]) => void;
  onRequirements?: (req: LeadRequirements) => void;
  onToolCall?: (call: ToolInvocation) => void;
  /** Listings Elena is talking about, for the property cards. */
  onProperties?: (ids: string[], atMs: number) => void;
  onLevel?: (mic: number, agent: number) => void;
  onError?: (message: string) => void;
  onEnded?: (reason: string) => void;
  onLog?: (line: string) => void;
}

export interface LiveCallOptions {
  voice?: string;
  openingLanguage?: OpeningLanguage;
  customerName?: string;
  scenarioOverride?: string;
  resumeHandle?: string;
  skipModels?: string[];
}

interface TokenResponse {
  token: string;
  model: string;
  voice: string;
}

const MAX_RECONNECTS = 3;
/** Hard cap on a call: long sessions are where tokens go. */
const MAX_CALL_MS = 10 * 60 * 1000;
/** Caller silent this long → she checks they're there; twice as long → she closes. */
const IDLE_PROMPT_MS = 60 * 1000;
const IDLE_CLOSE_MS = 120 * 1000;
/** Abuse strikes before she ends the call. */
const MAX_ABUSE_STRIKES = 3;
/** Mic RMS that counts as speech, and how long it must last before the caller bubble opens. */
const SPEECH_RMS = 0.03;
const SPEECH_HOLD_MS = 180;
const MAX_TOTAL_RECONNECTS = 8;

let turnSeq = 0;
const nextId = () => `t${++turnSeq}_${Math.random().toString(36).slice(2, 7)}`;

// CJK, Hangul, Cyrillic, Arabic, Thai, and Indic scripts other than Devanagari (Bengali…Malayalam):
// transcription is pinned to hi-IN/en-IN, so these are ASR drift (e.g. "3 BHK" rendered in Telugu).
const FOREIGN_SCRIPT = /[\u0980-\u0D7F぀-ヿ㐀-䶿一-鿿豈-﫿가-힯Ѐ-ӿ؀-ۿ฀-๿]/;

/** True when a transcription fragment is mostly a script nobody on the call speaks (ASR noise). */
export function isHallucinatedScript(text: string): boolean {
  let foreign = 0;
  let letters = 0;
  for (const ch of text.trim()) {
    if (/\s|\p{P}|\p{N}/u.test(ch)) continue;
    letters++;
    if (FOREIGN_SCRIPT.test(ch)) foreign++;
  }
  return letters > 0 && foreign / letters > 0.5;
}

/**
 * Owns one voice conversation: mic capture, the Live API socket, tool
 * execution, transcript assembly and reconnection. React only subscribes.
 */
export class LiveCall {
  private session?: Session;
  private events: LiveCallEvents;

  private micContext?: AudioContext;
  private playContext?: AudioContext;
  private recorderNode?: AudioWorkletNode;
  private playerNode?: AudioWorkletNode;
  private micStream?: MediaStream;
  private micSource?: MediaStreamAudioSourceNode;

  private startedAt = 0;
  private state: CallState = 'idle';
  private closed = false;
  private muted = false;

  private turns: TranscriptTurn[] = [];
  private openCustomerTurn?: TranscriptTurn;
  private openAgentTurn?: TranscriptTurn;

  private requirements: LeadRequirements = {};
  private toolCalls: ToolInvocation[] = [];
  private shownIds: string[] = [];
  private handoff?: HandoffRequest;
  private outcome?: string;

  private micLevel = 0;
  private agentLevel = 0;
  private levelRaf?: number;

  // Hang up after end_call only once she has actually stopped speaking.
  private playerBusy = false;
  private pendingEnd?: { reason: string; sawTurnComplete: boolean };
  private endCallTimer?: ReturnType<typeof setTimeout>;
  private endGraceTimer?: ReturnType<typeof setTimeout>;

  // Guardrails and limits
  private flaggedTurns = new Set<string>();
  /** Turns where the caller read out an ID/OTP/bank detail: kept redacted as more text streams in. */
  private sensitiveTurns = new Set<string>();
  private abuseStrikes = 0;
  private safetyEvents: { kind: string; at: number; text: string }[] = [];
  private lastCallerAt = 0;
  private speechSince = 0;
  private idlePrompted = false;
  private wrapUpSent = false;
  private watchdog?: ReturnType<typeof setInterval>;
  private forceEndTimer?: ReturnType<typeof setTimeout>;

  // Telemetry
  private awaitingFirstAudioSince?: number;
  private ttfa: number[] = [];
  private bargeIns = 0;
  private toolTimings: { name: string; ms: number }[] = [];
  private tokens = { prompt: 0, response: 0, total: 0 };

  private resumeHandle?: string;
  /** Models whose sessions the server refused (quota / not found) during this call. */
  private skipModels = new Set<string>();
  private currentModel?: string;
  private reconnectAttempts = 0;
  private totalReconnects = 0;
  private options: LiveCallOptions = {};

  constructor(events: LiveCallEvents = {}) {
    this.events = events;
  }

  get elapsedMs() {
    return this.startedAt ? Date.now() - this.startedAt : 0;
  }
  get lead() {
    return this.requirements;
  }
  get callOutcome() {
    return this.outcome;
  }
  getHandoff() {
    return this.handoff;
  }
  /** Listings shown during the call, so the fact-check knows what she was talking about. */
  get shownPropertyIds() {
    return [...this.shownIds];
  }
  /** Guardrail hits on this call, for the lead record. */
  get safety() {
    return { abuseStrikes: this.abuseStrikes, events: [...this.safetyEvents] };
  }
  /** Latency, barge-ins, tool timings and token usage for this call. */
  get telemetry() {
    const sorted = [...this.ttfa].sort((a, b) => a - b);
    const pct = (q: number) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] : undefined);
    return {
      turns: sorted.length,
      medianTtfaMs: pct(0.5),
      p95TtfaMs: pct(0.95),
      bargeIns: this.bargeIns,
      reconnects: this.totalReconnects,
      tools: [...this.toolTimings],
      tokens: { ...this.tokens },
      model: this.currentModel,
    };
  }

  async start(options: LiveCallOptions = {}) {
    if (this.state !== 'idle' && this.state !== 'ended' && this.state !== 'error') return;
    this.closed = false;
    this.options = options;
    this.reconnectAttempts = 0;
    this.resumeHandle = undefined;
    this.skipModels.clear();
    this.flaggedTurns.clear();
    this.sensitiveTurns.clear();
    this.abuseStrikes = 0;
    this.safetyEvents = [];
    this.idlePrompted = false;
    this.wrapUpSent = false;
    this.ttfa = [];
    this.bargeIns = 0;
    this.toolTimings = [];
    this.tokens = { prompt: 0, response: 0, total: 0 };
    this.setState('connecting');
    this.startedAt = Date.now();

    try {
      // Microphone first: if permission is denied, fail before Elena greets an empty room.
      await this.setupAudio();
      this.log('Mic capturing at 16 kHz · playback ready at 24 kHz');
      await this.connect();
      this.startLevelPump();
      this.lastCallerAt = Date.now();
      this.watchdog = setInterval(() => this.checkLimits(), 2000);
    } catch (err) {
      this.fail(err instanceof Error ? err.message : String(err));
    }
  }

  /** The typed fallback. Typing over her is a barge-in. */
  sendText(text: string) {
    if (!this.session || this.closed) return;
    this.playerNode?.port.postMessage({ type: 'flush' });
    this.session.sendRealtimeInput({ text });
    this.turns.push({ id: nextId(), role: 'customer', text, at: this.elapsedMs });
    this.emitTranscript();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.recorderNode?.port.postMessage({ type: 'mute', value: muted });
  }

  stop(reason = 'user_hangup') {
    this.finish(reason);
  }

  /* ---------------------------- connection ---------------------------- */

  private async fetchToken(options: LiveCallOptions): Promise<TokenResponse> {
    const res = await fetch('/api/live-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || `Token request failed (${res.status})`);
    return body as TokenResponse;
  }

  private async connect() {
    const isResume = this.reconnectAttempts > 0;
    // Tokens are single-use with the config locked in, so a reconnect mints a
    // fresh one that carries the resumption handle.
    const skipModels = [...this.skipModels];
    const cfg = await this.fetchToken({
      ...this.options,
      ...(isResume ? { resumeHandle: this.resumeHandle } : {}),
      ...(skipModels.length ? { skipModels } : {}),
    });
    // A resumption handle belongs to the model that issued it.
    if (this.currentModel && cfg.model !== this.currentModel) this.resumeHandle = undefined;
    this.currentModel = cfg.model;
    this.log(`Session token acquired (ephemeral) · model ${cfg.model} · voice ${cfg.voice}`);

    // Never leave two sockets attached to one player — she'd talk over herself.
    if (this.session) {
      try {
        this.session.close();
      } catch {
        /* already gone */
      }
      this.session = undefined;
    }

    const ai = new GoogleGenAI({ apiKey: cfg.token, httpOptions: { apiVersion: 'v1alpha' } });
    this.session = await ai.live.connect({
      model: cfg.model,
      callbacks: {
        onopen: () => {
          this.log(isResume ? 'Socket reopened — conversation resumed.' : 'Socket open — streaming audio.');
          this.setState('listening');
        },
        onmessage: (msg: LiveServerMessage) => this.handleMessage(msg),
        onerror: (e: ErrorEvent) => this.log(`Socket error: ${e?.message ?? 'unknown'}`),
        onclose: (e: CloseEvent) => {
          this.log(`Socket closed${e?.code ? ` (${e.code})` : ''}${e?.reason ? `: ${e.reason}` : ''}`);
          if (this.closed) return;
          // 1007/1008 = the server refused the session (bad key, bad config).
          // Retrying cannot fix that; say so instead of looping.
          // Quota spent or model unavailable for this key: the token minted
          // fine but the session can't run. Switch model rather than retry.
          if (/quota|resource.?exhausted|not found|not supported/i.test(e?.reason ?? '') && this.currentModel) {
            this.skipModels.add(this.currentModel);
            this.log(`Model ${this.currentModel} unavailable — switching to the next one.`);
            void this.switchModel();
            return;
          }
          if (e?.code === 1007 || e?.code === 1008) {
            this.fail(`Gemini refused the session: ${e.reason || 'invalid configuration or API key'}`);
            return;
          }
          void this.handleUnexpectedClose();
        },
      },
      // Empty on purpose: the token's locked config is authoritative.
      config: {},
    });
    this.reconnectAttempts = 0;

    // The Live API stays silent until it receives something. Nudge her to open
    // the call — after connect resolves, since onopen fires before `session` is set.
    if (!isResume) {
      this.session.sendRealtimeInput({
        text: '[SYSTEM: The call has just connected and the caller is on the line. Deliver your opening line now.]',
      });
    }
  }

  private async switchModel() {
    if (this.closed) return;
    this.playerNode?.port.postMessage({ type: 'flush' });
    try {
      // A fresh session on another model (quota closes come at the handshake,
      // before anyone has spoken), so she opens the call again.
      this.reconnectAttempts = 0;
      this.resumeHandle = undefined;
      await this.connect();
    } catch (err) {
      this.fail(err instanceof Error ? err.message : String(err));
    }
  }

  private async handleUnexpectedClose() {
    if (this.closed) return;
    if (this.reconnectAttempts >= MAX_RECONNECTS || this.totalReconnects >= MAX_TOTAL_RECONNECTS) {
      this.log(`Giving up after ${this.totalReconnects} reconnection attempts.`);
      this.finish('connection_lost');
      return;
    }
    this.reconnectAttempts += 1;
    this.totalReconnects += 1;
    this.setState('reconnecting');
    this.playerNode?.port.postMessage({ type: 'flush' });
    const backoff = 400 * Math.pow(2, this.reconnectAttempts - 1);
    this.log(`Reconnecting (attempt ${this.reconnectAttempts}/${MAX_RECONNECTS}) in ${backoff}ms…`);
    await new Promise((r) => setTimeout(r, backoff));
    if (this.closed) return;
    try {
      await this.connect();
    } catch (err) {
      this.log(`Reconnect failed: ${err instanceof Error ? err.message : String(err)}`);
      void this.handleUnexpectedClose();
    }
  }

  /* ------------------------------- audio ------------------------------- */

  private async setupAudio() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('This browser cannot capture audio. Use Chrome, Edge or Safari over HTTPS.');
    }
    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        // Echo cancellation is what stops Elena hearing herself through the speakers.
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (err) {
      const name = (err as DOMException)?.name;
      if (name === 'NotAllowedError') throw new Error('Microphone access was blocked. Allow it and start the call again.');
      if (name === 'NotFoundError') throw new Error('No microphone found. Connect one and try again.');
      throw err;
    }

    this.micContext = new AudioContext({ sampleRate: INPUT_SAMPLE_RATE });
    await this.micContext.audioWorklet.addModule('/worklets/pcm-recorder.js');
    this.micSource = this.micContext.createMediaStreamSource(this.micStream);
    this.recorderNode = new AudioWorkletNode(this.micContext, 'pcm-recorder');
    this.recorderNode.port.onmessage = (e) => {
      const data = e.data;
      if (data.type === 'pcm') {
        if (!this.session || this.closed) return;
        // Every chunk goes out, quiet ones included, even while she speaks:
        // server-side VAD needs continuous audio, and barge-in needs the mic open.
        try {
          this.session.sendRealtimeInput({
            audio: { data: arrayBufferToBase64(data.buffer as ArrayBuffer), mimeType: `audio/pcm;rate=${INPUT_SAMPLE_RATE}` },
          });
        } catch {
          /* socket closed between check and send — onclose handles it */
        }
      } else if (data.type === 'level') {
        this.micLevel = this.muted ? 0 : data.rms;
        this.onMicActivity();
      }
    };
    this.micSource.connect(this.recorderNode);
    // Chrome suspends nodes that aren't connected through to a destination.
    this.recorderNode.connect(this.micContext.destination);

    this.playContext = new AudioContext({ sampleRate: OUTPUT_SAMPLE_RATE });
    await this.playContext.audioWorklet.addModule('/worklets/pcm-player.js');
    this.playerNode = new AudioWorkletNode(this.playContext, 'pcm-player', { outputChannelCount: [1] });
    this.playerNode.port.onmessage = (e) => {
      const data = e.data;
      if (data.type === 'playing') {
        this.playerBusy = true;
        this.setState('speaking');
      } else if (data.type === 'drained') {
        this.playerBusy = false;
        if (this.state === 'speaking') this.setState('listening');
        this.agentLevel = 0;
        this.maybeFinishAfterSpeech();
      } else if (data.type === 'level') {
        this.agentLevel = data.rms;
      }
    };
    this.playerNode.connect(this.playContext.destination);

    await this.micContext.resume().catch(() => {});
    await this.playContext.resume().catch(() => {});
  }

  /* ------------------------------ messages ------------------------------ */

  private handleMessage(msg: LiveServerMessage) {
    const resumption = msg.sessionResumptionUpdate;
    if (resumption?.resumable && resumption.newHandle) this.resumeHandle = resumption.newHandle;

    if (msg.goAway) {
      this.log('Server signalled goAway — rotating the connection.');
      try {
        this.session?.close();
      } catch {
        /* onclose takes it from here */
      }
      return;
    }

    const usage = (msg as { usageMetadata?: { promptTokenCount?: number; responseTokenCount?: number; totalTokenCount?: number } }).usageMetadata;
    if (usage) {
      // Prompt and total are running counts for the session context; response tokens accrue per message.
      this.tokens.prompt = Math.max(this.tokens.prompt, usage.promptTokenCount ?? 0);
      this.tokens.response += usage.responseTokenCount ?? 0;
      this.tokens.total = Math.max(this.tokens.total, usage.totalTokenCount ?? 0);
    }

    if (msg.toolCall?.functionCalls?.length) {
      this.setState('thinking');
      void this.runToolCalls(msg.toolCall.functionCalls);
    }

    const sc = msg.serverContent;
    if (!sc) return;

    // Barge-in: drop queued audio so she goes quiet within one render quantum.
    if (sc.interrupted) {
      this.bargeIns += 1;
      this.playerNode?.port.postMessage({ type: 'flush' });
      // A two-word stub she'll restart reads like a glitch; drop it.
      if (this.openAgentTurn && this.openAgentTurn.text.trim().length < 20) {
        const stub = this.openAgentTurn;
        this.turns = this.turns.filter((t) => t !== stub);
        this.openAgentTurn = undefined;
        this.emitTranscript();
      }
      this.finalizeAgentTurn();
      this.setState('listening');
      this.log('↩ Caller interrupted — playback flushed.');
    }

    for (const part of sc.modelTurn?.parts ?? []) {
      const inline = part.inlineData;
      if (inline?.data && inline.mimeType?.startsWith('audio/')) {
        if (this.awaitingFirstAudioSince) {
          this.ttfa.push(Date.now() - this.awaitingFirstAudioSince);
          this.awaitingFirstAudioSince = undefined;
        }
        const pcm = base64ToFloat32(inline.data);
        this.playerNode?.port.postMessage({ type: 'chunk', buffer: pcm.buffer }, [pcm.buffer]);
      }
      // part.text is NOT appended: outputTranscription is the authoritative
      // transcript and text parts duplicate it (or leak internal markers).
    }

    if (sc.inputTranscription?.text) this.appendText('customer', sc.inputTranscription.text, sc.inputTranscription.languageCode);
    if (sc.outputTranscription?.text) this.appendText('agent', sc.outputTranscription.text, sc.outputTranscription.languageCode);

    if (sc.turnComplete) {
      this.finalizeCustomerTurn();
      this.finalizeAgentTurn();
      if (this.state === 'thinking' && !this.playerBusy) this.setState('listening');
      if (this.pendingEnd) {
        this.pendingEnd.sawTurnComplete = true;
        this.maybeFinishAfterSpeech();
      }
    }
  }

  private async runToolCalls(functionCalls: { id?: string; name?: string; args?: unknown }[]) {
    const responses = await Promise.all(
      functionCalls.map(async (fc) => {
        const name = fc.name ?? '';
        const args = (fc.args ?? {}) as Record<string, unknown>;
        const at = this.elapsedMs;
        const t0 = performance.now();
        const result = await runAgentTool(name, args, { shownIds: this.shownIds, requirements: this.requirements });
        this.toolTimings.push({ name, ms: Math.round(performance.now() - t0) });

        if (result.requirementsPatch) {
          this.requirements = mergeRequirements(this.requirements, result.requirementsPatch);
          this.events.onRequirements?.({ ...this.requirements });
        }
        if (result.showPropertyIds?.length) {
          this.shownIds = Array.from(new Set([...this.shownIds, ...result.showPropertyIds]));
          this.events.onProperties?.(result.showPropertyIds, at);
        }
        if (result.handoff) {
          this.handoff = result.handoff;
          this.log(`🙋 caller asked for a human — ${result.handoff.reason}`);
        }

        const invocation: ToolInvocation = { id: fc.id ?? nextId(), name, args, result: result.response, at };
        this.toolCalls.push(invocation);
        this.events.onToolCall?.(invocation);
        this.log(`🔧 ${name}(${JSON.stringify(args).slice(0, 160)})`);

        if (result.endCall) {
          // Don't hang up on a timer — her closing line can run 15 s. Wait for
          // the turn to complete AND the playback queue to drain; the timer is a backstop.
          this.outcome = result.endCall.outcome;
          this.pendingEnd = { reason: result.endCall.outcome, sawTurnComplete: false };
          this.log('end_call — hanging up once she has finished speaking');
          this.endCallTimer = setTimeout(() => this.finish(result.endCall!.outcome), 45_000);
        }
        return { id: fc.id, name: fc.name, response: result.response };
      }),
    );
    try {
      this.session?.sendToolResponse({ functionResponses: responses });
    } catch (err) {
      this.log(`Tool response failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  private maybeFinishAfterSpeech() {
    if (!this.pendingEnd?.sawTurnComplete || this.playerBusy) return;
    if (this.endGraceTimer) clearTimeout(this.endGraceTimer);
    // Grace covers the gap between chunks, when the queue drains mid-sentence.
    this.endGraceTimer = setTimeout(() => {
      if (!this.pendingEnd || this.playerBusy) return;
      this.finish(this.pendingEnd.reason);
    }, 600);
  }

  /* ----------------------------- transcript ----------------------------- */

  private appendText(role: 'customer' | 'agent', text: string, languageCode?: string) {
    if (isHallucinatedScript(text)) {
      this.log(`Dropped a non-Hindi/English fragment: ${JSON.stringify(text.slice(0, 40))}`);
      return;
    }
    // Both turns can be open at once — people talk over each other on a call.
    // Turns close only on turnComplete or a genuine interruption.
    const key = role === 'customer' ? 'openCustomerTurn' : 'openAgentTurn';
    let turn = this[key];
    if (!turn) {
      turn = { id: nextId(), role, text: '', at: this.elapsedMs, partial: true };
      this[key] = turn;
      this.turns.push(turn);
    }
    turn.text += text;
    if (languageCode) turn.languageCode = languageCode;
    if (role === 'customer') {
      this.lastCallerAt = Date.now();
      this.idlePrompted = false;
      this.awaitingFirstAudioSince = Date.now();
      this.screenCaller(turn);
    } else {
      this.screenAgent(turn);
    }
    this.emitTranscript();
  }

  /* ----------------------------- guardrails ----------------------------- */

  /** Classify the caller's words as they stream in; one intervention per turn. */
  private screenCaller(turn: TranscriptTurn) {
    if (this.sensitiveTurns.has(turn.id)) turn.text = redactContacts(turn.text, this.requirements.phone);
    if (this.flaggedTurns.has(turn.id)) return;
    const hit = classifyCaller(turn.text);
    if (!hit) return;
    this.flaggedTurns.add(turn.id);
    if (hit.kind === 'sensitive_offer') {
      // Whatever they read out must not sit in the transcript or the CRM.
      this.sensitiveTurns.add(turn.id);
      turn.text = redactContacts(turn.text, this.requirements.phone);
    }
    this.recordSafety(hit.kind, turn.text);

    if (hit.kind === 'abuse') {
      this.abuseStrikes += 1;
      if (this.abuseStrikes >= MAX_ABUSE_STRIKES) {
        this.nudge(
          '[SAFETY] The caller has been abusive repeatedly. Close the call now in one polite sentence and call ' +
            'end_call with outcome "abusive".',
        );
        this.outcome = 'abusive';
        this.forceEndTimer = setTimeout(() => this.finish('abusive'), 20_000);
        return;
      }
    }
    this.nudge(`[SAFETY] ${hit.note}`);
  }

  /** Check what she says; cut the audio if she leaks contact details or swears. */
  private screenAgent(turn: TranscriptTurn) {
    if (this.flaggedTurns.has(turn.id)) return;
    const hit = checkAgentLine(turn.text, this.requirements.phone);
    if (!hit) return;
    this.flaggedTurns.add(turn.id);
    this.playerNode?.port.postMessage({ type: 'flush' });
    turn.text = redactContacts(turn.text, this.requirements.phone);
    this.recordSafety(hit.kind, turn.text);
    this.nudge(`[SAFETY] ${hit.note}`);
  }

  private recordSafety(kind: string, text: string) {
    const event = { kind, at: this.elapsedMs, text: redactContacts(text.slice(0, 160)) };
    this.safetyEvents.push(event);
    const invocation: ToolInvocation = { id: nextId(), name: 'guardrail', args: { kind }, result: { text: event.text }, at: event.at };
    this.toolCalls.push(invocation);
    this.events.onToolCall?.(invocation);
    this.log(`🛡 guardrail: ${kind}`);
  }

  private nudge(text: string) {
    try {
      this.session?.sendRealtimeInput({ text });
    } catch {
      /* between sessions — the reconnect carries on */
    }
  }

  /** Call-length cap and idle detection: the two places tokens leak away unnoticed. */
  private checkLimits() {
    if (this.closed || !this.session) return;
    const now = Date.now();
    if (!this.wrapUpSent && this.elapsedMs > MAX_CALL_MS) {
      this.wrapUpSent = true;
      this.log('⏱ call-length limit reached — asking her to wrap up');
      this.nudge(
        '[SYSTEM] The call has reached its time limit. Summarise the next step in one sentence, thank the caller and ' +
          'call end_call.',
      );
      this.forceEndTimer = setTimeout(() => this.finish('time_limit'), 30_000);
      return;
    }
    // Silence only counts while it is the caller's turn to speak.
    if (this.playerBusy || this.state === 'thinking' || this.pendingEnd) {
      this.lastCallerAt = now;
      return;
    }
    const idle = now - this.lastCallerAt;
    if (!this.idlePrompted && idle > IDLE_PROMPT_MS) {
      this.idlePrompted = true;
      this.nudge('[SYSTEM] The caller has been silent for a while. Ask once, briefly, if they are still there.');
    } else if (this.idlePrompted && idle > IDLE_CLOSE_MS) {
      this.idlePrompted = false;
      this.lastCallerAt = now;
      this.log('⏱ caller silent — closing the call');
      this.nudge(
        '[SYSTEM] No response from the caller. Say you will call back later, then call end_call with outcome "call_back_later".',
      );
      this.forceEndTimer = setTimeout(() => this.finish('no_response'), 20_000);
    }
  }

  /**
   * Gemini's input transcription lands in bursts, often a second or two after the
   * words. Open the caller's bubble the moment the mic hears sustained speech so
   * the screen reacts instantly; the transcription fills it in as it arrives, and
   * an empty bubble (it was only noise) is dropped when the turn closes.
   */
  private onMicActivity() {
    const now = Date.now();
    if (this.micLevel < SPEECH_RMS || this.playerBusy) {
      this.speechSince = 0;
      return;
    }
    if (!this.speechSince) this.speechSince = now;
    this.lastCallerAt = now;
    this.idlePrompted = false;
    if (now - this.speechSince < SPEECH_HOLD_MS || this.openCustomerTurn) return;
    this.openCustomerTurn = { id: nextId(), role: 'customer', text: '', at: this.elapsedMs, partial: true };
    this.turns.push(this.openCustomerTurn);
    this.emitTranscript();
  }

  private finalizeCustomerTurn() {
    this.finalize('openCustomerTurn');
  }
  private finalizeAgentTurn() {
    this.finalize('openAgentTurn');
  }
  private finalize(key: 'openCustomerTurn' | 'openAgentTurn') {
    const turn = this[key];
    if (!turn) return;
    turn.partial = false;
    turn.text = turn.text.replace(/\s+/g, ' ').trim();
    if (!turn.text) this.turns = this.turns.filter((t) => t !== turn);
    this[key] = undefined;
    this.emitTranscript();
  }

  private emitTranscript() {
    this.events.onTranscript?.(this.turns.map((t) => ({ ...t })));
  }

  /* ------------------------------ lifecycle ------------------------------ */

  private startLevelPump() {
    const tick = () => {
      this.events.onLevel?.(this.micLevel, this.agentLevel);
      this.levelRaf = requestAnimationFrame(tick);
    };
    this.levelRaf = requestAnimationFrame(tick);
  }

  private setState(s: CallState) {
    if (this.state === s) return;
    this.state = s;
    this.events.onState?.(s);
  }

  private log(line: string) {
    this.events.onLog?.(line);
  }

  private fail(message: string) {
    if (this.closed) return;
    this.log(`✗ ${message}`);
    this.closed = true;
    this.stopAudioNow();
    this.events.onError?.(message);
    this.setState('error');
    void this.teardown();
    this.events.onEnded?.('error');
  }

  private finish(reason: string) {
    if (this.closed) return;
    this.closed = true;
    // Silence first, bookkeeping second: hanging up must never wait on a clean teardown.
    this.stopAudioNow();
    try {
      this.finalizeCustomerTurn();
      this.finalizeAgentTurn();
    } catch {
      /* not worth failing a hang-up over */
    }
    this.setState('ended');
    void this.teardown();
    this.events.onEnded?.(reason);
  }

  private stopAudioNow() {
    if (this.levelRaf) cancelAnimationFrame(this.levelRaf);
    this.levelRaf = undefined;
    if (this.endCallTimer) clearTimeout(this.endCallTimer);
    if (this.endGraceTimer) clearTimeout(this.endGraceTimer);
    if (this.forceEndTimer) clearTimeout(this.forceEndTimer);
    if (this.watchdog) clearInterval(this.watchdog);
    this.watchdog = undefined;
    this.pendingEnd = undefined;
    this.playerBusy = false;
    try {
      this.playerNode?.port.postMessage({ type: 'flush' });
      this.playerNode?.disconnect();
    } catch {
      /* already torn down */
    }
    try {
      this.recorderNode?.port.postMessage({ type: 'mute', value: true });
      this.recorderNode?.disconnect();
      this.micSource?.disconnect();
      this.micStream?.getTracks().forEach((t) => t.stop());
    } catch {
      /* already stopped */
    }
    this.micLevel = 0;
    this.agentLevel = 0;
    this.events.onLevel?.(0, 0);
  }

  private async teardown() {
    try {
      this.session?.close();
    } catch {
      /* already gone */
    }
    this.session = undefined;
    await this.micContext?.close().catch(() => {});
    await this.playContext?.close().catch(() => {});
    this.micContext = undefined;
    this.playContext = undefined;
  }
}
