import { redirect } from 'next/navigation';
import { ownerSession } from '../../lib/owner';
import { getOwnerStudyNotes } from '../../lib/journal-study';
import StudyWorkspace from '../../components/study-workspace';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Study Hub | Hrishikesh Bharti' };

export default async function StudyPage() {
  let isOwner = false;
  try {
    isOwner = Boolean(await ownerSession());
  } catch {
    isOwner = false;
  }
  if (!isOwner) redirect('/');

  const { items, unavailable } = await getOwnerStudyNotes();
  return <StudyWorkspace initialNotes={items} apiUnavailable={unavailable} />;
}
