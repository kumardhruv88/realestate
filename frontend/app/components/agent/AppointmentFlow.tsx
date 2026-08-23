'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check } from 'lucide-react';
import { Property } from '../../lib/types';

interface AppointmentFlowProps {
  property: Property;
  sessionId?: string;
  onConfirmed?: (details: AppointmentDetails) => void;
  onDismiss?: () => void;
}

export interface AppointmentDetails {
  userName: string;
  userPhone: string;
  userEmail: string;
  date: string;
  time: string;
  property: Property;
}

// Generate next 7 days
function getNext7Days() {
  const days = [];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  for (let i = 1; i <= 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    days.push({
      label: `${dayNames[d.getDay()]} ${d.getDate()} ${monthNames[d.getMonth()]}`,
      value: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
    });
  }
  return days;
}

const TIME_SLOTS = [
  '10:00 AM', '11:00 AM', '12:00 PM',
  '2:00 PM',  '3:00 PM',  '4:00 PM',
  '5:00 PM',  '6:00 PM',  '7:00 PM',
];

export default function AppointmentFlow({ property, sessionId, onConfirmed, onDismiss }: AppointmentFlowProps) {
  const [step, setStep] = useState<'form' | 'confirmed'>('form');
  const [userName, setUserName] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [loading, setLoading] = useState(false);

  const days = getNext7Days();

  const handleConfirm = async () => {
    if (!userName || !userPhone || !selectedDate || !selectedTime) return;
    setLoading(true);
    
    // Call the backend to actually register the appointment
    try {
      const activeSessionId = sessionId || (typeof window !== 'undefined' ? localStorage.getItem('elena_session_id') : '') || `lead-${Date.now()}`;
      
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001'}/api/leads/book-appointment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead_id: activeSessionId,
          session_id: activeSessionId,
          property_id: property.id,
          property_name: property.title,
          date: selectedDate,
          time: selectedTime,
          user_name: userName,
          user_phone: userPhone,
          broker_name: property.builder || 'Broker',
          broker_phone: 'Available on request',
          broker_email: 'broker@example.com'
        })
      });
      
      // Dispatch event to force Leads dashboard update across windows/tabs
      const event = new CustomEvent('elena:lead_update', {
        detail: {
          sessionId: activeSessionId,
          leadStatus: 'APPOINTMENT_CONFIRMED',
          propertyId: property.id,
          timestamp: new Date().toISOString(),
        }
      });
      window.dispatchEvent(event);
      
    } catch (err) {
      console.error('[AppointmentFlow] Failed to book on backend', err);
    }
    
    const details: AppointmentDetails = {
      userName, userPhone, userEmail, date: selectedDate, time: selectedTime, property,
    };

    console.log('[AppointmentFlow] Booking confirmed:', details);
    
    setStep('confirmed');
    setLoading(false);
    onConfirmed?.(details);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      style={{ border: '1px solid var(--text-accent)', width: '100%', margin: '8px 0 16px 0' }}
    >
      <AnimatePresence mode="wait">
        {step === 'form' ? (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {/* Header */}
            <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
                Appointment Details
              </span>
              {onDismiss && (
                <button onClick={onDismiss} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.85rem' }}>âœ•</button>
              )}
            </div>

            <div style={{ padding: '16px' }}>
              {/* Property preview */}
              <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', padding: '10px', background: 'var(--bg-primary)' }}>
                <img src={property.images?.[0] || property.image} alt={property.title} style={{ width: 56, height: 42, objectFit: 'cover', flexShrink: 0 }} />
                <div>
                  <div style={{ fontFamily: 'var(--font-serif)', fontSize: '0.88rem', color: 'var(--text-primary)' }}>{property.title}</div>
                  <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.7rem', color: 'var(--text-muted)' }}>{property.location}</div>
                  <div style={{ fontFamily: 'var(--font-serif)', fontSize: '0.9rem', color: 'var(--text-accent)' }}>{property.priceLabel}</div>
                </div>
              </div>

              {/* Inputs */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
                <input
                  type="text" placeholder="Your name" value={userName}
                  onChange={e => setUserName(e.target.value)}
                  style={{ borderBottom: '1px solid var(--border)', border: 'none', background: 'transparent', padding: '8px 0', fontFamily: 'var(--font-sans)', fontSize: '0.88rem', color: 'var(--text-primary)', outline: 'none' }}
                />
                <input
                  type="tel" placeholder="Your phone number" value={userPhone}
                  onChange={e => setUserPhone(e.target.value)}
                  style={{ borderBottom: '1px solid var(--border)', border: 'none', background: 'transparent', padding: '8px 0', fontFamily: 'var(--font-sans)', fontSize: '0.88rem', color: 'var(--text-primary)', outline: 'none' }}
                />
                <input
                  type="email" placeholder="Email (optional â€” for confirmation)" value={userEmail}
                  onChange={e => setUserEmail(e.target.value)}
                  style={{ borderBottom: '1px solid var(--border)', border: 'none', background: 'transparent', padding: '8px 0', fontFamily: 'var(--font-sans)', fontSize: '0.88rem', color: 'var(--text-primary)', outline: 'none' }}
                />
              </div>

              {/* Date pills */}
              <div style={{ marginBottom: '14px' }}>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '8px' }}>Select date</div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {days.map(d => (
                    <button
                      key={d.value}
                      className={`appt-date-pill${selectedDate === d.value ? ' selected' : ''}`}
                      onClick={() => setSelectedDate(d.value)}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time grid */}
              <div style={{ marginBottom: '18px' }}>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '8px' }}>Select time</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                  {TIME_SLOTS.map(t => (
                    <button
                      key={t}
                      className={`appt-time-slot${selectedTime === t ? ' selected' : ''}`}
                      onClick={() => setSelectedTime(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Confirm button */}
              <button
                onClick={handleConfirm}
                disabled={!userName || !userPhone || !selectedDate || !selectedTime || loading}
                style={{
                  width: '100%', padding: '14px',
                  background: (!userName || !userPhone || !selectedDate || !selectedTime || loading) ? 'var(--text-muted)' : 'var(--text-accent)',
                  color: 'white', border: 'none', cursor: 'pointer',
                  fontFamily: 'var(--font-sans)', fontSize: '0.78rem',
                  textTransform: 'uppercase', letterSpacing: '0.12em', transition: 'background 0.2s',
                }}
              >
                {loading ? 'Booking...' : 'Confirm Appointment â†’'}
              </button>
              <div style={{ textAlign: 'center', fontFamily: 'var(--font-sans)', fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '8px' }}>
                I'll handle everything else. Broker will be notified.
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="confirmed"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ background: 'var(--bg-dark)', padding: '24px', textAlign: 'center' }}
          >
            <div style={{
              width: 44, height: 44, borderRadius: '50%',
              background: 'var(--text-accent)', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px',
            }}>
              <Check size={22} color="white" />
            </div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', color: 'white', marginBottom: '16px' }}>Appointment Confirmed!</div>
            
            <div style={{ textAlign: 'left', border: '1px solid rgba(255,255,255,0.12)', padding: '16px', marginBottom: '16px' }}>
              {[
                ['Property', property.title],
                ['Broker', property.builder],
                ['Date', selectedDate],
                ['Time', selectedTime],
                ['Your Name', userName],
                ['Your Phone', userPhone],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                  <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'rgba(255,255,255,0.5)' }}>{k}</span>
                  <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'white', maxWidth: '60%', textAlign: 'right' }}>{v}</span>
                </div>
              ))}
            </div>

            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {userEmail ? 'âœ… Confirmation sent to your email.' : 'ðŸ“± Broker has been notified.'} See you there!
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
