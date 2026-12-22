import crypto from 'node:crypto';
import dotenv from 'dotenv';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { Resend } from 'resend';
import { isolateSubjectOnChromaGreen, parseImageDataUrl } from './geminiClient.ts';
import { checkSupabaseDiagnostics } from './supabase/server.ts';
import {
  createProjectRecord,
  createTeamMemberRecord,
  deleteProjectRecord,
  deleteTeamApplicationRecord,
  deleteTeamMemberRecord,
  findTeamAccountByEmailAsync,
  getActiveStorageMode,
  getAdminPasscodeHash,
  getMemberWorkspace,
  listAllTeamMembers,
  listInquiries,
  listProjects,
  listTeamAccounts,
  listTeamApplications,
  listVisibleTeamMembers,
  reorderTeamMemberRecords,
  resetProjectRecords,
  resetTeamMemberRecords,
  saveAdminPasscodeHash,
  saveInquiryRecord,
  saveMemberReports,
  saveMemberTasks,
  saveTeamAccountRecord,
  saveTeamApplicationRecord,
  setTeamMemberVisibilityRecord,
  updateProjectRecord,
  updateTeamMemberRecord,
} from './supabase/studioRepo.ts';
import {
  buildBiometricSetCookieHeader,
  DEFAULT_PROJECTS,
  DEFAULT_TEAM_MEMBERS,
  extractBearerToken,
  extractBiometricCookie,
  getSessionFromRequest,
  hashPasscode,
  isAdminRequest,
  issueBiometricDeviceToken,
  issueSessionToken,
  isValidEmail,
  normalizeEmail,
  parseBase64DataUrl,
  revokeBiometricDeviceToken,
  revokeMemberSessions,
  revokeSessionToken,
  sanitizeCvFileName,
  sanitizeProjectPayload,
  sanitizeTeamApplicationPayload,
  sanitizeTeamPayload,
  type StoredInquiry,
  type StoredMemberReport,
  type StoredMemberTask,
  type StoredTeamApplication,
  timingSafeCompareText,
  toApplicationSummary,
  verifyBiometricDeviceToken,
  verifyPasscodeHash,
  verifySameOriginAndHeader,
} from './studioStore.ts';

dotenv.config({ path: ['.env.local', '.env'] });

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

