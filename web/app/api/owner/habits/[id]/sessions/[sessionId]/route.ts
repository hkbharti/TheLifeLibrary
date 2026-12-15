import { NextResponse } from 'next/server';
import { forwardOwnerRequest } from '../../../../../../../lib/owner-proxy';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string; sessionId: string }> }
) {
  const { id, sessionId } = await params;
  if (!/^\d+$/.test(id) || !/^\d+$/.test(sessionId)) {
    return NextResponse.json({ error: 'Invalid habit or session id' }, { status: 400 });
  }
  return forwardOwnerRequest('PUT', `/api/owner/habits/${id}/sessions/${sessionId}`, await request.text());
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; sessionId: string }> }
) {
  const { id, sessionId } = await params;
  if (!/^\d+$/.test(id) || !/^\d+$/.test(sessionId)) {
    return NextResponse.json({ error: 'Invalid habit or session id' }, { status: 400 });
  }
  return forwardOwnerRequest('DELETE', `/api/owner/habits/${id}/sessions/${sessionId}`);
}
