import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_TEAM_MEMBERS, getVisibleTeam, isAdminRequest, readStore, writeStore } from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const store = readStore();
  store.teamMembers = structuredClone(DEFAULT_TEAM_MEMBERS);
  writeStore(store);
  return NextResponse.json({
    members: store.teamMembers,
    visibleMembers: getVisibleTeam(store.teamMembers),
  });
}
