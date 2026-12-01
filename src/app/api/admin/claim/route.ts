import { NextRequest, NextResponse } from 'next/server';
import { hashPasscode, issueSessionToken, readStore, writeStore } from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const body = ((await req.json().catch(() => ({}))) || {}) as Record<string, unknown>;
  const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
  if (passcode.length < 4) {
    return NextResponse.json({ error: 'Passcode must be at least 4 characters.' }, { status: 400 });
  }

  const envPasscode = process.env.TEAM_ADMIN_PASSCODE?.trim();
  const store = readStore();
  if (envPasscode || store.adminPasscodeHash) {
    return NextResponse.json({ error: 'Admin passcode is already configured. Sign in instead.' }, { status: 409 });
  }

  store.adminPasscodeHash = hashPasscode(passcode);
  writeStore(store);

  const token = issueSessionToken();
  return NextResponse.json({ token }, { status: 201 });
}
