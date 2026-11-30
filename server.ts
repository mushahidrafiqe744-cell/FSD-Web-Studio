import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { Resend } from 'resend';

interface StoredProject {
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

interface StoredTeamMember {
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

interface StoredInquiry {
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

interface StudioStore {
  storeVersion?: number;
  projects: StoredProject[];
  teamMembers: StoredTeamMember[];
  inquiries: StoredInquiry[];
  adminPasscodeHash: string | null;
}

const CURRENT_STORE_VERSION = 3;

const DEFAULT_PROJECTS: StoredProject[] = [
  {
    id: 'al-quran-platform',
    title: 'Al-Quran – The Divine Guidance',
    category: 'Web Applications',
    thumbnail: '/src/assets/images/project_webapp_dashboard_1795607202327.jpg',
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
    thumbnail: '/src/assets/images/project_portfolio_minimal_1795607202030.jpg',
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
    thumbnail: '/src/assets/images/portfolio_fintech_platform_1795605205058.jpg',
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
    thumbnail: '/src/assets/images/about_studio_workspace_1795605206388.jpg',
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
    thumbnail: '/src/assets/images/portfolio_corporate_enterprise_1795605205814.jpg',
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
    thumbnail: '/src/assets/images/service_uiux_design_1795692310972.jpg',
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
    thumbnail: '/src/assets/images/portfolio_ecommerce_store_1795605205063.jpg',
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
    thumbnail: '/src/assets/images/project_ecommerce_botanical_1795607200381.jpg',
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
    thumbnail: '/src/assets/images/portfolio_saas_landing_1795605206919.jpg',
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
    thumbnail: '/src/assets/images/service_website_redesign_1795692312427.jpg',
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
    thumbnail: '/src/assets/images/project_business_corporate_1795607201341.jpg',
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

const DEFAULT_TEAM_MEMBERS: StoredTeamMember[] = [
  {
    id: 'member-m-abdullah',
    fullName: 'M. Abdullah',
    jobTitle: 'Founder Developer',
    specialty: 'Website Development, Frontend Development, Modern UI Design',
    bio: 'Passionate web developer creating modern, responsive and professional digital experiences that help businesses grow.',
    skills: ['Website Development', 'Frontend Development', 'Modern UI Design', 'React & TypeScript', 'Responsive UI'],
    photoUrl: '/src/assets/images/team_portrait_abdullah_custom.png',
    portfolioUrl: 'https://glowing-octo-winner-rust.vercel.app/',
    isFeatured: true,
    isVisible: true,
  },
  {
    id: 'member-mushahid-hussain',
    fullName: 'Mushahid Hussain',
    jobTitle: 'UI/UX Designer & Backend Developer',
    specialty: 'Interface Systems & Server Architecture',
    bio: 'Shapes intuitive user interfaces and engineers reliable backend APIs, databases, and scalable application logic.',
    skills: ['UI/UX Design', 'Backend APIs', 'System Architecture'],
    photoUrl: '/src/assets/images/team_portrait_mushahid_custom.png',
    portfolioUrl: 'https://mushahidhussain196.vercel.app/',
    isVisible: true,
  },
  {
    id: 'member-m-asad',
    fullName: 'M. Asad',
    jobTitle: 'Frontend Developer',
    specialty: 'Interactive Interfaces & Performance',
    bio: 'Builds responsive, accessible React and TypeScript interfaces with smooth motion interactions and fast rendering.',
    skills: ['Frontend Engineering', 'React', 'Responsive Layouts'],
    photoUrl: '/assets/aistudio/image_a12681a9.png',
    portfolioUrl: 'https://asad-web-rg2x.vercel.app/',
    isVisible: true,
  },
  {
    id: 'member-m-zain',
    fullName: 'Rizwan Ahmad',
    jobTitle: 'GRAPHIC DESIGNER (INTERN) / DEVELOPER',
    specialty: 'Graphic Design & Frontend Development',
    bio: 'Crafts clean visual design systems and responsive front-end interfaces with attention to detail and polish.',
    skills: ['Graphic Design', 'UI/UX', 'Frontend Development'],
    photoUrl: '/assets/aistudio/image_710a4c43.png',
    portfolioUrl: 'https://rizwanwebdeveloper.vercel.app',
    isVisible: true,
  },
  {
    id: 'member-all-team-seo',
    fullName: 'All Team',
    jobTitle: 'SEO Specialist',
    specialty: 'Technical SEO & Search Visibility',
    bio: 'Optimizes technical search structure, metadata, Core Web Vitals, and organic visibility for client websites.',
    skills: ['Technical SEO', 'Core Web Vitals', 'Search Optimization'],
    photoUrl: '/assets/images/all_team_seo.jpg',
    isVisible: true,
  },
  {
    id: 'member-m-ahtasham',
    fullName: 'M. Ahtasham',
    jobTitle: 'Digital Marketing Specialist',
    specialty: 'Growth Campaigns & Conversion Funnels',
    bio: 'Aligns landing pages, campaign messaging, and conversion funnels to turn digital traffic into measurable business growth.',
    skills: ['Digital Marketing', 'Conversion Funnels', 'Campaign Strategy'],
    photoUrl: '/assets/aistudio/image_ca77ed95.png',
    portfolioUrl: 'https://ahtasham-javed.vercel.app/',
    isVisible: true,
  },
  {
    id: 'member-m-bilal',
    fullName: 'M. Bilal',
    jobTitle: 'Digital Marketing Specialist',
    specialty: 'Growth Campaigns & Conversion Funnels',
    bio: 'Aligns landing pages, campaign messaging, and conversion funnels to turn digital traffic into measurable business growth.',
    skills: ['Digital Marketing', 'Conversion Funnels', 'Campaign Strategy'],
    photoUrl: '/assets/aistudio/image_19a7efca.png',
    portfolioUrl: 'https://king-bilal-66uw.vercel.app/',
    isVisible: true,
  },
];

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'studio-store.json');
const SESSION_TTL_MS = 1000 * 60 * 60 * 12;

const activeSessions = new Map<string, number>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function createInitialStore(): StudioStore {
  return {
    storeVersion: CURRENT_STORE_VERSION,
    projects: structuredClone(DEFAULT_PROJECTS),
    teamMembers: structuredClone(DEFAULT_TEAM_MEMBERS),
    inquiries: [],
    adminPasscodeHash: null,
  };
}

function readStore(): StudioStore {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StudioStore>;
    if ((parsed.storeVersion ?? 0) < CURRENT_STORE_VERSION) {
      const upgraded: StudioStore = {
        storeVersion: CURRENT_STORE_VERSION,
        projects: structuredClone(DEFAULT_PROJECTS),
        teamMembers: structuredClone(DEFAULT_TEAM_MEMBERS),
        inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
        adminPasscodeHash: typeof parsed.adminPasscodeHash === 'string' ? parsed.adminPasscodeHash : null,
      };
      fs.writeFileSync(STORE_PATH, JSON.stringify(upgraded, null, 2), 'utf8');
      return upgraded;
    }
    return {
      storeVersion: CURRENT_STORE_VERSION,
      projects: Array.isArray(parsed.projects) ? parsed.projects : structuredClone(DEFAULT_PROJECTS),
      teamMembers: Array.isArray(parsed.teamMembers)
        ? parsed.teamMembers
        : structuredClone(DEFAULT_TEAM_MEMBERS),
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      adminPasscodeHash: typeof parsed.adminPasscodeHash === 'string' ? parsed.adminPasscodeHash : null,
    };
  } catch {
    const fallback = createInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

function writeStore(store: StudioStore): void {
  ensureDataDir();
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasscodeHash(passcode: string, storedHash: string): boolean {
  const [salt, originalHex] = storedHash.split(':');
  if (!salt || !originalHex) return false;
  const candidateBuffer = crypto.scryptSync(passcode, salt, 64);
  const originalBuffer = Buffer.from(originalHex, 'hex');
  if (candidateBuffer.length !== originalBuffer.length) return false;
  return crypto.timingSafeEqual(candidateBuffer, originalBuffer);
}

function timingSafeCompareText(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function issueSessionToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, Date.now() + SESSION_TTL_MS);
  return token;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  const expiry = activeSessions.get(token);
  if (!expiry) return false;
  if (Date.now() > expiry) {
    activeSessions.delete(token);
    return false;
  }
  return true;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!isTokenValid(token)) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  next();
}

function getVisibleTeam(members: StoredTeamMember[]): StoredTeamMember[] {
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
  if (trimmed.startsWith('/')) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[a-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return sanitizeHttpUrl(trimmed, 600);
}

function sanitizeTeamPayload(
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

function sanitizeProjectPayload(
  body: Record<string, unknown>,
  existingId?: string
): { error?: string; project?: StoredProject } {
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
  const category = typeof body.category === 'string' ? body.category.trim().slice(0, 80) : '';
  const thumbnail = typeof body.thumbnail === 'string' ? body.thumbnail.trim().slice(0, 1_500_000) : '';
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
      liveDemoUrl: sanitizeOptionalString(body.liveDemoUrl, 500) || '',
      previewHeadline: sanitizeOptionalString(body.previewHeadline, 200) || title,
      previewSubheadline: sanitizeOptionalString(body.previewSubheadline, 300) || description,
      isSample: Boolean(body.isSample),
    },
  };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/team', (_req, res) => {
    const store = readStore();
    res.json({ members: getVisibleTeam(store.teamMembers) });
  });

