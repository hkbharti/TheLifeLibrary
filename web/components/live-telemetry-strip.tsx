'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowRight, Database, FlaskConical, RefreshCw, ShieldCheck } from 'lucide-react';

type TelemetrySnapshot = {
  status: string;
  requestId?: string;
  proxyLatencyMs?: number;
  runtime?: {
    javaVersion: string;
    springBootVersion: string;
    uptimeSeconds: number;
    heapUsedMb: number;
    heapMaxMb: number;
  };
  database?: {
    status: string;
    engine: string;
    pingMs: number;
    flywayMigrations: number;
    latestMigration: string;
    hikariActive: number;
    hikariIdle: number;
    hikariMax: number;
  };
  security?: {
    errorFormat: string;
  };
};

function formatUptime(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs < 24) return `${hrs}h ${remMins}m`;
  const days = Math.floor(hrs / 24);
  return `${days}d ${hrs % 24}h`;
}

export function LiveTelemetryStrip() {
  const [data, setData] = useState<TelemetrySnapshot | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchTelemetry = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/telemetry', { cache: 'no-store' });
      const json = (await res.json()) as TelemetrySnapshot;
      setData(json);
    } catch {
      setData({ status: 'UNAVAILABLE' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTelemetry();
  }, [fetchTelemetry]);

  const isUp = data?.status === 'UP' || data?.status === 'DEMO';

  return (
    <div className="rounded-2xl border border-hairline bg-surface p-4 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${
              isUp
                ? 'border-mastery/35 bg-mastery/15 text-mastery'
                : 'border-progress/35 bg-progress/15 text-progress'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${isUp ? 'bg-mastery animate-pulse' : 'bg-progress'}`} />
            {data ? (data.status === 'DEMO' ? 'TELEMETRY DEMO' : `API ${data.status}`) : 'PROBING LIVE API...'}
          </span>
          <span className="text-xs font-semibold text-ink">Live Production Telemetry</span>
          {data?.requestId && (
            <span className="hidden md:inline rounded border border-hairline bg-obsidian px-2 py-0.5 font-mono text-[10px] text-brand">
              X-Request-Id: {data.requestId}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={fetchTelemetry}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-obsidian px-2.5 py-1 text-[11px] font-medium text-ink transition hover:border-brand/50 hover:text-brand disabled:opacity-60"
          >
            <RefreshCw className={`h-3 w-3 text-brand ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Pinging...' : 'Ping Live API'}
          </button>
          <Link
            href="/labs"
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand/15 border border-brand/35 px-3 py-1 text-[11px] font-semibold text-brand transition hover:bg-brand hover:text-brandInk"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            Open Engineering Labs
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {data?.runtime && data?.database && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-xl border border-hairline bg-obsidian px-3 py-2">
            <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted">
              <Activity className="h-3 w-3 text-brand" />
              Runtime
            </div>
            <div className="mt-0.5 font-mono text-xs font-bold text-ink">
              Java {data.runtime.javaVersion.split('.')[0]} • Boot {data.runtime.springBootVersion}
            </div>
            <div className="text-[10px] text-muted tabular-nums">
              Uptime {formatUptime(data.runtime.uptimeSeconds)} • {data.runtime.heapUsedMb}MB Heap
            </div>
          </div>

          <div className="rounded-xl border border-hairline bg-obsidian px-3 py-2">
            <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted">
              <Database className="h-3 w-3 text-mastery" />
              Database
            </div>
            <div className="mt-0.5 font-mono text-xs font-bold text-ink">{data.database.engine}</div>
            <div className="text-[10px] text-mastery tabular-nums">
              Live SQL ping: {data.database.pingMs} ms
            </div>
          </div>

          <div className="rounded-xl border border-hairline bg-obsidian px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-muted">Flyway Schema</div>
            <div className="mt-0.5 font-mono text-xs font-bold text-brand">
              {data.database.latestMigration} ({data.database.flywayMigrations} applied)
            </div>
            <div className="text-[10px] text-muted tabular-nums">
              HikariCP {data.database.hikariActive} act / {data.database.hikariIdle} idle (max {data.database.hikariMax})
            </div>
          </div>

          <div className="rounded-xl border border-hairline bg-obsidian px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-muted">Round-Trip RTT</div>
            <div className="mt-0.5 font-mono text-xs font-bold text-ink tabular-nums">
              {data.proxyLatencyMs !== undefined ? `${data.proxyLatencyMs} ms` : '—'}
            </div>
            <div className="text-[10px] text-muted">Token-Bucket Rate Limited</div>
          </div>

          <div className="col-span-2 rounded-xl border border-hairline bg-obsidian px-3 py-2 sm:col-span-1">
            <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted">
              <ShieldCheck className="h-3 w-3 text-progress" />
              Error &amp; Auth
            </div>
            <div className="mt-0.5 font-mono text-xs font-bold text-ink">RFC 7807 JSON</div>
            <div className="text-[10px] text-muted">Auth0 OIDC + CSRF Proxy</div>
          </div>
        </div>
      )}
    </div>
  );
}
