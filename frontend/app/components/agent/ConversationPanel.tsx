'use client';

import { useEffect, useRef, memo, useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import PropertyCard from '../properties/PropertyCard';
import PropertyCarousel from './PropertyCarousel';
import AppointmentFlow from './AppointmentFlow';
import { Property, Message } from '../../lib/types';
import Link from 'next/link';
import { Clock, Phone, Calendar, ExternalLink } from 'lucide-react';

export type TabType = 'transcript' | 'properties' | 'leads';

export interface ConversationMessage extends Message {
  // Extended message types for vision agent
  type?: 'text' | 'carousel' | 'appointment' | 'search-loading';
  properties?: Property[];
  searchQuery?: string;
  appointmentProperty?: Property;
}

interface ConversationPanelProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  messages: ConversationMessage[];
  properties: Property[];
  onRate?: (messageId: string, rating: 'up' | 'down') => void;
  onBookVisit?: (prop: Property) => void;
  onAppointmentConfirmed?: (details: any) => void;
  selectedPropertyId?: string | null;
  onPropertySelect?: (prop: Property) => void;
  sessionId?: string;
}

// Derive session leads from messages
function deriveSessionLeads(messages: ConversationMessage[]) {
  const leads: { property: string; status: string; time: string }[] = [];
  messages.forEach(m => {
    if (m.role === 'elena') {
      if (m.content.toLowerCase().includes('broker') || m.content.toLowerCase().includes('enquiry')) {
        leads.push({ property: 'Broker Enquiry', status: 'INQUIRED', time: m.timestamp instanceof Date ? m.timestamp.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '' });
      }
      if (m.content.toLowerCase().includes('site visit') || m.content.toLowerCase().includes('appointment confirmed') || m.content.toLowerCase().includes('confirm')) {
        leads.push({ property: 'Site Visit', status: 'APPOINTMENT BOOKED', time: m.timestamp instanceof Date ? m.timestamp.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '' });
      }
    }
  });
  return leads;
}

// Memoized message bubble
const MessageBubble = memo(({ msg, sessionId, onRate, onBookVisit, onAppointmentConfirmed, selectedPropertyId, onPropertySelect }: {
  msg: ConversationMessage;
  sessionId?: string;
  onRate?: (messageId: string, rating: 'up' | 'down') => void;
  onBookVisit?: (prop: Property) => void;
  onAppointmentConfirmed?: (details: any) => void;
  selectedPropertyId?: string | null;
  onPropertySelect?: (prop: Property) => void;
}) => {
  const [rating, setRating] = useState<'up' | 'down' | null>(null);

  const handleRate = useCallback((r: 'up' | 'down') => {
    setRating(r);
    onRate?.(msg.id, r);
  }, [msg.id, onRate]);
  const time = msg.timestamp instanceof Date
    ? msg.timestamp.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : '';

  // Search loading card
  if (msg.type === 'search-loading') {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ padding: '12px 16px', border: '1px solid var(--border)', background: 'var(--bg-primary)', marginBottom: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
          <div style={{ width: 28, height: 28, background: 'var(--bg-dark)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-serif)', fontSize: '1rem', fontWeight: 600 }}>N</div>
          <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
            ðŸ” Searching properties in <strong>{msg.searchQuery}</strong>...
          </span>
        </div>
        <div style={{ height: 3, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
          <motion.div
            style={{ height: '100%', background: 'var(--text-accent)', borderRadius: 2 }}
            animate={{ width: ['0%', '100%'] }}
            transition={{ duration: 1.8, ease: 'easeInOut', repeat: Infinity }}
          />
        </div>
      </motion.div>
    );
  }

  // Carousel card
  if (msg.type === 'carousel' && msg.properties) {
    return (
      <div style={{ marginBottom: '8px' }}>
        {msg.content && (
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', marginBottom: '8px' }}>
            <div style={{ width: 28, height: 28, flexShrink: 0, background: 'var(--bg-dark)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-serif)', fontSize: '1rem', fontWeight: 600 }}>N</div>
            <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.02rem', color: 'var(--text-primary)', lineHeight: 1.65, margin: 0 }}>
              {msg.content}
            </p>
          </div>
        )}
        <PropertyCarousel
          properties={msg.properties}
          onBookVisit={onBookVisit}
          selectedPropertyId={selectedPropertyId}
          onPropertySelect={onPropertySelect}
        />
      </div>
    );
  }

  // Appointment card
  if (msg.type === 'appointment' && msg.appointmentProperty) {
    return (
      <div style={{ marginBottom: '8px' }}>
        {msg.content && (
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', marginBottom: '8px' }}>
            <div style={{ width: 28, height: 28, flexShrink: 0, background: 'var(--bg-dark)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-serif)', fontSize: '1rem', fontWeight: 600 }}>N</div>
            <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.02rem', color: 'var(--text-primary)', lineHeight: 1.65, margin: 0 }}>
              {msg.content}
            </p>
          </div>
        )}
        <AppointmentFlow
          property={msg.appointmentProperty}
          sessionId={sessionId}
          onConfirmed={onAppointmentConfirmed}
        />
      </div>
    );
  }

  // Normal message
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start' }}
    >
      <div style={{ display: 'flex', gap: '10px', flexDirection: msg.role === 'user' ? 'row-reverse' : 'row', maxWidth: '88%' }}>
        {msg.role === 'elena' && (
          <div style={{ width: 28, height: 28, flexShrink: 0, background: 'var(--bg-dark)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-serif)', fontSize: '1rem', fontWeight: 600 }}>
            N
          </div>
        )}
        <div style={{
          background: msg.role === 'user' ? '#F5EDE8' : 'transparent',
          borderLeft: msg.role === 'user' ? '2px solid var(--text-accent)' : 'none',
          padding: msg.role === 'user' ? '12px 16px' : '0',
        }}>
          <p style={{
            fontFamily: msg.role === 'elena' ? 'var(--font-serif)' : 'var(--font-sans)',
            fontSize: msg.role === 'elena' ? '1.02rem' : '0.92rem',
            color: msg.role === 'elena' ? 'var(--text-primary)' : 'var(--text-primary)',
            lineHeight: 1.7, margin: 0,
          }}>
            {msg.content}
            {msg.isStreaming && <span className="streaming-cursor" />}
          </p>
          <span style={{
            display: 'block', fontFamily: 'var(--font-sans)', fontSize: '0.6rem',
            color: 'var(--text-muted)', marginTop: '6px',
            textAlign: msg.role === 'user' ? 'right' : 'left', letterSpacing: '0.05em',
          }}>
            {time}
          </span>

        </div>
      </div>
    </motion.div>
  );
});
MessageBubble.displayName = 'MessageBubble';

