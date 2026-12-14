import { forwardOwnerRequest } from '../../../../lib/owner-proxy';

export async function GET() {
  return forwardOwnerRequest('GET', '/api/owner/books');
}

export async function POST(request: Request) {
  return forwardOwnerRequest('POST', '/api/owner/books', await request.text());
}
