import { cookies } from 'next/headers';
import { api } from './owner';

export type SearchHit = {
  type: 'project' | 'note' | 'book' | 'habit' | 'study' | 'journal';
  id: string;
  title: string;
  subtitle: string;
  snippet: string;
  href: string;
  published: boolean;
  score: number;
  matchReason?: string;
  date?: string;
};

export type SearchResponse = {
  query: string;
  scope: 'public' | 'owner';
  total: number;
  hits: SearchHit[];
};

export type SearchFilters = {
  type?: string;
  topic?: string;
  tag?: string;
  status?: string;
  from?: string;
  to?: string;
};

export async function runSearchForViewer(
  query: string,
  filters: SearchFilters | string,
  isOwner: boolean
): Promise<SearchResponse> {
  const q = query.trim();
  const f: SearchFilters = typeof filters === 'string' ? { type: filters } : filters;
  const scope: 'public' | 'owner' = isOwner ? 'owner' : 'public';
  const hasFilters = Boolean(
    f.topic?.trim() ||
      f.tag?.trim() ||
      f.from?.trim() ||
      f.to?.trim() ||
      (f.type && f.type !== 'all') ||
      (isOwner && f.status && f.status !== 'all')
  );
  if (!api || (!q && !hasFilters)) {
    return { query: q, scope, total: 0, hits: [] };
  }

  const params = new URLSearchParams({ q, type: f.type || 'all' });
  if (f.topic?.trim()) params.set('topic', f.topic.trim());
  if (f.tag?.trim()) params.set('tag', f.tag.trim());
  if (f.from?.trim()) params.set('from', f.from.trim());
  if (f.to?.trim()) params.set('to', f.to.trim());
  if (isOwner && f.status && f.status !== 'all') params.set('status', f.status);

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
