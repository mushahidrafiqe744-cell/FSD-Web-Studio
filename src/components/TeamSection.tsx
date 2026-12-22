import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Github, Globe, Linkedin, Lock, User, UserPlus } from 'lucide-react';
import { normalizeExternalUrl, STUDIO_IMAGES } from '../data/studioData';
import type { AdminStatus, PageId, TeamMember } from '../types';
import {
  AnimatedText,
  MagneticButton,
  ParallaxBox,
  ScrollReveal,
  StaggerContainer,
  StaggerItem,
  STUDIO_EASE,
  StudioImage,
  TiltCard,
  useSupportsHover,
} from './MotionPrimitives';
import { TeamAdminModal } from './TeamAdminModal';

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

interface TeamSectionProps {
  members: TeamMember[];
  isLoading?: boolean;
  adminMembers: TeamMember[];
  isLoadingAdminMembers?: boolean;
  adminToken: string | null;
  adminStatus: AdminStatus;
  onRefreshAdminStatus: () => void;
  onClaimAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  onLoginAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  onLogoutAdmin: () => Promise<void>;
  onAddMember: (member: Omit<TeamMember, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onUpdateMember: (member: TeamMember) => Promise<{ ok: boolean; error?: string }>;
  onDeleteMember: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onToggleVisibility: (id: string, isVisible: boolean) => Promise<{ ok: boolean; error?: string }>;
  onReorderMembers: (orderedIds: string[]) => Promise<{ ok: boolean; error?: string }>;
  onResetDefault: () => Promise<{ ok: boolean; error?: string }>;
  onNavigate?: (page: PageId, preselectedService?: string) => void;
  variant?: 'light' | 'gray';
}

export const TeamSection: React.FC<TeamSectionProps> = ({
  members,
  isLoading = false,
  adminMembers,
  isLoadingAdminMembers = false,
  adminToken,
  adminStatus,
  onRefreshAdminStatus,
  onClaimAdmin,
  onLoginAdmin,
  onLogoutAdmin,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
  onToggleVisibility,
  onReorderMembers,
  onResetDefault,
  onNavigate,
  variant = 'light',
}) => {
  const [adminOpen, setAdminOpen] = useState(false);
  const reduced = useReducedMotion();
  const supportsHover = useSupportsHover();

  return (
    <section
      id="team-section"
      className={`relative overflow-hidden py-16 lg:py-24 border-b border-[#101B16]/10 ${
        variant === 'gray' ? 'bg-[#F4F6F4]' : 'bg-white'
      }`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={reduced ? undefined : { x: [0, 24, 0], y: [0, -18, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-24 right-[-5%] w-80 h-80 rounded-full bg-[#B9F6CA]/25 blur-3xl"
        />
        <motion.div
          animate={reduced ? undefined : { x: [0, -20, 0], y: [0, 20, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden md:block absolute -bottom-24 left-[-5%] w-72 h-72 rounded-full bg-[#B9F6CA]/20 blur-3xl"
        />
        <motion.div
          animate={reduced ? undefined : { rotate: [12, 22, 12], y: [0, -10, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden lg:block absolute top-20 left-10 w-16 h-16 rounded-2xl border border-[#101B16]/8"
        />
      </div>

      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <ScrollReveal direction="up" className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#101B16]/65 mb-2">
              <AnimatedText text="Meet Our Team" />
            </p>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[2.6rem] text-[#101B16] tracking-tight leading-[1.1] text-balance">
              <AnimatedText text="The Creative Minds Behind FSD." />
            </h2>
            <p className="mt-3 text-base sm:text-lg text-[#101B16]/75 leading-relaxed">
              <AnimatedText text="Meet the talented people turning ideas into digital experiences." />
            </p>
          </ScrollReveal>

          <ScrollReveal direction="left" delay={0.08}>
            <div className="flex flex-wrap items-center gap-2.5">
              <MagneticButton
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.sessionStorage.setItem('fsd_open_apply', '1');
                  }
                  if (onNavigate) onNavigate('team-login');
                  else setAdminOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#101B16] hover:bg-[#1e3128] rounded-full shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#B9F6CA]" aria-hidden="true" />
                <span>Apply to Join Team</span>
              </MagneticButton>
              <MagneticButton
                type="button"
                onClick={() => (onNavigate ? onNavigate('team-login') : setAdminOpen(true))}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-[#101B16] bg-[#B9F6CA] hover:bg-[#9ef0b5] rounded-full border border-[#101B16]/10 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{adminToken && adminStatus.authenticated ? 'Open Team Portal' : 'Team Login'}</span>
              </MagneticButton>
            </div>
          </ScrollReveal>
        </div>

        <ScrollReveal direction="up" delay={0.05} className="mb-10">
          <div className="group relative h-[200px] sm:h-[250px] lg:h-[280px] w-full rounded-3xl overflow-hidden bg-[#101B16] border border-[#101B16]/10 shadow-[0_12px_32px_rgba(16,27,22,0.08)]">
            <ParallaxBox offset={10} className="w-full h-[112%] -mt-[3%]">
              <StudioImage
                src={STUDIO_IMAGES.teamCollaboration}
                alt="FSD Web Studio multidisciplinary team collaborating on web architecture and UI design"
                fallbackTitle="FSD Web Studio Collaboration"
                className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
              />
            </ParallaxBox>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#101B16]/88 via-[#101B16]/35 to-transparent"
            />
            <div className="absolute bottom-5 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#B9F6CA]">
                  <AnimatedText text="Multidisciplinary Digital Studio" />
                </p>
                <p className="font-display font-bold text-lg sm:text-xl mt-0.5">
                  <AnimatedText text="Strategy, UI/UX design, full-stack code, and growth under one roof." />
                </p>
              </div>
              <span className="text-xs font-medium text-white/80 whitespace-nowrap">
                {members.length} Active Specialist{members.length === 1 ? '' : 's'}
              </span>
            </div>
          </div>
        </ScrollReveal>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div key={idx} className="h-[420px] rounded-3xl bg-white border border-[#101B16]/10 animate-pulse" />
            ))}
          </div>
        ) : members.length === 0 ? (
          <ScrollReveal className="bg-white rounded-3xl border border-[#101B16]/10 p-12 text-center space-y-4">
            <p className="font-display font-bold text-lg text-[#101B16]">No public team profiles active right now</p>
            <p className="text-sm text-[#101B16]/65 max-w-md mx-auto">
              Team member profiles will appear here once published.
            </p>
            <MagneticButton
              type="button"
              onClick={() => (onNavigate ? onNavigate('team-login') : setAdminOpen(true))}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-[#101B16] bg-[#B9F6CA] hover:bg-[#9ef0b5] rounded-full cursor-pointer"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Team Login</span>
            </MagneticButton>
          </ScrollReveal>
        ) : (
          <StaggerContainer
            stagger={0.07}
            className={
              members.length === 1
                ? 'grid grid-cols-1 max-w-md mx-auto gap-7'
                : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7'
            }
          >
            {members.map((member) => {
              const linkedinHref = normalizeExternalUrl(member.linkedinUrl);
              const githubHref = normalizeExternalUrl(
                member.githubUrl || (member.secondaryType === 'portfolio' ? undefined : member.secondaryUrl)
              );
              const portfolioHref = normalizeExternalUrl(
                member.portfolioUrl || (member.secondaryType === 'portfolio' ? member.secondaryUrl : undefined)
              );
              const hasAnyLink = Boolean(linkedinHref || githubHref || portfolioHref);
              const isFeatured = Boolean(member.isFeatured);
              const initials = getInitials(member.fullName);

              return (
                <StaggerItem key={member.id}>
                  <div className="group relative h-full rounded-3xl p-[1.5px] transition-all duration-300">
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 rounded-3xl bg-gradient-to-br from-[#B9F6CA] via-[#101B16]/25 to-[#B9F6CA]/80 transition-opacity duration-300 ${
                        isFeatured ? 'opacity-70 group-hover:opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-1 rounded-[28px] bg-[#B9F6CA]/30 blur-xl opacity-0 group-hover:opacity-65 transition-opacity duration-500"
                    />
                    <TiltCard
                      maxTilt={5}
                      liftY={-6}
                      spotlightColor="rgba(185, 246, 202, 0.24)"
                      data-cursor="team"
                      className={`relative h-full bg-white rounded-[22px] overflow-hidden border transition-[border-color,box-shadow] duration-300 ${
                        isFeatured
                          ? 'border-[#101B16]/20 shadow-[0_14px_38px_rgba(16,27,22,0.09)] group-hover:shadow-[0_24px_54px_rgba(16,27,22,0.16)]'
                          : 'border-[#101B16]/10 group-hover:border-transparent shadow-[0_6px_22px_rgba(16,27,22,0.04)] group-hover:shadow-[0_22px_48px_rgba(16,27,22,0.14)]'
                      }`}
                    >
                      {isFeatured && (
                        <div
                          aria-hidden="true"
                          className="h-[3px] w-full bg-gradient-to-r from-[#101B16] via-[#B9F6CA] to-[#101B16]"
                        />
                      )}

                      <div>
                        <div
                          className={`relative aspect-[4/3] w-full overflow-hidden ${
                            member.id === 'member-all-team-seo'
                              ? 'bg-[#140B2D]'
                              : 'bg-gradient-to-b from-[#EDE8FC] via-[#D9CFF6] to-[#B7A5EC]'
                          }`}
                        >
                          {member.photoUrl ? (
                            <StudioImage
                              src={member.photoUrl}
                              alt={`${member.fullName} — ${member.jobTitle}`}
                              fallbackTitle={member.fullName}
                              fallbackSubtitle={member.jobTitle}
                              className={`w-full h-full ${
                                member.id === 'member-all-team-seo'
                                  ? 'object-contain object-center'
                                  : 'object-cover object-top'
                              } transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.07]`}
                            />
                          ) : (
                            <div className="relative w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-[#101B16] via-[#15261e] to-[#0b130f] text-white transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]">
                              <div
                                aria-hidden="true"
                                className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-[#B9F6CA]/12 blur-2xl group-hover:bg-[#B9F6CA]/22 transition-colors duration-300"
                              />
                              <div className="relative w-16 h-16 rounded-2xl bg-[#B9F6CA]/14 border border-[#B9F6CA]/35 flex items-center justify-center text-[#B9F6CA] font-display font-extrabold text-xl tracking-tight mb-3 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                                {initials || <User className="w-7 h-7" aria-hidden="true" />}
                              </div>
                              <span className="text-[11px] font-bold uppercase tracking-wider text-[#B9F6CA]/90 text-center">
                                {member.jobTitle}
                              </span>
                              <span className="mt-1 text-[11px] text-white/55 text-center">
                                Profile photo coming soon
                              </span>
                            </div>
                          )}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101B16]/45 via-transparent to-transparent opacity-60 group-hover:opacity-30 transition-opacity duration-300"
                          />
                        </div>

                        <div className="p-6">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#101B16]/60 transition-transform duration-200 group-hover:translate-x-0.5">
                              <AnimatedText text={member.jobTitle} />
                            </p>
                            {(() => {
                              const title = member.jobTitle;
                              const execBadge = /\b(ceo|chief executive)\b/i.test(title)
                                ? 'CEO'
                                : /\b(coo|chief operating)\b/i.test(title)
                                  ? 'COO'
                                  : /\b(cfo|chief financial)\b/i.test(title)
                                    ? 'CFO'
                                    : /\b(cto|chief technology)\b/i.test(title)
                                      ? 'CTO'
                                      : /\b(cmo|chief marketing)\b/i.test(title)
                                        ? 'CMO'
                                        : /\b(hr manager|human resources)\b/i.test(title)
                                          ? 'HR'
                                          : null;

                              if (execBadge) {
                                return (
                                  <span className="text-[11px] font-bold text-[#B9F6CA] bg-[#101B16] px-2.5 py-0.5 rounded-md whitespace-nowrap">
                                    <AnimatedText text={execBadge} />
                                  </span>
                                );
                              }
                              if (isFeatured) {
                                return (
                                  <span className="text-[11px] font-bold text-[#101B16] bg-[#B9F6CA]/70 px-2 py-0.5 rounded-md">
                                    <AnimatedText text="Core Focus" />
                                  </span>
                                );
                              }
                              return null;
                            })()}
                          </div>

                          <h3 className="font-display font-extrabold text-xl text-[#101B16] mt-1.5 transition-transform duration-200 group-hover:translate-x-0.5">
                            <AnimatedText text={member.fullName} />
                          </h3>

                          {member.specialty && (
                            <p className="mt-1 text-xs font-semibold text-[#101B16]/75 leading-snug">
                              <AnimatedText text={member.specialty} />
                            </p>
                          )}

                          <p className="mt-3 text-sm text-[#101B16]/75 leading-relaxed">
                            <AnimatedText text={member.bio} />
                          </p>

                          {member.skills && member.skills.length > 0 && (
                            <div className="mt-4 flex flex-wrap gap-1.5">
                              {member.skills.slice(0, 5).map((skill) => (
                                <span
                                  key={skill}
                                  className="px-2.5 py-1 rounded-md bg-[#F4F6F4] group-hover:bg-[#e9f0ea] text-[#101B16]/85 text-[11px] font-semibold transition-colors duration-200"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="px-6 py-4 border-t border-[#101B16]/8 bg-[#F4F6F4]/55 flex items-center justify-between gap-3">
                        {hasAnyLink ? (
                          <div className="flex flex-wrap items-center gap-2">
                            {linkedinHref && (
                              <motion.a
                                href={linkedinHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${member.fullName} LinkedIn`}
                                whileHover={supportsHover ? { y: -2, scale: 1.05 } : undefined}
                                whileTap={{ scale: 0.95 }}
                                transition={{ duration: 0.18, ease: STUDIO_EASE }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#101B16]/10 hover:bg-[#B9F6CA] hover:border-[#101B16]/20 text-[#101B16] text-xs font-semibold transition-colors"
                              >
                                <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>LinkedIn</span>
                                <ArrowUpRight className="w-3 h-3 opacity-70" aria-hidden="true" />
                              </motion.a>
                            )}
                            {githubHref && (
                              <motion.a
                                href={githubHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${member.fullName} GitHub`}
                                whileHover={supportsHover ? { y: -2, scale: 1.05 } : undefined}
                                whileTap={{ scale: 0.95 }}
                                transition={{ duration: 0.18, ease: STUDIO_EASE }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#101B16]/10 hover:bg-[#B9F6CA] hover:border-[#101B16]/20 text-[#101B16] text-xs font-semibold transition-colors"
                              >
                                <Github className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>GitHub</span>
                                <ArrowUpRight className="w-3 h-3 opacity-70" aria-hidden="true" />
                              </motion.a>
                            )}
                            {portfolioHref && (
                              <motion.a
                                href={portfolioHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${member.fullName} Projects`}
                                whileHover={supportsHover ? { y: -2, scale: 1.05 } : undefined}
                                whileTap={{ scale: 0.95 }}
                                transition={{ duration: 0.18, ease: STUDIO_EASE }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#101B16]/10 hover:bg-[#B9F6CA] hover:border-[#101B16]/20 text-[#101B16] text-xs font-semibold transition-colors"
                              >
                                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Projects</span>
                                <ArrowUpRight className="w-3 h-3 opacity-70" aria-hidden="true" />
                              </motion.a>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] font-medium text-[#101B16]/50">
                            FSD Web Studio · Specialist Profile
                          </span>
                        )}
                      </div>
                    </TiltCard>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        )}
      </div>

      <TeamAdminModal
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        adminToken={adminToken}
        adminStatus={adminStatus}
        onRefreshStatus={onRefreshAdminStatus}
        onClaimAdmin={onClaimAdmin}
        onLoginAdmin={onLoginAdmin}
        onLogoutAdmin={onLogoutAdmin}
        adminMembers={adminMembers}
        isLoadingAdminMembers={isLoadingAdminMembers}
        onAddMember={onAddMember}
        onUpdateMember={onUpdateMember}
        onDeleteMember={onDeleteMember}
        onToggleVisibility={onToggleVisibility}
        onReorderMembers={onReorderMembers}
        onResetDefault={onResetDefault}
      />
    </section>
  );
};
