"use client";

import { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, MicOff, Volume2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ConversationPanel, { TabType, ConversationMessage } from '../components/agent/ConversationPanel';
import BuilderAlert from '../components/agent/BuilderAlert';
import NarratedTour from '../components/agent/NarratedTour';
import { Property } from '../lib/types';
import { getBuilderByName, isRiskyBuilder } from '../lib/builderData';
import { useGeminiLive } from "../lib/hooks/useGeminiLive";
import { mockProperties } from '../lib/mockData';

const LANGUAGES = ['Hindi', 'English', 'Hinglish', 'Tamil', 'Punjabi', 'Telugu'];

// ─── Enhanced Intent Detection ───────────────────────────────────────────────
const SHOW_INTENTS   = ['dikhao', 'dikhaiye', 'dikkaho', 'dikkhao', 'show me', 'show the', 'dekhna hai', 'photos dikhao', 'images dikhao', 'property dikhao', 'flat dikhao', 'options dikhao', 'list karo', 'batao', 'search karo'];
const SEARCH_INTENTS = ['dhundho', 'dhundo', 'chahiye', 'find', 'kya available', 'kya hai', 'mujhe', 'mujko', 'mujhe chahiye', 'dena hai', 'lena hai', 'looking for'];
const BOOK_INTENTS   = ['appointment', 'visit book', 'milna hai', 'meeting fix', 'broker se milna', 'book karo', 'visit lagao', 'site visit', 'meeting book', 'appointment fix', 'kal milna', 'schedule karo', 'book visit'];

function detectIntent(text: string) {
  const lower = text.toLowerCase();
  if (BOOK_INTENTS.some(w => lower.includes(w))) return 'book';
  if (SHOW_INTENTS.some(w => lower.includes(w))) return 'show';
  if (SEARCH_INTENTS.some(w => lower.includes(w))) return 'search';
  return null;
}

function extractCityFromText(text: string): string | null {
  const cityMap: Record<string, string> = {
    'noida': 'Noida', 'nida': 'Noida', 'gurgaon': 'Gurgaon', 'gurugram': 'Gurgaon',
    'delhi': 'Delhi', 'mumbai': 'Mumbai', 'bombay': 'Mumbai',
    'bangalore': 'Bangalore', 'bengaluru': 'Bangalore', 'blore': 'Bangalore',
    'pune': 'Pune', 'hyderabad': 'Hyderabad', 'hyd': 'Hyderabad',
    'chennai': 'Chennai', 'madras': 'Chennai', 'kolkata': 'Kolkata',
    'ahmedabad': 'Ahmedabad', 'faridabad': 'Faridabad', 'dwarka': 'Dwarka',
    'greater noida': 'Greater Noida', 'noida ext': 'Noida Extension',
  };
  const lower = text.toLowerCase();
  for (const [key, city] of Object.entries(cityMap)) {
    if (lower.includes(key)) return city;
  }
  return null;
}

function extractBHK(text: string): number | null {
  const match = text.match(/(\d)\s*bhk/i);
  if (match) return parseInt(match[1]);
  if (text.includes('1 room') || text.includes('1bhk')) return 1;
  if (text.includes('2 room') || text.includes('do bhk') || text.includes('2bhk')) return 2;
  if (text.includes('3 room') || text.includes('teen bhk') || text.includes('3bhk')) return 3;
  if (text.includes('4 room') || text.includes('char bhk') || text.includes('4bhk')) return 4;
  return null;
}

function extractBudget(text: string): { min: number; max: number } | null {
  const lower = text.toLowerCase();
  if (lower.includes('under 40') || lower.includes('40 lakh') || lower.includes('40l')) return { min: 0, max: 4000000 };
  if (lower.includes('under 50') || lower.includes('50 lakh') || lower.includes('50l')) return { min: 0, max: 5000000 };
  if (lower.includes('under 70') || lower.includes('70 lakh') || lower.includes('70l')) return { min: 0, max: 7000000 };
  if (lower.includes('under 80') || lower.includes('80 lakh') || lower.includes('80l')) return { min: 0, max: 8000000 };
  if (lower.includes('under 1 cr') || lower.includes('1 crore') || lower.includes('1cr')) return { min: 0, max: 10000000 };
  if (lower.includes('under 1.5 cr') || lower.includes('1.5 crore')) return { min: 0, max: 15000000 };
  if (lower.includes('under 2 cr') || lower.includes('2 crore') || lower.includes('2cr')) return { min: 0, max: 20000000 };
  if (lower.includes('under 3 cr') || lower.includes('3 crore')) return { min: 0, max: 30000000 };
  if (lower.includes('luxury') || lower.includes('premium') || lower.includes('high end')) return { min: 20000000, max: Infinity };
  return null;
}

function filterPropertiesByText(text: string): Property[] {
  let filtered = [...mockProperties];
  const city = extractCityFromText(text);
  const bhk  = extractBHK(text);
  const budget = extractBudget(text);

  if (city) {
    const cityLower = city.toLowerCase();
    filtered = filtered.filter(p =>
      p.city.toLowerCase().includes(cityLower) ||
      p.location.toLowerCase().includes(cityLower) ||
      (cityLower === 'noida' && (p.city.toLowerCase().includes('delhi') || p.city.toLowerCase().includes('ncr')))
    );
  }
  if (bhk) filtered = filtered.filter(p => p.bhk === bhk);
  if (budget) {
    filtered = filtered.filter(p => p.price >= (budget.min || 0) && p.price <= (budget.max || Infinity));
  }

  // Always return at least some results (fallback to all)
  return (filtered.length > 0 ? filtered : mockProperties).slice(0, 6);
}

// ─── Natural broker response for search results ───────────────────────────────
function buildBrokerResponse(text: string, results: Property[], city: string | null): string {
  const count = results.length;
  const bhk   = extractBHK(text);

  const openers = [
    `Haan ji! Ek second — meri database mein check karti hoon...`,
    `Bilkul! Main abhi dekh rahi hoon aapke liye...`,
    `Haan, let me search — ek second...`,
    `Ji haan, main abhi property dhundh rahi hoon...`,
  ];

  if (count === 0) {
    return `Hmm, is waqt ${city || 'is area'} mein matching property nahi mili. Budget ya area thoda change karein toh options aayenge — kya main Gurgaon ya Bangalore bhi dekh loon?`;
  }

  const firstProp = results[0];
  const priceStr  = firstProp.priceLabel || `₹${(firstProp.price / 10000000).toFixed(1)}Cr`;

  if (count === 1) {
    return `${openers[0]} ${city ? city + ' mein' : ''} ek perfect option mili hai — ${firstProp.title}, ${priceStr} mein. ${firstProp.bhk}BHK, ${firstProp.area.toLocaleString('en-IN')} sqft. Dekhiye yeh details!`;
  }

  const bhkStr = bhk ? `${bhk}BHK ` : '';
  return `${openers[Math.floor(Math.random() * openers.length)]} ${city ? city + ' mein' : ''} ${bhkStr}${count} options mili hain! Starting from ${priceStr}. Yeh dekhiye — sab ke sab RERA registered hain. Kaunsa acha lagta hai aapko?`;
}

const RISKY_BUILDER_NAMES = ['supertech', 'hdil', 'unitech', 'omaxe', 'parsvnath'];

// ─── Small waveform bars under the orb ─────────────────────────────────────

// ─── Small waveform bars under the orb ─────────────────────────────────────
function WaveformBars({ state }: { state: string }) {
  return (
    <div className="waveform-container">
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className={`waveform-bar state-${state}`}
          style={{ animationDelay: `${i * 0.08}s` }}
        />
      ))}
    </div>
  );
}

