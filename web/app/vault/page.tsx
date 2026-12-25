import { redirect } from 'next/navigation';
import { ownerSession } from '../../lib/owner';
import { getNotesForViewer, sampleMode } from '../../lib/vault';
import VaultWorkspace from '../../components/vault-workspace';

export const dynamic = 'force-dynamic';

export default async function VaultPage() {
  let isOwner = false;
  try {
    isOwner = Boolean(await ownerSession());
  } catch {
    isOwner = false;
  }
  if (!isOwner) redirect('/');

  const notes = await getNotesForViewer(isOwner);
  return <VaultWorkspace publishedNotes={notes} isSampleMode={sampleMode} />;
}
