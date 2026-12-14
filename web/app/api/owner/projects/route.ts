import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const api = process.env.HUB_API_URL?.replace(/\/$/, '');

async function getSessionHeaders() {
  const session = (await cookies()).get('HUBSESSION');
  if (!api || !session) return null;
  const cookieHeader = 'HUBSESSION=' + encodeURIComponent(session.value);
  const csrfRes = await fetch(`${api}/api/owner/session`, {
    headers: { Cookie: cookieHeader },
    cache: 'no-store',
    redirect: 'error',
  });
  if (!csrfRes.ok) {
    return { errorStatus: csrfRes.status };
  }
  const { csrf } = (await csrfRes.json()) as { csrf: string };
  return { cookieHeader, csrf };
}

export async function GET() {
  const session = (await cookies()).get('HUBSESSION');
  if (!api || !session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const res = await fetch(`${api}/api/owner/projects`, {
    headers: { Cookie: 'HUBSESSION=' + encodeURIComponent(session.value) },
    cache: 'no-store',
    redirect: 'error',
  });
  const text = await res.text();
  return new NextResponse(text, {
    status: res.status,
    headers: { 'Content-Type': res.headers.get('content-type') || 'application/json' },
  });
}

export async function POST(request: Request) {
  const auth = await getSessionHeaders();
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: 'Forbidden' }, { status: auth.errorStatus });
  }

  const body = await request.text();
  const res = await fetch(`${api}/api/owner/projects`, {
    method: 'POST',
    headers: {
      Cookie: auth.cookieHeader,
      'X-CSRF-TOKEN': auth.csrf,
      'Content-Type': 'application/json',
    },
    body,
    cache: 'no-store',
    redirect: 'error',
  });
  const text = await res.text();
  return new NextResponse(text, {
    status: res.status,
    headers: { 'Content-Type': res.headers.get('content-type') || 'application/json' },
  });
}
