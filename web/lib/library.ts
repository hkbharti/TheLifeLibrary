import { cookies } from 'next/headers';
import {
  INITIAL_BOOKS,
  INITIAL_HABITS,
  type BookItem,
  type HabitTrack,
  type HeatmapDay,
} from './hub-data';

export type LibraryLoadResult<T> = {
  items: T[];
  unavailable: boolean;
  demoMode: boolean;
};

export function emptyHeatmap364(): HeatmapDay[] {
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
const PUBLIC_REVALIDATE_SECONDS = 60;

export async function getBooksForViewer(isOwner: boolean): Promise<LibraryLoadResult<BookItem>> {
  // Only return sample records in explicit demo mode (when HUB_API_URL is unset).
  if (!api) {
    return { items: INITIAL_BOOKS, unavailable: false, demoMode: true };
  }
  try {
    if (isOwner) {
      const session = (await cookies()).get('HUBSESSION');
      if (session) {
        const res = await fetch(`${api}/api/owner/books`, {
          headers: { Cookie: 'HUBSESSION=' + encodeURIComponent(session.value) },
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) return { items: data, unavailable: false, demoMode: false };
        }
        return { items: [], unavailable: true, demoMode: false };
      }
    }
    const res = await fetch(`${api}/api/public/books`, {
      next: { revalidate: PUBLIC_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) return { items: data, unavailable: false, demoMode: false };
    }
  } catch {
    // Fall through to unavailable state in configured deployments
  }
  return { items: [], unavailable: true, demoMode: false };
}

export async function getHabitsForViewer(isOwner: boolean): Promise<LibraryLoadResult<HabitTrack>> {
  if (!api) {
    return { items: INITIAL_HABITS, unavailable: false, demoMode: true };
  }
  try {
    if (isOwner) {
      const session = (await cookies()).get('HUBSESSION');
      if (session) {
        const res = await fetch(`${api}/api/owner/habits`, {
          headers: { Cookie: 'HUBSESSION=' + encodeURIComponent(session.value) },
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) return { items: data, unavailable: false, demoMode: false };
        }
        return { items: [], unavailable: true, demoMode: false };
      }
    }
    const res = await fetch(`${api}/api/public/habits`, {
      next: { revalidate: PUBLIC_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) return { items: data, unavailable: false, demoMode: false };
    }
  } catch {
    // Fall through to unavailable state in configured deployments
  }
  return { items: [], unavailable: true, demoMode: false };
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
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) return data as HeatmapDay[];
        }
      }
    }
    const res = await fetch(`${api}/api/public/habits/heatmap`, {
      next: { revalidate: PUBLIC_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) return data as HeatmapDay[];
    }
  } catch {}
  return emptyHeatmap364();
}

export async function loadLibraryForViewer(isOwner: boolean) {
  const [booksResult, habitsResult, heatmap] = await Promise.all([
    getBooksForViewer(isOwner),
    getHabitsForViewer(isOwner),
    getHabitHeatmap(isOwner),
  ]);
  return {
    books: booksResult.items,
    booksUnavailable: booksResult.unavailable,
    habits: habitsResult.items,
    habitsUnavailable: habitsResult.unavailable,
    heatmap,
  };
}
