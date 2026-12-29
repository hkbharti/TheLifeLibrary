import { forwardOwnerRequest } from '../../../../../lib/owner-proxy';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  return forwardOwnerRequest('POST', '/api/owner/habits/hard-reset', await request.text());
}
