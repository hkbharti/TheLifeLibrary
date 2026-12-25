import { redirect } from 'next/navigation';
import { ownerSession } from '../../lib/owner';
import { getBooksForViewer, getHabitsForViewer } from '../../lib/library';
import { LibraryHydrator } from '../../components/library-hydrator';
import BooksWorkspace from '../../components/books-workspace';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Bookshelf | Hrishikesh Bharti' };

export default async function BooksPage() {
  let isOwner = false;
  try {
    isOwner = Boolean(await ownerSession());
  } catch {
    isOwner = false;
  }
  if (!isOwner) redirect('/');

  const [booksResult, habitsResult] = await Promise.all([
    getBooksForViewer(isOwner),
    isOwner ? getHabitsForViewer(true) : Promise.resolve(null),
  ]);

  return (
    <>
      <LibraryHydrator
        books={booksResult.items}
        booksUnavailable={booksResult.unavailable}
        habits={habitsResult?.items}
        habitsUnavailable={habitsResult?.unavailable}
      />
      <BooksWorkspace
        initialBooks={booksResult.items}
        initialBooksUnavailable={booksResult.unavailable}
      />
    </>
  );
}
