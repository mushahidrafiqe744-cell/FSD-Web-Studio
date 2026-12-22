export type PageId = 'home' | 'about' | 'team' | 'team-login' | 'admin' | 'services' | 'projects' | 'contact';

export type ServiceIconName =
  | 'Globe'
  | 'ShoppingBag'
  | 'Palette'
  | 'Cpu'
  | 'LayoutTemplate'
  | 'Search'
  | 'RefreshCw'
  | 'ShieldCheck';

export type WhyChooseIconName =
  | 'Sparkles'
  | 'Smartphone'
  | 'Zap'
  | 'Users'
  | 'MessageSquare'
  | 'Sliders';

export interface ServiceItem {
  id: string;
  index: string;
  title: string;
  description: string;
  image: string;
  iconName: ServiceIconName;
  deliverables: string[];
  idealFor: string;
}

export interface ProcessStage {
  number: string;
  title: string;
  description: string;
  output: string;
  image: string;
}

export interface WhyChooseItem {
  title: string;
  description: string;
  image: string;
  iconName: WhyChooseIconName;
}

export interface TestimonialItem {
  id: string;
  label: string;
  quote: string;
  authorPlaceholder: string;
  rolePlaceholder: string;
  projectCategory: string;
  image: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  thumbnail: string;
  description: string;
  overview: string;
  highlights: string[];
  techStack: string[];
  liveDemoUrl?: string;
  githubUrl?: string;
  badgeTag?: string;
  year?: string;
  priceTag?: string;
  previewHeadline: string;
  previewSubheadline: string;
  isSample?: boolean;
}

export interface TeamMember {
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

export interface TeamSpotlightItem {
  id: string;
  name: string;
  designation: string;
  portrait: string;
  portfolioUrl?: string;
  isTransparentCutout?: boolean;
  zClass: string;
  scaleClass: string;
}

export interface ServiceBriefConfig {
  serviceTitle: string;
  kicker: string;
  headline: string;
  subheadline: string;
  formHeading: string;
  budgetOptions: string[];
  scopeTags: string[];
  descriptionPlaceholder: string;
  whatsappPitch: string;
  includedHighlights: string[];
}

export interface InquiryFormData {
  name: string;
  email: string;
  whatsapp: string;
  businessName: string;
  projectType: string;
  budget: string;
  description: string;
  selectedScopes: string[];
}

export type BackendConnectionState = 'checking' | 'connected' | 'error';

export interface AdminStatus {
  envConfigured: boolean;
  claimed: boolean;
  authenticated: boolean;
  role?: 'admin' | 'member';
  accountLabel?: string;
  memberId?: string;
  biometricEnrolled?: boolean;
}

export type TeamApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface TeamApplicationSummary {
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
  status: TeamApplicationStatus;
  adminNote?: string;
  createdAt: string;
  reviewedAt?: string;
  approvedMemberId?: string;
  hasAccountPassword: boolean;
}

export interface TeamSignupPayload {
  fullName: string;
  email: string;
  phone: string;
  jobTitle: string;
  specialty?: string;
  skills?: string[];
  bio: string;
  portfolioUrl: string;
  githubUrl?: string;
  linkedinUrl?: string;
  photoUrl: string;
  cvFileName: string;
  cvMimeType: string;
  cvDataUrl: string;
  password: string;
}

export interface MemberProfileUpdatePayload {
  fullName: string;
  jobTitle: string;
  specialty?: string;
  skills?: string[];
  bio: string;
  portfolioUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  photoUrl?: string;
}

export interface InquiryRecord {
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

export type MemberTaskPriority = 'low' | 'medium' | 'high';
export type MemberTaskStatus = 'todo' | 'in-progress' | 'done';

export interface MemberTask {
  id: string;
  memberId: string;
  title: string;
  priority: MemberTaskPriority;
  status: MemberTaskStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MemberWorkReport {
  id: string;
  memberId: string;
  title: string;
  summary: string;
  hoursWorked?: number;
  deliverableUrl?: string;
  createdAt: string;
}

