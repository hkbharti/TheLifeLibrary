import { cookies } from 'next/headers';
import { notes } from './notes';

export type Backlink = {
  slug: string;
  title: string;
  topic: string;
  published: boolean;
};

export type NoteRevision = {
  id: number;
  noteId: number;
  title: string;
  topic: string;
  body: string;
  code: string | null;
  pythonCode: string | null;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  timeComplexity: string;
  spaceComplexity: string;
  edgeCases: string;
  tags: string[];
  savedAt: string;
};

export type Note = {
  id?: number;
  slug: string;
  title: string;
  topic: string;
  body: string;
  code: string | null;
  pythonCode?: string | null;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  timeComplexity?: string;
  spaceComplexity?: string;
  edgeCases?: string;
  tags?: string[];
  backlinks?: Backlink[];
  published?: boolean;
  publishedAt?: string | null;
  updatedAt?: string;
  version?: number;
};

export type NotePayload = {
  slug: string;
  title: string;
  topic: string;
  body: string;
  code: string | null;
  pythonCode: string | null;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  timeComplexity: string;
  spaceComplexity: string;
  edgeCases: string;
  tags: string[];
  published: boolean;
  expectedVersion?: number;
};

const api = process.env.HUB_API_URL?.replace(/\/$/, '');
export const sampleMode = !api;

async function request(path: string) {
  return fetch(`${api}/api/public/notes${path}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(5000),
  });
}

export async function getNotes(): Promise<Note[] | null> {
  if (!api) return notes.map((n) => ({ ...n, published: true }));
  try {
    const response = await request('');
    if (!response.ok) return null;
    const data = await response.json();
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

export async function getNotesForViewer(isOwner: boolean): Promise<Note[] | null> {
  if (!api) return notes.map((n) => ({ ...n, published: true }));
  if (isOwner) {
    const session = (await cookies()).get('HUBSESSION');
    if (session) {
      try {
        const res = await fetch(`${api}/api/owner/notes`, {
          headers: { Cookie: 'HUBSESSION=' + encodeURIComponent(session.value) },
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) return data;
        }
      } catch {}
    }
  }
  return getNotes();
}

export async function getNote(slug: string): Promise<Note | null> {
  if (!api) {
    const found = notes.find((note) => note.slug === slug);
    return found ? { ...found, published: true } : null;
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  const response = await request('/' + slug);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Vault request failed');
  return response.json();
}

export async function getNoteForViewer(slug: string, isOwner: boolean): Promise<Note | null> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  if (!api) return getNote(slug);

  if (isOwner) {
    const session = (await cookies()).get('HUBSESSION');
    if (session) {
      try {
        const res = await fetch(`${api}/api/owner/notes/${slug}`, {
          headers: { Cookie: 'HUBSESSION=' + encodeURIComponent(session.value) },
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) return res.json();
        if (res.status === 404) return null;
      } catch {}
    }
  }
  return getNote(slug);
}
