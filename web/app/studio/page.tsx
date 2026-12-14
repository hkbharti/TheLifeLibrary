import { redirect } from 'next/navigation';
import { api, ownerSession } from '../../lib/owner';

export default async function Studio() {
  const session = await ownerSession();
  if (!session) redirect('/login');
  return (
    <section className="card">
      <h1>Owner studio</h1>
      <p>You are signed in as the Hub owner.</p>
      <form method="post" action={api + '/logout'}>
        <input type="hidden" name="_csrf" value={session.csrf} />
        <button type="submit" className="button primary">Sign out</button>
      </form>
    </section>
  );
}
