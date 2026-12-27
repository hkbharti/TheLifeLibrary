'use client';

import { useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Copy,
  Cpu,
  FlaskConical,
  Gauge,
  Network,
  Play,
  RotateCcw,
  ShieldAlert,
  Terminal,
  Zap,
} from 'lucide-react';
import { useHub } from './hub-provider';
import CpuVisualizer from './cpu-visualizer';
import { ConsistentHashLab } from './consistent-hash-lab';

type LabTab = 'playground' | 'rate-limiter' | 'consistent-hashing' | 'cpu';

type PlaygroundPreset = {
  id: 'telemetry' | 'projects' | 'books' | 'search' | 'not-found' | 'owner-rbac';
  method: 'GET';
  path: string;
  label: string;
  badge: string;
  desc: string;
};

const PLAYGROUND_PRESETS: PlaygroundPreset[] = [
  {
    id: 'telemetry',
    method: 'GET',
    path: '/api/public/telemetry',
    label: 'Live Production Telemetry',
    badge: '200 OK',
    desc: 'JVM runtime, HikariCP pool, live PostgreSQL ping & Flyway migration count.',
  },
  {
    id: 'projects',
    method: 'GET',
    path: '/api/public/projects',
    label: 'Published Projects DTOs',
    badge: '200 OK',
    desc: 'Public showcase payloads with SQL-level draft filtering.',
  },
  {
    id: 'search',
    method: 'GET',
    path: '/api/public/search?q=...',
    label: 'PostgreSQL GIN Full-Text Search',
    badge: '200 OK',
    desc: 'Ranked websearch_to_tsquery across projects, notes, and books.',
  },
  {
    id: 'books',
    method: 'GET',
    path: '/api/public/books',
    label: 'Public Books & Overviews',
    badge: '200 OK',
    desc: 'Returns quotes/playbooks/terms while stripping private chapters & sessions.',
  },
  {
    id: 'not-found',
    method: 'GET',
    path: '/api/public/projects/non-existent-demo-slug',
    label: 'RFC 7807 ProblemDetail (404)',
    badge: '404 ProblemDetail',
    desc: 'Standardized application/problem+json error contract with X-Request-Id.',
  },
  {
    id: 'owner-rbac',
    method: 'GET',
    path: '/api/owner/books',
    label: 'Spring Security RBAC Gate (401)',
    badge: '401 Unauthorized',
    desc: 'Fires an unauthenticated request to prove strict /api/owner/** isolation.',
  },
];

type PlaygroundResult = {
  endpoint: string;
  method: string;
  status: number;
  statusText: string;
  latencyMs: number;
  headers: {
    requestId?: string | null;
    rateLimitLimit?: string | null;
    rateLimitRemaining?: string | null;
    rateLimitPolicy?: string | null;
    contentType?: string | null;
  };
  body: unknown;
};

type RateLimitHitLog = {
  seq: number;
  status: number;
  allowed: boolean;
  remaining: number;
  latencyMs: number;
  requestId: string;
  retryAfterMs: number;
};

