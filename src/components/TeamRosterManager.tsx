import React, { useMemo, useRef, useState } from 'react';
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
  Linkedin,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { normalizeExternalUrl } from '../data/studioData';
import { removeImageBackground } from '../lib/removeBackground';
import type { TeamMember } from '../types';
import { MagneticButton } from './MotionPrimitives';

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

export interface TeamRosterManagerProps {
  adminMembers: TeamMember[];
  isLoadingAdminMembers: boolean;
  onAddMember: (member: Omit<TeamMember, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onUpdateMember: (member: TeamMember) => Promise<{ ok: boolean; error?: string }>;
  onDeleteMember: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onToggleVisibility: (id: string, isVisible: boolean) => Promise<{ ok: boolean; error?: string }>;
  onReorderMembers: (orderedIds: string[]) => Promise<{ ok: boolean; error?: string }>;
  onResetDefault: () => Promise<{ ok: boolean; error?: string }>;
  showSearchAndFilters?: boolean;
  initialSuccessMessage?: string;
}

export const TeamRosterManager: React.FC<TeamRosterManagerProps> = ({
  adminMembers,
  isLoadingAdminMembers,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
  onToggleVisibility,
  onReorderMembers,
  onResetDefault,
  showSearchAndFilters = false,
  initialSuccessMessage = '',
}) => {
  const [view, setView] = useState<'list' | 'editor'>('list');
  const [draft, setDraft] = useState<MemberDraft>(EMPTY_DRAFT);
  const [savingMember, setSavingMember] = useState(false);
  const [formError, setFormError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoCutoutUrl, setPhotoCutoutUrl] = useState('');
  const [photoOriginalUrl, setPhotoOriginalUrl] = useState('');
  const [photoStatus, setPhotoStatus] = useState<'none' | 'cutout' | 'original'>('none');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [bannerSuccess, setBannerSuccess] = useState(initialSuccessMessage);
  const [bannerError, setBannerError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'visible' | 'hidden'>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const visibleCount = adminMembers.filter((m) => m.isVisible !== false).length;
  const hiddenCount = adminMembers.length - visibleCount;

  const filteredMembers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return adminMembers.filter((member) => {
      const isHidden = member.isVisible === false;
      if (visibilityFilter === 'visible' && isHidden) return false;
      if (visibilityFilter === 'hidden' && !isHidden) return false;
      if (!query) return true;
      const haystack = [member.fullName, member.jobTitle, member.specialty || '', ...(member.skills || [])]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [adminMembers, searchQuery, visibilityFilter]);

  const canReorder = searchQuery.trim() === '' && visibilityFilter === 'all';

  const openCreateEditor = () => {
    setFormError('');
    setPhotoError('');
    setPhotoCutoutUrl('');
    setPhotoOriginalUrl('');
    setPhotoStatus('none');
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
    setPhotoCutoutUrl('');
    setPhotoOriginalUrl('');
    setPhotoStatus('none');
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
    setPhotoBusy(true);
    try {
      const result = await removeImageBackground(file);
      setPhotoOriginalUrl(result.originalDataUrl);
      if (result.method === 'original') {
        setPhotoCutoutUrl('');
        setDraft((prev) => ({ ...prev, photoUrl: result.dataUrl }));
        setPhotoStatus('original');
      } else {
        setPhotoCutoutUrl(result.dataUrl);
        setDraft((prev) => ({ ...prev, photoUrl: result.dataUrl }));
        setPhotoStatus('cutout');
      }
    } catch {
      setPhotoError('Could not process the selected image.');
    } finally {
      setPhotoBusy(false);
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
    const res = draft.id ? await onUpdateMember({ id: draft.id, ...payload }) : await onAddMember(payload);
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

  const previewSkills = draft.skillsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);

  return (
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
          <div className="bg-white rounded-2xl border border-[#101B16]/10 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-[#101B16]/75 tabular-nums">
                <span className="font-display font-bold text-sm text-[#101B16]">
                  {adminMembers.length} Total Profiles
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-800">{visibleCount} Visible</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#101B16]/55">{hiddenCount} Hidden</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <MagneticButton
                  type="button"
                  onClick={openCreateEditor}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B9F6CA] hover:bg-[#9ef0b5] text-[#101B16] text-xs font-bold border border-[#101B16]/10 whitespace-nowrap shrink-0 cursor-pointer"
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F4F6F4] hover:bg-[#e7ece7] text-[#101B16] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset Defaults</span>
                  </button>
                )}
              </div>
            </div>

            {showSearchAndFilters && (
              <div className="pt-3 border-t border-[#101B16]/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search
                    className="w-4 h-4 text-[#101B16]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search member name, role, or skill..."
                    aria-label="Search team members"
                    className="w-full h-10 pl-10 pr-4 text-xs sm:text-sm rounded-xl bg-[#F4F6F4] text-[#101B16] border border-[#101B16]/10 focus:outline-none focus:ring-2 focus:ring-[#101B16]/25 focus:bg-white transition-all"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#F4F6F4] rounded-xl self-start sm:self-auto">
                  {(['all', 'visible', 'hidden'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setVisibilityFilter(status)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        visibilityFilter === status
                          ? 'bg-white text-[#101B16] shadow-xs'
                          : 'text-[#101B16]/65 hover:text-[#101B16]'
                      }`}
                    >
                      {status === 'all' ? 'All' : status === 'visible' ? 'Visible' : 'Hidden'}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {isLoadingAdminMembers ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-2xl bg-white border border-[#101B16]/10 animate-pulse" />
              ))}
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#101B16]/10 p-10 text-center space-y-3">
              <p className="font-display font-bold text-base text-[#101B16]">
                {adminMembers.length === 0
                  ? 'No team members in the roster'
                  : 'No team members match your current filter'}
              </p>
              {adminMembers.length === 0 ? (
                <button
                  type="button"
                  onClick={openCreateEditor}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B9F6CA] text-[#101B16] text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add First Team Member</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setVisibilityFilter('all');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F4F6F4] hover:bg-[#e5eae5] text-[#101B16] text-xs font-bold cursor-pointer"
                >
                  <span>Clear Filters</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMembers.map((member) => {
                const actualIndex = adminMembers.findIndex((m) => m.id === member.id);
                const isHidden = member.isVisible === false;
                const isDeleting = confirmDeleteId === member.id;
                return (
                  <div
                    key={member.id}
                    className={`bg-white rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                      isHidden
                        ? 'border-[#101B16]/10 opacity-75'
                        : member.isFeatured
                          ? 'border-[#101B16]/25 shadow-xs'
                          : 'border-[#101B16]/10'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="flex flex-col gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={!canReorder || actualIndex <= 0}
                          onClick={() => handleMove(actualIndex, -1)}
                          aria-label={`Move ${member.fullName} up`}
                          title={canReorder ? 'Move up' : 'Clear search/filters to reorder'}
                          className="w-7 h-7 rounded-lg bg-[#F4F6F4] hover:bg-[#101B16] text-[#101B16] hover:text-white disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={!canReorder || actualIndex === -1 || actualIndex >= adminMembers.length - 1}
                          onClick={() => handleMove(actualIndex, 1)}
                          aria-label={`Move ${member.fullName} down`}
                          title={canReorder ? 'Move down' : 'Clear search/filters to reorder'}
                          className="w-7 h-7 rounded-lg bg-[#F4F6F4] hover:bg-[#101B16] text-[#101B16] hover:text-white disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="w-14 h-14 rounded-2xl bg-[#101B16] text-[#B9F6CA] overflow-hidden flex items-center justify-center shrink-0 border border-[#101B16]/10">
                        {member.photoUrl ? (
                          <img src={member.photoUrl} alt={member.fullName} className="w-full h-full object-cover" />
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
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#101B16]">
                              <Sparkles className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                              <span>Highlighted</span>
                            </span>
                          )}
                          {isHidden && (
                            <span className="text-[11px] font-semibold text-[#101B16]/55">· Hidden from public</span>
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
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F6F4] hover:bg-[#B9F6CA] text-[#101B16] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
        <form onSubmit={handleSaveMember} className="bg-white rounded-2xl border border-[#101B16]/10 p-6 sm:p-8 space-y-5">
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
              className="px-4 py-2 rounded-full bg-[#F4F6F4] hover:bg-[#e5eae5] text-xs font-bold text-[#101B16] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Back to Roster
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <div
              className={`w-24 h-24 rounded-2xl text-[#B9F6CA] overflow-hidden flex items-center justify-center border border-[#101B16]/10 shrink-0 ${
                draft.photoUrl
                  ? 'bg-gradient-to-b from-[#EDE8FC] via-[#D9CFF6] to-[#B7A5EC]'
                  : 'bg-[#101B16]'
              }`}
            >
              {photoBusy ? (
                <Loader2 className="w-7 h-7 animate-spin text-[#5B21B6]" aria-hidden="true" />
              ) : draft.photoUrl ? (
                <img src={draft.photoUrl} alt="Profile preview" className="w-full h-full object-cover object-top" />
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
                  disabled={photoBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B9F6CA] hover:bg-[#9ef0b5] text-[#101B16] text-xs font-bold transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-wait"
                >
                  {photoBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{photoBusy ? 'Removing BG...' : draft.photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                </button>
                {!photoBusy && photoCutoutUrl && photoOriginalUrl && photoCutoutUrl !== photoOriginalUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      if (photoStatus === 'cutout') {
                        setDraft((prev) => ({ ...prev, photoUrl: photoOriginalUrl }));
                        setPhotoStatus('original');
                      } else {
                        setDraft((prev) => ({ ...prev, photoUrl: photoCutoutUrl }));
                        setPhotoStatus('cutout');
                      }
                    }}
                    className="px-3.5 py-2 rounded-full bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#5B21B6] text-xs font-semibold cursor-pointer"
                  >
                    {photoStatus === 'cutout' ? 'Use Original' : 'Remove BG'}
                  </button>
                )}
                {draft.photoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraft((prev) => ({ ...prev, photoUrl: '' }));
                      setPhotoCutoutUrl('');
                      setPhotoOriginalUrl('');
                      setPhotoStatus('none');
                    }}
                    className="px-3.5 py-2 rounded-full bg-[#F4F6F4] hover:bg-[#e5eae5] text-[#101B16] text-xs font-semibold cursor-pointer"
                  >
                    Remove Photo
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#101B16]/55">
                Background is removed automatically to a clean transparent PNG cutout.
              </p>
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
              <p className="mt-2 text-xs text-[#101B16]/65">{previewSkills.join(' · ')}</p>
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
  );
};
