import { getNotes, sampleMode } from '../lib/vault';
import { getPublicProjects } from '../lib/projects';
import OverviewWorkspace from '../components/overview-workspace';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [notes, projects] = await Promise.all([getNotes(), getPublicProjects()]);
  return <OverviewWorkspace liveNotes={notes} isSampleMode={sampleMode} liveProjects={projects} />;
}
