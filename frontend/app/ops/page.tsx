'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { Activity, ArrowRight, Coins, Gauge, RefreshCw, ShieldCheck, ShieldAlert, Timer, Users, Wrench } from 'lucide-react';
import { useLeads } from '../lib/hooks/useLeads';

/* ----------------------------------------------------------------------------
 * Operations — is she actually working? Every number is computed from calls
 * stored in the CRM (telemetry, guardrail events and the post-call fact check
 * that the call console saves with each lead). Nothing here is seeded.
 * -------------------------------------------------------------------------- */

interface Telemetry {
  turns?: number;
  medianTtfaMs?: number;
  p95TtfaMs?: number;
  bargeIns?: number;
  reconnects?: number;
  tools?: { name: string; ms: number }[];
  tokens?: { prompt?: number; response?: number; total?: number };
  model?: string;
}
interface OpsLead {
  id: string;
  channel?: string;
  band?: 'hot' | 'warm' | 'cold';
  intent_score?: number;
  fields_captured?: number;
  duration_sec?: number;
  site_visit_requested?: boolean;
  telemetry?: Telemetry;
  safety?: { abuseStrikes?: number; events?: { kind: string }[] };
  summary?: {
    source?: string;
    groundedness?: { score: number; grounded: number; unsupported: number; contradicted: number; claims?: unknown[] };
    sentiment?: { closing?: string; drift?: number };
  };
  created_at?: string;
}

const quantile = (xs: number[], q: number) => {
  if (!xs.length) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
};
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const fmtMs = (v?: number) => (v == null ? '—' : `${Math.round(v).toLocaleString('en-IN')} ms`);
const fmtN = (v?: number) => (v == null ? '—' : Math.round(v).toLocaleString('en-IN'));

const SAFETY_LABEL: Record<string, string> = {
  abuse: 'Abuse',
  harmful: 'Harmful request',
  self_harm: 'Self-harm',
  injection: 'Prompt injection',
  pii_request: 'Asked for others’ details',
  sensitive_offer: 'Caller read out sensitive data',
  agent_profanity: 'Agent language check',
  agent_contact_leak: 'Agent contact leak blocked',
};

