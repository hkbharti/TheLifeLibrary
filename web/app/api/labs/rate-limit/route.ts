import { NextRequest, NextResponse } from 'next/server';

const api = process.env.HUB_API_URL?.replace(/\/$/, '');

export async function POST(req: NextRequest) {
  let payload: { action?: string; bucketKey?: string; capacity?: number; refillPerSecond?: number } = {};
  try {
    payload = (await req.json()) as typeof payload;
  } catch {
    payload = {};
  }

  if (!api) {
    return NextResponse.json(
      {
        error: 'Spring Boot API URL (HUB_API_URL) is not configured in local demo mode.',
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const isReset = payload.action === 'reset';
  const target = isReset
    ? `${api}/api/public/labs/rate-limit/reset`
    : `${api}/api/public/labs/rate-limit`;

  const started = performance.now();
  try {
    const upstream = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bucketKey: payload.bucketKey ?? 'web-lab-demo',
        capacity: payload.capacity ?? 5,
        refillPerSecond: payload.refillPerSecond ?? 0.5,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    const latencyMs = Math.round((performance.now() - started) * 10) / 10;
    const text = await upstream.text();
    let parsed: unknown = text;
    try {
      parsed = JSON.parse(text);
    } catch {}

    return NextResponse.json(
      {
        status: upstream.status,
        latencyMs,
        headers: {
          requestId: upstream.headers.get('X-Request-Id'),
          rateLimitLimit: upstream.headers.get('X-RateLimit-Limit'),
          rateLimitRemaining: upstream.headers.get('X-RateLimit-Remaining'),
          rateLimitPolicy: upstream.headers.get('X-RateLimit-Policy'),
          retryAfter: upstream.headers.get('Retry-After'),
          contentType: upstream.headers.get('Content-Type'),
        },
        body: parsed,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      { status: 503, latencyMs: 0, headers: {}, body: { detail: 'Spring Boot API unreachable' } },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
