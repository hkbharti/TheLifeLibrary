import { NextResponse } from 'next/server';
import { forwardOwnerRequest } from '../../../../../../../lib/owner-proxy';

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; sessionId: string }> }
) {
  const { id, sessionId } = await params;
  if (!/^\d+$/.test(id) || !/^\d+$/.test(sessionId)) {
    return NextResponse.json({ error: 'Invalid book or session id' }, { status: 400 });
  }
  return forwardOwnerRequest('DELETE', `/api/owner/books/${id}/sessions/${sessionId}`);
}
