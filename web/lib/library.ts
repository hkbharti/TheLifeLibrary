import { cookies } from 'next/headers';
import {
  INITIAL_BOOKS,
  INITIAL_HABITS,
  type BookItem,
  type HabitTrack,
  type HeatmapDay,
} from './hub-data';

function emptyHeatmap364(): HeatmapDay[] {
  const days: HeatmapDay[] = [];
  const today = new Date();
  for (let i = 363; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push({ date: d.toISOString().slice(0, 10), dsa: 0, reading: 0, hobbies: 0 });
  }
  return days;
}

const api = process.env.HUB_API_URL?.replace(/\/$/, '');

export async function getBooksForViewer(isOwner: boolean): Promise<BookItem[]> {
  if (!api) return INITIAL_BOOKS;
  try {
    if (isOwner) {
      const session = (await cookies()).get('HUBSESSION');
      if (session) {
        const res = await fetch(`${api}/api/owner/books`, {
          headers: { Cookie: 'HUBSESSION=' + encodeURIComponent(session.value) },
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) return data;
        }
      }
    }
    const res = await fetch(`${api}/api/public/books`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) return data;
    }
  } catch {}
  return INITIAL_BOOKS;
}

export async function getHabitsForViewer(isOwner: boolean): Promise<HabitTrack[]> {
  if (!api) return INITIAL_HABITS;
  try {
    if (isOwner) {
      const session = (await cookies()).get('HUBSESSION');
      if (session) {
        const res = await fetch(`${api}/api/owner/habits`, {
          headers: { Cookie: 'HUBSESSION=' + encodeURIComponent(session.value) },
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) return data;
        }
      }
    }
    const res = await fetch(`${api}/api/public/habits`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) return data;
    }
  } catch {}
  return INITIAL_HABITS;
}

export async function getHabitHeatmap(isOwner = false): Promise<HeatmapDay[]> {
  if (!api) return emptyHeatmap364();
  try {
    if (isOwner) {
      const session = (await cookies()).get('HUBSESSION');
      if (session) {
        const res = await fetch(`${api}/api/owner/habits/heatmap`, {
          headers: { Cookie: 'HUBSESSION=' + encodeURIComponent(session.value) },
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) return data as HeatmapDay[];
        }
      }
    }
    const res = await fetch(`${api}/api/public/habits/heatmap`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) return data as HeatmapDay[];
    }
  } catch {}
  return emptyHeatmap364();
}
