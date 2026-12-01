import { NextRequest, NextResponse } from 'next/server';
import { issueSessionToken, readStore, timingSafeCompareText, verifyPasscodeHash } from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const body = ((await req.json().catch(() => ({}))) || {}) as Record<string, unknown>;
  const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
  if (!passcode) {
    return NextResponse.json({ error: 'Passcode is required.' }, { status: 400 });
  }

  const envPasscode = process.env.TEAM_ADMIN_PASSCODE?.trim();
  const store = readStore();

  let valid = false;
  if (envPasscode) {
    valid = timingSafeCompareText(passcode, envPasscode);
  } else if (store.adminPasscodeHash) {
    valid = verifyPasscodeHash(passcode, store.adminPasscodeHash);
  } else {
    return NextResponse.json({ error: 'Admin passcode has not been set up yet.' }, { status: 400 });
  }

  if (!valid) {
    return NextResponse.json({ error: 'Invalid admin passcode.' }, { status: 401 });
  }

  const token = issueSessionToken();
  return NextResponse.json({ token });
}