  app.get('/api/projects', (_req, res) => {
    const store = readStore();
    res.json({ projects: store.projects });
  });

  app.post('/api/projects', (req, res) => {
    const parsed = sanitizeProjectPayload((req.body || {}) as Record<string, unknown>);
    if (parsed.error || !parsed.project) {
      res.status(400).json({ error: parsed.error || 'Invalid project data.' });
      return;
    }
    const store = readStore();
    store.projects.push(parsed.project);
    writeStore(store);
    res.status(201).json({ project: parsed.project, projects: store.projects });
  });

  app.put('/api/projects/:id', (req, res) => {
    const { id } = req.params;
    const store = readStore();
    const index = store.projects.findIndex((p) => p.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    const parsed = sanitizeProjectPayload((req.body || {}) as Record<string, unknown>, id);
    if (parsed.error || !parsed.project) {
      res.status(400).json({ error: parsed.error || 'Invalid project data.' });
      return;
    }
    store.projects[index] = parsed.project;
    writeStore(store);
    res.json({ project: parsed.project, projects: store.projects });
  });

  app.delete('/api/projects/:id', (req, res) => {
    const { id } = req.params;
    const store = readStore();
    store.projects = store.projects.filter((p) => p.id !== id);
    writeStore(store);
    res.json({ projects: store.projects });
  });

  app.post('/api/projects/reset', (_req, res) => {
    const store = readStore();
    store.projects = structuredClone(DEFAULT_PROJECTS);
    writeStore(store);
    res.json({ projects: store.projects });
  });

  app.get('/api/admin/status', (req, res) => {
    const store = readStore();
    const envPasscode = process.env.TEAM_ADMIN_PASSCODE?.trim();
    const envConfigured = Boolean(envPasscode);
    const claimed = envConfigured || Boolean(store.adminPasscodeHash);
    const authenticated = isTokenValid(extractBearerToken(req));
    res.json({ envConfigured, claimed, authenticated });
  });

  app.post('/api/admin/claim', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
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

    const token = issueSessionToken();
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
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

    const token = issueSessionToken();
    res.json({ token });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) activeSessions.delete(token);
    res.json({ ok: true });
  });

