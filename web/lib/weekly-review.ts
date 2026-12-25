import { cookies } from 'next/headers';

export type WeeklyReadingSession = {
  id: number;
  bookId: number;
  bookSlug: string;
  bookTitle: string;
  sessionDate: string;
  pagesRead: number;
  minutes: number;
  note: string;
  currentPage: number;
  totalPages: number;
};

export type WeeklyHabitGoal = {
  id: number;
  slug: string;
  name: string;
  category: string;
  trackingType: 'duration' | 'check' | 'quit' | 'count';
  unitLabel: string;
  loggedAmount: number;
  targetAmount: number;
  completionPct: number;
  activeDaysInWindow: number;
  currentStreak: number;
  isPrivate: boolean;
};

export type WeeklyVaultNote = {
  id: number;
  slug: string;
  title: string;
  topic: string;
  published: boolean;
  publishedAt: string | null;
  updatedAt: string;
  tags: string[];
};

export type WeeklyStudyReview = {
  id: number;
  topic: string;
  kind: string;
  title: string;
  status: string;
  nextReviewDate: string | null;
  lastReviewedAt: string | null;
};

export type WeeklyJournalItem = {
  id: number;
  entryDate: string;
  title: string;
  mood: string;
  category: string;
  highlights: string;
};

export type WeeklyReviewData = {
  startDate: string;
  endDate: string;
  days: number;
  timezone: string;
  reading: {
    totalMinutes: number;
    totalPages: number;
    sessionCount: number;
    booksTouched: number;
    sessions: WeeklyReadingSession[];
  };
  habits: {
    averageGoalCompletionPct: number;
    goalsMetCount: number;
    totalTracks: number;
    totalLoggedMinutes: number;
    totalCheckIns: number;
    activeDays: number;
    tracks: WeeklyHabitGoal[];
  };
  vault: {
    publishedInWindowCount: number;
    updatedInWindowCount: number;
    draftCount: number;
    publishedNotes: WeeklyVaultNote[];
    recentlyUpdatedNotes: WeeklyVaultNote[];
  };
  studyAndJournal: {
    studyReviewedCount: number;
    studyDueCount: number;
    studyReviewed: WeeklyStudyReview[];
    journalEntries: WeeklyJournalItem[];
  };
};

export async function getOwnerWeeklyReview(days = 7): Promise<{
  review: WeeklyReviewData | null;
  unavailable: boolean;
}> {
  const api = process.env.HUB_API_URL?.replace(/\/$/, '');
  if (!api) return { review: null, unavailable: true };

  const session = (await cookies()).get('HUBSESSION');
  if (!session?.value) return { review: null, unavailable: false };

  try {
    const res = await fetch(`${api}/api/owner/weekly-review?days=${days}`, {
      headers: { Cookie: 'HUBSESSION=' + encodeURIComponent(session.value) },
      cache: 'no-store',
      redirect: 'error',
    });
    if (!res.ok) return { review: null, unavailable: res.status >= 500 };
    const review = (await res.json()) as WeeklyReviewData;
    return { review, unavailable: false };
  } catch {
    return { review: null, unavailable: true };
  }
}
