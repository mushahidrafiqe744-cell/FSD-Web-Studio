import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface HeaderRequest {
  headers: Record<string, string | string[] | undefined>;
}

function getRequestHeader(req: HeaderRequest, name: string): string | null {
  const raw = req.headers[name.toLowerCase()];
  if (typeof raw === 'string') return raw;
  if (Array.isArray(raw)) return raw[0] ?? null;
  return null;
}

export interface StoredProject {
  id: string;
  title: string;
  category: string;
  thumbnail: string;
  description: string;
  overview: string;
  highlights: string[];
  techStack: string[];
  liveDemoUrl?: string;
  year?: string;
  badgeTag?: string;
  priceTag?: string;
  previewHeadline: string;
  previewSubheadline: string;
  isSample?: boolean;
}

export interface StoredTeamMember {
  id: string;
  fullName: string;
  jobTitle: string;
  specialty?: string;
  bio: string;
  skills?: string[];
  photoUrl?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  secondaryUrl?: string;
  secondaryType?: 'github' | 'portfolio';
  isFeatured?: boolean;
  isVisible?: boolean;
}

export interface StoredInquiry {
  id: string;
  orderCode: string;
  name: string;
  email: string;
  whatsapp: string;
  businessName: string;
  projectType: string;
  budget: string;
  description: string;
  selectedScopes: string[];
  createdAt: string;
}

export interface StoredBiometricDevice {
  id: string;
  tokenHash: string;
  role?: 'admin' | 'member';
  accountId?: string;
  memberId?: string;
  accountLabel: string;
  createdAt: string;
  expiresAt: number;
}

export interface StoredTeamAccount {
  id: string;
  email: string;
  passwordHash: string;
  memberId: string;
  fullName: string;
  jobTitle: string;
  createdAt: string;
}

export interface SessionInfo {
  role: 'admin' | 'member';
  accountId?: string;
  memberId?: string;
  email?: string;
  fullName: string;
  jobTitle?: string;
  expiresAt: number;
}

export interface StoredTeamApplication {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  jobTitle: string;
  specialty?: string;
  skills: string[];
  bio: string;
  portfolioUrl: string;
  photoUrl: string;
  cvFileName: string;
  cvMimeType: string;
  cvSizeBytes: number;
  cvDataUrl: string;
  passwordHash?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  approvedMemberId?: string;
  createdAt: string;
  reviewedAt?: string;
}

export interface StoredMemberTask {
  id: string;
  memberId: string;
  title: string;
  priority: 'low' | 'medium' | 'high';
  status: 'todo' | 'in-progress' | 'done';
  createdAt: string;
  updatedAt: string;
}

export interface StoredMemberReport {
  id: string;
  memberId: string;
  title: string;
  summary: string;
  hoursWorked?: number;
  deliverableUrl?: string;
  createdAt: string;
}

export interface StudioStore {
  storeVersion?: number;
  projects: StoredProject[];
  teamMembers: StoredTeamMember[];
  teamAccounts?: StoredTeamAccount[];
  teamApplications?: StoredTeamApplication[];
  inquiries: StoredInquiry[];
  adminPasscodeHash: string | null;
  biometricDevices?: StoredBiometricDevice[];
  memberWorkspace?: Record<
    string,
    {
      tasks: StoredMemberTask[];
      reports: StoredMemberReport[];
    }
  >;
}

const CURRENT_STORE_VERSION = 5;

