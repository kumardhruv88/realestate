'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { Message, DisplayProperty } from '../types';
import { buildCompressedSystemPrompt } from '../elenaPromptBuilder';
import { conversationStore } from '../conversationStore';
import { buildStateOverrideMessage } from '../stateOverrideBuilder';

const WS_URL = 'wss://generativelanguage.googleapis.com/ws/' +
  'google.ai.generativelanguage.v1alpha.GenerativeService' +
  '.BidiGenerateContent';

const OUT_SAMPLE_RATE = 24000;
const IN_SAMPLE_RATE = 16000;
const BUFFER_SIZE = 512;

// VAD thresholds â€” tuned for Indian room acoustics
const VAD_SPEECH_THRESHOLD = 0.02;
const VAD_SILENCE_MS = 500;   // Reduced from 2000 for UI state only
const VAD_MIN_SPEECH_MS = 200;   // ignore very short sounds

// Tool definitions for function calling
const ELENA_TOOLS = [{
  functionDeclarations: [
    {
      name: 'search_properties',
      description: 'Search property listings. Call ONLY when the user explicitly requests properties or changes search criteria. Do NOT call if data is already in state.',
      parameters: {
        type: 'OBJECT',
        properties: {
          city: { type: 'STRING', description: 'City: Noida, Gurgaon, Mumbai, Bangalore, Pune, Hyderabad' },
          locality: { type: 'STRING', description: 'Specific area like Sector 62, Whitefield, Koramangala' },
          bhk: { type: 'STRING', description: 'BHK count: 1, 2, 3, 4' },
          max_budget: { type: 'STRING', description: 'Max price in rupees as a number string' },
        },
        required: ['city'],
      },
    },
    {
      name: 'book_appointment',
      description: 'Book a site visit with the broker. Only call AFTER user explicitly says yes to booking.',
      parameters: {
        type: 'OBJECT',
        properties: {
          property_name: { type: 'STRING' },
          broker_name: { type: 'STRING' },
          broker_phone: { type: 'STRING' },
          property_index: { type: 'STRING', description: '1-based index of shown property' },
        },
        required: ['property_name', 'broker_name'],
      },
    },
    {
      name: 'get_market_intel',
      description: 'Get price trends, top areas, investment tips for a city.',
      parameters: {
        type: 'OBJECT',
        properties: {
          city: { type: 'STRING' },
          locality: { type: 'STRING' },
        },
        required: ['city'],
      },
    },
    {
      name: 'select_property',
      description: 'Fetch verified details for a property the user wants to discuss (e.g. "uska price kya hai", "first wala kaisa hai"). You must provide the 1-based index of the property from the currently shown list. If the user\'s reference is ambiguous (matches multiple properties), DO NOT call this tool. Instead, ask the user to clarify which one they mean.',
      parameters: {
        type: 'OBJECT',
        properties: {
          property_index: { type: 'INTEGER', description: 'The 1-based index of the selected property from the current list (1 to 4).' },
        },
        required: ['property_index'],
      },
    },
    {
      name: 'reject_property',
      description: 'Call this when the user explicitly rejects a property (e.g. "I don\'t like the first one").',
      parameters: {
        type: 'OBJECT',
        properties: {
          property_index: { type: 'INTEGER', description: 'The 1-based index of the rejected property.' },
        },
        required: ['property_index'],
      },
    },
    {
      name: 'end_conversation',
      description: 'Called when user says bye, shukriya, thank you, done, etc. Store conversation and update leads.',
      parameters: {
        type: 'OBJECT',
        properties: {
          outcome: {
            type: 'STRING',
            enum: ['appointment_booked', 'interested', 'not_interested', 'follow_up']
          },
          summary: { type: 'STRING' },
        },
        required: ['outcome', 'summary'],
      },
    },
  ],
}];

export type GeminiVoiceState =
  'idle' | 'connecting' | 'listening' | 'speaking' | 'thinking' | 'error';

// â”€â”€ Helper to prevent duplicate overlaps in transcriptions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function mergeOverlappingText(oldText: string, newText: string): string {
  if (!oldText) return newText;
  if (!newText) return oldText;

  const cleanOld = oldText.trim();
  const cleanNew = newText.trim();

  if (cleanOld === cleanNew || cleanOld.endsWith(cleanNew)) return cleanOld;
  if (cleanNew.startsWith(cleanOld)) return cleanNew;

  // Find longest overlap at the end of oldText and start of newText
  for (let i = Math.min(cleanOld.length, cleanNew.length); i > 0; i--) {
    if (cleanOld.endsWith(cleanNew.substring(0, i))) {
      return cleanOld + cleanNew.substring(i);
    }
  }
  return `${cleanOld} ${cleanNew}`.trim();
}

// Lightweight transliteration for Hindi (Devanagari to Latin/Hinglish)
function transliterateHindi(text: string): string {
  if (!text) return text;
  const devMap: Record<string, string> = {
    'à¤…': 'a', 'à¤†': 'aa', 'à¤‡': 'i', 'à¤ˆ': 'ee', 'à¤‰': 'u', 'à¤Š': 'oo', 'à¤': 'e', 'à¤': 'ai', 'à¤“': 'o', 'à¤”': 'au',
    'à¤•': 'k', 'à¤–': 'kh', 'à¤—': 'g', 'à¤˜': 'gh', 'à¤š': 'ch', 'à¤›': 'chh', 'à¤œ': 'j', 'à¤': 'jh',
    'à¤Ÿ': 't', 'à¤ ': 'th', 'à¤¡': 'd', 'à¤¢': 'dh', 'à¤£': 'n', 'à¤¤': 't', 'à¤¥': 'th', 'à¤¦': 'd', 'à¤§': 'dh', 'à¤¨': 'n',
    'à¤ª': 'p', 'à¤«': 'ph', 'à¤¬': 'b', 'à¤­': 'bh', 'à¤®': 'm', 'à¤¯': 'y', 'à¤°': 'r', 'à¤²': 'l', 'à¤µ': 'v',
    'à¤¶': 'sh', 'à¤·': 'sh', 'à¤¸': 's', 'à¤¹': 'h', 'à¤•à¥à¤·': 'ksh', 'à¤¤à¥à¤°': 'tr', 'à¤œà¥à¤ž': 'gy',
    'à¤¾': 'a', 'à¤¿': 'i', 'à¥€': 'ee', 'à¥': 'u', 'à¥‚': 'oo', 'à¥‡': 'e', 'à¥ˆ': 'ai', 'à¥‹': 'o', 'à¥Œ': 'au', 'à¤‚': 'n', 'à¤': 'n', 'à¥': '',
    'à¥¤': '.', 'à¥¥': '.'
  };
  return text.replace(/[\u0900-\u097F]/g, char => devMap[char] || char);
}

