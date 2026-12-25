import { NextResponse } from 'next/server';
import { ownerSession } from '../../../lib/owner';
import { runSearchForViewer } from '../../../lib/search';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams.get('q') ?? '';
  const type = url.searchParams.get('type') ?? 'all';
  const topic = url.searchParams.get('topic') ?? '';
  const tag = url.searchParams.get('tag') ?? '';
  const status = url.searchParams.get('status') ?? 'all';
  const from = url.searchParams.get('from') ?? '';
  const to = url.searchParams.get('to') ?? '';

  let isOwner = false;
  try {
    isOwner = Boolean(await ownerSession());
  } catch {
    isOwner = false;
  }

  const result = await runSearchForViewer(q, { type, topic, tag, status, from, to }, isOwner);
  return NextResponse.json(result);
}
