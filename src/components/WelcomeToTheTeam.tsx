import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { STUDIO_INFO, TEAM_SPOTLIGHT_MEMBERS } from '../data/studioData';
import type { TeamMember, TeamSpotlightItem } from '../types';
import { AnimatedText, STUDIO_EASE, StudioImage, useSupportsHover } from './MotionPrimitives';

const PHOTO_RADIAL_MASK: React.CSSProperties = {
  WebkitMaskImage:
    'radial-gradient(ellipse 82% 96% at 50% 48%, rgba(0,0,0,1) 75%, rgba(0,0,0,0.92) 92%, rgba(0,0,0,1) 100%)',
  maskImage:
    'radial-gradient(ellipse 82% 96% at 50% 48%, rgba(0,0,0,1) 75%, rgba(0,0,0,0.92) 92%, rgba(0,0,0,1) 100%)',
};

const CUTOUT_LINEAR_MASK: React.CSSProperties = {
  WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 85%, rgba(0,0,0,0.95) 95%, rgba(0,0,0,1) 100%)',
  maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 85%, rgba(0,0,0,0.95) 95%, rgba(0,0,0,1) 100%)',
};

interface WelcomeToTheTeamProps {
  members?: TeamMember[];
}

export const WelcomeToTheTeam: React.FC<WelcomeToTheTeamProps> = ({ members }) => {
  const reduced = useReducedMotion();
  const supportsHover = useSupportsHover();

  const spotlightItems: TeamSpotlightItem[] =
    members && members.length > 0
      ? members.map((member, idx) => {
          const isCutout = Boolean(
            member.photoUrl &&
              (member.photoUrl.includes('team_portrait_mushahid') || member.id === 'member-mushahid-hussain')
          );
          return {
            id: member.id,
            name: member.fullName,
            designation: member.jobTitle,
            portrait: member.photoUrl || '',
            portfolioUrl: member.portfolioUrl,
            isTransparentCutout: isCutout,
            zClass: idx % 2 === 0 ? 'z-20' : 'z-10',
            scaleClass: 'scale-100',
          };
        })
      : members && members.length === 0
        ? []
        : TEAM_SPOTLIGHT_MEMBERS;

  if (spotlightItems.length === 0) {
    return null;
  }

  const gridClass =
    spotlightItems.length === 1
      ? 'relative flex justify-center items-stretch pt-2 w-full'
      : spotlightItems.length === 2
        ? 'relative grid grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto items-stretch pt-2 w-full gap-4'
        : spotlightItems.length === 3
          ? 'relative grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 max-w-5xl mx-auto items-stretch pt-2 w-full gap-2'
          : spotlightItems.length === 4
            ? 'relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 max-w-6xl mx-auto items-stretch pt-2 w-full'
            : 'relative grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 items-stretch pt-2 w-full';

  return (
    <section
      aria-label="Welcome to the Team"
      className="relative w-full overflow-hidden border-b border-[#5B21B6]/20 bg-gradient-to-b from-white via-[#F3EAFF] via-40% to-[#6D28D9] pb-0"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={reduced ? undefined : { scale: [1, 1.08, 1], opacity: [0.38, 0.54, 0.38] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[340px] rounded-full bg-[#C084FC]/30 blur-3xl"
        />
        <div className="absolute bottom-12 left-1/4 w-96 h-72 rounded-full bg-[#A855F7]/35 blur-3xl" />
        <div className="absolute bottom-8 right-1/4 w-96 h-72 rounded-full bg-[#7C3AED]/40 blur-3xl" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/90 to-transparent" />
      </div>

      <div className="relative w-full max-w-full mx-auto px-2 sm:px-4 lg:px-6 pt-8 sm:pt-10 lg:pt-12 pb-0">
        <motion.div
          initial={reduced ? false : { opacity: 0, x: -12 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45, ease: STUDIO_EASE }}
          className="flex items-center justify-between gap-4 mb-4 sm:mb-3 lg:mb-1 px-4 sm:px-6"
        >
          <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white/75 backdrop-blur-md border border-[#7C3AED]/15 shadow-[0_6px_22px_rgba(91,33,182,0.08)]">
            <svg width="24" height="24" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="shrink-0">
              <rect width="32" height="32" rx="8" fill="#4C1D95" />
              <path d="M8.5 9.5H23.5V13H12.5V15H20.5V18.5H12.5V23H8.5V9.5Z" fill="#FFFFFF" />
              <rect x="19.5" y="18.5" width="4" height="4.5" rx="1" fill="#E9D5FF" />
            </svg>
            <span className="font-display font-bold text-xs sm:text-sm tracking-tight text-[#2E1065] whitespace-nowrap">
              <AnimatedText text={STUDIO_INFO.brandName} stagger={0.018} />
            </span>
          </div>
        </motion.div>

        <div className="text-center max-w-3xl mx-auto pt-1 pb-8 sm:pb-10 lg:pb-12 px-4">
          <h2 className="font-display font-extrabold tracking-tight leading-[0.95] text-balance select-none">
            <motion.span
              initial={reduced ? false : { opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.55, ease: STUDIO_EASE }}
              className="block text-4xl sm:text-6xl lg:text-[4.25rem] text-[#3B0764] tracking-[0.04em]"
            >
              <AnimatedText text="WELCOME" stagger={0.035} />
            </motion.span>
            <motion.span
              initial={reduced ? false : { opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.6, delay: 0.1, ease: STUDIO_EASE }}
              className="block mt-1 text-4xl sm:text-6xl lg:text-[4.5rem] drop-shadow-[0_6px_18px_rgba(124,58,237,0.18)]"
            >
              <AnimatedText
                text="TO THE TEAM!"
                delay={0.14}
                stagger={0.032}
                letterClassName="bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#9333EA] bg-clip-text text-transparent"
              />
            </motion.span>
          </h2>
        </div>

        <div className={gridClass}>
          {spotlightItems.map((member, idx) => {
            const hasDivider = idx < spotlightItems.length - 1;
            const isSolo = spotlightItems.length === 1;
            return (
              <div
                key={member.id}
                className={`group relative flex flex-col justify-between items-center text-center min-h-[380px] sm:min-h-[410px] lg:min-h-[460px] pt-2 ${
                  isSolo ? 'w-full max-w-[340px]' : ''
                } ${member.zClass}`}
              >
                {hasDivider && (
                  <motion.span
                    aria-hidden="true"
                    initial={reduced ? false : { scaleY: 0, opacity: 0 }}
                    whileInView={{ scaleY: 1, opacity: 1 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.65, delay: 0.12 + idx * 0.07, ease: STUDIO_EASE }}
                    style={{ transformOrigin: 'top center' }}
                    className="hidden lg:block pointer-events-none absolute top-0 bottom-0 right-0 w-px bg-gradient-to-b from-[#7C3AED]/15 via-[#6D28D9]/40 to-white/25 z-30"
                  />
                )}

                <motion.div
                  initial={reduced ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.5, delay: 0.14 + idx * 0.08, ease: STUDIO_EASE }}
                  className="relative z-40 px-2 sm:px-3 w-full max-w-[260px]"
                >
                  <div className="min-h-[92px] flex flex-col justify-center rounded-2xl bg-white/70 backdrop-blur-md border border-white/85 shadow-[0_8px_24px_rgba(91,33,182,0.08)] px-3.5 py-3 transition-all duration-300 group-hover:bg-white/90 group-hover:border-[#A855F7]/35 group-hover:-translate-y-1">
                    <h3 className="font-display font-extrabold text-base sm:text-lg tracking-wide text-[#2E1065] leading-tight">
                      <AnimatedText text={member.name} delay={0.1 + idx * 0.05} />
                    </h3>
                    <p className="mt-1.5 text-[10px] font-bold tracking-[0.09em] text-[#6D28D9] leading-snug">
                      <AnimatedText text={member.designation} delay={0.16 + idx * 0.05} />
                    </p>
                    {member.portfolioUrl && (
                      <a
                        href={member.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center justify-center gap-1 self-center px-3 py-1 rounded-full bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-[10px] font-bold tracking-wide transition-colors shadow-xs"
                      >
                        <span>Projects</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </motion.div>

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full bg-white/25 blur-2xl opacity-60 group-hover:opacity-90 transition-opacity duration-300"
                />

                <motion.div
                  initial={reduced ? false : { opacity: 0, y: 32, scale: 0.96 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.6, delay: 0.2 + idx * 0.09, ease: STUDIO_EASE }}
                  whileHover={supportsHover ? { y: -5, scale: 1.03 } : undefined}
                  className={`relative mt-3 ${
                    isSolo
                      ? 'w-[86%] sm:w-[92%] max-w-[300px]'
                      : 'w-[92%] sm:w-[102%] lg:w-[118%] lg:-mx-[9%]'
                  } aspect-[3/4] max-h-[330px] lg:max-h-[365px] origin-bottom transition-transform duration-300 ${member.scaleClass}`}
                >
                  <div
                    className="w-full h-full overflow-hidden"
                    style={member.isTransparentCutout ? CUTOUT_LINEAR_MASK : PHOTO_RADIAL_MASK}
                  >
                    <StudioImage
                      src={member.portrait}
                      alt={`${member.name} — ${member.designation}`}
                      fallbackTitle={member.name}
                      fallbackSubtitle={member.designation}
                      className={`w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 ${
                        member.isTransparentCutout ? 'object-contain object-bottom' : 'object-cover object-top'
                      }`}
                    />
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

