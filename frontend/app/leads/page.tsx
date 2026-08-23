'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Phone, Mail, Calendar, MapPin, ChevronRight, MessageSquare, Check, Clock, Home, Zap } from 'lucide-react';
import { scoreIntent } from '../lib/intentScoring';
import IntentScorer from '../components/leads/IntentScorer';
import { useLeads } from '../lib/hooks/useLeads';
import { Loader } from '../components/ui/Loader';
import { ErrorState } from '../components/ui/ErrorState';
import { EmptyState } from '../components/ui/EmptyState';

const STATUSES = ['NEW', 'QUALIFIED', 'PROPERTY_INTERESTED', 'APPOINTMENT_REQUESTED', 'APPOINTMENT_CONFIRMED', 'FOLLOW_UP'];

function ActivityDot({ type }: { type: string }) {
  const iconMap: Record<string, React.ReactNode> = {
    view: <Home size={11} />, search: <Clock size={11} />, inquiry: <MessageSquare size={11} />,
    email: <Mail size={11} />, call: <Phone size={11} />, calendar: <Calendar size={11} />, check: <Check size={11} />,
  };
  return (
    <div style={{
      width: 24, height: 24, borderRadius: '50%', backgroundColor: 'var(--bg-primary)',
      border: '1px solid var(--border)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', color: 'var(--text-accent)', flexShrink: 0,
    }}>
      {iconMap[type] ?? <Clock size={11} />}
    </div>
  );
}

function StatusDot({ status }: { status: string }) {
  const STATUS_COLORS: Record<string, string> = {
    'NEW': 'gray',
    'QUALIFIED': 'blue',
    'PROPERTY_INTERESTED': 'purple',
    'APPOINTMENT_REQUESTED': 'amber',
    'APPOINTMENT_CONFIRMED': 'green',
    'FOLLOW_UP': 'coral',
  };
  
  const statusUpper = status.toUpperCase();
  const colorName = STATUS_COLORS[statusUpper] || 'gray';
  
  const hexMap: Record<string, string> = {
    'gray': '#9E9E9E',
    'blue': '#2196F3',
    'purple': '#9C27B0',
    'amber': '#FF9800',
    'green': '#4CAF50',
    'coral': '#FF7F50',
  };
  
  const hexColor = hexMap[colorName] || '#9E9E9E';
  
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{
        width: 8, height: 8, borderRadius: '50%',
        background: hexColor,
        boxShadow: `0 0 0 2px ${hexColor}33`,
        animation: statusUpper === 'APPOINTMENT_CONFIRMED' ? 'pulse 2s infinite' : 'none',
      }} />
      <span style={{ 
        fontFamily: 'var(--font-sans)', fontSize: '0.62rem',
        letterSpacing: '0.08em', color: 'var(--text-muted)',
        textTransform: 'uppercase',
      }}>
        {statusUpper.replace(/_/g, ' ')}
      </span>
    </div>
  );
}

function LeadCard({ lead, onClick, onDragEnd }: { lead: any; onClick: () => void; onDragEnd?: (id: string, to: string) => void }) {
  const [hovered, setHovered] = useState(false);

  // Intent score fallback if missing
  const intentLabel = lead.intent_score > 70 ? 'hot' : lead.intent_score > 40 ? 'warm' : 'cold';
  const scoreBgMap: any = { cold: '#6B6560', warm: '#D4922A', hot: '#B5481A' };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        backgroundColor: 'var(--white)',
        border: `1px solid ${hovered ? 'var(--text-accent)' : 'var(--border)'}`,
        padding: '1.25rem', cursor: 'pointer',
        transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
        boxShadow: hovered ? '0 4px 24px rgba(181,72,26,0.08)' : 'none',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
        <div style={{
          width: 32, height: 32, backgroundColor: 'var(--bg-dark)', color: 'var(--white)',
          fontFamily: 'var(--font-serif)', fontSize: '0.9rem', fontWeight: 600,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          {lead.user_name?.[0] || 'U'}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)' }}>{lead.user_name}</div>
          <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>{lead.user_phone || lead.budget}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: scoreBgMap[intentLabel], padding: '3px 8px', flexShrink: 0 }}>
          <Zap size={9} color="#fff" fill="#fff" />
          <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.58rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#fff' }}>
            {intentLabel} Â· {Math.round(lead.intent_score)}
          </span>
        </div>
      </div>
      
      <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '0.25rem', fontWeight: 600 }}>{lead.property_name}</div>
      <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
        <MapPin size={10} /> {lead.city}
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <StatusDot status={lead.status} />
      </div>
      
      <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-primary)', fontWeight: 500 }}>
          {lead.broker_name || 'Unassigned Broker'} {lead.broker_phone ? `- ${lead.broker_phone}` : ''}
        </span>
        <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', color: 'var(--text-muted)' }}>
          How contacted: Via Elena Voice Agent
        </span>
      </div>
      <div style={{ marginTop: '0.5rem', fontFamily: 'var(--font-sans)', fontSize: '0.65rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
        <Clock size={10} /> {new Date(lead.created_at).toLocaleString()}
      </div>
    </motion.div>
  );
}

