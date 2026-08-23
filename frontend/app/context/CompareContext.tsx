'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import type { Property } from '../lib/types';

interface CompareContextValue {
  compareList: Property[];
  addToCompare: (p: Property) => void;
  removeFromCompare: (id: string) => void;
  clearCompare: () => void;
  isInCompare: (id: string) => boolean;
  canAdd: boolean;
}

const CompareContext = createContext<CompareContextValue>({
  compareList: [],
  addToCompare: () => {},
  removeFromCompare: () => {},
  clearCompare: () => {},
  isInCompare: () => false,
  canAdd: true,
});

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [compareList, setCompareList] = useState<Property[]>([]);
  const [mounted, setMounted] = useState(false);

  React.useEffect(() => {
    try {
      const stored = localStorage.getItem('elena_compare');
      if (stored) setCompareList(JSON.parse(stored));
    } catch {}
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (mounted) {
      localStorage.setItem('elena_compare', JSON.stringify(compareList));
    }
  }, [compareList, mounted]);

  const addToCompare = useCallback((p: Property) => {
    setCompareList(prev => {
      if (prev.find(x => x.id === p.id) || prev.length >= 3) return prev;
      return [...prev, p];
    });
  }, []);

  const removeFromCompare = useCallback((id: string) => {
    setCompareList(prev => prev.filter(p => p.id !== id));
  }, []);

  const clearCompare = useCallback(() => setCompareList([]), []);

  const isInCompare = useCallback((id: string) => compareList.some(p => p.id === id), [compareList]);

  const canAdd = compareList.length < 3;

  return (
    <CompareContext.Provider value={{ compareList, addToCompare, removeFromCompare, clearCompare, isInCompare, canAdd }}>
      {children}
    </CompareContext.Provider>
  );
}

export const useCompare = () => useContext(CompareContext);
