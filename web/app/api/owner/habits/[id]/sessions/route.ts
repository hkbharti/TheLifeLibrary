import { NextResponse } from 'next/server';
import { forwardOwnerRequest } from '../../../../../../lib/owner-proxy';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: 'Invalid habit id' }, { status: 400 });
  return forwardOwnerRequest('GET', `/api/owner/habits/${id}/sessions`);
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: 'Invalid habit id' }, { status: 400 });
  return forwardOwnerRequest('POST', `/api/owner/habits/${id}/sessions`, await request.text());
}
