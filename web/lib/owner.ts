import { cookies } from 'next/headers';

export const api = process.env.HUB_API_URL;

export async function ownerSession(): Promise<{ csrf: string } | null> {
  const session = (await cookies()).get('HUBSESSION');
  if (!api || !session) return null;
  const response = await fetch(api + '/api/owner/session', {
    headers: { Cookie: 'HUBSESSION=' + encodeURIComponent(session.value) },
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw new Error('Owner session unavailable');
  return response.json();
}
