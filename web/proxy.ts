import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const OWNER_ONLY_TABS = new Set([
  '/habits',
  '/study',
  '/journal',
  '/review',
]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (OWNER_ONLY_TABS.has(pathname) && !request.cookies.has('HUBSESSION')) {
    const url = request.nextUrl.clone();
    url.pathname = '/';
    url.search = '';
    return NextResponse.redirect(url, 307);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/habits',
    '/study',
    '/journal',
    '/review',
  ],
};
