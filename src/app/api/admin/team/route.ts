import { NextRequest, NextResponse } from 'next/server';
import { getVisibleTeam, isAdminRequest, readStore } from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const store = readStore();
  return NextResponse.json({
    members: store.teamMembers,
    visibleMembers: getVisibleTeam(store.teamMembers),
  });
}
