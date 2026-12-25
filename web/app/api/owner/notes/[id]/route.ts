import { NextResponse } from 'next/server';
import { forwardOwnerRequest } from '../../../../../lib/owner-proxy';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: 'Invalid note id' }, { status: 400 });
  }
  return forwardOwnerRequest('PUT', `/api/owner/notes/${id}`, await request.text());
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: 'Invalid note id' }, { status: 400 });
  }
  return forwardOwnerRequest('DELETE', `/api/owner/notes/${id}`);
}
