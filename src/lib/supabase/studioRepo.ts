import type {
  StoredBiometricDevice,
  StoredInquiry,
  StoredMemberReport,
  StoredMemberTask,
  StoredProject,
  StoredTeamAccount,
  StoredTeamApplication,
  StoredTeamMember,
} from '../studioStore.ts';
import { getVisibleTeam, readStore, writeStore } from '../studioStore.ts';
import { getSupabaseServerClient, hasSupabaseAdminKey } from './server.ts';

interface ProjectRow {
  id: string;
  title: string;
  category: string;
  thumbnail: string;
  description: string;
  overview: string;
  highlights?: string[] | null;
  tech_stack?: string[] | null;
  live_demo_url?: string | null;
  year?: string | null;
  badge_tag?: string | null;
  price_tag?: string | null;
  preview_headline: string;
  preview_subheadline: string;
  is_sample?: boolean | null;
  sort_order?: number | null;
}

interface TeamMemberRow {
  id: string;
  full_name: string;
  job_title: string;
  specialty?: string | null;
  bio: string;
  skills?: string[] | null;
  photo_url?: string | null;
  linkedin_url?: string | null;
  github_url?: string | null;
  portfolio_url?: string | null;
  secondary_url?: string | null;
  secondary_type?: 'github' | 'portfolio' | null;
  is_featured?: boolean | null;
  is_visible?: boolean | null;
  sort_order?: number | null;
}

interface TeamAccountRow {
  id: string;
  email: string;
  password_hash: string;
  member_id: string;
  full_name: string;
  job_title: string;
  created_at: string;
}

interface InquiryRow {
  id: string;
  order_code: string;
  name: string;
  email: string;
  whatsapp: string;
  business_name: string;
  project_type: string;
  budget: string;
  description: string;
  selected_scopes?: string[] | null;
  created_at: string;
}

interface TeamApplicationRow {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  job_title: string;
  specialty?: string | null;
  skills?: string[] | null;
  bio: string;
  portfolio_url: string;
  photo_url: string;
  cv_file_name: string;
  cv_mime_type: string;
  cv_size_bytes: number;
  cv_data_url: string;
  password_hash?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  admin_note?: string | null;
  approved_member_id?: string | null;
  created_at: string;
  reviewed_at?: string | null;
}

interface BiometricDeviceRow {
  id: string;
  token_hash: string;
  role: 'admin' | 'member';
  account_id?: string | null;
  member_id?: string | null;
  account_label: string;
  created_at: string;
  expires_at: string;
}

const READ_CACHE_TTL_MS = 3_000;
let projectsCache: { expiresAt: number; data: StoredProject[]; source: 'supabase' | 'local-store' } | null = null;
let teamAllCache: { expiresAt: number; data: StoredTeamMember[]; source: 'supabase' | 'local-store' } | null = null;

export function invalidatePublicContentCache(): void {
  projectsCache = null;
  teamAllCache = null;
}

function projectRowToModel(row: ProjectRow): StoredProject {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    thumbnail: row.thumbnail,
    description: row.description,
    overview: row.overview,
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    techStack: Array.isArray(row.tech_stack) ? row.tech_stack : [],
    liveDemoUrl: row.live_demo_url || undefined,
    year: row.year || undefined,
    badgeTag: row.badge_tag || undefined,
    priceTag: row.price_tag || undefined,
    previewHeadline: row.preview_headline,
    previewSubheadline: row.preview_subheadline,
    isSample: Boolean(row.is_sample),
  };
}

function projectModelToRow(project: StoredProject, sortOrder: number): ProjectRow {
  return {
    id: project.id,
    title: project.title,
    category: project.category,
    thumbnail: project.thumbnail,
    description: project.description,
    overview: project.overview,
    highlights: project.highlights || [],
    tech_stack: project.techStack || [],
    live_demo_url: project.liveDemoUrl || null,
    year: project.year || null,
    badge_tag: project.badgeTag || null,
    price_tag: project.priceTag || null,
    preview_headline: project.previewHeadline || project.title,
    preview_subheadline: project.previewSubheadline || project.description,
    is_sample: Boolean(project.isSample),
    sort_order: sortOrder,
  };
}

