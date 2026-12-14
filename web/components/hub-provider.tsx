'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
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
type AdminTab = 'project' | 'dsa' | 'book' | 'habit';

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
  incrementBookPages: (bookId: string, delta: number) => void;
  addBookTakeaway: (bookId: string, title: string, summary: string) => void;

  habits: HabitTrack[];
  heatmapData: HeatmapDay[];
  logHabitSession: (habitId: string, mins: number, customNote?: string) => void;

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
}: {
  children: React.ReactNode;
  initialAuthenticated: boolean;
  initialCsrf: string | null;
  apiUrl: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [dsaEntries, setDsaEntries] = useState<DsaEntry[]>(INITIAL_DSA_ENTRIES);
  const [selectedDsaId, setSelectedDsaId] = useState<string>(INITIAL_DSA_ENTRIES[0].id);
  const [books, setBooks] = useState<BookItem[]>(INITIAL_BOOKS);
  const [habits, setHabits] = useState<HabitTrack[]>(INITIAL_HABITS);
  const [heatmapData, setHeatmapData] = useState<HeatmapDay[]>(() => generateHeatmapData());

  const [briefOpen, setBriefOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [archModal, setArchModal] = useState<ArchView | null>(null);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [adminModal, setAdminModal] = useState<AdminTab | null>(null);
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const isOwner = initialAuthenticated;

  const showToast = useCallback((message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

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
      showToast(`Indexed "${entry.title}" into DSA Vault with 384-dim vector!`);
    },
    [showToast]
  );

  const incrementBookPages = useCallback(
    (bookId: string, delta: number) => {
      if (!isOwner) return;
      let targetTitle = '';
      setBooks((prev) =>
        prev.map((b) => {
          if (b.id !== bookId) return b;
          targetTitle = b.title;
          const nextPages = Math.min(b.totalPages, b.currentPage + delta);
          return {
            ...b,
            currentPage: nextPages,
            status: nextPages >= b.totalPages ? 'Completed' : b.status,
          };
        })
      );
      if (targetTitle) showToast(`Logged +${delta} pages in "${targetTitle}"`);
    },
    [isOwner, showToast]
  );

  const addBookTakeaway = useCallback(
    (bookId: string, title: string, summary: string) => {
      if (!isOwner) return;
      let targetTitle = '';
      setBooks((prev) =>
        prev.map((b) => {
          if (b.id !== bookId) return b;
          targetTitle = b.title;
          return { ...b, chapters: [...b.chapters, { title, summary }] };
        })
      );
      if (targetTitle) showToast(`Added takeaway to "${targetTitle}"`);
    },
    [isOwner, showToast]
  );

  const logHabitSession = useCallback(
    (habitId: string, mins: number, customNote?: string) => {
      if (!isOwner) return;
      let loggedHabit: HabitTrack | undefined;
      setHabits((prev) =>
        prev.map((h) => {
          if (h.id !== habitId) return h;
          const updated: HabitTrack = {
            ...h,
            weeklyActualMins: h.weeklyActualMins + mins,
            streak: h.streak + 1,
            lastSession: customNote || h.lastSession,
          };
          loggedHabit = updated;
          return updated;
        })
      );
      setHeatmapData((prev) => {
        if (prev.length === 0) return prev;
        const copy = [...prev];
        const today = { ...copy[copy.length - 1] };
        const cat = habits.find((h) => h.id === habitId)?.category;
        if (cat === 'DSA') today.dsa += mins;
        else if (cat === 'Reading') today.reading += mins;
        else today.hobbies += mins;
        copy[copy.length - 1] = today;
        return copy;
      });
      if (loggedHabit) {
        showToast(`Logged +${mins}m for "${loggedHabit.name}" (${loggedHabit.streak}-day streak!)`);
      } else {
        showToast(`Logged +${mins}m session!`);
      }
    },
    [habits, isOwner, showToast]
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

  // Global keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        router.push(isOwner ? '/projects' : '/login');
      } else if (e.key === 'Escape') {
        setBriefOpen(false);
        setCommandOpen(false);
        setArchModal(null);
        setResumeOpen(false);
        setAdminModal(null);
        setActiveBookId(null);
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
      incrementBookPages,
      addBookTakeaway,
      habits,
      heatmapData,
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
      incrementBookPages,
      addBookTakeaway,
      habits,
      heatmapData,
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
