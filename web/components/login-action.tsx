'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, Lock } from 'lucide-react';

type ApiState = 'checking' | 'waking' | 'ready';

export function LoginAction() {
  const [apiState, setApiState] = useState<ApiState>('checking');
  const [redirecting, setRedirecting] = useState(false);
  const pendingSignInRef = useRef(false);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function probe(attempt: number) {
      try {
        const res = await fetch('/api/health', { cache: 'no-store' });
        if (!active) return;
        if (res.ok) {
          setApiState('ready');
          if (pendingSignInRef.current) {
            window.location.assign('/oauth2/authorization/hub');
          }
          return;
        }
      } catch {
        // API is still waking up
      }
      if (!active) return;
      setApiState('waking');
      if (attempt < 30) {
        timer = setTimeout(() => probe(attempt + 1), 3000);
      }
    }

    probe(0);
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  function handleSignIn() {
    setRedirecting(true);
    if (apiState === 'ready') {
      window.location.assign('/oauth2/authorization/hub');
      return;
    }
    pendingSignInRef.current = true;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-xl border border-hairline bg-obsidian/70 px-3.5 py-2 text-[11px]">
        <span className="font-mono text-muted">Backend API</span>
        {apiState === 'ready' ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-mastery">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Online &amp; Ready
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 font-medium text-progress">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {apiState === 'waking' ? 'Waking up server (~30–50s on free tier)…' : 'Checking status…'}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={handleSignIn}
        disabled={redirecting}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-brandInk transition hover:bg-brandHover hover:text-white disabled:cursor-wait disabled:opacity-80"
      >
        {redirecting ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {apiState === 'ready' ? 'Redirecting to Identity Provider…' : 'Waiting for API, then redirecting…'}
          </>
        ) : (
          <>
            <Lock className="h-3.5 w-3.5" />
            Continue with Owner OIDC Sign-In
          </>
        )}
      </button>
    </div>
  );
}
