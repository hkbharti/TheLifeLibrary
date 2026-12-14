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

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: 'Invalid project id' }, { status: 400 });
  }

  const auth = await getSessionHeaders();
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: 'Forbidden' }, { status: auth.errorStatus });
  }

  const body = await request.text();
  const res = await fetch(`${api}/api/owner/projects/${id}`, {
    method: 'PUT',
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

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: 'Invalid project id' }, { status: 400 });
  }

  const auth = await getSessionHeaders();
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if ('errorStatus' in auth) {
    return NextResponse.json({ error: 'Forbidden' }, { status: auth.errorStatus });
  }

  const res = await fetch(`${api}/api/owner/projects/${id}`, {
    method: 'DELETE',
    headers: {
      Cookie: auth.cookieHeader,
      'X-CSRF-TOKEN': auth.csrf,
    },
    cache: 'no-store',
    redirect: 'error',
  });
  if (res.status === 204) {
    return new NextResponse(null, { status: 204 });
  }
  const text = await res.text();
  return new NextResponse(text, {
    status: res.status,
    headers: { 'Content-Type': res.headers.get('content-type') || 'application/json' },
  });
}