export function registerApiRoutes(app: Express): void {
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    next();
  });

  app.get('/api/health', async (req: Request, res: Response) => {
    const force = req.query.force === '1' || req.query.force === 'true';
    const [projects, members, accounts, apps, inquiries, savedHash, supabase] = await Promise.all([
      listProjects({ bypassCache: force }),
      listAllTeamMembers({ bypassCache: force }),
      listTeamAccounts(),
      listTeamApplications(),
      listInquiries(),
      getAdminPasscodeHash(),
      checkSupabaseDiagnostics(force),
    ]);
    res.json({
      ok: true,
      storageMode: getActiveStorageMode(),
      adminEnvConfigured: Boolean(process.env.TEAM_ADMIN_PASSCODE?.trim()),
      adminClaimed: Boolean(process.env.TEAM_ADMIN_PASSCODE?.trim() || savedHash),
      counts: {
        projects: projects.length,
        teamMembers: members.length,
        teamAccounts: accounts.length,
        teamApplications: apps.length,
        inquiries: inquiries.length,
      },
      supabase,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/bootstrap', async (_req: Request, res: Response) => {
    const [members, projects] = await Promise.all([
      listVisibleTeamMembers(),
      listProjects(),
    ]);
    res.json({
      members,
      projects,
      storageMode: getActiveStorageMode(),
    });
  });

  // ---------------------------------------------------------------------------
  // Admin Auth & Status
  // ---------------------------------------------------------------------------

  app.get('/api/admin/status', async (req: Request, res: Response) => {
    const envPasscode = process.env.TEAM_ADMIN_PASSCODE?.trim();
    const envConfigured = Boolean(envPasscode);
    const savedHash = envConfigured ? null : await getAdminPasscodeHash();
    const claimed = envConfigured || Boolean(savedHash);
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

  app.post('/api/admin/claim', async (req: Request, res: Response) => {
    const body = getBody(req);
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (passcode.length < 4) {
      res.status(400).json({ error: 'Passcode must be at least 4 characters.' });
      return;
    }

    const envPasscode = process.env.TEAM_ADMIN_PASSCODE?.trim();
    const savedHash = await getAdminPasscodeHash();
    if (envPasscode || savedHash) {
      res.status(409).json({ error: 'Admin passcode is already configured. Sign in instead.' });
      return;
    }

    await saveAdminPasscodeHash(hashPasscode(passcode));

    const token = issueSessionToken({ role: 'admin', fullName: 'Studio Admin' });
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const body = getBody(req);
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }

    const envPasscode = process.env.TEAM_ADMIN_PASSCODE?.trim();
    const savedHash = envPasscode ? null : await getAdminPasscodeHash();

    let valid = false;
    if (envPasscode) {
      valid = timingSafeCompareText(passcode, envPasscode);
    } else if (savedHash) {
      valid = verifyPasscodeHash(passcode, savedHash);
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

  app.get('/api/admin/team', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const members = await listAllTeamMembers({ bypassCache: true });
    res.json({
      members,
      visibleMembers: members.filter((m) => m.isVisible !== false),
    });
  });

  app.get('/api/admin/inquiries', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const inquiries = await listInquiries();
    res.json({ inquiries });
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

  app.post('/api/admin/biometric/login', async (req: Request, res: Response) => {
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
      const [accounts, members] = await Promise.all([
        listTeamAccounts(),
        listAllTeamMembers({ bypassCache: true }),
      ]);
      const account = accounts.find(
        (a) => a.id === device.accountId && a.memberId === device.memberId
      );
      const member = members.find((m) => m.id === device.memberId);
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

  const handleTeamApplicationSubmit = async (req: Request, res: Response) => {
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

    const existingAccount = await findTeamAccountByEmailAsync(email);
    if (existingAccount) {
      res.status(409).json({ error: 'An active team account with this email already exists. Sign in instead.' });
      return;
    }

    const existingApps = await listTeamApplications();
    const existingPending = existingApps.find(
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

    await saveTeamApplicationRecord(newApplication);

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

  app.get('/api/admin/applications', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Unauthorized. Studio Admin session required.' });
      return;
    }
    const apps = await listTeamApplications();
    const list = apps.map(toApplicationSummary);
    const pendingCount = list.filter((a) => a.status === 'pending').length;
    res.json({ applications: list, pendingCount });
  });

  app.get('/api/admin/applications/:id/cv', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Unauthorized. Studio Admin session required.' });
      return;
    }
    const id = String(req.params.id || '');
    const apps = await listTeamApplications();
    const application = apps.find((a) => a.id === id);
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

  app.post('/api/admin/applications/:id/approve', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Unauthorized. Studio Admin session required.' });
      return;
    }
    const id = String(req.params.id || '');
    const body = getBody(req);
    const adminNote =
      typeof body.adminNote === 'string' ? body.adminNote.trim().slice(0, 400) : undefined;

    const apps = await listTeamApplications();
    const application = apps.find((a) => a.id === id);
    if (!application) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (application.status === 'approved') {
      res.status(409).json({ error: 'This application has already been approved.' });
      return;
    }

    const isExecutiveRole =
      /\b(ceo|chief executive|coo|chief operating|cfo|chief financial|cto|chief technology|cmo|chief marketing|hr manager|human resources|founder|co-founder|managing director)\b/i.test(
      application.jobTitle
    );

    const parsedMember = sanitizeTeamPayload({
      fullName: application.fullName,
      jobTitle: application.jobTitle,
      specialty: application.specialty || application.jobTitle,
      bio: application.bio,
      skills: application.skills,
      photoUrl: application.photoUrl,
      portfolioUrl: application.portfolioUrl,
      isFeatured: isExecutiveRole,
      isVisible: true,
    });

    if (parsedMember.error || !parsedMember.member) {
      res.status(400).json({ error: parsedMember.error || 'Could not create team member profile.' });
      return;
    }

    const createdMemberResult = await createTeamMemberRecord(parsedMember.member);
    if (createdMemberResult.error) {
      res.status(500).json({ error: createdMemberResult.error });
      return;
    }

    if (application.passwordHash) {
      const existingAcct = await findTeamAccountByEmailAsync(application.email);
      if (!existingAcct) {
        const accountId = `acct-${crypto.randomBytes(6).toString('hex')}`;
        await saveTeamAccountRecord({
          id: accountId,
          email: application.email,
          passwordHash: application.passwordHash,
          memberId: parsedMember.member.id,
          fullName: parsedMember.member.fullName,
          jobTitle: parsedMember.member.jobTitle,
          createdAt: new Date().toISOString(),
        });
      }
    }

    const approvedApp: StoredTeamApplication = {
      ...application,
      status: 'approved',
      adminNote: adminNote || application.adminNote,
      approvedMemberId: parsedMember.member.id,
      reviewedAt: new Date().toISOString(),
    };
    await saveTeamApplicationRecord(approvedApp);

    const updatedApps = await listTeamApplications();
    const list = updatedApps.map(toApplicationSummary);

    res.json({
      application: toApplicationSummary(approvedApp),
      applications: list,
      pendingCount: list.filter((a) => a.status === 'pending').length,
      member: createdMemberResult.member,
      members: createdMemberResult.members,
      visibleMembers: createdMemberResult.visibleMembers,
    });
  });

  app.post('/api/admin/applications/:id/reject', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Unauthorized. Studio Admin session required.' });
      return;
    }
    const id = String(req.params.id || '');
    const body = getBody(req);
    const adminNote =
      typeof body.adminNote === 'string' ? body.adminNote.trim().slice(0, 400) : undefined;

    const apps = await listTeamApplications();
    const target = apps.find((a) => a.id === id);
    if (!target) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (target.status === 'approved') {
      res.status(409).json({ error: 'Approved applications cannot be rejected here. Remove the member from Team Roster instead.' });
      return;
    }

    const rejectedApp: StoredTeamApplication = {
      ...target,
      status: 'rejected',
      adminNote: adminNote || target.adminNote,
      reviewedAt: new Date().toISOString(),
    };
    await saveTeamApplicationRecord(rejectedApp);

    const updatedApps = await listTeamApplications();
    const list = updatedApps.map(toApplicationSummary);

    res.json({
      application: toApplicationSummary(rejectedApp),
      applications: list,
      pendingCount: list.filter((a) => a.status === 'pending').length,
    });
  });

  app.delete('/api/admin/applications/:id', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Unauthorized. Studio Admin session required.' });
      return;
    }
    const id = String(req.params.id || '');
    const deleted = await deleteTeamApplicationRecord(id);
    if (!deleted) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    const updatedApps = await listTeamApplications();
    const list = updatedApps.map(toApplicationSummary);

    res.json({
      applications: list,
      pendingCount: list.filter((a) => a.status === 'pending').length,
    });
  });

  app.post('/api/team-auth/login', async (req: Request, res: Response) => {
    const body = getBody(req);
    const email = normalizeEmail(body.email);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    const account = await findTeamAccountByEmailAsync(email);

    if (!account) {
      verifyPasscodeHash(password, DUMMY_HASH);
      const apps = await listTeamApplications();
      const pendingApp = apps.find(
        (a) => a.email.toLowerCase() === email && a.status === 'pending'
      );
      if (pendingApp) {
        res.status(403).json({
          error: 'Your application is pending admin approval. You can sign in once Studio Admin approves you.',
        });
        return;
      }
      const rejectedApp = apps.find(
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

    const members = await listAllTeamMembers({ bypassCache: true });
    const member = members.find((m) => m.id === account.memberId);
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

  app.get('/api/team-auth/me', async (req: Request, res: Response) => {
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

    const [accounts, members] = await Promise.all([
      listTeamAccounts(),
      listAllTeamMembers({ bypassCache: true }),
    ]);
    const account = accounts.find((a) => a.id === session.accountId);
    const member = members.find((m) => m.id === session.memberId);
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

  app.put('/api/team-auth/me', async (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'member' || !session.memberId) {
      res.status(401).json({ error: 'Team member authentication required.' });
      return;
    }

    const [accounts, members] = await Promise.all([
      listTeamAccounts(),
      listAllTeamMembers({ bypassCache: true }),
    ]);
    const existingMember = members.find((m) => m.id === session.memberId);
    const existingAccount = accounts.find((a) => a.id === session.accountId);
    if (!existingMember || !existingAccount) {
      res.status(404).json({ error: 'Team member profile not found.' });
      return;
    }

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

    const result = await updateTeamMemberRecord(parsed.member);
    if (result.error) {
      res.status(500).json({ error: result.error });
      return;
    }

    res.json({
      member: result.member,
      visibleMembers: result.visibleMembers,
    });
  });

  // ---------------------------------------------------------------------------
  // Personal Member Dashboard Workspace (Tasks & Progress Reports)
  // ---------------------------------------------------------------------------

  const sanitizeOptionalHttpUrl = (value: unknown): string | undefined => {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
      return undefined;
    } catch {
      return undefined;
    }
  };

  app.get('/api/team-auth/workspace', async (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'member' || !session.memberId) {
      res.status(401).json({ error: 'Team member authentication required.' });
      return;
    }
    const [members, workspace] = await Promise.all([
      listAllTeamMembers({ bypassCache: true }),
      getMemberWorkspace(session.memberId),
    ]);
    const member = members.find((m) => m.id === session.memberId) || null;
    if (!member) {
      res.status(404).json({ error: 'Team member profile not found.' });
      return;
    }
    res.json({
      member,
      tasks: workspace.tasks,
      reports: workspace.reports,
    });
  });

  app.post('/api/team-auth/tasks', async (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'member' || !session.memberId) {
      res.status(401).json({ error: 'Team member authentication required.' });
      return;
    }
    const body = getBody(req);
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
    const priority =
      body.priority === 'low' || body.priority === 'high' ? body.priority : 'medium';

    if (title.length < 2) {
      res.status(400).json({ error: 'Task title must be at least 2 characters.' });
      return;
    }

    const now = new Date().toISOString();
    const task: StoredMemberTask = {
      id: `task-${crypto.randomBytes(5).toString('hex')}`,
      memberId: session.memberId,
      title,
      priority,
      status: 'todo',
      createdAt: now,
      updatedAt: now,
    };

    const workspace = await getMemberWorkspace(session.memberId);
    const tasks = [task, ...workspace.tasks];
    await saveMemberTasks(session.memberId, tasks);
    res.status(201).json({ task, tasks });
  });

  app.patch('/api/team-auth/tasks/:id', async (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'member' || !session.memberId) {
      res.status(401).json({ error: 'Team member authentication required.' });
      return;
    }
    const id = String(req.params.id || '');
    const body = getBody(req);
    const workspace = await getMemberWorkspace(session.memberId);
    const existing = workspace.tasks.find((t) => t.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }

    const nextStatus =
      body.status === 'todo' || body.status === 'in-progress' || body.status === 'done'
        ? body.status
        : existing.status;
    const nextPriority =
      body.priority === 'low' || body.priority === 'medium' || body.priority === 'high'
        ? body.priority
        : existing.priority;
    const nextTitle =
      typeof body.title === 'string' && body.title.trim().length >= 2
        ? body.title.trim().slice(0, 140)
        : existing.title;

    const updated: StoredMemberTask = {
      ...existing,
      title: nextTitle,
      priority: nextPriority,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    const tasks = workspace.tasks.map((t) => (t.id === id ? updated : t));
    await saveMemberTasks(session.memberId, tasks);
    res.json({ task: updated, tasks });
  });

  app.delete('/api/team-auth/tasks/:id', async (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'member' || !session.memberId) {
      res.status(401).json({ error: 'Team member authentication required.' });
      return;
    }
    const id = String(req.params.id || '');
    const workspace = await getMemberWorkspace(session.memberId);
    const tasks = workspace.tasks.filter((t) => t.id !== id);
    if (tasks.length === workspace.tasks.length) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    await saveMemberTasks(session.memberId, tasks);
    res.json({ tasks });
  });

  app.post('/api/team-auth/reports', async (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'member' || !session.memberId) {
      res.status(401).json({ error: 'Team member authentication required.' });
      return;
    }
    const body = getBody(req);
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
    const summary = typeof body.summary === 'string' ? body.summary.trim().slice(0, 1500) : '';
    const rawHours = Number(body.hoursWorked);
    const hoursWorked =
      Number.isFinite(rawHours) && rawHours > 0 && rawHours <= 24
        ? Math.round(rawHours * 10) / 10
        : undefined;
    const deliverableUrl = sanitizeOptionalHttpUrl(body.deliverableUrl);

    if (title.length < 3) {
      res.status(400).json({ error: 'Report title must be at least 3 characters.' });
      return;
    }
    if (summary.length < 10) {
      res.status(400).json({ error: 'Report summary must be at least 10 characters.' });
      return;
    }
    if (typeof body.deliverableUrl === 'string' && body.deliverableUrl.trim() && !deliverableUrl) {
      res.status(400).json({ error: 'Deliverable link must start with https:// or http://.' });
      return;
    }

    const report: StoredMemberReport = {
      id: `rep-${crypto.randomBytes(5).toString('hex')}`,
      memberId: session.memberId,
      title,
      summary,
      hoursWorked,
      deliverableUrl,
      createdAt: new Date().toISOString(),
    };

    const workspace = await getMemberWorkspace(session.memberId);
    const reports = [report, ...workspace.reports];
    await saveMemberReports(session.memberId, reports);
    res.status(201).json({ report, reports });
  });

  app.delete('/api/team-auth/reports/:id', async (req: Request, res: Response) => {
    const session = getSessionFromRequest(req);
    if (!session || session.role !== 'member' || !session.memberId) {
      res.status(401).json({ error: 'Team member authentication required.' });
      return;
    }
    const id = String(req.params.id || '');
    const workspace = await getMemberWorkspace(session.memberId);
    const reports = workspace.reports.filter((r) => r.id !== id);
    if (reports.length === workspace.reports.length) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    await saveMemberReports(session.memberId, reports);
    res.json({ reports });
  });

  // ---------------------------------------------------------------------------
  // Team Roster CRUD
  // ---------------------------------------------------------------------------

  app.get('/api/team', async (_req: Request, res: Response) => {
    const members = await listVisibleTeamMembers();
    res.json({ members });
  });

  app.post('/api/team', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const parsed = sanitizeTeamPayload(getBody(req));
    if (parsed.error || !parsed.member) {
      res.status(400).json({ error: parsed.error || 'Invalid team member data.' });
      return;
    }
    const result = await createTeamMemberRecord(parsed.member);
    if (result.error) {
      res.status(500).json({ error: result.error });
      return;
    }
    res.status(201).json({
      member: result.member,
      members: result.members,
      visibleMembers: result.visibleMembers,
    });
  });

  app.put('/api/team/reorder', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const body = getBody(req);
    const orderedIds = Array.isArray(body.orderedIds)
      ? body.orderedIds.filter((id: unknown): id is string => typeof id === 'string')
      : [];
    const result = await reorderTeamMemberRecords(orderedIds);
    if (result.error) {
      res.status(500).json({ error: result.error });
      return;
    }
    res.json({
      members: result.members,
      visibleMembers: result.visibleMembers,
    });
  });

  app.post('/api/team/reset', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const result = await resetTeamMemberRecords(DEFAULT_TEAM_MEMBERS);
    if (result.error) {
      res.status(500).json({ error: result.error });
      return;
    }
    res.json({
      members: result.members,
      visibleMembers: result.visibleMembers,
    });
  });

  app.put('/api/team/:id', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const id = String(req.params.id);
    const parsed = sanitizeTeamPayload(getBody(req), id);
    if (parsed.error || !parsed.member) {
      res.status(400).json({ error: parsed.error || 'Invalid team member data.' });
      return;
    }
    const result = await updateTeamMemberRecord(parsed.member);
    if (result.notFound) {
      res.status(404).json({ error: 'Team member not found.' });
      return;
    }
    if (result.error) {
      res.status(500).json({ error: result.error });
      return;
    }
    res.json({
      member: result.member,
      members: result.members,
      visibleMembers: result.visibleMembers,
    });
  });

  app.patch('/api/team/:id/visibility', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const id = String(req.params.id);
    const body = getBody(req);
    const result = await setTeamMemberVisibilityRecord(id, Boolean(body.isVisible));
    if (result.notFound) {
      res.status(404).json({ error: 'Team member not found.' });
      return;
    }
    if (result.error) {
      res.status(500).json({ error: result.error });
      return;
    }
    res.json({
      members: result.members,
      visibleMembers: result.visibleMembers,
    });
  });

  app.delete('/api/team/:id', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const id = String(req.params.id);
    const result = await deleteTeamMemberRecord(id);
    if (result.error) {
      res.status(500).json({ error: result.error });
      return;
    }
    revokeMemberSessions(id);
    res.json({
      members: result.members,
      visibleMembers: result.visibleMembers,
    });
  });

  // ---------------------------------------------------------------------------
  // Projects CRUD
  // ---------------------------------------------------------------------------

  app.get('/api/projects', async (_req: Request, res: Response) => {
    const projects = await listProjects();
    res.json({ projects });
  });

  app.post('/api/projects', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const parsed = sanitizeProjectPayload(getBody(req));
    if (parsed.error || !parsed.project) {
      res.status(400).json({ error: parsed.error || 'Invalid project data.' });
      return;
    }
    const result = await createProjectRecord(parsed.project);
    if (result.error) {
      res.status(500).json({ error: result.error });
      return;
    }
    res.status(201).json({ project: result.project, projects: result.projects });
  });

  app.post('/api/projects/reset', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const result = await resetProjectRecords(DEFAULT_PROJECTS);
    if (result.error) {
      res.status(500).json({ error: result.error });
      return;
    }
    res.json({ projects: result.projects });
  });

  app.put('/api/projects/:id', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const id = String(req.params.id);
    const parsed = sanitizeProjectPayload(getBody(req), id);
    if (parsed.error || !parsed.project) {
      res.status(400).json({ error: parsed.error || 'Invalid project data.' });
      return;
    }
    const result = await updateProjectRecord(parsed.project);
    if (result.notFound) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    if (result.error) {
      res.status(500).json({ error: result.error });
      return;
    }
    res.json({ project: result.project, projects: result.projects });
  });

  app.delete('/api/projects/:id', async (req: Request, res: Response) => {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const id = String(req.params.id);
    const result = await deleteProjectRecord(id);
    if (result.error) {
      res.status(500).json({ error: result.error });
      return;
    }
    res.json({ projects: result.projects });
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

      await saveInquiryRecord(inquiry);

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

  app.post('/api/remove-bg', async (req: Request, res: Response) => {
    if (!verifySameOriginAndHeader(req)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }

    const body = getBody(req);
    const parsed = parseImageDataUrl(body.imageDataUrl);
    if (!parsed) {
      res.status(400).json({ error: 'Provide a valid PNG, JPG, or WEBP image under 4 MB.' });
      return;
    }

    try {
      const result = await isolateSubjectOnChromaGreen(parsed);
      res.json({
        ok: true,
        imageDataUrl: result.imageDataUrl,
        mimeType: result.mimeType,
        mode: result.mode,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Background removal failed.';
      if (message === 'GEMINI_NOT_CONFIGURED') {
        res.status(503).json({ error: 'Background removal service is not configured on this server.' });
        return;
      }
      res.status(502).json({ error: 'Could not remove background automatically. Please try again.' });
    }
  });

  // Ensure unmatched or errored /api/* routes always return JSON (never SPA HTML)
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const e = err as { status?: number; type?: string; message?: string };
    if (e?.type === 'entity.too.large' || e?.status === 413) {
      res.status(413).json({ error: 'Request payload is too large. Reduce file sizes and try again.' });
      return;
    }
    if (e instanceof SyntaxError || e?.status === 400) {
      res.status(400).json({ error: 'Invalid JSON request payload.' });
      return;
    }
    const status = typeof e?.status === 'number' && e.status >= 400 && e.status < 600 ? e.status : 500;
    res.status(status).json({ error: status === 500 ? 'Internal server error.' : e?.message || 'Request failed.' });
  });
}

export function createApiApp(): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));
  registerApiRoutes(app);
  return app;
}
