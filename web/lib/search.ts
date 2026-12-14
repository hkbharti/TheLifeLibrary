import { cookies } from 'next/headers';
import { api } from './owner';

export type SearchHit = {
  type: 'project' | 'note' | 'book' | 'habit';
  id: string;
  title: string;
  subtitle: string;
  snippet: string;
  href: string;
  published: boolean;
  score: number;
};

export type SearchResponse = {
  query: string;
  scope: 'public' | 'owner';
  total: number;
  hits: SearchHit[];
};

export async function runSearchForViewer(
  query: string,
  type: string,
  isOwner: boolean
): Promise<SearchResponse> {
  const q = query.trim();
  const scope: 'public' | 'owner' = isOwner ? 'owner' : 'public';
  if (!api || !q) {
    return { query: q, scope, total: 0, hits: [] };
  }

  const params = new URLSearchParams({ q, type: type || 'all' });
  const endpoint = isOwner ? `/api/owner/search?${params}` : `/api/public/search?${params}`;
  const headers: Record<string, string> = {};
  if (isOwner) {
    const session = (await cookies()).get('HUBSESSION');
    if (session) headers.Cookie = 'HUBSESSION=' + encodeURIComponent(session.value);
  }

  try {
    const res = await fetch(`${api}${endpoint}`, { headers, cache: 'no-store' });
    if (res.ok) {
      return (await res.json()) as SearchResponse;
    }
  } catch {}

  return { query: q, scope, total: 0, hits: [] };
}