function memberRowToModel(row: TeamMemberRow): StoredTeamMember {
  return {
    id: row.id,
    fullName: row.full_name,
    jobTitle: row.job_title,
    specialty: row.specialty || undefined,
    bio: row.bio,
    skills: Array.isArray(row.skills) ? row.skills : [],
    photoUrl: row.photo_url || undefined,
    linkedinUrl: row.linkedin_url || undefined,
    githubUrl: row.github_url || undefined,
    portfolioUrl: row.portfolio_url || undefined,
    secondaryUrl: row.secondary_url || undefined,
    secondaryType: row.secondary_type === 'portfolio' ? 'portfolio' : row.secondary_type === 'github' ? 'github' : undefined,
    isFeatured: Boolean(row.is_featured),
    isVisible: row.is_visible !== false,
  };
}

function memberModelToRow(member: StoredTeamMember, sortOrder: number): TeamMemberRow {
  return {
    id: member.id,
    full_name: member.fullName,
    job_title: member.jobTitle,
    specialty: member.specialty || null,
    bio: member.bio,
    skills: member.skills || [],
    photo_url: member.photoUrl || null,
    linkedin_url: member.linkedinUrl || null,
    github_url: member.githubUrl || null,
    portfolio_url: member.portfolioUrl || null,
    secondary_url: member.secondaryUrl || null,
    secondary_type: member.secondaryType || null,
    is_featured: Boolean(member.isFeatured),
    is_visible: member.isVisible !== false,
    sort_order: sortOrder,
  };
}

function accountRowToModel(row: TeamAccountRow): StoredTeamAccount {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    memberId: row.member_id,
    fullName: row.full_name,
    jobTitle: row.job_title,
    createdAt: row.created_at,
  };
}

function inquiryRowToModel(row: InquiryRow): StoredInquiry {
  return {
    id: row.id,
    orderCode: row.order_code,
    name: row.name,
    email: row.email,
    whatsapp: row.whatsapp,
    businessName: row.business_name,
    projectType: row.project_type,
    budget: row.budget,
    description: row.description,
    selectedScopes: Array.isArray(row.selected_scopes) ? row.selected_scopes : [],
    createdAt: row.created_at,
  };
}

function appRowToModel(row: TeamApplicationRow): StoredTeamApplication {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    jobTitle: row.job_title,
    specialty: row.specialty || undefined,
    skills: Array.isArray(row.skills) ? row.skills : [],
    bio: row.bio,
    portfolioUrl: row.portfolio_url,
    photoUrl: row.photo_url,
    cvFileName: row.cv_file_name,
    cvMimeType: row.cv_mime_type,
    cvSizeBytes: row.cv_size_bytes,
    cvDataUrl: row.cv_data_url,
    passwordHash: row.password_hash || undefined,
    status: row.status,
    adminNote: row.admin_note || undefined,
    approvedMemberId: row.approved_member_id || undefined,
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at || undefined,
  };
}

function appModelToRow(app: StoredTeamApplication): TeamApplicationRow {
  return {
    id: app.id,
    full_name: app.fullName,
    email: app.email,
    phone: app.phone,
    job_title: app.jobTitle,
    specialty: app.specialty || null,
    skills: app.skills || [],
    bio: app.bio,
    portfolio_url: app.portfolioUrl,
    photo_url: app.photoUrl,
    cv_file_name: app.cvFileName,
    cv_mime_type: app.cvMimeType,
    cv_size_bytes: app.cvSizeBytes,
    cv_data_url: app.cvDataUrl,
    password_hash: app.passwordHash || null,
    status: app.status,
    admin_note: app.adminNote || null,
    approved_member_id: app.approvedMemberId || null,
    created_at: app.createdAt,
    reviewed_at: app.reviewedAt || null,
  };
}

export function getActiveStorageMode(): 'supabase' | 'local-store' {
  return getSupabaseServerClient() ? 'supabase' : 'local-store';
}

// -----------------------------------------------------------------------------
// Projects (Supabase primary, local mirror fallback)
// -----------------------------------------------------------------------------

