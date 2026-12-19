import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const api = process.env.HUB_API_URL?.replace(/\/$/, '');

export async function forwardOwnerRequest(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  body?: string
): Promise<NextResponse> {
  const session = (await cookies()).get('HUBSESSION');
  if (!api || !session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const cookieHeader = 'HUBSESSION=' + encodeURIComponent(session.value);
  const headers: Record<string, string> = { Cookie: cookieHeader };

  if (method !== 'GET') {
    const csrfRes = await fetch(`${api}/api/owner/session`, {
      headers: { Cookie: cookieHeader },
      cache: 'no-store',
      redirect: 'error',
    });
    if (!csrfRes.ok) {
      return NextResponse.json({ error: 'Forbidden' }, { status: csrfRes.status });
    }
    const { csrf } = (await csrfRes.json()) as { csrf: string };
    headers['X-CSRF-TOKEN'] = csrf;
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${api}${path}`, {
    method,
    headers,
    body,
    cache: 'no-store',
    redirect: 'error',
  });

  if (res.status === 204) {
    return new NextResponse(null, { status: 204 });
  }
  const text = await res.text();
  const responseHeaders: Record<string, string> = {
    'Content-Type': res.headers.get('content-type') || 'application/json',
  };
  const disposition = res.headers.get('content-disposition');
  if (disposition) {
    responseHeaders['Content-Disposition'] = disposition;
  }
  const cacheControl = res.headers.get('cache-control');
  if (cacheControl) {
    responseHeaders['Cache-Control'] = cacheControl;
  }
  return new NextResponse(text, {
    status: res.status,
    headers: responseHeaders,
  });
}