function LeadDrawer({ lead, onClose, onUpdateStatus }: { lead: any; onClose: () => void, onUpdateStatus: (id: string, status: string) => void }) {
  return (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(26,26,24,0.4)', zIndex: 200, backdropFilter: 'blur(2px)' }}
      />
      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        style={{
          position: 'fixed', right: 0, top: 0, bottom: 0, width: '480px', maxWidth: '100vw',
          backgroundColor: 'var(--bg-primary)', borderLeft: '1px solid var(--border)',
          zIndex: 201, overflowY: 'auto', display: 'flex', flexDirection: 'column',
        }}
      >
        <div style={{ padding: '2rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', letterSpacing: '0.12em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              LEAD DETAIL
            </span>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.75rem', marginTop: '0.5rem', color: 'var(--text-primary)', margin: '0.5rem 0 0' }}>{lead.user_name}</h2>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ flex: 1, padding: '2rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <span style={{
            fontFamily: 'var(--font-sans)', fontSize: '0.65rem', fontWeight: 600,
            letterSpacing: '0.12em', backgroundColor: 'var(--text-accent)', color: 'var(--white)',
            padding: '4px 12px', textTransform: 'uppercase', alignSelf: 'flex-start',
          }}>
            {lead.status}
          </span>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', letterSpacing: '0.1em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '1rem' }}>Property</div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.3rem', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>{lead.property_name}</div>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <MapPin size={13} /> {lead.city}
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', letterSpacing: '0.1em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '1rem' }}>Assigned Broker</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem', color: 'var(--text-primary)' }}>{lead.broker_name || 'Unassigned'}</div>
              {lead.broker_phone && (
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <a href={`tel:${lead.broker_phone}`} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontFamily: 'var(--font-sans)', fontSize: '0.7rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-primary)', border: '1px solid var(--border)', padding: '6px 12px', textDecoration: 'none' }}>
                    <Phone size={12} /> Call
                  </a>
                </div>
              )}
            </div>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{lead.broker_phone}</div>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.5rem', display: 'flex', gap: '1rem', flexDirection: 'column' }}>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', letterSpacing: '0.1em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Actions</div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              {STATUSES.map(s => (
                <button 
                  key={s}
                  onClick={() => onUpdateStatus(lead.id, s)}
                  disabled={lead.status === s}
                  style={{ flex: 1, padding: '0.5rem', backgroundColor: lead.status === s ? 'var(--bg-dark)' : 'transparent', color: lead.status === s ? 'var(--white)' : 'var(--text-primary)', border: '1px solid var(--border)', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: '0.6rem', fontWeight: 600, textTransform: 'uppercase', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}

export default function LeadsPage() {
  const [selectedLead, setSelectedLead] = useState<any>(null);
  const { leads, summary, loading, updateLeadStatus } = useLeads();
  
  if (loading && !leads.length) return <Loader fullPage message="Loading leads pipeline..." />;

  const leadsByStatus = (status: string) => leads.filter(l => l.status === status);

  return (
    <div style={{ backgroundColor: 'var(--bg-primary)', minHeight: '100vh', paddingTop: '72px' }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '4rem 2rem' }}>

        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: '4rem' }}>
          <span className="section-label" style={{ display: 'block', marginBottom: '1rem' }}>Â§ 06 / LEAD PIPELINE</span>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: 0 }}>
              Your <em style={{ color: 'var(--text-accent)' }}>Leads.</em>
            </h1>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.9rem', color: 'var(--text-muted)', maxWidth: '400px', lineHeight: 1.6, margin: 0 }}>
              Track every enquiry from first contact to site visit. Real-time pipeline powered by Elena.
            </p>
          </div>
        </motion.div>

        {summary && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', borderTop: '1px solid var(--border)', marginBottom: '5rem' }}>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ padding: '2rem', borderRight: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', letterSpacing: '0.12em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '1rem' }}>Total Leads</div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>{summary.total_leads}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} style={{ padding: '2rem', borderRight: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', letterSpacing: '0.12em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '1rem' }}>Appointments</div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>{summary.appointments}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} style={{ padding: '2rem', borderRight: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', letterSpacing: '0.12em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '1rem' }}>Site Visited</div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>{summary.site_visited}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} style={{ padding: '2rem', borderBottom: '1px solid var(--border)' }}>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', letterSpacing: '0.12em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '1rem' }}>Hot Leads</div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>{summary.hot_leads}</div>
          </motion.div>
        </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '3rem', alignItems: 'start' }}>
          <div style={{ overflowX: 'auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(200px, 1fr))', gap: '1.5rem' }}>
              {STATUSES.map((status, colIdx) => {
                const cols = leadsByStatus(status);
                return (
                  <div key={status}>
                    <div style={{ paddingBottom: '1rem', borderBottom: `2px solid ${colIdx === 3 ? 'var(--text-accent)' : 'var(--border)'}`, marginBottom: '1.5rem' }}>
                      <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.6rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: colIdx === 3 ? 'var(--text-accent)' : 'var(--text-muted)', marginBottom: '0.25rem' }}>{status}</div>
                      <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--text-primary)' }}>{cols.length}</div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {cols.map(lead => <LeadCard key={lead.id} lead={lead} onClick={() => setSelectedLead(lead)} />)}
                      {cols.length === 0 && (
                        <div style={{ padding: '2rem', textAlign: 'center', border: '1px dashed var(--border)', fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>No leads</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {selectedLead && (
          <LeadDrawer 
            lead={selectedLead} 
            onClose={() => setSelectedLead(null)} 
            onUpdateStatus={(id, status) => {
              updateLeadStatus(id, status);
              setSelectedLead({...selectedLead, status});
            }}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
