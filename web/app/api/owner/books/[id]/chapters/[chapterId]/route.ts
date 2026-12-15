import { NextResponse } from 'next/server';
import { forwardOwnerRequest } from '../../../../../../../lib/owner-proxy';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string; chapterId: string }> }
) {
  const { id, chapterId } = await params;
  if (!/^\d+$/.test(id) || !/^\d+$/.test(chapterId)) {
    return NextResponse.json({ error: 'Invalid book or chapter id' }, { status: 400 });
  }
  return forwardOwnerRequest('PUT', `/api/owner/books/${id}/chapters/${chapterId}`, await request.text());
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; chapterId: string }> }
) {
  const { id, chapterId } = await params;
  if (!/^\d+$/.test(id) || !/^\d+$/.test(chapterId)) {
    return NextResponse.json({ error: 'Invalid book or chapter id' }, { status: 400 });
  }
  return forwardOwnerRequest('DELETE', `/api/owner/books/${id}/chapters/${chapterId}`);
}
