import { forwardOwnerRequest } from '../../../../lib/owner-proxy';

export async function GET() {
  return forwardOwnerRequest('GET', '/api/owner/export');
}
