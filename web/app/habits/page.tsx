import { redirect } from 'next/navigation';
import { ownerSession } from '../../lib/owner';
import { loadLibraryForViewer } from '../../lib/library';
import { LibraryHydrator } from '../../components/library-hydrator';
import HabitsWorkspace from '../../components/habits-workspace';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Habits | Hrishikesh Bharti' };

export default async function HabitsPage() {
  let isOwner = false;
  try {
    isOwner = Boolean(await ownerSession());
  } catch {
    isOwner = false;
  }
  if (!isOwner) redirect('/');

  const library = await loadLibraryForViewer(isOwner);

  return (
    <>
      <LibraryHydrator
        books={library.books}
        habits={library.habits}
        heatmap={library.heatmap}
        booksUnavailable={library.booksUnavailable}
        habitsUnavailable={library.habitsUnavailable}
      />
      <HabitsWorkspace
        initialHabits={library.habits}
        initialHeatmap={library.heatmap}
        initialHabitsUnavailable={library.habitsUnavailable}
      />
    </>
  );
}
