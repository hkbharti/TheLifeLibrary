import { forwardOwnerRequest } from '../../../../../lib/owner-proxy';

export async function GET() {
  return forwardOwnerRequest('GET', '/api/owner/export/workspace', undefined, {
    timeoutMs: 25_000,
  });
}
