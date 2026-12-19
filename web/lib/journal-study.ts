import { cookies } from 'next/headers';

export type JournalEntry = {
  id: number;
  entryDate: string;
  title: string;
  mood: string;
  category: string;
  highlights: string;
  body: string;
  nextFocus: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
};

export type StudyNoteKind = 'concept' | 'interview' | 'cheatsheet';
export type StudyNoteDifficulty = 'Core' | 'Intermediate' | 'Senior';
export type StudyNoteStatus = 'To Revise' | 'Reviewing' | 'Mastered';

export type StudyNote = {
  id: number;
  topic: string;
  kind: StudyNoteKind;
  title: string;
  summary: string;
  content: string;
  difficulty: StudyNoteDifficulty;
  status: StudyNoteStatus;
  tags: string[];
  sortOrder: number;
  nextReviewDate?: string | null;
  reviewIntervalDays?: number;
  reviewCount?: number;
  lastReviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type OwnerCollectionResult<T> = {
  items: T[];
  unavailable: boolean;
};

const api = process.env.HUB_API_URL?.replace(/\/$/, '');

export async function getOwnerJournalEntries(): Promise<OwnerCollectionResult<JournalEntry>> {
  if (!api) return { items: [], unavailable: false };
  const session = (await cookies()).get('HUBSESSION');
  if (!session) return { items: [], unavailable: false };

  try {
    const res = await fetch(`${api}/api/owner/journal`, {
      headers: { Cookie: 'HUBSESSION=' + encodeURIComponent(session.value) },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) return { items: data as JournalEntry[], unavailable: false };
    }
  } catch {}
  return { items: [], unavailable: true };
}

export async function getOwnerStudyNotes(): Promise<OwnerCollectionResult<StudyNote>> {
  if (!api) return { items: [], unavailable: false };
  const session = (await cookies()).get('HUBSESSION');
  if (!session) return { items: [], unavailable: false };

  try {
    const res = await fetch(`${api}/api/owner/study`, {
      headers: { Cookie: 'HUBSESSION=' + encodeURIComponent(session.value) },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) return { items: data as StudyNote[], unavailable: false };
    }
  } catch {}
  return { items: [], unavailable: true };
}
