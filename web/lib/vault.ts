import { notes } from './notes';

export type Note = (typeof notes)[number];
const api = process.env.HUB_API_URL?.replace(/\/$/, '');
export const sampleMode = !api;

async function request(path: string) {
  return fetch(`${api}/api/public/notes${path}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(5000),
  });
}

export async function getNotes(): Promise<Note[] | null> {
  if (!api) return notes;
  try {
    const response = await request('');
    if (!response.ok) return null;
    const data = await response.json();
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

export async function getNote(slug: string): Promise<Note | null> {
  if (!api) return notes.find(note => note.slug === slug) ?? null;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  const response = await request('/' + slug);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Vault request failed');
  return response.json();
}