export const DEFAULT_PROJECTS: StoredProject[] = [
  {
    id: 'al-quran-platform',
    title: 'Al-Quran – The Divine Guidance',
    category: 'Web Applications',
    thumbnail: '/assets/images/project_webapp_dashboard_1795607202327.jpg',
    description:
      'Modern digital Islamic platform and interactive Quran web application with surah navigation, translations, and clean typography.',
    overview:
      'An elegant digital portal offering access to the Noble Quran with verse-by-verse recitation, translations, and spiritual reflection tools in a tranquil interface.',
    highlights: [
      'Complete Surah & Ayah navigation and reading view',
      'Multi-language translation and audio recitation streaming',
      'Minimalist reverent typography and accessible UI',
    ],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Islamic Tech'],
    liveDemoUrl: 'https://al-quran-beryl.vercel.app/',
    year: '2024',
    badgeTag: 'Divine Guidance',
    priceTag: 'Web Application',
    previewHeadline: 'Al-Quran – The Divine Guidance and Wisdom.',
    previewSubheadline: 'Explore the holy text with crystal-clear typography and seamless navigation.',
    isSample: false,
  },
  {
    id: 'aqsa-ramzan-portfolio',
    title: 'Aqsa Ramzan — Graphic Designer Portfolio',
    category: 'Portfolio Websites',
    thumbnail: '/assets/images/project_portfolio_minimal_1795607202030.jpg',
    description:
      'Creative graphic designer & brand identity portfolio showcasing interactive case studies, client testimonials, and UI/UX work.',
    overview:
      'Official portfolio of Aqsa Ramzan featuring logo design, brand identity systems, social media campaigns, print collateral, and digital presentation design.',
    highlights: [
      'Curated design case studies and client reviews',
      'Custom logo marks, color theory, and visual brand kits',
      'Smooth responsive motion layout engineered with precision',
    ],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Brand & UI/UX'],
    liveDemoUrl: 'https://aqsa-ramzan-graphics-designer-portf-hazel.vercel.app/',
    year: '2024',
    badgeTag: 'Brand & UI/UX Studio',
    priceTag: 'Full Stack',
    previewHeadline: 'Designing brands that people remember.',
    previewSubheadline: 'Modern, clean, and memorable visual design and digital identities.',
    isSample: false,
  },
  {
    id: 'mba-academy-portal',
    title: 'MBA Academy — Tuition & Student Portal',
    category: 'Web Applications',
    thumbnail: '/assets/images/portfolio_fintech_platform_1795605205058.jpg',
    description:
      'All-in-one tuition academy management system with Supabase backend, student attendance tracking, fee records, and academic portals.',
    overview:
      'Engineered to streamline academic administration with real-time student and teacher portals, fee management, and structured curriculum tracking.',
    highlights: [
      'Dedicated student, parent, and faculty portals',
      'Supabase database integration for attendance and fee ledgers',
      'Responsive dashboard optimized for mobile and desktop use',
    ],
    techStack: ['React', 'TypeScript', 'Supabase', 'Tailwind CSS'],
    liveDemoUrl: 'https://mba-academy-6611-84sn.vercel.app/',
    year: '2024',
    badgeTag: 'EdTech Portal',
    priceTag: 'Academy System',
    previewHeadline: 'All-in-One Tuition Academy Management System.',
    previewSubheadline: 'Unified portals for students, educators, attendance, and fee administration.',
    isSample: false,
  },
  {
    id: 'aurelle-house-booking',
    title: 'Aurelle House — Marrakech Retreat',
    category: 'Business Websites',
    thumbnail: '/assets/images/about_studio_workspace_1795605206388.jpg',
    description:
      'Discover Aurelle House, a private retreat in the Marrakech Palmeraie. Thoughtful stays, exceptional dining, and a slower kind of luxury.',
    overview:
      'High-end hospitality and sanctuary reservation portal designed for exclusive villa bookings, curated culinary experiences, and tranquil escapes.',
    highlights: [
      'Seamless room & villa reservation and booking engine',
      'Immersive editorial imagery and architectural aesthetics',
      'Private dining, spa, and personalized concierge scheduling',
    ],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Hospitality'],
    liveDemoUrl: 'https://aurelle-house-booking.vercel.app/',
    year: '2024',
    badgeTag: 'Boutique Stays',
    priceTag: 'Luxury Booking',
    previewHeadline: 'A quieter kind of extraordinary.',
    previewSubheadline: 'Thoughtful stays, exceptional dining, and a slower kind of luxury.',
    isSample: false,
  },
  {
    id: 'quaid-day-tribute',
    title: '25 December — Quaid-e-Azam Day Tribute',
    category: 'Web Applications',
    thumbnail: '/assets/images/portfolio_corporate_enterprise_1795605205814.jpg',
    description:
      'A premium, cinematic digital museum & interactive tribute commemorating the birth anniversary and visionary legacy of Quaid-e-Azam Muhammad Ali Jinnah.',
    overview:
      'Cinematic archival tribute experience detailing the historic milestones, iconic speeches, rare photographs, and foundational values of the Father of the Nation.',
    highlights: [
      'Interactive historical timeline and archival speeches',
      'Cinematic audio-visual storytelling with rich typography',
      'Responsive high-performance digital museum layout',
    ],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Digital Museum'],
    liveDemoUrl: 'https://25-december-quaid-e-azam-day-tribut.vercel.app/',
    year: '2024',
    badgeTag: 'Cinematic Tribute',
    priceTag: 'Interactive Exhibit',
    previewHeadline: 'Commemorating the legacy of the Father of the Nation.',
    previewSubheadline: 'An interactive digital museum honoring Quaid-e-Azam Muhammad Ali Jinnah.',
    isSample: false,
  },
  {
    id: 'we-versity-platform',
    title: 'We-Versity Platform',
    category: 'Web Applications',
    thumbnail: '/assets/images/service_uiux_design_1795692310972.jpg',
    description:
      'Software house and digital web agency platform built for showcasing interactive services, course discovery, and agency projects.',
    overview:
      'Engineered with a clean React and Tailwind CSS architecture to deliver fast page loading, client onboarding workflows, and responsive digital workspaces.',
    highlights: [
      'Interactive agency showcase and client onboarding workflows',
      'Clean navigation and responsive multi-device layout',
      'Direct integration with modern web services',
    ],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Web App'],
    liveDemoUrl: 'https://we-versity.vercel.app',
    year: '2024',
    badgeTag: 'Agency Portal',
    priceTag: 'Live Vercel',
    previewHeadline: 'Empowering digital learning and modern web craft.',
    previewSubheadline: 'Explore structured capabilities and interactive client workspaces.',
    isSample: false,
  },
  {
    id: 'aura-experience',
    title: 'Aura Web Experience',
    category: 'E-Commerce',
    thumbnail: '/assets/images/portfolio_ecommerce_store_1795605205063.jpg',
    description:
      'Luxe e-commerce storefront and inventory platform featuring curated collections, visual storytelling, and minimalist UI design.',
    overview:
      'Created to showcase premium products and curated collections with refined typographic hierarchy, inventory tracking, and fluid motion interactions.',
    highlights: [
      'Luxe product catalog with live inventory management',
      'Smooth responsive design and fast page rendering',
      'Minimalist aesthetic engineered for brand impact',
    ],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Motion'],
    liveDemoUrl: 'https://aura-delta-khaki.vercel.app',
    year: '2024',
    badgeTag: 'Luxe Storefront',
    priceTag: 'E-Commerce',
    previewHeadline: 'Minimalist luxury storefront and inventory experience.',
    previewSubheadline: 'Immersive digital commerce engineered with precision.',
    isSample: false,
  },
  {
    id: 'apna-bazaar-storefront',
    title: 'Apna Bazaar Storefront',
    category: 'E-Commerce',
    thumbnail: '/assets/images/project_ecommerce_botanical_1795607200381.jpg',
    description:
      'Feature-rich e-commerce marketplace and reselling platform designed for effortless product discovery and fast checkout.',
    overview:
      'Built for high-volume retail browsing with category filtering, reselling tools, secure cart workflows, and responsive mobile shopping.',
    highlights: [
      'Extensive product catalog and category filtering',
      'Streamlined cart and mobile-ready checkout flow',
      'Optimized performance across all devices',
    ],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'E-Commerce'],
    liveDemoUrl: 'https://apna-bazaar-117vercelapp.vercel.app',
    year: '2024',
    badgeTag: 'Online Marketplace',
    priceTag: 'E-Commerce',
    previewHeadline: 'Your trusted online shopping and reselling destination.',
    previewSubheadline: 'Discover great products with instant search and smooth checkout.',
    isSample: false,
  },
  {
    id: 'raja-restaurant',
    title: 'Raja Restaurant',
    category: 'Business Websites',
    thumbnail: '/assets/images/portfolio_saas_landing_1795605206919.jpg',
    description:
      'Atmospheric culinary dining website showcasing gourmet menus, online reservation inquiries, and signature specialties.',
    overview:
      'Designed for a distinguished culinary destination to highlight food aesthetics, chef recommendations, and frictionless online table reservations.',
    highlights: [
      'Interactive digital dining menu with category tabs',
      'Direct table reservation and WhatsApp booking integration',
      'Vibrant imagery and warm hospitality ambiance',
    ],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Hospitality'],
    liveDemoUrl: 'https://raja-restaurant.vercel.app/',
    year: '2024',
    badgeTag: 'Dining & Menu',
    priceTag: 'Hospitality',
    previewHeadline: 'Gourmet dining and authentic hospitality.',
    previewSubheadline: 'Explore signature flavors, chef menus, and reserve your table online.',
    isSample: false,
  },
  {
    id: 'prime-drive-website',
    title: 'Prime Drive Rentals',
    category: 'Web Applications',
    thumbnail: '/assets/images/service_website_redesign_1795692312427.jpg',
    description:
      'Premium automotive booking and vehicle rental platform featuring dynamic fleet filters, transparent rates, and reservations.',
    overview:
      'Engineered as a modern car rental portal with vehicle availability checks, pricing calculators, and responsive mobile booking flows.',
    highlights: [
      'Comprehensive vehicle fleet catalog with category filters',
      'Instant rental calculator and reservation scheduling',
      'Mobile-first responsive interface with verified security',
    ],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Fleet Booking'],
    liveDemoUrl: 'https://prime-drive-website.vercel.app/',
    year: '2024',
    badgeTag: 'Fleet Booking',
    priceTag: 'Web Application',
    previewHeadline: 'Next-generation luxury and business car rentals.',
    previewSubheadline: 'Reserve your premium vehicle in minutes with clear rates and instant confirmation.',
    isSample: false,
  },
  {
    id: 'stratech-solutions',
    title: 'Stratech Solutions',
    category: 'Business Websites',
    thumbnail: '/assets/images/project_business_corporate_1795607201341.jpg',
    description:
      'Innovative engineering & construction corporate website with structured service tracks, project showcases, and client consultation funnels.',
    overview:
      'Built for an engineering and construction enterprise to communicate technical capabilities, executive case studies, and corporate partnerships.',
    highlights: [
      'Clear engineering capabilities and project tracks',
      'Executive consultation intake and client scheduling',
      'Modern institutional design with authoritative typography',
    ],
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'Corporate'],
    liveDemoUrl: 'https://stratech-theta.vercel.app/',
    year: '2024',
    badgeTag: 'Engineering Firm',
    priceTag: 'Business Site',
    previewHeadline: 'Innovative Engineering & Construction.',
    previewSubheadline: 'Advisory clarity, engineering discipline, and structural excellence.',
    isSample: false,
  },
];

