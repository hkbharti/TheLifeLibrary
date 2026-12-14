'use client';

export default function VaultError({ reset }: { reset: () => void }) {
  return (
    <div role="alert">
      <p>The vault is temporarily unavailable.</p>
      <button className="button primary" onClick={reset}>Try again</button>
    </div>
  );
}
