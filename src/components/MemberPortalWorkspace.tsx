import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Briefcase,
  Check,
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  Copy,
  FileText,
  Fingerprint,
  FolderKanban,
  Github,
  Globe,
  LayoutDashboard,
  Linkedin,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Send,
  Trash2,
  Upload,
  User,
  Users,
} from 'lucide-react';
import type {
  AdminStatus,
  MemberProfileUpdatePayload,
  MemberTask,
  MemberTaskPriority,
  MemberTaskStatus,
  MemberWorkReport,
  PageId,
  ProjectItem,
  TeamMember,
} from '@/types';
import { normalizeExternalUrl, STUDIO_INFO } from '@/data/studioData';
import { removeImageBackground } from '@/lib/removeBackground';
import { StudioImage, WordByWordText } from './MotionPrimitives';

type DashboardTab = 'overview' | 'profile' | 'tasks' | 'reports' | 'projects';

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

function formatDateShort(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

function nextTaskStatus(current: MemberTaskStatus): MemberTaskStatus {
  if (current === 'todo') return 'in-progress';
  if (current === 'in-progress') return 'done';
  return 'todo';
}

interface MemberPortalWorkspaceProps {
  member: TeamMember | null;
  publicMembers: TeamMember[];
  projects?: ProjectItem[];
  authToken?: string | null;
  adminStatus: AdminStatus;
  onRefreshStatus?: () => Promise<boolean> | void;
  onOpenProject?: (project: ProjectItem, initialTab?: 'details' | 'live') => void;
  onUpdateOwnProfile: (
    payload: MemberProfileUpdatePayload
  ) => Promise<{ ok: boolean; member?: TeamMember; error?: string }>;
  onEnrollBiometric: (accountLabel?: string) => Promise<{ ok: boolean; error?: string }>;
  onRevokeBiometric: () => Promise<{ ok: boolean; error?: string }>;
  onLogout: () => Promise<void>;
  onNavigate: (page: PageId, preselectedService?: string) => void;
}

export const MemberPortalWorkspace: React.FC<MemberPortalWorkspaceProps> = ({
  member,
  publicMembers,
  projects = [],
  authToken,
  adminStatus,
  onRefreshStatus,
  onOpenProject,
  onUpdateOwnProfile,
  onEnrollBiometric,
  onRevokeBiometric,
  onLogout,
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [liveMember, setLiveMember] = useState<TeamMember | null>(member);

  // Profile form state
  const [fullName, setFullName] = useState(member?.fullName || adminStatus.accountLabel || '');
  const [jobTitle, setJobTitle] = useState(member?.jobTitle || '');
  const [specialty, setSpecialty] = useState(member?.specialty || '');
  const [skillsText, setSkillsText] = useState((member?.skills || []).join(', '));
  const [bio, setBio] = useState(member?.bio || '');
  const [photoUrl, setPhotoUrl] = useState(member?.photoUrl || '');
  const [photoCutoutUrl, setPhotoCutoutUrl] = useState('');
  const [photoOriginalUrl, setPhotoOriginalUrl] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoStatus, setPhotoStatus] = useState<'none' | 'cutout' | 'original'>('none');
  const [portfolioUrl, setPortfolioUrl] = useState(member?.portfolioUrl || '');
  const [githubUrl, setGithubUrl] = useState(member?.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(member?.linkedinUrl || '');
  const [saving, setSaving] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [copiedPortfolio, setCopiedPortfolio] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Workspace tasks & reports state
  const [tasks, setTasks] = useState<MemberTask[]>([]);
  const [reports, setReports] = useState<MemberWorkReport[]>([]);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState('');
  const [refreshingLive, setRefreshingLive] = useState(false);

  // Task composer
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<MemberTaskPriority>('medium');
  const [taskFilter, setTaskFilter] = useState<'all' | MemberTaskStatus>('all');
  const [taskBusy, setTaskBusy] = useState(false);

  // Report composer
  const [reportTitle, setReportTitle] = useState('');
  const [reportSummary, setReportSummary] = useState('');
  const [reportHours, setReportHours] = useState('');
  const [reportUrl, setReportUrl] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [reportSuccess, setReportSuccess] = useState('');
  const [reportError, setReportError] = useState('');

  useEffect(() => {
    setLiveMember(member);
    if (!member) return;
    setFullName(member.fullName);
    setJobTitle(member.jobTitle);
    setSpecialty(member.specialty || '');
    setSkillsText((member.skills || []).join(', '));
    setBio(member.bio);
    setPhotoUrl(member.photoUrl || '');
    setPortfolioUrl(member.portfolioUrl || '');
    setGithubUrl(member.githubUrl || '');
    setLinkedinUrl(member.linkedinUrl || '');
  }, [member]);

  const fetchWorkspace = useCallback(async () => {
    if (!authToken) return;
    setWorkspaceLoading(true);
    setWorkspaceError('');
    try {
      const res = await fetch('/api/team-auth/workspace', {
        headers: { Authorization: `Bearer ${authToken}` },
        cache: 'no-store',
      });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        setWorkspaceError('Could not load dashboard workspace data.');
        return;
      }
      const data = await res.json();
      if (data.member) setLiveMember(data.member as TeamMember);
      if (Array.isArray(data.tasks)) setTasks(data.tasks as MemberTask[]);
      if (Array.isArray(data.reports)) setReports(data.reports as MemberWorkReport[]);
    } catch {
      setWorkspaceError('Network error while loading your dashboard.');
    } finally {
      setWorkspaceLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    void fetchWorkspace();
  }, [fetchWorkspace]);

  const handleRefreshLiveStatus = async () => {
    setRefreshingLive(true);
    try {
      await Promise.all([fetchWorkspace(), Promise.resolve(onRefreshStatus?.())]);
    } finally {
      setRefreshingLive(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setSuccessMsg('');
    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      setErrorMsg('Profile photo must be a JPG, PNG, or WEBP image.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Profile photo must be smaller than 5 MB.');
      e.target.value = '';
      return;
    }
    setPhotoBusy(true);
    try {
      const result = await removeImageBackground(file);
      setPhotoOriginalUrl(result.originalDataUrl);
      if (result.method === 'original') {
        setPhotoCutoutUrl('');
        setPhotoUrl(result.dataUrl);
        setPhotoStatus('original');
      } else {
        setPhotoCutoutUrl(result.dataUrl);
        setPhotoUrl(result.dataUrl);
        setPhotoStatus('cutout');
        setSuccessMsg('Background removed automatically. Click Save Profile to publish.');
      }
    } catch {
      setErrorMsg('Could not process selected photo. Try another PNG or JPG file.');
    } finally {
      setPhotoBusy(false);
      e.target.value = '';
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const skills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);

    setSaving(true);
    const res = await onUpdateOwnProfile({
      fullName: fullName.trim(),
      jobTitle: jobTitle.trim(),
      specialty: specialty.trim() || undefined,
      skills,
      bio: bio.trim(),
      photoUrl: photoUrl.trim() || undefined,
      portfolioUrl: portfolioUrl.trim() || undefined,
      githubUrl: githubUrl.trim() || undefined,
      linkedinUrl: linkedinUrl.trim() || undefined,
    });
    setSaving(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Could not update your profile.');
      return;
    }
    if (res.member) setLiveMember(res.member);
    setSuccessMsg('Your profile has been updated and synced live.');
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || newTaskTitle.trim().length < 2) return;
    setTaskBusy(true);
    setWorkspaceError('');
    try {
      const res = await fetch('/api/team-auth/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ title: newTaskTitle.trim(), priority: newTaskPriority }),
      });
      const data = await res.json();
      if (!res.ok) {
        setWorkspaceError(data?.error || 'Could not add task.');
        return;
      }
      if (Array.isArray(data.tasks)) setTasks(data.tasks);
      setNewTaskTitle('');
    } catch {
      setWorkspaceError('Network error while adding task.');
    } finally {
      setTaskBusy(false);
    }
  };

  const handleToggleTaskStatus = async (task: MemberTask) => {
    if (!authToken) return;
    const status = nextTaskStatus(task.status);
    try {
      const res = await fetch(`/api/team-auth/tasks/${encodeURIComponent(task.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.tasks)) {
        setTasks(data.tasks);
      }
    } catch {
      setWorkspaceError('Could not update task status.');
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/team-auth/tasks/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.tasks)) {
        setTasks(data.tasks);
      }
    } catch {
      setWorkspaceError('Could not delete task.');
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setReportError('');
    setReportSuccess('');
    setReportBusy(true);
    try {
      const res = await fetch('/api/team-auth/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: reportTitle.trim(),
          summary: reportSummary.trim(),
          hoursWorked: reportHours ? Number(reportHours) : undefined,
          deliverableUrl: reportUrl.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReportError(data?.error || 'Could not submit report.');
        return;
      }
      if (Array.isArray(data.reports)) setReports(data.reports);
      setReportTitle('');
      setReportSummary('');
      setReportHours('');
      setReportUrl('');
      setReportSuccess('Work report submitted successfully.');
    } catch {
      setReportError('Network error while submitting report.');
    } finally {
      setReportBusy(false);
    }
  };

  const handleDeleteReport = async (id: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/team-auth/reports/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.reports)) {
        setReports(data.reports);
      }
    } catch {
      setReportError('Could not delete report.');
    }
  };

  const activeMember = liveMember || member;
  const displayName = activeMember?.fullName || adminStatus.accountLabel || 'Team Member';
  const initials = getInitials(displayName);
  const isLiveOnWebsite = activeMember ? activeMember.isVisible !== false : false;

  const profileChecklist = useMemo(() => {
    return [
      { label: 'Profile photo', done: Boolean(activeMember?.photoUrl) },
      { label: 'Job title / role', done: Boolean(activeMember?.jobTitle?.trim()) },
      { label: 'Specialty focus', done: Boolean(activeMember?.specialty?.trim()) },
      { label: 'Skills tags', done: Boolean(activeMember?.skills && activeMember.skills.length > 0) },
      { label: 'Bio description', done: Boolean(activeMember?.bio && activeMember.bio.trim().length >= 15) },
      { label: 'Portfolio link', done: Boolean(activeMember?.portfolioUrl?.trim()) },
      { label: 'GitHub profile', done: Boolean(activeMember?.githubUrl?.trim()) },
      { label: 'LinkedIn profile', done: Boolean(activeMember?.linkedinUrl?.trim()) },
    ];
  }, [activeMember]);

  const completionPct = useMemo(() => {
    const done = profileChecklist.filter((i) => i.done).length;
    return Math.round((done / profileChecklist.length) * 100);
  }, [profileChecklist]);

  const doneTasksCount = tasks.filter((t) => t.status === 'done').length;
  const openTasksCount = tasks.length - doneTasksCount;
  const totalHoursLogged = reports.reduce((acc, r) => acc + (r.hoursWorked || 0), 0);

  const filteredTasks = taskFilter === 'all' ? tasks : tasks.filter((t) => t.status === taskFilter);

  const portfolioHref = normalizeExternalUrl(activeMember?.portfolioUrl);
  const githubHref = normalizeExternalUrl(activeMember?.githubUrl);
  const linkedinHref = normalizeExternalUrl(activeMember?.linkedinUrl);

  const handleCopyPortfolio = async () => {
    if (!portfolioHref) return;
    try {
      await navigator.clipboard.writeText(portfolioHref);
      setCopiedPortfolio(true);
      setTimeout(() => setCopiedPortfolio(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const tabs: { id: DashboardTab; label: string; icon: React.FC<{ className?: string }>; badge?: number }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'tasks', label: 'My Tasks', icon: CheckSquare, badge: openTasksCount > 0 ? openTasksCount : undefined },
    { id: 'reports', label: 'Work Reports', icon: FileText, badge: reports.length > 0 ? reports.length : undefined },
    { id: 'projects', label: 'Studio Projects', icon: FolderKanban, badge: projects.length > 0 ? projects.length : undefined },
  ];

  return (
    <div className="bg-[#F4F6F4] text-[#101B16] min-h-[80vh] pb-20">
      {/* Hero Header */}
      <section className="bg-[#101B16] text-white border-b border-white/10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-9 pb-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center gap-4 sm:gap-5">
              <div
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border border-[#B9F6CA]/35 text-[#B9F6CA] flex items-center justify-center shrink-0 ${
                  activeMember?.photoUrl
                    ? 'bg-gradient-to-b from-[#EDE8FC] via-[#D9CFF6] to-[#B7A5EC]'
                    : 'bg-white/10'
                }`}
              >
                {activeMember?.photoUrl ? (
                  <StudioImage
                    src={activeMember.photoUrl}
                    alt={displayName}
                    fallbackTitle={displayName}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <span className="font-display font-extrabold text-xl sm:text-2xl">
                    {initials || <User className="w-7 h-7" aria-hidden="true" />}
                  </span>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#B9F6CA]">
                    {STUDIO_INFO.brandName} · Member Dashboard
                  </p>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      isLiveOnWebsite
                        ? 'bg-[#B9F6CA]/20 text-[#B9F6CA] border border-[#B9F6CA]/35'
                        : 'bg-amber-400/20 text-amber-200 border border-amber-300/35'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isLiveOnWebsite ? 'bg-[#B9F6CA] animate-pulse' : 'bg-amber-300'
                      }`}
                    />
                    {isLiveOnWebsite ? 'Live on Website' : 'Paused / Waiting Live'}
                  </span>
                </div>

                <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight mt-1 text-balance">
                  <WordByWordText text={`Welcome, ${displayName}`} trigger="mount" delay={0.05} stagger={0.08} />
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-white/75 truncate">
                  {activeMember?.jobTitle || 'Studio Specialist'}
                  {activeMember?.specialty ? ` · ${activeMember.specialty}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={refreshingLive}
                onClick={() => void handleRefreshLiveStatus()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white/10 hover:bg-white/18 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Refresh live status"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#B9F6CA] ${refreshingLive ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Refresh</span>
              </button>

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
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
                      ? 'Fingerprint On'
                      : 'Enable Fingerprint'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('team')}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-white/10 hover:bg-white/18 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-[#B9F6CA]" aria-hidden="true" />
                <span>Live Team Page</span>
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#B9F6CA] hover:bg-[#9ef0b5] text-[#101B16] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* Dashboard Tabs */}
          <nav
            aria-label="Member dashboard sections"
            className="mt-7 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
          >
            {tabs.map(({ id, label, icon: Icon, badge }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#B9F6CA] text-[#101B16]'
                      : 'bg-white/5 hover:bg-white/12 text-white/80 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{label}</span>
                  {badge !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none tabular-nums ${
                        active ? 'bg-[#101B16] text-[#B9F6CA]' : 'bg-white/15 text-white'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 space-y-6">
        {/* Waiting to Go Live notice (if admin paused/hid profile) */}
        {!isLiveOnWebsite && (
          <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-display font-bold text-sm text-amber-950">
                  Your account is approved — waiting for Studio Admin to make your profile live
                </p>
                <p className="text-xs text-amber-900/80 mt-0.5">
                  You can finish updating your profile, tasks, and work reports now. Click Refresh once Admin toggles your card live.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={refreshingLive}
              onClick={() => void handleRefreshLiveStatus()}
              className="px-4 py-2 rounded-full bg-amber-900 hover:bg-amber-800 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {refreshingLive ? 'Checking...' : 'Check Live Status'}
            </button>
          </div>
        )}

        {/* KPI Cards Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#101B16]/10 p-5 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#101B16]/55">
              Website Status
            </p>
            <p className="mt-2 font-display font-extrabold text-xl text-[#101B16]">
              {isLiveOnWebsite ? 'Live' : 'Hidden'}
            </p>
            <p className="mt-1 text-xs text-[#101B16]/65">
              {isLiveOnWebsite ? 'Visible to studio visitors' : 'Pending Admin publish'}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#101B16]/10 p-5 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#101B16]/55">
              Profile Ready
            </p>
            <p className="mt-2 font-display font-extrabold text-xl text-[#101B16] tabular-nums">
              {completionPct}%
            </p>
            <div className="mt-2 h-1.5 w-full rounded-full bg-[#F4F6F4] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#101B16] transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#101B16]/10 p-5 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#101B16]/55">
              My Tasks
            </p>
            <p className="mt-2 font-display font-extrabold text-xl text-[#101B16] tabular-nums">
              {doneTasksCount}/{tasks.length}
            </p>
            <p className="mt-1 text-xs text-[#101B16]/65">
              {openTasksCount === 0 ? 'All caught up' : `${openTasksCount} task${openTasksCount === 1 ? '' : 's'} remaining`}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#101B16]/10 p-5 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#101B16]/55">
              Work Reports
            </p>
            <p className="mt-2 font-display font-extrabold text-xl text-[#101B16] tabular-nums">
              {reports.length}
            </p>
            <p className="mt-1 text-xs text-[#101B16]/65 tabular-nums">
              {totalHoursLogged > 0 ? `${totalHoursLogged} hrs logged` : `${projects.length} studio projects`}
            </p>
          </div>
        </div>

        {workspaceError && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{workspaceError}</span>
          </div>
        )}

        {/* TAB: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-6">
              {/* Live Public Card Preview */}
              <div className="bg-white rounded-3xl border border-[#101B16]/10 p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <h2 className="font-display font-bold text-lg text-[#101B16]">
                      Your Public Profile Preview
                    </h2>
                    <p className="text-xs text-[#101B16]/65 mt-0.5">
                      {isLiveOnWebsite
                        ? 'This is how visitors see your card on the FSD Web Studio Team page.'
                        : 'Preview of how your card will appear once Admin sets it live.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {portfolioHref && (
                      <button
                        type="button"
                        onClick={() => void handleCopyPortfolio()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F6F4] hover:bg-[#e5ece6] border border-[#101B16]/10 text-xs font-semibold text-[#101B16] cursor-pointer"
                      >
                        {copiedPortfolio ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{copiedPortfolio ? 'Copied' : 'Copy Portfolio'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveTab('profile')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#101B16] text-[#B9F6CA] text-xs font-bold cursor-pointer"
                    >
                      Edit Card
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-5 p-4 rounded-2xl bg-[#F4F6F4]/70 border border-[#101B16]/10">
                  <div
                    className={`w-full sm:w-44 aspect-[4/3] sm:aspect-square rounded-2xl overflow-hidden text-[#B9F6CA] flex items-center justify-center shrink-0 ${
                      activeMember?.photoUrl
                        ? 'bg-gradient-to-b from-[#EDE8FC] via-[#D9CFF6] to-[#B7A5EC]'
                        : 'bg-[#101B16]'
                    }`}
                  >
                    {activeMember?.photoUrl ? (
                      <StudioImage
                        src={activeMember.photoUrl}
                        alt={displayName}
                        fallbackTitle={displayName}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="font-display font-extrabold text-3xl">{initials}</span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#101B16]/60">
                        {activeMember?.jobTitle || 'Role not set'}
                      </p>
                      <h3 className="font-display font-extrabold text-xl text-[#101B16] mt-0.5">
                        {displayName}
                      </h3>
                      {activeMember?.specialty && (
                        <p className="text-xs font-semibold text-[#101B16]/75 mt-1">
                          {activeMember.specialty}
                        </p>
                      )}
                      <p className="text-sm text-[#101B16]/75 leading-relaxed mt-2">
                        {activeMember?.bio || 'Add a short bio so clients know your expertise.'}
                      </p>

                      {activeMember?.skills && activeMember.skills.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {activeMember.skills.slice(0, 6).map((skill) => (
                            <span
                              key={skill}
                              className="px-2.5 py-1 rounded-md bg-white border border-[#101B16]/10 text-[#101B16]/85 text-[11px] font-semibold"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {(portfolioHref || githubHref || linkedinHref) && (
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        {portfolioHref && (
                          <a
                            href={portfolioHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#101B16]/10 text-xs font-semibold text-[#101B16] hover:bg-[#B9F6CA]"
                          >
                            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Portfolio</span>
                            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                        {githubHref && (
                          <a
                            href={githubHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#101B16]/10 text-xs font-semibold text-[#101B16] hover:bg-[#B9F6CA]"
                          >
                            <Github className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>GitHub</span>
                            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                        {linkedinHref && (
                          <a
                            href={linkedinHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#101B16]/10 text-xs font-semibold text-[#101B16] hover:bg-[#B9F6CA]"
                          >
                            <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>LinkedIn</span>
                            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Actions & Recent Updates */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-3xl border border-[#101B16]/10 p-6 shadow-xs">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <h2 className="font-display font-bold text-base text-[#101B16]">Recent Tasks</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('tasks')}
                      className="text-xs font-bold text-[#101B16]/70 hover:text-[#101B16] cursor-pointer"
                    >
                      Open Tasks →
                    </button>
                  </div>

                  {workspaceLoading ? (
                    <div className="py-6 flex items-center justify-center text-xs text-[#101B16]/55">
                      <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />
                      Loading...
                    </div>
                  ) : tasks.length === 0 ? (
                    <div className="py-6 text-center space-y-2">
                      <p className="text-xs text-[#101B16]/60">No tasks added yet.</p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('tasks')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#B9F6CA] text-[#101B16] text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        Add First Task
                      </button>
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {tasks.slice(0, 4).map((task) => (
                        <li
                          key={task.id}
                          className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/8"
                        >
                          <button
                            type="button"
                            onClick={() => void handleToggleTaskStatus(task)}
                            className="shrink-0 text-[#101B16] cursor-pointer"
                            aria-label="Toggle task status"
                          >
                            {task.status === 'done' ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                            ) : (
                              <Circle className="w-4 h-4 text-[#101B16]/45" aria-hidden="true" />
                            )}
                          </button>
                          <span
                            className={`text-xs font-medium flex-1 truncate ${
                              task.status === 'done' ? 'line-through text-[#101B16]/45' : 'text-[#101B16]'
                            }`}
                          >
                            {task.title}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-white rounded-3xl border border-[#101B16]/10 p-6 shadow-xs">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <h2 className="font-display font-bold text-base text-[#101B16]">Recent Reports</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('reports')}
                      className="text-xs font-bold text-[#101B16]/70 hover:text-[#101B16] cursor-pointer"
                    >
                      Submit Report →
                    </button>
                  </div>

                  {workspaceLoading ? (
                    <div className="py-6 flex items-center justify-center text-xs text-[#101B16]/55">
                      <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />
                      Loading...
                    </div>
                  ) : reports.length === 0 ? (
                    <div className="py-6 text-center space-y-2">
                      <p className="text-xs text-[#101B16]/60">No work reports submitted yet.</p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('reports')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#101B16] text-[#B9F6CA] text-xs font-bold cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        Write Report
                      </button>
                    </div>
                  ) : (
                    <ul className="space-y-2.5">
                      {reports.slice(0, 3).map((report) => (
                        <li
                          key={report.id}
                          className="p-3 rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/8"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[#101B16] truncate">{report.title}</p>
                            <span className="text-[10px] text-[#101B16]/55 whitespace-nowrap">
                              {formatDateShort(report.createdAt)}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#101B16]/65 mt-1 line-clamp-2">
                            {report.summary}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>

            <aside className="lg:col-span-4 space-y-6">
              {/* Profile Completion Checklist */}
              <div className="bg-white rounded-3xl border border-[#101B16]/10 p-6 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-base text-[#101B16]">Profile Checklist</h2>
                  <span className="text-xs font-extrabold text-[#101B16] tabular-nums">{completionPct}%</span>
                </div>
                <ul className="mt-4 space-y-2">
                  {profileChecklist.map((item) => (
                    <li key={item.label}>
                      <button
                        type="button"
                        onClick={() => setActiveTab('profile')}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-[#F4F6F4] text-left transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2 text-xs font-medium text-[#101B16]">
                          {item.done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                          ) : (
                            <Circle className="w-4 h-4 text-[#101B16]/30 shrink-0" aria-hidden="true" />
                          )}
                          <span className={item.done ? 'text-[#101B16]/65 line-through' : 'text-[#101B16]'}>
                            {item.label}
                          </span>
                        </span>
                        {!item.done && (
                          <span className="text-[11px] font-bold text-[#101B16]/55">Add</span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Studio Team Directory */}
              <div className="bg-white rounded-3xl border border-[#101B16]/10 p-6 shadow-xs">
                <h2 className="font-display font-bold text-base text-[#101B16]">Studio Team</h2>
                <p className="text-xs text-[#101B16]/65 mt-0.5">
                  {publicMembers.length} active specialist{publicMembers.length === 1 ? '' : 's'} at {STUDIO_INFO.brandName}
                </p>
                <ul className="mt-4 space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {publicMembers.map((colleague) => {
                    const isYou = colleague.id === activeMember?.id;
                    return (
                      <li
                        key={colleague.id}
                        className={`flex items-center gap-3 p-2.5 rounded-2xl border ${
                          isYou
                            ? 'bg-[#B9F6CA]/25 border-[#101B16]/20'
                            : 'bg-[#F4F6F4]/60 border-[#101B16]/8'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#101B16] text-[#B9F6CA] flex items-center justify-center shrink-0">
                          {colleague.photoUrl ? (
                            <StudioImage
                              src={colleague.photoUrl}
                              alt={colleague.fullName}
                              fallbackTitle={colleague.fullName}
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <span className="text-xs font-bold">{getInitials(colleague.fullName)}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#101B16] truncate">
                            {colleague.fullName}
                            {isYou ? ' (You)' : ''}
                          </p>
                          <p className="text-[11px] text-[#101B16]/65 truncate">{colleague.jobTitle}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </aside>
          </div>
        )}

        {/* TAB: MY PROFILE */}
        {activeTab === 'profile' && (
          <div className="bg-white rounded-3xl border border-[#101B16]/10 p-6 sm:p-8 shadow-xs max-w-4xl">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#101B16]/10">
              <div>
                <h2 className="font-display font-bold text-xl text-[#101B16]">My Team Profile</h2>
                <p className="text-xs text-[#101B16]/65 mt-0.5">
                  Updates sync immediately to your public profile on the studio website.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#B9F6CA]/45 text-[#101B16] text-xs font-bold">
                <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Team Member</span>
              </span>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div
                  className={`w-20 h-20 rounded-2xl overflow-hidden text-[#B9F6CA] flex items-center justify-center shrink-0 border border-[#101B16]/15 ${
                    photoUrl
                      ? 'bg-gradient-to-b from-[#EDE8FC] via-[#D9CFF6] to-[#B7A5EC]'
                      : 'bg-[#101B16]'
                  }`}
                >
                  {photoBusy ? (
                    <Loader2 className="w-6 h-6 animate-spin text-[#5B21B6]" aria-hidden="true" />
                  ) : photoUrl ? (
                    <StudioImage
                      src={photoUrl}
                      alt={displayName}
                      fallbackTitle={displayName}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <span className="font-display font-extrabold text-xl">
                      {initials || <User className="w-7 h-7" aria-hidden="true" />}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={photoBusy}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F4F6F4] hover:bg-[#e5ece6] border border-[#101B16]/15 text-xs font-semibold text-[#101B16] transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-wait"
                    >
                      {photoBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{photoBusy ? 'Removing BG...' : 'Upload Profile Photo'}</span>
                    </button>
                    {!photoBusy && photoCutoutUrl && photoOriginalUrl && photoCutoutUrl !== photoOriginalUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          if (photoStatus === 'cutout') {
                            setPhotoUrl(photoOriginalUrl);
                            setPhotoStatus('original');
                          } else {
                            setPhotoUrl(photoCutoutUrl);
                            setPhotoStatus('cutout');
                          }
                        }}
                        className="px-3 py-2 rounded-full bg-[#EDE9FE] hover:bg-[#DDD6FE] text-xs font-semibold text-[#5B21B6] transition-colors cursor-pointer"
                      >
                        {photoStatus === 'cutout' ? 'Use Original' : 'Remove BG'}
                      </button>
                    )}
                    {photoUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoUrl('');
                          setPhotoCutoutUrl('');
                          setPhotoOriginalUrl('');
                          setPhotoStatus('none');
                        }}
                        className="px-3 py-2 rounded-full text-xs font-semibold text-[#101B16]/65 hover:text-red-700 transition-colors cursor-pointer"
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#101B16]/55">
                    Background is removed automatically for a clean studio cutout (transparent PNG).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="member-edit-name" className="block text-xs font-bold text-[#101B16]/75 mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="member-edit-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/15 focus:border-[#101B16] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="member-edit-role" className="block text-xs font-bold text-[#101B16]/75 mb-1.5">
                    Job Title / Role *
                  </label>
                  <input
                    id="member-edit-role"
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Frontend Developer"
                    className="w-full h-11 px-3.5 text-sm rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/15 focus:border-[#101B16] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="member-edit-specialty" className="block text-xs font-bold text-[#101B16]/75 mb-1.5">
                    Specialty Focus
                  </label>
                  <input
                    id="member-edit-specialty"
                    type="text"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="e.g. React Interfaces & Design Systems"
                    className="w-full h-11 px-3.5 text-sm rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/15 focus:border-[#101B16] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="member-edit-skills" className="block text-xs font-bold text-[#101B16]/75 mb-1.5">
                    Skills (comma-separated)
                  </label>
                  <input
                    id="member-edit-skills"
                    type="text"
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    placeholder="React, Next.js, Tailwind CSS"
                    className="w-full h-11 px-3.5 text-sm rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/15 focus:border-[#101B16] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="member-edit-bio" className="block text-xs font-bold text-[#101B16]/75 mb-1.5">
                  Bio *
                </label>
                <textarea
                  id="member-edit-bio"
                  rows={3}
                  required
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full p-3.5 text-sm rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/15 focus:border-[#101B16] focus:bg-white focus:outline-none resize-y"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label
                    htmlFor="member-edit-portfolio"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#101B16]/75 mb-1.5"
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Portfolio URL</span>
                  </label>
                  <input
                    id="member-edit-portfolio"
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-10 px-3 text-xs rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/15 focus:border-[#101B16] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="member-edit-github"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#101B16]/75 mb-1.5"
                  >
                    <Github className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>GitHub URL</span>
                  </label>
                  <input
                    id="member-edit-github"
                    type="url"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/..."
                    className="w-full h-10 px-3 text-xs rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/15 focus:border-[#101B16] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="member-edit-linkedin"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#101B16]/75 mb-1.5"
                  >
                    <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>LinkedIn URL</span>
                  </label>
                  <input
                    id="member-edit-linkedin"
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                    className="w-full h-10 px-3 text-xs rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/15 focus:border-[#101B16] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{successMsg}</span>
                </div>
              )}

              <div className="flex items-center justify-end pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#101B16] hover:bg-[#1a2c24] disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-4 h-4 text-[#B9F6CA]" aria-hidden="true" />
                  )}
                  <span>{saving ? 'Saving Changes...' : 'Save Profile'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB: MY TASKS */}
        {activeTab === 'tasks' && (
          <div className="space-y-5 max-w-4xl">
            <div className="bg-white rounded-3xl border border-[#101B16]/10 p-6 shadow-xs">
              <h2 className="font-display font-bold text-xl text-[#101B16]">My Personal Tasks</h2>
              <p className="text-xs text-[#101B16]/65 mt-0.5">
                Track your daily deliverables. Tasks save automatically to your account.
              </p>

              <form onSubmit={handleAddTask} className="mt-5 flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Add a task (e.g. Finish hero section layout)..."
                  required
                  className="flex-1 h-11 px-4 text-sm rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/15 focus:border-[#101B16] focus:bg-white focus:outline-none"
                />
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value as MemberTaskPriority)}
                  aria-label="Task priority"
                  className="h-11 px-3 rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/15 text-xs font-semibold text-[#101B16] focus:border-[#101B16] focus:outline-none"
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                </select>
                <button
                  type="submit"
                  disabled={taskBusy}
                  className="h-11 px-5 rounded-xl bg-[#101B16] hover:bg-[#1a2c24] disabled:opacity-60 text-[#B9F6CA] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{taskBusy ? 'Adding...' : 'Add Task'}</span>
                </button>
              </form>

              <div className="mt-5 flex flex-wrap gap-1.5">
                {(['all', 'todo', 'in-progress', 'done'] as const).map((filter) => {
                  const labels: Record<typeof filter, string> = {
                    all: `All (${tasks.length})`,
                    todo: `To Do (${tasks.filter((t) => t.status === 'todo').length})`,
                    'in-progress': `In Progress (${tasks.filter((t) => t.status === 'in-progress').length})`,
                    done: `Done (${doneTasksCount})`,
                  };
                  return (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setTaskFilter(filter)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        taskFilter === filter
                          ? 'bg-[#101B16] text-white'
                          : 'bg-[#F4F6F4] text-[#101B16]/75 hover:bg-[#e5ece6]'
                      }`}
                    >
                      {labels[filter]}
                    </button>
                  );
                })}
              </div>

              {filteredTasks.length === 0 ? (
                <div className="mt-6 py-10 text-center text-sm text-[#101B16]/55 bg-[#F4F6F4]/50 rounded-2xl border border-dashed border-[#101B16]/15">
                  No tasks in this view yet. Add one above to get started.
                </div>
              ) : (
                <ul className="mt-5 space-y-2.5">
                  {filteredTasks.map((task) => {
                    const priorityStyles: Record<MemberTaskPriority, string> = {
                      high: 'bg-red-50 text-red-700 border-red-200',
                      medium: 'bg-amber-50 text-amber-800 border-amber-200',
                      low: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                    };
                    const statusLabel: Record<MemberTaskStatus, string> = {
                      todo: 'To Do',
                      'in-progress': 'In Progress',
                      done: 'Done',
                    };
                    return (
                      <li
                        key={task.id}
                        className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F4F6F4]/70 border border-[#101B16]/10"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => void handleToggleTaskStatus(task)}
                            className="shrink-0 cursor-pointer"
                            title="Cycle task status"
                          >
                            {task.status === 'done' ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                            ) : (
                              <Circle className="w-5 h-5 text-[#101B16]/40 hover:text-[#101B16]" aria-hidden="true" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-semibold truncate ${
                                task.status === 'done' ? 'line-through text-[#101B16]/45' : 'text-[#101B16]'
                              }`}
                            >
                              {task.title}
                            </p>
                            <p className="text-[11px] text-[#101B16]/55">{formatDateShort(task.createdAt)}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${priorityStyles[task.priority]}`}>
                            {task.priority}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleToggleTaskStatus(task)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#101B16]/15 text-[11px] font-semibold text-[#101B16] hover:bg-[#B9F6CA]/40 cursor-pointer"
                          >
                            {statusLabel[task.status]}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteTask(task.id)}
                            aria-label="Delete task"
                            className="p-1.5 rounded-lg text-[#101B16]/50 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* TAB: WORK REPORTS */}
        {activeTab === 'reports' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSubmitReport}
              className="lg:col-span-5 bg-white rounded-3xl border border-[#101B16]/10 p-6 shadow-xs space-y-4 h-fit"
            >
              <div>
                <h2 className="font-display font-bold text-lg text-[#101B16]">Submit Work Report</h2>
                <p className="text-xs text-[#101B16]/65 mt-0.5">
                  Log your daily progress, hours, and completed links.
                </p>
              </div>

              <div>
                <label htmlFor="report-title" className="block text-xs font-bold text-[#101B16]/75 mb-1">
                  Report Title *
                </label>
                <input
                  id="report-title"
                  type="text"
                  required
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder="e.g. Landing page responsive fixes"
                  className="w-full h-10 px-3 text-sm rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/15 focus:border-[#101B16] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="report-hours" className="block text-xs font-bold text-[#101B16]/75 mb-1">
                    Hours Worked
                  </label>
                  <input
                    id="report-hours"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="24"
                    value={reportHours}
                    onChange={(e) => setReportHours(e.target.value)}
                    placeholder="e.g. 4"
                    className="w-full h-10 px-3 text-sm rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/15 focus:border-[#101B16] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="report-url" className="block text-xs font-bold text-[#101B16]/75 mb-1">
                    Work Link
                  </label>
                  <input
                    id="report-url"
                    type="url"
                    value={reportUrl}
                    onChange={(e) => setReportUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-10 px-3 text-sm rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/15 focus:border-[#101B16] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="report-summary" className="block text-xs font-bold text-[#101B16]/75 mb-1">
                  Summary *
                </label>
                <textarea
                  id="report-summary"
                  rows={4}
                  required
                  value={reportSummary}
                  onChange={(e) => setReportSummary(e.target.value)}
                  placeholder="Describe what you completed, any blockers, and next steps..."
                  className="w-full p-3 text-sm rounded-xl bg-[#F4F6F4]/70 border border-[#101B16]/15 focus:border-[#101B16] focus:bg-white focus:outline-none resize-y"
                />
              </div>

              {reportError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{reportError}</span>
                </div>
              )}

              {reportSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{reportSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={reportBusy}
                className="w-full h-11 rounded-full bg-[#101B16] hover:bg-[#1a2c24] disabled:opacity-60 text-[#B9F6CA] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {reportBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{reportBusy ? 'Submitting...' : 'Submit Report'}</span>
              </button>
            </form>

            <div className="lg:col-span-7 bg-white rounded-3xl border border-[#101B16]/10 p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="font-display font-bold text-lg text-[#101B16]">
                  Submitted Reports ({reports.length})
                </h2>
                {totalHoursLogged > 0 && (
                  <span className="text-xs font-bold text-[#101B16]/70 tabular-nums">
                    Total: {totalHoursLogged} hrs
                  </span>
                )}
              </div>

              {reports.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#101B16]/55 bg-[#F4F6F4]/50 rounded-2xl border border-dashed border-[#101B16]/15">
                  No work reports yet. Use the form on the left to log your first update.
                </div>
              ) : (
                <div className="space-y-3">
                  {reports.map((report) => {
                    const href = normalizeExternalUrl(report.deliverableUrl);
                    return (
                      <div
                        key={report.id}
                        className="p-4 rounded-2xl bg-[#F4F6F4]/70 border border-[#101B16]/10 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="font-display font-bold text-sm text-[#101B16]">{report.title}</h3>
                            <p className="text-[11px] text-[#101B16]/55 mt-0.5 flex flex-wrap items-center gap-2">
                              <span>{formatDateShort(report.createdAt)}</span>
                              {report.hoursWorked ? <span>· {report.hoursWorked} hrs</span> : null}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDeleteReport(report.id)}
                            aria-label="Delete report"
                            className="p-1.5 rounded-lg text-[#101B16]/45 hover:text-red-700 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                        <p className="text-xs text-[#101B16]/80 leading-relaxed whitespace-pre-wrap">
                          {report.summary}
                        </p>
                        {href && (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#101B16] hover:underline"
                          >
                            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>View Deliverable</span>
                            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: STUDIO PROJECTS */}
        {activeTab === 'projects' && (
          <div className="bg-white rounded-3xl border border-[#101B16]/10 p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="font-display font-bold text-xl text-[#101B16]">Studio Projects</h2>
                <p className="text-xs text-[#101B16]/65 mt-0.5">
                  Explore live client and studio builds across {STUDIO_INFO.brandName}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#101B16] text-[#B9F6CA] text-xs font-bold cursor-pointer"
              >
                <span>Open Full Showcase</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {projects.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#101B16]/55">No studio projects found.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {projects.map((project) => {
                  const demoHref = normalizeExternalUrl(project.liveDemoUrl);
                  return (
                    <div
                      key={project.id}
                      className="rounded-2xl overflow-hidden border border-[#101B16]/10 bg-[#F4F6F4]/50 flex flex-col"
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[#101B16]">
                        <StudioImage
                          src={project.thumbnail}
                          alt={project.title}
                          fallbackTitle={project.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#101B16]/55">
                            {project.category}
                          </p>
                          <h3 className="font-display font-bold text-sm text-[#101B16] mt-0.5">
                            {project.title}
                          </h3>
                          <p className="text-xs text-[#101B16]/70 mt-1 line-clamp-2">
                            {project.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          {onOpenProject && (
                            <button
                              type="button"
                              onClick={() => onOpenProject(project, 'details')}
                              className="flex-1 px-3 py-1.5 rounded-full bg-white border border-[#101B16]/15 hover:bg-[#B9F6CA]/40 text-[11px] font-bold text-[#101B16] cursor-pointer"
                            >
                              Details
                            </button>
                          )}
                          {demoHref && (
                            <a
                              href={demoHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-full bg-[#101B16] text-[#B9F6CA] text-[11px] font-bold"
                            >
                              <span>Live</span>
                              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