export const DEFAULT_TEAM_MEMBERS: StoredTeamMember[] = [
  {
    id: 'member-mushahid-hussain',
    fullName: 'Mushahid Hussain',
    jobTitle: 'UI/UX Designer & Backend Developer',
    specialty: 'Interface Systems & Server Architecture',
    bio: 'Shapes intuitive user interfaces and engineers reliable backend APIs, databases, and scalable application logic.',
    skills: ['UI/UX Design', 'Backend APIs', 'System Architecture'],
    photoUrl: '/assets/images/team_portrait_mushahid_custom.png',
    portfolioUrl: 'https://mushahidhussain196.vercel.app/',
    isFeatured: true,
    isVisible: true,
  },
];

const DATA_DIR = process.env.VERCEL === '1' ? path.resolve('/tmp', '.data') : path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'studio-store.json');
const SESSION_TTL_MS = 1000 * 60 * 60 * 12;

declare global {
  var __fsdRoleSessions: Map<string, SessionInfo> | undefined;
  var __fsdRevokedTokens: Set<string> | undefined;
  var __fsdRevokedMembers: Map<string, number> | undefined;
  var __fsdMemoryStore: StudioStore | undefined;
  var __fsdEphemeralSessionSecret: string | undefined;
}

const activeSessions = globalThis.__fsdRoleSessions ?? new Map<string, SessionInfo>();
globalThis.__fsdRoleSessions = activeSessions;

