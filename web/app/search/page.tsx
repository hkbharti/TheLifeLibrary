import { ownerSession } from '../../lib/owner';
import { runSearchForViewer } from '../../lib/search';
import SearchWorkspace from '../../components/search-workspace';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Search | Hrishikesh Bharti' };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    type?: string;
    topic?: string;
    tag?: string;
    status?: string;
    from?: string;
    to?: string;
  }>;
}) {
  const { q = '', type = 'all', topic = '', tag = '', status = 'all', from = '', to = '' } = await searchParams;
  let isOwner = false;
  try {
    isOwner = Boolean(await ownerSession());
  } catch {
    isOwner = false;
  }

  const initialResult = await runSearchForViewer(q, { type, topic, tag, status, from, to }, isOwner);
  return (
    <SearchWorkspace
      initialResult={initialResult}
      initialType={type}
      initialTopic={topic}
      initialTag={tag}
      initialStatus={status}
      initialFrom={from}
      initialTo={to}
    />
  );
}
