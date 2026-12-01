import { NextRequest, NextResponse } from 'next/server';
import { getVisibleTeam, isAdminRequest, readStore, sanitizeTeamPayload, writeStore } from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = readStore();
  return NextResponse.json({ members: getVisibleTeam(store.teamMembers) });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const body = ((await req.json().catch(() => ({}))) || {}) as Record<string, unknown>;
  const parsed = sanitizeTeamPayload(body);
  if (parsed.error || !parsed.member) {
    return NextResponse.json({ error: parsed.error || 'Invalid team member data.' }, { status: 400 });
  }
  const store = readStore();
  store.teamMembers.push(parsed.member);
  writeStore(store);
  return NextResponse.json(
    {
      member: parsed.member,
      members: store.teamMembers,
      visibleMembers: getVisibleTeam(store.teamMembers),
    },
    { status: 201 }
  );
}
