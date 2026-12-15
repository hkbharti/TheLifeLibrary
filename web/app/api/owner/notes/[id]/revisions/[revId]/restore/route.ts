import { NextResponse } from 'next/server';
import { forwardOwnerRequest } from '../../../../../../../../lib/owner-proxy';

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; revId: string }> }
) {
  const { id, revId } = await params;
  if (!/^\d+$/.test(id) || !/^\d+$/.test(revId)) {
    return NextResponse.json({ error: 'Invalid note or revision id' }, { status: 400 });
  }
  return forwardOwnerRequest('POST', `/api/owner/notes/${id}/revisions/${revId}/restore`, '{}');
}
