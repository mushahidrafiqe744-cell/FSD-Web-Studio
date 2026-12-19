import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { BackToTopButton } from '@/components/BackToTopButton';
import { CustomCursor } from '@/components/CustomCursor';
import { Footer } from '@/components/Footer';
import { IntroPreloader } from '@/components/IntroPreloader';
import { STUDIO_EASE } from '@/components/MotionPrimitives';
import { Navbar } from '@/components/Navbar';
import { ProjectModal } from '@/components/ProjectModal';
import { OfflineIndicator } from '@/components/PWAInstallButton';
import { scrollToTop, SmoothScrollController } from '@/components/SmoothScrollController';
import { WhatsAppFloatingButton } from '@/components/WhatsAppFloatingButton';
import { DEFAULT_PROJECTS, DEFAULT_TEAM_MEMBERS } from '@/data/studioData';
import { useRegisterServiceWorker } from '@/hooks/usePWAInstall';
import type {
  AdminStatus,
  InquiryRecord,
  MemberProfileUpdatePayload,
  PageId,
  ProjectItem,
  TeamApplicationSummary,
  TeamMember,
  TeamSignupPayload,
} from '@/types';

const PAGE_ROUTES: Record<PageId, string> = {
  home: '/',
  about: '/about',
  team: '/team',
  'team-login': '/team-login',
  services: '/services',
  projects: '/projects',
  contact: '/contact',
};

const PAGE_TITLES: Record<PageId, string> = {
  home: 'FSD Web Studio — Building Digital Futures.',
  about: 'About | FSD Web Studio',
  team: 'Our Team | FSD Web Studio',
  'team-login': 'Team Login | FSD Web Studio',
  services: 'Services | FSD Web Studio',
  projects: 'Projects | FSD Web Studio',
  contact: 'Contact | FSD Web Studio',
};

function pathnameToPage(pathname: string | null): PageId {
  switch (pathname) {
    case '/about':
      return 'about';
    case '/team':
      return 'team';
    case '/team-login':
      return 'team-login';
    case '/services':
      return 'services';
    case '/projects':
      return 'projects';
    case '/contact':
      return 'contact';
    default:
      return 'home';
  }
}

