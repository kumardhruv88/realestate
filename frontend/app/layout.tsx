import type { Metadata } from 'next';
import { Caveat, JetBrains_Mono, Noto_Sans_Devanagari, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

// One clean grotesk for everything. Jakarta has no Devanagari, so Noto Sans
// Devanagari sits behind it and Hindi renders at the same weight, not in a fallback.
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' });
const devanagari = Noto_Sans_Devanagari({ subsets: ['devanagari'], weight: ['300', '400', '500', '600'], variable: '--font-devanagari', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono-face', display: 'swap' });
const caveat = Caveat({ subsets: ['latin'], weight: ['500'], variable: '--font-caveat', display: 'swap' });
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import { NRIProvider } from './context/NRIContext';
import { CompareProvider } from './context/CompareContext';
import CompareBar from './components/properties/CompareBar';
import { ToastProvider } from './components/ui/Toast';
import MobileNav from './components/ui/MobileNav';
import PageTransition from './components/ui/PageTransition';
import BackToTop from './components/ui/BackToTop';

export const metadata: Metadata = {
  title: 'Elena — India\'s AI Property Advisor',
  description: 'Find your home, not just a house. Talk to Elena — India\'s first multilingual AI property advisor. Available in Hindi, English, and every language in between.',
  keywords: 'real estate India, AI property search, buy house India, Hindi property advisor, Mumbai Bangalore Delhi NCR properties',
  openGraph: {
    title: 'Elena — India\'s AI Property Advisor',
    description: 'Find your home, not just a house. Talk to Elena — multilingual AI property search for India.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${jakarta.variable} ${devanagari.variable} ${mono.variable} ${caveat.variable}`}>
      <body>
        <ToastProvider>
          <NRIProvider>
            <CompareProvider>
              <Navbar />
              <PageTransition>
                <main>{children}</main>
              </PageTransition>
              <CompareBar />
              <MobileNav />
              <BackToTop />
              <Footer />
            </CompareProvider>
          </NRIProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