export async function listProjects(options?: { bypassCache?: boolean }): Promise<StoredProject[]> {
  const now = Date.now();
  if (!options?.bypassCache && projectsCache && projectsCache.expiresAt > now) {
    return projectsCache.data;
  }

  const client = getSupabaseServerClient();
  if (client) {
    try {
      const { data, error } = await client
        .from('projects')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });

      if (!error && Array.isArray(data)) {
        const mapped = (data as ProjectRow[]).map(projectRowToModel);
        projectsCache = { expiresAt: now + READ_CACHE_TTL_MS, data: mapped, source: 'supabase' };
        return mapped;
      }
    } catch {
      // Fall back to local store if Supabase read fails temporarily
    }
  }

  const store = readStore();
  projectsCache = { expiresAt: now + READ_CACHE_TTL_MS, data: store.projects, source: 'local-store' };
  return store.projects;
}

export async function createProjectRecord(project: StoredProject): Promise<{
  project: StoredProject;
  projects: StoredProject[];
  error?: string;
}> {
  const current = await listProjects({ bypassCache: true });
  const sortOrder = current.length;

  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    const { error } = await client.from('projects').upsert(projectModelToRow(project, sortOrder), {
      onConflict: 'id',
    });
    if (error) {
      return { project, projects: current, error: error.message };
    }
  }

  const store = readStore();
  const nextLocal = [...store.projects.filter((p) => p.id !== project.id), project];
  store.projects = nextLocal;
  writeStore(store);

  invalidatePublicContentCache();
  const updated = await listProjects({ bypassCache: true });
  return { project, projects: updated };
}

export async function updateProjectRecord(project: StoredProject): Promise<{
  project: StoredProject;
  projects: StoredProject[];
  notFound?: boolean;
  error?: string;
}> {
  const current = await listProjects({ bypassCache: true });
  const idx = current.findIndex((p) => p.id === project.id);
  if (idx === -1) {
    return { project, projects: current, notFound: true };
  }

  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    const { error } = await client.from('projects').upsert(projectModelToRow(project, idx), {
      onConflict: 'id',
    });
    if (error) {
      return { project, projects: current, error: error.message };
    }
  }

  const store = readStore();
  const localIdx = store.projects.findIndex((p) => p.id === project.id);
  if (localIdx !== -1) store.projects[localIdx] = project;
  else store.projects.push(project);
  writeStore(store);

  invalidatePublicContentCache();
  const updated = await listProjects({ bypassCache: true });
  return { project, projects: updated };
}

export async function deleteProjectRecord(id: string): Promise<{
  projects: StoredProject[];
  error?: string;
}> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    const { error } = await client.from('projects').delete().eq('id', id);
    if (error) {
      return { projects: await listProjects({ bypassCache: true }), error: error.message };
    }
  }

  const store = readStore();
  store.projects = store.projects.filter((p) => p.id !== id);
  writeStore(store);

  invalidatePublicContentCache();
  return { projects: await listProjects({ bypassCache: true }) };
}

export async function resetProjectRecords(defaults: StoredProject[]): Promise<{
  projects: StoredProject[];
  error?: string;
}> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    const rows = defaults.map((p, idx) => projectModelToRow(p, idx));
    const { error: upsertErr } = await client.from('projects').upsert(rows, { onConflict: 'id' });
    if (upsertErr) {
      return { projects: await listProjects({ bypassCache: true }), error: upsertErr.message };
    }
    const keepIds = new Set(defaults.map((d) => d.id));
    const existing = await listProjects({ bypassCache: true });
    const removeIds = existing.filter((p) => !keepIds.has(p.id)).map((p) => p.id);
    if (removeIds.length > 0) {
      await client.from('projects').delete().in('id', removeIds);
    }
  }

  const store = readStore();
  store.projects = structuredClone(defaults);
  writeStore(store);

  invalidatePublicContentCache();
  return { projects: await listProjects({ bypassCache: true }) };
}

// -----------------------------------------------------------------------------
// Team Members (Supabase primary, local mirror fallback)
// -----------------------------------------------------------------------------

