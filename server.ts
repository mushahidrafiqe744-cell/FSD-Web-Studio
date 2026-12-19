import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import { Resend } from 'resend';
import {
  buildBiometricSetCookieHeader,
  DEFAULT_PROJECTS,
  DEFAULT_TEAM_MEMBERS,
  extractBearerToken,
  extractBiometricCookie,
  findTeamAccountByEmail,
  getSessionFromRequest,
  getVisibleTeam,
  hashPasscode,
  isAdminRequest,
  issueBiometricDeviceToken,
  issueSessionToken,
  isValidEmail,
  normalizeEmail,
  parseBase64DataUrl,
  readStore,
  revokeBiometricDeviceToken,
  revokeMemberSessions,
  revokeSessionToken,
  sanitizeCvFileName,
  sanitizeProjectPayload,
  sanitizeTeamApplicationPayload,
  sanitizeTeamPayload,
  type StoredInquiry,
  type StoredTeamApplication,
  type StoredTeamMember,
  timingSafeCompareText,
  toApplicationSummary,
  verifyBiometricDeviceToken,
  verifyPasscodeHash,
  verifySameOriginAndHeader,
  writeStore,
} from './src/lib/studioStore.ts';

dotenv.config({ path: ['.env.local', '.env'] });

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const THIRTY_DAYS_SECONDS = 60 * 60 * 24 * 30;
const STUDIO_ADMIN_EMAIL = 'fsdwebstudio35@gmail.com';
const DUMMY_HASH = hashPasscode('dummy-timing-guard-passcode');

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getBody(req: Request): Record<string, unknown> {
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    return req.body as Record<string, unknown>;
  }
  return {};
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/sw.js', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Service-Worker-Allowed', '/');
    next();
  });

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    next();
  });

  // ---------------------------------------------------------------------------
  // Admin Auth & Status
  // ---------------------------------------------------------------------------

  app.get('/api/admin/status', (req: Request, res: Response) => {
    const store = readStore();
    const envPasscode = process.env.TEAM_ADMIN_PASSCODE?.trim();
    const envConfigured = Boolean(envPasscode);
    const claimed = envConfigured || Boolean(store.adminPasscodeHash);
    const session = getSessionFromRequest(req);
    const authenticated = Boolean(session);
    const biometricDevice = verifyBiometricDeviceToken(extractBiometricCookie(req));

    res.json({
      envConfigured,
      claimed,
      authenticated,
      role: session?.role,
      accountLabel: session?.fullName,
      memberId: session?.memberId,
      biometricEnrolled: Boolean(biometricDevice),
    });
  });

  app.post('/api/admin/claim', (req: Request, res: Response) => {
    const body = getBody(req);
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (passcode.length < 4) {
      res.status(400).json({ error: 'Passcode must be at least 4 characters.' });
      return;
    }

    const envPasscode = process.env.TEAM_ADMIN_PASSCODE?.trim();
    const store = readStore();
    if (envPasscode || store.adminPasscodeHash) {
      res.status(409).json({ error: 'Admin passcode is already configured. Sign in instead.' });
      return;
    }

    store.adminPasscodeHash = hashPasscode(passcode);
    writeStore(store);

    const token = issueSessionToken({ role: 'admin', fullName: 'Studio Admin' });
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const body = getBody(req);
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }

    const envPasscode = process.env.TEAM_ADMIN_PASSCODE?.trim();
    const store = readStore();

    let valid = false;
    if (envPasscode) {
      valid = timingSafeCompareText(passcode, envPasscode);
    } else if (store.adminPasscodeHash) {
      valid = verifyPasscodeHash(passcode, store.adminPasscodeHash);
    } else {
      res.status(400).json({ error: 'Admin passcode has not been set up yet.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }

    const token = issueSessionToken({ role: 'admin', fullName: 'Studio Admin' });
    res.json({ token });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    revokeSessionToken(extractBearerToken(req));
    res.json({ ok: true });
  });

  app.get('/api/admin/team', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const store = readStore();
    res.json({
      members: store.teamMembers,
      visibleMembers: getVisibleTeam(store.teamMembers),
    });
  });

  app.get('/api/admin/inquiries', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const store = readStore();
    res.json({
      inquiries: [...store.inquiries].reverse(),
    });
  });

  // ---------------------------------------------------------------------------
  // Biometric Device Enrollment & Login
  // ---------------------------------------------------------------------------

  app.post('/api/admin/biometric/enroll', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ error: 'Sign-in is required to enable fingerprint access.' });
      return;
    }

    const body = getBody(req);
    const requestedLabel =
      typeof body.accountLabel === 'string' && body.accountLabel.trim()
        ? body.accountLabel.trim().slice(0, 120)
        : session.fullName;

    const existingRaw = extractBiometricCookie(req);
    if (existingRaw) {
      revokeBiometricDeviceToken(existingRaw);
    }

    const { rawToken, deviceId } = issueBiometricDeviceToken(
      session.role === 'member' ? session.fullName : requestedLabel,
      {
        role: session.role,
        accountId: session.accountId,
        memberId: session.memberId,
      }
    );

    res.setHeader('Set-Cookie', buildBiometricSetCookieHeader(rawToken, THIRTY_DAYS_SECONDS));
    res.status(201).json({ ok: true, deviceId, biometricEnrolled: true });
  });

  app.delete('/api/admin/biometric/enroll', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ error: 'Sign-in is required.' });
      return;
    }

    const existingRaw = extractBiometricCookie(req);
    if (existingRaw) {
      revokeBiometricDeviceToken(existingRaw);
    }

    res.setHeader('Set-Cookie', buildBiometricSetCookieHeader(null, 0));
    res.json({ ok: true, biometricEnrolled: false });
  });

  app.post('/api/admin/biometric/login', (req: Request, res: Response) => {
    if (!verifySameOriginAndHeader(req)) {
      res.status(403).json({ error: 'Invalid request origin or missing security header.' });
      return;
    }

    const rawDeviceToken = extractBiometricCookie(req);
    const device = verifyBiometricDeviceToken(rawDeviceToken);
    if (!device) {
      res.status(401).json({
        error:
          'Fingerprint is not enrolled on this device yet. Sign in with your password once to activate fingerprint login.',
      });
      return;
    }

    if (device.role === 'member') {
      const store = readStore();
      const account = (store.teamAccounts || []).find(
        (a) => a.id === device.accountId && a.memberId === device.memberId
      );
      const member = store.teamMembers.find((m) => m.id === device.memberId);
      if (!account || !member) {
        res.status(401).json({ error: 'Member account was not found. Sign in or create a new account.' });
        return;
      }

      const token = issueSessionToken({
        role: 'member',
        accountId: account.id,
        memberId: member.id,
        email: account.email,
        fullName: member.fullName,
        jobTitle: member.jobTitle,
      });

      res.json({
        token,
        role: 'member' as const,
        accountLabel: member.fullName,
        memberId: member.id,
        member,
      });
      return;
    }

    const token = issueSessionToken({
      role: 'admin',
      fullName: device.accountLabel || 'Studio Admin',
    });
    res.json({
      token,
      role: 'admin' as const,
      accountLabel: device.accountLabel,
    });
  });

  // ---------------------------------------------------------------------------
  // Team Applications (Require Admin Approval Before Joining Public Team)
  // ---------------------------------------------------------------------------

  const handleTeamApplicationSubmit = (req: Request, res: Response) => {
    const body = getBody(req);
    const password = typeof body.password === 'string' ? body.password : '';

    const parsed = sanitizeTeamApplicationPayload(body);
    if (parsed.error || !parsed.application) {
      res.status(400).json({ error: parsed.error || 'Please complete all required application fields.' });
      return;
    }

    const { email } = parsed.application;
    if (email === STUDIO_ADMIN_EMAIL.toLowerCase()) {
      res.status(409).json({ error: 'This email belongs to Studio Admin. Sign in using Studio Admin mode.' });
      return;
    }

    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const store = readStore();
    if (findTeamAccountByEmail(store, email)) {
      res.status(409).json({ error: 'An active team account with this email already exists. Sign in instead.' });
      return;
    }

    const existingPending = (store.teamApplications || []).find(
      (a) => a.email.toLowerCase() === email && a.status === 'pending'
    );
    if (existingPending) {
      res.status(409).json({
        error: 'Your application with this email is already submitted and waiting for admin approval.',
      });
      return;
    }

    const newApplication: StoredTeamApplication = {
      id: `app-${crypto.randomBytes(6).toString('hex')}`,
      ...parsed.application,
      passwordHash: hashPasscode(password),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    store.teamApplications = [newApplication, ...(store.teamApplications || [])];
    writeStore(store);

    res.status(201).json({
      ok: true,
      pendingApproval: true,
      applicationId: newApplication.id,
      message:
        'Application submitted! Your profile will appear on the team page once Studio Admin reviews and approves your application.',
    });
  };

  app.post('/api/team-auth/signup', handleTeamApplicationSubmit);
  app.post('/api/team-applications', handleTeamApplicationSubmit);

  app.get('/api/admin/applications', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Unauthorized. Studio Admin session required.' });
      return;
    }
    const store = readStore();
    const list = (store.teamApplications || [])
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toApplicationSummary);
    const pendingCount = list.filter((a) => a.status === 'pending').length;
    res.json({ applications: list, pendingCount });
  });

  app.get('/api/admin/applications/:id/cv', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Unauthorized. Studio Admin session required.' });
      return;
    }
    const id = String(req.params.id || '');
    const store = readStore();
    const application = (store.teamApplications || []).find((a) => a.id === id);
    if (!application) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    const parsedCv = parseBase64DataUrl(application.cvDataUrl);
    if (!parsedCv) {
      res.status(500).json({ error: 'Stored CV file is invalid.' });
      return;
    }
    const safeName = sanitizeCvFileName(application.cvFileName);
    res.setHeader('Content-Type', application.cvMimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.send(parsedCv.buffer);
  });

  app.post('/api/admin/applications/:id/approve', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Unauthorized. Studio Admin session required.' });
      return;
    }
    const id = String(req.params.id || '');
    const body = getBody(req);
    const adminNote =
      typeof body.adminNote === 'string' ? body.adminNote.trim().slice(0, 400) : undefined;

    const store = readStore();
    const apps = store.teamApplications || [];
    const idx = apps.findIndex((a) => a.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    const application = apps[idx];
    if (application.status === 'approved') {
      res.status(409).json({ error: 'This application has already been approved.' });
      return;
    }

    const parsedMember = sanitizeTeamPayload({
      fullName: application.fullName,
      jobTitle: application.jobTitle,
      specialty: application.specialty || application.jobTitle,
      bio: application.bio,
      skills: application.skills,
      photoUrl: application.photoUrl,
      portfolioUrl: application.portfolioUrl,
      isFeatured: false,
      isVisible: true,
    });

    if (parsedMember.error || !parsedMember.member) {
      res.status(400).json({ error: parsedMember.error || 'Could not create team member profile.' });
      return;
    }

    store.teamMembers.push(parsedMember.member);

    if (application.passwordHash && !findTeamAccountByEmail(store, application.email)) {
      const accountId = `acct-${crypto.randomBytes(6).toString('hex')}`;
      store.teamAccounts = [
        ...(store.teamAccounts || []),
        {
          id: accountId,
          email: application.email,
          passwordHash: application.passwordHash,
          memberId: parsedMember.member.id,
          fullName: parsedMember.member.fullName,
          jobTitle: parsedMember.member.jobTitle,
          createdAt: new Date().toISOString(),
        },
      ];
    }

    apps[idx] = {
      ...application,
      status: 'approved',
      adminNote: adminNote || application.adminNote,
      approvedMemberId: parsedMember.member.id,
      reviewedAt: new Date().toISOString(),
    };
    store.teamApplications = apps;
    writeStore(store);

    const list = apps
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toApplicationSummary);

    res.json({
      application: toApplicationSummary(apps[idx]),
      applications: list,
      pendingCount: list.filter((a) => a.status === 'pending').length,
      member: parsedMember.member,
      members: store.teamMembers,
      visibleMembers: getVisibleTeam(store.teamMembers),
    });
  });

  app.post('/api/admin/applications/:id/reject', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Unauthorized. Studio Admin session required.' });
      return;
    }
    const id = String(req.params.id || '');
    const body = getBody(req);
    const adminNote =
      typeof body.adminNote === 'string' ? body.adminNote.trim().slice(0, 400) : undefined;

    const store = readStore();
    const apps = store.teamApplications || [];
    const idx = apps.findIndex((a) => a.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (apps[idx].status === 'approved') {
      res.status(409).json({ error: 'Approved applications cannot be rejected here. Remove the member from Team Roster instead.' });
      return;
    }

    apps[idx] = {
      ...apps[idx],
      status: 'rejected',
      adminNote: adminNote || apps[idx].adminNote,
      reviewedAt: new Date().toISOString(),
    };
    store.teamApplications = apps;
    writeStore(store);

    const list = apps
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toApplicationSummary);

    res.json({
      application: toApplicationSummary(apps[idx]),
      applications: list,
      pendingCount: list.filter((a) => a.status === 'pending').length,
    });
  });

  app.delete('/api/admin/applications/:id', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Unauthorized. Studio Admin session required.' });
      return;
    }
    const id = String(req.params.id || '');
    const store = readStore();
    const existing = store.teamApplications || [];
    const next = existing.filter((a) => a.id !== id);
    if (next.length === existing.length) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    store.teamApplications = next;
    writeStore(store);

    const list = next
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toApplicationSummary);

    res.json({
      applications: list,
      pendingCount: list.filter((a) => a.status === 'pending').length,
    });
  });

  app.post('/api/team-auth/login', (req: Request, res: Response) => {
    const body = getBody(req);
    const email = normalizeEmail(body.email);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    const store = readStore();
    const account = findTeamAccountByEmail(store, email);

    if (!account) {
      verifyPasscodeHash(password, DUMMY_HASH);
      const pendingApp = (store.teamApplications || []).find(
        (a) => a.email.toLowerCase() === email && a.status === 'pending'
      );
      if (pendingApp) {
        res.status(403).json({
          error: 'Your application is pending admin approval. You can sign in once Studio Admin approves you.',
        });
        return;
      }
      const rejectedApp = (store.teamApplications || []).find(
        (a) => a.email.toLowerCase() === email && a.status === 'rejected'
      );
      if (rejectedApp) {
        res.status(403).json({
          error: rejectedApp.adminNote
            ? `Your application was not approved: ${rejectedApp.adminNote}`
            : 'Your previous application was not approved. Please contact Studio Admin.',
        });
        return;
      }
      res.status(401).json({
        error: 'Invalid email or password. If you are a new member, submit an application first.',
      });
      return;
    }

    const valid = verifyPasscodeHash(password, account.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const member = store.teamMembers.find((m) => m.id === account.memberId);
    if (!member) {
      res.status(403).json({
        error: 'This team member profile is no longer active. Contact Studio Admin or sign up again.',
      });
      return;
    }

    const token = issueSessionToken({
      role: 'member',
      accountId: account.id,
      memberId: member.id,
      email: account.email,
      fullName: member.fullName,
      jobTitle: member.jobTitle,
    });

    res.json({
      token,
      role: 'member' as const,
      account: {
        id: account.id,
        email: account.email,
        fullName: member.fullName,
        jobTitle: member.jobTitle,
        memberId: member.id,
      },
      member,
    });
  });

  app.get('/api/team-auth/me', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    if (session.role === 'admin') {
      res.json({
        role: 'admin' as const,
        fullName: session.fullName,
      });
      return;
    }

    const store = readStore();
    const account = (store.teamAccounts || []).find((a) => a.id === session.accountId);
    const member = store.teamMembers.find((m) => m.id === session.memberId);
    if (!account || !member) {
      res.status(404).json({ error: 'Team member account not found.' });
      return;
    }

    res.json({
      role: 'member' as const,
      account: {
        id: account.id,
        email: account.email,
        fullName: member.fullName,
        jobTitle: member.jobTitle,
        memberId: member.id,
      },
      member,
    });
  });

  app.put('/api/team-auth/me', (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'member' || !session.memberId) {
      res.status(401).json({ error: 'Team member authentication required.' });
      return;
    }

    const store = readStore();
    const memberIdx = store.teamMembers.findIndex((m) => m.id === session.memberId);
    const accountIdx = (store.teamAccounts || []).findIndex((a) => a.id === session.accountId);
    if (memberIdx === -1 || accountIdx === -1) {
      res.status(404).json({ error: 'Team member profile not found.' });
      return;
    }

    const existingMember = store.teamMembers[memberIdx];
    const body = getBody(req);

    const normalizedSkills = Array.isArray(body.skills)
      ? body.skills
      : typeof body.skills === 'string'
        ? body.skills
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
        : undefined;

    const parsed = sanitizeTeamPayload(
      {
        ...body,
        skills: normalizedSkills,
        isFeatured: existingMember.isFeatured ?? false,
        isVisible: existingMember.isVisible ?? true,
      },
      existingMember.id
    );

    if (parsed.error || !parsed.member) {
      res.status(400).json({ error: parsed.error || 'Invalid profile data.' });
      return;
    }

    store.teamMembers[memberIdx] = parsed.member;
    if (store.teamAccounts && store.teamAccounts[accountIdx]) {
      store.teamAccounts[accountIdx] = {
        ...store.teamAccounts[accountIdx],
        fullName: parsed.member.fullName,
        jobTitle: parsed.member.jobTitle,
      };
    }
    writeStore(store);

    session.fullName = parsed.member.fullName;
    session.jobTitle = parsed.member.jobTitle;

    res.json({
      member: parsed.member,
      visibleMembers: getVisibleTeam(store.teamMembers),
    });
  });

  // ---------------------------------------------------------------------------
  // Team Roster CRUD
  // ---------------------------------------------------------------------------

  app.get('/api/team', (_req: Request, res: Response) => {
    const store = readStore();
    res.json({ members: getVisibleTeam(store.teamMembers) });
  });

  app.post('/api/team', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const parsed = sanitizeTeamPayload(getBody(req));
    if (parsed.error || !parsed.member) {
      res.status(400).json({ error: parsed.error || 'Invalid team member data.' });
      return;
    }
    const store = readStore();
    store.teamMembers.push(parsed.member);
    writeStore(store);
    res.status(201).json({
      member: parsed.member,
      members: store.teamMembers,
      visibleMembers: getVisibleTeam(store.teamMembers),
    });
  });

  app.put('/api/team/reorder', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const body = getBody(req);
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
    res.json({
      members: store.teamMembers,
      visibleMembers: getVisibleTeam(store.teamMembers),
    });
  });

  app.post('/api/team/reset', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const store = readStore();
    store.teamMembers = structuredClone(DEFAULT_TEAM_MEMBERS);
    writeStore(store);
    res.json({
      members: store.teamMembers,
      visibleMembers: getVisibleTeam(store.teamMembers),
    });
  });

  app.put('/api/team/:id', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const id = String(req.params.id);
    const store = readStore();
    const index = store.teamMembers.findIndex((m) => m.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Team member not found.' });
      return;
    }
    const parsed = sanitizeTeamPayload(getBody(req), id);
    if (parsed.error || !parsed.member) {
      res.status(400).json({ error: parsed.error || 'Invalid team member data.' });
      return;
    }
    store.teamMembers[index] = parsed.member;
    if (store.teamAccounts) {
      store.teamAccounts = store.teamAccounts.map((acc) =>
        acc.memberId === id
          ? { ...acc, fullName: parsed.member!.fullName, jobTitle: parsed.member!.jobTitle }
          : acc
      );
    }
    writeStore(store);
    res.json({
      member: parsed.member,
      members: store.teamMembers,
      visibleMembers: getVisibleTeam(store.teamMembers),
    });
  });

  app.patch('/api/team/:id/visibility', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const id = String(req.params.id);
    const store = readStore();
    const member = store.teamMembers.find((m) => m.id === id);
    if (!member) {
      res.status(404).json({ error: 'Team member not found.' });
      return;
    }
    const body = getBody(req);
    member.isVisible = Boolean(body.isVisible);
    writeStore(store);
    res.json({
      members: store.teamMembers,
      visibleMembers: getVisibleTeam(store.teamMembers),
    });
  });

  app.delete('/api/team/:id', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const id = String(req.params.id);
    const store = readStore();
    store.teamMembers = store.teamMembers.filter((m) => m.id !== id);
    store.teamAccounts = (store.teamAccounts || []).filter((acc) => acc.memberId !== id);
    store.biometricDevices = (store.biometricDevices || []).filter((dev) => dev.memberId !== id);
    writeStore(store);
    revokeMemberSessions(id);
    res.json({
      members: store.teamMembers,
      visibleMembers: getVisibleTeam(store.teamMembers),
    });
  });

  // ---------------------------------------------------------------------------
  // Projects CRUD
  // ---------------------------------------------------------------------------

  app.get('/api/projects', (_req: Request, res: Response) => {
    const store = readStore();
    res.json({ projects: store.projects });
  });

  app.post('/api/projects', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const parsed = sanitizeProjectPayload(getBody(req));
    if (parsed.error || !parsed.project) {
      res.status(400).json({ error: parsed.error || 'Invalid project data.' });
      return;
    }
    const store = readStore();
    store.projects.push(parsed.project);
    writeStore(store);
    res.status(201).json({ project: parsed.project, projects: store.projects });
  });

  app.post('/api/projects/reset', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const store = readStore();
    store.projects = structuredClone(DEFAULT_PROJECTS);
    writeStore(store);
    res.json({ projects: store.projects });
  });

  app.put('/api/projects/:id', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const id = String(req.params.id);
    const store = readStore();
    const index = store.projects.findIndex((p) => p.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    const parsed = sanitizeProjectPayload(getBody(req), id);
    if (parsed.error || !parsed.project) {
      res.status(400).json({ error: parsed.error || 'Invalid project data.' });
      return;
    }
    store.projects[index] = parsed.project;
    writeStore(store);
    res.json({ project: parsed.project, projects: store.projects });
  });

  app.delete('/api/projects/:id', (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const id = String(req.params.id);
    const store = readStore();
    store.projects = store.projects.filter((p) => p.id !== id);
    writeStore(store);
    res.json({ projects: store.projects });
  });

  // ---------------------------------------------------------------------------
  // Client Inquiries (Resend Email + Server Log)
  // ---------------------------------------------------------------------------

  app.post('/api/inquiries', async (req: Request, res: Response) => {
    try {
      const body = getBody(req);
      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
      const email = typeof body.email === 'string' ? body.email.trim().slice(0, 160) : '';
      const whatsapp = typeof body.whatsapp === 'string' ? body.whatsapp.trim().slice(0, 40) : '';
      const businessName = typeof body.businessName === 'string' ? body.businessName.trim().slice(0, 140) : '';
      const projectType = typeof body.projectType === 'string' ? body.projectType.trim().slice(0, 100) : '';
      const budget = typeof body.budget === 'string' ? body.budget.trim().slice(0, 80) : '';
      const description = typeof body.description === 'string' ? body.description.trim().slice(0, 4000) : '';
      const selectedScopes = Array.isArray(body.selectedScopes)
        ? body.selectedScopes.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 12)
        : [];

      if (name.length < 2) {
        res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      const digits = whatsapp.replace(/[^\d]/g, '');
      if (digits.length < 7 || digits.length > 15) {
        res.status(400).json({ error: 'Please enter a valid WhatsApp number (7-15 digits).' });
        return;
      }
      if (businessName.length < 2) {
        res.status(400).json({ error: 'Please enter your business or project name.' });
        return;
      }
      if (!projectType || !budget) {
        res.status(400).json({ error: 'Project type and budget are required.' });
        return;
      }
      if (description.length < 15) {
        res.status(400).json({ error: 'Please provide at least 15 characters describing your project.' });
        return;
      }

      const orderCode = `FSD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const inquiry: StoredInquiry = {
        id: crypto.randomUUID(),
        orderCode,
        name,
        email,
        whatsapp,
        businessName,
        projectType,
        budget,
        description,
        selectedScopes,
        createdAt: new Date().toISOString(),
      };

      const store = readStore();
      store.inquiries.push(inquiry);
      writeStore(store);

      let emailSent = false;
      let emailError: string | undefined;
      const resendApiKey = process.env.RESEND_API_KEY?.trim();
      const rawFrom = process.env.RESEND_FROM_EMAIL?.trim() || '';
      const isPublicWebmail = /@(gmail|yahoo|outlook|hotmail|live)\.com>?$/i.test(rawFrom);
      const fromEmail = rawFrom && !isPublicWebmail ? rawFrom : 'onboarding@resend.dev';
      const recipientEmail = process.env.RESEND_TO_EMAIL?.trim() || 'mushahidrafiqe744@gmail.com';
      const needsResendKey = !resendApiKey;

      if (resendApiKey) {
        try {
          const scopesText = selectedScopes.length > 0 ? selectedScopes.join(', ') : 'Standard';
          const html = `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #101B16; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
              <h2 style="margin: 0 0 8px; color: #101B16;">New FSD Web Studio Order [${escapeHtml(orderCode)}]</h2>
              <p style="margin: 0 0 20px; color: #4b5563; font-size: 14px;">Submitted directly from the FSD Web Studio website.</p>
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr><td style="padding: 8px 0; color: #6b7280; width: 140px;">Client Name</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(name)}</td></tr>
                <tr><td style="padding: 8px 0; color: #6b7280;">Client Email</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(email)}</td></tr>
                <tr><td style="padding: 8px 0; color: #6b7280;">WhatsApp</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(whatsapp)}</td></tr>
                <tr><td style="padding: 8px 0; color: #6b7280;">Business</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(businessName)}</td></tr>
                <tr><td style="padding: 8px 0; color: #6b7280;">Project Type</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(projectType)}</td></tr>
                <tr><td style="padding: 8px 0; color: #6b7280;">Budget</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(budget)}</td></tr>
                <tr><td style="padding: 8px 0; color: #6b7280;">Key Features</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(scopesText)}</td></tr>
              </table>
              <div style="margin-top: 18px; padding: 14px; background: #f4f6f4; border-radius: 8px;">
                <p style="margin: 0 0 6px; font-size: 12px; font-weight: 700; text-transform: uppercase; color: #4b5563;">Project Description</p>
                <p style="margin: 0; font-size: 14px; white-space: pre-wrap;">${escapeHtml(description)}</p>
              </div>
            </div>
          `;

          const resend = new Resend(resendApiKey);
          const subject = `New Order [${orderCode}] — ${projectType} (${businessName})`;
          let sendResult = await resend.emails.send({
            from: fromEmail,
            to: recipientEmail,
            replyTo: email,
            subject,
            html,
          });

          if (sendResult.error && fromEmail !== 'onboarding@resend.dev') {
            sendResult = await resend.emails.send({
              from: 'onboarding@resend.dev',
              to: recipientEmail,
              replyTo: email,
              subject,
              html,
            });
          }

          if (sendResult.error) {
            emailSent = false;
            emailError = sendResult.error.message || 'Resend could not send this email.';
          } else {
            emailSent = true;
          }
        } catch (err) {
          emailSent = false;
          emailError = err instanceof Error ? err.message : 'Resend delivery failed.';
        }
      }

      res.status(201).json({
        ok: true,
        orderCode,
        emailSent,
        emailError,
        needsResendKey,
        recipientEmail,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unexpected server error while sending order.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Frontend: Vite middleware in dev, built dist/ in production
  // ---------------------------------------------------------------------------

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FSD Web Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
