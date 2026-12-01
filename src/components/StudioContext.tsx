'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { usePathname, useRouter } from 'next/navigation';
import { BackToTopButton } from '@/components/BackToTopButton';
import { CustomCursor } from '@/components/CustomCursor';
import { Footer } from '@/components/Footer';
import { IntroPreloader } from '@/components/IntroPreloader';
import { STUDIO_EASE } from '@/components/MotionPrimitives';
import { Navbar } from '@/components/Navbar';
import { ProjectModal } from '@/components/ProjectModal';
import { scrollToTop, SmoothScrollController } from '@/components/SmoothScrollController';
import { WhatsAppFloatingButton } from '@/components/WhatsAppFloatingButton';
import { DEFAULT_PROJECTS, DEFAULT_TEAM_MEMBERS } from '@/data/studioData';
import type { AdminStatus, InquiryRecord, PageId, ProjectItem, TeamMember } from '@/types';

const PAGE_ROUTES: Record<PageId, string> = {
  home: '/',
  about: '/about',
  team: '/team',
  'team-login': '/team-login',
  services: '/services',
  projects: '/projects',
  contact: '/contact',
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
  isLoadingAdminMembers: boolean;
  adminInquiries: InquiryRecord[];
  isLoadingInquiries: boolean;
  adminApiAvailable: boolean;
  navigate: (page: PageId, preselectedService?: string) => void;
  openProject: (project: ProjectItem, initialTab?: 'details' | 'live') => void;
  refreshAdminStatus: () => Promise<void>;
  claimAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  loginAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
  addTeamMember: (member: Omit<TeamMember, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  updateTeamMember: (member: TeamMember) => Promise<{ ok: boolean; error?: string }>;
  deleteTeamMember: (id: string) => Promise<{ ok: boolean; error?: string }>;
  toggleTeamVisibility: (id: string, isVisible: boolean) => Promise<{ ok: boolean; error?: string }>;
  reorderTeam: (orderedIds: string[]) => Promise<{ ok: boolean; error?: string }>;
  resetTeam: () => Promise<{ ok: boolean; error?: string }>;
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
  const pathname = usePathname();
  const router = useRouter();
  const currentPage = pathnameToPage(pathname);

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
  const [isLoadingAdminMembers, setIsLoadingAdminMembers] = useState(false);
  const [adminInquiries, setAdminInquiries] = useState<InquiryRecord[]>([]);
  const [isLoadingInquiries, setIsLoadingInquiries] = useState(false);
  const [adminApiAvailable, setAdminApiAvailable] = useState(true);

  const [projects, setProjects] = useState<ProjectItem[]>(DEFAULT_PROJECTS);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);

  useEffect(() => {
    const hash = window.location.hash.replace('#', '') as PageId;
    if (hash && hash !== 'home' && PAGE_ROUTES[hash]) {
      router.replace(PAGE_ROUTES[hash]);
    }
  }, [router]);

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

  const refreshAdminStatus = useCallback(async () => {
    try {
      const headers: Record<string, string> = {};
      if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
      const res = await fetch('/api/admin/status', { headers });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        setAdminApiAvailable(false);
        return;
      }
      setAdminApiAvailable(true);
      const data: AdminStatus = await res.json();
      setAdminStatus(data);
      if (data.authenticated && adminToken) {
        await Promise.all([fetchAdminTeam(adminToken), fetchAdminInquiries(adminToken)]);
      } else if (!data.authenticated && adminToken) {
        setAdminToken(null);
        setAdminInquiries([]);
      }
    } catch {
      setAdminApiAvailable(false);
    }
  }, [adminToken, fetchAdminInquiries, fetchAdminTeam]);

  const claimAdmin = async (passcode: string): Promise<{ ok: boolean; error?: string }> => {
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
      setAdminToken(data.token);
      setAdminStatus({ envConfigured: false, claimed: true, authenticated: true });
      await Promise.all([fetchAdminTeam(data.token), fetchAdminInquiries(data.token)]);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while claiming admin access.' };
    }
  };

  const loginAdmin = async (passcode: string): Promise<{ ok: boolean; error?: string }> => {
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
      setAdminToken(data.token);
      setAdminStatus((prev) => ({ ...prev, claimed: true, authenticated: true }));
      await Promise.all([fetchAdminTeam(data.token), fetchAdminInquiries(data.token)]);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while verifying passcode.' };
    }
  };

  const logoutAdmin = async () => {
    const token = adminToken;
    setAdminToken(null);
    setAdminInquiries([]);
    setAdminStatus((prev) => ({ ...prev, authenticated: false }));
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
      if (pathname !== target) {
        router.push(target);
      }
      scrollToTop(false);
    },
    [pathname, router]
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
        isLoadingAdminMembers,
        adminInquiries,
        isLoadingInquiries,
        adminApiAvailable,
        navigate,
        openProject,
        refreshAdminStatus,
        claimAdmin,
        loginAdmin,
        logoutAdmin,
        addTeamMember,
        updateTeamMember,
        deleteTeamMember,
        toggleTeamVisibility,
        reorderTeam,
        resetTeam,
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
            <AnimatePresence mode="wait">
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