const revokedTokens = globalThis.__fsdRevokedTokens ?? new Set<string>();
globalThis.__fsdRevokedTokens = revokedTokens;

const revokedMembers = globalThis.__fsdRevokedMembers ?? new Map<string, number>();
globalThis.__fsdRevokedMembers = revokedMembers;

function getSessionSigningSecret(): string {
  const envSecret =
    process.env.SESSION_SECRET?.trim() ||
    process.env.TEAM_ADMIN_PASSCODE?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (envSecret) {
    return crypto.createHash('sha256').update(`fsd-session:${envSecret}`).digest('hex');
  }
  if (!globalThis.__fsdEphemeralSessionSecret) {
    globalThis.__fsdEphemeralSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__fsdEphemeralSessionSecret;
}

function signSessionPayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', getSessionSigningSecret())
    .update(payloadB64)
    .digest('base64url');
}

function ensureDataDir(): boolean {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    return true;
  } catch {
    return false;
  }
}

function normalizeStoredAssetPath(value?: string): string | undefined {
  if (!value) return value;
  return value.startsWith('/src/assets/images/')
    ? value.replace('/src/assets/images/', '/assets/images/')
    : value;
}

function migrateStoreAssets(store: StudioStore): StudioStore {
  return {
    ...store,
    storeVersion: CURRENT_STORE_VERSION,
    projects: store.projects.map((p) => ({
      ...p,
      thumbnail: normalizeStoredAssetPath(p.thumbnail) || p.thumbnail,
    })),
    teamMembers: store.teamMembers.map((m) => ({
      ...m,
      photoUrl: normalizeStoredAssetPath(m.photoUrl),
    })),
  };
}

function createInitialStore(): StudioStore {
  return {
    storeVersion: CURRENT_STORE_VERSION,
    projects: structuredClone(DEFAULT_PROJECTS),
    teamMembers: structuredClone(DEFAULT_TEAM_MEMBERS),
    teamAccounts: [],
    teamApplications: [],
    inquiries: [],
    adminPasscodeHash: null,
    biometricDevices: [],
  };
}

