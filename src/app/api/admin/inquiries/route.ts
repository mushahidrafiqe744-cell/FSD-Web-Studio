import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest, readStore } from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const store = readStore();
  return NextResponse.json({
    inquiries: [...store.inquiries].reverse(),
  });
}
