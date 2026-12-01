import { NextRequest, NextResponse } from 'next/server';
import { getVisibleTeam, isAdminRequest, readStore, sanitizeTeamPayload, writeStore } from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const { id } = await context.params;
  const store = readStore();
  const index = store.teamMembers.findIndex((m) => m.id === id);
  if (index === -1) {
    return NextResponse.json({ error: 'Team member not found.' }, { status: 404 });
  }
  const body = ((await req.json().catch(() => ({}))) || {}) as Record<string, unknown>;
  const parsed = sanitizeTeamPayload(body, id);
  if (parsed.error || !parsed.member) {
    return NextResponse.json({ error: parsed.error || 'Invalid team member data.' }, { status: 400 });
  }
  store.teamMembers[index] = parsed.member;
  writeStore(store);
  return NextResponse.json({
    member: parsed.member,
    members: store.teamMembers,
    visibleMembers: getVisibleTeam(store.teamMembers),
  });
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const { id } = await context.params;
  const store = readStore();
  store.teamMembers = store.teamMembers.filter((m) => m.id !== id);
  writeStore(store);
  return NextResponse.json({
    members: store.teamMembers,
    visibleMembers: getVisibleTeam(store.teamMembers),
  });
}
