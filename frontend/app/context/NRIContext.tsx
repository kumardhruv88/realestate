'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

const RATES: Record<string, number> = {
  USD: 83.42,
  GBP: 106.18,
  AED: 22.71,
  CAD: 61.44,
  AUD: 54.82,
  SGD: 61.97,
};

interface NRIContextValue {
  isNRIMode: boolean;
  toggleNRIMode: () => void;
  currency: string;
  setCurrency: (c: string) => void;
  exchangeRate: number;
  convertPrice: (inr: number) => string;
  formatDualPrice: (inr: number, priceLabel: string) => { primary: string; secondary: string };
}

const NRIContext = createContext<NRIContextValue>({
  isNRIMode: false,
  toggleNRIMode: () => {},
  currency: 'USD',
  setCurrency: () => {},
  exchangeRate: 83.42,
  convertPrice: () => '',
  formatDualPrice: (_, label) => ({ primary: label, secondary: '' }),
});

export function NRIProvider({ children }: { children: React.ReactNode }) {
  const [isNRIMode, setIsNRIMode] = useState(false);
  const [currency, setCurrency] = useState('USD');

  useEffect(() => {
    const stored = localStorage.getItem('nriMode');
    const storedCurrency = localStorage.getItem('nriCurrency');
    if (stored === 'true') setIsNRIMode(true);
    if (storedCurrency) setCurrency(storedCurrency);
  }, []);

  const toggleNRIMode = () => {
    setIsNRIMode(prev => {
      const next = !prev;
      localStorage.setItem('nriMode', String(next));
      return next;
    });
  };

  const handleSetCurrency = (c: string) => {
    setCurrency(c);
    localStorage.setItem('nriCurrency', c);
  };

  const exchangeRate = RATES[currency] ?? 83.42;

  const convertPrice = (inr: number): string => {
    const converted = inr / exchangeRate;
    if (converted >= 1_000_000) return `${currency} ${(converted / 1_000_000).toFixed(2)}M`;
    if (converted >= 1_000) return `${currency} ${(converted / 1000).toFixed(1)}K`;
    return `${currency} ${Math.round(converted).toLocaleString()}`;
  };

  const formatDualPrice = (inr: number, priceLabel: string) => ({
    primary: priceLabel,
    secondary: convertPrice(inr),
  });

  return (
    <NRIContext.Provider value={{ isNRIMode, toggleNRIMode, currency, setCurrency: handleSetCurrency, exchangeRate, convertPrice, formatDualPrice }}>
      {children}
    </NRIContext.Provider>
  );
}

export const useNRI = () => useContext(NRIContext);
export { RATES };
