import type { Metadata } from 'next';
import CallConsole from '../components/voice/CallConsole';

export const metadata: Metadata = {
  title: 'Talk to Elena — live voice property advisor',
  description:
    'A live voice call with Elena in Hindi, Hinglish or English. She finds flats, quotes live market rates and books site visits while the lead fills itself in.',
};

export default function AgentPage() {
  return (
    <div style={{ background: 'var(--bg-primary)', minHeight: '100vh', padding: '96px clamp(16px, 3vw, 40px) 48px' }}>
      <div style={{ maxWidth: 1360, margin: '0 auto' }}>
        <CallConsole />
      </div>
    </div>
  );
}
