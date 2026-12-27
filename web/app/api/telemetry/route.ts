import { NextResponse } from 'next/server';

const api = process.env.HUB_API_URL?.replace(/\/$/, '');

export async function GET() {
  if (!api) {
    return NextResponse.json(
      {
        status: 'DEMO',
        timestamp: new Date().toISOString(),
        requestId: 'local-demo-mode',
        proxyLatencyMs: 1,
        runtime: {
          javaVersion: '21',
          springBootVersion: '4.2.0',
          uptimeSeconds: 3600,
          heapUsedMb: 64,
          heapMaxMb: 256,
          availableProcessors: 2,
        },
        database: {
          status: 'DEMO',
          engine: 'PostgreSQL 16 (Demo Mode)',
          pingMs: 1.2,
          flywayMigrations: 23,
          latestMigration: 'V23',
          hikariActive: 0,
          hikariIdle: 4,
          hikariMax: 10,
        },
        inventory: {
          publishedProjects: 6,
          publishedNotes: 8,
          totalBooks: 11,
          completedBooks: 8,
          bookChapters: 92,
          publicHabits: 4,
        },
        security: {
          authMode: 'Auth0 OIDC + First-Party HUBSESSION Proxy',
          csrfEnabled: true,
          ownerRbacGate: '/api/owner/** (401/403 strict RBAC)',
          errorFormat: 'RFC 7807 ProblemDetail',
        },
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const started = performance.now();
  try {
    const upstream = await fetch(`${api}/api/public/telemetry`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    const proxyLatencyMs = Math.round((performance.now() - started) * 10) / 10;
    const data = await upstream.json();
    const res = NextResponse.json(
      { ...data, proxyLatencyMs },
      { status: upstream.status, headers: { 'Cache-Control': 'no-store' } }
    );
    const forwardHeaders = ['X-Request-Id', 'X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Policy'];
    for (const h of forwardHeaders) {
      const val = upstream.headers.get(h);
      if (val) res.headers.set(h, val);
    }
    return res;
  } catch {
    return NextResponse.json(
      { status: 'UNAVAILABLE', detail: 'Could not reach Spring Boot telemetry endpoint' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
