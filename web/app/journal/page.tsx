import { redirect } from 'next/navigation';
import { ownerSession } from '../../lib/owner';
import { getOwnerJournalEntries } from '../../lib/journal-study';
import JournalWorkspace from '../../components/journal-workspace';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Journal | Hrishikesh Bharti' };

export default async function JournalPage() {
  let isOwner = false;
  try {
    isOwner = Boolean(await ownerSession());
  } catch {
    isOwner = false;
  }
  if (!isOwner) redirect('/');

  const { items, unavailable } = await getOwnerJournalEntries();
  return <JournalWorkspace initialEntries={items} apiUnavailable={unavailable} />;
}
