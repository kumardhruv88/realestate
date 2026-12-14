'use client';

import { Wrench } from 'lucide-react';
import { leadFields } from '../../lib/voice/lead-fields';
import type { LeadRequirements, ToolInvocation } from '../../lib/voice/types';

/** The CRM record Elena writes while she talks — 14 fields, filled live. */
export default function LeadPanel({
  requirements,
  toolCalls,
}: {
  requirements: LeadRequirements;
  toolCalls: ToolInvocation[];
}) {
  const fields = leadFields(requirements);
  const filled = fields.filter((f) => f.value).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
        <h3 style={{ fontSize: '1.15rem' }}>Lead record</h3>
        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>{filled}</strong>/{fields.length} fields captured
        </span>
      </div>
      <div className="vc-meter" style={{ marginTop: 10 }}>
        <div style={{ width: `${(filled / fields.length) * 100}%` }} />
      </div>

      <dl className="vc-wash" style={{ marginTop: 16, padding: 6, border: '1px solid var(--border)' }}>
        {fields.map((f) => (
          // Keying on the value remounts the row when Elena writes it, replaying the flash.
          <div
            key={`${f.key}:${f.value ?? ''}`}
            className={f.value ? 'vc-field-land' : undefined}
            style={{
              display: 'grid',
              gridTemplateColumns: '112px 1fr',
              alignItems: 'baseline',
              gap: 8,
              padding: '7px 10px',
              background: f.value ? 'var(--white)' : 'transparent',
            }}
          >
            <dt style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{f.label}</dt>
            <dd style={{ textAlign: 'right', fontSize: '0.82rem', lineHeight: 1.35, fontWeight: f.value ? 600 : 400, color: f.value ? 'var(--text-primary)' : 'var(--border)' }}>
              {f.value ?? '—'}
            </dd>
          </div>
        ))}
      </dl>

      {requirements.notes ? (
        <div className="vc-rise" style={{ marginTop: 12, padding: '10px 14px', background: '#FBF3E4', borderLeft: '3px solid var(--text-accent)' }}>
          <p className="vc-label" style={{ color: 'var(--text-accent)' }}>Agent note</p>
          <p style={{ marginTop: 4, fontSize: '0.8rem', lineHeight: 1.55, color: 'var(--text-primary)' }}>{requirements.notes}</p>
        </div>
      ) : null}

      <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <p style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
            <Wrench size={13} color="var(--text-accent)" /> Tool calls
          </p>
          <span className="vc-mono" style={{ fontSize: '0.7rem', fontWeight: 600, padding: '1px 8px', border: '1px solid var(--border)' }}>
            {toolCalls.length}
          </span>
        </div>
        <div className="vc-scroll" style={{ marginTop: 8, minHeight: 60, maxHeight: 220 }}>
          {toolCalls.length === 0 ? (
            <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Nothing yet. Every time Elena learns something she writes it here.
            </p>
          ) : (
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {[...toolCalls].reverse().map((t) => (
                <li key={t.id + t.at} className="vc-rise" style={{ border: '1px solid var(--border)', padding: '7px 10px', background: 'var(--white)' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span className="vc-mono" style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-accent)' }}>{t.name}</span>
                    <span className="vc-mono" style={{ marginLeft: 'auto', fontSize: '0.64rem', color: 'var(--text-muted)' }}>
                      {String(Math.floor(t.at / 1000)).padStart(2, '0')}s
                    </span>
                  </div>
                  <code className="vc-mono" style={{ display: 'block', marginTop: 2, fontSize: '0.66rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {JSON.stringify(t.args)}
                  </code>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
