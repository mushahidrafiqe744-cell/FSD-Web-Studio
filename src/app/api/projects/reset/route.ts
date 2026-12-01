import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_PROJECTS, isAdminRequest, readStore, writeStore } from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const store = readStore();
  store.projects = structuredClone(DEFAULT_PROJECTS);
  writeStore(store);
  return NextResponse.json({ projects: store.projects });
}
