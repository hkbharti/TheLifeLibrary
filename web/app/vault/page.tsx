import { getNotes, sampleMode } from '../../lib/vault';
import Search from './search';
import Loading from './loading-notes';
import { Suspense } from 'react';

export const dynamic = 'force-dynamic';

async function VaultContents() {
  const notes = await getNotes();
  return (
    <>
      <p className="eyebrow">Notes &amp; problem solving</p>
      <h1>Knowledge vault</h1>
      {sampleMode && <p>Showing example notes.</p>}
      {notes === null ? (
        <p role="alert">The vault is unavailable. <a href="/vault">Try again</a></p>
      ) : notes.length ? (
        <Search notes={notes} />
      ) : (
        <p>No notes have been published yet.</p>
      )}
    </>
  );
}

export default function Vault() {
  return <Suspense fallback={<Loading />}><VaultContents /></Suspense>;
}
