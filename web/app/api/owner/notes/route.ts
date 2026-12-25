import { forwardOwnerRequest } from '../../../../lib/owner-proxy';

export async function GET() {
  return forwardOwnerRequest('GET', '/api/owner/notes');
}

export async function POST(request: Request) {
  return forwardOwnerRequest('POST', '/api/owner/notes', await request.text());
}
