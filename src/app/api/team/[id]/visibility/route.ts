import { NextRequest, NextResponse } from 'next/server';
import { getVisibleTeam, isAdminRequest, readStore, writeStore } from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const { id } = await context.params;
  const store = readStore();
  const member = store.teamMembers.find((m) => m.id === id);
  if (!member) {
    return NextResponse.json({ error: 'Team member not found.' }, { status: 404 });
  }
  const body = ((await req.json().catch(() => ({}))) || {}) as Record<string, unknown>;
  member.isVisible = Boolean(body.isVisible);
  writeStore(store);
  return NextResponse.json({
    members: store.teamMembers,
    visibleMembers: getVisibleTeam(store.teamMembers),
  });
}
