import { redirect } from 'next/navigation';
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
  if (!isOwner) redirect('/');

  const { review, unavailable } = await getOwnerWeeklyReview(7);
  return <WeeklyReviewWorkspace initialReview={review} apiUnavailable={unavailable} />;
}
