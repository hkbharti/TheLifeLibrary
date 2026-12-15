import { NextResponse } from 'next/server';
import { api } from '../../../lib/owner';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!api) {
    return NextResponse.json({ ready: false, reason: 'unconfigured' }, { status: 503 });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${api.replace(/\/+$/, '')}/actuator/health`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      return NextResponse.json({ ready: true });
    }
    return NextResponse.json({ ready: false, status: res.status }, { status: 503 });
  } catch {
    return NextResponse.json({ ready: false }, { status: 503 });
  }
}