export async function listAllTeamMembers(options?: { bypassCache?: boolean }): Promise<StoredTeamMember[]> {
  const now = Date.now();
  if (!options?.bypassCache && teamAllCache && teamAllCache.expiresAt > now) {
    return teamAllCache.data;
  }

  const client = getSupabaseServerClient();
  if (client) {
    try {
      const { data, error } = await client
        .from('team_members')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });

      if (!error && Array.isArray(data)) {
        const mapped = (data as TeamMemberRow[]).map(memberRowToModel);
        teamAllCache = { expiresAt: now + READ_CACHE_TTL_MS, data: mapped, source: 'supabase' };
        return mapped;
      }
    } catch {
      // Fall back to local store if Supabase read fails temporarily
    }
  }

  const store = readStore();
  teamAllCache = { expiresAt: now + READ_CACHE_TTL_MS, data: store.teamMembers, source: 'local-store' };
  return store.teamMembers;
}

export async function listVisibleTeamMembers(options?: { bypassCache?: boolean }): Promise<StoredTeamMember[]> {
  const all = await listAllTeamMembers(options);
  return getVisibleTeam(all);
}

export async function createTeamMemberRecord(member: StoredTeamMember): Promise<{
  member: StoredTeamMember;
  members: StoredTeamMember[];
  visibleMembers: StoredTeamMember[];
  error?: string;
}> {
  const current = await listAllTeamMembers({ bypassCache: true });
  const sortOrder = current.length;

  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    const { error } = await client.from('team_members').upsert(memberModelToRow(member, sortOrder), {
      onConflict: 'id',
    });
    if (error) {
      return { member, members: current, visibleMembers: getVisibleTeam(current), error: error.message };
    }
  }

  const store = readStore();
  store.teamMembers = [...store.teamMembers.filter((m) => m.id !== member.id), member];
  writeStore(store);

  invalidatePublicContentCache();
  const updated = await listAllTeamMembers({ bypassCache: true });
  return { member, members: updated, visibleMembers: getVisibleTeam(updated) };
}

export async function updateTeamMemberRecord(member: StoredTeamMember): Promise<{
  member: StoredTeamMember;
  members: StoredTeamMember[];
  visibleMembers: StoredTeamMember[];
  notFound?: boolean;
  error?: string;
}> {
  const current = await listAllTeamMembers({ bypassCache: true });
  const idx = current.findIndex((m) => m.id === member.id);
  if (idx === -1) {
    return { member, members: current, visibleMembers: getVisibleTeam(current), notFound: true };
  }

  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    const { error } = await client.from('team_members').upsert(memberModelToRow(member, idx), {
      onConflict: 'id',
    });
    if (error) {
      return { member, members: current, visibleMembers: getVisibleTeam(current), error: error.message };
    }
    await client
      .from('team_accounts')
      .update({ full_name: member.fullName, job_title: member.jobTitle })
      .eq('member_id', member.id);
  }

  const store = readStore();
  const localIdx = store.teamMembers.findIndex((m) => m.id === member.id);
  if (localIdx !== -1) store.teamMembers[localIdx] = member;
  else store.teamMembers.push(member);
  if (store.teamAccounts) {
    store.teamAccounts = store.teamAccounts.map((acc) =>
      acc.memberId === member.id ? { ...acc, fullName: member.fullName, jobTitle: member.jobTitle } : acc
    );
  }
  writeStore(store);

  invalidatePublicContentCache();
  const updated = await listAllTeamMembers({ bypassCache: true });
  return { member, members: updated, visibleMembers: getVisibleTeam(updated) };
}

export async function setTeamMemberVisibilityRecord(
  id: string,
  isVisible: boolean
): Promise<{
  members: StoredTeamMember[];
  visibleMembers: StoredTeamMember[];
  notFound?: boolean;
  error?: string;
}> {
  const current = await listAllTeamMembers({ bypassCache: true });
  const target = current.find((m) => m.id === id);
  if (!target) {
    return { members: current, visibleMembers: getVisibleTeam(current), notFound: true };
  }

  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    const { error } = await client.from('team_members').update({ is_visible: isVisible }).eq('id', id);
    if (error) {
      return { members: current, visibleMembers: getVisibleTeam(current), error: error.message };
    }
  }

  const store = readStore();
  const localMember = store.teamMembers.find((m) => m.id === id);
  if (localMember) {
    localMember.isVisible = isVisible;
    writeStore(store);
  }

  invalidatePublicContentCache();
  const updated = await listAllTeamMembers({ bypassCache: true });
  return { members: updated, visibleMembers: getVisibleTeam(updated) };
}

