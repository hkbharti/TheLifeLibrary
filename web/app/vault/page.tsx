import { getNotes, sampleMode } from '../../lib/vault';
import VaultWorkspace from '../../components/vault-workspace';

export const dynamic = 'force-dynamic';

export default async function VaultPage() {
  const notes = await getNotes();
  return <VaultWorkspace publishedNotes={notes} isSampleMode={sampleMode} />;
}
