'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type { TourRoom } from '../../lib/types';

interface TourController {
  currentRoom: number;
  isPaused: boolean;
  isComplete: boolean;
  progress: number;
  setRoom: (i: number) => void;
  pause: () => void;
  play: () => void;
  next: () => void;
  prev: () => void;
  reset: () => void;
}

export function useTourController(rooms: TourRoom[]): TourController {
  const [currentRoom, setCurrentRoom] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, []);

  const startTimer = useCallback((roomIdx: number) => {
    clearTimer();
    if (!rooms[roomIdx]) return;
    const duration = rooms[roomIdx].duration
      ?? Math.max(8000, rooms[roomIdx].narration_hi.length * 55);
    const tickMs = 100;
    progressRef.current = 0;
    setProgress(0);

    intervalRef.current = setInterval(() => {
      progressRef.current += tickMs;
      const p = Math.min(progressRef.current / duration, 1);
      setProgress(p);
      if (p >= 1) {
        clearTimer();
        setCurrentRoom(prev => {
          const next = prev + 1;
          if (next >= rooms.length) {
            setIsComplete(true);
            return prev;
          }
          startTimer(next);
          return next;
        });
      }
    }, tickMs);
  }, [clearTimer, rooms]);

  useEffect(() => {
    if (rooms.length > 0) {
      setCurrentRoom(0);
      setIsComplete(false);
      setProgress(0);
      startTimer(0);
    }
    return clearTimer;
  }, [rooms, startTimer, clearTimer]);

  const pause = useCallback(() => { clearTimer(); setIsPaused(true); }, [clearTimer]);

  const play = useCallback(() => {
    if (!isComplete) {
      setIsPaused(false);
      startTimer(currentRoom);
    }
  }, [currentRoom, isComplete, startTimer]);

  const next = useCallback(() => {
    clearTimer();
    setCurrentRoom(prev => {
      const n = Math.min(prev + 1, rooms.length - 1);
      if (n < rooms.length) startTimer(n);
      return n;
    });
  }, [clearTimer, rooms.length, startTimer]);

  const prev = useCallback(() => {
    clearTimer();
    setCurrentRoom(prev => {
      const n = Math.max(prev - 1, 0);
      startTimer(n);
      return n;
    });
  }, [clearTimer, startTimer]);

  const setRoom = useCallback((i: number) => {
    clearTimer();
    setCurrentRoom(i);
    setIsComplete(false);
    setIsPaused(false);
    startTimer(i);
  }, [clearTimer, startTimer]);

  const reset = useCallback(() => {
    setCurrentRoom(0);
    setIsComplete(false);
    setIsPaused(false);
    startTimer(0);
  }, [startTimer]);

  return { currentRoom, isPaused, isComplete, progress, setRoom, pause, play, next, prev, reset };
}
