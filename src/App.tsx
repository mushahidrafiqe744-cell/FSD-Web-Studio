import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { BackToTopButton } from './components/BackToTopButton';
import { CustomCursor } from './components/CustomCursor';
import { Footer } from './components/Footer';
import { IntroPreloader } from './components/IntroPreloader';
import { STUDIO_EASE } from './components/MotionPrimitives';
import { Navbar } from './components/Navbar';
import { ProjectModal } from './components/ProjectModal';
import { scrollToTop, SmoothScrollController } from './components/SmoothScrollController';
import { WhatsAppFloatingButton } from './components/WhatsAppFloatingButton';
import { DEFAULT_PROJECTS, DEFAULT_TEAM_MEMBERS } from './data/studioData';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ServicesPage } from './pages/ServicesPage';
import { TeamLoginPage } from './pages/TeamLoginPage';
import { TeamPage } from './pages/TeamPage';
import type { AdminStatus, InquiryRecord, PageId, ProjectItem, TeamMember } from './types';

const VALID_PAGES: PageId[] = ['home', 'about', 'team', 'team-login', 'services', 'projects', 'contact'];

function getInitialPage(): PageId {
  const hash = window.location.hash.replace('#', '') as PageId;
  return VALID_PAGES.includes(hash) ? hash : 'home';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>(getInitialPage);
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

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '') as PageId;
      if (VALID_PAGES.includes(hash)) {
        setCurrentPage(hash);
        scrollToTop(false);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const fetchAdminInquiries = useCallback(async (token: string) => {
    setIsLoadingInquiries(true);
    try {
      const res = await fetch('/api/admin/inquiries', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        return;
      }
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

  const handleNavigate = (page: PageId, serviceTitle?: string) => {
    if (serviceTitle) setPreselectedService(serviceTitle);
    setCurrentPage(page);
    if (window.location.hash !== `#${page}`) {
      window.history.pushState(null, '', `#${page}`);
    }
    scrollToTop(false);
  };

  const handleOpenProject = (project: ProjectItem, initialTab: 'details' | 'live' = 'details') => {
    setModalInitialTab(initialTab);
    setActiveProject(project);
  };

  const handleStartSimilar = (serviceTitle: string) => {
    handleNavigate('contact', serviceTitle);
  };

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
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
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
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-white text-[#101B16]">
        <SmoothScrollController pageKey={currentPage} isModalOpen={Boolean(activeProject)} />
        <CustomCursor />
        <IntroPreloader />
        <Navbar
          currentPage={currentPage}
          onNavigate={handleNavigate}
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
              {currentPage === 'home' && (
                <HomePage
                  onNavigate={handleNavigate}
                  onOpenProject={handleOpenProject}
                  projects={projects}
                  isLoadingProjects={isLoadingProjects}
                  isModalOpen={Boolean(activeProject)}
                  onAddProject={addProject}
                  onUpdateProject={updateProject}
                  onDeleteProject={deleteProject}
                  onResetProjects={resetProjects}
                  teamMembers={teamMembers}
                  isLoadingTeam={isLoadingTeam}
                  adminMembers={adminMembers}
                  isLoadingAdminMembers={isLoadingAdminMembers}
                  adminToken={adminToken}
                  adminStatus={adminStatus}
                  onRefreshAdminStatus={refreshAdminStatus}
                  onClaimAdmin={claimAdmin}
                  onLoginAdmin={loginAdmin}
                  onLogoutAdmin={logoutAdmin}
                  onAddTeamMember={addTeamMember}
                  onUpdateTeamMember={updateTeamMember}
                  onDeleteTeamMember={deleteTeamMember}
                  onToggleTeamVisibility={toggleTeamVisibility}
                  onReorderTeam={reorderTeam}
                  onResetTeam={resetTeam}
                />
              )}
              {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}
              {currentPage === 'team' && (
                <TeamPage
                  members={teamMembers}
                  isLoading={isLoadingTeam}
                  adminMembers={adminMembers}
                  isLoadingAdminMembers={isLoadingAdminMembers}
                  adminToken={adminToken}
                  adminStatus={adminStatus}
                  onRefreshAdminStatus={refreshAdminStatus}
                  onClaimAdmin={claimAdmin}
                  onLoginAdmin={loginAdmin}
                  onLogoutAdmin={logoutAdmin}
                  onAddMember={addTeamMember}
                  onUpdateMember={updateTeamMember}
                  onDeleteMember={deleteTeamMember}
                  onToggleVisibility={toggleTeamVisibility}
                  onReorderMembers={reorderTeam}
                  onResetDefault={resetTeam}
                  onNavigate={handleNavigate}
                />
              )}
              {currentPage === 'team-login' && (
                <TeamLoginPage
                  publicMembers={teamMembers}
                  adminMembers={adminMembers}
                  isLoadingAdminMembers={isLoadingAdminMembers}
                  adminInquiries={adminInquiries}
                  isLoadingInquiries={isLoadingInquiries}
                  adminToken={adminToken}
                  adminStatus={adminStatus}
                  adminApiAvailable={adminApiAvailable}
                  onRefreshAdminStatus={refreshAdminStatus}
                  onClaimAdmin={claimAdmin}
                  onLoginAdmin={loginAdmin}
                  onLogoutAdmin={logoutAdmin}
                  onAddMember={addTeamMember}
                  onUpdateMember={updateTeamMember}
                  onDeleteMember={deleteTeamMember}
                  onToggleVisibility={toggleTeamVisibility}
                  onReorderMembers={reorderTeam}
                  onResetDefault={resetTeam}
                  onNavigate={handleNavigate}
                />
              )}
              {currentPage === 'services' && <ServicesPage onNavigate={handleNavigate} />}
              {currentPage === 'projects' && (
                <ProjectsPage
                  onNavigate={handleNavigate}
                  onOpenProject={handleOpenProject}
                  projects={projects}
                  isLoadingProjects={isLoadingProjects}
                  isModalOpen={Boolean(activeProject)}
                  onAddProject={addProject}
                  onUpdateProject={updateProject}
                  onDeleteProject={deleteProject}
                  onResetProjects={resetProjects}
                />
              )}
              {currentPage === 'contact' && <ContactPage preselectedService={preselectedService} />}
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer onNavigate={handleNavigate} />
        <BackToTopButton />
        <WhatsAppFloatingButton />

        <ProjectModal
          project={activeProject}
          initialTab={modalInitialTab}
          onClose={() => setActiveProject(null)}
          onStartSimilar={handleStartSimilar}
        />
      </div>
    </MotionConfig>
  );
}
