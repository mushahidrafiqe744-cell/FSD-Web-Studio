import { NextRequest, NextResponse } from 'next/server';
import {
  getVisibleTeam,
  isAdminRequest,
  readStore,
  type StoredTeamMember,
  writeStore,
} from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

export async function PUT(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const body = ((await req.json().catch(() => ({}))) || {}) as Record<string, unknown>;
  const orderedIds = Array.isArray(body.orderedIds)
    ? body.orderedIds.filter((id: unknown): id is string => typeof id === 'string')
    : [];
  const store = readStore();
  const byId = new Map(store.teamMembers.map((m) => [m.id, m]));
  const reordered: StoredTeamMember[] = [];
  for (const id of orderedIds) {
    const found = byId.get(id);
    if (found) {
      reordered.push(found);
      byId.delete(id);
    }
  }
  for (const remaining of byId.values()) {
    reordered.push(remaining);
  }
  store.teamMembers = reordered;
  writeStore(store);
  return NextResponse.json({
    members: store.teamMembers,
    visibleMembers: getVisibleTeam(store.teamMembers),
  });
}
