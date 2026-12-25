'use client';

import { useEffect } from 'react';
import type { BookItem, HabitTrack, HeatmapDay } from '../lib/hub-data';
import { useHub } from './hub-provider';

/**
 * Hydrates route-scoped SSR library projections (Books, Habits, 52-week Heatmap)
 * into HubProvider without forcing RootLayout to fetch them on unrelated routes.
 */
export function LibraryHydrator({
  books,
  habits,
  heatmap,
  booksUnavailable,
  habitsUnavailable,
}: {
  books?: BookItem[];
  habits?: HabitTrack[];
  heatmap?: HeatmapDay[];
  booksUnavailable?: boolean;
  habitsUnavailable?: boolean;
}) {
  const { hydrateLibrary } = useHub();

  useEffect(() => {
    hydrateLibrary({
      books,
      habits,
      heatmap,
      booksUnavailable,
      habitsUnavailable,
    });
  }, [hydrateLibrary, books, habits, heatmap, booksUnavailable, habitsUnavailable]);

  return null;
}
