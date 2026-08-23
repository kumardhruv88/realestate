'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Notification {
  id: string;
  icon: string;
  text: string;
  timestamp: string;
}

const NOTIFICATION_POOL: Omit<Notification, 'id'>[] = [
  { icon: 'ðŸ”´', text: 'Just listed: 2BHK Sector 150 Noida â€” â‚¹58L', timestamp: '2 minutes ago' },
  { icon: 'ðŸ“ˆ', text: 'Price update: Whitefield Bangalore +3.2% this week', timestamp: '15 minutes ago' },
  { icon: 'ðŸ‘', text: '12 people viewing Gurgaon Sector 43 properties', timestamp: 'Live' },
  { icon: 'âœ…', text: 'Deal closed: 3BHK Koramangala â‚¹1.4Cr', timestamp: '1 hour ago' },
  { icon: 'ðŸ—', text: 'New launch: Prestige Lakeside Habitat, Whitefield', timestamp: 'Today' },
  { icon: 'âš¡', text: 'Price drop: DLF Cyber City 2BHK â€” â‚¹8,000/sqft', timestamp: '3 hours ago' },
  { icon: 'ðŸ”¥', text: 'Hot deal: 3BHK Dwarka Expressway under â‚¹90L', timestamp: '5 minutes ago' },
  { icon: 'ðŸ“', text: '8 site visits booked today in Noida Sector 150', timestamp: 'Live' },
  { icon: 'ðŸ†', text: "Elena's pick: Sobha Royal Park, Sector 106 GGN", timestamp: 'Just now' },
  { icon: 'ðŸ“Š', text: 'Mumbai property prices hit new all-time high this quarter', timestamp: '1 day ago' },
];

export default function NotificationManager() {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const addNotification = useCallback(() => {
    const pool = NOTIFICATION_POOL;
    const notif = pool[Math.floor(Math.random() * pool.length)];
    const newNotif: Notification = { ...notif, id: `notif-${Date.now()}` };

    setNotifications(prev => {
      const updated = [newNotif, ...prev].slice(0, 3); // max 3
      return updated;
    });

    // Auto-remove after 6s
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== newNotif.id));
    }, 6000);
  }, []);

  useEffect(() => {
    // First notification after 3s
    const firstTimeout = setTimeout(addNotification, 3000);

    // Then every 12-25s
    let intervalRef: ReturnType<typeof setInterval>;
    const scheduleNext = () => {
      const delay = 12000 + Math.random() * 13000;
      intervalRef = setInterval(() => {
        addNotification();
      }, delay);
    };

    const scheduleTimeout = setTimeout(scheduleNext, 3500);

    return () => {
      clearTimeout(firstTimeout);
      clearTimeout(scheduleTimeout);
      clearInterval(intervalRef);
    };
  }, [addNotification]);

  const dismiss = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  return (
    <div style={{
      position: 'fixed',
      top: '90px',
      right: '20px',
      zIndex: 200,
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      pointerEvents: 'none',
    }}>
      <AnimatePresence>
        {notifications.map(notif => (
          <motion.div
            key={notif.id}
            initial={{ x: 340, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 340, opacity: 0 }}
            transition={{ type: 'spring', damping: 20, stiffness: 200 }}
            className="notification-toast"
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', flex: 1 }}>
                <span style={{ fontSize: '1rem', flexShrink: 0 }}>{notif.icon}</span>
                <div>
                  <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-primary)', lineHeight: 1.4, marginBottom: '4px' }}>
                    {notif.text}
                  </div>
                  <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.62rem', color: 'var(--text-muted)' }}>
                    {notif.timestamp}
                  </div>
                </div>
              </div>
              <button
                onClick={() => dismiss(notif.id)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.85rem', padding: '2px', flexShrink: 0, pointerEvents: 'all' }}
              >
                âœ•
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
