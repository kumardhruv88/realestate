import type { Metadata } from 'next';
import './globals.css';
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
  title: 'Elena â€” India\'s AI Property Advisor',
  description: 'Find your home, not just a house. Talk to Elena â€” India\'s first multilingual AI property advisor. Available in Hindi, English, and every language in between.',
  keywords: 'real estate India, AI property search, buy house India, Hindi property advisor, Mumbai Bangalore Delhi NCR properties',
  openGraph: {
    title: 'Elena â€” India\'s AI Property Advisor',
    description: 'Find your home, not just a house. Talk to Elena â€” multilingual AI property search for India.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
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
