'use client';

import { useState } from 'react';
import { Calendar, Clock, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../../lib/api';
import { useToast } from '../ui/Toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  propertyTitle: string;
  propertyId?: string;
  broker?: { name: string; phone: string; email?: string };
}

export default function BookingModal({ isOpen, onClose, propertyTitle, propertyId, broker }: Props) {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    date: ''
  });

  const inputStyle: React.CSSProperties = {
    width: '100%',
    fontFamily: 'var(--font-sans)',
    fontSize: '1rem',
    color: 'var(--text-primary)',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '1px solid var(--border)',
    padding: '12px 0',
    outline: 'none',
    transition: 'border-color 0.2s ease',
  };

  const labelStyle: React.CSSProperties = {
    fontFamily: 'var(--font-sans)',
    fontSize: '0.75rem',
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
    color: 'var(--text-muted)',
    display: 'block',
    marginBottom: '4px',
    marginTop: '24px'
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const sessionId = `web_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      const res = await api.leads.bookAppointment({
        lead_id: sessionId,
        session_id: sessionId,
        property_id: propertyId,
        property_name: propertyTitle,
        date: formData.date || 'TBD',
        time: 'TBD',
        user_name: formData.name,
        user_phone: formData.phone,
        broker_name: broker?.name ?? 'Elena advisory desk',
        broker_phone: broker?.phone ?? 'NA',
        broker_email: broker?.email,
      });
      if (!res.success) throw new Error(res.error ?? 'Booking failed');
      setSubmitted(true);
      addToast('Appointment booked!', 'success');
      setTimeout(() => {
        setSubmitted(false);
        onClose();
      }, 2000);
    } catch (err) {
      addToast('Failed to book appointment', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: 'fixed', inset: 0, zIndex: 1000,
              backgroundColor: 'rgba(26,26,24,0.6)',
              backdropFilter: 'blur(4px)',
            }}
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.3, ease: 'easeOut' }}
            style={{
              position: 'fixed', top: 0, right: 0, bottom: 0,
              width: '400px', maxWidth: '100%',
              backgroundColor: 'var(--bg-primary)',
              borderLeft: '1px solid var(--border)',
              zIndex: 1001,
              display: 'flex', flexDirection: 'column',
            }}
          >
            {/* Header */}
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '24px', borderBottom: '1px solid var(--border)'
            }}>
              <div>
                <div style={{
                  fontFamily: 'var(--font-sans)', fontSize: '0.65rem',
                  textTransform: 'uppercase', letterSpacing: '0.12em',
                  color: 'var(--text-muted)'
                }}>
                  § INQUIRY
                </div>
                <h2 style={{
                  fontFamily: 'var(--font-serif)', fontSize: '1.5rem',
                  color: 'var(--text-primary)', marginTop: '4px'
                }}>
                  Schedule a Tour
                </h2>
              </div>
              <button onClick={onClose} style={{
                background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer'
              }}>
                <X size={24} />
              </button>
            </div>

            {/* Content */}
            <div style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
              <div style={{
                fontFamily: 'var(--font-sans)', fontSize: '0.9rem',
                color: 'var(--text-muted)', marginBottom: '32px',
                lineHeight: 1.5,
              }}>
                You are requesting a viewing for 
                <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}> {propertyTitle}</strong>. 
                Our advisors will contact you shortly to confirm the appointment.
              </div>

              {submitted ? (
                <div style={{ textAlign: 'center', padding: '64px 0' }}>
                  <div style={{
                    width: '64px', height: '64px', borderRadius: '50%',
                    backgroundColor: 'var(--text-accent)', color: 'var(--white)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 24px', fontSize: '24px',
                  }}>
                    ✓
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--text-primary)' }}>
                    Request Received
                  </h3>
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '8px' }}>
                    An advisor will be in touch shortly.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <label style={labelStyle}>Full Name</label>
                  <input required type="text" placeholder="Jane Doe" style={inputStyle} 
                    value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})}
                    onFocus={(e) => e.target.style.borderColor = 'var(--text-accent)'}
                    onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
                  />

                  <label style={labelStyle}>Phone Number</label>
                  <input required type="tel" placeholder="+91 98765 43210" style={inputStyle}
                    value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})}
                    onFocus={(e) => e.target.style.borderColor = 'var(--text-accent)'}
                    onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
                  />

                  <label style={labelStyle}>Email Address</label>
                  <input required type="email" placeholder="jane@example.com" style={inputStyle}
                    value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})}
                    onFocus={(e) => e.target.style.borderColor = 'var(--text-accent)'}
                    onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
                  />

                  <label style={labelStyle}>Preferred Date</label>
                  <input required type="date" style={inputStyle}
                    value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})}
                    onFocus={(e) => e.target.style.borderColor = 'var(--text-accent)'}
                    onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
                  />

                  <button type="submit" disabled={loading} style={{
                    width: '100%', marginTop: '48px',
                    backgroundColor: 'var(--text-accent)', color: 'var(--white)',
                    fontFamily: 'var(--font-sans)', fontSize: '0.85rem',
                    textTransform: 'uppercase', letterSpacing: '0.1em',
                    padding: '16px', border: 'none', cursor: loading ? 'default' : 'pointer',
                    opacity: loading ? 0.7 : 1
                  }}>
                    {loading ? 'Confirming...' : 'Confirm Request'}
                  </button>
                  <div style={{
                    fontFamily: 'var(--font-sans)', fontSize: '0.7rem',
                    color: 'var(--text-muted)', textAlign: 'center', marginTop: '16px'
                  }}>
                    By confirming, you agree to our terms of service.
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