  app.get('/api/admin/team', requireAdmin, (_req, res) => {
    const store = readStore();
    res.json({
      members: store.teamMembers,
      visibleMembers: getVisibleTeam(store.teamMembers),
    });
  });

  app.post('/api/team', requireAdmin, (req, res) => {
    const parsed = sanitizeTeamPayload((req.body || {}) as Record<string, unknown>);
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

  app.put('/api/team/reorder', requireAdmin, (req, res) => {
    const orderedIds = Array.isArray(req.body?.orderedIds)
      ? req.body.orderedIds.filter((id: unknown): id is string => typeof id === 'string')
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

  app.put('/api/team/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const store = readStore();
    const index = store.teamMembers.findIndex((m) => m.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Team member not found.' });
      return;
    }
    const parsed = sanitizeTeamPayload((req.body || {}) as Record<string, unknown>, id);
    if (parsed.error || !parsed.member) {
      res.status(400).json({ error: parsed.error || 'Invalid team member data.' });
      return;
    }
    store.teamMembers[index] = parsed.member;
    writeStore(store);
    res.json({
      member: parsed.member,
      members: store.teamMembers,
      visibleMembers: getVisibleTeam(store.teamMembers),
    });
  });

  app.patch('/api/team/:id/visibility', requireAdmin, (req, res) => {
    const { id } = req.params;
    const store = readStore();
    const member = store.teamMembers.find((m) => m.id === id);
    if (!member) {
      res.status(404).json({ error: 'Team member not found.' });
      return;
    }
    member.isVisible = Boolean(req.body?.isVisible);
    writeStore(store);
    res.json({
      members: store.teamMembers,
      visibleMembers: getVisibleTeam(store.teamMembers),
    });
  });

  app.delete('/api/team/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const store = readStore();
    store.teamMembers = store.teamMembers.filter((m) => m.id !== id);
    writeStore(store);
    res.json({
      members: store.teamMembers,
      visibleMembers: getVisibleTeam(store.teamMembers),
    });
  });

  app.post('/api/team/reset', requireAdmin, (_req, res) => {
    const store = readStore();
    store.teamMembers = structuredClone(DEFAULT_TEAM_MEMBERS);
    writeStore(store);
    res.json({
      members: store.teamMembers,
      visibleMembers: getVisibleTeam(store.teamMembers),
    });
  });

  app.get('/api/admin/inquiries', requireAdmin, (_req, res) => {
    const store = readStore();
    res.json({
      inquiries: [...store.inquiries].reverse(),
    });
  });

  app.post('/api/inquiries', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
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
        const escapeHtml = (value: string) =>
          value
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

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
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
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
