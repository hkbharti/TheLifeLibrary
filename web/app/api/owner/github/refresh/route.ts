import { forwardOwnerRequest } from '../../../../../lib/owner-proxy';

export async function POST() {
  return forwardOwnerRequest('POST', '/api/owner/github/refresh', undefined, {
    timeoutMs: 25_000,
  });
}
