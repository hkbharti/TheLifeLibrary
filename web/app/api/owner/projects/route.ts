import { forwardOwnerRequest } from '../../../../lib/owner-proxy';

export async function GET() {
  return forwardOwnerRequest('GET', '/api/owner/projects');
}

export async function POST(request: Request) {
  return forwardOwnerRequest('POST', '/api/owner/projects', await request.text());
}
