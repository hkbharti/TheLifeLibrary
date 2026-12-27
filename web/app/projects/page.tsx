import { ownerSession } from '../../lib/owner';
import { getProjectsForViewer } from '../../lib/projects';
import ProjectsWorkspace from '../../components/projects-workspace';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Projects | Hrishikesh Bharti',
  description:
    'Interactive engineering case studies, Java/Spring Boot architecture blueprints, live CPU Scheduling Visualizer, and ML systems built by Hrishikesh Bharti.',
};

export default async function ProjectsPage() {
  let isOwner = false;
  try {
    isOwner = Boolean(await ownerSession());
  } catch {
    isOwner = false;
  }

  const { projects, fromDatabase } = await getProjectsForViewer(isOwner);
  return <ProjectsWorkspace initialProjects={projects} fromDatabase={fromDatabase} />;
}
