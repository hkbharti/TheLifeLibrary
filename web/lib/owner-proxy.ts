import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const DEFAULT_TIMEOUT_MS = 15_000;

export type OwnerProxyOptions = {
  /** Timeout in milliseconds for each upstream API call (default: 15000ms). */
  timeoutMs?: number;
};

function apiBaseUrl(): string | null {
  const raw = process.env.HUB_API_URL?.trim();
  return raw ? raw.replace(/\/$/, '') : null;
}

function expiredSessionResponse(): NextResponse {
  return NextResponse.json(
    {
      error: 'Your owner session has expired. Please sign in again.',
      code: 'SESSION_EXPIRED',
    },
    { status: 401, headers: { 'Cache-Control': 'no-store' } }
  );
}

function forbiddenResponse(): NextResponse {
  return NextResponse.json(
    {
      error: 'Owner permissions are required for this action.',
      code: 'FORBIDDEN',
    },
    { status: 403, headers: { 'Cache-Control': 'no-store' } }
  );
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      cache: 'no-store',
      redirect: 'error',
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

function isAbortOrTimeout(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return err.name === 'AbortError' || err.name === 'TimeoutError';
}

export async function forwardOwnerRequest(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  body?: string,
  options?: OwnerProxyOptions
): Promise<NextResponse> {
  const api = apiBaseUrl();
  if (!api) {
    return NextResponse.json(
      {
        error: 'Backend API is not configured in this environment.',
        code: 'API_NOT_CONFIGURED',
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const session = (await cookies()).get('HUBSESSION');
  if (!session?.value) {
    return expiredSessionResponse();
  }

  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const cookieHeader = 'HUBSESSION=' + encodeURIComponent(session.value);
  const headers: Record<string, string> = { Cookie: cookieHeader };

  try {
    if (method !== 'GET') {
      const csrfRes = await fetchWithTimeout(
        `${api}/api/owner/session`,
        { headers: { Cookie: cookieHeader } },
        timeoutMs
      );
      if (csrfRes.status === 401) {
        return expiredSessionResponse();
      }
      if (csrfRes.status === 403) {
        return forbiddenResponse();
      }
      if (!csrfRes.ok) {
        return NextResponse.json(
          {
            error: `Unable to verify owner session (${csrfRes.status}). Please retry.`,
            code: 'SESSION_CHECK_FAILED',
          },
          { status: csrfRes.status >= 500 ? 502 : csrfRes.status, headers: { 'Cache-Control': 'no-store' } }
        );
      }
      const { csrf } = (await csrfRes.json()) as { csrf?: string };
      if (!csrf) {
        return expiredSessionResponse();
      }
      headers['X-CSRF-TOKEN'] = csrf;
    }

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetchWithTimeout(
      `${api}${path}`,
      { method, headers, body },
      timeoutMs
    );

    if (res.status === 401) {
      return expiredSessionResponse();
    }

    if (res.status === 204) {
      return new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
    }

    const contentType = res.headers.get('content-type') || 'application/json';
    const responseHeaders: Record<string, string> = {
      'Content-Type': contentType,
      'Cache-Control': res.headers.get('cache-control') || 'no-store',
    };
    const disposition = res.headers.get('content-disposition');
    if (disposition) {
      responseHeaders['Content-Disposition'] = disposition;
    }

    // Read raw bytes so JSON, Markdown, CSV, and binary ZIP payloads all pass through losslessly
    const payload = await res.arrayBuffer();
    if (res.status === 403 && payload.byteLength === 0) {
      return forbiddenResponse();
    }

    return new NextResponse(payload, {
      status: res.status,
      headers: responseHeaders,
    });
  } catch (err) {
    if (isAbortOrTimeout(err)) {
      return NextResponse.json(
        {
          error: 'The API request timed out. Please retry in a moment.',
          code: 'UPSTREAM_TIMEOUT',
        },
        { status: 504, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    return NextResponse.json(
      {
        error: 'The backend API is currently unreachable. Please retry shortly.',
        code: 'UPSTREAM_UNAVAILABLE',
      },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
