import { NextResponse } from 'next/server';
import { api } from './owner';

export async function proxyAuthRequest(request: Request, targetPath: string): Promise<NextResponse> {
  if (!api) {
    return NextResponse.json({ error: 'HUB_API_URL is not configured' }, { status: 503 });
  }

  const incomingUrl = new URL(request.url);
  const targetUrl = `${api.replace(/\/+$/, '')}${targetPath}${incomingUrl.search}`;

  const headers = new Headers();
  headers.set('x-hub-proxy', '1');
  const cookie = request.headers.get('cookie');
  if (cookie) headers.set('cookie', cookie);
  const contentType = request.headers.get('content-type');
  if (contentType) headers.set('content-type', contentType);

  const method = request.method.toUpperCase();
  const body = method === 'GET' || method === 'HEAD' ? undefined : await request.text();

  const upstream = await fetch(targetUrl, {
    method,
    headers,
    body,
    redirect: 'manual',
    cache: 'no-store',
  });

  const outHeaders = new Headers();
  const location = upstream.headers.get('location');
  if (location) outHeaders.set('location', location);
  const upstreamType = upstream.headers.get('content-type');
  if (upstreamType) outHeaders.set('content-type', upstreamType);

  const setCookies =
    typeof upstream.headers.getSetCookie === 'function'
      ? upstream.headers.getSetCookie()
      : [];
  for (const sc of setCookies) {
    // Strip upstream Domain attribute so HUBSESSION stays first-party on the web origin
    outHeaders.append('set-cookie', sc.replace(/;\s*Domain=[^;]*/gi, ''));
  }

  if (upstream.status >= 300 && upstream.status < 400) {
    return new NextResponse(null, { status: upstream.status, headers: outHeaders });
  }

  const payload = await upstream.text();
  return new NextResponse(payload, { status: upstream.status, headers: outHeaders });
}
