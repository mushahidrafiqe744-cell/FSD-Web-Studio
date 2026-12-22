import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Check,
  CheckSquare,
  Eye,
  EyeOff,
  FileText,
  Fingerprint,
  Globe,
  Inbox,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  Upload,
  User,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { buildWhatsAppUrl, STUDIO_INFO, TEAM_SPOTLIGHT_MEMBERS } from '../data/studioData';
import type {
  AdminStatus,
  BackendConnectionState,
  InquiryRecord,
  MemberProfileUpdatePayload,
  PageId,
  ProjectItem,
  TeamApplicationSummary,
  TeamMember,
  TeamSignupPayload,
} from '../types';
import { STUDIO_EASE, StudioImage, WordByWordText } from '../components/MotionPrimitives';
import { FingerprintScanner } from '../components/FingerprintScanner';
import { MemberPortalWorkspace } from '../components/MemberPortalWorkspace';
import { TeamApplicationsPanel } from '../components/TeamApplicationsPanel';
import { removeImageBackground } from '../lib/removeBackground';
import { TeamRosterManager } from '../components/TeamRosterManager';

const ROLE_SUGGESTIONS = [
  'CEO',
  'Chief Operating Officer (COO)',
  'Chief Financial Officer (CFO)',
  'Chief Technology Officer (CTO)',
  'Chief Marketing Officer (CMO)',
  'HR Manager',
  'App Developer',
  'Co-Founder',
  'Managing Director',
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'UI/UX Designer',
  'Graphic Designer',
  'WordPress / Shopify Developer',
  'SEO Specialist',
  'Digital Marketing Specialist',
];

const QUICK_APPLY_ROLES: Array<{ label: string; value: string }> = [
  { label: 'CEO', value: 'CEO' },
  { label: 'COO', value: 'Chief Operating Officer (COO)' },
  { label: 'CFO', value: 'Chief Financial Officer (CFO)' },
  { label: 'CTO', value: 'Chief Technology Officer (CTO)' },
  { label: 'CMO', value: 'Chief Marketing Officer (CMO)' },
  { label: 'HR Manager', value: 'HR Manager' },
  { label: 'App Developer', value: 'App Developer' },
  { label: 'Frontend Dev', value: 'Frontend Developer' },
  { label: 'Backend Dev', value: 'Backend Developer' },
  { label: 'UI/UX Designer', value: 'UI/UX Designer' },
];

const STUDIO_ADMIN_PORTRAIT = '/assets/images/team_portrait_mushahid_custom.png';

const CAPABILITY_ITEMS = [
  { label: 'Track Progress', icon: BarChart3 },
  { label: 'Manage Tasks', icon: CheckSquare },
  { label: 'Team Collaboration', icon: Users },
  { label: 'Submit Reports', icon: FileText },
] as const;

interface TeamLoginPageProps {
  entryMode?: 'team' | 'admin';
  publicMembers: TeamMember[];
  projects?: ProjectItem[];
  adminMembers: TeamMember[];
  currentMemberProfile: TeamMember | null;
  isLoadingAdminMembers: boolean;
  adminInquiries: InquiryRecord[];
  isLoadingInquiries: boolean;
  adminApplications: TeamApplicationSummary[];
  isLoadingApplications: boolean;
  pendingApplicationsCount: number;
  adminToken: string | null;
  adminStatus: AdminStatus;
  adminApiAvailable: boolean;
  backendState: BackendConnectionState;
  backendError: string | null;
  onRefreshAdminStatus: (options?: { force?: boolean }) => Promise<boolean> | void;
  onClaimAdmin: (passcode: string) => Promise<{ ok: boolean; token?: string; error?: string }>;
  onLoginAdmin: (passcode: string) => Promise<{ ok: boolean; token?: string; error?: string }>;
  onSignupTeamMember: (
    payload: TeamSignupPayload
  ) => Promise<{ ok: boolean; pendingApproval?: boolean; message?: string; error?: string }>;
  onLoginTeamMember: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; token?: string; member?: TeamMember; error?: string }>;
  onUpdateOwnProfile: (
    payload: MemberProfileUpdatePayload
  ) => Promise<{ ok: boolean; member?: TeamMember; error?: string }>;
  onLoginWithBiometric: () => Promise<{ ok: boolean; role?: 'admin' | 'member'; accountLabel?: string; error?: string }>;
  onEnrollBiometric: (accountLabel?: string, tokenOverride?: string) => Promise<{ ok: boolean; error?: string }>;
  onRevokeBiometric: () => Promise<{ ok: boolean; error?: string }>;
  onLogoutAdmin: () => Promise<void>;
  onAddMember: (member: Omit<TeamMember, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onUpdateMember: (member: TeamMember) => Promise<{ ok: boolean; error?: string }>;
  onDeleteMember: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onToggleVisibility: (id: string, isVisible: boolean) => Promise<{ ok: boolean; error?: string }>;
  onReorderMembers: (orderedIds: string[]) => Promise<{ ok: boolean; error?: string }>;
  onResetDefault: () => Promise<{ ok: boolean; error?: string }>;
  onApproveApplication: (id: string, adminNote?: string) => Promise<{ ok: boolean; error?: string }>;
  onRejectApplication: (id: string, adminNote?: string) => Promise<{ ok: boolean; error?: string }>;
  onDeleteApplication: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onDownloadApplicationCv: (id: string, fallbackFileName: string) => Promise<{ ok: boolean; error?: string }>;
  onOpenProject?: (project: ProjectItem, initialTab?: 'details' | 'live') => void;
  onNavigate: (page: PageId, preselectedService?: string) => void;
}

