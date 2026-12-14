import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const api = process.env.HUB_API_URL?.replace(/\/$/, '');

export async function POST() {
  const session = (await cookies()).get('HUBSESSION');
  if (!api || !session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const cookieHeader = 'HUBSESSION=' + encodeURIComponent(session.value);
  const csrfRes = await fetch(`${api}/api/owner/session`, {
    headers: { Cookie: cookieHeader },
    cache: 'no-store',
    redirect: 'error',
  });
  if (!csrfRes.ok) {
    return NextResponse.json({ error: 'Forbidden' }, { status: csrfRes.status });
  }
  const { csrf } = (await csrfRes.json()) as { csrf: string };

  const res = await fetch(`${api}/api/owner/github/refresh`, {
    method: 'POST',
    headers: {
      Cookie: cookieHeader,
      'X-CSRF-TOKEN': csrf,
    },
    cache: 'no-store',
    redirect: 'error',
  });
  const text = await res.text();
  return new NextResponse(text, {
    status: res.status,
    headers: { 'Content-Type': res.headers.get('content-type') || 'application/json' },
  });
}
