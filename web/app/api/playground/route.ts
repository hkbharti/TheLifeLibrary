import { NextRequest, NextResponse } from 'next/server';

const api = process.env.HUB_API_URL?.replace(/\/$/, '');

type PresetId = 'telemetry' | 'projects' | 'books' | 'search' | 'not-found' | 'owner-rbac';

function resolveTarget(preset: PresetId, query: string): { path: string; method: 'GET' } {
  switch (preset) {
    case 'telemetry':
      return { path: '/api/public/telemetry', method: 'GET' };
    case 'projects':
      return { path: '/api/public/projects', method: 'GET' };
    case 'books':
      return { path: '/api/public/books', method: 'GET' };
    case 'search': {
      const q = (query || 'spring boot').trim().slice(0, 80);
      return { path: `/api/public/search?q=${encodeURIComponent(q)}`, method: 'GET' };
    }
    case 'not-found':
      return { path: '/api/public/projects/non-existent-demo-slug', method: 'GET' };
    case 'owner-rbac':
      return { path: '/api/owner/books', method: 'GET' };
  }
}

export async function GET(req: NextRequest) {
  const rawPreset = req.nextUrl.searchParams.get('preset') ?? 'telemetry';
  const allowed: PresetId[] = ['telemetry', 'projects', 'books', 'search', 'not-found', 'owner-rbac'];
  if (!allowed.includes(rawPreset as PresetId)) {
    return NextResponse.json({ error: 'Unknown API playground preset' }, { status: 400 });
  }
  const preset = rawPreset as PresetId;
  const query = req.nextUrl.searchParams.get('q') ?? 'spring boot';
  const { path, method } = resolveTarget(preset, query);

  if (!api) {
    return NextResponse.json(
      {
        endpoint: path,
        method,
        status: preset === 'owner-rbac' ? 401 : preset === 'not-found' ? 404 : 200,
        statusText: preset === 'owner-rbac' ? 'Unauthorized' : preset === 'not-found' ? 'Not Found' : 'OK',
        latencyMs: 1.5,
        headers: {
          requestId: 'demo-mode-req',
          rateLimitLimit: '120',
          rateLimitRemaining: '119',
          contentType: preset === 'not-found' ? 'application/problem+json' : 'application/json',
        },
        body: {
          mode: 'demo',
          note: 'Set HUB_API_URL to inspect live Spring Boot responses.',
        },
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const started = performance.now();
  try {
    // Deliberately sends NO session cookie so owner-rbac proves unauthenticated 401 enforcement!
    const upstream = await fetch(`${api}${path}`, {
      method,
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
    });
    const latencyMs = Math.round((performance.now() - started) * 10) / 10;
    const rawText = await upstream.text();
    let body: unknown = rawText;
    if (rawText.trim().length === 0) {
      body = {
        message:
          upstream.status === 401
            ? '401 Unauthorized — Spring Security blocked unauthenticated access to /api/owner/books.'
            : `Empty response body (HTTP ${upstream.status})`,
      };
    } else {
      try {
        body = JSON.parse(rawText);
      } catch {}
    }

    return NextResponse.json(
      {
        endpoint: path,
        method,
        status: upstream.status,
        statusText: upstream.statusText || (upstream.status === 401 ? 'Unauthorized' : 'OK'),
        latencyMs,
        headers: {
          requestId: upstream.headers.get('X-Request-Id'),
          rateLimitLimit: upstream.headers.get('X-RateLimit-Limit'),
          rateLimitRemaining: upstream.headers.get('X-RateLimit-Remaining'),
          rateLimitPolicy: upstream.headers.get('X-RateLimit-Policy'),
          contentType: upstream.headers.get('Content-Type'),
        },
        body,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      {
        endpoint: path,
        method,
        status: 503,
        statusText: 'Service Unavailable',
        latencyMs: 0,
        headers: {},
        body: { detail: 'Could not reach Spring Boot API upstream.' },
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