export function readStore(): StudioStore {
  const canUseDisk = ensureDataDir();
  if (!canUseDisk) {
    if (!globalThis.__fsdMemoryStore) {
      globalThis.__fsdMemoryStore = createInitialStore();
    }
    return globalThis.__fsdMemoryStore;
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial = globalThis.__fsdMemoryStore ?? createInitialStore();
    globalThis.__fsdMemoryStore = initial;
    try {
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    } catch {
      // Read-only filesystem fallback
    }
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StudioStore>;
    const normalized: StudioStore = {
      storeVersion: CURRENT_STORE_VERSION,
      projects: Array.isArray(parsed.projects) ? parsed.projects : structuredClone(DEFAULT_PROJECTS),
      teamMembers: Array.isArray(parsed.teamMembers)
        ? parsed.teamMembers
        : structuredClone(DEFAULT_TEAM_MEMBERS),
      teamAccounts: Array.isArray(parsed.teamAccounts) ? parsed.teamAccounts : [],
      teamApplications: Array.isArray(parsed.teamApplications) ? parsed.teamApplications : [],
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      adminPasscodeHash: typeof parsed.adminPasscodeHash === 'string' ? parsed.adminPasscodeHash : null,
      biometricDevices: Array.isArray(parsed.biometricDevices) ? parsed.biometricDevices : [],
    };
    if ((parsed.storeVersion ?? 0) < CURRENT_STORE_VERSION) {
      const upgraded = migrateStoreAssets(normalized);
      globalThis.__fsdMemoryStore = upgraded;
      try {
        fs.writeFileSync(STORE_PATH, JSON.stringify(upgraded, null, 2), 'utf8');
      } catch {
        // Read-only filesystem fallback
      }
      return upgraded;
    }
    globalThis.__fsdMemoryStore = normalized;
    return normalized;
  } catch {
    const fallback = globalThis.__fsdMemoryStore ?? createInitialStore();
    globalThis.__fsdMemoryStore = fallback;
    try {
      fs.writeFileSync(STORE_PATH, JSON.stringify(fallback, null, 2), 'utf8');
    } catch {
      // Read-only filesystem fallback
    }
    return fallback;
  }
}

export function writeStore(store: StudioStore): void {
  globalThis.__fsdMemoryStore = store;
  if (!ensureDataDir()) return;
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // Ignore read-only filesystem errors on serverless hosts; Supabase is primary DB
  }
}

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasscodeHash(passcode: string, storedHash: string): boolean {
  const [salt, originalHex] = storedHash.split(':');
  if (!salt || !originalHex) return false;
  const candidateBuffer = crypto.scryptSync(passcode, salt, 64);
  const originalBuffer = Buffer.from(originalHex, 'hex');
  if (candidateBuffer.length !== originalBuffer.length) return false;
  return crypto.timingSafeEqual(candidateBuffer, originalBuffer);
}

