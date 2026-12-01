import { NextRequest, NextResponse } from 'next/server';
import { extractBearerToken, isTokenValid, readStore } from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const store = readStore();
  const envPasscode = process.env.TEAM_ADMIN_PASSCODE?.trim();
  const envConfigured = Boolean(envPasscode);
  const claimed = envConfigured || Boolean(store.adminPasscodeHash);
  const authenticated = isTokenValid(extractBearerToken(req));
  return NextResponse.json({ envConfigured, claimed, authenticated });
}
