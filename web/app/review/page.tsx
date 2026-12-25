import Link from 'next/link';
import { Lock } from 'lucide-react';
import { ownerSession } from '../../lib/owner';
import { getOwnerWeeklyReview } from '../../lib/weekly-review';
import WeeklyReviewWorkspace from '../../components/weekly-review-workspace';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Weekly Review | Hrishikesh Bharti' };

export default async function WeeklyReviewPage() {
  let isOwner = false;
  try {
    isOwner = Boolean(await ownerSession());
  } catch {
    isOwner = false;
  }

  if (!isOwner) {
    return (
      <section className="animate-view mx-auto max-w-md py-12">
        <div className="space-y-4 rounded-2xl border border-hairline bg-surface p-6 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-brand/35 bg-brand/15 text-brand">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-ink">Owner Weekly Review</h1>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Sign in as Owner to view reading time, habit goal completion, published Vault notes, and private study
              reviews in one dashboard.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <Link
              href="/login"
              className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-brandInk hover:bg-brandHover hover:text-white"
            >
              Owner Login
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-hairline bg-obsidian px-4 py-2 text-xs font-medium text-muted hover:text-ink"
            >
              Back to Overview
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const { review, unavailable } = await getOwnerWeeklyReview(7);
  return <WeeklyReviewWorkspace initialReview={review} apiUnavailable={unavailable} />;
}
