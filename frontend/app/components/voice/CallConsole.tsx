'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  AudioLines,
  ChevronDown,
  Headphones,
  Keyboard,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  SendHorizontal,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { DEFAULT_VOICE, VOICES } from '../../lib/voice/agent-prompt';
import { getProperty } from '../../lib/voice/catalogue';
import { captureProgress } from '../../lib/voice/lead-fields';
import { LiveCall } from '../../lib/voice/live-call';
import type { CallState, CallSummary, LeadRequirements, OpeningLanguage, ToolInvocation, TranscriptTurn } from '../../lib/voice/types';
import LeadPanel from './LeadPanel';
import Transcript, { stamp, type PropertyMention } from './Transcript';
import Waveform from './Waveform';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8001';

const LANGUAGES: { id: OpeningLanguage; label: string; sample: string }[] = [
  { id: 'hinglish', label: 'Hinglish', sample: 'Namaste! Main Elena bol rahi hoon — bataiye, kaisi property dhundh rahe hain?' },
  { id: 'hindi', label: 'Hindi', sample: 'नमस्ते! मैं एलेना बोल रही हूँ — बताइए, कैसी प्रॉपर्टी ढूँढ रहे हैं?' },
  { id: 'english', label: 'English', sample: "Hello! This is Elena — tell me, what kind of home are you looking for?" },
];

const STATE_COPY: Record<CallState, { label: string; tone: string }> = {
  idle: { label: 'Ready', tone: '' },
  connecting: { label: 'Connecting', tone: 'is-warn' },
  listening: { label: 'Listening', tone: 'is-live' },
  thinking: { label: 'Thinking', tone: 'is-warn' },
  speaking: { label: 'Elena is speaking', tone: 'is-speaking' },
  reconnecting: { label: 'Reconnecting', tone: 'is-warn' },
  ended: { label: 'Call ended', tone: '' },
  error: { label: 'Error', tone: 'is-error' },
};

const TRY_SAYING = [
  { t: 'मुझे नोएडा में 3BHK चाहिए, budget एक करोड़ तक', s: 'Hindi' },
  { t: 'Investment ke liye dekh raha hoon, Bangalore mein kya options hain?', s: 'Hinglish' },
  { t: 'What is the current plot rate in Greater Noida West?', s: 'Live market' },
  { t: 'Actually budget badha ke 2 crore kar dete hain', s: 'Change mid-call' },
];

const BAND_COLOR: Record<string, string> = { hot: 'var(--text-accent)', warm: '#B7791F', cold: 'var(--text-muted)' };

