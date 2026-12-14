import { forwardOwnerRequest } from '../../../../lib/owner-proxy';

export async function GET() {
  return forwardOwnerRequest('GET', '/api/owner/habits');
}

export async function POST(request: Request) {
  return forwardOwnerRequest('POST', '/api/owner/habits', await request.text());
}
