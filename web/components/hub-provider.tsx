'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { localIsoDate } from '../lib/date';
import {
  BookItem,
  DsaEntry,
  generateHeatmapData,
  HabitTrack,
  HeatmapDay,
  INITIAL_BOOKS,
  INITIAL_DSA_ENTRIES,
  INITIAL_HABITS,
} from '../lib/hub-data';

type ToastItem = { id: number; message: string };
type ArchView = 'topology' | 'ascii';
type AdminTab = 'project' | 'dsa' | 'book' | 'habit' | 'study' | 'journal';

export type NewBookInput = {
  title: string;
  author: string;
  category: string;
  status: 'Reading' | 'Completed' | 'Queued';
  currentPage: number;
  totalPages: number;
  rating: number;
  accentColor: string;
  publicTakeaway: string;
  quote: string;
};

export type NewHabitInput = {
  name: string;
  category: string;
  trackingType?: HabitTrack['trackingType'];
  unitLabel?: string;
  isPrivate?: boolean;
  weeklyTargetMins: number;
  accentColor: string;
  icon: HabitTrack['icon'];
};

export type LogHabitOptions = {
  sessionDate?: string;
  mood?: string;
  status?: 'done' | 'slip';
};

type HubContextValue = {
  isAuthenticated: boolean;
  csrf: string | null;
  apiUrl: string | null;
  isOwner: boolean;

  dsaEntries: DsaEntry[];
  selectedDsaId: string;
  setSelectedDsaId: (id: string) => void;
  addDsaEntry: (entry: DsaEntry) => void;

  books: BookItem[];
  booksUnavailable: boolean;
  libraryHydrated: boolean;
  hydrateLibrary: (data: {
    books?: BookItem[];
    habits?: HabitTrack[];
    heatmap?: HeatmapDay[];
    booksUnavailable?: boolean;
    habitsUnavailable?: boolean;
  }) => void;
  ensureLibraryLoaded: () => Promise<{ books: BookItem[]; habits: HabitTrack[] }>;
  createBook: (input: NewBookInput) => Promise<boolean>;
  updateBook: (book: BookItem, input: NewBookInput) => Promise<boolean>;
  deleteBook: (book: BookItem) => Promise<void>;
  incrementBookPages: (bookId: string, delta: number) => Promise<void>;
  addBookTakeaway: (bookId: string, title: string, summary: string) => Promise<boolean>;
  updateBookTakeaway: (
    book: BookItem,
    chapterId: number,
    title: string,
    summary: string,
    links?: { linkedNoteSlug?: string; linkedProjectSlug?: string }
  ) => Promise<boolean>;
  deleteBookTakeaway: (book: BookItem, chapterId: number) => Promise<void>;
  logBookSession: (
    book: BookItem,
    input: { sessionDate: string; pagesRead: number; minutes: number; note: string }
  ) => Promise<boolean>;
  deleteBookSession: (book: BookItem, sessionId: number) => Promise<void>;

  habits: HabitTrack[];
  habitsUnavailable: boolean;
  heatmapData: HeatmapDay[];
  createHabit: (input: NewHabitInput) => Promise<boolean>;
  updateHabit: (habit: HabitTrack, input: NewHabitInput) => Promise<boolean>;
  deleteHabit: (habit: HabitTrack) => Promise<void>;
  resetHabit: (habit: HabitTrack, mode: 'all' | 'from_date' | 'until_date', cutoffDate?: string) => Promise<boolean>;
  hardResetAllHabits: (
    password: string,
    deleteTracks?: boolean
  ) => Promise<{ ok: boolean; error?: string; deletedSessions?: number; resetTracks?: number; deletedTracks?: number }>;
  logHabitSession: (habitId: string, mins: number, customNote?: string, opts?: LogHabitOptions) => Promise<boolean>;

  briefOpen: boolean;
  setBriefOpen: (open: boolean) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  archModal: ArchView | null;
  setArchModal: (view: ArchView | null) => void;
  resumeOpen: boolean;
  setResumeOpen: (open: boolean) => void;
  adminModal: AdminTab | null;
  setAdminModal: (tab: AdminTab | null) => void;
  activeBookId: string | null;
  setActiveBookId: (id: string | null) => void;

  toasts: ToastItem[];
  showToast: (message: string) => void;
  copyToClipboard: (text: string, successMessage: string) => void;
  navigateToTarget: (type: 'dsa' | 'book' | 'resume', id: string) => void;
};