// Greeting card shown before first message
const GreetingCard = memo(() => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    style={{ border: '1px solid var(--border)', padding: '20px', marginBottom: '24px', display: 'flex', gap: '14px' }}
  >
    <div style={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', background: 'var(--text-accent)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-serif)', fontSize: '1.1rem', fontWeight: 700 }}>N</div>
    <div>
      <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '6px' }}>Namaste! Main Elena hoon.</div>
      <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.7 }}>
        Aap Hindi, English, ya Hinglish mein baat kar sakte hain. Kya dhundh rahe hain aaj?
        <br />
        <em style={{ fontSize: '0.78rem' }}>Say "show me flats in Noida" or "Gurgaon mein 3BHK dikhao"</em>
      </div>
    </div>
  </motion.div>
));
GreetingCard.displayName = 'GreetingCard';

export default function ConversationPanel({
  activeTab, setActiveTab, messages, properties, sessionId, onRate, onBookVisit, onAppointmentConfirmed, selectedPropertyId, onPropertySelect
}: ConversationPanelProps) {
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const sessionLeads = deriveSessionLeads(messages);

  // Auto-scroll on new messages
  useEffect(() => {
    if (activeTab === 'transcript') {
      transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeTab]);

  // Virtualize: show only last 30 messages for perf
  const displayMessages = messages.slice(-30);
  const hasMessages = messages.length > 0;

  const tabs: { id: TabType; label: string; badge?: number }[] = [
    { id: 'transcript', label: 'Conversation' },
    { id: 'properties', label: 'Properties', badge: properties.length > 0 ? properties.length : undefined },
    { id: 'leads', label: 'Leads', badge: sessionLeads.length > 0 ? sessionLeads.length : undefined },
  ];

  const handleTabChange = useCallback((tab: TabType) => setActiveTab(tab), [setActiveTab]);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: 'var(--white)', borderLeft: '1px solid var(--border)' }}>

      {/* Sticky tabs */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 10,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)',
        padding: '0 32px', background: 'var(--white)', flexShrink: 0,
      }}>
        <div style={{ display: 'flex' }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              style={{
                padding: '16px 0', marginRight: '32px', background: 'transparent', border: 'none',
                borderBottom: `2px solid ${activeTab === tab.id ? 'var(--text-accent)' : 'transparent'}`,
                fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 600,
                letterSpacing: '0.1em', textTransform: 'uppercase',
                color: activeTab === tab.id ? 'var(--text-accent)' : 'var(--text-muted)',
                cursor: 'pointer', transition: 'all 0.2s', position: 'relative',
              }}
            >
              {tab.label}
              {tab.badge !== undefined && (
                <motion.span
                  initial={{ scale: 0 }} animate={{ scale: 1 }}
                  style={{
                    position: 'absolute', top: 10, right: -14,
                    background: 'var(--text-accent)', color: 'white',
                    fontSize: '0.56rem', fontWeight: 700, padding: '2px 5px', lineHeight: 1,
                  }}
                >
                  {tab.badge}
                </motion.span>
              )}
            </button>
          ))}
        </div>
        
        {/* Download Transcript Button */}
        {activeTab === 'transcript' && hasMessages && (
          <button
            onClick={() => {
              const text = messages.map(m => `[${m.role.toUpperCase()}] ${m.content}`).join('\n\n');
              const blob = new Blob([text], { type: 'text/plain' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `elena_conversation_${new Date().getTime()}.txt`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            style={{
              padding: '6px 12px', background: 'var(--bg-secondary)', border: '1px solid var(--border)',
              fontFamily: 'var(--font-sans)', fontSize: '0.7rem', color: 'var(--text-primary)',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
            }}
          >
            Download
          </button>
        )}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px' }}>
        <AnimatePresence mode="wait">

          {/* â”€â”€ Conversation â”€â”€ */}
          {activeTab === 'transcript' && (
            <motion.div key="transcript" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}
              style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
            >
              {!hasMessages && <GreetingCard />}

              {/* Quick suggestion chips â€” hidden once user starts talking */}
              {!hasMessages && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                  {[
                    '2BHK in Noida under 60L',
                    'Gurgaon Sector 43 flats',
                    'Compare DLF vs Godrej',
                    'Current Bangalore prices',
                    'Book site visit',
                  ].map(chip => (
                    <button
                      key={chip}
                      style={{
                        border: '1px solid var(--border)', padding: '6px 14px',
                        fontFamily: 'var(--font-sans)', fontSize: '0.72rem',
                        background: 'transparent', color: 'var(--text-muted)',
                        cursor: 'pointer', transition: 'all 0.15s',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--text-accent)'; e.currentTarget.style.color = 'var(--text-accent)'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-muted)'; }}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}

              {displayMessages.map(msg => (
                <MessageBubble
                  key={msg.id}
                  msg={msg}
                  sessionId={sessionId}
                  onRate={onRate}
                  onBookVisit={onBookVisit}
                  onAppointmentConfirmed={onAppointmentConfirmed}
                  selectedPropertyId={selectedPropertyId}
                  onPropertySelect={onPropertySelect}
                />
              ))}
              <div ref={transcriptEndRef} />
            </motion.div>
          )}

          {/* â”€â”€ Properties â”€â”€ */}
          {activeTab === 'properties' && (
            <motion.div key="properties" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              {properties.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '5rem 2rem' }}>
                  <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Ask Elena.</div>
                  <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                    Mention a city, budget, or configuration<br />and properties will appear here.
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                    Based on your conversation
                  </div>
                  {properties.map((prop, i) => (
                    <motion.div key={prop.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                      <PropertyCard property={prop} />
                    </motion.div>
                  ))}
                </>
              )}
            </motion.div>
          )}

          {/* â”€â”€ Leads â”€â”€ */}
          {activeTab === 'leads' && (
            <motion.div key="leads" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              {sessionLeads.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
                  <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>No active leads yet.</div>
                  <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                    Ask Elena to book a site visit or contact a broker.
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', letterSpacing: '0.1em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '1.5rem' }}>
                    {sessionLeads.length} lead{sessionLeads.length > 1 ? 's' : ''} from this session
                  </div>
                  {sessionLeads.map((lead, i) => (
                    <div key={i} style={{ padding: '1rem', border: '1px solid var(--border)', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>{lead.property}</div>
                        <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', color: 'var(--text-accent)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{lead.status}</div>
                      </div>
                      <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Clock size={10} /> {lead.time}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ border: '1px solid var(--border)', padding: '1.5rem', background: 'var(--bg-primary)' }}>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', letterSpacing: '0.1em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '1rem' }}>Quick Actions</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {[
                    { icon: <Phone size={13} />, label: 'Call Broker', sub: 'Connect directly with assigned broker' },
                    { icon: <Calendar size={13} />, label: 'Book Site Visit', sub: 'Schedule a property visit' },
                  ].map(action => (
                    <button key={action.label} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem', border: '1px solid var(--border)', background: 'white', cursor: 'pointer', textAlign: 'left', transition: 'border-color 0.2s' }}
                      onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--text-accent)')}
                      onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
                    >
                      <div style={{ color: 'var(--text-accent)' }}>{action.icon}</div>
                      <div>
                        <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-primary)' }}>{action.label}</div>
                        <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-muted)' }}>{action.sub}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <Link href="/leads" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.875rem', fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-accent)', textDecoration: 'none', border: '1px solid var(--text-accent)', transition: 'all 0.2s' }}>
                <ExternalLink size={13} /> View Full Pipeline
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