const STATUS_TEXT: Record<string, string> = {
  idle:       'Naina is ready. Tap to speak.',
  listening:  'Listening...',
  speaking:   'Naina is speaking...',
  processing: 'Searching best options...',
};

export default function AgentPage() {
  const [apiKey] = useState(process.env.NEXT_PUBLIC_GEMINI_API_KEY || '');
  const geminiAgent = useGeminiLive(apiKey, mockProperties);

  const [activeTab, setActiveTab] = useState<TabType>('transcript');
  const [activeLangIdx, setActiveLangIdx] = useState(0);
  const [inputText, setInputText] = useState('');
  const [voiceState, setVoiceState] = useState<'idle' | 'listening' | 'processing' | 'speaking'>('idle');
  const [interimText, setInterimText] = useState('');
  const [builderAlert, setBuilderAlert] = useState<ReturnType<typeof getBuilderByName>>(undefined);
  const [showTour, setShowTour] = useState(false);
  const [tourProperty, setTourProperty] = useState<Property | null>(null);

  const [visionMessages, setVisionMessages] = useState<ConversationMessage[]>([]);
  const [displayProperties, setDisplayProperties] = useState<Property[]>([]);
  const [lastDiscussedProperty, setLastDiscussedProperty] = useState<Property | null>(null);

  const recognitionRef = useRef<any>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // ── Lock body scroll when on agent page ────────────────────────────────────
  useEffect(() => {
    document.body.classList.add('agent-page-active');
    return () => document.body.classList.remove('agent-page-active');
  }, []);

  // ── Language is now manually selected by the user ───────────────────────────

  // ── Sync gemini speaking state ──────────────────────────────────────────────
  useEffect(() => {
    if (geminiAgent.isConnected) {
      let mappedState: 'idle' | 'listening' | 'processing' | 'speaking' = 'listening';
      if (geminiAgent.voiceState === 'speaking') mappedState = 'speaking';
      if (geminiAgent.voiceState === 'thinking') mappedState = 'processing';
      setVoiceState(mappedState);
    } else if (voiceState !== 'idle') {
      // Don't override if we're in a manual state
    }
  }, [geminiAgent.isConnected, geminiAgent.voiceState]);

  // ── Web Speech API setup ────────────────────────────────────────────────────
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;

    const rec = new SR();
    rec.continuous  = false;
    rec.interimResults = true;
    rec.lang = 'en-IN';

    rec.onresult = (event: any) => {
      const transcript = Array.from(event.results as any[]).map((r: any) => r[0].transcript).join('');
      setInterimText(transcript);
      if ((event.results as any)[event.results.length - 1].isFinal) {
        handleSend(transcript);
        setInterimText('');
      }
    };
    rec.onend = () => { if (voiceState === 'listening') setVoiceState('idle'); };
    rec.onerror = () => setVoiceState('idle');
    recognitionRef.current = rec;
    return () => { rec.abort(); };
  }, []);

  const startListening = useCallback(() => {
    setVoiceState('listening');
    try { recognitionRef.current?.start(); } catch (e) { console.error(e); }
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setVoiceState('idle');
  }, []);

  const handleMicClick = useCallback(() => {
    if (voiceState === 'listening') {
      stopListening();
      if (geminiAgent.isConnected) geminiAgent.disconnect();
    } else if (voiceState === 'idle') {
      if (!geminiAgent.isConnected) geminiAgent.connect();
      startListening();
    }
  }, [voiceState, startListening, stopListening, geminiAgent]);

  const addVisionMessage = useCallback((msg: ConversationMessage) => {
    setVisionMessages(prev => [...prev, msg]);
  }, []);

  const handleSend = useCallback((text?: string) => {
    const msgText = (text || inputText).trim();
    if (!msgText) return;
    if (!text) setInputText('');
    setBuilderAlert(undefined);

    const userMsg: ConversationMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: msgText,
      timestamp: new Date(),
      type: 'text',
    };
    addVisionMessage(userMsg);

    const intent = detectIntent(msgText);
    const city   = extractCityFromText(msgText);

    if (intent === 'book') {
      const propertyToBook = lastDiscussedProperty || filterPropertiesByText(msgText)[0] || mockProperties[0];
      setLastDiscussedProperty(propertyToBook);

      // Immediate broker-style response
      addVisionMessage({
        id: `naina-${Date.now()}`,
        role: 'naina',
        content: `Bilkul! Main ${propertyToBook.builder} ke saath ${city || propertyToBook.city} ke liye appointment fix karti hoon. Bas aapka naam aur phone number chahiye — main directly call karke confirm kar deta hoon.`,
        timestamp: new Date(),
        type: 'appointment',
        appointmentProperty: propertyToBook,
      });
      setActiveTab('leads');

    } else if (intent === 'show' || intent === 'search') {
      // Loading state — natural broker filler
      setVoiceState('processing');
      const fillers = [
        city ? `${city} mein search kar rahi hoon... ek second!` : 'Database check kar rahi hoon — ek second!',
        'Main abhi property dhundh rahi hoon aapke liye...',
        'Ruko, abhi check karti hoon!',
      ];
      const fillerMsg: ConversationMessage = {
        id: `filler-${Date.now()}`,
        role: 'naina',
        content: fillers[Math.floor(Math.random() * fillers.length)],
        timestamp: new Date(),
        type: 'text',
      };
      addVisionMessage(fillerMsg);

      // Short 900ms delay then show results (feels fast but gives "searching" feel)
      setTimeout(() => {
        setVoiceState('idle');
        const results = filterPropertiesByText(msgText);
        setDisplayProperties(results);
        if (results.length > 0) setLastDiscussedProperty(results[0]);

        const brokerResponse = buildBrokerResponse(msgText, results, city);

        addVisionMessage({
          id: `carousel-${Date.now()}`,
          role: 'naina',
          content: brokerResponse,
          timestamp: new Date(Date.now() + 1),
          type: results.length > 0 ? 'carousel' : 'text',
          properties: results,
        });

        setActiveTab('properties');
      }, 900);

    } else {
      // Builder risk check
      const riskyName = RISKY_BUILDER_NAMES.find(n => msgText.toLowerCase().includes(n));
      if (riskyName) {
        const builderData = getBuilderByName(riskyName);
        if (builderData && isRiskyBuilder(riskyName)) setBuilderAlert(builderData);
      }

      // Send to AI agent
      geminiAgent.sendText(msgText);
    }
  }, [inputText, lastDiscussedProperty, addVisionMessage, geminiAgent, setActiveTab]);

  // Merge all messages in time order
  const allMessages: ConversationMessage[] = [
    ...geminiAgent.messages
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      .map(m => ({ ...m, type: 'text' as const })),
    ...visionMessages,
  ].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  const mergedProperties = displayProperties.length > 0 ? displayProperties : (geminiAgent.displayProperties as unknown as Property[]);
  const orbState = geminiAgent.isConnected
    ? (geminiAgent.voiceState === 'speaking' ? 'speaking' : 'listening')
    : voiceState;

  return (
    <>
      {/* Narrated Tour Overlay */}
      <AnimatePresence>
        {showTour && tourProperty && (
          <NarratedTour property={tourProperty} onClose={() => setShowTour(false)} />
        )}
      </AnimatePresence>

      {/* ── FULL-VIEWPORT LAYOUT — no scroll ── */}
      <div style={{
        display: 'flex',
        height: 'calc(100vh - 72px)',
        overflow: 'hidden',
        backgroundColor: 'var(--bg-primary)',
        marginTop: '72px', /* accounts for fixed navbar */
      }}>

        {/* ── LEFT PANEL ── */}
        <div
          className="agent-left-panel"
          style={{
            width: '40%',
            minWidth: '320px',
            borderRight: '1px solid var(--border)',
            padding: '32px 28px',
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: 'var(--bg-primary)',
            position: 'relative',
          }}
        >
          {/* Identity */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.62rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--text-muted)', marginBottom: '8px' }}>
              — YOUR AI PROPERTY ADVISOR
            </div>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(1.6rem, 2.5vw, 2.2rem)', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px', lineHeight: 1.1 }}>
              Talk to <em style={{ color: 'var(--text-accent)' }}>Naina.</em>
            </h1>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginTop: '12px' }}>
              {['English', 'Hindi', 'Hinglish'].map((lang, idx) => (
                <button
                  key={lang}
                  onClick={() => setActiveLangIdx(idx)}
                  style={{
                    fontFamily: 'var(--font-sans)', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.05em',
                    padding: '4px 10px', borderRadius: '12px', border: '1px solid',
                    borderColor: activeLangIdx === idx ? 'var(--text-accent)' : 'var(--border)',
                    backgroundColor: activeLangIdx === idx ? 'var(--text-accent)' : 'transparent',
                    color: activeLangIdx === idx ? 'white' : 'var(--text-muted)',
                    cursor: 'pointer', transition: 'all 0.2s',
                  }}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {/* Secondary waveform bars below orb */}
          <WaveformBars state={orbState} />

          {/* Status line */}
          <AnimatePresence mode="wait">
            <motion.div
              key={voiceState}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              style={{ textAlign: 'center', fontFamily: 'var(--font-sans)', fontSize: '0.78rem', fontStyle: 'italic', color: 'var(--text-muted)', marginBottom: '16px', marginTop: '4px' }}
            >
              {STATUS_TEXT[voiceState] || STATUS_TEXT.idle}
            </motion.div>
          </AnimatePresence>

          {/* Builder Alert */}
          <AnimatePresence>
            {builderAlert != null && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ marginBottom: '12px' }}>
                <BuilderAlert builder={builderAlert} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mic button */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <button
                onClick={handleMicClick}
                className={voiceState === 'listening' ? 'mic-btn-listening' : ''}
                style={{
                  width: 54, height: 54, borderRadius: '50%',
                  background: voiceState === 'listening' ? 'var(--text-accent)' : voiceState === 'speaking' ? 'var(--bg-dark)' : 'transparent',
                  border: voiceState === 'idle' ? '1.5px solid var(--text-primary)' : 'none',
                  color: voiceState === 'idle' ? 'var(--text-primary)' : 'white',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: voiceState === 'processing' ? 'not-allowed' : 'pointer',
                  position: 'relative', transition: 'all 0.2s',
                  opacity: voiceState === 'processing' ? 0.5 : 1,
                }}
              >
                {geminiAgent.voiceState === 'speaking' ? <Volume2 size={20} /> : voiceState === 'listening' ? <Mic size={20} /> : <MicOff size={20} />}
              </button>
            </div>
          </div>

          {/* Interim text */}
          <AnimatePresence>
            {interimText && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                style={{ textAlign: 'center', fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-muted)', fontStyle: 'italic', marginBottom: '12px', padding: '0 16px' }}
              >
                "{interimText}"
              </motion.div>
            )}
          </AnimatePresence>

          {/* Text input */}
          <div style={{ borderBottom: '1px solid var(--border)', display: 'flex', gap: '10px', paddingBottom: '10px', marginBottom: '16px' }}>
            <input
              ref={inputRef}
              type="text"
              placeholder="Ask about any property, price, area..."
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', fontFamily: 'var(--font-sans)', fontSize: '0.88rem', color: 'var(--text-primary)' }}
            />
            <button
              onClick={() => handleSend()}
              disabled={!inputText.trim()}
              style={{ background: 'transparent', border: 'none', fontFamily: 'var(--font-sans)', fontSize: '0.7rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: inputText.trim() ? 'var(--text-accent)' : 'var(--text-muted)', cursor: inputText.trim() ? 'pointer' : 'default', transition: 'color 0.2s', flexShrink: 0 }}
            >
              Send
            </button>
          </div>

          {/* Quick prompts */}
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.6rem', letterSpacing: '0.1em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>Try asking</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
              {[
                'Mujhe Noida mein flat dikhao',
                'Gurgaon Sector 43 property dikhao',
                'Appointment book karo broker se',
                '3BHK under 2Cr',
                'Compare DLF vs Godrej',
              ].map(prompt => (
                <button key={prompt} onClick={() => { setInputText(prompt); setTimeout(() => inputRef.current?.focus(), 50); }}
                  style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', border: '1px solid var(--border)', padding: '4px 9px', backgroundColor: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', transition: 'all 0.15s' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--text-accent)'; e.currentTarget.style.color = 'var(--text-accent)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-muted)'; }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Connection indicator */}
          <div style={{ paddingTop: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <motion.div
              animate={geminiAgent.isConnected ? { scale: [1, 1.5, 1], opacity: [1, 0.4, 1] } : {}}
              transition={{ duration: 2, repeat: Infinity }}
              style={{ width: 7, height: 7, borderRadius: '50%', background: geminiAgent.isConnected ? '#4CAF50' : 'var(--text-muted)', flexShrink: 0 }}
            />
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.62rem', color: 'var(--text-muted)' }}>
              {geminiAgent.isConnected ? 'Naina online' : 'Connecting...'}
            </span>
          </div>
        </div>

        {/* ── RIGHT PANEL — 60% scrollable ── */}
        <div
          className="agent-right-panel"
          style={{ flex: 1, backgroundColor: 'var(--white)', minWidth: 0 }}
        >
          <ConversationPanel
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            messages={allMessages}
            properties={mergedProperties}
            onRate={geminiAgent.rateMessage}
            selectedPropertyId={geminiAgent.selectedPropertyId}
            onPropertySelect={geminiAgent.selectProperty as any}
            onBookVisit={(prop) => {
              setLastDiscussedProperty(prop);
              addVisionMessage({
                id: `naina-book-${Date.now()}`,
                role: 'naina',
                content: `Bilkul! Main ${prop.builder} ke saath appointment fix karti hoon. Neeche details bhar dein:`,
                timestamp: new Date(),
                type: 'appointment',
                appointmentProperty: prop,
              });
              setActiveTab('transcript');
            }}
            onAppointmentConfirmed={(details) => {
              addVisionMessage({
                id: `naina-conf-${Date.now()}`,
                role: 'naina',
                content: `Ho gaya! ${details.date} ko ${details.time} baje ka appointment confirm ho gaya. Broker ka wait karenge. Koi aur help chahiye?`,
                timestamp: new Date(),
                type: 'text',
              });
            }}
          />
        </div>
      </div>
    </>
  );
}
