import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest, readStore, sanitizeProjectPayload, writeStore } from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = readStore();
  return NextResponse.json({ projects: store.projects });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const body = ((await req.json().catch(() => ({}))) || {}) as Record<string, unknown>;
  const parsed = sanitizeProjectPayload(body);
  if (parsed.error || !parsed.project) {
    return NextResponse.json({ error: parsed.error || 'Invalid project data.' }, { status: 400 });
  }
  const store = readStore();
  store.projects.push(parsed.project);
  writeStore(store);
  return NextResponse.json({ project: parsed.project, projects: store.projects }, { status: 201 });
}
