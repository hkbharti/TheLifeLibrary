import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Lock, Shield } from 'lucide-react';
import { api, ownerSession } from '../../lib/owner';

export const dynamic = 'force-dynamic';

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  let authenticated = false;
  try {
    authenticated = Boolean(await ownerSession());
  } catch {
    authenticated = false;
  }
  if (authenticated) redirect('/');

  const query = await searchParams;

  return (
    <section className="animate-view mx-auto max-w-md py-8">
      <div className="overflow-hidden rounded-2xl border border-hairline bg-surface shadow-modal">
        <div className="flex items-center gap-3 border-b border-hairline px-6 py-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-brand/35 bg-brand/15 text-brand">
            <Shield className="h-4 w-4" />
          </span>
          <div>
            <h1 className="font-display text-base font-bold text-ink">Owner Sign-In</h1>
            <p className="font-mono text-[11px] text-muted">OIDC (Keycloak / Auth0) • Spring Security Session</p>
          </div>
        </div>

        <div className="space-y-4 p-6">
          <div className="rounded-xl border border-hairline bg-obsidian p-3.5 text-xs leading-relaxed text-muted">
            Sign in with your configured owner account to unlock{' '}
            <strong className="text-mastery">ROLE_ADMIN (Owner Mode)</strong>: full Java/Python DSA workbench,
            chapter-by-chapter book notes, habit logging, and project publishing.
          </div>

          {query.denied && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-400"
            >
              This account does not have owner access.
            </div>
          )}
          {query.failed && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-400"
            >
              Sign-in failed. Please verify Keycloak and Spring API are running and try again.
            </div>
          )}
          {query.signedOut && (
            <div
              role="status"
              className="rounded-xl border border-mastery/35 bg-mastery/10 px-3.5 py-2.5 text-xs text-mastery"
            >
              You signed out of the Hub.
            </div>
          )}

          {api ? (
            <a
              href="/oauth2/authorization/hub"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white"
            >
              <Lock className="h-3.5 w-3.5" />
              Continue with Owner OIDC Sign-In
            </a>
          ) : (
            <div className="rounded-xl border border-progress/35 bg-progress/10 px-3.5 py-2.5 text-xs text-progress">
              Owner sign-in is unavailable because <code className="font-mono">HUB_API_URL</code> is not configured.
            </div>
          )}

          <div className="border-t border-hairline pt-3 text-center">
            <Link href="/" className="text-xs text-muted hover:text-brand">
              ← Return to Public Overview
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