interface StudioContextValue {
  currentPage: PageId;
  preselectedService: string;
  projects: ProjectItem[];
  isLoadingProjects: boolean;
  isModalOpen: boolean;
  teamMembers: TeamMember[];
  isLoadingTeam: boolean;
  adminToken: string | null;
  adminStatus: AdminStatus;
  adminMembers: TeamMember[];
  currentMemberProfile: TeamMember | null;
  isLoadingAdminMembers: boolean;
  adminInquiries: InquiryRecord[];
  isLoadingInquiries: boolean;
  adminApplications: TeamApplicationSummary[];
  isLoadingApplications: boolean;
  pendingApplicationsCount: number;
  adminApiAvailable: boolean;
  navigate: (page: PageId, preselectedService?: string) => void;
  openProject: (project: ProjectItem, initialTab?: 'details' | 'live') => void;
  refreshAdminStatus: () => Promise<void>;
  claimAdmin: (passcode: string) => Promise<{ ok: boolean; token?: string; error?: string }>;
  loginAdmin: (passcode: string) => Promise<{ ok: boolean; token?: string; error?: string }>;
  signupTeamMember: (
    payload: TeamSignupPayload
  ) => Promise<{ ok: boolean; pendingApproval?: boolean; message?: string; error?: string }>;
  loginTeamMember: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; token?: string; member?: TeamMember; error?: string }>;
  updateOwnMemberProfile: (
    payload: MemberProfileUpdatePayload
  ) => Promise<{ ok: boolean; member?: TeamMember; error?: string }>;
  loginWithBiometric: () => Promise<{ ok: boolean; role?: 'admin' | 'member'; accountLabel?: string; error?: string }>;
  enrollBiometric: (accountLabel?: string, tokenOverride?: string) => Promise<{ ok: boolean; error?: string }>;
  revokeBiometric: () => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
  addTeamMember: (member: Omit<TeamMember, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  updateTeamMember: (member: TeamMember) => Promise<{ ok: boolean; error?: string }>;
  deleteTeamMember: (id: string) => Promise<{ ok: boolean; error?: string }>;
  toggleTeamVisibility: (id: string, isVisible: boolean) => Promise<{ ok: boolean; error?: string }>;
  reorderTeam: (orderedIds: string[]) => Promise<{ ok: boolean; error?: string }>;
  resetTeam: () => Promise<{ ok: boolean; error?: string }>;
  approveApplication: (id: string, adminNote?: string) => Promise<{ ok: boolean; error?: string }>;
  rejectApplication: (id: string, adminNote?: string) => Promise<{ ok: boolean; error?: string }>;
  deleteApplication: (id: string) => Promise<{ ok: boolean; error?: string }>;
  downloadApplicationCv: (id: string, fallbackFileName: string) => Promise<{ ok: boolean; error?: string }>;
  addProject: (project: Omit<ProjectItem, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  updateProject: (project: ProjectItem) => Promise<{ ok: boolean; error?: string }>;
  deleteProject: (id: string) => Promise<{ ok: boolean; error?: string }>;
  resetProjects: () => Promise<{ ok: boolean; error?: string }>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio must be used inside StudioProvider.');
  }
  return ctx;
}

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const currentPage = pathnameToPage(pathname);

  useRegisterServiceWorker();

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = PAGE_TITLES[currentPage] || PAGE_TITLES.home;
    }
  }, [currentPage]);

  const [preselectedService, setPreselectedService] = useState('');
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [modalInitialTab, setModalInitialTab] = useState<'details' | 'live'>('details');

  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(DEFAULT_TEAM_MEMBERS);
  const [isLoadingTeam, setIsLoadingTeam] = useState(true);

  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<AdminStatus>({
    envConfigured: false,
    claimed: false,
    authenticated: false,
  });
  const [adminMembers, setAdminMembers] = useState<TeamMember[]>(DEFAULT_TEAM_MEMBERS);
  const [currentMemberProfile, setCurrentMemberProfile] = useState<TeamMember | null>(null);
  const [isLoadingAdminMembers, setIsLoadingAdminMembers] = useState(false);
  const [adminInquiries, setAdminInquiries] = useState<InquiryRecord[]>([]);
  const [isLoadingInquiries, setIsLoadingInquiries] = useState(false);
  const [adminApplications, setAdminApplications] = useState<TeamApplicationSummary[]>([]);
  const [isLoadingApplications, setIsLoadingApplications] = useState(false);
  const [adminApiAvailable, setAdminApiAvailable] = useState(true);

  const [projects, setProjects] = useState<ProjectItem[]>(DEFAULT_PROJECTS);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);

  useEffect(() => {
    const hash = window.location.hash.replace('#', '') as PageId;
    if (hash && hash !== 'home' && PAGE_ROUTES[hash]) {
      const target = PAGE_ROUTES[hash];
      window.history.replaceState(null, '', target);
      setPathname(target);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsLoadingTeam(true);
    fetch('/api/team')
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) {
          return Promise.reject(new Error('Non-JSON response'));
        }
        return res.json();
      })
      .then((data) => {
        if (!cancelled && Array.isArray(data.members) && data.members.length > 0) {
          setTeamMembers(data.members);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsLoadingTeam(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsLoadingProjects(true);
    fetch('/api/projects')
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) {
          return Promise.reject(new Error('Non-JSON response'));
        }
        return res.json();
      })
      .then((data) => {
        if (!cancelled && Array.isArray(data.projects) && data.projects.length > 0) {
          setProjects(data.projects);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsLoadingProjects(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchAdminInquiries = useCallback(async (token: string) => {
    setIsLoadingInquiries(true);
    try {
      const res = await fetch('/api/admin/inquiries', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) return;
      const data = await res.json();
      if (Array.isArray(data.inquiries)) {
        setAdminInquiries(data.inquiries);
      }
    } catch {
      // ignore network error
    } finally {
      setIsLoadingInquiries(false);
    }
  }, []);

  const fetchAdminApplications = useCallback(async (token: string) => {
    setIsLoadingApplications(true);
    try {
      const res = await fetch('/api/admin/applications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) return;
      const data = await res.json();
      if (Array.isArray(data.applications)) {
        setAdminApplications(data.applications);
      }
    } catch {
      // ignore network error
    } finally {
      setIsLoadingApplications(false);
    }
  }, []);

  const fetchAdminTeam = useCallback(async (token: string) => {
    setIsLoadingAdminMembers(true);
    try {
      const res = await fetch('/api/admin/team', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        if (res.status === 401) {
          setAdminToken(null);
          setAdminStatus((prev) => ({ ...prev, authenticated: false }));
        }
        return;
      }
      const data = await res.json();
      if (Array.isArray(data.members)) setAdminMembers(data.members);
      if (Array.isArray(data.visibleMembers)) setTeamMembers(data.visibleMembers);
    } catch {
      // ignore network error
    } finally {
      setIsLoadingAdminMembers(false);
    }
  }, []);

  const fetchOwnMemberProfile = useCallback(async (token: string) => {
    try {
      const res = await fetch('/api/team-auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) return;
      const data = await res.json();
      if (data.member) {
        setCurrentMemberProfile(data.member);
      }
    } catch {
      // ignore network error
    }
  }, []);

  const refreshAdminStatus = useCallback(async () => {
    const headers: Record<string, string> = {};
    if (adminToken) headers.Authorization = `Bearer ${adminToken}`;

    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const res = await fetch('/api/admin/status', {
          headers,
          cache: 'no-store',
          credentials: 'same-origin',
        });
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) {
          if (attempt < maxAttempts) {
            await new Promise((r) => setTimeout(r, attempt * 350));
            continue;
          }
          setAdminApiAvailable(false);
          return;
        }
        setAdminApiAvailable(true);
        const data: AdminStatus = await res.json();
        setAdminStatus(data);
        if (data.authenticated && adminToken) {
          if (data.role === 'member') {
            await fetchOwnMemberProfile(adminToken);
          } else {
            await Promise.all([
              fetchAdminTeam(adminToken),
              fetchAdminInquiries(adminToken),
              fetchAdminApplications(adminToken),
            ]);
          }
        } else if (!data.authenticated && adminToken) {
          setAdminToken(null);
          setCurrentMemberProfile(null);
          setAdminInquiries([]);
          setAdminApplications([]);
        }
        return;
      } catch {
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, attempt * 350));
          continue;
        }
        setAdminApiAvailable(false);
      }
    }
  }, [adminToken, fetchAdminApplications, fetchAdminInquiries, fetchAdminTeam, fetchOwnMemberProfile]);

  useEffect(() => {
    const handleReconnect = () => {
      void refreshAdminStatus();
    };
    window.addEventListener('online', handleReconnect);
    window.addEventListener('focus', handleReconnect);
    return () => {
      window.removeEventListener('online', handleReconnect);
      window.removeEventListener('focus', handleReconnect);
    };
  }, [refreshAdminStatus]);

  const claimAdmin = async (passcode: string): Promise<{ ok: boolean; token?: string; error?: string }> => {
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        setAdminApiAvailable(false);
        return { ok: false, error: 'Team backend API is unavailable in static mode.' };
      }
      const data = await res.json();
      if (!res.ok || !data.token) {
        return { ok: false, error: data.error || 'Could not claim admin passcode.' };
      }
      setAdminApiAvailable(true);
      setCurrentMemberProfile(null);
      setAdminToken(data.token);
      setAdminStatus((prev) => ({
        ...prev,
        envConfigured: false,
        claimed: true,
        authenticated: true,
        role: 'admin',
        accountLabel: 'Studio Admin',
      }));
      await Promise.all([
        fetchAdminTeam(data.token),
        fetchAdminInquiries(data.token),
        fetchAdminApplications(data.token),
      ]);
      return { ok: true, token: data.token };
    } catch {
      return { ok: false, error: 'Network error while claiming admin access.' };
    }
  };

  const loginAdmin = async (passcode: string): Promise<{ ok: boolean; token?: string; error?: string }> => {
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        setAdminApiAvailable(false);
        return { ok: false, error: 'Team backend API is unavailable in static mode.' };
      }
      const data = await res.json();
      if (!res.ok || !data.token) {
        return { ok: false, error: data.error || 'Invalid admin passcode.' };
      }
      setAdminApiAvailable(true);
      setCurrentMemberProfile(null);
      setAdminToken(data.token);
      setAdminStatus((prev) => ({
        ...prev,
        claimed: true,
        authenticated: true,
        role: 'admin',
        accountLabel: 'Studio Admin',
      }));
      await Promise.all([
        fetchAdminTeam(data.token),
        fetchAdminInquiries(data.token),
        fetchAdminApplications(data.token),
      ]);
      return { ok: true, token: data.token };
    } catch {
      return { ok: false, error: 'Network error while verifying passcode.' };
    }
  };

  const signupTeamMember = async (
    payload: TeamSignupPayload
  ): Promise<{ ok: boolean; pendingApproval?: boolean; message?: string; error?: string }> => {
    try {
      const res = await fetch('/api/team-applications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'FSD-Web-Studio',
        },
        body: JSON.stringify(payload),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        setAdminApiAvailable(false);
        return { ok: false, error: 'Team backend API is unavailable in static mode.' };
      }
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not submit your application.' };
      }
      setAdminApiAvailable(true);
      return {
        ok: true,
        pendingApproval: true,
        message:
          data.message ||
          'Application submitted! Studio Admin will review your CV, photo, and details before adding you to the team.',
      };
    } catch {
      return { ok: false, error: 'Network error while submitting your application.' };
    }
  };

  const approveApplication = async (
    id: string,
    adminNote?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!adminToken) return { ok: false, error: 'Admin sign in required.' };
    try {
      const res = await fetch(`/api/admin/applications/${encodeURIComponent(id)}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ adminNote }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not approve application.' };
      }
      if (Array.isArray(data.applications)) setAdminApplications(data.applications);
      if (Array.isArray(data.members)) setAdminMembers(data.members);
      if (Array.isArray(data.visibleMembers)) setTeamMembers(data.visibleMembers);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while approving application.' };
    }
  };

  const rejectApplication = async (
    id: string,
    adminNote?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!adminToken) return { ok: false, error: 'Admin sign in required.' };
    try {
      const res = await fetch(`/api/admin/applications/${encodeURIComponent(id)}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ adminNote }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not reject application.' };
      }
      if (Array.isArray(data.applications)) setAdminApplications(data.applications);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while rejecting application.' };
    }
  };

  const deleteApplication = async (id: string): Promise<{ ok: boolean; error?: string }> => {
    if (!adminToken) return { ok: false, error: 'Admin sign in required.' };
    try {
      const res = await fetch(`/api/admin/applications/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not delete application.' };
      }
      if (Array.isArray(data.applications)) setAdminApplications(data.applications);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while deleting application.' };
    }
  };

  const downloadApplicationCv = async (
    id: string,
    fallbackFileName: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!adminToken) return { ok: false, error: 'Admin sign in required.' };
    try {
      const res = await fetch(`/api/admin/applications/${encodeURIComponent(id)}/cv`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return { ok: false, error: err.error || 'Could not download CV.' };
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fallbackFileName || 'applicant-cv.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while downloading CV.' };
    }
  };

  const loginTeamMember = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; token?: string; member?: TeamMember; error?: string }> => {
    try {
      const res = await fetch('/api/team-auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        setAdminApiAvailable(false);
        return { ok: false, error: 'Team backend API is unavailable in static mode.' };
      }
      const data = await res.json();
      if (!res.ok || !data.token) {
        return { ok: false, error: data.error || 'Invalid email or password.' };
      }
      setAdminApiAvailable(true);
      setAdminToken(data.token);
      setAdminInquiries([]);
      if (data.member) {
        setCurrentMemberProfile(data.member);
      }
      setAdminStatus((prev) => ({
        ...prev,
        authenticated: true,
        role: 'member',
        accountLabel: data.member?.fullName || email,
        memberId: data.member?.id,
      }));
      return { ok: true, token: data.token, member: data.member };
    } catch {
      return { ok: false, error: 'Network error while signing in.' };
    }
  };

  const updateOwnMemberProfile = async (
    payload: MemberProfileUpdatePayload
  ): Promise<{ ok: boolean; member?: TeamMember; error?: string }> => {
    if (!adminToken) {
      return { ok: false, error: 'Sign in required to update your profile.' };
    }
    try {
      const res = await fetch('/api/team-auth/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        return { ok: false, error: 'Team backend API is unavailable in static mode.' };
      }
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not update your profile.' };
      }
      if (data.member) {
        setCurrentMemberProfile(data.member);
        setAdminStatus((prev) => ({
          ...prev,
          accountLabel: data.member.fullName,
        }));
      }
      if (Array.isArray(data.visibleMembers)) {
        setTeamMembers(data.visibleMembers);
      }
      return { ok: true, member: data.member };
    } catch {
      return { ok: false, error: 'Network error while updating your profile.' };
    }
  };

  const enrollBiometric = async (
    accountLabel?: string,
    tokenOverride?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const activeToken = tokenOverride || adminToken;
    if (!activeToken) {
      return { ok: false, error: 'Sign in first to enable fingerprint login on this device.' };
    }
    try {
      const res = await fetch('/api/admin/biometric/enroll', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify({ accountLabel }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not enable fingerprint login.' };
      }
      setAdminStatus((prev) => ({ ...prev, biometricEnrolled: true }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while enrolling fingerprint.' };
    }
  };

  const revokeBiometric = async (): Promise<{ ok: boolean; error?: string }> => {
    if (!adminToken) return { ok: false, error: 'Sign in required.' };
    try {
      const res = await fetch('/api/admin/biometric/enroll', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) {
        return { ok: false, error: 'Could not disable fingerprint login.' };
      }
      setAdminStatus((prev) => ({ ...prev, biometricEnrolled: false }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while removing fingerprint.' };
    }
  };

  const loginWithBiometric = async (): Promise<{
    ok: boolean;
    role?: 'admin' | 'member';
    accountLabel?: string;
    error?: string;
  }> => {
    try {
      const res = await fetch('/api/admin/biometric/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'FSD-Web-Studio',
        },
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        setAdminApiAvailable(false);
        return { ok: false, error: 'Team backend API is unavailable in static mode.' };
      }
      const data = await res.json();
      if (!res.ok || !data.token) {
        return { ok: false, error: data.error || 'Fingerprint not enrolled yet.' };
      }
      setAdminApiAvailable(true);
      setAdminToken(data.token);
      const sessionRole: 'admin' | 'member' = data.role === 'member' ? 'member' : 'admin';
      setAdminStatus((prev) => ({
        ...prev,
        authenticated: true,
        role: sessionRole,
        accountLabel: data.accountLabel,
        memberId: data.memberId,
        biometricEnrolled: true,
      }));
      if (sessionRole === 'member') {
        setAdminInquiries([]);
        if (data.member) {
          setCurrentMemberProfile(data.member);
        } else {
          await fetchOwnMemberProfile(data.token);
        }
      } else {
        setCurrentMemberProfile(null);
        await Promise.all([
          fetchAdminTeam(data.token),
          fetchAdminInquiries(data.token),
          fetchAdminApplications(data.token),
        ]);
      }
      return { ok: true, role: sessionRole, accountLabel: data.accountLabel };
    } catch {
      return { ok: false, error: 'Network error during biometric verification.' };
    }
  };

  const logoutAdmin = async () => {
    const token = adminToken;
    setAdminToken(null);
    setCurrentMemberProfile(null);
    setAdminInquiries([]);
    setAdminApplications([]);
    setAdminStatus((prev) => ({ ...prev, authenticated: false, role: undefined, memberId: undefined }));
    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore
      }
    }
  };

  const navigate = useCallback(
    (page: PageId, serviceTitle?: string) => {
      if (serviceTitle) setPreselectedService(serviceTitle);
      const target = PAGE_ROUTES[page] || '/';
      if (window.location.pathname !== target) {
        window.history.pushState(null, '', target);
        setPathname(target);
      }
      scrollToTop(false);
    },
    []
  );

  const openProject = useCallback((project: ProjectItem, initialTab: 'details' | 'live' = 'details') => {
    setModalInitialTab(initialTab);
    setActiveProject(project);
  }, []);

  const mutateTeam = async (
    url: string,
    method: string,
    body?: unknown
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!adminToken) {
      return { ok: false, error: 'Admin sign-in is required to update the team.' };
    }
    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        return { ok: false, error: 'Team backend API is unavailable in static mode.' };
      }
      const data = await res.json();
      if (res.status === 401) {
        setAdminToken(null);
        setAdminInquiries([]);
        setAdminStatus((prev) => ({ ...prev, authenticated: false }));
      }
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not update team data.' };
      }
      if (Array.isArray(data.members)) setAdminMembers(data.members);
      if (Array.isArray(data.visibleMembers)) setTeamMembers(data.visibleMembers);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while saving team updates.' };
    }
  };

  const addTeamMember = (member: Omit<TeamMember, 'id'>) => mutateTeam('/api/team', 'POST', member);
  const updateTeamMember = (member: TeamMember) =>
    mutateTeam(`/api/team/${encodeURIComponent(member.id)}`, 'PUT', member);
  const deleteTeamMember = (id: string) => mutateTeam(`/api/team/${encodeURIComponent(id)}`, 'DELETE');
  const toggleTeamVisibility = (id: string, isVisible: boolean) =>
    mutateTeam(`/api/team/${encodeURIComponent(id)}/visibility`, 'PATCH', { isVisible });
  const reorderTeam = (orderedIds: string[]) => mutateTeam('/api/team/reorder', 'PUT', { orderedIds });
  const resetTeam = () => mutateTeam('/api/team/reset', 'POST');

  const mutateProjects = async (
    url: string,
    method: string,
    body?: unknown
  ): Promise<{ ok: boolean; error?: string; createdId?: string }> => {
    if (!adminToken) {
      return { ok: false, error: 'Admin sign-in is required to update portfolio projects.' };
    }
    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        return { ok: false, error: 'Project backend API is unavailable in static mode.' };
      }
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not update portfolio project.' };
      }
      if (Array.isArray(data.projects)) setProjects(data.projects);
      return { ok: true, createdId: data.project?.id };
    } catch {
      return { ok: false, error: 'Network error while saving project updates.' };
    }
  };

  const addProject = (project: Omit<ProjectItem, 'id'>) => mutateProjects('/api/projects', 'POST', project);
  const updateProject = (project: ProjectItem) =>
    mutateProjects(`/api/projects/${encodeURIComponent(project.id)}`, 'PUT', project);
  const deleteProject = (id: string) => mutateProjects(`/api/projects/${encodeURIComponent(id)}`, 'DELETE');
  const resetProjects = () => mutateProjects('/api/projects/reset', 'POST');

  return (
    <StudioContext.Provider
      value={{
        currentPage,
        preselectedService,
        projects,
        isLoadingProjects,
        isModalOpen: Boolean(activeProject),
        teamMembers,
        isLoadingTeam,
        adminToken,
        adminStatus,
        adminMembers,
        currentMemberProfile,
        isLoadingAdminMembers,
        adminInquiries,
        isLoadingInquiries,
        adminApplications,
        isLoadingApplications,
        pendingApplicationsCount: adminApplications.filter((a) => a.status === 'pending').length,
        adminApiAvailable,
        navigate,
        openProject,
        refreshAdminStatus,
        claimAdmin,
        loginAdmin,
        signupTeamMember,
        loginTeamMember,
        updateOwnMemberProfile,
        loginWithBiometric,
        enrollBiometric,
        revokeBiometric,
        logoutAdmin,
        addTeamMember,
        updateTeamMember,
        deleteTeamMember,
        toggleTeamVisibility,
        reorderTeam,
        resetTeam,
        approveApplication,
        rejectApplication,
        deleteApplication,
        downloadApplicationCv,
        addProject,
        updateProject,
        deleteProject,
        resetProjects,
      }}
    >
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen flex flex-col bg-white text-[#101B16]">
          <SmoothScrollController pageKey={currentPage} isModalOpen={Boolean(activeProject)} />
          <CustomCursor />
          <IntroPreloader />
          <Navbar
            currentPage={currentPage}
            onNavigate={navigate}
            isAdminAuthenticated={Boolean(adminToken && adminStatus.authenticated)}
          />

          <main className="flex-1">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentPage}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: STUDIO_EASE }}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </main>

          <Footer onNavigate={navigate} />
          <BackToTopButton />
          <WhatsAppFloatingButton />
          <OfflineIndicator />

          <ProjectModal
            project={activeProject}
            initialTab={modalInitialTab}
            onClose={() => setActiveProject(null)}
            onStartSimilar={(serviceTitle) => navigate('contact', serviceTitle)}
          />
        </div>
      </MotionConfig>
    </StudioContext.Provider>
  );
};
