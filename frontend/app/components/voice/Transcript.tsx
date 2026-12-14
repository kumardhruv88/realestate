'use client';

import { useEffect, useMemo, useRef } from 'react';
import { getProperty } from '../../lib/voice/catalogue';
import type { Property } from '../../lib/types';
import type { TranscriptTurn } from '../../lib/voice/types';
import PropertyBubbleCard from './PropertyBubbleCard';

const DEVANAGARI = /[ऀ-ॿ]/;

function scriptOf(text: string): 'devanagari' | 'latin' | 'mixed' {
  const dev = DEVANAGARI.test(text);
  const lat = /[A-Za-z]/.test(text);
  return dev && lat ? 'mixed' : dev ? 'devanagari' : 'latin';
}

function langLabel(turn: TranscriptTurn): string | null {
  const s = scriptOf(turn.text);
  if (s === 'mixed') return 'Hinglish';
  if (s === 'devanagari') return 'Hindi';
  if (turn.languageCode?.startsWith('hi')) return 'Hindi (romanised)';
  return null;
}

export function stamp(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

export interface PropertyMention {
  ids: string[];
  at: number;
}

/**
 * Pins each listing to the first thing Elena said after the tool that surfaced
 * it — the turn in which she is talking about it. Each listing shows once.
 */
function cardsByTurn(turns: TranscriptTurn[], mentions: PropertyMention[]) {
  const out = new Map<string, Property[]>();
  const seen = new Set<string>();
  for (const m of mentions) {
    const turn = turns.find((t) => t.role === 'agent' && t.at >= m.at - 500);
    if (!turn) continue;
    for (const id of m.ids) {
      const p = getProperty(id);
      if (!p || seen.has(id)) continue;
      seen.add(id);
      out.set(turn.id, [...(out.get(turn.id) ?? []), p]);
    }
  }
  return out;
}

export default function Transcript({
  turns,
  mentions = [],
  thinking,
  emptyHint,
  maxHeight,
}: {
  turns: TranscriptTurn[];
  mentions?: PropertyMention[];
  thinking?: boolean;
  emptyHint?: string;
  maxHeight?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const cards = useMemo(() => cardsByTurn(turns, mentions), [turns, mentions]);

  // Follow the conversation, but stop fighting the user if they scroll back.
  useEffect(() => {
    const el = scroller.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [turns, thinking, cards]);

  return (
    <div
      ref={scroller}
      onScroll={() => {
        const el = scroller.current;
        if (el) pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
      }}
      className="vc-scroll"
      style={{ flex: 1, minHeight: 0, maxHeight, padding: '4px 4px 8px' }}
    >
      {turns.length === 0 && !thinking ? (
        <p style={{ textAlign: 'center', padding: '48px 16px', fontSize: '0.84rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
          {emptyHint}
        </p>
      ) : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {turns.map((turn) => {
          const isAgent = turn.role === 'agent';
          const lang = langLabel(turn);
          return (
            <div key={turn.id} className="vc-rise" style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flexDirection: isAgent ? 'row' : 'row-reverse' }}>
              <span className={`vc-avatar ${isAgent ? 'elena' : 'caller'}`} style={{ width: 30, height: 30, marginTop: 20, fontSize: isAgent ? '0.9rem' : undefined }}>
                {isAgent ? 'E' : 'C'}
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: isAgent ? 'flex-start' : 'flex-end', minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 4, padding: '0 2px', flexDirection: isAgent ? 'row' : 'row-reverse' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-primary)' }}>{isAgent ? 'Elena' : 'Caller'}</span>
                  <span className="vc-mono" style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>{stamp(turn.at)}</span>
                  {lang ? (
                    <span style={{ fontSize: '0.6rem', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-accent)', border: '1px solid var(--border)', padding: '0 5px' }}>
                      {lang}
                    </span>
                  ) : null}
                </div>
                <p
                  data-turn={isAgent ? 'agent' : 'caller'}
                  className={`vc-bubble ${isAgent ? 'agent' : 'caller'} ${scriptOf(turn.text) !== 'latin' ? 'deva' : ''} ${turn.partial ? 'partial' : ''}`}
                >
                  {turn.partial && !turn.text ? (
                    <span className="vc-thinking vc-listening" aria-label="Listening">
                      <span />
                      <span />
                      <span />
                    </span>
                  ) : (
                    <>
                      {turn.text}
                      {turn.partial ? <span className="vc-caret" /> : null}
                    </>
                  )}
                </p>
                {isAgent ? cards.get(turn.id)?.map((p) => <PropertyBubbleCard key={p.id} property={p} />) : null}
              </div>
            </div>
          );
        })}

        {thinking ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="vc-avatar elena" style={{ width: 30, height: 30, fontSize: '0.9rem' }}>E</span>
            <div className="vc-card vc-thinking" style={{ display: 'flex', gap: 5, padding: '12px 16px' }}>
              <span />
              <span />
              <span />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
