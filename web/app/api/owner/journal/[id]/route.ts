import { NextResponse } from 'next/server';
import { forwardOwnerRequest } from '../../../../../lib/owner-proxy';

export const dynamic = 'force-dynamic';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: 'Invalid journal id' }, { status: 400 });
  return forwardOwnerRequest('PUT', `/api/owner/journal/${id}`, await request.text());
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: 'Invalid journal id' }, { status: 400 });
  return forwardOwnerRequest('DELETE', `/api/owner/journal/${id}`);
}