const HubContext = createContext<HubContextValue | null>(null);

export function useHub() {
  const ctx = useContext(HubContext);
  if (!ctx) throw new Error('useHub must be used within HubProvider');
  return ctx;
}

export function HubProvider({
  children,
  initialAuthenticated,
  initialCsrf,
  apiUrl,
  initialBooks,
  initialHabits,
  initialHeatmap,
  booksUnavailable: initialBooksUnavailable = false,
  habitsUnavailable: initialHabitsUnavailable = false,
}: {
  children: React.ReactNode;
  initialAuthenticated: boolean;
  initialCsrf: string | null;
  apiUrl: string | null;
  initialBooks?: BookItem[];
  initialHabits?: HabitTrack[];
  initialHeatmap?: HeatmapDay[];
  booksUnavailable?: boolean;
  habitsUnavailable?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const isDemoMode = !apiUrl;

  const [dsaEntries, setDsaEntries] = useState<DsaEntry[]>(INITIAL_DSA_ENTRIES);
  const [selectedDsaId, setSelectedDsaId] = useState<string>(INITIAL_DSA_ENTRIES[0].id);
  const [books, setBooks] = useState<BookItem[]>(() => initialBooks ?? (isDemoMode ? INITIAL_BOOKS : []));
  const [habits, setHabits] = useState<HabitTrack[]>(() => initialHabits ?? (isDemoMode ? INITIAL_HABITS : []));
  const [heatmapData, setHeatmapData] = useState<HeatmapDay[]>(() => initialHeatmap ?? generateHeatmapData());
  const [booksUnavailable, setBooksUnavailable] = useState<boolean>(initialBooksUnavailable);
  const [habitsUnavailable, setHabitsUnavailable] = useState<boolean>(initialHabitsUnavailable);
  const [libraryHydrated, setLibraryHydrated] = useState<boolean>(
    Boolean(isDemoMode || initialBooks !== undefined || initialHabits !== undefined)
  );
  const booksRef = useRef<BookItem[]>(books);
  const habitsRef = useRef<HabitTrack[]>(habits);
  const booksLoadedRef = useRef<boolean>(Boolean(isDemoMode || initialBooks !== undefined));
  const habitsLoadedRef = useRef<boolean>(Boolean(isDemoMode || initialHabits !== undefined));

  booksRef.current = books;
  habitsRef.current = habits;

  const [briefOpen, setBriefOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [archModal, setArchModal] = useState<ArchView | null>(null);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [adminModal, setAdminModal] = useState<AdminTab | null>(null);
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const isOwner = initialAuthenticated;

  useEffect(() => {
    if (initialBooks !== undefined) {
      setBooks(initialBooks);
      booksLoadedRef.current = true;
      setLibraryHydrated(true);
    }
  }, [initialBooks]);

  useEffect(() => {
    if (initialHabits !== undefined) {
      setHabits(initialHabits);
      habitsLoadedRef.current = true;
      setLibraryHydrated(true);
    }
  }, [initialHabits]);

  useEffect(() => {
    if (initialHeatmap) setHeatmapData(initialHeatmap);
  }, [initialHeatmap]);

  const hydrateLibrary = useCallback(
    (data: {
      books?: BookItem[];
      habits?: HabitTrack[];
      heatmap?: HeatmapDay[];
      booksUnavailable?: boolean;
      habitsUnavailable?: boolean;
    }) => {
      if (data.books !== undefined) {
        setBooks(data.books);
        booksRef.current = data.books;
        booksLoadedRef.current = true;
      }
      if (data.habits !== undefined) {
        setHabits(data.habits);
        habitsRef.current = data.habits;
        habitsLoadedRef.current = true;
      }
      if (data.heatmap !== undefined) {
        setHeatmapData(data.heatmap);
      }
      if (data.booksUnavailable !== undefined) {
        setBooksUnavailable(data.booksUnavailable);
      }
      if (data.habitsUnavailable !== undefined) {
        setHabitsUnavailable(data.habitsUnavailable);
      }
      setLibraryHydrated(true);
    },
    []
  );

  const ensureLibraryLoaded = useCallback(async (): Promise<{ books: BookItem[]; habits: HabitTrack[] }> => {
    if (isDemoMode || !isOwner) {
      return { books: booksRef.current, habits: habitsRef.current };
    }
    const needBooks = !booksLoadedRef.current;
    const needHabits = !habitsLoadedRef.current;
    if (!needBooks && !needHabits) {
      return { books: booksRef.current, habits: habitsRef.current };
    }

    let nextBooks = booksRef.current;
    let nextHabits = habitsRef.current;

    await Promise.all([
      needBooks
        ? fetch('/api/owner/books', { cache: 'no-store' })
            .then(async (res) => {
              if (!res.ok) {
                setBooksUnavailable(true);
                return;
              }
              const data = (await res.json()) as BookItem[];
              if (Array.isArray(data)) {
                nextBooks = data;
                setBooks(data);
                booksRef.current = data;
                booksLoadedRef.current = true;
                setBooksUnavailable(false);
              }
            })
            .catch(() => setBooksUnavailable(true))
        : Promise.resolve(),
      needHabits
        ? fetch('/api/owner/habits', { cache: 'no-store' })
            .then(async (res) => {
              if (!res.ok) {
                setHabitsUnavailable(true);
                return;
              }
              const data = (await res.json()) as HabitTrack[];
              if (Array.isArray(data)) {
                nextHabits = data;
                setHabits(data);
                habitsRef.current = data;
                habitsLoadedRef.current = true;
                setHabitsUnavailable(false);
              }
            })
            .catch(() => setHabitsUnavailable(true))
        : Promise.resolve(),
    ]);

    setLibraryHydrated(true);
    return { books: nextBooks, habits: nextHabits };
  }, [isDemoMode, isOwner]);

  // Lazily load owner books/habits if the Log Entry modal opens from a route that skipped library SSR
  useEffect(() => {
    if (adminModal && isOwner && (!booksLoadedRef.current || !habitsLoadedRef.current)) {
      void ensureLibraryLoaded();
    }
  }, [adminModal, isOwner, ensureLibraryLoaded]);

  const showToast = useCallback((message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  // Tab-scoped session guard + bfcache protection:
  // - Closing a tab clears sessionStorage; reopening in a fresh tab auto-terminates leftover HUBSESSION.
  // - Restoring a page from browser Back/Forward cache reloads so stale authenticated DOM never flashes.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const TAB_AUTH_KEY = 'hub-tab-auth';

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        window.location.reload();
      }
    };
    window.addEventListener('pageshow', onPageShow);

    try {
      const url = new URL(window.location.href);
      const justLoggedIn = url.searchParams.get('loggedIn') === '1';
      const justSignedOut = url.searchParams.get('signedOut') === '1';

      if (justSignedOut) {
        window.sessionStorage.removeItem(TAB_AUTH_KEY);
        url.searchParams.delete('signedOut');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
        showToast('Signed out of Owner Mode');
      } else if (isOwner && justLoggedIn) {
        window.sessionStorage.setItem(TAB_AUTH_KEY, '1');
        url.searchParams.delete('loggedIn');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      } else if (isOwner && initialCsrf) {
        const hasTabSession = window.sessionStorage.getItem(TAB_AUTH_KEY) === '1';
        if (!hasTabSession) {
          // New tab opened with a leftover browser cookie from a closed tab -> sign out cleanly
          const body = new URLSearchParams({ _csrf: initialCsrf }).toString();
          void fetch('/logout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body,
            credentials: 'same-origin',
            redirect: 'manual',
          }).finally(() => {
            window.location.replace('/');
          });
        }
      } else if (!isOwner) {
        window.sessionStorage.removeItem(TAB_AUTH_KEY);
      }
    } catch {
      // Ignore storage access errors in restricted privacy contexts
    }

    return () => {
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [isOwner, initialCsrf, showToast]);

  const copyToClipboard = useCallback(
    (text: string, successMessage: string) => {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        navigator.clipboard
          .writeText(text)
          .then(() => showToast(successMessage))
          .catch(() => showToast('Clipboard copy failed'));
      } else {
        showToast('Clipboard unavailable');
      }
    },
    [showToast]
  );

  const addDsaEntry = useCallback(
    (entry: DsaEntry) => {
      setDsaEntries((prev) => [entry, ...prev]);
      setSelectedDsaId(entry.id);
      showToast(`Saved "${entry.title}" to Knowledge Vault!`);
    },
    [showToast]
  );

  const createBook = useCallback(
    async (input: NewBookInput): Promise<boolean> => {
      if (!isOwner) return false;
      if (booksUnavailable) {
        showToast('Bookshelf API is unavailable — retry loading before editing');
        return false;
      }
      try {
        const res = await fetch('/api/owner/books', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          showToast(res.status === 409 ? 'A book with that title already exists' : `Failed to add book (${res.status})`);
          return false;
        }
        const saved = (await res.json()) as BookItem;
        setBooks((prev) => [...prev, saved]);
        showToast(`Added "${saved.title}" to PostgreSQL Bookshelf`);
        router.refresh();
        return true;
      } catch {
        showToast('Network error while adding book');
        return false;
      }
    },
    [isOwner, router, showToast]
  );

  const updateBook = useCallback(
    async (book: BookItem, input: NewBookInput): Promise<boolean> => {
      if (!isOwner || !book.dbId) return false;
      try {
        const res = await fetch(`/api/owner/books/${book.dbId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slug: book.id,
            ...input,
          }),
        });
        if (!res.ok) {
          showToast(res.status === 409 ? 'A book with that slug already exists' : `Failed to update book (${res.status})`);
          return false;
        }
        const updated = (await res.json()) as BookItem;
        setBooks((prev) => prev.map((b) => (b.dbId === book.dbId ? updated : b)));
        showToast(`Updated "${updated.title}" in PostgreSQL`);
        router.refresh();
        return true;
      } catch {
        showToast('Network error while updating book');
        return false;
      }
    },
    [isOwner, router, showToast]
  );

  const deleteBook = useCallback(
    async (book: BookItem) => {
      if (!isOwner || !book.dbId) return;
      try {
        const res = await fetch(`/api/owner/books/${book.dbId}`, { method: 'DELETE' });
        if (!res.ok) {
          showToast('Failed to delete book');
          return;
        }
        setBooks((prev) => prev.filter((b) => b.dbId !== book.dbId));
        showToast(`Removed "${book.title}"`);
        router.refresh();
      } catch {
        showToast('Network error while deleting book');
      }
    },
    [isOwner, router, showToast]
  );

  const incrementBookPages = useCallback(
    async (bookId: string, delta: number) => {
      if (!isOwner) return;
      const target = books.find((b) => b.id === bookId);
      if (!target) return;

      const nextPages = Math.min(target.totalPages, target.currentPage + delta);
      const nextStatus = nextPages >= target.totalPages ? 'Completed' : target.status;

      if (target.dbId) {
        try {
          const res = await fetch(`/api/owner/books/${target.dbId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              slug: target.id,
              title: target.title,
              author: target.author,
              category: target.category,
              status: nextStatus,
              currentPage: nextPages,
              totalPages: target.totalPages,
              rating: target.rating,
              accentColor: target.accentColor,
              publicTakeaway: target.publicTakeaway,
              quote: target.quote,
            }),
          });
          if (!res.ok) {
            showToast('Failed to update reading progress');
            return;
          }
          const updated = (await res.json()) as BookItem;
          setBooks((prev) => prev.map((b) => (b.id === bookId ? updated : b)));
          showToast(`Saved +${delta} pages in "${updated.title}"`);
          router.refresh();
          return;
        } catch {
          showToast('Network error while updating book');
          return;
        }
      }

      setBooks((prev) =>
        prev.map((b) => (b.id === bookId ? { ...b, currentPage: nextPages, status: nextStatus } : b))
      );
      showToast(`Logged +${delta} pages in "${target.title}"`);
    },
    [books, isOwner, router, showToast]
  );

  const addBookTakeaway = useCallback(
    async (bookId: string, title: string, summary: string): Promise<boolean> => {
      if (!isOwner) return false;
      const target = books.find((b) => b.id === bookId);
      if (!target) return false;

      let createdId: number | undefined;
      if (target.dbId) {
        try {
          const res = await fetch(`/api/owner/books/${target.dbId}/chapters`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, summary }),
          });
          if (!res.ok) {
            showToast(`Failed to save chapter takeaway (${res.status})`);
            return false;
          }
          const created = (await res.json()) as { id?: number };
          createdId = created.id;
        } catch {
          showToast('Network error while saving chapter takeaway');
          return false;
        }
      }

      setBooks((prev) =>
        prev.map((b) =>
          b.id === bookId
            ? {
                ...b,
                chapters: [...b.chapters, { id: createdId, title, summary }],
                chapterCount: (b.chapterCount ?? b.chapters.length) + 1,
              }
            : b
        )
      );
      showToast(`Saved takeaway to "${target.title}"`);
      router.refresh();
      return true;
    },
    [books, isOwner, router, showToast]
  );

  const updateBookTakeaway = useCallback(
    async (
      book: BookItem,
      chapterId: number,
      title: string,
      summary: string,
      links?: { linkedNoteSlug?: string; linkedProjectSlug?: string }
    ): Promise<boolean> => {
      if (!isOwner || !book.dbId) return false;
      try {
        const res = await fetch(`/api/owner/books/${book.dbId}/chapters/${chapterId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            summary,
            linkedNoteSlug: links?.linkedNoteSlug?.trim() || null,
            linkedProjectSlug: links?.linkedProjectSlug?.trim() || null,
          }),
        });
        if (!res.ok) {
          showToast(`Failed to update chapter takeaway (${res.status})`);
          return false;
        }
        const updated = (await res.json()) as {
          id: number;
          title: string;
          summary: string;
          linkedNoteSlug?: string | null;
          linkedProjectSlug?: string | null;
        };
        setBooks((prev) =>
          prev.map((b) =>
            b.dbId === book.dbId
              ? {
                  ...b,
                  chapters: b.chapters.map((c) => (c.id === chapterId ? updated : c)),
                }
              : b
          )
        );
        showToast('Updated chapter takeaway in PostgreSQL');
        router.refresh();
        return true;
      } catch {
        showToast('Network error while updating chapter takeaway');
        return false;
      }
    },
    [isOwner, router, showToast]
  );

  const logBookSession = useCallback(
    async (
      book: BookItem,
      input: { sessionDate: string; pagesRead: number; minutes: number; note: string }
    ): Promise<boolean> => {
      if (!isOwner || !book.dbId) return false;
      try {
        const res = await fetch(`/api/owner/books/${book.dbId}/sessions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          showToast(`Failed to log reading session (${res.status})`);
          return false;
        }
        const updated = (await res.json()) as BookItem;
        setBooks((prev) => prev.map((b) => (b.dbId === book.dbId ? updated : b)));
        showToast(`Logged +${input.pagesRead} pages in "${updated.title}"`);
        router.refresh();
        return true;
      } catch {
        showToast('Network error while logging reading session');
        return false;
      }
    },
    [isOwner, router, showToast]
  );

  const deleteBookSession = useCallback(
    async (book: BookItem, sessionId: number) => {
      if (!isOwner || !book.dbId) return;
      try {
        const res = await fetch(`/api/owner/books/${book.dbId}/sessions/${sessionId}`, { method: 'DELETE' });
        if (!res.ok) {
          showToast('Failed to delete reading session');
          return;
        }
        const updated = (await res.json()) as BookItem;
        setBooks((prev) => prev.map((b) => (b.dbId === book.dbId ? updated : b)));
        showToast('Removed reading session & updated page progress');
        router.refresh();
      } catch {
        showToast('Network error while deleting reading session');
      }
    },
    [isOwner, router, showToast]
  );

  const deleteBookTakeaway = useCallback(
    async (book: BookItem, chapterId: number) => {
      if (!isOwner || !book.dbId) return;
      try {
        const res = await fetch(`/api/owner/books/${book.dbId}/chapters/${chapterId}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          showToast('Failed to delete chapter takeaway');
          return;
        }
        setBooks((prev) =>
          prev.map((b) =>
            b.dbId === book.dbId
              ? {
                  ...b,
                  chapters: b.chapters.filter((c) => c.id !== chapterId),
                  chapterCount: Math.max(0, (b.chapterCount ?? b.chapters.length) - 1),
                }
              : b
          )
        );
        showToast('Removed chapter takeaway');
        router.refresh();
      } catch {
        showToast('Network error while deleting chapter takeaway');
      }
    },
    [isOwner, router, showToast]
  );

  const createHabit = useCallback(
    async (input: NewHabitInput): Promise<boolean> => {
      if (!isOwner) return false;
      if (habitsUnavailable) {
        showToast('Habits API is unavailable — retry loading before editing');
        return false;
      }
      try {
        const res = await fetch('/api/owner/habits', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          showToast(res.status === 409 ? 'A habit with that name already exists' : `Failed to add habit (${res.status})`);
          return false;
        }
        const saved = (await res.json()) as HabitTrack;
        setHabits((prev) => [...prev, saved]);
        showToast(`Created habit "${saved.name}" in PostgreSQL`);
        router.refresh();
        return true;
      } catch {
        showToast('Network error while creating habit');
        return false;
      }
    },
    [isOwner, router, showToast]
  );

  const updateHabit = useCallback(
    async (habit: HabitTrack, input: NewHabitInput): Promise<boolean> => {
      if (!isOwner || !habit.dbId) return false;
      try {
        const res = await fetch(`/api/owner/habits/${habit.dbId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slug: habit.id,
            ...input,
          }),
        });
        if (!res.ok) {
          showToast(res.status === 409 ? 'A habit with that slug already exists' : `Failed to update habit (${res.status})`);
          return false;
        }
        const updated = (await res.json()) as HabitTrack;
        setHabits((prev) => prev.map((h) => (h.dbId === habit.dbId ? updated : h)));
        showToast(`Updated "${updated.name}" in PostgreSQL`);
        router.refresh();
        return true;
      } catch {
        showToast('Network error while updating habit');
        return false;
      }
    },
    [isOwner, router, showToast]
  );

  const resetHabit = useCallback(
    async (habit: HabitTrack, mode: 'all' | 'from_date' | 'until_date', cutoffDate?: string): Promise<boolean> => {
      if (!isOwner || !habit.dbId) return false;
      try {
        const res = await fetch(`/api/owner/habits/${habit.dbId}/reset`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode, cutoffDate }),
        });
        if (!res.ok) {
          showToast(`Failed to reset habit (${res.status})`);
          return false;
        }
        const updated = (await res.json()) as HabitTrack;
        setHabits((prev) => prev.map((h) => (h.dbId === habit.dbId ? updated : h)));
        showToast(
          mode === 'all'
            ? `Reset "${updated.name}" completely — fresh start from 0!`
            : `Reset "${updated.name}" (${mode === 'until_date' ? `up to ${cutoffDate}` : `from ${cutoffDate}`}) — streak is now ${updated.streak}d`
        );
        router.refresh();
        return true;
      } catch {
        showToast('Network error while resetting habit');
        return false;
      }
    },
    [isOwner, router, showToast]
  );

  const hardResetAllHabits = useCallback(
    async (
      password: string,
      deleteTracks = false
    ): Promise<{ ok: boolean; error?: string; deletedSessions?: number; resetTracks?: number; deletedTracks?: number }> => {
      if (!isOwner) return { ok: false, error: 'Owner authentication required.' };
      try {
        const res = await fetch('/api/owner/habits/hard-reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password, deleteTracks }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          detail?: string;
          error?: string;
          deletedSessions?: number;
          resetTracks?: number;
          deletedTracks?: number;
        };
        if (!res.ok) {
          return {
            ok: false,
            error:
              data.detail ||
              data.error ||
              (res.status === 403
                ? 'Incorrect hard reset password.'
                : res.status === 503
                  ? 'Hard reset password is not configured on the server (HUB_HARD_RESET_PASSWORD).'
                  : `Hard reset failed (${res.status})`),
          };
        }
        setHeatmapData((prev) => prev.map((d) => ({ ...d, dsa: 0, reading: 0, hobbies: 0 })));
        if (deleteTracks) {
          setHabits([]);
        } else {
          setHabits((prev) =>
            prev.map((h) => ({
              ...h,
              streak: 0,
              longestStreak: 0,
              weeklyActualMins: 0,
              loggedToday: false,
              lastSession: '',
            }))
          );
        }
        showToast(
          deleteTracks
            ? `Hard reset complete: cleared ${data.deletedSessions ?? 0} sessions & deleted ${data.deletedTracks ?? 0} tracks.`
            : `Hard reset complete: cleared ${data.deletedSessions ?? 0} sessions & reset ${data.resetTracks ?? 0} tracks to 0!`
        );
        router.refresh();
        return {
          ok: true,
          deletedSessions: data.deletedSessions ?? 0,
          resetTracks: data.resetTracks ?? 0,
          deletedTracks: data.deletedTracks ?? 0,
        };
      } catch {
        return { ok: false, error: 'Network error while running hard reset.' };
      }
    },
    [isOwner, router, showToast]
  );

  const deleteHabit = useCallback(
    async (habit: HabitTrack) => {
      if (!isOwner || !habit.dbId) return;
      try {
        const res = await fetch(`/api/owner/habits/${habit.dbId}`, { method: 'DELETE' });
        if (!res.ok) {
          showToast('Failed to delete habit');
          return;
        }
        setHabits((prev) => prev.filter((h) => h.dbId !== habit.dbId));
        showToast(`Removed "${habit.name}"`);
        router.refresh();
      } catch {
        showToast('Network error while deleting habit');
      }
    },
    [isOwner, router, showToast]
  );

  const logHabitSession = useCallback(
    async (habitId: string, mins: number, customNote?: string, opts?: LogHabitOptions): Promise<boolean> => {
      if (!isOwner) return false;
      const target = habits.find((h) => h.id === habitId);
      if (!target) return false;

      const mode = target.trackingType ?? 'duration';
      const unit = target.unitLabel ?? (mode === 'duration' ? 'mins' : mode === 'count' ? 'reps' : 'days');
      const status = opts?.status ?? 'done';
      const mood = opts?.mood ?? '';
      const sessionDate = opts?.sessionDate;

      if (target.dbId) {
        try {
          const res = await fetch(`/api/owner/habits/${target.dbId}/sessions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              minutes: status === 'slip' ? 0 : mins,
              note: customNote || '',
              sessionDate: sessionDate || undefined,
              mood,
              status,
            }),
          });
          if (!res.ok) {
            showToast(`Failed to log session (${res.status})`);
            return false;
          }
          const updated = (await res.json()) as HabitTrack;
          const prevLongest = target.longestStreak ?? target.streak;
          setHabits((prev) => prev.map((h) => (h.id === habitId ? updated : h)));

          if (status === 'done') {
            const heatMins = mode === 'duration' ? mins : 20;
            const targetDate = sessionDate || localIsoDate(0);
            setHeatmapData((prev) =>
              prev.map((day) => {
                if (day.date !== targetDate) return day;
                const copy = { ...day };
                const cat = target.category.trim().toLowerCase();
                if (cat === 'reading') copy.reading += heatMins;
                else if (cat === 'dsa' || cat === 'backend & java' || cat === 'system design' || cat === 'career') {
                  copy.dsa += heatMins;
                } else {
                  copy.hobbies += heatMins;
                }
                return copy;
              })
            );
          }

          if (status === 'slip') {
            showToast(`Logged slip for "${updated.name}". Fresh start tomorrow — longest streak (${updated.longestStreak ?? prevLongest}d) saved.`);
          } else if (updated.streak > prevLongest && updated.streak >= 2) {
            showToast(`🏆 New Personal Best! "${updated.name}" hit a ${updated.streak}-day streak!`);
          } else if (mode === 'quit') {
            showToast(`🛡️ Clean day logged for "${updated.name}" (${updated.streak}d smoke/habit-free!)`);
          } else if (mode === 'check') {
            showToast(`✅ Checked off "${updated.name}" (${updated.streak}d streak!)`);
          } else if (mode === 'count') {
            showToast(`Logged +${mins} ${unit} for "${updated.name}" (${updated.streak}d streak!)`);
          } else {
            showToast(`Saved +${mins}m for "${updated.name}" (${updated.streak}d streak!)`);
          }
          router.refresh();
          return true;
        } catch {
          showToast('Network error while logging session');
          return false;
        }
      }

      setHabits((prev) =>
        prev.map((h) =>
          h.id === habitId
            ? { ...h, weeklyActualMins: h.weeklyActualMins + mins, streak: h.streak + 1, loggedToday: true, lastSession: customNote || h.lastSession }
            : h
        )
      );
      showToast(`Logged for "${target.name}"`);
      return true;
    },
    [habits, isOwner, router, showToast]
  );

  const scrollToOverviewCard = useCallback((elementId: string) => {
    const attempt = () => {
      const el = document.getElementById(elementId);
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('border-brand');
      setTimeout(() => el.classList.remove('border-brand'), 1500);
    };
    setTimeout(attempt, 80);
  }, []);

  const navigateToTarget = useCallback(
    (type: 'dsa' | 'book' | 'resume', id: string) => {
      if (!isOwner) {
        if (pathname !== '/') router.push('/');
        if (type === 'dsa') scrollToOverviewCard('overview-dsa-card');
        else if (type === 'book') scrollToOverviewCard('overview-books-card');
        else scrollToOverviewCard('overview-experience-section');
        return;
      }

      if (type === 'dsa') {
        setSelectedDsaId(id);
        router.push('/vault');
      } else if (type === 'book') {
        router.push('/books');
        setActiveBookId(id);
      } else {
        if (pathname !== '/') router.push('/');
        scrollToOverviewCard('overview-experience-section');
      }
    },
    [isOwner, pathname, router, scrollToOverviewCard]
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        router.push(isOwner ? '/projects' : '/login');
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOwner, router]);

  const value = useMemo<HubContextValue>(
    () => ({
      isAuthenticated: initialAuthenticated,
      csrf: initialCsrf,
      apiUrl,
      isOwner,
      dsaEntries,
      selectedDsaId,
      setSelectedDsaId,
      addDsaEntry,
      books,
      booksUnavailable,
      libraryHydrated,
      hydrateLibrary,
      ensureLibraryLoaded,
      createBook,
      updateBook,
      deleteBook,
      incrementBookPages,
      addBookTakeaway,
      updateBookTakeaway,
      deleteBookTakeaway,
      logBookSession,
      deleteBookSession,
      habits,
      habitsUnavailable,
      heatmapData,
      createHabit,
      updateHabit,
      deleteHabit,
      resetHabit,
      hardResetAllHabits,
      logHabitSession,
      briefOpen,
      setBriefOpen,
      commandOpen,
      setCommandOpen,
      archModal,
      setArchModal,
      resumeOpen,
      setResumeOpen,
      adminModal,
      setAdminModal,
      activeBookId,
      setActiveBookId,
      toasts,
      showToast,
      copyToClipboard,
      navigateToTarget,
    }),
    [
      initialAuthenticated,
      initialCsrf,
      apiUrl,
      isOwner,
      dsaEntries,
      selectedDsaId,
      addDsaEntry,
      books,
      booksUnavailable,
      libraryHydrated,
      hydrateLibrary,
      ensureLibraryLoaded,
      createBook,
      updateBook,
      deleteBook,
      incrementBookPages,
      addBookTakeaway,
      updateBookTakeaway,
      deleteBookTakeaway,
      logBookSession,
      deleteBookSession,
      habits,
      habitsUnavailable,
      heatmapData,
      createHabit,
      updateHabit,
      deleteHabit,
      resetHabit,
      hardResetAllHabits,
      logHabitSession,
      briefOpen,
      commandOpen,
      archModal,
      resumeOpen,
      adminModal,
      activeBookId,
      toasts,
      showToast,
      copyToClipboard,
      navigateToTarget,
    ]
  );

  return <HubContext.Provider value={value}>{children}</HubContext.Provider>;
}
