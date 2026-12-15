import { proxyAuthRequest } from '../../../../lib/auth-proxy';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyAuthRequest(request, `/login/oauth2/${path.join('/')}`);
}
