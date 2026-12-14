import { redirect } from 'next/navigation';
import { api, ownerSession } from '../../lib/owner';

export default async function Login({ searchParams }: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  if (await ownerSession()) redirect('/studio');
  const query = await searchParams;
  return (
    <section className="card">
      <h1>Owner sign-in</h1>
      {query.denied && <p role="alert">This account does not have owner access.</p>}
      {query.failed && <p role="alert">Sign-in failed. Please try again.</p>}
      {query.signedOut && <p role="status">You signed out of the Hub.</p>}
      {api ? <a className="button primary" href={api + '/oauth2/authorization/hub'}>Continue with Keycloak</a>
        : <p>Owner sign-in is unavailable.</p>}
    </section>
  );
}