export async function reorderTeamMemberRecords(orderedIds: string[]): Promise<{
  members: StoredTeamMember[];
  visibleMembers: StoredTeamMember[];
  error?: string;
}> {
  const current = await listAllTeamMembers({ bypassCache: true });
  const byId = new Map(current.map((m) => [m.id, m]));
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

  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    const rows = reordered.map((m, idx) => memberModelToRow(m, idx));
    const { error } = await client.from('team_members').upsert(rows, { onConflict: 'id' });
    if (error) {
      return { members: current, visibleMembers: getVisibleTeam(current), error: error.message };
    }
  }

  const store = readStore();
  store.teamMembers = reordered;
  writeStore(store);

  invalidatePublicContentCache();
  const updated = await listAllTeamMembers({ bypassCache: true });
  return { members: updated, visibleMembers: getVisibleTeam(updated) };
}

export async function deleteTeamMemberRecord(id: string): Promise<{
  members: StoredTeamMember[];
  visibleMembers: StoredTeamMember[];
  error?: string;
}> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    const { error } = await client.from('team_members').delete().eq('id', id);
    if (error) {
      const current = await listAllTeamMembers({ bypassCache: true });
      return { members: current, visibleMembers: getVisibleTeam(current), error: error.message };
    }
  }

  const store = readStore();
  store.teamMembers = store.teamMembers.filter((m) => m.id !== id);
  store.teamAccounts = (store.teamAccounts || []).filter((acc) => acc.memberId !== id);
  store.biometricDevices = (store.biometricDevices || []).filter((dev) => dev.memberId !== id);
  writeStore(store);

  invalidatePublicContentCache();
  const updated = await listAllTeamMembers({ bypassCache: true });
  return { members: updated, visibleMembers: getVisibleTeam(updated) };
}

export async function resetTeamMemberRecords(defaults: StoredTeamMember[]): Promise<{
  members: StoredTeamMember[];
  visibleMembers: StoredTeamMember[];
  error?: string;
}> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    const rows = defaults.map((m, idx) => memberModelToRow(m, idx));
    const { error } = await client.from('team_members').upsert(rows, { onConflict: 'id' });
    if (error) {
      const current = await listAllTeamMembers({ bypassCache: true });
      return { members: current, visibleMembers: getVisibleTeam(current), error: error.message };
    }
    const keepIds = new Set(defaults.map((d) => d.id));
    const existing = await listAllTeamMembers({ bypassCache: true });
    const removeIds = existing.filter((m) => !keepIds.has(m.id)).map((m) => m.id);
    if (removeIds.length > 0) {
      await client.from('team_members').delete().in('id', removeIds);
    }
  }

  const store = readStore();
  store.teamMembers = structuredClone(defaults);
  writeStore(store);

  invalidatePublicContentCache();
  const updated = await listAllTeamMembers({ bypassCache: true });
  return { members: updated, visibleMembers: getVisibleTeam(updated) };
}

// -----------------------------------------------------------------------------
// Team Accounts
// -----------------------------------------------------------------------------

export async function listTeamAccounts(): Promise<StoredTeamAccount[]> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    try {
      const { data, error } = await client.from('team_accounts').select('*');
      if (!error && Array.isArray(data)) {
        return (data as TeamAccountRow[]).map(accountRowToModel);
      }
    } catch {
      // Fallback to local store
    }
  }
  return readStore().teamAccounts || [];
}

export async function findTeamAccountByEmailAsync(email: string): Promise<StoredTeamAccount | undefined> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return undefined;
  const accounts = await listTeamAccounts();
  return accounts.find((a) => a.email.toLowerCase() === normalized);
}

export async function saveTeamAccountRecord(account: StoredTeamAccount): Promise<{ error?: string }> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    const { error } = await client.from('team_accounts').upsert(
      {
        id: account.id,
        email: account.email,
        password_hash: account.passwordHash,
        member_id: account.memberId,
        full_name: account.fullName,
        job_title: account.jobTitle,
        created_at: account.createdAt,
      },
      { onConflict: 'id' }
    );
    if (error) return { error: error.message };
  }

  const store = readStore();
  store.teamAccounts = [
    ...(store.teamAccounts || []).filter((a) => a.id !== account.id && a.email.toLowerCase() !== account.email.toLowerCase()),
    account,
  ];
  writeStore(store);
  return {};
}