interface ConversationState {
  sessionId: string;
  currentRequirement: {
    city: string;
    locality: string;
    budgetMin: number;
    budgetMax: number;
    bedrooms: number;
    propertyType: string;
    purpose: string;
  };
  activeLocation: {
    city: string;
    locality: string;
    previousLocations: string[];
  };
  activeProperty: {
    propertyId: string;
    propertyName: string;
    developer: string;
    city: string;
    locality: string;
  } | null;
  shownProperties: DisplayProperty[];
  discussedProperties: DisplayProperty[];
  brokerInfo: {
    name: string;
    phone: string;
    email: string;
  };
  appointment: {
    status: 'NONE' | 'PENDING_BROKER_INFO' | 'REQUESTED' | 'CONFIRMED';
    propertyId: string;
    developer: string;
    brokerPhone: string;
  };
  lead: {
    status: 'NEW' | 'QUALIFIED' | 'PROPERTY_INTERESTED' | 'APPOINTMENT_REQUESTED' | 'APPOINTMENT_CONFIRMED';
    propertyId: string;
    notes: string;
  };
  lastUserIntent: string;
  pendingAction: string | null;
  isCorrection: boolean;
}

interface GeminiLiveHookReturn {
  voiceState: GeminiVoiceState;
  messages: Message[];
  displayProperties: DisplayProperty[];
  isConnected: boolean;
  amplitude: number;
  intentScore: number;
  isBookingActive: boolean;
  bookingProperty: DisplayProperty | null;
  selectedPropertyId: string | null;
  conversationId: string;
  connect: () => Promise<void>;
  disconnect: () => void;
  sendText: (text: string) => void;
  selectProperty: (property: DisplayProperty) => Promise<void>;
  confirmBooking: (name: string, phone: string, date: string, time: string) => Promise<void>;
  rateMessage: (messageId: string, rating: 'up' | 'down') => void;
}

// After updating lead status in conversationStateRef, dispatch a custom event
const dispatchLeadUpdate = (sessionId: string, leadStatus: string, propertyId: string, brokerPhone?: string) => {
  const event = new CustomEvent('elena:lead_update', {
    detail: {
      sessionId,
      leadStatus,
      propertyId,
      brokerPhone,
      timestamp: new Date().toISOString(),
    }
  });
  window.dispatchEvent(event);
  console.log('[LEAD] Dispatched lead update:', leadStatus);
};

