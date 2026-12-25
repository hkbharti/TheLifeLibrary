import { forwardOwnerRequest } from '../../../../lib/owner-proxy';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawDays = searchParams.get('days');
  const query = rawDays && /^\d+$/.test(rawDays) ? `?days=${rawDays}` : '';
  return forwardOwnerRequest('GET', `/api/owner/weekly-review${query}`);
}
