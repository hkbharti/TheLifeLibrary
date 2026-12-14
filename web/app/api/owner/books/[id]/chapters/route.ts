import { NextResponse } from 'next/server';
import { forwardOwnerRequest } from '../../../../../../lib/owner-proxy';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: 'Invalid book id' }, { status: 400 });
  return forwardOwnerRequest('POST', `/api/owner/books/${id}/chapters`, await request.text());
}
