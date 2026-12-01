import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest, readStore, sanitizeProjectPayload, writeStore } from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const { id } = await context.params;
  const store = readStore();
  const index = store.projects.findIndex((p) => p.id === id);
  if (index === -1) {
    return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
  }
  const body = ((await req.json().catch(() => ({}))) || {}) as Record<string, unknown>;
  const parsed = sanitizeProjectPayload(body, id);
  if (parsed.error || !parsed.project) {
    return NextResponse.json({ error: parsed.error || 'Invalid project data.' }, { status: 400 });
  }
  store.projects[index] = parsed.project;
  writeStore(store);
  return NextResponse.json({ project: parsed.project, projects: store.projects });
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const { id } = await context.params;
  const store = readStore();
  store.projects = store.projects.filter((p) => p.id !== id);
  writeStore(store);
  return NextResponse.json({ projects: store.projects });
}
