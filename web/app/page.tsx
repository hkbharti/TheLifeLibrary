import { getNotes, sampleMode } from '../lib/vault';
import { getPublicProjects } from '../lib/projects';
import { getGitHubSnapshot } from '../lib/github';
import OverviewWorkspace from '../components/overview-workspace';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [notes, projects, github] = await Promise.all([
    getNotes(),
    getPublicProjects(),
    getGitHubSnapshot(),
  ]);
  return (
    <OverviewWorkspace
      liveNotes={notes}
      isSampleMode={sampleMode}
      liveProjects={projects}
      initialGitHub={github}
    />
  );
}
