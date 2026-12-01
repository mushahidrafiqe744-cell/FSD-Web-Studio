import { NextRequest, NextResponse } from 'next/server';
import { extractBearerToken, revokeSessionToken } from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  revokeSessionToken(extractBearerToken(req));
  return NextResponse.json({ ok: true });
}
