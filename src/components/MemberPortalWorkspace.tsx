import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Fingerprint,
  Github,
  Globe,
  Linkedin,
  Loader2,
  LogOut,
  Save,
  Upload,
  User,
  Users,
} from 'lucide-react';
import type { AdminStatus, MemberProfileUpdatePayload, PageId, TeamMember } from '@/types';
import { STUDIO_INFO } from '@/data/studioData';
import { StudioImage, WordByWordText } from './MotionPrimitives';

function resizePortraitImage(file: File): Promise<string> {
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

interface MemberPortalWorkspaceProps {
  member: TeamMember | null;
  publicMembers: TeamMember[];
  adminStatus: AdminStatus;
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
  adminStatus,
  onUpdateOwnProfile,
  onEnrollBiometric,
  onRevokeBiometric,
  onLogout,
  onNavigate,
}) => {
  const [fullName, setFullName] = useState(member?.fullName || adminStatus.accountLabel || '');
  const [jobTitle, setJobTitle] = useState(member?.jobTitle || '');
  const [specialty, setSpecialty] = useState(member?.specialty || '');
  const [skillsText, setSkillsText] = useState((member?.skills || []).join(', '));
  const [bio, setBio] = useState(member?.bio || '');
  const [photoUrl, setPhotoUrl] = useState(member?.photoUrl || '');
  const [portfolioUrl, setPortfolioUrl] = useState(member?.portfolioUrl || '');
  const [githubUrl, setGithubUrl] = useState(member?.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(member?.linkedinUrl || '');
  const [saving, setSaving] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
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

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const resized = await resizePortraitImage(file);
      setPhotoUrl(resized);
    } catch {
      setErrorMsg('Could not process selected photo. Try another PNG or JPG file.');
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
    setSuccessMsg('Your team profile has been updated and synced.');
  };

  const displayName = member?.fullName || adminStatus.accountLabel || 'Team Member';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="bg-[#F4F6F4] text-[#101B16] min-h-[75vh] pb-20">
      <section className="bg-[#101B16] text-white border-b border-white/10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#B9F6CA]">
                {STUDIO_INFO.brandName} · Member Workspace
              </p>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl tracking-tight mt-1 text-balance">
                <WordByWordText text={`Welcome, ${displayName}`} trigger="mount" delay={0.05} stagger={0.09} />
              </h1>
              <p className="mt-2 text-sm text-white/75 flex flex-wrap items-center gap-2">
                <span>{member?.jobTitle || 'Studio Specialist'}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {member?.isVisible === false ? 'Hidden by Admin' : 'Listed on Public Team'}
                </span>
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
                onClick={onLogout}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#B9F6CA] hover:bg-[#9ef0b5] text-[#101B16] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 grid grid-cols-1 lg:grid-cols-12 gap-7">
        <div className="lg:col-span-8 bg-white rounded-3xl border border-[#101B16]/10 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#101B16]/10">
            <div>
              <h2 className="font-display font-bold text-xl text-[#101B16]">My Team Profile</h2>
              <p className="text-xs text-[#101B16]/65 mt-0.5">
                Keep your role, skills, bio, and links updated on the studio&apos;s public Team page.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#B9F6CA]/45 text-[#101B16] text-xs font-bold">
              <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Team Member</span>
            </span>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="w-20 h-20 rounded-2xl overflow-hidden bg-[#101B16] text-[#B9F6CA] flex items-center justify-center shrink-0 border border-[#101B16]/15">
                {photoUrl ? (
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
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F4F6F4] hover:bg-[#e5ece6] border border-[#101B16]/15 text-xs font-semibold text-[#101B16] transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Upload Profile Photo</span>
                </button>
                {photoUrl && (
                  <button
                    type="button"
                    onClick={() => setPhotoUrl('')}
                    className="px-3 py-2 rounded-full text-xs font-semibold text-[#101B16]/65 hover:text-red-700 transition-colors cursor-pointer"
                  >
                    Remove Photo
                  </button>
                )}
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

        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white rounded-3xl border border-[#101B16]/10 p-6 shadow-xs">
            <h2 className="font-display font-bold text-base text-[#101B16]">Studio Team Directory</h2>
            <p className="text-xs text-[#101B16]/65 mt-0.5">
              {publicMembers.length} active specialist{publicMembers.length === 1 ? '' : 's'} at {STUDIO_INFO.brandName}
            </p>
            <ul className="mt-4 space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {publicMembers.map((colleague) => {
                const isYou = colleague.id === member?.id;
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
                        <span className="text-xs font-bold">
                          {colleague.fullName.slice(0, 2).toUpperCase()}
                        </span>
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
      </section>
    </div>
  );
};
