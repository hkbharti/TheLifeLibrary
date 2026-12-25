import { ownerSession } from '../lib/owner';
import { loadLibraryForViewer } from '../lib/library';
import { getNotes, sampleMode } from '../lib/vault';
import { getPublicProjects } from '../lib/projects';
import { getGitHubSnapshot } from '../lib/github';
import { LibraryHydrator } from '../components/library-hydrator';
import OverviewWorkspace from '../components/overview-workspace';

export const dynamic = 'force-dynamic';

export default async function Home() {
  let isOwner = false;
  try {
    isOwner = Boolean(await ownerSession());
  } catch {
    isOwner = false;
  }

  const [notes, projects, github, library] = await Promise.all([
    getNotes(),
    getPublicProjects(),
    getGitHubSnapshot(),
    loadLibraryForViewer(isOwner),
  ]);

  return (
    <>
      <LibraryHydrator
        books={library.books}
        habits={library.habits}
        heatmap={library.heatmap}
        booksUnavailable={library.booksUnavailable}
        habitsUnavailable={library.habitsUnavailable}
      />
      <OverviewWorkspace
        liveNotes={notes}
        isSampleMode={sampleMode}
        liveProjects={projects}
        initialGitHub={github}
        initialBooks={library.books}
        initialHabits={library.habits}
        initialHeatmap={library.heatmap}
      />
    </>
  );
}