export default function OpsPage() {
  const { leads: raw, loading, refresh } = useLeads();
  const leads = raw as OpsLead[];

  const m = useMemo(() => {
    const calls = leads.filter((l) => l.channel === 'voice' || l.telemetry);
    const tel = calls.map((l) => l.telemetry).filter((t): t is Telemetry => Boolean(t));
    const medians = tel.map((t) => t.medianTtfaMs).filter((v): v is number => typeof v === 'number');
    const p95s = tel.map((t) => t.p95TtfaMs).filter((v): v is number => typeof v === 'number');
    const toolRuns = tel.flatMap((t) => t.tools ?? []);
    const byTool = new Map<string, number[]>();
    for (const r of toolRuns) byTool.set(r.name, [...(byTool.get(r.name) ?? []), r.ms]);

    const g = calls.map((l) => l.summary?.groundedness).filter((x): x is NonNullable<typeof x> => Boolean(x));
    const checked = g.filter((x) => x.grounded + x.unsupported + x.contradicted > 0);

    const events = calls.flatMap((l) => l.safety?.events ?? []);
    const byKind = new Map<string, number>();
    for (const e of events) byKind.set(e.kind, (byKind.get(e.kind) ?? 0) + 1);

    const tokens = tel.map((t) => t.tokens?.total ?? 0).filter((v) => v > 0);
    const models = new Map<string, number>();
    for (const t of tel) if (t.model) models.set(t.model, (models.get(t.model) ?? 0) + 1);

    const bands = { hot: 0, warm: 0, cold: 0 };
    for (const l of calls) if (l.band) bands[l.band] += 1;
    const scored = bands.hot + bands.warm + bands.cold;
    const closing = new Map<string, number>();
    for (const l of calls) {
      const c = l.summary?.sentiment?.closing;
      if (c) closing.set(c, (closing.get(c) ?? 0) + 1);
    }

    return {
      calls: calls.length,
      telCalls: tel.length,
      turns: sum(tel.map((t) => t.turns ?? 0)),
      p50: quantile(medians, 0.5),
      p95: quantile(p95s, 0.95),
      toolP95: quantile(toolRuns.map((r) => r.ms), 0.95),
      bargeIns: sum(tel.map((t) => t.bargeIns ?? 0)),
      reconnects: sum(tel.map((t) => t.reconnects ?? 0)),
      tools: [...byTool.entries()]
        .map(([name, ms]) => ({ name, runs: ms.length, p50: quantile(ms, 0.5) ?? 0, p95: quantile(ms, 0.95) ?? 0 }))
        .sort((a, b) => b.runs - a.runs),
      groundScore: checked.length ? sum(checked.map((x) => x.score)) / checked.length : undefined,
      groundCalls: checked.length,
      grounded: sum(g.map((x) => x.grounded)),
      unsupported: sum(g.map((x) => x.unsupported)),
      contradicted: sum(g.map((x) => x.contradicted)),
      events: events.length,
      flaggedCalls: calls.filter((l) => l.safety?.events?.length).length,
      abusive: calls.filter((l) => (l.safety?.abuseStrikes ?? 0) >= 3).length,
      byKind: [...byKind.entries()].sort((a, b) => b[1] - a[1]),
      tokenAvg: tokens.length ? sum(tokens) / tokens.length : undefined,
      tokenTotal: sum(tokens),
      models: [...models.entries()].sort((a, b) => b[1] - a[1]),
      bands,
      scored,
      visits: calls.filter((l) => l.site_visit_requested).length,
      avgFields: calls.length ? sum(calls.map((l) => l.fields_captured ?? 0)) / calls.length : undefined,
      avgDuration: calls.length ? sum(calls.map((l) => l.duration_sec ?? 0)) / calls.length : undefined,
      closing: [...closing.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [leads]);

  const empty = !loading && m.calls === 0;

  return (
    <div style={{ background: 'var(--bg-primary)', minHeight: '100vh', padding: '90px clamp(10px, 1.6vw, 24px) 32px' }}>
      <div style={{ maxWidth: 1440, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* ---------------- Hero ---------------- */}
        <section className="ops-panel" style={{ padding: 18 }}>
          <div className="ops-hero">
            <div>
              <Chip icon={<Activity size={15} />}>Operations</Chip>
              <h1 className="ops-h1">Is she actually working?</h1>
            </div>
            <div>
              <p className="ops-lede">
                An agent that sounds convincing and is wrong 8% of the time is worse than one that sounds worse and is
                right — and nothing on the call page tells you which one you have. Everything here is measured from{' '}
                <strong>{m.calls}</strong> recorded calls. Storage: <code className="ops-code">crm</code>
              </p>
              <button type="button" onClick={refresh} className="ops-ghost" style={{ marginTop: 16 }}>
                <RefreshCw size={14} className={loading ? 'ops-spin' : undefined} /> Refresh
              </button>
            </div>
          </div>
        </section>

        {empty ? (
          <section className="ops-panel" style={{ padding: 'clamp(28px, 4vw, 48px)', textAlign: 'center' }}>
            <h2 className="ops-h2">No calls recorded yet</h2>
            <p className="ops-lede" style={{ margin: '12px auto 0', maxWidth: '52ch' }}>
              Place a call with Elena and hang up — its latency, fact check and guardrail events land here automatically.
            </p>
            <Link href="/agent" className="ops-cta" style={{ marginTop: 24 }}>
              Start a call <ArrowRight size={16} />
            </Link>
          </section>
        ) : null}

        {/* ---------------- Latency ---------------- */}
        <Section
          chip={<Chip icon={<Timer size={15} />}>Latency</Chip>}
          title="What the caller experiences as slow"
          lede="Time to first audio — from the caller finishing speaking to her voice starting. Averages hide the problem; a p95 of three seconds is a call that felt broken twice even if the median was fine."
        >
          <div className="ops-grid ops-grid-6">
            <Stat label="TTFA p50" value={fmtMs(m.p50)} />
            <Stat label="TTFA p95" value={fmtMs(m.p95)} tone={m.p95 != null && m.p95 > 3000 ? 'alert' : undefined} />
            <Stat label="Tool p95" value={fmtMs(m.toolP95)} sub="Catalogue tools run in the browser" />
            <Stat label="Barge-ins" value={fmtN(m.bargeIns)} sub="Caller interrupted her" />
            <Stat label="Reconnects" value={fmtN(m.reconnects)} />
            <Stat label="Sampled" value={fmtN(m.turns)} sub={`turns across ${m.telCalls} calls`} />
          </div>
        </Section>

        {/* ---------------- Factual accuracy ---------------- */}
        <Section
          chip={<Chip icon={<ShieldCheck size={15} />}>Factual accuracy</Chip>}
          title="What she claimed, checked"
          lede="A model finds the assertions in each transcript; the verdict is computed in code against the listing sheet. A misquoted possession date is a RERA problem, not a typo."
        >
          <div className="ops-grid ops-grid-5">
            <Stat
              label="Score"
              value={m.groundScore == null ? '—' : `${Math.round(m.groundScore)}/100`}
              sub={`across ${m.groundCalls} calls`}
              tone={m.groundScore != null && m.groundScore < 90 ? 'alert' : 'accent'}
            />
            <Stat label="Claims checked" value={fmtN(m.grounded + m.unsupported + m.contradicted)} />
            <Stat label="Grounded" value={fmtN(m.grounded)} />
            <Stat label="Unsupported" value={fmtN(m.unsupported)} sub="Not in the sheet; costs half" />
            <Stat label="Contradicted" value={fmtN(m.contradicted)} sub="Directly wrong" tone={m.contradicted ? 'alert' : undefined} />
          </div>
        </Section>

        {/* ---------------- Guardrails + outcomes ---------------- */}
        <div className="ops-two">
          <Section
            chip={<Chip icon={<ShieldAlert size={15} />}>Guardrails</Chip>}
            title="What she refused"
            lede="Abuse, harmful asks, prompt injection and requests for other people’s details are caught in code and answered with a refusal."
            compact
          >
            <div className="ops-grid ops-grid-3">
              <Stat label="Events" value={fmtN(m.events)} tone={m.events ? 'accent' : undefined} />
              <Stat label="Calls flagged" value={fmtN(m.flaggedCalls)} />
              <Stat label="Ended for abuse" value={fmtN(m.abusive)} />
            </div>
            <Rows
              head={['Kind', 'Count']}
              rows={m.byKind.map(([k, n]) => [SAFETY_LABEL[k] ?? k, String(n)])}
              empty="No guardrail has fired yet."
            />
          </Section>

          <Section
            chip={<Chip icon={<Users size={15} />}>Outcomes</Chip>}
            title="What the calls produced"
            lede="Scored after hang-up from the transcript and the requirement she captured live."
            compact
          >
            <div className="ops-grid ops-grid-3">
              <Stat label="Hot leads" value={fmtN(m.bands.hot)} tone="accent" sub={m.scored ? `${Math.round((m.bands.hot / m.scored) * 100)}% of scored` : undefined} />
              <Stat label="Site visits" value={fmtN(m.visits)} />
              <Stat label="Avg fields" value={m.avgFields == null ? '—' : `${m.avgFields.toFixed(1)}/14`} />
            </div>
            <BandBar bands={m.bands} />
            <Rows
              head={['Caller mood at the end', 'Calls']}
              rows={m.closing.map(([k, n]) => [k[0].toUpperCase() + k.slice(1), String(n)])}
              empty="Sentiment appears once a call is summarised."
            />
          </Section>
        </div>

        {/* ---------------- Tools + tokens ---------------- */}
        <div className="ops-two">
          <Section
            chip={<Chip icon={<Wrench size={15} />}>Tools</Chip>}
            title="What she reached for"
            lede="Every function call she made, and how long it took to answer."
            compact
          >
            <Rows
              head={['Tool', 'Runs', 'p50', 'p95']}
              rows={m.tools.map((t) => [t.name, String(t.runs), fmtMs(t.p50), fmtMs(t.p95)])}
              mono
              empty="No tool calls recorded yet."
            />
          </Section>

          <Section
            chip={<Chip icon={<Coins size={15} />}>Token budget</Chip>}
            title="What a call costs"
            lede="Tokens reported by the Live API per call. A lean prompt and a trimmed context window keep the free-tier key alive longer."
            compact
          >
            <div className="ops-grid ops-grid-2">
              <Stat label="Avg tokens / call" value={fmtN(m.tokenAvg)} tone="accent" />
              <Stat label="Total tokens" value={fmtN(m.tokenTotal)} />
            </div>
            <Rows head={['Live model', 'Calls']} rows={m.models.map(([k, n]) => [k, String(n)])} mono empty="—" />
          </Section>
        </div>

        <section className="ops-panel" style={{ padding: 'clamp(22px, 3vw, 32px)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="ops-icon"><Gauge size={18} /></span>
            <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)' }}>
              Want a fresh number here? Every call you place updates this page within 30 seconds.
            </p>
          </div>
          <Link href="/agent" className="ops-cta">
            Talk to Elena <ArrowRight size={16} />
          </Link>
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Chip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="ops-chip">
      {icon}
      {children}
    </span>
  );
}

function Section({ chip, title, lede, compact, children }: { chip: React.ReactNode; title: string; lede: string; compact?: boolean; children: React.ReactNode }) {
  return (
    <section className="ops-panel" style={{ padding: 'clamp(24px, 3vw, 40px)' }}>
      <div className={compact ? undefined : 'ops-head'}>
        <div>
          {chip}
          <h2 className="ops-h2" style={{ marginTop: 18 }}>{title}</h2>
        </div>
        <p className="ops-lede" style={compact ? { marginTop: 10 } : undefined}>{lede}</p>
      </div>
      <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 16 }}>{children}</div>
    </section>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'accent' | 'alert' }) {
  return (
    <div className={`ops-stat ${tone ? `is-${tone}` : ''}`}>
      <p className="ops-stat-label">{label}</p>
      <p className="ops-stat-value">{value}</p>
      {sub ? <p className="ops-stat-sub">{sub}</p> : null}
    </div>
  );
}

function Rows({ head, rows, empty, mono }: { head: string[]; rows: string[][]; empty: string; mono?: boolean }) {
  return (
    <div className="ops-table">
      <div className="ops-tr ops-th" style={{ gridTemplateColumns: `2fr repeat(${head.length - 1}, 1fr)` }}>
        {head.map((h) => (
          <span key={h}>{h}</span>
        ))}
      </div>
      {rows.length ? (
        rows.map((r) => (
          <div key={r.join('|')} className="ops-tr" style={{ gridTemplateColumns: `2fr repeat(${head.length - 1}, 1fr)` }}>
            {r.map((c, i) => (
              <span key={i} className={mono && i === 0 ? 'vc-mono' : undefined} style={i > 0 ? { color: 'var(--text-accent)', fontWeight: 500 } : undefined}>
                {c}
              </span>
            ))}
          </div>
        ))
      ) : (
        <p style={{ padding: '14px 20px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>{empty}</p>
      )}
    </div>
  );
}

function BandBar({ bands }: { bands: { hot: number; warm: number; cold: number } }) {
  const total = bands.hot + bands.warm + bands.cold;
  if (!total) return null;
  const seg = [
    { k: 'Hot', n: bands.hot, c: 'var(--text-accent)' },
    { k: 'Warm', n: bands.warm, c: '#D98E5F' },
    { k: 'Cold', n: bands.cold, c: '#E8D5C4' },
  ];
  return (
    <div>
      <div style={{ display: 'flex', height: 12, borderRadius: 999, overflow: 'hidden', gap: 3 }}>
        {seg.map((s) => (s.n ? <span key={s.k} style={{ flex: s.n, background: s.c, borderRadius: 999 }} /> : null))}
      </div>
      <div style={{ marginTop: 10, display: 'flex', gap: 18, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
        {seg.map((s) => (
          <span key={s.k} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: s.c }} /> {s.k} {Math.round((s.n / total) * 100)}%
          </span>
        ))}
      </div>
    </div>
  );
}