export function timingSafeCompareText(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function issueSessionToken(info?: Partial<Omit<SessionInfo, 'expiresAt'>>): string {
  const issuedAt = Date.now();
  const session: SessionInfo = {
    role: info?.role === 'member' ? 'member' : 'admin',
    accountId: info?.accountId,
    memberId: info?.memberId,
    email: info?.email,
    fullName: info?.fullName?.trim() || 'Studio Admin',
    jobTitle: info?.jobTitle,
    expiresAt: issuedAt + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify({ ...session, iat: issuedAt }), 'utf8').toString('base64url');
  const sig = signSessionPayload(payloadB64);
  const token = `${payloadB64}.${sig}`;
  activeSessions.set(token, session);
  return token;
}

export function revokeSessionToken(token: string | null): void {
  if (!token) return;
  activeSessions.delete(token);
  revokedTokens.add(token);
}

export function revokeMemberSessions(memberId: string): void {
  revokedMembers.set(memberId, Date.now());
  for (const [token, session] of activeSessions.entries()) {
    if (session.memberId === memberId) {
      activeSessions.delete(token);
      revokedTokens.add(token);
    }
  }
}

export function extractBearerToken(req: HeaderRequest): string | null {
  const header = getRequestHeader(req, 'authorization');
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

export function getSessionInfo(token: string | null): SessionInfo | null {
  if (!token || revokedTokens.has(token)) return null;

  const cached = activeSessions.get(token);
  if (cached) {
    if (Date.now() > cached.expiresAt) {
      activeSessions.delete(token);
      return null;
    }
    return cached;
  }

  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const payloadB64 = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payloadB64 || !sig) return null;

  const expectedSig = signSessionPayload(payloadB64);
  if (!timingSafeCompareText(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as SessionInfo & { iat?: number };
    if (!parsed || typeof parsed.expiresAt !== 'number' || Date.now() > parsed.expiresAt) {
      return null;
    }
    if (parsed.role !== 'admin' && parsed.role !== 'member') return null;
    if (parsed.memberId) {
      const revokedAt = revokedMembers.get(parsed.memberId);
      if (revokedAt && (parsed.iat ?? 0) <= revokedAt) return null;
    }
    return {
      role: parsed.role,
      accountId: parsed.accountId,
      memberId: parsed.memberId,
      email: parsed.email,
      fullName: parsed.fullName || 'Studio Admin',
      jobTitle: parsed.jobTitle,
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
}

export function getSessionFromRequest(req: HeaderRequest): SessionInfo | null {
  return getSessionInfo(extractBearerToken(req));
}

export function isTokenValid(token: string | null): boolean {
  return Boolean(getSessionInfo(token));
}

export function isAdminRequest(req: HeaderRequest): boolean {
  return getSessionFromRequest(req)?.role === 'admin';
}

export const BIOMETRIC_COOKIE_NAME = 'fsd_bio_device';
const BIOMETRIC_TTL_MS = 1000 * 60 * 60 * 24 * 30;

function hashBiometricToken(rawToken: string): string {
  return crypto.createHash('sha256').update(`fsd-bio:${rawToken}`).digest('hex');
}

export function extractBiometricCookie(req: HeaderRequest): string | null {
  const cookieHeader = getRequestHeader(req, 'cookie');
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const eqIndex = pair.indexOf('=');
    if (eqIndex === -1) continue;
    const key = pair.slice(0, eqIndex).trim();
    if (key !== BIOMETRIC_COOKIE_NAME) continue;
    const val = decodeURIComponent(pair.slice(eqIndex + 1).trim());
    if (!/^[a-f0-9]{64}$/i.test(val)) return null;
    return val;
  }
  return null;
}

export function issueBiometricDeviceToken(
  accountLabel = 'Studio Team',
  options?: { role?: 'admin' | 'member'; accountId?: string; memberId?: string }
): { rawToken: string; deviceId: string } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashBiometricToken(rawToken);
  const deviceId = crypto.randomUUID();
  const now = Date.now();
  const store = readStore();
  const activeDevices = (store.biometricDevices || []).filter((d) => d.expiresAt > now);
  activeDevices.unshift({
    id: deviceId,
    tokenHash,
    role: options?.role === 'member' ? 'member' : 'admin',
    accountId: options?.accountId,
    memberId: options?.memberId,
    accountLabel: accountLabel.trim().slice(0, 120) || 'Studio Team',
    createdAt: new Date(now).toISOString(),
    expiresAt: now + BIOMETRIC_TTL_MS,
  });
  store.biometricDevices = activeDevices.slice(0, 15);
  writeStore(store);
  return { rawToken, deviceId };
}

export function verifyBiometricDeviceToken(rawToken: string | null): StoredBiometricDevice | null {
  if (!rawToken || !/^[a-f0-9]{64}$/i.test(rawToken)) return null;
  const store = readStore();
  const now = Date.now();
  const candidateBuf = Buffer.from(hashBiometricToken(rawToken), 'hex');

  for (const device of store.biometricDevices || []) {
    if (device.expiresAt <= now) continue;
    const storedBuf = Buffer.from(device.tokenHash, 'hex');
    if (candidateBuf.length === storedBuf.length && crypto.timingSafeEqual(candidateBuf, storedBuf)) {
      if (device.role === 'member') {
        const account = (store.teamAccounts || []).find(
          (a) => a.id === device.accountId && a.memberId === device.memberId
        );
        const member = store.teamMembers.find((m) => m.id === device.memberId);
        if (!account || !member) {
          return null;
        }
        return device;
      }

      const envConfigured = Boolean(process.env.TEAM_ADMIN_PASSCODE?.trim());
      if (!envConfigured && !store.adminPasscodeHash) {
        return null;
      }
      return device;
    }
  }
  return null;
}

export function revokeBiometricDeviceToken(rawToken: string | null): void {
  if (!rawToken || !/^[a-f0-9]{64}$/i.test(rawToken)) return;
  const store = readStore();
  const targetHash = hashBiometricToken(rawToken);
  const nextDevices = (store.biometricDevices || []).filter((d) => d.tokenHash !== targetHash);
  if (nextDevices.length !== (store.biometricDevices || []).length) {
    store.biometricDevices = nextDevices;
    writeStore(store);
  }
}

export function normalizeEmail(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim().toLowerCase().slice(0, 160);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function findTeamAccountByEmail(store: StudioStore, email: string): StoredTeamAccount | undefined {
  const normalized = normalizeEmail(email);
  if (!normalized) return undefined;
  return (store.teamAccounts || []).find((acc) => acc.email.toLowerCase() === normalized);
}

export function verifySameOriginAndHeader(req: HeaderRequest): boolean {
  const customHeader = getRequestHeader(req, 'x-requested-with');
  if (customHeader !== 'FSD-Web-Studio') return false;

  const origin = getRequestHeader(req, 'origin');
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const expectedHost = (
        getRequestHeader(req, 'x-forwarded-host') ||
        getRequestHeader(req, 'host') ||
        ''
      )
        .split(',')[0]
        .trim()
        .toLowerCase();
      if (expectedHost && originHost !== expectedHost) {
        return false;
      }
    } catch {
      return false;
    }
  }
  return true;
}

export function buildBiometricSetCookieHeader(rawToken: string | null, maxAgeSeconds: number): string {
  const value = rawToken ? rawToken : '';
  return `${BIOMETRIC_COOKIE_NAME}=${value}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=None; Partitioned`;
}

export function getVisibleTeam(members: StoredTeamMember[]): StoredTeamMember[] {
  return members.filter((m) => m.isVisible !== false);
}

function sanitizeOptionalString(value: unknown, maxLength = 500): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLength);
}

