import { ownerSession } from '../../lib/owner';
import { getNotesForViewer, sampleMode } from '../../lib/vault';
import VaultWorkspace from '../../components/vault-workspace';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Knowledge Vault | Hrishikesh Bharti',
  description:
    'Published DSA, Java concurrency, DBMS, and system engineering notes with complexity breakdowns and real implementations.',
};

export default async function VaultPage() {
  let isOwner = false;
  try {
    isOwner = Boolean(await ownerSession());
  } catch {
    isOwner = false;
  }

  const notes = await getNotesForViewer(isOwner);
  return <VaultWorkspace publishedNotes={notes} isSampleMode={sampleMode} />;
}