export const TeamLoginPage: React.FC<TeamLoginPageProps> = ({
  entryMode = 'team',
  publicMembers,
  projects,
  adminMembers,
  currentMemberProfile,
  isLoadingAdminMembers,
  adminInquiries,
  isLoadingInquiries,
  adminApplications,
  isLoadingApplications,
  pendingApplicationsCount,
  adminToken,
  adminStatus,
  adminApiAvailable,
  backendState,
  backendError,
  onRefreshAdminStatus,
  onClaimAdmin,
  onLoginAdmin,
  onSignupTeamMember,
  onLoginTeamMember,
  onUpdateOwnProfile,
  onLoginWithBiometric,
  onEnrollBiometric,
  onRevokeBiometric,
  onLogoutAdmin,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
  onToggleVisibility,
  onReorderMembers,
  onResetDefault,
  onApproveApplication,
  onRejectApplication,
  onDeleteApplication,
  onDownloadApplicationCv,
  onOpenProject,
  onNavigate,
}) => {
  const loginMode: 'team' | 'admin' = entryMode;
  const [teamAuthMode, setTeamAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authMethod, setAuthMethod] = useState<'password' | 'fingerprint'>('password');
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [accountEmail, setAccountEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [retryingBackend, setRetryingBackend] = useState(false);
  const [reconnectedBanner, setReconnectedBanner] = useState(false);
  const [activeTab, setActiveTab] = useState<'roster' | 'applications' | 'orders'>('roster');

  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupRole, setSignupRole] = useState('');
  const [signupSkills, setSignupSkills] = useState('');
  const [signupBio, setSignupBio] = useState('');
  const [signupPortfolioUrl, setSignupPortfolioUrl] = useState('');
  const [signupPhotoUrl, setSignupPhotoUrl] = useState('');
  const [signupPhotoCutoutUrl, setSignupPhotoCutoutUrl] = useState('');
  const [signupPhotoOriginalUrl, setSignupPhotoOriginalUrl] = useState('');
  const [signupPhotoBusy, setSignupPhotoBusy] = useState(false);
  const [signupPhotoStatus, setSignupPhotoStatus] = useState<'none' | 'cutout' | 'original'>('none');
  const [signupCvFileName, setSignupCvFileName] = useState('');
  const [signupCvMimeType, setSignupCvMimeType] = useState('');
  const [signupCvSizeBytes, setSignupCvSizeBytes] = useState(0);
  const [signupCvDataUrl, setSignupCvDataUrl] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [applicationSubmittedMsg, setApplicationSubmittedMsg] = useState('');

  const passcodeInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const signupPhotoInputRef = useRef<HTMLInputElement>(null);
  const signupCvInputRef = useRef<HTMLInputElement>(null);
  const reconnectedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isAuthenticated = Boolean(adminToken && adminStatus.authenticated);
  const isMemberSession = isAuthenticated && adminStatus.role === 'member';
  const isStudioAdminMode = loginMode === 'admin';
  const needsInitialClaim = isStudioAdminMode && !adminStatus.envConfigured && !adminStatus.claimed;

  useEffect(() => {
    void onRefreshAdminStatus();
  }, [onRefreshAdminStatus]);

  useEffect(() => {
    return () => {
      if (reconnectedTimerRef.current) {
        clearTimeout(reconnectedTimerRef.current);
      }
    };
  }, []);

  const handleRetryBackend = async () => {
    if (retryingBackend) return;
    setRetryingBackend(true);
    setReconnectedBanner(false);
    setAuthError('');
    try {
      const ok = await onRefreshAdminStatus({ force: true });
      if (ok) {
        setReconnectedBanner(true);
        if (reconnectedTimerRef.current) clearTimeout(reconnectedTimerRef.current);
        reconnectedTimerRef.current = setTimeout(() => setReconnectedBanner(false), 3500);
      }
    } finally {
      setRetryingBackend(false);
    }
  };

  useEffect(() => {
    setAuthError('');
    setPasscode('');
    setConfirmPasscode('');
    setAuthMethod('password');
    if (entryMode === 'team' && typeof window !== 'undefined') {
      const openApply = window.sessionStorage.getItem('fsd_open_apply');
      if (openApply === '1') {
        window.sessionStorage.removeItem('fsd_open_apply');
        setTeamAuthMode('signup');
      }
    }
  }, [entryMode]);

  const selectableMembers = publicMembers.filter((m) => m.id !== 'member-all-team-seo');
  const matchedMember = selectableMembers.find(
    (m) => m.fullName.trim().toLowerCase() === accountEmail.trim().toLowerCase()
  );
  const displayName = accountEmail.trim() || (isStudioAdminMode ? 'Studio Admin' : 'Studio Team Member');
  const activeIdentityLabel = matchedMember
    ? `${matchedMember.fullName} · ${matchedMember.jobTitle}`
    : `${displayName} · ${STUDIO_INFO.brandName}`;

  const visibleCount = adminMembers.filter((m) => m.isVisible !== false).length;
  const hiddenCount = adminMembers.length - visibleCount;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (!isStudioAdminMode) {
      if (!accountEmail.trim() || !accountEmail.includes('@')) {
        setAuthError('Enter your registered email address, or switch to Sign Up if you are a new member.');
        return;
      }
      if (!passcode) {
        setAuthError('Please enter your password.');
        return;
      }
      setAuthBusy(true);
      const res = await onLoginTeamMember(accountEmail.trim(), passcode);
      if (res.ok && res.token && rememberMe) {
        await onEnrollBiometric(res.member?.fullName || accountEmail.trim(), res.token);
      }
      setAuthBusy(false);
      if (!res.ok) {
        setAuthError(res.error || 'Invalid email or password.');
        return;
      }
      setPasscode('');
      return;
    }

    if (!accountEmail.trim()) {
      setAuthError('Please enter your Studio Admin email address.');
      return;
    }

    if (needsInitialClaim) {
      if (passcode.length < 8) {
        setAuthError('Create a password with at least 8 characters.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setAuthError('Passwords do not match.');
        return;
      }
      setAuthBusy(true);
      const res = await onClaimAdmin(passcode);
      if (res.ok && res.token && rememberMe) {
        await onEnrollBiometric(accountEmail.trim(), res.token);
      }
      setAuthBusy(false);
      if (!res.ok) {
        setAuthError(res.error || 'Could not set admin password.');
        return;
      }
      setPasscode('');
      setConfirmPasscode('');
    } else {
      if (!passcode.trim()) {
        setAuthError('Please enter your admin password.');
        return;
      }
      setAuthBusy(true);
      const res = await onLoginAdmin(passcode);
      if (res.ok && res.token && rememberMe) {
        await onEnrollBiometric(accountEmail.trim(), res.token);
      }
      setAuthBusy(false);
      if (!res.ok) {
        setAuthError(res.error || 'Invalid admin password.');
        return;
      }
      setPasscode('');
    }
  };

  const handleSignupPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAuthError('');
    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      setAuthError('Profile photo must be a JPG, PNG, or WEBP image.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAuthError('Profile photo must be smaller than 5 MB.');
      e.target.value = '';
      return;
    }
    setSignupPhotoBusy(true);
    try {
      const result = await removeImageBackground(file);
      setSignupPhotoOriginalUrl(result.originalDataUrl);
      if (result.method === 'original') {
        setSignupPhotoCutoutUrl('');
        setSignupPhotoUrl(result.dataUrl);
        setSignupPhotoStatus('original');
      } else {
        setSignupPhotoCutoutUrl(result.dataUrl);
        setSignupPhotoUrl(result.dataUrl);
        setSignupPhotoStatus('cutout');
      }
    } catch {
      setAuthError('Could not process selected photo. Try another PNG or JPG file.');
    } finally {
      setSignupPhotoBusy(false);
      e.target.value = '';
    }
  };

  const handleSignupCvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAuthError('');
    const allowedExt = /\.(pdf|doc|docx)$/i.test(file.name);
    const allowedMime = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ].includes(file.type);
    if (!allowedExt && !allowedMime) {
      setAuthError('CV must be a PDF, DOC, or DOCX file.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setAuthError('CV file must be smaller than 4 MB.');
      return;
    }
    const inferredMime =
      file.type ||
      (file.name.toLowerCase().endsWith('.docx')
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : file.name.toLowerCase().endsWith('.doc')
          ? 'application/msword'
          : 'application/pdf');
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setAuthError('Could not read CV file. Please try again.');
        return;
      }
      setSignupCvFileName(file.name);
      setSignupCvMimeType(inferredMime);
      setSignupCvSizeBytes(file.size);
      setSignupCvDataUrl(dataUrl);
    };
    reader.onerror = () => setAuthError('Failed to read CV file.');
    reader.readAsDataURL(file);
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setApplicationSubmittedMsg('');

    if (signupName.trim().length < 2) {
      setAuthError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(signupEmail.trim())) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    const phoneDigits = signupPhone.replace(/\D/g, '');
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      setAuthError('Please enter a valid phone number (7–15 digits).');
      return;
    }
    if (signupRole.trim().length < 2) {
      setAuthError('Please enter the work or role you are applying for.');
      return;
    }
    const trimmedPortfolio = signupPortfolioUrl.trim();
    if (!/^https?:\/\/.+/i.test(trimmedPortfolio)) {
      setAuthError('Please enter your portfolio link starting with https:// or http://.');
      return;
    }
    if (signupBio.trim().length < 10) {
      setAuthError('Please write a short bio (at least 10 characters).');
      return;
    }
    if (!signupPhotoUrl) {
      setAuthError('Please upload your profile photo (JPG, PNG, or WEBP).');
      return;
    }
    if (!signupCvDataUrl || !signupCvFileName) {
      setAuthError('Please upload your CV (PDF, DOC, or DOCX).');
      return;
    }
    if (signupPassword.length < 8) {
      setAuthError('Password must be at least 8 characters.');
      return;
    }
    if (signupPassword !== signupConfirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }

    const skills = signupSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);

    setAuthBusy(true);
    const res = await onSignupTeamMember({
      fullName: signupName.trim(),
      email: signupEmail.trim(),
      phone: signupPhone.trim(),
      jobTitle: signupRole.trim(),
      skills,
      bio: signupBio.trim(),
      portfolioUrl: trimmedPortfolio,
      photoUrl: signupPhotoUrl,
      cvFileName: signupCvFileName,
      cvMimeType: signupCvMimeType,
      cvDataUrl: signupCvDataUrl,
      password: signupPassword,
    });
    setAuthBusy(false);

    if (!res.ok) {
      setAuthError(res.error || 'Could not submit your application.');
      return;
    }

    setApplicationSubmittedMsg(
      res.message ||
        'Application submitted! Studio Admin will review your CV, photo, and details and approve you before your profile is added to the team.'
    );
    setSignupName('');
    setSignupEmail('');
    setSignupPhone('');
    setSignupRole('');
    setSignupSkills('');
    setSignupBio('');
    setSignupPortfolioUrl('');
    setSignupPhotoUrl('');
    setSignupPhotoCutoutUrl('');
    setSignupPhotoOriginalUrl('');
    setSignupPhotoStatus('none');
    setSignupCvFileName('');
    setSignupCvMimeType('');
    setSignupCvSizeBytes(0);
    setSignupCvDataUrl('');
    setSignupPassword('');
    setSignupConfirmPassword('');
    if (signupPhotoInputRef.current) signupPhotoInputRef.current.value = '';
    if (signupCvInputRef.current) signupCvInputRef.current.value = '';
  };

  const handleBeforeFingerprintScan = (): boolean => {
    setAuthError('');

    if (adminStatus.biometricEnrolled) {
      return true;
    }

    if (!isStudioAdminMode) {
      if (!accountEmail.trim() || !accountEmail.includes('@')) {
        setAuthError('Enter your registered member email above, then scan your fingerprint.');
        emailInputRef.current?.focus();
        return false;
      }
      if (!passcode) {
        setAuthError('Enter your member password once above, then scan to unlock and save fingerprint.');
        passcodeInputRef.current?.focus();
        return false;
      }
      return true;
    }

    if (!accountEmail.trim()) {
      setAuthError('Enter your Studio Admin email above, then scan your fingerprint.');
      emailInputRef.current?.focus();
      return false;
    }

    if (needsInitialClaim) {
      if (passcode.length < 8) {
        setAuthError('Create a password (at least 8 characters) above, then scan to unlock.');
        passcodeInputRef.current?.focus();
        return false;
      }
      if (passcode !== confirmPasscode) {
        setAuthError('Passwords do not match. Confirm your password above, then scan.');
        passcodeInputRef.current?.focus();
        return false;
      }
    } else if (!passcode.trim()) {
      setAuthError('Enter your admin password once above, then scan to unlock and save fingerprint.');
      passcodeInputRef.current?.focus();
      return false;
    }

    return true;
  };

  const handleFingerprintComplete = async () => {
    setAuthError('');

    setAuthBusy(true);
    try {
      if (adminStatus.biometricEnrolled) {
        const res = await onLoginWithBiometric();
        if (!res.ok) {
          setAuthError(res.error || 'Biometric login failed. Enter your password to re-verify.');
          onRefreshAdminStatus();
          return;
        }
        if (res.accountLabel && !accountEmail.trim()) {
          setAccountEmail(res.accountLabel);
        }
        return;
      }

      if (!isStudioAdminMode) {
        const res = await onLoginTeamMember(accountEmail.trim(), passcode);
        if (!res.ok) {
          setAuthError(res.error || 'Invalid email or password.');
          return;
        }
        if (res.token) {
          await onEnrollBiometric(res.member?.fullName || accountEmail.trim(), res.token);
        }
        setPasscode('');
        return;
      }

      if (needsInitialClaim) {
        const res = await onClaimAdmin(passcode);
        if (!res.ok) {
          setAuthError(res.error || 'Could not set admin password.');
          return;
        }
        if (res.token) {
          await onEnrollBiometric(accountEmail.trim(), res.token);
        }
        setPasscode('');
        setConfirmPasscode('');
        return;
      }

      const res = await onLoginAdmin(passcode.trim());
      if (!res.ok) {
        setAuthError(res.error || 'Invalid admin password.');
        return;
      }
      if (res.token) {
        await onEnrollBiometric(accountEmail.trim(), res.token);
      }
      setPasscode('');
    } finally {
      setAuthBusy(false);
    }
  };

  if (isAuthenticated && isMemberSession) {
    return (
      <MemberPortalWorkspace
        member={currentMemberProfile}
        publicMembers={publicMembers}
        projects={projects}
        authToken={adminToken}
        adminStatus={adminStatus}
        onRefreshStatus={() => onRefreshAdminStatus({ force: true })}
        onOpenProject={onOpenProject}
        onUpdateOwnProfile={onUpdateOwnProfile}
        onEnrollBiometric={(label) => onEnrollBiometric(label)}
        onRevokeBiometric={onRevokeBiometric}
        onLogout={async () => {
          if (!rememberMe) setAccountEmail('');
          await onLogoutAdmin();
        }}
        onNavigate={onNavigate}
      />
    );
  }

  if (isAuthenticated && !isMemberSession && entryMode === 'admin') {
    return (
      <div className="bg-[#F4F6F4] text-[#101B16] min-h-[75vh] pb-20">
        <section className="bg-[#101B16] text-white border-b border-white/10">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#B9F6CA]">
                  FSD Web Studio · Team Workspace
                </p>
                <h1 className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl tracking-tight mt-1 text-balance">
                  <WordByWordText text={`Welcome back, ${displayName}`} trigger="mount" delay={0.05} stagger={0.095} />
                </h1>
                <p className="mt-2 text-sm text-white/75 flex flex-wrap items-center gap-2 tabular-nums">
                  <span>{activeIdentityLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{adminMembers.length} Profiles</span>
                  <span aria-hidden="true">·</span>
                  <span>{visibleCount} Visible</span>
                  <span aria-hidden="true">·</span>
                  <span>{hiddenCount} Hidden</span>
                  <span aria-hidden="true">·</span>
                  <span>{pendingApplicationsCount} Pending Applications</span>
                  <span aria-hidden="true">·</span>
                  <span>{adminInquiries.length} Orders</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  disabled={biometricBusy}
                  onClick={async () => {
                    setBiometricBusy(true);
                    if (adminStatus.biometricEnrolled) {
                      await onRevokeBiometric();
                    } else {
                      await onEnrollBiometric(displayName);
                    }
                    setBiometricBusy(false);
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    adminStatus.biometricEnrolled
                      ? 'bg-emerald-500/18 hover:bg-emerald-500/28 text-[#B9F6CA] border border-[#B9F6CA]/30'
                      : 'bg-white/10 hover:bg-white/18 text-white'
                  }`}
                >
                  <Fingerprint className="w-3.5 h-3.5 text-[#B9F6CA]" aria-hidden="true" />
                  <span>
                    {biometricBusy
                      ? 'Updating...'
                      : adminStatus.biometricEnrolled
                        ? 'Fingerprint Enabled · Disable'
                        : 'Enable Fingerprint Login'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('team')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/18 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-[#B9F6CA]" aria-hidden="true" />
                  <span>View Public Team</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!rememberMe) setAccountEmail('');
                    await onLogoutAdmin();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#B9F6CA] hover:bg-[#9ef0b5] text-[#101B16] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-1 p-1 bg-white/8 rounded-xl w-fit border border-white/10">
              <button
                type="button"
                onClick={() => setActiveTab('roster')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'roster' ? 'bg-[#B9F6CA] text-[#101B16]' : 'text-white/80 hover:text-white'
                }`}
              >
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>Team Roster ({adminMembers.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('applications')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'applications' ? 'bg-[#B9F6CA] text-[#101B16]' : 'text-white/80 hover:text-white'
                }`}
              >
                <UserCheck className="w-4 h-4" aria-hidden="true" />
                <span>Applications ({adminApplications.length})</span>
                {pendingApplicationsCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                      activeTab === 'applications'
                        ? 'bg-[#101B16] text-[#B9F6CA]'
                        : 'bg-amber-400 text-[#101B16]'
                    }`}
                  >
                    {pendingApplicationsCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'orders' ? 'bg-[#B9F6CA] text-[#101B16]' : 'text-white/80 hover:text-white'
                }`}
              >
                <Inbox className="w-4 h-4" aria-hidden="true" />
                <span>Client Orders ({adminInquiries.length})</span>
              </button>
            </div>
          </div>
        </section>

        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-8">
          {activeTab === 'roster' ? (
            <TeamRosterManager
              adminMembers={adminMembers}
              isLoadingAdminMembers={isLoadingAdminMembers}
              onAddMember={onAddMember}
              onUpdateMember={onUpdateMember}
              onDeleteMember={onDeleteMember}
              onToggleVisibility={onToggleVisibility}
              onReorderMembers={onReorderMembers}
              onResetDefault={onResetDefault}
              showSearchAndFilters
              initialSuccessMessage="Team workspace unlocked."
            />
          ) : activeTab === 'applications' ? (
            <TeamApplicationsPanel
              applications={adminApplications}
              isLoading={isLoadingApplications}
              onApprove={onApproveApplication}
              onReject={onRejectApplication}
              onDelete={onDeleteApplication}
              onDownloadCv={onDownloadApplicationCv}
            />
          ) : (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-[#101B16]/10 p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display font-bold text-lg text-[#101B16]">Client Project Orders</h2>
                  <p className="text-xs text-[#101B16]/65 mt-0.5">
                    Orders submitted through the website inquiry form are logged here and sent via Resend email.
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#101B16]/70 tabular-nums">
                  {adminInquiries.length} Total Order{adminInquiries.length === 1 ? '' : 's'}
                </span>
              </div>

              {isLoadingInquiries ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-32 rounded-2xl bg-white border border-[#101B16]/10 animate-pulse" />
                  ))}
                </div>
              ) : adminInquiries.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#101B16]/10 p-12 text-center space-y-3">
                  <Inbox className="w-8 h-8 text-[#101B16]/40 mx-auto" aria-hidden="true" />
                  <p className="font-display font-bold text-base text-[#101B16]">No orders recorded on this server yet</p>
                  <p className="text-sm text-[#101B16]/65 max-w-md mx-auto">
                    New project briefs submitted through the Contact page will appear here immediately.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {adminInquiries.map((order) => {
                    const formattedDate = new Date(order.createdAt).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    });
                    const replyHref = buildWhatsAppUrl(
                      `Hello ${order.name}, thank you for submitting order ${order.orderCode} for ${order.businessName} with FSD Web Studio.`
                    );

                    return (
                      <div
                        key={order.id}
                        className="bg-white rounded-2xl border border-[#101B16]/10 p-5 sm:p-6 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#101B16]/8">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#101B16]/65 tabular-nums">
                              <span className="font-mono font-bold text-[#101B16]">{order.orderCode}</span>
                              <span aria-hidden="true">·</span>
                              <span>{order.projectType}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#101B16]">{order.budget}</span>
                              <span aria-hidden="true">·</span>
                              <span>{formattedDate}</span>
                            </div>
                            <h3 className="font-display font-bold text-lg text-[#101B16] mt-1">
                              {order.name} — {order.businessName}
                            </h3>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <a
                              href={`mailto:${order.email}?subject=${encodeURIComponent(`Re: ${order.orderCode} — ${order.projectType}`)}`}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F4F6F4] hover:bg-[#e5eae5] text-[#101B16] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                            >
                              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{order.email}</span>
                            </a>
                            <a
                              href={replyHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#B9F6CA] hover:bg-[#9ef0b5] text-[#101B16] text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                            >
                              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>WhatsApp ({order.whatsapp})</span>
                              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                            </a>
                          </div>
                        </div>

                        <p className="text-sm text-[#101B16]/80 leading-relaxed whitespace-pre-wrap">
                          {order.description}
                        </p>

                        {order.selectedScopes.length > 0 && (
                          <p className="text-xs text-[#101B16]/65">
                            <span className="font-semibold text-[#101B16]">Requested Features: </span>
                            {order.selectedScopes.join(' · ')}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <section
      aria-label={isStudioAdminMode ? 'FSD Web Studio Admin Login' : 'FSD Web Studio Team Login'}
      className="relative min-h-[calc(100vh-4rem)] overflow-hidden pt-10 lg:pt-14 pb-0 flex flex-col justify-between"
      style={{
        background: 'linear-gradient(135deg, #FCF8FF 0%, #EFE6FF 50%, #DFCAFF 100%)',
      }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-20 left-[28%] w-[460px] h-[560px] rotate-12 opacity-50"
          style={{
            background: 'linear-gradient(180deg, rgba(255,255,255,0.7) 0%, rgba(167,139,250,0.2) 100%)',
          }}
        />
        {isStudioAdminMode && (
          <div className="absolute -bottom-32 -left-24 w-[420px] h-[360px] rounded-[55%] bg-gradient-to-tr from-[#5B21B6] via-[#6D28D9] to-[#8B5CF6] opacity-90 transition-opacity duration-300" />
        )}
        <div className="absolute -bottom-24 -left-24 w-[440px] h-[440px] rounded-full bg-[#C4B5FD]/35 blur-3xl" />
        <div className="absolute top-1/3 right-[8%] w-[360px] h-[360px] rounded-full bg-[#A855F7]/20 blur-3xl" />
        <div className="hidden lg:grid grid-cols-4 gap-2.5 absolute top-8 right-8 opacity-35">
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i} className="w-1.5 h-1.5 rounded-full bg-[#6D28D9]" />
          ))}
        </div>
      </div>

      <div className="relative max-w-[1220px] w-full mx-auto px-4 sm:px-6 lg:px-8 flex-1 flex items-end">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end w-full">
          <div className="lg:col-span-7 w-full">
            <AnimatePresence mode="wait">
              {isStudioAdminMode ? (
                <motion.div
                  key="studio-admin-view"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3, ease: STUDIO_EASE }}
                  className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end w-full"
                >
                  <div className="md:col-span-7 flex flex-col justify-between pb-10 lg:pb-16 space-y-6">
                    <div>
                      <div className="inline-flex items-center gap-2 text-xs font-bold text-[#5B21B6]">
                        <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Studio Admin · {STUDIO_INFO.brandName}</span>
                      </div>

                      <h1
                        className="mt-3 font-display font-bold tracking-tight leading-[1.12]"
                        style={{ fontSize: 'clamp(1.65rem, 2.75vw, 2.6rem)' }}
                      >
                        <span className="block text-[#111827] whitespace-nowrap">
                          <WordByWordText text={STUDIO_INFO.brandName} trigger="mount" delay={0.05} stagger={0.11} />
                        </span>
                        <span className="block text-[#5B21B6] whitespace-nowrap mt-0.5">
                          <WordByWordText text="Studio Admin" trigger="mount" delay={0.38} stagger={0.11} />
                        </span>
                      </h1>

                      <p className="mt-4 text-sm text-[#374151] leading-relaxed max-w-sm">
                        Access your team dashboard, submit reports, track tasks and work together efficiently.
                      </p>

                      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 max-w-sm">
                        {CAPABILITY_ITEMS.map(({ label, icon: Icon }) => (
                          <div key={label} className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-white/90 border border-[#5B21B6]/15 text-[#5B21B6] flex items-center justify-center shrink-0 shadow-xs">
                              <Icon className="w-4 h-4" aria-hidden="true" />
                            </div>
                            <span className="text-xs font-semibold text-[#1F2937] leading-tight">{label}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 lg:pt-8">
                      <p className="font-display font-bold text-sm sm:text-base text-white/95 drop-shadow-xs">
                        Together Towards a Digital Future
                      </p>
                    </div>
                  </div>

                  <div className="md:col-span-5 flex items-end justify-center select-none">
                    <StudioImage
                      src={STUDIO_ADMIN_PORTRAIT}
                      alt="FSD Web Studio Admin portrait in black three-piece suit and sunglasses"
                      fallbackTitle="Studio Admin"
                      className="w-full max-w-[290px] sm:max-w-[330px] lg:max-w-[360px] max-h-[430px] sm:max-h-[480px] lg:max-h-[530px] h-auto object-contain object-bottom drop-shadow-[0_20px_38px_rgba(46,16,101,0.2)]"
                    />
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="team-group-view"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3, ease: STUDIO_EASE }}
                  className="flex flex-col justify-between pt-2 w-full"
                >
                  <div className="relative max-w-xl pb-6 sm:pb-8">
                    <svg
                      aria-hidden="true"
                      width="136"
                      height="136"
                      viewBox="0 0 40 40"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="hidden sm:block pointer-events-none absolute top-2 right-0 opacity-20"
                    >
                      <path d="M19.5 6L7 21.5H13.5L23 9.8L19.5 6Z" fill="#7C3AED" />
                      <path d="M24.2 11.4L14.5 23.5L19.2 28.5L28.8 16.5L24.2 11.4Z" fill="#6D28D9" />
                      <path d="M29.8 18.2L21.5 28.5H27.8L33 22L29.8 18.2Z" fill="#5B21B6" />
                    </svg>

                    <div className="inline-flex items-center gap-2 text-xs font-bold text-[#5B21B6]">
                      <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Team Portal · {STUDIO_INFO.brandName}</span>
                    </div>

                    <h1
                      className="mt-3 font-display font-extrabold tracking-tight leading-[1.04] text-balance"
                      style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.45rem)' }}
                    >
                      <span className="block text-[#111827] sm:whitespace-nowrap">
                        <WordByWordText text={STUDIO_INFO.brandName} trigger="mount" delay={0.05} stagger={0.11} />
                      </span>
                      <span className="block text-[#5B21B6] sm:whitespace-nowrap mt-0.5">
                        <WordByWordText text="Team Login" trigger="mount" delay={0.38} stagger={0.11} />
                      </span>
                    </h1>

                    <p className="mt-4 text-sm sm:text-base text-[#374151] leading-relaxed max-w-md">
                      Access your team dashboard, submit reports, track orders and work together efficiently.
                    </p>
                  </div>

                  <div className="relative w-full pt-2">
                    {(() => {
                      const liveStrip =
                        selectableMembers.length > 0
                          ? selectableMembers.slice(0, 6).map((m, i) => ({
                              id: m.id,
                              name: m.fullName,
                              designation: m.jobTitle,
                              portrait: m.photoUrl || '',
                              zClass: i % 2 === 0 ? 'z-20' : 'z-10',
                            }))
                          : TEAM_SPOTLIGHT_MEMBERS;
                      const isSolo = liveStrip.length === 1;
                      return (
                        <div
                          className={
                            isSolo
                              ? 'relative flex justify-center items-end w-full h-[240px] sm:h-[300px] lg:h-[340px] select-none'
                              : liveStrip.length <= 3
                                ? 'relative flex justify-center items-end gap-2 sm:gap-4 w-full h-[220px] sm:h-[280px] lg:h-[320px] select-none'
                                : 'relative grid grid-cols-6 items-end w-full h-[210px] sm:h-[280px] lg:h-[340px] select-none'
                          }
                        >
                          {liveStrip.map((member, idx) => {
                            const isSelected =
                              signupName.trim().toLowerCase() === member.name.trim().toLowerCase() ||
                              accountEmail.trim().toLowerCase() === member.name.trim().toLowerCase();
                            const heightClass = isSolo
                              ? 'h-[98%]'
                              : idx === 2 || idx === 3
                                ? 'h-[98%]'
                                : idx === 0 || idx === 4
                                  ? 'h-[92%]'
                                  : 'h-[88%]';

                            return (
                              <button
                                key={member.id}
                                type="button"
                                onClick={() => {
                                  setTeamAuthMode('signup');
                                  setSignupName(member.name);
                                  setSignupRole(member.designation);
                                  setAuthError('');
                                }}
                                title={`Register or sign in as ${member.name}`}
                                className={`group relative ${heightClass} ${
                                  isSolo
                                    ? 'w-[240px] sm:w-[270px]'
                                    : liveStrip.length <= 3
                                      ? 'w-[140px] sm:w-[190px]'
                                      : 'w-[132%] -ml-[16%]'
                                } flex items-end justify-center cursor-pointer transition-transform duration-300 hover:scale-[1.03] ${member.zClass}`}
                              >
                                <StudioImage
                                  src={member.portrait}
                                  alt={`${member.name} — ${member.designation}`}
                                  fallbackTitle={member.name}
                                  className={`w-full h-full object-contain object-bottom drop-shadow-[0_12px_24px_rgba(46,16,101,0.22)] transition-all ${
                                    isSelected ? 'brightness-110 scale-[1.03]' : ''
                                  }`}
                                />
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}

                    <div className="relative z-40 -mx-4 sm:-mx-2 rounded-t-2xl bg-gradient-to-r from-[#2E1065] via-[#3B0764] to-[#1E0A45] px-5 py-3.5 text-center border-t border-white/15 shadow-[0_-12px_36px_rgba(46,16,101,0.28)]">
                      <p className="font-display font-extrabold text-xs sm:text-base tracking-[0.28em] text-white uppercase">
                        FSD WEB STUDIO
                      </p>
                      <p className="mt-1 text-[10px] sm:text-xs font-semibold tracking-[0.24em] text-[#DDD6FE] uppercase">
                        DEVELOP · DESIGN · GROW
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: STUDIO_EASE }}
            className="lg:col-span-5 flex justify-center lg:justify-end pb-10 lg:pb-14"
          >
            <div className="w-full max-w-[460px] bg-white rounded-[26px] border border-[#5B21B6]/10 shadow-[0_24px_64px_rgba(91,33,182,0.16)] p-7 sm:p-8">
              <div className="text-center">
                <div className="inline-flex flex-col items-center">
                  <svg
                    width="38"
                    height="38"
                    viewBox="0 0 40 40"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path d="M19.5 6L7 21.5H13.5L23 9.8L19.5 6Z" fill="#5B21B6" />
                    <path d="M24.2 11.4L14.5 23.5L19.2 28.5L28.8 16.5L24.2 11.4Z" fill="#6D28D9" />
                    <path d="M29.8 18.2L21.5 28.5H27.8L33 22L29.8 18.2Z" fill="#7C3AED" />
                  </svg>
                  <div className="mt-2 font-display font-extrabold text-sm tracking-tight">
                    <span className="text-[#5B21B6]">FSD </span>
                    <span className="text-[#111827]">Web Studio</span>
                  </div>
                </div>

                <h2 className="mt-3 font-display font-extrabold text-2xl sm:text-[1.7rem] text-[#111827] tracking-tight">
                  {isStudioAdminMode
                    ? needsInitialClaim
                      ? 'Admin Account Setup'
                      : 'Studio Admin'
                    : teamAuthMode === 'signup'
                      ? 'Team Member Sign Up'
                      : 'Team Login'}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#6B7280]">
                  {isStudioAdminMode
                    ? needsInitialClaim
                      ? 'Set a password to protect your Studio Admin workspace'
                      : 'Sign in with your studio admin credentials'
                    : teamAuthMode === 'signup'
                      ? 'Create your personal account & join the studio team'
                      : 'Sign in with your registered team email & password'}
                </p>
              </div>

              {!isStudioAdminMode && (
                <div
                  role="tablist"
                  aria-label="Team member account action"
                  className="mt-4 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F3F0FA] border border-[#5B21B6]/10"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={teamAuthMode === 'signin'}
                    onClick={() => {
                      setTeamAuthMode('signin');
                      setAuthError('');
                    }}
                    className={`h-9 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                      teamAuthMode === 'signin'
                        ? 'bg-white text-[#5B21B6] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Sign In</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={teamAuthMode === 'signup'}
                    onClick={() => {
                      setTeamAuthMode('signup');
                      setAuthError('');
                    }}
                    className={`h-9 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                      teamAuthMode === 'signup'
                        ? 'bg-[#5B21B6] text-white shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Apply to Join</span>
                  </button>
                </div>
              )}

              {(isStudioAdminMode || teamAuthMode === 'signin') && (
                <div
                  role="tablist"
                  aria-label="Sign-in method"
                  className="mt-3.5 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F3F0FA] border border-[#5B21B6]/10"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMethod === 'password'}
                    onClick={() => {
                      setAuthMethod('password');
                      setAuthError('');
                    }}
                    className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                      authMethod === 'password'
                        ? 'bg-white text-[#5B21B6] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Password</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMethod === 'fingerprint'}
                    onClick={() => {
                      setAuthMethod('fingerprint');
                      setAuthError('');
                    }}
                    className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                      authMethod === 'fingerprint'
                        ? 'bg-[#07131F] text-cyan-200 shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    <Fingerprint className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Fingerprint Scan</span>
                  </button>
                </div>
              )}

              {backendState === 'checking' && !adminApiAvailable ? (
                <div className="mt-4 p-3.5 rounded-xl bg-[#F5F3FF] border border-[#5B21B6]/20 text-xs text-[#4C1D95] flex items-center gap-2.5">
                  <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
                  <span>Checking Team Login backend connection...</span>
                </div>
              ) : (backendState === 'error' || !adminApiAvailable) ? (
                <div
                  role="alert"
                  className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2.5"
                >
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                    <span>
                      {backendError ||
                        'Unable to reach the Team Login backend. Wait a moment or click Retry.'}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={retryingBackend}
                    onClick={() => void handleRetryBackend()}
                    className="px-3 py-1.5 rounded-lg bg-amber-900 hover:bg-amber-800 disabled:opacity-60 text-white text-[11px] font-bold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {retryingBackend && <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />}
                    <span>{retryingBackend ? 'Connecting...' : 'Retry'}</span>
                  </button>
                </div>
              ) : reconnectedBanner ? (
                <div
                  role="status"
                  className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2"
                >
                  <Check className="w-4 h-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span>Connected to Team Login backend. You can sign in now.</span>
                </div>
              ) : null}

              {!isStudioAdminMode && teamAuthMode === 'signup' ? (
                applicationSubmittedMsg ? (
                  <div className="mt-5 p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
                      <UserCheck className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <h3 className="font-display font-bold text-base text-[#101B16]">
                      Application Sent for Admin Approval
                    </h3>
                    <p className="text-xs text-[#101B16]/75 leading-relaxed">
                      {applicationSubmittedMsg}
                    </p>
                    <p className="text-[11px] font-medium text-emerald-800">
                      Once Studio Admin approves you, sign in with your email and password.
                    </p>
                    <div className="pt-1 flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setApplicationSubmittedMsg('');
                          setTeamAuthMode('signin');
                        }}
                        className="px-4 py-2 rounded-xl bg-[#101B16] text-[#B9F6CA] text-xs font-bold cursor-pointer"
                      >
                        Go to Sign In
                      </button>
                      <button
                        type="button"
                        onClick={() => setApplicationSubmittedMsg('')}
                        className="px-4 py-2 rounded-xl bg-white border border-emerald-200 text-[#101B16] text-xs font-semibold cursor-pointer"
                      >
                        Submit Another
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSignupSubmit} className="mt-4 space-y-2.5">
                    <div className="p-2.5 rounded-xl bg-[#F5F3FF] border border-[#5B21B6]/15 text-[11px] text-[#4C1D95] font-medium">
                      Submit your CV, photo, phone, role, and portfolio link. Your profile will appear on the website only after Studio Admin approves it.
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="team-signup-name" className="sr-only">
                          Full Name
                        </label>
                        <div className="relative flex items-center">
                          <User
                            className="w-4 h-4 text-[#6B7280] absolute left-3 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="team-signup-name"
                            type="text"
                            required
                            value={signupName}
                            onChange={(e) => {
                              setSignupName(e.target.value);
                              if (authError) setAuthError('');
                            }}
                            placeholder="Full Name *"
                            className="w-full h-10 pl-9 pr-3 text-xs sm:text-sm rounded-xl bg-[#FAFAFC] text-[#111827] placeholder:text-[#9CA3AF] border border-[#E5E7EB] focus:border-[#5B21B6] focus:bg-white focus:outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="team-signup-role" className="sr-only">
                          Applying For / Role
                        </label>
                        <div className="relative flex items-center">
                          <Briefcase
                            className="w-4 h-4 text-[#6B7280] absolute left-3 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="team-signup-role"
                            list="fsd-team-roles"
                            type="text"
                            required
                            value={signupRole}
                            onChange={(e) => {
                              setSignupRole(e.target.value);
                              if (authError) setAuthError('');
                            }}
                            placeholder="Role / Position *"
                            className="w-full h-10 pl-9 pr-3 text-xs sm:text-sm rounded-xl bg-[#FAFAFC] text-[#111827] placeholder:text-[#9CA3AF] border border-[#E5E7EB] focus:border-[#5B21B6] focus:bg-white focus:outline-none transition-all"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-[#6B7280] mr-0.5">
                        Quick role:
                      </span>
                      {QUICK_APPLY_ROLES.map((role) => {
                        const selected =
                          signupRole.trim().toLowerCase() === role.value.toLowerCase();
                        return (
                          <button
                            key={role.label}
                            type="button"
                            onClick={() => {
                              setSignupRole(role.value);
                              if (authError) setAuthError('');
                            }}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#5B21B6] text-white border-[#5B21B6]'
                                : 'bg-[#F5F3FF] hover:bg-[#EDE9FE] text-[#4C1D95] border-[#5B21B6]/20'
                            }`}
                          >
                            {role.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="team-signup-email" className="sr-only">
                          Email Address
                        </label>
                        <div className="relative flex items-center">
                          <Mail
                            className="w-4 h-4 text-[#6B7280] absolute left-3 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="team-signup-email"
                            type="email"
                            required
                            value={signupEmail}
                            onChange={(e) => {
                              setSignupEmail(e.target.value);
                              if (authError) setAuthError('');
                            }}
                            autoComplete="email"
                            placeholder="Email address *"
                            className="w-full h-10 pl-9 pr-3 text-xs sm:text-sm rounded-xl bg-[#FAFAFC] text-[#111827] placeholder:text-[#9CA3AF] border border-[#E5E7EB] focus:border-[#5B21B6] focus:bg-white focus:outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="team-signup-phone" className="sr-only">
                          Phone Number
                        </label>
                        <div className="relative flex items-center">
                          <Phone
                            className="w-4 h-4 text-[#6B7280] absolute left-3 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="team-signup-phone"
                            type="tel"
                            required
                            value={signupPhone}
                            onChange={(e) => {
                              setSignupPhone(e.target.value);
                              if (authError) setAuthError('');
                            }}
                            autoComplete="tel"
                            placeholder="Phone / WhatsApp *"
                            className="w-full h-10 pl-9 pr-3 text-xs sm:text-sm rounded-xl bg-[#FAFAFC] text-[#111827] placeholder:text-[#9CA3AF] border border-[#E5E7EB] focus:border-[#5B21B6] focus:bg-white focus:outline-none transition-all"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="team-signup-portfolio" className="sr-only">
                          Portfolio Link
                        </label>
                        <div className="relative flex items-center">
                          <Globe
                            className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="team-signup-portfolio"
                            type="url"
                            required
                            value={signupPortfolioUrl}
                            onChange={(e) => {
                              setSignupPortfolioUrl(e.target.value);
                              if (authError) setAuthError('');
                            }}
                            placeholder="Portfolio URL (https://...) *"
                            className="w-full h-10 pl-8 pr-3 text-xs sm:text-sm rounded-xl bg-[#FAFAFC] text-[#111827] placeholder:text-[#9CA3AF] border border-[#E5E7EB] focus:border-[#5B21B6] focus:bg-white focus:outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="team-signup-skills" className="sr-only">
                          Skills
                        </label>
                        <input
                          id="team-signup-skills"
                          type="text"
                          value={signupSkills}
                          onChange={(e) => setSignupSkills(e.target.value)}
                          placeholder="Skills (React, Figma...)"
                          className="w-full h-10 px-3 text-xs sm:text-sm rounded-xl bg-[#FAFAFC] text-[#111827] placeholder:text-[#9CA3AF] border border-[#E5E7EB] focus:border-[#5B21B6] focus:bg-white focus:outline-none transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="team-signup-bio" className="sr-only">
                        Short Bio & Experience
                      </label>
                      <textarea
                        id="team-signup-bio"
                        rows={2}
                        required
                        value={signupBio}
                        onChange={(e) => {
                          setSignupBio(e.target.value);
                          if (authError) setAuthError('');
                        }}
                        placeholder="Short bio about your skills & experience (10+ chars) *"
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-[#FAFAFC] text-[#111827] placeholder:text-[#9CA3AF] border border-[#E5E7EB] focus:border-[#5B21B6] focus:bg-white focus:outline-none transition-all resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <input
                          ref={signupPhotoInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleSignupPhotoChange}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={signupPhotoBusy}
                          onClick={() => signupPhotoInputRef.current?.click()}
                          className={`w-full min-h-[46px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-75 disabled:cursor-wait ${
                            signupPhotoUrl
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                              : 'bg-[#F5F3FF] hover:bg-[#EDE9FE] border-[#5B21B6]/20 text-[#5B21B6]'
                          }`}
                        >
                          {signupPhotoBusy ? (
                            <Loader2 className="w-4 h-4 shrink-0 animate-spin text-[#5B21B6]" aria-hidden="true" />
                          ) : signupPhotoUrl ? (
                            <img
                              src={signupPhotoUrl}
                              alt="Preview"
                              className="w-8 h-8 rounded-lg object-contain object-bottom shrink-0 border border-emerald-300 bg-gradient-to-b from-[#EDE8FC] via-[#D9CFF6] to-[#B7A5EC]"
                            />
                          ) : (
                            <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                          )}
                          <span className="truncate flex-1 text-left">
                            {signupPhotoBusy
                              ? 'Removing BG...'
                              : signupPhotoUrl
                                ? signupPhotoStatus === 'cutout'
                                  ? 'BG Removed ✓'
                                  : 'Photo Uploaded *'
                                : 'Upload Photo *'}
                          </span>
                        </button>
                        {!signupPhotoBusy && signupPhotoCutoutUrl && signupPhotoOriginalUrl && signupPhotoCutoutUrl !== signupPhotoOriginalUrl && (
                          <div className="mt-1 flex items-center justify-between px-1 text-[10px] font-semibold">
                            <span className="text-emerald-700">
                              {signupPhotoStatus === 'cutout' ? 'Transparent PNG' : 'Original photo'}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                if (signupPhotoStatus === 'cutout') {
                                  setSignupPhotoUrl(signupPhotoOriginalUrl);
                                  setSignupPhotoStatus('original');
                                } else {
                                  setSignupPhotoUrl(signupPhotoCutoutUrl);
                                  setSignupPhotoStatus('cutout');
                                }
                              }}
                              className="text-[#5B21B6] hover:underline cursor-pointer"
                            >
                              {signupPhotoStatus === 'cutout' ? 'Use Original' : 'Remove BG'}
                            </button>
                          </div>
                        )}
                      </div>

                      <div>
                        <input
                          ref={signupCvInputRef}
                          type="file"
                          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                          onChange={handleSignupCvChange}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => signupCvInputRef.current?.click()}
                          className={`w-full min-h-[46px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                            signupCvDataUrl
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                              : 'bg-[#F5F3FF] hover:bg-[#EDE9FE] border-[#5B21B6]/20 text-[#5B21B6]'
                          }`}
                        >
                          <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span className="truncate flex-1 text-left">
                            {signupCvFileName
                              ? `${signupCvFileName} (${(signupCvSizeBytes / 1024).toFixed(0)} KB)`
                              : 'Upload CV (PDF/DOC) *'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="team-signup-password" className="sr-only">
                          Create Password
                        </label>
                        <div className="relative flex items-center">
                          <Lock
                            className="w-4 h-4 text-[#6B7280] absolute left-3 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="team-signup-password"
                            type={showPasscode ? 'text' : 'password'}
                            required
                            value={signupPassword}
                            onChange={(e) => {
                              setSignupPassword(e.target.value);
                              if (authError) setAuthError('');
                            }}
                            autoComplete="new-password"
                            placeholder="Password (8+) *"
                            className="w-full h-10 pl-9 pr-9 text-xs sm:text-sm rounded-xl bg-[#FAFAFC] text-[#111827] placeholder:text-[#9CA3AF] border border-[#E5E7EB] focus:border-[#5B21B6] focus:bg-white focus:outline-none transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPasscode((prev) => !prev)}
                            aria-label={showPasscode ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                          >
                            {showPasscode ? (
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="team-signup-confirm" className="sr-only">
                          Confirm Password
                        </label>
                        <div className="relative flex items-center">
                          <ShieldCheck
                            className="w-4 h-4 text-[#6B7280] absolute left-3 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="team-signup-confirm"
                            type={showPasscode ? 'text' : 'password'}
                            required
                            value={signupConfirmPassword}
                            onChange={(e) => {
                              setSignupConfirmPassword(e.target.value);
                              if (authError) setAuthError('');
                            }}
                            autoComplete="new-password"
                            placeholder="Confirm password *"
                            className="w-full h-10 pl-9 pr-3 text-xs sm:text-sm rounded-xl bg-[#FAFAFC] text-[#111827] placeholder:text-[#9CA3AF] border border-[#E5E7EB] focus:border-[#5B21B6] focus:bg-white focus:outline-none transition-all"
                          />
                        </div>
                      </div>
                    </div>

                    {authError && (
                      <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{authError}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full h-11 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] hover:from-[#4C1D95] hover:to-[#6D28D9] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_12px_28px_rgba(91,33,182,0.28)] transition-all cursor-pointer"
                    >
                      {authBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <UserPlus className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>{authBusy ? 'Submitting Application...' : 'Submit Application for Approval'}</span>
                    </button>

                    <p className="text-center text-xs text-[#6B7280] pt-1">
                      Already approved?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setTeamAuthMode('signin');
                          setAuthError('');
                        }}
                        className="font-bold text-[#5B21B6] hover:underline cursor-pointer"
                      >
                        Sign In
                      </button>
                    </p>
                  </form>
                )
              ) : authMethod === 'fingerprint' ? (
                <div className="mt-5 space-y-3.5">
                  {!adminStatus.biometricEnrolled ? (
                    <div className="space-y-2.5">
                      <div>
                        <label htmlFor="fingerprint-team-email" className="sr-only">
                          Email address
                        </label>
                        <div className="relative flex items-center">
                          <Mail
                            className="w-4 h-4 text-[#6B7280] absolute left-3.5 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            ref={emailInputRef}
                            id="fingerprint-team-email"
                            list={isStudioAdminMode ? 'fsd-team-accounts' : undefined}
                            type="email"
                            value={accountEmail}
                            onChange={(e) => {
                              setAccountEmail(e.target.value);
                              if (authError) setAuthError('');
                            }}
                            autoComplete="username"
                            placeholder={
                              isStudioAdminMode ? 'Enter Studio Admin email' : 'Enter your registered email'
                            }
                            className="w-full h-10 pl-10 pr-4 text-sm rounded-xl bg-[#FAFAFC] text-[#111827] placeholder:text-[#9CA3AF] border border-[#E5E7EB] focus:border-[#5B21B6] focus:bg-white focus:outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="fingerprint-team-password" className="sr-only">
                          {needsInitialClaim ? 'Create password' : 'Password'}
                        </label>
                        <div className="relative flex items-center">
                          <Lock
                            className="w-4 h-4 text-[#6B7280] absolute left-3.5 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            ref={passcodeInputRef}
                            id="fingerprint-team-password"
                            type={showPasscode ? 'text' : 'password'}
                            value={passcode}
                            onChange={(e) => {
                              setPasscode(e.target.value);
                              if (authError) setAuthError('');
                            }}
                            autoComplete={needsInitialClaim ? 'new-password' : 'current-password'}
                            placeholder={
                              needsInitialClaim
                                ? 'Create admin password (8+ chars)'
                                : 'Enter your password once'
                            }
                            className="w-full h-10 pl-10 pr-10 text-sm rounded-xl bg-[#FAFAFC] text-[#111827] placeholder:text-[#9CA3AF] border border-[#E5E7EB] focus:border-[#5B21B6] focus:bg-white focus:outline-none transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPasscode((prev) => !prev)}
                            aria-label={showPasscode ? 'Hide password' : 'Show password'}
                            className="absolute right-3 p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                          >
                            {showPasscode ? (
                              <Eye className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <EyeOff className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>

                      {needsInitialClaim && (
                        <div>
                          <label htmlFor="fingerprint-confirm-password" className="sr-only">
                            Confirm password
                          </label>
                          <div className="relative flex items-center">
                            <ShieldCheck
                              className="w-4 h-4 text-[#6B7280] absolute left-3.5 pointer-events-none"
                              aria-hidden="true"
                            />
                            <input
                              id="fingerprint-confirm-password"
                              type={showPasscode ? 'text' : 'password'}
                              value={confirmPasscode}
                              onChange={(e) => {
                                setConfirmPasscode(e.target.value);
                                if (authError) setAuthError('');
                              }}
                              autoComplete="new-password"
                              placeholder="Confirm password"
                              className="w-full h-10 pl-10 pr-4 text-sm rounded-xl bg-[#FAFAFC] text-[#111827] placeholder:text-[#9CA3AF] border border-[#E5E7EB] focus:border-[#5B21B6] focus:bg-white focus:outline-none transition-all"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="px-3.5 py-2.5 rounded-xl bg-[#F5F3FF] border border-[#5B21B6]/15 flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#4C1D95] truncate">
                        Fingerprint active · {displayName}
                      </span>
                      <span className="text-[11px] font-medium text-[#6B7280] whitespace-nowrap shrink-0">
                        1-Tap Unlock
                      </span>
                    </div>
                  )}

                  {authError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{authError}</span>
                    </div>
                  )}

                  <FingerprintScanner
                    compact
                    onBeforeScan={handleBeforeFingerprintScan}
                    onScanComplete={handleFingerprintComplete}
                    onScanReset={() => {
                      setAuthError('');
                    }}
                    isAuthenticating={authBusy}
                    idleActionLabel={adminStatus.biometricEnrolled ? 'Scan & Sign In' : 'Scan & Unlock'}
                    statusLabel={isStudioAdminMode ? 'Verified · Opening Admin' : 'Verified · Opening Portal'}
                  />
                </div>
              ) : (
                <form onSubmit={handleAuthSubmit} className="mt-5 space-y-3.5">
                  <div>
                    <label htmlFor="team-login-email" className="sr-only">
                      Email address
                    </label>
                    <div className="relative flex items-center">
                      <Mail
                        className="w-4 h-4 text-[#6B7280] absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        ref={emailInputRef}
                        id="team-login-email"
                        list={isStudioAdminMode ? 'fsd-team-accounts' : undefined}
                        type="email"
                        value={accountEmail}
                        onChange={(e) => {
                          setAccountEmail(e.target.value);
                          if (authError) setAuthError('');
                        }}
                        autoComplete="username"
                        placeholder={
                          isStudioAdminMode ? 'Studio Admin email address' : 'Enter your registered email'
                        }
                        className="w-full h-11 pl-10 pr-4 text-sm rounded-xl bg-[#FAFAFC] text-[#111827] placeholder:text-[#9CA3AF] border border-[#E5E7EB] focus:border-[#5B21B6] focus:bg-white focus:outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="team-login-password" className="sr-only">
                      {needsInitialClaim ? 'Create password' : 'Password'}
                    </label>
                    <div className="relative flex items-center">
                      <Lock
                        className="w-4 h-4 text-[#6B7280] absolute left-3.5 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        ref={passcodeInputRef}
                        id="team-login-password"
                        type={showPasscode ? 'text' : 'password'}
                        value={passcode}
                        onChange={(e) => {
                          setPasscode(e.target.value);
                          if (authError) setAuthError('');
                        }}
                        autoComplete={needsInitialClaim ? 'new-password' : 'current-password'}
                        placeholder={needsInitialClaim ? 'Create password (8+ chars)' : 'Enter your password'}
                        className="w-full h-11 pl-10 pr-11 text-sm rounded-xl bg-[#FAFAFC] text-[#111827] placeholder:text-[#9CA3AF] border border-[#E5E7EB] focus:border-[#5B21B6] focus:bg-white focus:outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasscode((prev) => !prev)}
                        aria-label={showPasscode ? 'Hide password' : 'Show password'}
                        className="absolute right-3 p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                      >
                        {showPasscode ? (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {needsInitialClaim && (
                    <div>
                      <label htmlFor="team-login-confirm-password" className="sr-only">
                        Confirm password
                      </label>
                      <div className="relative flex items-center">
                        <ShieldCheck
                          className="w-4 h-4 text-[#6B7280] absolute left-3.5 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          id="team-login-confirm-password"
                          type={showPasscode ? 'text' : 'password'}
                          value={confirmPasscode}
                          onChange={(e) => {
                            setConfirmPasscode(e.target.value);
                            if (authError) setAuthError('');
                          }}
                          autoComplete="new-password"
                          placeholder="Confirm password"
                          className="w-full h-11 pl-10 pr-4 text-sm rounded-xl bg-[#FAFAFC] text-[#111827] placeholder:text-[#9CA3AF] border border-[#E5E7EB] focus:border-[#5B21B6] focus:bg-white focus:outline-none transition-all"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3 text-xs pt-0.5">
                    <label className="inline-flex items-center gap-2 text-[#4B5563] cursor-pointer select-none">
                      <span className="relative inline-flex items-center justify-center">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="peer sr-only"
                        />
                        <span className="w-4 h-4 rounded border border-[#D1D5DB] peer-checked:bg-[#5B21B6] peer-checked:border-[#5B21B6] flex items-center justify-center transition-colors">
                          {rememberMe && <Check className="w-3 h-3 text-white" aria-hidden="true" />}
                        </span>
                      </span>
                      <span>Remember me</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMethod('fingerprint');
                        setAuthError('');
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-[#5B21B6] hover:text-[#4C1D95] transition-colors cursor-pointer"
                    >
                      <Fingerprint className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Use Fingerprint</span>
                    </button>
                  </div>

                  {authError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{authError}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2.5">
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="flex-1 h-11 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] hover:from-[#4C1D95] hover:to-[#6D28D9] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_12px_28px_rgba(91,33,182,0.28)] transition-all cursor-pointer"
                    >
                      {authBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>{authBusy ? 'Signing In...' : needsInitialClaim ? 'Set Password & Sign In' : 'Sign In'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMethod('fingerprint');
                        setAuthError('');
                      }}
                      aria-label="Open fingerprint scanner"
                      title="Open fingerprint scanner"
                      className="w-11 h-11 shrink-0 rounded-xl bg-[#07131F] hover:bg-[#0D2136] text-cyan-300 border border-cyan-400/40 inline-flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                    >
                      <Fingerprint className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </div>

                  {!isStudioAdminMode && (
                    <p className="text-center text-xs text-[#6B7280] pt-1">
                      New team member?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setTeamAuthMode('signup');
                          setAuthError('');
                        }}
                        className="font-bold text-[#5B21B6] hover:underline cursor-pointer"
                      >
                        Create your account
                      </button>
                    </p>
                  )}
                </form>
              )}

              {isStudioAdminMode && (
                <datalist id="fsd-team-accounts">
                  <option value={STUDIO_INFO.email}>Studio Admin Account</option>
                </datalist>
              )}
              <datalist id="fsd-team-roles">
                {ROLE_SUGGESTIONS.map((role) => (
                  <option key={role} value={role} />
                ))}
              </datalist>

              <div className="mt-5 py-2.5 px-4 rounded-xl bg-[#F5F3FF] border border-[#5B21B6]/15 flex items-center justify-center gap-2 text-xs font-semibold text-[#4C1D95]">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Secure & Protected · {STUDIO_INFO.brandName} Team</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