function sanitizeHttpUrl(value: unknown, maxLength = 400): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().slice(0, maxLength);
  if (!trimmed) return undefined;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

function sanitizePhotoUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().slice(0, 1_500_000);
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/')) return normalizeStoredAssetPath(trimmed);
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[a-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return sanitizeHttpUrl(trimmed, 600);
}

export function sanitizeTeamPayload(
  body: Record<string, unknown>,
  existingId?: string
): { error?: string; member?: StoredTeamMember } {
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim().slice(0, 120) : '';
  const jobTitle = typeof body.jobTitle === 'string' ? body.jobTitle.trim().slice(0, 120) : '';
  const bio = typeof body.bio === 'string' ? body.bio.trim().slice(0, 800) : '';

  if (fullName.length < 2) return { error: 'Full name must be at least 2 characters.' };
  if (jobTitle.length < 2) return { error: 'Job title must be at least 2 characters.' };
  if (bio.length < 10) return { error: 'Bio must be at least 10 characters.' };

  const skills = Array.isArray(body.skills)
    ? body.skills
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 60))
        .slice(0, 8)
    : undefined;

  const photoUrl = sanitizePhotoUrl(body.photoUrl);

  const secondaryType =
    body.secondaryType === 'portfolio' ? 'portfolio' : body.secondaryType === 'github' ? 'github' : undefined;

  const slug = fullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);

  return {
    member: {
      id: existingId || `member-${slug || 'specialist'}-${crypto.randomBytes(3).toString('hex')}`,
      fullName,
      jobTitle,
      specialty: sanitizeOptionalString(body.specialty, 200),
      bio,
      skills,
      photoUrl,
      linkedinUrl: sanitizeHttpUrl(body.linkedinUrl, 400),
      githubUrl: sanitizeHttpUrl(body.githubUrl, 400),
      portfolioUrl: sanitizeHttpUrl(body.portfolioUrl, 400),
      secondaryUrl: sanitizeHttpUrl(body.secondaryUrl, 400),
      secondaryType,
      isFeatured: Boolean(body.isFeatured),
      isVisible: body.isVisible === undefined ? true : Boolean(body.isVisible),
    },
  };
}

export function sanitizeProjectPayload(
  body: Record<string, unknown>,
  existingId?: string
): { error?: string; project?: StoredProject } {
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
  const category = typeof body.category === 'string' ? body.category.trim().slice(0, 80) : '';
  const thumbnail =
    normalizeStoredAssetPath(typeof body.thumbnail === 'string' ? body.thumbnail.trim().slice(0, 1_500_000) : '') || '';
  const description = typeof body.description === 'string' ? body.description.trim().slice(0, 600) : '';
  const overview = typeof body.overview === 'string' ? body.overview.trim().slice(0, 1500) : description;

  if (title.length < 2) return { error: 'Project title is required.' };
  if (!category) return { error: 'Project category is required.' };
  if (!thumbnail) return { error: 'Project thumbnail is required.' };
  if (description.length < 10) return { error: 'Project description must be at least 10 characters.' };

  const highlights = Array.isArray(body.highlights)
    ? body.highlights.filter((h): h is string => typeof h === 'string' && h.trim().length > 0).slice(0, 8)
    : [];
  const techStack = Array.isArray(body.techStack)
    ? body.techStack.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 10)
    : [];

  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);

  return {
    project: {
      id: existingId || `${slug || 'project'}-${crypto.randomBytes(3).toString('hex')}`,
      title,
      category,
      thumbnail,
      description,
      overview,
      highlights,
      techStack,
      liveDemoUrl: sanitizeHttpUrl(body.liveDemoUrl, 500) || '',
      previewHeadline: sanitizeOptionalString(body.previewHeadline, 200) || title,
      previewSubheadline: sanitizeOptionalString(body.previewSubheadline, 300) || description,
      isSample: Boolean(body.isSample),
    },
  };
}

const ALLOWED_CV_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const MAX_CV_BYTES = 4 * 1024 * 1024;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

export function isValidPhone(phone: string): boolean {
  const cleaned = phone.trim();
  if (cleaned.length < 7 || cleaned.length > 25) return false;
  if (!/^[+\d][\d\s().-]{6,24}$/.test(cleaned)) return false;
  const digitCount = cleaned.replace(/\D/g, '').length;
  return digitCount >= 7 && digitCount <= 15;
}

export function sanitizeCvFileName(raw: string): string {
  const base = raw.split(/[/\\]/).pop() || 'applicant-cv.pdf';
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[._]+/, '')
    .slice(0, 120);
  return cleaned || 'applicant-cv.pdf';
}