export default function LabsWorkspace() {
  const { copyToClipboard } = useHub();
  const [activeTab, setActiveTab] = useState<LabTab>('playground');

  // Playground state
  const [selectedPreset, setSelectedPreset] = useState<PlaygroundPreset['id']>('telemetry');
  const [searchQuery, setSearchQuery] = useState('spring boot');
  const [loadingPlay, setLoadingPlay] = useState(false);
  const [playResult, setPlayResult] = useState<PlaygroundResult | null>(null);

  // Rate limiter lab state
  const bucketKeyRef = useRef(`lab-${Math.random().toString(36).slice(2, 10)}`);
  const [capacity, setCapacity] = useState(5);
  const [refillPerSec, setRefillPerSec] = useState(0.5);
  const [remainingTokens, setRemainingTokens] = useState<number>(5);
  const [totalAllowed, setTotalAllowed] = useState(0);
  const [totalRejected, setTotalRejected] = useState(0);
  const [firingRate, setFiringRate] = useState(false);
  const [rateLogs, setRateLogs] = useState<RateLimitHitLog[]>([]);
  const seqRef = useRef(0);

  async function runPlayground(presetId: PlaygroundPreset['id']) {
    setSelectedPreset(presetId);
    setLoadingPlay(true);
    try {
      const qs = new URLSearchParams({ preset: presetId });
      if (presetId === 'search') qs.set('q', searchQuery.trim() || 'spring boot');
      const res = await fetch(`/api/playground?${qs.toString()}`, { cache: 'no-store' });
      const data = (await res.json()) as PlaygroundResult;
      setPlayResult(data);
    } catch {
      setPlayResult({
        endpoint: '/api/playground',
        method: 'GET',
        status: 503,
        statusText: 'Network Error',
        latencyMs: 0,
        headers: {},
        body: { detail: 'Failed to reach playground proxy' },
      });
    } finally {
      setLoadingPlay(false);
    }
  }

  async function hitRateLimiter(count: number) {
    setFiringRate(true);
    try {
      for (let i = 0; i < count; i++) {
        const res = await fetch('/api/labs/rate-limit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'hit',
            bucketKey: bucketKeyRef.current,
            capacity,
            refillPerSecond: refillPerSec,
          }),
        });
        const data = await res.json();
        const body = (data.body ?? {}) as Record<string, unknown>;
        const allowed = data.status === 200 && body.allowed !== false;
        const rem = typeof body.remainingTokens === 'number' ? body.remainingTokens : 0;
        setRemainingTokens(rem);
        if (typeof body.totalAllowed === 'number') setTotalAllowed(body.totalAllowed);
        if (typeof body.totalRejected === 'number') setTotalRejected(body.totalRejected);
        seqRef.current += 1;
        setRateLogs((prev) => [
          {
            seq: seqRef.current,
            status: data.status ?? res.status,
            allowed,
            remaining: rem,
            latencyMs: data.latencyMs ?? 0,
            requestId: String(data.headers?.requestId ?? body.requestId ?? '-'),
            retryAfterMs: typeof body.retryAfterMs === 'number' ? body.retryAfterMs : 0,
          },
          ...prev.slice(0, 14),
        ]);
      }
    } finally {
      setFiringRate(false);
    }
  }

  async function resetRateLimiter() {
    setFiringRate(true);
    try {
      await fetch('/api/labs/rate-limit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset',
          bucketKey: bucketKeyRef.current,
          capacity,
          refillPerSecond: refillPerSec,
        }),
      });
      setRemainingTokens(capacity);
      setTotalAllowed(0);
      setTotalRejected(0);
      setRateLogs([]);
      seqRef.current = 0;
    } finally {
      setFiringRate(false);
    }
  }

  const tabs: { id: LabTab; label: string; icon: typeof Terminal; tag: string }[] = [
    { id: 'playground', label: 'Live API & RBAC Playground', icon: Terminal, tag: 'Spring Boot 4' },
    { id: 'rate-limiter', label: 'Token Bucket Rate Limiter', icon: Gauge, tag: 'Live 429 Demo' },
    { id: 'consistent-hashing', label: 'Consistent Hashing Ring', icon: Network, tag: 'DDIA Ch. 6' },
    { id: 'cpu', label: 'CPU Scheduling Simulator', icon: Cpu, tag: 'OS Algorithms' },
  ];

  const statusTone = (code: number) => {
    if (code >= 200 && code < 300) return 'border-mastery/40 bg-mastery/15 text-mastery';
    if (code === 401 || code === 403 || code === 429) return 'border-progress/40 bg-progress/15 text-progress';
    return 'border-rose-500/40 bg-rose-500/15 text-rose-400';
  };

  return (
    <section className="animate-view space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl border border-brand/35 bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-brand/35 bg-brand/10 px-2.5 py-0.5 text-[10.5px] font-semibold text-brand">
              <FlaskConical className="h-3.5 w-3.5" />
              INTERACTIVE ENGINEERING &amp; SYSTEM DESIGN LABS
            </div>
            <h1 className="mt-2 font-display text-xl font-extrabold text-ink sm:text-2xl">
              Live Backend Proof, Distributed Systems &amp; Algorithms Workbench
            </h1>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted">
              Test live Java 21 / Spring Boot 4 endpoints, verify Spring Security RBAC gates and RFC 7807 error
              contracts, burst a real server-side Token Bucket rate limiter, and explore Consistent Hashing &amp; CPU
              Scheduling interactively.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-mastery/35 bg-mastery/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-mastery">
            <Activity className="h-3.5 w-3.5" />
            Live Backend Connected
          </span>
        </div>

        {/* Lab Selector Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                  active
                    ? 'border-brand bg-brand text-brandInk font-semibold shadow-sm'
                    : 'border-hairline bg-obsidian text-muted hover:border-brand/40 hover:text-ink'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[9.5px] ${
                    active ? 'bg-obsidian/20 text-brandInk' : 'bg-surface text-muted'
                  }`}
                >
                  {tab.tag}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: LIVE API & RBAC PLAYGROUND */}
      {activeTab === 'playground' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-3 rounded-2xl border border-hairline bg-surface p-5 lg:col-span-5">
            <div>
              <h2 className="font-display text-sm font-bold text-ink">Select Endpoint to Execute Live</h2>
              <p className="mt-0.5 text-[11px] text-muted">
                Fires a real HTTP request through the Next.js proxy to Spring Boot 4 + PostgreSQL 16.
              </p>
            </div>

            {selectedPreset === 'search' && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="FTS query (e.g., spring boot, cpu scheduling)"
                  className="flex-1 rounded-lg border border-hairline bg-obsidian px-3 py-1.5 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => runPlayground('search')}
                  disabled={loadingPlay}
                  className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white"
                >
                  Run
                </button>
              </div>
            )}

            <div className="space-y-2">
              {PLAYGROUND_PRESETS.map((preset) => {
                const active = selectedPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => runPlayground(preset.id)}
                    disabled={loadingPlay}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-brand bg-brand/10'
                        : 'border-hairline bg-obsidian hover:border-brand/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-mastery/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-mastery">
                          {preset.method}
                        </span>
                        <span className="text-xs font-semibold text-ink">{preset.label}</span>
                      </div>
                      <span className="rounded border border-hairline bg-surface px-1.5 py-0.5 font-mono text-[9.5px] text-muted">
                        {preset.badge}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[10.5px] text-brand">{preset.path}</div>
                    <p className="mt-1 text-[11px] text-muted">{preset.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col rounded-2xl border border-hairline bg-surface p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-brand" />
                <h2 className="font-display text-sm font-bold text-ink">Live HTTP Response Inspector</h2>
              </div>
              <div className="flex items-center gap-2">
                {playResult && (
                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(JSON.stringify(playResult.body, null, 2), 'Response JSON copied')
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-obsidian px-2.5 py-1 text-[11px] font-medium text-muted hover:text-ink"
                  >
                    <Copy className="h-3 w-3" />
                    Copy JSON
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => runPlayground(selectedPreset)}
                  disabled={loadingPlay}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white disabled:opacity-60"
                >
                  <Play className="h-3 w-3" />
                  {loadingPlay ? 'Sending...' : 'Execute'}
                </button>
              </div>
            </div>

            {!playResult ? (
              <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
                <Zap className="h-8 w-8 text-brand/60" />
                <p className="mt-2 text-sm font-semibold text-ink">Click any endpoint on the left to execute</p>
                <p className="mt-1 max-w-md text-xs text-muted">
                  Inspect live HTTP status codes, <code className="font-mono text-brand">X-Request-Id</code> tracing
                  headers, <code className="font-mono text-mastery">X-RateLimit-Remaining</code>, and formatted JSON.
                </p>
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                {/* Status + Latency + Headers Bar */}
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className={`rounded-md border px-2 py-0.5 font-mono font-bold ${statusTone(playResult.status)}`}>
                    HTTP {playResult.status} {playResult.statusText}
                  </span>
                  <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 font-mono text-ink tabular-nums">
                    {playResult.latencyMs} ms
                  </span>
                  {playResult.headers.requestId && (
                    <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 font-mono text-brand">
                      X-Request-Id: {playResult.headers.requestId}
                    </span>
                  )}
                  {playResult.headers.rateLimitRemaining && (
                    <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 font-mono text-mastery">
                      RateLimit: {playResult.headers.rateLimitRemaining}/{playResult.headers.rateLimitLimit}
                    </span>
                  )}
                  {playResult.headers.contentType && (
                    <span className="rounded-md border border-hairline bg-obsidian px-2 py-0.5 font-mono text-muted">
                      {playResult.headers.contentType.split(';')[0]}
                    </span>
                  )}
                </div>

                <pre className="max-h-[460px] overflow-auto rounded-xl border border-hairline bg-obsidian p-4 font-mono text-[11.5px] leading-relaxed text-ink">
                  {JSON.stringify(playResult.body, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LIVE SERVER-BACKED TOKEN BUCKET RATE LIMITER */}
      {activeTab === 'rate-limiter' && (
        <div className="space-y-4 rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                Live Java 21 Token Bucket Rate Limiter (<code className="font-mono text-xs text-brand">POST /api/public/labs/rate-limit</code>)
              </h2>
              <p className="mt-1 text-xs text-muted">
                Every click hits your real Spring Boot synchronized Token Bucket on the server. Burst past capacity to
                watch real <strong className="text-progress">HTTP 429 Too Many Requests</strong> +{' '}
                <code className="font-mono">Retry-After</code> + RFC 7807 ProblemDetail responses.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={firingRate}
                onClick={() => hitRateLimiter(1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5" />
                Send 1 Request
              </button>
              <button
                type="button"
                disabled={firingRate}
                onClick={() => hitRateLimiter(8)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-progress px-3.5 py-2 text-xs font-semibold text-obsidian hover:opacity-90 disabled:opacity-60"
              >
                <Zap className="h-3.5 w-3.5" />
                Burst 8 Requests
              </button>
              <button
                type="button"
                disabled={firingRate}
                onClick={resetRateLimiter}
                className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-obsidian px-3 py-2 text-xs font-medium text-muted hover:text-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-hairline bg-obsidian p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted">Bucket Capacity</span>
                <span className="font-mono font-bold text-brand">{capacity} tokens</span>
              </div>
              <input
                type="range"
                min={2}
                max={12}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="mt-2 w-full accent-brand"
              />
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-muted">Refill Rate</span>
                <span className="font-mono font-bold text-mastery">{refillPerSec} tok/s</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={2}
                step={0.2}
                value={refillPerSec}
                onChange={(e) => setRefillPerSec(Number(e.target.value))}
                className="mt-2 w-full accent-mastery"
              />
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-hairline bg-obsidian p-4">
              <div className="text-[11px] uppercase tracking-wider text-muted">Live Server Token Tank</div>
              <div className="my-2 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-extrabold text-ink tabular-nums">
                  {remainingTokens.toFixed(1)}
                </span>
                <span className="font-mono text-xs text-muted">/ {capacity} tokens</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${Math.min(100, Math.round((remainingTokens / Math.max(1, capacity)) * 100))}%`,
                    backgroundColor: remainingTokens >= 1 ? '#10B981' : '#F59E0B',
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-hairline bg-obsidian p-4">
              <div className="flex flex-col justify-center rounded-lg border border-mastery/30 bg-mastery/10 p-3 text-center">
                <CheckCircle2 className="mx-auto h-4 w-4 text-mastery" />
                <div className="mt-1 font-mono text-2xl font-extrabold text-mastery tabular-nums">{totalAllowed}</div>
                <div className="text-[10px] font-semibold uppercase text-muted">200 Allowed</div>
              </div>
              <div className="flex flex-col justify-center rounded-lg border border-progress/30 bg-progress/10 p-3 text-center">
                <ShieldAlert className="mx-auto h-4 w-4 text-progress" />
                <div className="mt-1 font-mono text-2xl font-extrabold text-progress tabular-nums">{totalRejected}</div>
                <div className="text-[10px] font-semibold uppercase text-muted">429 Throttled</div>
              </div>
            </div>
          </div>

          {rateLogs.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-hairline bg-obsidian">
              <table className="w-full text-left font-mono text-[11px]">
                <thead className="border-b border-hairline text-[10px] uppercase text-muted">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Tokens Left</th>
                    <th className="px-3 py-2">Retry-After</th>
                    <th className="px-3 py-2">Latency</th>
                    <th className="px-3 py-2">X-Request-Id</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/60">
                  {rateLogs.map((row) => (
                    <tr key={row.seq}>
                      <td className="px-3 py-2 text-muted">{row.seq}</td>
                      <td className="px-3 py-2">
                        <span className={`rounded border px-1.5 py-0.5 font-bold ${statusTone(row.status)}`}>
                          {row.status} {row.allowed ? 'ALLOWED' : 'THROTTLED'}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-ink tabular-nums">{row.remaining.toFixed(2)}</td>
                      <td className="px-3 py-2 text-progress tabular-nums">
                        {row.retryAfterMs > 0 ? `${row.retryAfterMs} ms` : '—'}
                      </td>
                      <td className="px-3 py-2 text-muted tabular-nums">{row.latencyMs} ms</td>
                      <td className="px-3 py-2 text-brand">{row.requestId}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CONSISTENT HASHING RING */}
      {activeTab === 'consistent-hashing' && (
        <div className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
          <ConsistentHashLab />
        </div>
      )}

      {/* TAB 4: CPU SCHEDULING SIMULATOR */}
      {activeTab === 'cpu' && <CpuVisualizer />}
    </section>
  );
}
