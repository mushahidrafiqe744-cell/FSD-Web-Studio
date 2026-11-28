import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Github,
  Globe,
  KeyRound,
  Linkedin,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { normalizeExternalUrl } from '../data/studioData';
import type { AdminStatus, TeamMember } from '../types';
import { MagneticButton, STUDIO_EASE } from './MotionPrimitives';

function resizeImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('Could not read file.'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > 640 || height > 640) {
          if (width > height) {
            height = Math.round((height * 640) / width);
            width = 640;
          } else {
            width = Math.round((width * 640) / height);
            height = 640;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        } else {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

interface MemberDraft {
  id: string | null;
  fullName: string;
  jobTitle: string;
  specialty: string;
  bio: string;
  skillsText: string;
  photoUrl: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  isFeatured: boolean;
  isVisible: boolean;
}

const EMPTY_DRAFT: MemberDraft = {
  id: null,
  fullName: '',
  jobTitle: '',
  specialty: '',
  bio: '',
  skillsText: '',
  photoUrl: '',
  linkedinUrl: '',
  githubUrl: '',
  portfolioUrl: '',
  isFeatured: false,
  isVisible: true,
};

interface TeamAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminToken: string | null;
  adminStatus: AdminStatus;
  onRefreshStatus: () => void;
  onClaimAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  onLoginAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  onLogoutAdmin: () => Promise<void>;
  adminMembers: TeamMember[];
  isLoadingAdminMembers: boolean;
  onAddMember: (member: Omit<TeamMember, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onUpdateMember: (member: TeamMember) => Promise<{ ok: boolean; error?: string }>;
  onDeleteMember: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onToggleVisibility: (id: string, isVisible: boolean) => Promise<{ ok: boolean; error?: string }>;
  onReorderMembers: (orderedIds: string[]) => Promise<{ ok: boolean; error?: string }>;
  onResetDefault: () => Promise<{ ok: boolean; error?: string }>;
}

export const TeamAdminModal: React.FC<TeamAdminModalProps> = ({
  isOpen,
  onClose,
  adminToken,
  adminStatus,
  onRefreshStatus,
  onClaimAdmin,
  onLoginAdmin,
  onLogoutAdmin,
  adminMembers,
  isLoadingAdminMembers,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
  onToggleVisibility,
  onReorderMembers,
  onResetDefault,
}) => {
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [view, setView] = useState<'list' | 'editor'>('list');
  const [draft, setDraft] = useState<MemberDraft>(EMPTY_DRAFT);
  const [savingMember, setSavingMember] = useState(false);
  const [formError, setFormError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [bannerSuccess, setBannerSuccess] = useState('');
  const [bannerError, setBannerError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isAuthenticated = Boolean(adminToken && adminStatus.authenticated);
  const needsInitialClaim = !adminStatus.envConfigured && !adminStatus.claimed;

  useEffect(() => {
    if (isOpen) {
      setAuthError('');
      setBannerError('');
      onRefreshStatus();
    }
  }, [isOpen, onRefreshStatus]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (needsInitialClaim) {
      if (passcode.length < 8) {
        setAuthError('Create a passcode with at least 8 characters.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setAuthError('Passcodes do not match.');
        return;
      }
      setAuthBusy(true);
      const res = await onClaimAdmin(passcode);
      setAuthBusy(false);
      if (!res.ok) {
        setAuthError(res.error || 'Could not set admin passcode.');
        return;
      }
      setPasscode('');
      setConfirmPasscode('');
      setBannerSuccess('Admin dashboard unlocked.');
    } else {
      if (!passcode.trim()) {
        setAuthError('Enter your admin passcode.');
        return;
      }
      setAuthBusy(true);
      const res = await onLoginAdmin(passcode);
      setAuthBusy(false);
      if (!res.ok) {
        setAuthError(res.error || 'Invalid admin passcode.');
        return;
      }
      setPasscode('');
      setBannerSuccess('Signed in to Team Admin Dashboard.');
    }
  };

  const openCreateEditor = () => {
    setFormError('');
    setPhotoError('');
    setDraft(EMPTY_DRAFT);
    setView('editor');
  };

  const openEditEditor = (member: TeamMember) => {
    setFormError('');
    setPhotoError('');
    setDraft({
      id: member.id,
      fullName: member.fullName,
      jobTitle: member.jobTitle,
      specialty: member.specialty ?? '',
      bio: member.bio,
      skillsText: (member.skills ?? []).join(', '),
      photoUrl: member.photoUrl ?? '',
      linkedinUrl: member.linkedinUrl ?? '',
      githubUrl: member.githubUrl ?? '',
      portfolioUrl: member.portfolioUrl ?? '',
      isFeatured: Boolean(member.isFeatured),
      isVisible: member.isVisible !== false,
    });
    setView('editor');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please select a valid image file (JPG, PNG, or WebP).');
      e.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setPhotoError('Image file must be under 10 MB.');
      e.target.value = '';
      return;
    }
    try {
      const resized = await resizeImageFile(file);
      setDraft((prev) => ({ ...prev, photoUrl: resized }));
    } catch {
      setPhotoError('Could not process the selected image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const fullName = draft.fullName.trim();
    const jobTitle = draft.jobTitle.trim();
    const bio = draft.bio.trim();

    if (fullName.length < 2) {
      setFormError('Full name must be at least 2 characters.');
      return;
    }
    if (jobTitle.length < 2) {
      setFormError('Job role must be at least 2 characters.');
      return;
    }
    if (bio.length < 10) {
      setFormError('Bio must be at least 10 characters.');
      return;
    }

    for (const [label, rawUrl] of [
      ['LinkedIn URL', draft.linkedinUrl],
      ['GitHub URL', draft.githubUrl],
      ['Portfolio URL', draft.portfolioUrl],
    ] as const) {
      if (rawUrl.trim() && !normalizeExternalUrl(rawUrl)) {
        setFormError(`Please enter a valid ${label} (e.g. https://...).`);
        return;
      }
    }

    const skills = draft.skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    const payload: Omit<TeamMember, 'id'> = {
      fullName,
      jobTitle,
      specialty: draft.specialty.trim() || undefined,
      bio,
      skills,
      photoUrl: draft.photoUrl || undefined,
      linkedinUrl: normalizeExternalUrl(draft.linkedinUrl),
      githubUrl: normalizeExternalUrl(draft.githubUrl),
      portfolioUrl: normalizeExternalUrl(draft.portfolioUrl),
      isFeatured: draft.isFeatured,
      isVisible: draft.isVisible,
    };

    setSavingMember(true);
    const res = draft.id
      ? await onUpdateMember({ id: draft.id, ...payload })
      : await onAddMember(payload);
    setSavingMember(false);

    if (res.ok) {
      setBannerError('');
      setBannerSuccess(draft.id ? `Saved updates for ${fullName}.` : `Added ${fullName} to the team.`);
      setView('list');
    } else {
      setFormError(res.error || 'Could not save team member.');
    }
  };

  const handleMove = async (index: number, delta: number) => {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= adminMembers.length) return;
    const ids = adminMembers.map((m) => m.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(targetIndex, 0, moved);
    const res = await onReorderMembers(ids);
    if (res.ok) {
      setBannerSuccess('Team order updated.');
    } else {
      setBannerError(res.error || 'Could not reorder team members.');
    }
  };

  const handleToggleVisible = async (member: TeamMember) => {
    const nextVisible = member.isVisible === false;
    const res = await onToggleVisibility(member.id, nextVisible);
    if (res.ok) {
      setBannerSuccess(
        nextVisible
          ? `${member.fullName} is now visible on the website.`
          : `${member.fullName} is now hidden from public visitors.`
      );
    } else {
      setBannerError(res.error || 'Could not update visibility.');
    }
  };

  const handleDelete = async (id: string) => {
    const res = await onDeleteMember(id);
    if (res.ok) {
      setBannerSuccess('Team member deleted.');
    } else {
      setBannerError(res.error || 'Could not delete team member.');
    }
    setConfirmDeleteId(null);
  };

  const handleReset = async () => {
    const res = await onResetDefault();
    setConfirmReset(false);
    if (res.ok) {
      setBannerSuccess('Team roster reset to studio defaults.');
      setView('list');
    } else {
      setBannerError(res.error || 'Could not reset team.');
    }
  };

  const visibleCount = adminMembers.filter((m) => m.isVisible !== false).length;
  const hiddenCount = adminMembers.length - visibleCount;
  const previewSkills = draft.skillsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#101B16]/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="team-admin-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.26, ease: STUDIO_EASE }}
            className="bg-white rounded-3xl border border-[#101B16]/12 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-[0_32px_90px_rgba(16,27,22,0.35)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#101B16] text-white flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#B9F6CA]/15 border border-[#B9F6CA]/35 text-[#B9F6CA] flex items-center justify-center shrink-0">
                  {isAuthenticated ? (
                    <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Lock className="w-5 h-5" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#B9F6CA]">
                    FSD Web Studio
                  </p>
                  <h3 id="team-admin-title" className="font-display font-bold text-lg text-white truncate">
                    Team Admin Dashboard
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onLogoutAdmin();
                      setView('list');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Lock Panel</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close team admin dashboard"
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-[#F4F6F4]">
              {isAuthenticated ? (
                <div className="space-y-5">
                  <AnimatePresence>
                    {bannerSuccess && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="p-3.5 rounded-xl bg-[#B9F6CA]/45 border border-[#101B16]/15 text-xs font-semibold text-[#101B16] flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{bannerSuccess}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setBannerSuccess('')}
                          aria-label="Dismiss message"
                          className="p-1 hover:bg-[#101B16]/10 rounded-lg cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {bannerError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{bannerError}</span>
                    </div>
                  )}

                  {view === 'list' ? (
                    <>
                      <div className="bg-white rounded-2xl border border-[#101B16]/10 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#101B16]/75">
                          <span className="font-display font-bold text-sm text-[#101B16]">
                            {adminMembers.length} Total Profiles
                          </span>
                          <span>·</span>
                          <span className="text-emerald-800">{visibleCount} Visible</span>
                          <span>·</span>
                          <span className="text-[#101B16]/55">{hiddenCount} Hidden</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <MagneticButton
                            type="button"
                            onClick={openCreateEditor}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B9F6CA] hover:bg-[#9ef0b5] text-[#101B16] text-xs font-bold border border-[#101B16]/10 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Add Member</span>
                          </MagneticButton>

                          {confirmReset ? (
                            <div className="flex items-center gap-1.5 bg-[#F4F6F4] px-3 py-1.5 rounded-full">
                              <span className="text-xs font-semibold text-[#101B16]">Reset roster?</span>
                              <button
                                type="button"
                                onClick={handleReset}
                                className="px-2.5 py-1 rounded-full bg-[#101B16] text-[#B9F6CA] text-[11px] font-bold cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmReset(false)}
                                className="px-2.5 py-1 rounded-full bg-white text-[#101B16] text-[11px] font-semibold border border-[#101B16]/15 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmReset(true)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F4F6F4] hover:bg-[#e7ece7] text-[#101B16] text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Reset Defaults</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {isLoadingAdminMembers ? (
                        <div className="space-y-3">
                          {[1, 2, 3].map((i) => (
                            <div key={i} className="h-24 rounded-2xl bg-white border border-[#101B16]/10 animate-pulse" />
                          ))}
                        </div>
                      ) : adminMembers.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-[#101B16]/10 p-10 text-center space-y-3">
                          <p className="font-display font-bold text-base text-[#101B16]">
                            No team members in the roster
                          </p>
                          <button
                            type="button"
                            onClick={openCreateEditor}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B9F6CA] text-[#101B16] text-xs font-bold cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Add First Team Member</span>
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {adminMembers.map((member, idx) => {
                            const isHidden = member.isVisible === false;
                            const isDeleting = confirmDeleteId === member.id;
                            return (
                              <div
                                key={member.id}
                                className={`bg-white rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                                  isHidden
                                    ? 'border-[#101B16]/10 opacity-70'
                                    : member.isFeatured
                                      ? 'border-[#101B16]/25 shadow-sm'
                                      : 'border-[#101B16]/10'
                                }`}
                              >
                                <div className="flex items-center gap-4 min-w-0">
                                  <div className="flex flex-col gap-1 shrink-0">
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() => handleMove(idx, -1)}
                                      aria-label={`Move ${member.fullName} up`}
                                      className="w-7 h-7 rounded-lg bg-[#F4F6F4] hover:bg-[#101B16] text-[#101B16] hover:text-white disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === adminMembers.length - 1}
                                      onClick={() => handleMove(idx, 1)}
                                      aria-label={`Move ${member.fullName} down`}
                                      className="w-7 h-7 rounded-lg bg-[#F4F6F4] hover:bg-[#101B16] text-[#101B16] hover:text-white disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  </div>

                                  <div className="w-14 h-14 rounded-2xl bg-[#101B16] text-[#B9F6CA] overflow-hidden flex items-center justify-center shrink-0 border border-[#101B16]/10">
                                    {member.photoUrl ? (
                                      <img
                                        src={member.photoUrl}
                                        alt={member.fullName}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <User className="w-6 h-6" aria-hidden="true" />
                                    )}
                                  </div>

                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-display font-bold text-base text-[#101B16] truncate">
                                        {member.fullName}
                                      </span>
                                      {member.isFeatured && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#B9F6CA] text-[#101B16] text-[10px] font-bold">
                                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                                          <span>Highlighted</span>
                                        </span>
                                      )}
                                      {isHidden && (
                                        <span className="px-2 py-0.5 rounded-md bg-[#101B16]/10 text-[#101B16]/75 text-[10px] font-bold">
                                          Hidden
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs font-semibold text-[#101B16]/70">{member.jobTitle}</p>
                                    {member.skills && member.skills.length > 0 && (
                                      <p className="mt-1 text-[11px] text-[#101B16]/55 truncate">
                                        {member.skills.slice(0, 4).join(' · ')}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                  {isDeleting ? (
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => handleDelete(member.id)}
                                        className="px-3 py-1.5 rounded-full bg-red-600 text-white text-xs font-bold hover:bg-red-700 cursor-pointer"
                                      >
                                        Confirm Delete
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="px-3 py-1.5 rounded-full bg-[#F4F6F4] text-[#101B16] text-xs font-semibold cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleVisible(member)}
                                        title={isHidden ? 'Show on website' : 'Hide from website'}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                                          isHidden
                                            ? 'bg-[#101B16] text-[#B9F6CA]'
                                            : 'bg-[#F4F6F4] hover:bg-[#e5eae5] text-[#101B16]'
                                        }`}
                                      >
                                        {isHidden ? (
                                          <>
                                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                            <span>Show</span>
                                          </>
                                        ) : (
                                          <>
                                            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                                            <span>Hide</span>
                                          </>
                                        )}
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => openEditEditor(member)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F6F4] hover:bg-[#B9F6CA] text-[#101B16] text-xs font-bold transition-colors cursor-pointer"
                                      >
                                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>Edit</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(member.id)}
                                        aria-label={`Delete ${member.fullName}`}
                                        className="w-8 h-8 rounded-full bg-[#F4F6F4] hover:bg-red-50 text-[#101B16]/65 hover:text-red-700 flex items-center justify-center transition-colors cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  ) : (
                    <form
                      onSubmit={handleSaveMember}
                      className="bg-white rounded-2xl border border-[#101B16]/10 p-6 sm:p-8 space-y-5"
                    >
                      <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#101B16]/10">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#101B16]/60">
                            {draft.id ? 'Edit Profile' : 'New Team Member'}
                          </p>
                          <h4 className="font-display font-bold text-xl text-[#101B16]">
                            {draft.id ? draft.fullName || 'Update Profile' : 'Create Team Profile'}
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => setView('list')}
                          className="px-4 py-2 rounded-full bg-[#F4F6F4] hover:bg-[#e5eae5] text-xs font-bold text-[#101B16] cursor-pointer"
                        >
                          Back to Roster
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-5">
                        <div className="w-24 h-24 rounded-2xl bg-[#101B16] text-[#B9F6CA] overflow-hidden flex items-center justify-center border border-[#101B16]/10 shrink-0">
                          {draft.photoUrl ? (
                            <img src={draft.photoUrl} alt="Profile preview" className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-9 h-9" aria-hidden="true" />
                          )}
                        </div>

                        <div className="space-y-2">
                          <span className="block text-xs font-bold text-[#101B16]">Profile Photo</span>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept="image/*"
                              onChange={handlePhotoUpload}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B9F6CA] hover:bg-[#9ef0b5] text-[#101B16] text-xs font-bold transition-colors cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{draft.photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                            </button>
                            {draft.photoUrl && (
                              <button
                                type="button"
                                onClick={() => setDraft((prev) => ({ ...prev, photoUrl: '' }))}
                                className="px-3.5 py-2 rounded-full bg-[#F4F6F4] hover:bg-[#e5eae5] text-[#101B16] text-xs font-semibold cursor-pointer"
                              >
                                Remove Photo
                              </button>
                            )}
                          </div>
                          {photoError && <p className="text-xs text-red-700">{photoError}</p>}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="admin-member-name" className="block text-xs font-bold text-[#101B16] mb-1.5">
                            Full Name *
                          </label>
                          <input
                            id="admin-member-name"
                            type="text"
                            value={draft.fullName}
                            onChange={(e) => setDraft((prev) => ({ ...prev, fullName: e.target.value }))}
                            placeholder="e.g. M. Abdullah"
                            className="w-full h-11 px-4 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] focus:outline-none focus:ring-2 focus:ring-[#101B16]/30 focus:bg-white transition-all"
                          />
                        </div>
                        <div>
                          <label htmlFor="admin-member-role" className="block text-xs font-bold text-[#101B16] mb-1.5">
                            Job Role *
                          </label>
                          <input
                            id="admin-member-role"
                            type="text"
                            value={draft.jobTitle}
                            onChange={(e) => setDraft((prev) => ({ ...prev, jobTitle: e.target.value }))}
                            placeholder="e.g. Web Developer"
                            className="w-full h-11 px-4 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] focus:outline-none focus:ring-2 focus:ring-[#101B16]/30 focus:bg-white transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="admin-member-specialty" className="block text-xs font-bold text-[#101B16] mb-1.5">
                          Specialty (Optional)
                        </label>
                        <input
                          id="admin-member-specialty"
                          type="text"
                          value={draft.specialty}
                          onChange={(e) => setDraft((prev) => ({ ...prev, specialty: e.target.value }))}
                          placeholder="e.g. Website Development, Frontend Development, Modern UI Design"
                          className="w-full h-11 px-4 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] focus:outline-none focus:ring-2 focus:ring-[#101B16]/30 focus:bg-white transition-all"
                        />
                      </div>

                      <div>
                        <label htmlFor="admin-member-bio" className="block text-xs font-bold text-[#101B16] mb-1.5">
                          Short Professional Bio *
                        </label>
                        <textarea
                          id="admin-member-bio"
                          rows={3}
                          value={draft.bio}
                          onChange={(e) => setDraft((prev) => ({ ...prev, bio: e.target.value }))}
                          placeholder="Describe role, experience, and impact..."
                          className="w-full p-3.5 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] focus:outline-none focus:ring-2 focus:ring-[#101B16]/30 focus:bg-white transition-all resize-y"
                        />
                      </div>

                      <div>
                        <label htmlFor="admin-member-skills" className="block text-xs font-bold text-[#101B16] mb-1.5">
                          Skills (comma-separated)
                        </label>
                        <input
                          id="admin-member-skills"
                          type="text"
                          value={draft.skillsText}
                          onChange={(e) => setDraft((prev) => ({ ...prev, skillsText: e.target.value }))}
                          placeholder="Website Development, Frontend Development, Modern UI Design"
                          className="w-full h-11 px-4 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] focus:outline-none focus:ring-2 focus:ring-[#101B16]/30 focus:bg-white transition-all"
                        />
                        {previewSkills.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {previewSkills.map((skill) => (
                              <span
                                key={skill}
                                className="px-2.5 py-1 rounded-md bg-[#F4F6F4] text-[#101B16] text-[11px] font-semibold"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label
                            htmlFor="admin-member-linkedin"
                            className="flex items-center gap-1.5 text-xs font-bold text-[#101B16] mb-1.5"
                          >
                            <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>LinkedIn URL</span>
                          </label>
                          <input
                            id="admin-member-linkedin"
                            type="url"
                            value={draft.linkedinUrl}
                            onChange={(e) => setDraft((prev) => ({ ...prev, linkedinUrl: e.target.value }))}
                            placeholder="https://linkedin.com/in/..."
                            className="w-full h-11 px-4 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] focus:outline-none focus:ring-2 focus:ring-[#101B16]/30 focus:bg-white transition-all"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="admin-member-github"
                            className="flex items-center gap-1.5 text-xs font-bold text-[#101B16] mb-1.5"
                          >
                            <Github className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>GitHub URL</span>
                          </label>
                          <input
                            id="admin-member-github"
                            type="url"
                            value={draft.githubUrl}
                            onChange={(e) => setDraft((prev) => ({ ...prev, githubUrl: e.target.value }))}
                            placeholder="https://github.com/..."
                            className="w-full h-11 px-4 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] focus:outline-none focus:ring-2 focus:ring-[#101B16]/30 focus:bg-white transition-all"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="admin-member-portfolio"
                            className="flex items-center gap-1.5 text-xs font-bold text-[#101B16] mb-1.5"
                          >
                            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Personal Portfolio URL</span>
                          </label>
                          <input
                            id="admin-member-portfolio"
                            type="url"
                            value={draft.portfolioUrl}
                            onChange={(e) => setDraft((prev) => ({ ...prev, portfolioUrl: e.target.value }))}
                            placeholder="https://..."
                            className="w-full h-11 px-4 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] focus:outline-none focus:ring-2 focus:ring-[#101B16]/30 focus:bg-white transition-all"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-6 pt-2">
                        <label className="inline-flex items-center gap-2.5 text-xs font-bold text-[#101B16] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.isVisible}
                            onChange={(e) => setDraft((prev) => ({ ...prev, isVisible: e.target.checked }))}
                            className="w-4 h-4 accent-[#101B16] rounded"
                          />
                          <span>Show member publicly</span>
                        </label>
                        <label className="inline-flex items-center gap-2.5 text-xs font-bold text-[#101B16] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.isFeatured}
                            onChange={(e) => setDraft((prev) => ({ ...prev, isFeatured: e.target.checked }))}
                            className="w-4 h-4 accent-[#101B16] rounded"
                          />
                          <span>Subtle profile highlight</span>
                        </label>
                      </div>

                      {formError && (
                        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{formError}</span>
                        </div>
                      )}

                      <div className="pt-4 border-t border-[#101B16]/10 flex items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => setView('list')}
                          className="px-5 py-2.5 rounded-full bg-[#F4F6F4] hover:bg-[#e5eae5] text-xs font-bold text-[#101B16] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <MagneticButton
                          type="submit"
                          disabled={savingMember}
                          className="px-6 py-2.5 rounded-full bg-[#101B16] hover:bg-[#1c2e26] disabled:opacity-60 text-[#B9F6CA] text-xs sm:text-sm font-bold cursor-pointer"
                        >
                          {savingMember ? 'Saving...' : draft.id ? 'Save Profile Changes' : 'Add Team Member'}
                        </MagneticButton>
                      </div>
                    </form>
                  )}
                </div>
              ) : (
                <div className="max-w-md mx-auto bg-white rounded-2xl border border-[#101B16]/10 p-6 sm:p-8 shadow-sm">
                  <div className="w-12 h-12 rounded-2xl bg-[#101B16] text-[#B9F6CA] flex items-center justify-center mb-4">
                    <KeyRound className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h4 className="font-display font-bold text-xl text-[#101B16]">
                    {needsInitialClaim ? 'Set Up Team Admin Passcode' : 'Sign In to Manage Team'}
                  </h4>
                  <p className="mt-2 text-sm text-[#101B16]/70 leading-relaxed">
                    {needsInitialClaim
                      ? 'Create an admin passcode (8+ characters) to protect adding, editing, reordering, and hiding team profiles. You can also override it anytime via Settings → Secrets.'
                      : 'Enter your studio admin passcode to add, edit, reorder, upload photos for, or show/hide team profiles.'}
                  </p>

                  <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
                    <div>
                      <label htmlFor="admin-passcode-input" className="block text-xs font-bold text-[#101B16] mb-1.5">
                        {needsInitialClaim ? 'Create Admin Passcode' : 'Admin Passcode'}
                      </label>
                      <div className="relative">
                        <input
                          id="admin-passcode-input"
                          type={showPasscode ? 'text' : 'password'}
                          value={passcode}
                          onChange={(e) => setPasscode(e.target.value)}
                          autoComplete={needsInitialClaim ? 'new-password' : 'current-password'}
                          placeholder={needsInitialClaim ? 'Minimum 8 characters' : 'Enter admin passcode'}
                          className="w-full h-11 pl-4 pr-11 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] border border-[#101B16]/10 focus:outline-none focus:ring-2 focus:ring-[#101B16]/30 focus:bg-white transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasscode((prev) => !prev)}
                          aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#101B16]/60 hover:text-[#101B16] cursor-pointer"
                        >
                          {showPasscode ? (
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    {needsInitialClaim && (
                      <div>
                        <label
                          htmlFor="admin-confirm-passcode-input"
                          className="block text-xs font-bold text-[#101B16] mb-1.5"
                        >
                          Confirm Passcode
                        </label>
                        <input
                          id="admin-confirm-passcode-input"
                          type={showPasscode ? 'text' : 'password'}
                          value={confirmPasscode}
                          onChange={(e) => setConfirmPasscode(e.target.value)}
                          autoComplete="new-password"
                          placeholder="Re-enter passcode"
                          className="w-full h-11 px-4 text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] border border-[#101B16]/10 focus:outline-none focus:ring-2 focus:ring-[#101B16]/30 focus:bg-white transition-all"
                        />
                      </div>
                    )}

                    {authError && (
                      <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{authError}</span>
                      </div>
                    )}

                    <MagneticButton
                      type="submit"
                      disabled={authBusy}
                      className="w-full h-11 px-5 rounded-full bg-[#B9F6CA] hover:bg-[#9ef0b5] disabled:opacity-60 text-[#101B16] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {authBusy
                          ? 'Verifying...'
                          : needsInitialClaim
                            ? 'Set Passcode & Unlock'
                            : 'Unlock Team Dashboard'}
                      </span>
                    </MagneticButton>
                  </form>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