function newSessionId() {
  return `call_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export default function CallConsole() {
  const callRef = useRef<LiveCall | null>(null);
  const startedAtRef = useRef(0);
  const sessionRef = useRef('');
  // ~60 updates/sec, held in a ref so the waveform reads them without re-rendering.
  const levelsRef = useRef({ mic: 0, agent: 0 });

  const [state, setState] = useState<CallState>('idle');
  const [turns, setTurns] = useState<TranscriptTurn[]>([]);
  const [requirements, setRequirements] = useState<LeadRequirements>({});
  const [toolCalls, setToolCalls] = useState<ToolInvocation[]>([]);
  const [mentions, setMentions] = useState<PropertyMention[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [muted, setMuted] = useState(false);
  const [typed, setTyped] = useState('');
  const [summary, setSummary] = useState<CallSummary | null>(null);
  const [stats, setStats] = useState<LiveCall['telemetry'] | null>(null);
  const [summarising, setSummarising] = useState(false);
  const [saved, setSaved] = useState<'idle' | 'ok' | 'failed'>('idle');

  const [voice, setVoice] = useState<string>(DEFAULT_VOICE);
  const [language, setLanguage] = useState<OpeningLanguage>('hinglish');
  const [customerName, setCustomerName] = useState('');
  const [scenario, setScenario] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Deep links: /agent?about=prop-007 or /agent?city=Mumbai open with context.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const about = q.get('about');
    const city = q.get('city');
    const p = about ? getProperty(about) : undefined;
    if (p) setScenario(`The caller was just looking at ${p.title} (${p.id}) in ${p.location}. Ask if that is what they called about.`);
    else if (city) setScenario(`The caller was just browsing properties in ${city.slice(0, 40)}.`);
  }, []);

  const active = ['listening', 'speaking', 'thinking', 'connecting', 'reconnecting'].includes(state);

  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setElapsed(Date.now() - startedAtRef.current), 250);
    return () => clearInterval(t);
  }, [active]);

  /* ---------------- persistence ---------------- */
  const latest = useRef({ turns, requirements, toolCalls });
  useEffect(() => {
    latest.current = { turns, requirements, toolCalls };
  }, [turns, requirements, toolCalls]);

  const save = useCallback(async (extra: Record<string, unknown> = {}) => {
    const { turns: t, requirements: r, toolCalls: tc } = latest.current;
    if (!sessionRef.current) return false;
    const pid = r.interestedPropertyIds?.[0];
    try {
      const res = await fetch(`${API}/api/leads/voice-call`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sessionRef.current,
          started_at: new Date(startedAtRef.current).toISOString(),
          requirements: r,
          transcript: t.map(({ role, text, at, languageCode }) => ({ role, text, at, languageCode })),
          tool_calls: tc.map(({ name, args, at }) => ({ name, args, at })),
          matched_property_name: pid ? getProperty(pid)?.title : undefined,
          fields_captured: captureProgress(r).filled,
          ...extra,
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }, []);

  // Snapshot on a timer, not on every transcript delta (several per second).
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => void save({ status: 'in_progress' }), 8000);
    return () => clearInterval(t);
  }, [active, save]);

  const finalise = useCallback(
    async (call: LiveCall, reason: string) => {
      const { turns: t, requirements: r } = latest.current;
      if (!t.length) return;
      setSummarising(true);
      setStats(call.telemetry);
      let s: CallSummary | null = null;
      try {
        const res = await fetch('/api/calls/summary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transcript: t, requirements: r, shownIds: call.shownPropertyIds }),
        });
        s = (await res.json()).summary ?? null;
        setSummary(s);
      } catch {
        /* the lead is still saved below, just unscored */
      } finally {
        setSummarising(false);
      }
      const ok = await save({
        status: reason === 'error' ? 'failed' : 'completed',
        ended_at: new Date().toISOString(),
        duration_sec: Math.round((Date.now() - startedAtRef.current) / 1000),
        outcome: call.callOutcome ?? reason,
        summary: s ?? undefined,
        telemetry: call.telemetry,
        safety: call.safety,
      });
      setSaved(ok ? 'ok' : 'failed');
    },
    [save],
  );

  /* ---------------- start / stop ---------------- */
  // A second click while connecting would build a second LiveCall — two agents at once.
  const startingRef = useRef(false);

  const start = useCallback(async () => {
    if (startingRef.current) return;
    startingRef.current = true;
    try {
      callRef.current?.stop('restarted');
      callRef.current = null;
      setError(null);
      setSummary(null);
      setSaved('idle');
      setTurns([]);
      setRequirements({});
      setToolCalls([]);
      setMentions([]);
      setLog([]);
      setElapsed(0);
      latest.current = { turns: [], requirements: {}, toolCalls: [] };
      sessionRef.current = newSessionId();
      setState('connecting');
      startedAtRef.current = Date.now();

      const call = new LiveCall({
        onState: setState,
        onTranscript: setTurns,
        onRequirements: setRequirements,
        onToolCall: (t) => setToolCalls((prev) => [...prev, t]),
        onProperties: (ids, at) => setMentions((prev) => [...prev, { ids, at }]),
        onLevel: (mic, agent) => {
          levelsRef.current.mic = mic;
          levelsRef.current.agent = agent;
        },
        onError: setError,
        onLog: (line) => setLog((prev) => [...prev.slice(-60), line]),
        onEnded: (reason) => void finalise(call, reason),
      });
      callRef.current = call;
      await call.start({
        voice,
        openingLanguage: language,
        customerName: customerName.trim() || undefined,
        scenarioOverride: scenario.trim() || undefined,
      });
    } finally {
      startingRef.current = false;
    }
  }, [voice, language, customerName, scenario, finalise]);

  const stop = useCallback(() => callRef.current?.stop('user_hangup'), []);

  useEffect(() => () => callRef.current?.stop('unmounted'), []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    callRef.current?.setMuted(next);
  };

  /* ---------------- render ---------------- */
  const stateCopy = STATE_COPY[state];
  const showSetup = state === 'idle';
  const showResult = (state === 'ended' || state === 'error') && turns.length > 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error ? (
        <div className="vc-pill is-error" style={{ display: 'flex', gap: 12, padding: '14px 18px', alignItems: 'flex-start', letterSpacing: 0 }}>
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <p style={{ fontSize: '0.88rem', fontWeight: 600 }}>{error}</p>
            <p style={{ marginTop: 4, fontSize: '0.78rem', fontWeight: 400, color: 'var(--text-muted)', lineHeight: 1.5 }}>
              A key error means <code>GEMINI_API_KEY</code> is missing or invalid on the server. Microphone errors usually
              mean the browser blocked mic access — check the padlock icon in the address bar.
            </p>
          </div>
        </div>
      ) : null}

      {/* ---------------- Pre-call setup ---------------- */}
      {showSetup ? (
        <div className="vc-grid-setup">
          <section className="vc-card" style={{ padding: 'clamp(28px, 4vw, 56px)', display: 'flex', flexDirection: 'column' }}>
            <div>
              <span className="vc-chip">
                <Mic size={12} /> Browser voice call
              </span>
            </div>
            <h1 style={{ marginTop: 24, fontSize: 'clamp(2.1rem, 4vw, 3.3rem)', lineHeight: 1.06, maxWidth: '17ch' }}>
              Press call. Speak <em style={{ color: 'var(--text-accent)' }}>Hindi</em>. Watch the lead fill itself in.
            </h1>
            <p style={{ marginTop: 18, maxWidth: '56ch', fontSize: '0.95rem', lineHeight: 1.7, color: 'var(--text-muted)' }}>
              Elena is your AI property advisor for all of India. She opens the call, works out what you want, pitches the
              flat that actually fits with every detail — floor, facing, metro distance, price trend — pulls live market
              rates for any city or plot, books the site visit, and writes the qualified lead into the CRM while you talk.
              Interrupt her whenever you like — she stops mid-word.
            </p>

            <div style={{ marginTop: 30, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
              <button onClick={start} className="btn btn-rust">
                <PhoneCall size={15} /> Start the call
              </button>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                <Headphones size={14} /> Mic required · headphones help
              </span>
            </div>
            <p style={{ marginTop: 10, fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              Works in Chrome, Edge and Safari. Headphones keep Elena from hearing herself.
            </p>

            <div className="vc-wash" style={{ marginTop: 36, padding: 22, border: '1px solid var(--border)' }}>
              <p className="vc-label">Try saying</p>
              <ul style={{ listStyle: 'none', marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {TRY_SAYING.map((x, i) => (
                  <li key={x.t} style={{ display: 'flex', alignItems: 'center', gap: 8, flexDirection: i % 2 ? 'row-reverse' : 'row' }}>
                    <span className={`vc-bubble ${i % 2 ? 'agent' : 'caller'}`} style={{ maxWidth: '80%', fontSize: '0.86rem' }}>
                      {x.t}
                    </span>
                    <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)', flexShrink: 0 }}>{x.s}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <aside className="vc-card" style={{ padding: 28, display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontSize: '1.3rem' }}>Call setup</h3>
            <p style={{ marginTop: 4, fontSize: '0.78rem', color: 'var(--text-muted)' }}>Applies to this call only.</p>

            <div style={{ marginTop: 24 }}>
              <span className="vc-label" style={{ display: 'block', marginBottom: 8 }}>Opening language</span>
              <div className="vc-seg" role="group" aria-label="Opening language">
                {LANGUAGES.map((l) => (
                  <button key={l.id} onClick={() => setLanguage(l.id)} aria-pressed={language === l.id}>
                    {l.label}
                  </button>
                ))}
              </div>
              <p style={{ marginTop: 8, fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Only sets the greeting. She switches to whatever you speak.
              </p>
            </div>

            <div className="vc-wash" style={{ marginTop: 12, display: 'flex', gap: 10, padding: 12, border: '1px solid var(--border)' }}>
              <span className="vc-avatar elena" style={{ width: 28, height: 28, fontSize: '0.85rem' }}>E</span>
              <p className="vc-bubble agent" style={{ fontSize: '0.84rem', padding: '8px 12px' }}>
                {LANGUAGES.find((l) => l.id === language)?.sample}
              </p>
            </div>

            <label style={{ marginTop: 22, display: 'block' }}>
              <span className="vc-label" style={{ display: 'block', marginBottom: 8 }}>Voice</span>
              <select value={voice} onChange={(e) => setVoice(e.target.value)} className="vc-input">
                {VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.id} — {v.description}
                  </option>
                ))}
              </select>
            </label>

            <button
              onClick={() => setShowAdvanced((s) => !s)}
              aria-expanded={showAdvanced}
              style={{ marginTop: 18, alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-accent)' }}
            >
              <SlidersHorizontal size={14} /> {showAdvanced ? 'Hide flow changes' : 'Change the flow'}
            </button>

            {showAdvanced ? (
              <div className="vc-rise" style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <label>
                  <span className="vc-label" style={{ display: 'block', marginBottom: 8 }}>Caller&rsquo;s name</span>
                  <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Leave blank and she'll ask for it" className="vc-input" />
                </label>
                <label>
                  <span className="vc-label" style={{ display: 'block', marginBottom: 8 }}>Extra instructions</span>
                  <textarea
                    value={scenario}
                    onChange={(e) => setScenario(e.target.value)}
                    rows={4}
                    maxLength={600}
                    placeholder={'e.g. "The caller is an NRI in Dubai." or "Ask about parking before budget."'}
                    className="vc-input"
                    style={{ resize: 'vertical', lineHeight: 1.5 }}
                  />
                  <span style={{ display: 'block', marginTop: 6, fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    Appended to her instructions for this call only.
                  </span>
                </label>
              </div>
            ) : null}

            <ol className="vc-wash" style={{ marginTop: 'auto', paddingTop: 16, listStyle: 'none', padding: 16, border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                'Allow the microphone when the browser asks',
                'Elena opens the call — answer her like a buyer',
                'Interrupt, change your budget, switch language',
                'The lead record fills in on the right as you talk',
              ].map((s, i) => (
                <li key={s} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                  <span className="vc-avatar elena vc-mono" style={{ width: 20, height: 20, fontSize: '0.64rem', fontFamily: 'var(--font-sans)' }}>{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          </aside>
        </div>
      ) : null}

      {/* ---------------- Live call ---------------- */}
      {!showSetup ? (
        <>
          <section className="vc-card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 20px', padding: '14px 22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span className={`vc-avatar elena ${active ? 'vc-live-ring' : ''}`} style={{ width: 44, height: 44, fontSize: '1.3rem' }}>E</span>
              <div>
                <p style={{ fontSize: '0.9rem', fontWeight: 600 }}>Elena · AI Property Advisor</p>
                <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span role="status" aria-live="polite" className={`vc-pill ${stateCopy.tone}`}>
                    {active ? <span className="vc-live-dot" aria-hidden /> : null}
                    {stateCopy.label}
                  </span>
                  {active || elapsed > 0 ? <span className="vc-mono" style={{ fontSize: '0.82rem', fontWeight: 600 }}>{stamp(elapsed)}</span> : null}
                </div>
              </div>
            </div>
            <div style={{ flex: 1, minWidth: 200 }}>
              <Waveform levelsRef={levelsRef} active={active} />
            </div>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
              {active ? (
                <>
                  <button onClick={toggleMute} aria-pressed={muted} className="btn btn-outlined-dark vc-btn-sm">
                    {muted ? <MicOff size={14} /> : <Mic size={14} />} {muted ? 'Unmute' : 'Mute'}
                  </button>
                  <button onClick={stop} className="btn vc-btn-danger vc-btn-sm">
                    <PhoneOff size={14} /> End call
                  </button>
                </>
              ) : null}
            </div>
          </section>

          <div className="vc-grid-call">
            <section className="vc-card" style={{ display: 'flex', flexDirection: 'column', padding: 16, minHeight: 540 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 4px 12px' }}>
                <span className="vc-chip">
                  <AudioLines size={12} /> Live transcript
                </span>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{turns.length} turns</span>
              </div>
              <div className="vc-wash" style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, padding: 14, border: '1px solid var(--border)' }}>
                <Transcript
                  turns={turns}
                  mentions={mentions}
                  thinking={state === 'connecting' || (state === 'thinking' && !turns.some((t) => t.partial))}
                  emptyHint="Elena will open the call in a moment. Speak whenever you're ready — you can talk over her."
                  maxHeight="min(58vh, 620px)"
                />
                {active ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const text = typed.trim();
                      if (!text) return;
                      callRef.current?.sendText(text);
                      setTyped('');
                    }}
                    style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8, background: 'var(--white)', border: '1px solid var(--border)', padding: '6px 6px 6px 14px' }}
                  >
                    <Keyboard size={15} color="var(--text-muted)" />
                    <input
                      value={typed}
                      onChange={(e) => setTyped(e.target.value)}
                      placeholder="…or type instead of speaking"
                      aria-label="Type a message to Elena instead of speaking"
                      style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontSize: '0.86rem', fontFamily: 'var(--font-sans)', color: 'var(--text-primary)', minHeight: 36 }}
                    />
                    <button type="submit" disabled={!typed.trim()} className="btn btn-rust vc-btn vc-btn-sm">
                      <SendHorizontal size={13} /> Send
                    </button>
                  </form>
                ) : null}
              </div>

              {state === 'ended' || state === 'error' ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 16 }}>
                  <button onClick={start} className="btn btn-rust">
                    <PhoneCall size={15} /> Start a fresh call
                  </button>
                  <Link href="/leads" className="btn btn-outlined-dark">
                    Open the lead record <ArrowRight size={15} />
                  </Link>
                  {saved === 'failed' ? (
                    <span style={{ alignSelf: 'center', fontSize: '0.74rem', color: '#A33' }}>Could not reach the CRM — the lead was not saved.</span>
                  ) : saved === 'ok' ? (
                    <span style={{ alignSelf: 'center', fontSize: '0.74rem', color: 'var(--text-muted)' }}>Saved to the CRM.</span>
                  ) : null}
                </div>
              ) : null}
            </section>

            <aside className="vc-card" style={{ padding: 22 }}>
              <LeadPanel requirements={requirements} toolCalls={toolCalls} />
            </aside>
          </div>
        </>
      ) : null}

      {/* ---------------- Post-call summary ---------------- */}
      {showResult ? (
        <section className="vc-card" style={{ padding: 'clamp(24px, 3vw, 40px)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="vc-chip">
              <Sparkles size={12} /> Call summary
            </span>
            {summarising ? <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#B7791F' }}>Generating…</span> : null}
          </div>
          {summary ? (
            <div className="vc-grid-summary vc-rise" style={{ marginTop: 22 }}>
              <div>
                <h2 style={{ fontSize: 'clamp(1.5rem, 2.4vw, 2rem)' }}>{summary.headline}</h2>
                <p style={{ marginTop: 14, maxWidth: '68ch', fontSize: '0.92rem', lineHeight: 1.75, color: 'var(--text-muted)' }}>{summary.summary}</p>
                {summary.objections.length ? (
                  <div style={{ marginTop: 20 }}>
                    <p className="vc-label">Objections raised</p>
                    <ul style={{ listStyle: 'none', marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {summary.objections.map((o, i) => (
                        <li key={i} className="vc-wash" style={{ border: '1px solid var(--border)', padding: '6px 12px', fontSize: '0.8rem' }}>
                          {o}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <div style={{ marginTop: 20, background: 'var(--bg-dark)', color: 'var(--white)', padding: '16px 20px' }}>
                  <p className="vc-label" style={{ color: 'rgba(255,255,255,0.6)' }}>Next action</p>
                  <p style={{ marginTop: 6, fontSize: '0.95rem', lineHeight: 1.6 }}>{summary.nextAction}</p>
                </div>
              </div>
              <div className="vc-wash" style={{ border: '1px solid var(--border)', padding: 20 }}>
                <p className="vc-label">Qualification</p>
                <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 16 }}>
                  <ScoreRing value={summary.qualification.score} color={BAND_COLOR[summary.qualification.band]} />
                  <span className="vc-pill" style={{ borderColor: BAND_COLOR[summary.qualification.band], color: BAND_COLOR[summary.qualification.band], textTransform: 'uppercase' }}>
                    {summary.qualification.band}
                  </span>
                </div>
                <p style={{ marginTop: 14, fontSize: '0.8rem', lineHeight: 1.6, color: 'var(--text-muted)' }}>{summary.qualification.reasoning}</p>
                {summary.languagesUsed.length ? (
                  <div style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {summary.languagesUsed.map((l) => (
                      <span key={l} className="vc-pill">{l}</span>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
          {summary || stats ? <QualityChecks summary={summary} stats={stats} /> : null}
          {!summary ? (
            <p style={{ marginTop: 18, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              {summarising ? 'Reading the transcript and scoring the lead…' : 'No summary was generated for this call.'}
            </p>
          ) : null}
        </section>
      ) : null}

      {/* ---------------- Connection log ---------------- */}
      {log.length > 0 && !showSetup ? (
        <section className="vc-card" style={{ padding: '14px 22px' }}>
          <details>
            <summary style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', listStyle: 'none' }}>
              <ChevronDown size={15} /> Connection log ({log.length})
            </summary>
            <pre className="vc-mono vc-scroll vc-wash" style={{ marginTop: 12, maxHeight: 210, padding: 14, fontSize: '0.7rem', lineHeight: 1.6, whiteSpace: 'pre-wrap', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
              {log.join('\n')}
            </pre>
          </details>
        </section>
      ) : null}
    </div>
  );
}

const VERDICT_COLOR: Record<string, string> = {
  grounded: '#3C9A5F',
  unsupported: '#B7791F',
  contradicted: 'var(--text-accent)',
  unverifiable: 'var(--text-muted)',
};
const MOOD_COLOR: Record<string, string> = {
  engaged: '#3C9A5F',
  neutral: 'var(--text-muted)',
  hesitant: '#B7791F',
  annoyed: 'var(--text-accent)',
  disengaged: 'var(--text-accent)',
};

/** Fact-check, engagement trajectory and call stats — what a sales manager reviews after the call. */
function QualityChecks({ summary, stats }: { summary: CallSummary | null; stats: LiveCall['telemetry'] | null }) {
  const g = summary?.groundedness;
  const sent = summary?.sentiment;
  const checked = g ? g.claims.filter((c) => c.verdict !== 'unverifiable') : [];
  const avgTool = stats?.tools.length ? Math.round(stats.tools.reduce((n, t) => n + t.ms, 0) / stats.tools.length) : undefined;
  return (
    <div className="grid gap-3 lg:grid-cols-3" style={{ marginTop: 22 }}>
      <div className="vc-wash" style={{ border: '1px solid var(--border)', padding: 18 }}>
        <p className="vc-label">Fact-check</p>
        {g ? (
          <>
            <p style={{ marginTop: 10, display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: 700, color: g.contradicted ? 'var(--text-accent)' : 'var(--text-primary)' }}>{g.score}</span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {g.grounded} grounded · {g.unsupported} unsupported · {g.contradicted} contradicted
              </span>
            </p>
            <ul style={{ listStyle: 'none', marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 220, overflowY: 'auto' }} className="vc-scroll">
              {(checked.length ? checked : g.claims).slice(0, 8).map((c, i) => (
                <li key={i} style={{ fontSize: '0.78rem', lineHeight: 1.45, borderLeft: `3px solid ${VERDICT_COLOR[c.verdict]}`, paddingLeft: 10 }}>
                  <span style={{ fontWeight: 600 }}>{c.claim}</span>
                  <span style={{ display: 'block', color: 'var(--text-muted)' }}>
                    {c.verdict}
                    {c.evidence ? ` · listing says ${c.evidence}` : ''}
                    {c.note ? ` · ${c.note}` : ''}
                  </span>
                </li>
              ))}
              {!g.claims.length ? <li style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>No checkable facts were stated.</li> : null}
            </ul>
          </>
        ) : (
          <p style={{ marginTop: 10, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Runs on calls with a real conversation.</p>
        )}
      </div>

      <div className="vc-wash" style={{ border: '1px solid var(--border)', padding: 18 }}>
        <p className="vc-label">Caller engagement</p>
        {sent ? (
          <>
            <div style={{ marginTop: 14, display: 'flex', alignItems: 'flex-end', gap: 4, height: 64 }} aria-label="Engagement per caller turn">
              {sent.points.map((p) => (
                <span
                  key={p.turnIndex}
                  title={`Turn ${p.turnIndex + 1}: ${p.label}`}
                  style={{ flex: 1, minWidth: 6, height: `${20 + ((p.score + 1) / 2) * 80}%`, background: MOOD_COLOR[p.label] }}
                />
              ))}
            </div>
            <p style={{ marginTop: 10, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {sent.opening} → {sent.closing} · drift {sent.drift > 0 ? '+' : ''}
              {sent.drift}
            </p>
            <p style={{ marginTop: 6, fontSize: '0.82rem', lineHeight: 1.55 }}>{sent.note}</p>
          </>
        ) : (
          <p style={{ marginTop: 10, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Needs at least two caller turns.</p>
        )}
      </div>

      <div className="vc-wash" style={{ border: '1px solid var(--border)', padding: 18 }}>
        <p className="vc-label">Call stats</p>
        <dl style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[
            ['Reply latency', stats?.medianTtfaMs != null ? `${(stats.medianTtfaMs / 1000).toFixed(1)} s` : '—'],
            ['p95 latency', stats?.p95TtfaMs != null ? `${(stats.p95TtfaMs / 1000).toFixed(1)} s` : '—'],
            ['Barge-ins', stats ? String(stats.bargeIns) : '—'],
            ['Tool calls', stats ? `${stats.tools.length}${avgTool != null ? ` · ${avgTool} ms` : ''}` : '—'],
            ['Tokens', stats?.tokens.total ? stats.tokens.total.toLocaleString('en-IN') : '—'],
            ['Model', stats?.model?.replace('gemini-', '').replace('-preview', '') ?? '—'],
          ].map(([k, v]) => (
            <div key={k}>
              <dt style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{k}</dt>
              <dd className="vc-mono" style={{ marginTop: 2, fontSize: '0.86rem', fontWeight: 600, wordBreak: 'break-word' }}>{v}</dd>
            </div>
          ))}
        </dl>
        {summary?.source ? <p style={{ marginTop: 12, fontSize: '0.7rem', color: 'var(--text-muted)' }}>Summary by {summary.source}</p> : null}
      </div>
    </div>
  );
}

function ScoreRing({ value, color }: { value: number; color: string }) {
  const r = 38;
  const c = 2 * Math.PI * r;
  return (
    <svg width={92} height={92} viewBox="0 0 92 92" aria-label={`Score ${value} of 100`}>
      <circle cx={46} cy={46} r={r} fill="none" stroke="var(--border)" strokeWidth={8} />
      <circle cx={46} cy={46} r={r} fill="none" stroke={color} strokeWidth={8} strokeDasharray={`${(value / 100) * c} ${c}`} transform="rotate(-90 46 46)" />
      <text x={46} y={50} textAnchor="middle" style={{ fontFamily: 'var(--font-serif)', fontWeight: 700, fontSize: 24, fill: 'var(--text-primary)' }}>
        {value}
      </text>
    </svg>
  );
}
