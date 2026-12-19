import { forwardOwnerRequest } from '../../../../lib/owner-proxy';

export const dynamic = 'force-dynamic';

export async function GET() {
  return forwardOwnerRequest('GET', '/api/owner/journal');
}

export async function POST(request: Request) {
  return forwardOwnerRequest('POST', '/api/owner/journal', await request.text());
}