export function useGeminiLive(
  apiKey: string,
  allProperties: any[] = []
): GeminiLiveHookReturn {

  // â”€â”€ State â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [voiceState, setVoiceState] = useState<GeminiVoiceState>('idle');
  const [messages, setMessages] = useState<Message[]>([]);
  const [displayProperties, setDisplayProperties] = useState<DisplayProperty[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [amplitude, setAmplitude] = useState(0);
  const [intentScore, setIntentScore] = useState(0);
  const [isBookingActive, setIsBookingActive] = useState(false);
  const [bookingProperty, setBookingProperty] = useState<DisplayProperty | null>(null);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);

  // â”€â”€ Refs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const wsRef = useRef<WebSocket | null>(null);
  const setupDoneRef = useRef(false);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number>(0);
  const nextPlayTimeRef = useRef<number>(0);
  const reconnectCountRef = useRef<number>(0);
  const reconnectTimerRef = useRef<NodeJS.Timeout | null>(null);
  const sessionIdRef = useRef<string>(`conv_${Date.now()}`);
  const currentElenaMsgRef = useRef<string>('');
  const elenaMsgIdRef = useRef<string>('');
  const userMsgIdRef = useRef<string>('');
  const displayPropsRef = useRef<DisplayProperty[]>([]);
  const ratingsRef = useRef<Record<string, 'up' | 'down'>>({});
  const hasStartedRef = useRef(false);
  const activeAudioNodesRef = useRef<AudioBufferSourceNode[]>([]);

  // Phase 3 Metrics
  const metricsRef = useRef({
    startTime: Date.now(),
    successfulSelections: 0,
    rejectedProperties: 0,
    toolFailures: 0,
    searchCriteriaChanges: 0,
    moreOptionsRequested: 0,
  });

  const latencyMetricsRef = useRef({
    speech_start: 0,
    user_stop: 0,
    turn_complete: 0,
    first_input_transcript: 0,
    first_output_transcript: 0,
    first_audio_chunk: 0,
  });

  const conversationStateRef = useRef<ConversationState>({
    sessionId: sessionIdRef.current,
    currentRequirement: {
      city: '', locality: '', budgetMin: 0, budgetMax: 0,
      bedrooms: 0, propertyType: '', purpose: '',
    },
    activeLocation: { city: '', locality: '', previousLocations: [] },
    activeProperty: null,
    shownProperties: [],
    discussedProperties: [],
    brokerInfo: { name: '', phone: '', email: '' },
    appointment: { status: 'NONE', propertyId: '', developer: '', brokerPhone: '' },
    lead: { status: 'NEW', propertyId: '', notes: '' },
    lastUserIntent: '',
    pendingAction: null,
    isCorrection: false,
  });

  // VAD & Playback refs
  const isSpeakingAudioRef = useRef(false);
  const vadSpeakingRef = useRef(false);
  const vadSilenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const vadSpeechStartRef = useRef<number>(0);
  const currentUtteranceRef = useRef<string>('');

  const currentTurnIdRef = useRef<string>('');
  const toolAbortControllerRef = useRef<AbortController | null>(null);

  const processMsgRef = useRef<((data: any) => Promise<void>) | null>(null);
  const handleToolCallRef = useRef<((callId: string, name: string, args: Record<string, any>) => Promise<void>) | null>(null);


  // â”€â”€ Audio: Play PCM from Gemini â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const stopAllAudio = useCallback(() => {
    // Invalidate turn first (from Phase 4)
    currentTurnIdRef.current = `turn_${Date.now()}_interrupted`;
    if (toolAbortControllerRef.current) {
      toolAbortControllerRef.current.abort();
      toolAbortControllerRef.current = null;
    }

    // Capture and clear the node list atomically before stopping anything
    // This prevents onended callbacks from seeing a partially-cleared list
    const nodesToStop = [...activeAudioNodesRef.current];
    activeAudioNodesRef.current = [];

    // Detach onended BEFORE calling stop() so callbacks cannot fire
    nodesToStop.forEach(node => {
      node.onended = null;
      try { node.stop(); } catch (_) { }
    });

    // Reset playback timeline
    if (outputCtxRef.current) {
      nextPlayTimeRef.current = outputCtxRef.current.currentTime;
    }

    isSpeakingAudioRef.current = false;
    setVoiceState('listening');
    console.log('[AUDIO] Stopped', nodesToStop.length, 'audio nodes');
  }, []);

  const playPCM = useCallback((b64: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

    const int16 = new Int16Array(bytes.buffer);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) float32[i] = int16[i] / 32768;

    const buf = ctx.createBuffer(1, float32.length, OUT_SAMPLE_RATE);
    buf.copyToChannel(float32, 0);

    const src = ctx.createBufferSource();
    src.buffer = buf;
    if (analyserRef.current) src.connect(analyserRef.current);
    src.connect(ctx.destination);

    if (latencyMetricsRef.current.first_audio_chunk === 0) {
      latencyMetricsRef.current.first_audio_chunk = Date.now();
      const delay = latencyMetricsRef.current.first_audio_chunk - latencyMetricsRef.current.user_stop;
      console.log(`[VOICE_LATENCY] USER_END_TO_FIRST_AUDIO = ${delay}ms`, latencyMetricsRef.current);
    }

    const startAt = Math.max(ctx.currentTime, nextPlayTimeRef.current);
    src.start(startAt);
    nextPlayTimeRef.current = startAt + buf.duration;
    isSpeakingAudioRef.current = true;
    setVoiceState('speaking');
    activeAudioNodesRef.current.push(src);

    src.onended = () => {
      activeAudioNodesRef.current = activeAudioNodesRef.current.filter(n => n !== src);

      // Only transition to listening if this was a natural end (not a forced stop)
      // If forced stop, onended is null so this code never runs
      if (activeAudioNodesRef.current.length === 0 && isSpeakingAudioRef.current) {
        setTimeout(() => {
          // Double-check nothing new started playing in the 500ms window
          if (activeAudioNodesRef.current.length === 0) {
            isSpeakingAudioRef.current = false;
            setVoiceState('listening');
          }
        }, 500);
      }
    };
  }, []);

  // â”€â”€ Messages â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const addOrUpdateElenaMsg = useCallback((text: string) => {
    const cleanText = transliterateHindi(text.trim());
    if (!cleanText) return;

    setMessages(prev => {
      if (elenaMsgIdRef.current) {
        return prev.map(m => {
          if (m.id === elenaMsgIdRef.current) {
            if (cleanText === m.content || m.content.endsWith(cleanText)) return m;
            if (cleanText.startsWith(m.content)) return { ...m, content: cleanText, timestamp: new Date() };
            return { ...m, content: `${m.content} ${cleanText}`.trim(), timestamp: new Date() };
          }
          return m;
        });
      }
      const id = `elena_${Date.now()}`;
      elenaMsgIdRef.current = id;
      return [...prev, { id, role: 'elena', content: cleanText, timestamp: new Date() }];
    });
  }, []);

  const addUserMsg = useCallback((text: string) => {
    const cleanText = transliterateHindi(text.trim());
    if (!cleanText) return;

    setMessages(prev => {
      if (userMsgIdRef.current) {
        return prev.map(m => {
          if (m.id === userMsgIdRef.current) {
            const mergedContent = mergeOverlappingText(m.content, cleanText);
            return { ...m, content: mergedContent, timestamp: new Date() };
          }
          return m;
        });
      }
      const id = `user_${Date.now()}`;
      userMsgIdRef.current = id;
      return [...prev, { id, role: 'user', content: cleanText, timestamp: new Date() }];
    });
  }, []);

  // â”€â”€ Rating (like/dislike) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const rateMessage = useCallback((messageId: string, rating: 'up' | 'down') => {
    ratingsRef.current[messageId] = rating;
    // Store for eval pipeline
    conversationStore.addRating(sessionIdRef.current, messageId, rating);
  }, []);

  // â”€â”€ Audio Pipeline Cleanup â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const cleanupAudioPipeline = useCallback(() => {
    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    if (vadSilenceTimerRef.current) clearTimeout(vadSilenceTimerRef.current);
    cancelAnimationFrame(animFrameRef.current);

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => { });
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => { });
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING) {
        wsRef.current.close(1000, 'Cleanup');
      }
      wsRef.current.onmessage = null;
      wsRef.current.onclose = null;
      wsRef.current.onerror = null;
      wsRef.current.onopen = null;
      wsRef.current = null;
    }
  }, []);

  // â”€â”€ Disconnect â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const disconnect = useCallback(() => {
    cleanupAudioPipeline();
    setupDoneRef.current = false;
    hasStartedRef.current = false;

    setIsConnected(false);
    setVoiceState('idle');
    setAmplitude(0);
  }, []);

  // â”€â”€ Tool Call Handler â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleToolCall = useCallback(async (
    callId: string,
    name: string,
    args: Record<string, any>
  ) => {
    const thisTurnId = currentTurnIdRef.current;
    console.log('[Tool]', name, args, 'turn:', thisTurnId);

    // Helper to check if this tool call is still relevant
    const isStillCurrentTurn = () => {
      if (thisTurnId !== currentTurnIdRef.current) {
        console.log('[STALE] Discarding result from old turn:', thisTurnId, '!= current:', currentTurnIdRef.current);
        return false;
      }
      return true;
    };

    let result: any = { success: true };

    if (name === 'search_properties') {
      setVoiceState('thinking');
      metricsRef.current.searchCriteriaChanges++;

      const state = conversationStateRef.current;

      // HARD RULE: Always use the established city from state unless explicitly overridden
      if (!args.city && state.activeLocation.city) {
        args.city = state.activeLocation.city;
        console.log('[SEARCH] City not provided by LLM, using state city:', args.city);
      }

      // Update state with whatever city we're using
      if (args.city) {
        state.activeLocation.city = args.city;
        state.currentRequirement.city = args.city;
      }
      if (args.locality) {
        state.activeLocation.locality = args.locality;
        state.currentRequirement.locality = args.locality;
      } else {
        // Carry forward existing locality unless this is clearly a new search
        args.locality = args.locality || state.activeLocation.locality || '';
      }

      // Carry forward BHK and budget from state if not in args
      if (!args.bhk && state.currentRequirement.bedrooms) {
        args.bhk = state.currentRequirement.bedrooms.toString();
      }
      if (!args.max_budget && state.currentRequirement.budgetMax) {
        args.max_budget = state.currentRequirement.budgetMax.toString();
      }

      let filtered = [...allProperties];
      if (args.city) {
        const targetCity = args.city.toLowerCase().trim();

        // Normalize city aliases
        const cityAliases: Record<string, string[]> = {
          'ncr': ['noida', 'gurgaon', 'gurugram', 'delhi', 'faridabad', 'ghaziabad'],
          'gurgaon': ['gurugram', 'gurgaon'],
          'bangalore': ['bengaluru', 'bangalore'],
        };

        const acceptedCities = new Set<string>();
        acceptedCities.add(targetCity);

        for (const [canonical, aliases] of Object.entries(cityAliases)) {
          if (aliases.includes(targetCity) || canonical === targetCity) {
            aliases.forEach(a => acceptedCities.add(a));
            acceptedCities.add(canonical);
          }
        }

        filtered = filtered.filter(p => {
          const pCity = (p.city || '').toLowerCase().trim();
          const pLocation = (p.location || '').toLowerCase();
          return (
            acceptedCities.has(pCity) ||
            [...acceptedCities].some(ac => pLocation.includes(ac))
          );
        });

        // Hard assertion: log anything that still looks wrong
        filtered.forEach(p => {
          const pCity = (p.city || '').toLowerCase();
          const matchedCity = [...acceptedCities].some(ac => pCity.includes(ac) || ac.includes(pCity));
          if (!matchedCity) {
            console.error('[SEARCH] City constraint violation â€” removing:', p.title, p.city);
          }
        });
        filtered = filtered.filter(p => {
          const pCity = (p.city || '').toLowerCase();
          return [...acceptedCities].some(ac => pCity.includes(ac) || ac.includes(pCity));
        });
      }

      if (args.locality) {
        const locLower = args.locality.toLowerCase();
        filtered = filtered.filter(p => p.location?.toLowerCase().includes(locLower) || p.title?.toLowerCase().includes(locLower));
      }
      if (args.bhk) {
        const bhkNum = parseInt(args.bhk.toString().replace(/[^0-9]/g, ''));
        if (!isNaN(bhkNum)) filtered = filtered.filter(p => p.bhk === bhkNum);
      }
      if (args.max_budget) {
        const budgetNum = parseInt(args.max_budget.toString().replace(/[^0-9]/g, ''));
        if (!isNaN(budgetNum)) filtered = filtered.filter(p => p.price <= budgetNum);
      }

      // After city/locality/bhk/budget filtering, exclude already-shown properties
      // only if this appears to be a "show more" request
      const isShowMore = state.lastUserIntent === 'SHOW_MORE';
      if (isShowMore && state.shownProperties.length > 0) {
        const shownIds = new Set(state.shownProperties.map(p => p.id));
        const withoutShown = filtered.filter(p => !shownIds.has(p.id));

        // Only exclude if we still have results. If not, reset and show all.
        if (withoutShown.length > 0) {
          filtered = withoutShown;
          console.log('[SEARCH] Excluded', shownIds.size, 'already-shown properties');
        } else {
          console.log('[SEARCH] No new properties available, showing all again');
        }
      }

      if (filtered.length === 0) {
        result = {
          success: true,
          count: 0,
          properties: [],
          message: `No matching properties found for ${args.city || ''} ${args.locality || ''}.`
        };
      } else {
        const top4 = filtered.slice(0, 4).map((p, i) => ({ ...p, index: i + 1, id: p.id || `mock-${i}` }));

        console.log('[SEARCH] Final results for city:', args.city, 'â†’', top4.map(p => `${p.title} (${p.city})`));

        // Verify all results match the requested city (defensive check)
        const cityMismatches = top4.filter(p => {
          const pCity = (p.city || '').toLowerCase();
          return !pCity.includes(args.city.toLowerCase()) && !args.city.toLowerCase().includes(pCity);
        });
        if (cityMismatches.length > 0) {
          console.error('[SEARCH] CITY MISMATCH in final results:', cityMismatches.map(p => p.city));
        }

        if (!isStillCurrentTurn()) return;

        setDisplayProperties(top4);

        conversationStateRef.current.shownProperties = top4;
        conversationStateRef.current.discussedProperties = [
          ...conversationStateRef.current.discussedProperties,
          ...top4.filter(p => !conversationStateRef.current.discussedProperties.find(d => d.id === p.id))
        ];

        // Attach properties to the active Elena message (or create one if it doesn't exist)
        setMessages(prev => {
          // If Elena already has an active message bubble, attach properties to it
          if (elenaMsgIdRef.current) {
            return prev.map(m =>
              m.id === elenaMsgIdRef.current
                ? { ...m, properties: top4, type: 'carousel' as const }
                : m
            );
          }
          // Otherwise create one
          const id = `elena_${Date.now()}`;
          elenaMsgIdRef.current = id;
          return [
            ...prev,
            {
              id,
              role: 'elena' as const,
              content: '',
              properties: top4,
              type: 'carousel' as const,
              timestamp: new Date(),
            }
          ];
        });

        result = {
          success: true,
          count: top4.length,
          properties: top4.map(p => ({
            index: p.index,
            title: p.title,
            price: p.priceLabel,
            locality: p.location || p.locality,
            bhk: p.bhk,
            area: `${p.area} sqft`,
            status: p.status,
            builder: p.builder,
            rera: p.rera,
            usp: p.usp || '',
            broker: p.broker || { name: 'Contact us', phone: '+91-0000000000', email: 'contact@example.com' },
            source: p.source || 'mock'
          })),
          instruction: 'The data is ready. Start by saying in Hindi: "Ji, yahan kuch properties dekhiye...". Mention price, location, and one compelling USP for each. Note whether it is an exclusive listing or a real market listing.',
        };
      }
      setIntentScore(prev => Math.min(100, prev + 20));
    }

    if (name === 'book_appointment') {
      const state = conversationStateRef.current;
      const hasBrokerPhone = args.broker_phone || state.brokerInfo.phone;

      if (!hasBrokerPhone) {
        // Do NOT proceed. Force Gemini to collect the phone number.
        state.pendingAction = 'WAITING_FOR_BROKER_PHONE';
        state.appointment.status = 'PENDING_BROKER_INFO';

        const ws = wsRef.current;
        if (ws?.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            toolResponse: {
              functionResponses: [{
                id: callId,
                name: 'book_appointment',
                response: {
                  output: {
                    success: false,
                    missing: 'broker_phone',
                    instruction: 'STOP. Do not book yet. Say to the user exactly: "Bilkul. Broker ka number bhej dijiye, main appointment initiate kar deti hoon." Then wait. Do NOT call any other tool.'
                  }
                }
              }]
            }
          }));
        }
        return;
      }

      // Use whichever phone we have
      const brokerPhone = args.broker_phone || state.brokerInfo.phone;
      state.appointment.brokerPhone = brokerPhone;
      state.appointment.status = 'REQUESTED';
      state.lead.status = 'APPOINTMENT_REQUESTED';
      dispatchLeadUpdate(sessionIdRef.current, 'APPOINTMENT_REQUESTED', state.appointment.propertyId, state.appointment.brokerPhone);

      const idx = parseInt(args.property_index ?? '1') - 1;
      const props = displayPropsRef.current;
      const target = props[idx] ?? props[0];

      if (target) {
        setBookingProperty(target);
        setIsBookingActive(true);
        setIntentScore(prev => Math.min(100, prev + 40));

        try {
          if (!isStillCurrentTurn()) return;

          const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}/api/leads/book-appointment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: toolAbortControllerRef.current?.signal,
            body: JSON.stringify({
              lead_id: sessionIdRef.current,
              session_id: sessionIdRef.current, // added session_id for ownership check
              property_id: target.id,
              property_name: target.title,
              date: args.date || 'TBD',
              time: args.time || 'TBD',
              user_name: 'User', // Would be from state if available
              user_phone: 'UserPhone',
              broker_name: target.broker?.name || 'Broker',
              broker_phone: target.broker?.phone || 'Available on request',
              broker_email: 'broker@example.com'
            })
          });

          if (res.ok) {
            conversationStateRef.current.lead.status = 'APPOINTMENT_CONFIRMED';
            dispatchLeadUpdate(sessionIdRef.current, 'APPOINTMENT_CONFIRMED', state.appointment.propertyId, state.appointment.brokerPhone);
            result = {
              success: true,
              message: 'Appointment successfully booked on the backend.',
              next_step: 'Confirm to the user that the appointment is confirmed.'
            };
          } else {
            result = { success: false, error: 'Failed to book appointment on backend' };
          }
        } catch (err) {
          console.error('[book_appointment]', err);
          result = { success: false, error: 'Network error booking appointment' };
        }
      } else {
        result = { success: false, error: 'No property selected' };
      }
    }

    if (name === 'select_property') {
      const idx = parseInt(args.property_index) - 1;
      const props = displayPropsRef.current;
      const target = props[idx];
      if (target) {
        if (!isStillCurrentTurn()) return;

        setSelectedPropertyId(target.id);

        conversationStateRef.current.activeProperty = {
          propertyId: target.id ?? '',
          propertyName: target.title ?? '',
          developer: target.builder ?? '',
          city: target.city ?? '',
          locality: (target.locality || target.location) ?? '',
        };
        conversationStateRef.current.lead.status = 'PROPERTY_INTERESTED';
        conversationStateRef.current.lead.propertyId = target.id;
        dispatchLeadUpdate(sessionIdRef.current, 'PROPERTY_INTERESTED', target.id);

        metricsRef.current.successfulSelections++;
        setIntentScore(prev => Math.min(100, prev + 10));
        try {
          const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/agent/select_property`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: toolAbortControllerRef.current?.signal,
            body: JSON.stringify({ session_id: sessionIdRef.current, property_id: target.id })
          });
          const data = await res.json();
          if (data.success) {
            result = {
              success: true,
              property_context: data.context,
              instruction: `You now have the full verified details for ${data.context.title}. Answer the user's question using ONLY these details. If they ask about something not in these details (like maintenance cost, exact possession date if missing, etc.), DO NOT hallucinate or infer. Say that information is currently unavailable.`
            };
          } else {
            result = { success: false, error: 'Could not fetch property details' };
          }
        } catch (e) {
          metricsRef.current.toolFailures++;
          result = { success: false, error: 'API Error' };
        }
      } else {
        metricsRef.current.toolFailures++;
        result = { success: false, error: 'Invalid property index' };
      }
    }

    if (name === 'reject_property') {
      const idx = parseInt(args.property_index) - 1;
      const props = displayPropsRef.current;
      const target = props[idx];
      if (target) {
        metricsRef.current.rejectedProperties++;
        // We could call a backend endpoint to track rejected properties here if needed.
        result = { success: true, message: `Property ${target.title} noted as rejected.` };
      } else {
        metricsRef.current.toolFailures++;
        result = { success: false, error: 'Invalid property index' };
      }
    }

    if (name === 'get_market_intel') {
      const MARKET: Record<string, any> = {
        'noida': { avg_psf: 6800, growth: '+18%', hot: ['Sector 150', 'Sector 137'], sentiment: 'Bullish' },
        'gurgaon': { avg_psf: 9500, growth: '+14%', hot: ['Dwarka Expressway', 'Golf Course Rd'], sentiment: 'Premium' },
        'mumbai': { avg_psf: 22000, growth: '+11%', hot: ['Powai', 'Thane', 'Chembur'], sentiment: 'NRI driven' },
        'bangalore': { avg_psf: 8200, growth: '+17%', hot: ['Whitefield', 'Sarjapur'], sentiment: 'IT demand very strong' },
        'pune': { avg_psf: 8000, growth: '+13%', hot: ['Hinjewadi', 'Kharadi'], sentiment: 'Growing' },
        'hyderabad': { avg_psf: 8500, growth: '+20%', hot: ['Gachibowli', 'Hitech City'], sentiment: 'FAANG driven' },
      };
      const key = args.city?.toLowerCase().replace(' ncr', '') ?? '';
      result = MARKET[key] ?? { avg_psf: 7000, growth: '+12%', sentiment: 'Stable' };
    }

    if (name === 'end_conversation') {
      // Store full conversation in conversationStore for eval
      const allMsgs = await new Promise<Message[]>(resolve => {
        setMessages(prev => { resolve(prev); return prev; });
      });

      conversationStore.saveConversation({
        sessionId: sessionIdRef.current,
        messages: allMsgs,
        outcome: args.outcome,
        summary: args.summary,
        ratings: ratingsRef.current,
        intentScore: intentScore,
        timestamp: new Date().toISOString(),
      });

      // Call backend to save lead
      try {
        await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/agent/end-session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversation_id: sessionIdRef.current,
            summary: args.summary,
            outcome: args.outcome,
            messages: allMsgs.map(m => ({ role: m.role, content: m.content })),
            ratings: ratingsRef.current,
            intent_score: intentScore,
            metrics: {
              ...metricsRef.current,
              durationSeconds: Math.floor((Date.now() - metricsRef.current.startTime) / 1000)
            }
          }),
        });
      } catch (e) { console.error('[end_conversation] backend save failed:', e); }

      result = { success: true };

      // Let Elena finish speaking the farewell message, then disconnect cleanly
      setTimeout(() => {
        disconnect();
      }, 3000);
    }

    // CRITICAL: Send tool result back to Gemini immediately
    const ws = wsRef.current;
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        toolResponse: {
          functionResponses: [{
            id: callId,
            name: name,
            response: { output: result },
          }],
        },
      }));
    }
  }, [addOrUpdateElenaMsg, playPCM, disconnect]);

  // â”€â”€ Message processor â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const processMsg = useCallback(async (data: any) => {

    // Setup complete
    if (data.setupComplete !== undefined && !setupDoneRef.current) {
      setupDoneRef.current = true;
      setVoiceState('listening');

      // Prompt the agent to start or resume the conversation
      const ws = wsRef.current;
      if (ws?.readyState === WebSocket.OPEN) {
        let msg = 'Conversation started. Please introduce yourself and greet me warmly now.';

        if (hasStartedRef.current) {
          // It's a reconnect/resume
          msg = '[CONVERSATION RESUMED â€” CONTINUE THE EXISTING CONVERSATION. DO NOT GREET AGAIN.]\n';
          try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}/api/agent/state/${sessionIdRef.current}`);
            if (res.ok) {
              const backendData = await res.json();
              const state = backendData.state;
              if (state) {
                msg += `Current requirements:\n`;
                if (state.city) msg += `City: ${state.city}\n`;
                if (state.locality_hint) msg += `Locality: ${state.locality_hint}\n`;
                if (state.budget) msg += `Budget: ${state.budget}\n`;
                if (state.bhk) msg += `BHK: ${state.bhk}\n`;
                msg += `Turn count: ${state.turn_count}\n`;
                if (state.selected_property_id) msg += `Selected property: ${state.selected_property_id}\n`;
              }
            }
          } catch (e) {
            console.error('[setupComplete] failed to fetch state', e);
          }
          msg += 'Do NOT ask for information already known. Do NOT greet.';
        } else {
          hasStartedRef.current = true;
        }

        ws.send(JSON.stringify({
          clientContent: {
            turns: [{ role: 'user', parts: [{ text: msg }] }],
            turnComplete: true,
          },
        }));
        setVoiceState('thinking');
      }
      return;
    }

    // Audio parts
    const parts: any[] = data.serverContent?.modelTurn?.parts ?? [];
    for (const part of parts) {
      if (part.inlineData?.data) playPCM(part.inlineData.data);
    }

    // Output transcription (what Elena actually said out loud)
    const outTx = data.serverContent?.outputTranscription?.text;
    if (outTx?.trim()) {
      if (latencyMetricsRef.current.first_output_transcript === 0) {
        latencyMetricsRef.current.first_output_transcript = Date.now();
      }
      userMsgIdRef.current = ''; // User turn finished
      addOrUpdateElenaMsg(outTx.trim());
    }

    // Input transcription (what user actually said)
    const inTx = data.serverContent?.inputTranscription?.text;
    if (inTx?.trim()) {
      // New user turn starts â€” invalidate all previous async work
      currentTurnIdRef.current = `turn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      console.log('[TURN] New turn started:', currentTurnIdRef.current);

      // Abort any in-flight fetch from previous turn
      if (toolAbortControllerRef.current) {
        toolAbortControllerRef.current.abort();
        console.log('[TURN] Aborted previous fetch');
      }
      toolAbortControllerRef.current = new AbortController();

      if (latencyMetricsRef.current.first_input_transcript === 0) {
        latencyMetricsRef.current.first_input_transcript = Date.now();
      }
      setVoiceState('thinking'); // visually indicates processing to user
      elenaMsgIdRef.current = ''; // Elena turn finished
      addUserMsg(inTx.trim());

      // Extract phone number if present
      const phoneMatch = inTx.match(/\b[6-9]\d{9}\b/);
      if (phoneMatch) {
        conversationStateRef.current.brokerInfo.phone = phoneMatch[0];
        conversationStateRef.current.pendingAction = null;
        console.log('[STATE] Broker phone captured:', phoneMatch[0]);
      }

      // Extract budget if present (e.g. "2 crore", "50 lakh", "1.5 crore")
      const croreMatch = inTx.match(/(\d+(?:\.\d+)?)\s*crore/i);
      const lakhMatch = inTx.match(/(\d+(?:\.\d+)?)\s*lakh/i);
      if (croreMatch) {
        conversationStateRef.current.currentRequirement.budgetMax = parseFloat(croreMatch[1]) * 10000000;
      } else if (lakhMatch) {
        conversationStateRef.current.currentRequirement.budgetMax = parseFloat(lakhMatch[1]) * 100000;
      }

      // Extract BHK if present
      const bhkMatch = inTx.match(/(\d)\s*bhk/i);
      if (bhkMatch) {
        conversationStateRef.current.currentRequirement.bedrooms = parseInt(bhkMatch[1]);
      }

      currentUtteranceRef.current = mergeOverlappingText(currentUtteranceRef.current, inTx.trim());
    }

    // Turn complete â€” finalize message, reset for next
    if (data.serverContent?.turnComplete) {
      latencyMetricsRef.current.turn_complete = Date.now();
      userMsgIdRef.current = '';

      const utterance = currentUtteranceRef.current;
      if (utterance) {
        const turnId = `turn_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}/api/agent/track_turn`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            turn_id: turnId,
            user_text: utterance,
            session_id: sessionIdRef.current,
          })
        }).then(res => res.json())
          .then(({ state: backendState }) => {
            console.log('[Turn Tracked] Authoritative State:', backendState);

            // Merge backend state into local conversationStateRef
            const localState = conversationStateRef.current;

            if (backendState.city) {
              localState.activeLocation.city = backendState.city;
              localState.currentRequirement.city = backendState.city;
            }
            if (backendState.locality_hint) {
              localState.activeLocation.locality = backendState.locality_hint;
            }
            if (backendState.intent) {
              localState.lastUserIntent = backendState.intent;
            }
            if (backendState.selected_property_id && localState.shownProperties.length > 0) {
              const found = localState.shownProperties.find(p => p.id === backendState.selected_property_id);
              if (found) {
                localState.activeProperty = {
                  propertyId: found.id ?? '',
                  propertyName: found.title ?? '',
                  developer: found.builder ?? '',
                  city: found.city ?? '',
                  locality: (found.locality || found.location) ?? '',
                };
              }
            }
            if (backendState.pending_action) {
              localState.pendingAction = backendState.pending_action;
            }
            if (backendState.is_correction) {
              localState.isCorrection = backendState.is_correction;
            } else {
              localState.isCorrection = false;
            }

            // Build override message and send to Gemini as silent context injection
            const overrideText = buildStateOverrideMessage(localState);

            const ws = wsRef.current;
            if (ws?.readyState === WebSocket.OPEN && overrideText) {
              ws.send(JSON.stringify({
                clientContent: {
                  turns: [{
                    role: 'user',
                    parts: [{ text: overrideText }]
                  }],
                  turnComplete: false,
                },
              }));
              console.log('[STATE INJECT] Sent state override to Gemini');
            }
          })
          .catch(err => console.error('[track_turn]', err));
      }
      currentUtteranceRef.current = '';

      // Reset latency metrics for next turn
      latencyMetricsRef.current = {
        speech_start: 0,
        user_stop: 0,
        turn_complete: 0,
        first_input_transcript: 0,
        first_output_transcript: 0,
        first_audio_chunk: 0,
      };
    }

    // Gemini interrupted user (barge-in) or user interrupted Gemini
    if (data.serverContent?.interrupted) {
      console.log('[BARGE-IN] Gemini detected user interruption');
      stopAllAudio();
      // Reset message refs so next Elena response starts a fresh message bubble
      elenaMsgIdRef.current = '';
      currentElenaMsgRef.current = '';
    }

    // FUNCTION CALLS â€” process all
    if (data.toolCall?.functionCalls) {
      for (const call of data.toolCall.functionCalls) {
        handleToolCallRef.current?.(call.id, call.name, call.args ?? {});
      }
    }

  }, [playPCM, stopAllAudio, addOrUpdateElenaMsg, addUserMsg, handleToolCall]);

  // â”€â”€ VAD: Voice Activity Detection â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleVAD = useCallback((rms: number) => {
    const isSpeaking = rms > VAD_SPEECH_THRESHOLD;

    if (isSpeaking && !vadSpeakingRef.current) {
      // Speech started
      vadSpeakingRef.current = true;
      vadSpeechStartRef.current = Date.now();
      if (latencyMetricsRef.current.speech_start === 0) latencyMetricsRef.current.speech_start = Date.now();

      if (vadSilenceTimerRef.current) {
        clearTimeout(vadSilenceTimerRef.current);
        vadSilenceTimerRef.current = null;
      }
    }

    if (!isSpeaking && vadSpeakingRef.current) {
      // Silence detected â€” start countdown for UI update ONLY
      if (!vadSilenceTimerRef.current) {
        vadSilenceTimerRef.current = setTimeout(() => {
          vadSpeakingRef.current = false;
          vadSilenceTimerRef.current = null;
          if (latencyMetricsRef.current.user_stop === 0) latencyMetricsRef.current.user_stop = Date.now();
        }, VAD_SILENCE_MS);
      }
    }
  }, []);


  // â”€â”€ Connect â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const connect = useCallback(async () => {
    if (!apiKey) { console.error('[Elena] No API key'); return; }
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    // GUARANTEE NO DUPLICATE AUDIO PIPELINES
    cleanupAudioPipeline();

    setVoiceState('connecting');
    setupDoneRef.current = false;

    // Audio output context
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    const outCtx = new AudioCtx({ sampleRate: OUT_SAMPLE_RATE });
    if (outCtx.state === 'suspended') await outCtx.resume();
    outputCtxRef.current = outCtx;
    nextPlayTimeRef.current = outCtx.currentTime;

    const analyser = outCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.connect(outCtx.destination);
    analyserRef.current = analyser;

    // Amplitude polling for waveform
    const poll = () => {
      const arr = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(arr);
      setAmplitude(arr.reduce((s, v) => s + v, 0) / arr.length / 255);
      animFrameRef.current = requestAnimationFrame(poll);
    };
    poll();

    // WebSocket
    const ws = new WebSocket(`${WS_URL}?key=${apiKey}`);
    wsRef.current = ws;

    ws.onopen = async () => {
      console.log('[Elena] WS open');

      // Get mic
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1,
            sampleRate: IN_SAMPLE_RATE,
          },
        });
        streamRef.current = stream;
      } catch (err) {
        console.error('[Elena] Mic denied:', err);
        setVoiceState('error');
        ws.close();
        return;
      }

      // Send setup with compressed prompt + tools + transcription instructions
      const systemPrompt = buildCompressedSystemPrompt() + '\n\nCRITICAL: ALWAYS transcribe user speech and your own speech in Latin/Roman script (Hinglish/English). DO NOT output Devanagari Hindi characters. Speak naturally in Hinglish.';
      ws.send(JSON.stringify({
        setup: {
          model: 'models/gemini-2.5-flash-native-audio-latest',
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Aoede' }
              },
            },
          },
          systemInstruction: { parts: [{ text: systemPrompt }] },
          tools: ELENA_TOOLS,
          outputAudioTranscription: {},
          inputAudioTranscription: {},
        },
      }));

      // Input audio context with VAD
      const inCtx = new AudioCtx({ sampleRate: IN_SAMPLE_RATE });
      if (inCtx.state === 'suspended') await inCtx.resume();
      inputCtxRef.current = inCtx;

      const micSrc = inCtx.createMediaStreamSource(stream);
      const sink = inCtx.createMediaStreamDestination();
      const processor = inCtx.createScriptProcessor(BUFFER_SIZE, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (!setupDoneRef.current) return;
        if (wsRef.current?.readyState !== WebSocket.OPEN) return;
        if (isSpeakingAudioRef.current) return;

        const raw = e.inputBuffer.getChannelData(0);

        // RMS for VAD
        let sum = 0;
        for (let i = 0; i < raw.length; i++) sum += raw[i] * raw[i];
        const rms = Math.sqrt(sum / raw.length);
        handleVAD(rms);

        // Encode and send â€” Gemini server handles echo cancellation
        const pcm16 = new Int16Array(raw.length);
        for (let i = 0; i < raw.length; i++) {
          pcm16[i] = Math.max(-0x8000, Math.min(0x7FFF, raw[i] * 0x7FFF));
        }
        const bytes = new Uint8Array(pcm16.buffer);

        let binary = '';
        const chunkSize = 8192;
        for (let offset = 0; offset < bytes.byteLength; offset += chunkSize) {
          binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
        }
        const b64 = btoa(binary);

        wsRef.current?.send(JSON.stringify({
          realtimeInput: {
            mediaChunks: [{
              mimeType: 'audio/pcm;rate=16000',
              data: b64,
            }],
          },
        }));
      };

      micSrc.connect(processor);
      processor.connect(sink);

      setIsConnected(true);
      setVoiceState('listening');
      reconnectCountRef.current = 0;
    };

    ws.onmessage = async (event) => {
      let text: string;
      if (event.data instanceof Blob) text = await event.data.text();
      else if (event.data instanceof ArrayBuffer) text = new TextDecoder().decode(event.data);
      else text = event.data;
      try { processMsgRef.current?.(JSON.parse(text)); } catch { /* non-JSON, ignore */ }
    };

    ws.onerror = (e) => {
      console.error('[Elena] WS error:', e);
    };

    ws.onclose = (e) => {
      console.log(`[Elena] WS closed: ${e.code} ${e.reason}`);
      setIsConnected(false);
      setVoiceState('idle');
      setupDoneRef.current = false;

      // Exponential backoff reconnect (max 5 attempts)
      if (e.code !== 1000 && reconnectCountRef.current < 5) {
        const delay = Math.min(1000 * Math.pow(2, reconnectCountRef.current), 30000);
        reconnectCountRef.current++;
        console.log(`[Elena] Reconnecting in ${delay}ms (attempt ${reconnectCountRef.current})`);
        reconnectTimerRef.current = setTimeout(() => connect(), delay);
      }
    };
  }, [apiKey, processMsg, handleVAD, cleanupAudioPipeline]);


  // â”€â”€ Select property (called from UI click) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const selectProperty = useCallback(async (property: any) => {
    setSelectedPropertyId(property.id);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}/api/agent/select_property`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionIdRef.current, property_id: property.id })
      });
      // Removing clientContent state injection as per Phase 3 architecture correction
    } catch (e) { console.error('[selectProperty]', e); }
  }, []);

  // â”€â”€ Send text message â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const sendText = useCallback((text: string) => {
    if (!text.trim()) return;
    if (wsRef.current?.readyState !== WebSocket.OPEN) {
      console.warn('[Elena] Cannot send text: WebSocket is not open');
      return;
    }
    addUserMsg(text);
    wsRef.current.send(JSON.stringify({
      clientContent: {
        turns: [{ role: 'user', parts: [{ text }] }],
        turnComplete: true,
      },
    }));
    setVoiceState('thinking');
  }, [addUserMsg]);



  // â”€â”€ Confirm booking (called from BookingForm UI) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const confirmBooking = useCallback(async (
    name: string, phone: string, date: string, time: string
  ) => {
    const prop = bookingProperty;
    if (!prop) return;

    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/leads/book-appointment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          property_name: prop.title,
          broker_name: prop.broker?.name || "Contact us",
          broker_email: prop.broker?.email || "contact@example.com",
          broker_phone: prop.broker?.phone || "+91-0000000000",
          user_name: name,
          user_phone: phone,
          date,
          time,
          session_id: sessionIdRef.current,
        }),
      });
    } catch (e) { console.error('[confirmBooking]', e); }

    setIsBookingActive(false);

    // Tell Gemini booking is confirmed so it can acknowledge
    sendText(`Booking confirmed for ${prop.title} on ${date} at ${time}`);
  }, [bookingProperty, sendText]);

  // Keep displayPropsRef in sync for tool calls
  useEffect(() => {
    displayPropsRef.current = displayProperties;
  }, [displayProperties]);

  useEffect(() => {
    processMsgRef.current = processMsg;
  }, [processMsg]);

  useEffect(() => {
    handleToolCallRef.current = handleToolCall;
  }, [handleToolCall]);

  return {
    voiceState, messages, displayProperties, isConnected,
    amplitude, intentScore, isBookingActive, bookingProperty, selectedPropertyId,
    conversationId: sessionIdRef.current,
    connect, disconnect, sendText, selectProperty, confirmBooking, rateMessage,
  };
}