export function toApplicationSummary(app: StoredTeamApplication) {
  return {
    id: app.id,
    fullName: app.fullName,
    email: app.email,
    phone: app.phone,
    jobTitle: app.jobTitle,
    specialty: app.specialty,
    skills: app.skills,
    bio: app.bio,
    portfolioUrl: app.portfolioUrl,
    photoUrl: app.photoUrl,
    cvFileName: app.cvFileName,
    cvMimeType: app.cvMimeType,
    cvSizeBytes: app.cvSizeBytes,
    status: app.status,
    adminNote: app.adminNote,
    createdAt: app.createdAt,
    reviewedAt: app.reviewedAt,
    approvedMemberId: app.approvedMemberId,
    hasAccountPassword: Boolean(app.passwordHash),
  };
}

export function parseBase64DataUrl(
  dataUrl: string
): { mimeType: string; buffer: Buffer } | null {
  const match = /^data:([^;,]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) return null;
  const mimeType = match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0) return null;
  return { mimeType, buffer };
}

export function sanitizeTeamApplicationPayload(
  body: Record<string, unknown>
): {
  error?: string;
  application?: Omit<StoredTeamApplication, 'id' | 'status' | 'createdAt' | 'passwordHash'>;
} {
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim().slice(0, 120) : '';
  const email = typeof body.email === 'string' ? normalizeEmail(body.email) : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 25) : '';
  const jobTitle = typeof body.jobTitle === 'string' ? body.jobTitle.trim().slice(0, 120) : '';
  const bio = typeof body.bio === 'string' ? body.bio.trim().slice(0, 800) : '';
  const portfolioUrl = sanitizeHttpUrl(body.portfolioUrl, 400);

  if (fullName.length < 2) return { error: 'Full name must be at least 2 characters.' };
  if (!email || !isValidEmail(email)) return { error: 'Please enter a valid email address.' };
  if (!isValidPhone(phone)) return { error: 'Please enter a valid phone number (7–15 digits).' };
  if (jobTitle.length < 2) return { error: 'Please enter the role or work you are applying for.' };
  if (!portfolioUrl) {
    return { error: 'Please provide a valid portfolio link starting with https:// or http://.' };
  }
  if (bio.length < 10) return { error: 'Please write a short bio (at least 10 characters).' };

  const photoUrl = sanitizePhotoUrl(body.photoUrl);
  if (!photoUrl) {
    return { error: 'Please upload a profile photo (JPG, PNG, or WEBP).' };
  }
  if (photoUrl.startsWith('data:')) {
    const parsedPhoto = parseBase64DataUrl(photoUrl);
    if (!parsedPhoto || !/^image\/(jpeg|jpg|png|webp)$/.test(parsedPhoto.mimeType)) {
      return { error: 'Profile photo must be a valid JPG, PNG, or WEBP image.' };
    }
    if (parsedPhoto.buffer.length > MAX_PHOTO_BYTES) {
      return { error: 'Profile photo must be smaller than 2 MB.' };
    }
  }

  const rawCvDataUrl = typeof body.cvDataUrl === 'string' ? body.cvDataUrl.trim() : '';
  const rawCvFileName = typeof body.cvFileName === 'string' ? body.cvFileName.trim() : '';
  const rawCvMimeType = typeof body.cvMimeType === 'string' ? body.cvMimeType.trim().toLowerCase() : '';

  if (!rawCvDataUrl || !rawCvFileName) {
    return { error: 'Please upload your CV (PDF, DOC, or DOCX).' };
  }

  const parsedCv = parseBase64DataUrl(rawCvDataUrl);
  if (!parsedCv) {
    return { error: 'CV file could not be read. Please upload a valid PDF, DOC, or DOCX file.' };
  }

  const effectiveMime = ALLOWED_CV_MIME_TYPES.has(parsedCv.mimeType)
    ? parsedCv.mimeType
    : ALLOWED_CV_MIME_TYPES.has(rawCvMimeType)
      ? rawCvMimeType
      : '';
  if (!effectiveMime) {
    return { error: 'CV must be a PDF, DOC, or DOCX file.' };
  }
  if (parsedCv.buffer.length > MAX_CV_BYTES) {
    return { error: 'CV file must be smaller than 4 MB.' };
  }

  const skills = Array.isArray(body.skills)
    ? body.skills
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 60))
        .slice(0, 8)
    : typeof body.skills === 'string'
      ? body.skills
          .split(',')
          .map((s) => s.trim().slice(0, 60))
          .filter(Boolean)
          .slice(0, 8)
      : [];

  return {
    application: {
      fullName,
      email,
      phone,
      jobTitle,
      specialty: sanitizeOptionalString(body.specialty, 200),
      skills,
      bio,
      portfolioUrl,
      photoUrl,
      cvFileName: sanitizeCvFileName(rawCvFileName),
      cvMimeType: effectiveMime,
      cvSizeBytes: parsedCv.buffer.length,
      cvDataUrl: `data:${effectiveMime};base64,${parsedCv.buffer.toString('base64')}`,
    },
  };
}