// -----------------------------------------------------------------------------
// Inquiries
// -----------------------------------------------------------------------------

export async function listInquiries(): Promise<StoredInquiry[]> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    try {
      const { data, error } = await client
        .from('inquiries')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        return (data as InquiryRow[]).map(inquiryRowToModel);
      }
    } catch {
      // Fallback to local store
    }
  }
  return [...readStore().inquiries].reverse();
}

export async function saveInquiryRecord(inquiry: StoredInquiry): Promise<void> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    try {
      await client.from('inquiries').insert({
        id: inquiry.id,
        order_code: inquiry.orderCode,
        name: inquiry.name,
        email: inquiry.email,
        whatsapp: inquiry.whatsapp,
        business_name: inquiry.businessName,
        project_type: inquiry.projectType,
        budget: inquiry.budget,
        description: inquiry.description,
        selected_scopes: inquiry.selectedScopes || [],
        created_at: inquiry.createdAt,
      });
    } catch {
      // Still persisted locally below
    }
  }

  const store = readStore();
  store.inquiries.push(inquiry);
  writeStore(store);
}

// -----------------------------------------------------------------------------
// Team Applications (falls back cleanly to local store if table missing yet)
// -----------------------------------------------------------------------------

export async function listTeamApplications(): Promise<StoredTeamApplication[]> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    try {
      const { data, error } = await client
        .from('team_applications')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        return (data as TeamApplicationRow[]).map(appRowToModel);
      }
    } catch {
      // Fall back to local store (e.g. table not yet created)
    }
  }
  return (readStore().teamApplications || [])
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveTeamApplicationRecord(app: StoredTeamApplication): Promise<void> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    try {
      await client.from('team_applications').upsert(appModelToRow(app), { onConflict: 'id' });
    } catch {
      // Fall back to local store if table isn't created yet
    }
  }

  const store = readStore();
  store.teamApplications = [
    app,
    ...(store.teamApplications || []).filter((existing) => existing.id !== app.id),
  ];
  writeStore(store);
}

export async function deleteTeamApplicationRecord(id: string): Promise<boolean> {
  let deleted = false;
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    try {
      const { data, error } = await client.from('team_applications').delete().eq('id', id).select('id');
      if (!error && Array.isArray(data) && data.length > 0) deleted = true;
    } catch {
      // Ignore if table not yet created
    }
  }

  const store = readStore();
  const prevLen = (store.teamApplications || []).length;
  store.teamApplications = (store.teamApplications || []).filter((a) => a.id !== id);
  if (store.teamApplications.length !== prevLen) {
    deleted = true;
    writeStore(store);
  }
  return deleted;
}

// -----------------------------------------------------------------------------
// Studio Settings (admin passcode hash fallback) & Biometric Devices
// -----------------------------------------------------------------------------

export async function getAdminPasscodeHash(): Promise<string | null> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    try {
      const { data, error } = await client
        .from('studio_settings')
        .select('value')
        .eq('key', 'admin_passcode_hash')
        .maybeSingle();
      if (!error && data && typeof data.value === 'string' && data.value.trim()) {
        return data.value.trim();
      }
    } catch {
      // Fall back to local store
    }
  }
  return readStore().adminPasscodeHash;
}

export async function saveAdminPasscodeHash(hash: string): Promise<void> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    try {
      await client.from('studio_settings').upsert(
        {
          key: 'admin_passcode_hash',
          value: hash,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );
    } catch {
      // Mirror locally below
    }
  }
  const store = readStore();
  store.adminPasscodeHash = hash;
  writeStore(store);
}

