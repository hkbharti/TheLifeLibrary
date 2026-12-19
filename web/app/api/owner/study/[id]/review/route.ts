import { NextResponse } from 'next/server';
import { forwardOwnerRequest } from '../../../../../../lib/owner-proxy';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: 'Invalid study note id' }, { status: 400 });
  return forwardOwnerRequest('POST', `/api/owner/study/${id}/review`, await request.text());
}