export async function listBiometricDevices(): Promise<StoredBiometricDevice[]> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    try {
      const { data, error } = await client.from('biometric_devices').select('*');
      if (!error && Array.isArray(data)) {
        return (data as BiometricDeviceRow[]).map((row) => ({
          id: row.id,
          tokenHash: row.token_hash,
          role: row.role === 'member' ? 'member' : 'admin',
          accountId: row.account_id || undefined,
          memberId: row.member_id || undefined,
          accountLabel: row.account_label,
          createdAt: row.created_at,
          expiresAt: new Date(row.expires_at).getTime(),
        }));
      }
    } catch {
      // Fall back to local store
    }
  }
  return readStore().biometricDevices || [];
}

export async function saveBiometricDeviceRecord(device: StoredBiometricDevice): Promise<void> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    try {
      await client.from('biometric_devices').upsert(
        {
          id: device.id,
          token_hash: device.tokenHash,
          role: device.role === 'member' ? 'member' : 'admin',
          account_id: device.accountId || null,
          member_id: device.memberId || null,
          account_label: device.accountLabel,
          created_at: device.createdAt,
          expires_at: new Date(device.expiresAt).toISOString(),
        },
        { onConflict: 'id' }
      );
    } catch {
      // Mirror locally below
    }
  }
}

export async function deleteBiometricDeviceByHash(tokenHash: string): Promise<void> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    try {
      await client.from('biometric_devices').delete().eq('token_hash', tokenHash);
    } catch {
      // Ignore transient error
    }
  }
}

// -----------------------------------------------------------------------------
// Member Personal Dashboard Workspace (stored in existing studio_settings table)
// -----------------------------------------------------------------------------

async function getStudioSettingValue(key: string): Promise<string | null> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    try {
      const { data, error } = await client
        .from('studio_settings')
        .select('value')
        .eq('key', key)
        .maybeSingle();
      if (!error && data && typeof data.value === 'string') {
        return data.value;
      }
    } catch {
      // Fall back to local store
    }
  }
  return null;
}

async function saveStudioSettingValue(key: string, value: string): Promise<void> {
  const client = getSupabaseServerClient();
  if (client && hasSupabaseAdminKey()) {
    try {
      await client.from('studio_settings').upsert(
        {
          key,
          value,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );
    } catch {
      // Mirror locally below
    }
  }
}

export async function getMemberWorkspace(memberId: string): Promise<{
  tasks: StoredMemberTask[];
  reports: StoredMemberReport[];
}> {
  const [tasksRaw, reportsRaw] = await Promise.all([
    getStudioSettingValue(`member_tasks:${memberId}`),
    getStudioSettingValue(`member_reports:${memberId}`),
  ]);

  const localEntry = readStore().memberWorkspace?.[memberId];

  let tasks: StoredMemberTask[] = localEntry?.tasks || [];
  if (tasksRaw) {
    try {
      const parsed = JSON.parse(tasksRaw);
      if (Array.isArray(parsed)) tasks = parsed as StoredMemberTask[];
    } catch {
      // keep local fallback
    }
  }

  let reports: StoredMemberReport[] = localEntry?.reports || [];
  if (reportsRaw) {
    try {
      const parsed = JSON.parse(reportsRaw);
      if (Array.isArray(parsed)) reports = parsed as StoredMemberReport[];
    } catch {
      // keep local fallback
    }
  }

  return { tasks, reports };
}

export async function saveMemberTasks(memberId: string, tasks: StoredMemberTask[]): Promise<void> {
  const trimmed = tasks.slice(0, 100);
  await saveStudioSettingValue(`member_tasks:${memberId}`, JSON.stringify(trimmed));
  const store = readStore();
  if (!store.memberWorkspace) store.memberWorkspace = {};
  const existing = store.memberWorkspace[memberId] || { tasks: [], reports: [] };
  store.memberWorkspace[memberId] = { ...existing, tasks: trimmed };
  writeStore(store);
}

export async function saveMemberReports(memberId: string, reports: StoredMemberReport[]): Promise<void> {
  const trimmed = reports.slice(0, 100);
  await saveStudioSettingValue(`member_reports:${memberId}`, JSON.stringify(trimmed));
  const store = readStore();
  if (!store.memberWorkspace) store.memberWorkspace = {};
  const existing = store.memberWorkspace[memberId] || { tasks: [], reports: [] };
  store.memberWorkspace[memberId] = { ...existing, reports: trimmed };
  writeStore(store);
}

