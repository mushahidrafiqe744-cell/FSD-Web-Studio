'use client';

import React, { Suspense, useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowDown, ArrowRight, ArrowUpRight, MessageCircle } from 'lucide-react';
import {
  ABOUT_CONTENT,
  buildWhatsAppUrl,
  DEFAULT_PROJECTS,
  HERO_BACKDROP_IMAGE,
  PROCESS_STAGES,
  SERVICES,
  STUDIO_IMAGES,
  STUDIO_INFO,
  TESTIMONIALS,
  WHY_CHOOSE_US,
} from '../data/studioData';
import type { AdminStatus, PageId, ProjectItem, TeamMember } from '../types';
import {
  AnimatedCounter,
  AnimatedText,
  MagneticButton,
  MagneticLink,
  ParallaxBox,
  ScrollReveal,
  StaggerContainer,
  StaggerItem,
  STUDIO_EASE,
  StudioImage,
  TiltCard,
  WordByWordText,
  useSupportsHover,
} from '../components/MotionPrimitives';
import { HeroParticlesCanvas } from '../components/HeroParticlesCanvas';
import { RotatingHeadlinePhrase } from '../components/RotatingHeadlinePhrase';
import { scrollToElement } from '../components/SmoothScrollController';
import { TechMarquee } from '../components/TechMarquee';
import { ServiceIcon, WhyChooseIcon } from '../components/ServiceIcons';
import { ShowcaseSection } from '../components/ShowcaseSection';
import { WelcomeToTheTeam } from '../components/WelcomeToTheTeam';
import { TeamSection } from '../components/TeamSection';

const DigitalGlobe3D = React.lazy(() =>
  import('../components/DigitalGlobe3D').then((m) => ({ default: m.DigitalGlobe3D }))
);

interface HomePageProps {
  onNavigate: (page: PageId, preselectedService?: string) => void;
  onOpenProject: (project: ProjectItem, initialTab?: 'details' | 'live') => void;
  projects: ProjectItem[];
  isLoadingProjects?: boolean;
  isModalOpen?: boolean;
  onAddProject?: (project: Omit<ProjectItem, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onUpdateProject?: (project: ProjectItem) => Promise<{ ok: boolean; error?: string }>;
  onDeleteProject?: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onResetProjects?: () => Promise<{ ok: boolean; error?: string }>;
  teamMembers: TeamMember[];
  isLoadingTeam?: boolean;
  adminMembers: TeamMember[];
  isLoadingAdminMembers?: boolean;
  adminToken: string | null;
  adminStatus: AdminStatus;
  onRefreshAdminStatus: () => void;
  onClaimAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  onLoginAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  onLogoutAdmin: () => Promise<void>;
  onAddTeamMember: (member: Omit<TeamMember, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onUpdateTeamMember: (member: TeamMember) => Promise<{ ok: boolean; error?: string }>;
  onDeleteTeamMember: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onToggleTeamVisibility: (id: string, isVisible: boolean) => Promise<{ ok: boolean; error?: string }>;
  onReorderTeam: (orderedIds: string[]) => Promise<{ ok: boolean; error?: string }>;
  onResetTeam: () => Promise<{ ok: boolean; error?: string }>;
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  onOpenProject,
  projects,
  isLoadingProjects = false,
  isModalOpen = false,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  onResetProjects,
  teamMembers,
  isLoadingTeam = false,
  adminMembers,
  isLoadingAdminMembers = false,
  adminToken,
  adminStatus,
  onRefreshAdminStatus,
  onClaimAdmin,
  onLoginAdmin,
  onLogoutAdmin,
  onAddTeamMember,
  onUpdateTeamMember,
  onDeleteTeamMember,
  onToggleTeamVisibility,
  onReorderTeam,
  onResetTeam,
}) => {
  const heroRef = useRef<HTMLElement>(null);
  const servicesRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const supportsHover = useSupportsHover();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const heroCardY = useTransform(scrollYProgress, [0, 1], reduced || !supportsHover ? [0, 0] : [0, 36]);
  const decorY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, -28]);
  const whatsappHref = buildWhatsAppUrl('Hello FSD Web Studio, I would like to discuss starting a new project.');

  return (
    <div className="bg-white text-[#101B16]">
      <section ref={heroRef} className="relative overflow-hidden bg-white border-b border-[#101B16]/10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <HeroParticlesCanvas />
          <motion.div
            animate={
              reduced
                ? undefined
                : { x: [0, 26, -14, 0], y: [0, -18, 14, 0], scale: [1, 1.06, 0.96, 1] }
            }
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-28 -left-24 w-[420px] h-[420px] rounded-full bg-[#B9F6CA]/35 blur-3xl"
          />
          <motion.div
            animate={reduced ? undefined : { x: [0, -22, 18, 0], y: [0, 22, -12, 0] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
            className="hidden md:block absolute -bottom-32 right-[15%] w-[360px] h-[360px] rounded-full bg-[#B9F6CA]/25 blur-3xl"
          />
          <motion.div
            style={{ y: decorY }}
            className="hidden lg:block absolute top-14 right-12 w-24 h-24 rounded-3xl border border-[#101B16]/8 rotate-12"
          />
        </div>

        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-10 lg:pt-16 lg:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: STUDIO_EASE }}
                className="text-sm font-bold text-[#101B16]/70 mb-4"
              >
                <AnimatedText text={`${STUDIO_INFO.brandName} · ${STUDIO_INFO.tagline}`} trigger="mount" delay={0.02} />
              </motion.p>

              <h1
                className="font-display font-extrabold text-[#101B16] tracking-tight leading-[1.08] text-balance"
                style={{ fontSize: 'clamp(2.35rem, 4.2vw, 3.75rem)' }}
              >
                <span className="block">
                  <WordByWordText text="We build digital experiences" trigger="mount" delay={0.05} stagger={0.095} />
                </span>
                <span className="block mt-0.5">
                  <RotatingHeadlinePhrase
                    phrases={[
                      'that grow your business.',
                      'that convert more clients.',
                      'that scale your brand.',
                      'that launch faster.',
                    ]}
                    initialDelay={0.43}
                  />
                </span>
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.24, ease: STUDIO_EASE }}
                className="mt-5 text-base sm:text-lg text-[#101B16]/75 leading-relaxed max-w-xl"
              >
                <AnimatedText
                  text="We turn ideas into powerful websites, digital products and experiences that help your business move forward."
                  trigger="mount"
                  delay={0.36}
                />
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.34, ease: STUDIO_EASE }}
                className="mt-8 flex flex-wrap items-center gap-3.5"
              >
                <MagneticButton
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold text-[#101B16] bg-[#B9F6CA] hover:bg-[#9ef0b5] rounded-full border border-[#101B16]/10 shadow-sm hover:shadow-[0_10px_28px_rgba(185,246,202,0.55)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <AnimatedText text="Start a Project" trigger="mount" stagger={0.02} />
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </MagneticButton>

                <MagneticButton
                  type="button"
                  onClick={() => onNavigate('projects')}
                  className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold text-[#101B16] bg-[#F4F6F4] hover:bg-[#101B16] hover:text-white rounded-full transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <AnimatedText text="Explore Our Work" trigger="mount" stagger={0.02} />
                  <ArrowUpRight
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </MagneticButton>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.16, ease: STUDIO_EASE }}
              style={{ y: heroCardY }}
              className="lg:col-span-6 flex"
            >
              <div className="relative w-full min-h-[380px] sm:min-h-[440px] lg:h-full rounded-3xl overflow-hidden bg-gradient-to-br from-[#101B16] via-[#15281f] to-[#0b1410] p-5 sm:p-8 flex items-center justify-center shadow-[0_20px_50px_rgba(16,27,22,0.14)]">
                <div className="absolute inset-0">
                  <StudioImage
                    src={HERO_BACKDROP_IMAGE}
                    alt="Abstract 3D deep forest green and lime green architectural geometry"
                    loading="eager"
                    className="w-full h-full object-cover opacity-85"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-tr from-[#101B16]/85 via-[#101B16]/35 to-transparent"
                  />
                </div>

                <motion.div
                  aria-hidden="true"
                  animate={reduced ? undefined : { scale: [1, 1.15, 1], opacity: [0.22, 0.35, 0.22] }}
                  transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-[#B9F6CA]/30 blur-3xl pointer-events-none"
                />

                <motion.div
                  animate={reduced ? undefined : { y: [0, -8, 0] }}
                  transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                  whileHover={supportsHover ? { y: -4, scale: 1.015 } : undefined}
                  className="group relative z-10 w-full max-w-[430px] rounded-2xl bg-white/95 backdrop-blur-md border border-white/40 shadow-2xl overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-[#F4F6F4] border-b border-[#101B16]/10 flex items-center justify-between">
                    <span className="font-mono text-[11px] text-[#101B16]/60 truncate">fsdwebstudio.com</span>
                    <span className="text-[11px] font-bold text-[#101B16]">Web Experience</span>
                  </div>

                  <div className="p-4 sm:p-5 space-y-3.5">
                    <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-[#101B16] border border-[#101B16]/10">
                      <StudioImage
                        src={STUDIO_IMAGES.heroMockupPreview}
                        alt="Modern web architecture preview on clean studio display"
                        loading="eager"
                        fallbackTitle={STUDIO_INFO.brandName}
                        className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#101B16]/65 via-transparent to-transparent"
                      />
                      <p className="absolute bottom-2.5 left-3 right-3 text-[11px] font-semibold text-white">
                        Digital Product Architecture · Responsive Engineering
                      </p>
                    </div>

                    <h2 className="font-display font-extrabold text-base sm:text-lg text-[#101B16] leading-snug">
                      <AnimatedText text="Fast, minimal interfaces crafted to convert." trigger="mount" delay={0.3} />
                    </h2>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-2.5 rounded-xl bg-[#F4F6F4] transition-colors hover:bg-[#e9eee9]">
                        <div className="text-xs font-bold text-[#101B16]">Mobile-First</div>
                        <div className="text-[11px] text-[#101B16]/65 mt-0.5">Responsive layout</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#B9F6CA] transition-colors hover:bg-[#a6f2bc]">
                        <div className="text-xs font-bold text-[#101B16]">Custom Code</div>
                        <div className="text-[11px] text-[#101B16]/80 mt-0.5">React & TypeScript</div>
                      </div>
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  animate={reduced ? undefined : { y: [0, 7, 0] }}
                  transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                  className="hidden sm:flex flex-col z-20 absolute bottom-4 right-4 w-44 rounded-2xl bg-[#101B16]/95 backdrop-blur-md border border-[#B9F6CA]/35 p-3.5 shadow-xl text-white"
                >
                  <div className="text-[10px] font-semibold text-[#B9F6CA]">Mobile Viewport</div>
                  <div className="font-display font-bold text-xs mt-1 leading-snug">
                    Tailored UI across every device
                  </div>
                  <div className="mt-2.5 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                    <motion.div
                      initial={{ width: '25%' }}
                      animate={{ width: '80%' }}
                      transition={{ duration: 1.1, delay: 0.4, ease: STUDIO_EASE }}
                      className="h-full bg-[#B9F6CA] rounded-full"
                    />
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.55, ease: STUDIO_EASE }}
            className="mt-10 lg:mt-12 flex justify-center"
          >
            <button
              type="button"
              onClick={() => scrollToElement(servicesRef.current)}
              aria-label="Scroll to services section"
              className="group inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold text-[#101B16]/65 hover:text-[#101B16] hover:bg-[#F4F6F4] transition-colors cursor-pointer"
            >
              <span>Scroll to explore</span>
              <motion.span
                animate={reduced ? undefined : { y: [0, 4, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                className="inline-flex"
              >
                <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
              </motion.span>
            </button>
          </motion.div>
        </div>
      </section>

      <TechMarquee />

      <section ref={servicesRef} className="py-16 lg:py-24 bg-[#F4F6F4] border-b border-[#101B16]/10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <ScrollReveal direction="up" className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#101B16]/65 mb-2">
                <AnimatedText text="Our Services" />
              </p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#101B16] tracking-tight text-balance">
                <AnimatedText text="Focused digital capabilities built around business growth." />
              </h2>
            </ScrollReveal>

            <ScrollReveal direction="left" delay={0.08}>
              <MagneticButton
                type="button"
                onClick={() => onNavigate('services')}
                className="group inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold text-[#101B16] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>All Services</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </MagneticButton>
            </ScrollReveal>
          </div>

          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {SERVICES.map((service) => (
              <StaggerItem key={service.id}>
                <TiltCard
                  maxTilt={6}
                  liftY={-6}
                  className="group h-full bg-white rounded-2xl border border-[#101B16]/8 hover:border-[#101B16]/25 p-4 sm:p-5 shadow-[0_4px_20px_rgba(16,27,22,0.04)] hover:shadow-[0_18px_36px_rgba(16,27,22,0.1)] transition-[border-color,box-shadow] duration-300"
                >
                  <div>
                    <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#101B16] mb-4">
                      <StudioImage
                        src={service.image}
                        alt={`${service.title} visual showcase by FSD Web Studio`}
                        fallbackTitle={service.title}
                        className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#101B16]/75 via-[#101B16]/15 to-transparent"
                      />
                      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                        <div className="w-9 h-9 rounded-lg bg-[#101B16]/90 text-[#B9F6CA] border border-[#B9F6CA]/30 flex items-center justify-center group-hover:bg-[#B9F6CA] group-hover:text-[#101B16] group-hover:scale-105 transition-all duration-300 ease-out">
                          <ServiceIcon name={service.iconName} className="w-4 h-4" />
                        </div>
                        <span className="font-mono text-xs font-semibold text-white/90 tabular-nums drop-shadow-sm">
                          {service.index}
                        </span>
                      </div>
                    </div>

                    <h3 className="font-display font-bold text-lg text-[#101B16] transition-transform duration-200 group-hover:translate-x-0.5">
                      <AnimatedText text={service.title} />
                    </h3>
                    <p className="mt-2 text-sm text-[#101B16]/70 leading-relaxed">
                      <AnimatedText text={service.description} />
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#101B16]/8">
                    <button
                      type="button"
                      onClick={() => onNavigate('contact', service.title)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#101B16] link-underline whitespace-nowrap cursor-pointer"
                    >
                      <span>Inquire Now</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </TiltCard>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      <section className="relative overflow-hidden py-16 lg:py-24 bg-[#101B16] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <StudioImage src={STUDIO_IMAGES.ctaBackdrop} alt="" className="w-full h-full object-cover opacity-20" />
          <div className="absolute inset-0 bg-gradient-to-br from-[#101B16]/95 via-[#101B16]/88 to-[#0b1410]/95" />
        </div>
        <motion.div
          aria-hidden="true"
          animate={reduced ? undefined : { x: [0, 30, 0], y: [0, -20, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 right-0 w-96 h-96 rounded-full bg-[#B9F6CA]/10 blur-3xl"
        />

        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <ScrollReveal direction="right" className="lg:col-span-6 space-y-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#B9F6CA]">
                <AnimatedText text="About FSD Web Studio" />
              </p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight leading-[1.1] text-balance">
                <AnimatedText text={ABOUT_CONTENT.title} />
              </h2>
              <p className="text-base text-white/80 leading-relaxed">
                <AnimatedText text={ABOUT_CONTENT.whoWeAre} />
              </p>

              <div className="pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <div className="font-display font-extrabold text-2xl sm:text-3xl text-[#B9F6CA]">
                    <AnimatedCounter to={projects.length || DEFAULT_PROJECTS.length} suffix="+" />
                  </div>
                  <div className="text-xs text-white/70 mt-0.5">Live Projects</div>
                </div>
                <div>
                  <div className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                    <AnimatedCounter to={SERVICES.length} />
                  </div>
                  <div className="text-xs text-white/70 mt-0.5">Core Services</div>
                </div>
                <div>
                  <div className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                    <AnimatedCounter to={PROCESS_STAGES.length} />
                  </div>
                  <div className="text-xs text-white/70 mt-0.5">Delivery Stages</div>
                </div>
                <div>
                  <div className="font-display font-extrabold text-2xl sm:text-3xl text-[#B9F6CA]">
                    <AnimatedCounter to={teamMembers.length} />
                  </div>
                  <div className="text-xs text-white/70 mt-0.5">Specialists</div>
                </div>
              </div>

              <div className="pt-2">
                <MagneticButton
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="group inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-[#101B16] bg-[#B9F6CA] hover:bg-[#9ef0b5] rounded-full shadow-sm hover:shadow-[0_10px_24px_rgba(185,246,202,0.3)] transition-all duration-200 whitespace-nowrap cursor-pointer"
                >
                  <AnimatedText text="About Our Studio" />
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </MagneticButton>
              </div>
            </ScrollReveal>

            <div className="lg:col-span-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-stretch">
                <ScrollReveal direction="left">
                  <ParallaxBox offset={14} className="h-full">
                    <motion.div
                      whileHover={supportsHover ? { scale: 1.015 } : undefined}
                      transition={{ duration: 0.3, ease: STUDIO_EASE }}
                      className="group relative aspect-[4/3] w-full h-full rounded-2xl overflow-hidden border border-white/15 bg-[#0b1410] shadow-xl"
                    >
                      <StudioImage
                        src={STUDIO_IMAGES.aboutWorkspace}
                        alt="Minimalist architectural studio workspace at FSD Web Studio"
                        fallbackTitle="FSD Web Studio Workspace"
                        className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#101B16]/85 via-[#101B16]/25 to-transparent"
                      />
                      <div className="absolute bottom-3.5 left-4 right-4">
                        <span className="font-display font-bold text-sm text-white block">
                          Design & Engineering Studio
                        </span>
                        <span className="text-xs font-semibold text-[#B9F6CA]">Built for Lasting Clarity</span>
                      </div>
                    </motion.div>
                  </ParallaxBox>
                </ScrollReveal>

                <ScrollReveal direction="left" delay={0.08}>
                  <div className="relative aspect-[4/3] w-full h-full rounded-2xl overflow-hidden border border-white/15 bg-[#09150F] shadow-xl flex flex-col">
                    <div className="relative flex-1 min-h-[165px]">
                      <Suspense
                        fallback={
                          <div className="w-full h-full flex items-center justify-center bg-[#09150F] text-xs text-[#B9F6CA]">
                            Loading 3D Globe...
                          </div>
                        }
                      >
                        <DigitalGlobe3D />
                      </Suspense>
                    </div>
                    <div className="px-4 py-2.5 bg-[#0b1812] border-t border-white/10 flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-xs text-white">Global Reach</span>
                      <span className="text-[11px] font-semibold text-[#B9F6CA]">Worldwide Delivery</span>
                    </div>
                  </div>
                </ScrollReveal>
              </div>

              <StaggerContainer stagger={0.1} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <StaggerItem direction="left">
                  <motion.div
                    whileHover={supportsHover ? { y: -4 } : undefined}
                    transition={{ duration: 0.22, ease: STUDIO_EASE }}
                    className="h-full p-6 rounded-2xl bg-white/5 hover:bg-white/[0.08] border border-white/10 hover:border-[#B9F6CA]/35 space-y-2.5 transition-colors duration-200"
                  >
                    <h3 className="font-display font-bold text-lg text-[#B9F6CA]">
                      <AnimatedText text="Our Mission" />
                    </h3>
                    <p className="text-sm text-white/75 leading-relaxed">
                      <AnimatedText text={ABOUT_CONTENT.mission} />
                    </p>
                  </motion.div>
                </StaggerItem>

                <StaggerItem direction="left">
                  <motion.div
                    whileHover={supportsHover ? { y: -4 } : undefined}
                    transition={{ duration: 0.22, ease: STUDIO_EASE }}
                    className="h-full p-6 rounded-2xl bg-white/5 hover:bg-white/[0.08] border border-white/10 hover:border-[#B9F6CA]/35 space-y-2.5 transition-colors duration-200"
                  >
                    <h3 className="font-display font-bold text-lg text-[#B9F6CA]">
                      <AnimatedText text="Our Vision" />
                    </h3>
                    <p className="text-sm text-white/75 leading-relaxed">
                      <AnimatedText text={ABOUT_CONTENT.vision} />
                    </p>
                  </motion.div>
                </StaggerItem>
              </StaggerContainer>
            </div>
          </div>
        </div>
      </section>

      <ShowcaseSection
        projects={projects}
        isLoading={isLoadingProjects}
        isModalBlockingKeys={isModalOpen}
        variant="gray"
        onOpenProject={onOpenProject}
        onAddProject={onAddProject}
        onUpdateProject={onUpdateProject}
        onDeleteProject={onDeleteProject}
        onResetProjects={onResetProjects}
      />

      <section className="relative overflow-hidden py-16 lg:py-24 bg-[#101B16] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <StudioImage src={STUDIO_IMAGES.ctaBackdrop} alt="" className="w-full h-full object-cover opacity-15" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#101B16]/95 via-[#101B16]/90 to-[#101B16]/95" />
        </div>
        <motion.div
          aria-hidden="true"
          animate={reduced ? undefined : { x: [0, -24, 0], y: [0, 18, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-[#B9F6CA]/10 blur-3xl"
        />

        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal direction="up" className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-[#B9F6CA] mb-2">
              <AnimatedText text="Our Process" />
            </p>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-balance">
              <AnimatedText text="Four clear stages from idea to live launch." />
            </h2>
          </ScrollReveal>

          <StaggerContainer stagger={0.08} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PROCESS_STAGES.map((stage) => (
              <StaggerItem key={stage.number}>
                <motion.div
                  whileHover={supportsHover ? { y: -5 } : undefined}
                  transition={{ duration: 0.22, ease: STUDIO_EASE }}
                  className="group h-full rounded-2xl bg-white/5 hover:bg-white/[0.08] border border-white/10 hover:border-[#B9F6CA]/35 p-4 sm:p-5 flex flex-col justify-between transition-colors duration-200"
                >
                  <div>
                    <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-[#0b1410] mb-4 border border-white/10">
                      <StudioImage
                        src={stage.image}
                        alt={`${stage.title} stage at FSD Web Studio`}
                        fallbackTitle={stage.title}
                        className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#101B16]/80 via-[#101B16]/20 to-transparent"
                      />
                      <div className="absolute bottom-2 left-3 font-display font-extrabold text-2xl text-[#B9F6CA] tabular-nums drop-shadow-sm transition-transform duration-200 group-hover:translate-x-1">
                        {stage.number}
                      </div>
                    </div>

                    <h3 className="font-display font-bold text-xl text-white">
                      <AnimatedText text={stage.title} />
                    </h3>
                    <p className="mt-2 text-sm text-white/75 leading-relaxed">
                      <AnimatedText text={stage.description} />
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/10 text-xs font-semibold text-[#B9F6CA]">
                    <AnimatedText text={stage.output} />
                  </div>
                </motion.div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-[#F4F6F4] border-b border-[#101B16]/10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal direction="up" className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-[#101B16]/65 mb-2">
              <AnimatedText text="Why Choose Us" />
            </p>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#101B16] tracking-tight text-balance">
              <AnimatedText text="Built on clear craft, speed, and direct partnership." />
            </h2>
          </ScrollReveal>

          <StaggerContainer stagger={0.06} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_CHOOSE_US.map((item) => (
              <StaggerItem key={item.title}>
                <motion.div
                  whileHover={supportsHover ? { y: -4 } : undefined}
                  transition={{ duration: 0.22, ease: STUDIO_EASE }}
                  className="group h-full bg-white rounded-2xl border border-[#101B16]/8 hover:border-[#101B16]/20 p-5 sm:p-6 shadow-[0_4px_18px_rgba(16,27,22,0.03)] hover:shadow-[0_14px_30px_rgba(16,27,22,0.07)] transition-[border-color,box-shadow] duration-200"
                >
                  <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-[#101B16] mb-5">
                    <StudioImage
                      src={item.image}
                      alt={`${item.title} — FSD Web Studio advantage`}
                      fallbackTitle={item.title}
                      className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#101B16]/65 via-transparent to-transparent"
                    />
                    <div className="absolute bottom-2.5 left-2.5 w-10 h-10 rounded-xl bg-[#B9F6CA] text-[#101B16] flex items-center justify-center shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                      <WhyChooseIcon name={item.iconName} className="w-5 h-5" />
                    </div>
                  </div>

                  <h3 className="font-display font-bold text-lg text-[#101B16]">
                    <AnimatedText text={item.title} />
                  </h3>
                  <p className="mt-2 text-sm text-[#101B16]/70 leading-relaxed">
                    <AnimatedText text={item.description} />
                  </p>
                </motion.div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      <WelcomeToTheTeam />

      <TeamSection
        members={teamMembers}
        isLoading={isLoadingTeam}
        adminMembers={adminMembers}
        isLoadingAdminMembers={isLoadingAdminMembers}
        adminToken={adminToken}
        adminStatus={adminStatus}
        onRefreshAdminStatus={onRefreshAdminStatus}
        onClaimAdmin={onClaimAdmin}
        onLoginAdmin={onLoginAdmin}
        onLogoutAdmin={onLogoutAdmin}
        onAddMember={onAddTeamMember}
        onUpdateMember={onUpdateTeamMember}
        onDeleteMember={onDeleteTeamMember}
        onToggleVisibility={onToggleTeamVisibility}
        onReorderMembers={onReorderTeam}
        onResetDefault={onResetTeam}
        onNavigate={onNavigate}
        variant="light"
      />

      <section className="py-16 lg:py-24 bg-[#F4F6F4] border-b border-[#101B16]/10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <ScrollReveal direction="up" className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#101B16]/65 mb-2">
                <AnimatedText text="Testimonials" />
              </p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#101B16] tracking-tight text-balance">
                <AnimatedText text="Client feedback showcase." />
              </h2>
            </ScrollReveal>

            <ScrollReveal direction="left" delay={0.08}>
              <p className="text-xs text-[#101B16]/60 max-w-sm">
                <AnimatedText text="Sample preview cards shown below. Verified client reviews are published upon project completion." />
              </p>
            </ScrollReveal>
          </div>

          <StaggerContainer stagger={0.08} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {TESTIMONIALS.map((item) => (
              <StaggerItem key={item.id}>
                <motion.blockquote
                  whileHover={supportsHover ? { y: -4 } : undefined}
                  transition={{ duration: 0.22, ease: STUDIO_EASE }}
                  className="group h-full rounded-2xl bg-white border border-[#101B16]/8 hover:border-[#101B16]/20 p-5 sm:p-6 flex flex-col justify-between shadow-[0_4px_18px_rgba(16,27,22,0.03)] hover:shadow-[0_14px_30px_rgba(16,27,22,0.07)] transition-[border-color,box-shadow] duration-200"
                >
                  <div>
                    <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-[#101B16] mb-5">
                      <StudioImage
                        src={item.image}
                        alt={`${item.projectCategory} project showcase preview`}
                        fallbackTitle={item.projectCategory}
                        className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#101B16]/75 via-[#101B16]/15 to-transparent"
                      />
                      <p className="absolute bottom-2.5 left-3 right-3 text-xs font-semibold text-white">
                        <AnimatedText text={`${item.projectCategory} · Sample Preview`} />
                      </p>
                    </div>

                    <p className="text-xs font-semibold text-[#101B16]/55 mb-2.5">
                      <AnimatedText text={item.label} />
                    </p>
                    <p className="text-sm sm:text-base text-[#101B16] font-medium leading-relaxed">
                      <AnimatedText text={`“${item.quote}”`} />
                    </p>
                  </div>

                  <footer className="mt-6 pt-4 border-t border-[#101B16]/10">
                    <div className="font-display font-bold text-sm text-[#101B16]">
                      <AnimatedText text={item.authorPlaceholder} />
                    </div>
                    <div className="text-xs text-[#101B16]/65 mt-0.5">
                      <AnimatedText text={item.rolePlaceholder} />
                    </div>
                  </footer>
                </motion.blockquote>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      <section className="relative overflow-hidden py-16 lg:py-24 bg-[#101B16] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <StudioImage src={STUDIO_IMAGES.ctaBackdrop} alt="" className="w-full h-full object-cover opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#101B16]/94 via-[#101B16]/86 to-[#101B16]/78" />
        </div>
        <motion.div
          aria-hidden="true"
          animate={reduced ? undefined : { scale: [1, 1.12, 1], opacity: [0.12, 0.22, 0.12] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 right-1/4 w-96 h-96 rounded-full bg-[#B9F6CA]/20 blur-3xl"
        />

        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <ScrollReveal direction="right" className="lg:col-span-8">
              <p className="text-xs font-bold uppercase tracking-wider text-[#B9F6CA] mb-3">
                <AnimatedText text="Let's Talk" />
              </p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight text-balance">
                <AnimatedText text="Ready to turn your next idea into a high-performing digital product?" />
              </h2>
              <p className="mt-4 text-base text-white/80 leading-relaxed max-w-2xl">
                <AnimatedText text="Tell us what you are building or start a direct WhatsApp conversation with FSD Web Studio." />
              </p>
            </ScrollReveal>

            <ScrollReveal direction="left" delay={0.1} className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
              <MagneticButton
                type="button"
                onClick={() => onNavigate('contact')}
                className="group inline-flex items-center justify-center gap-2 px-6 py-4 text-sm font-bold text-[#101B16] bg-[#B9F6CA] hover:bg-[#9ef0b5] rounded-full shadow-sm hover:shadow-[0_10px_28px_rgba(185,246,202,0.38)] transition-all duration-200 whitespace-nowrap cursor-pointer"
              >
                <AnimatedText text="Start a Project" />
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </MagneticButton>

              <MagneticLink
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center justify-center gap-2 px-6 py-4 text-sm font-bold text-white bg-white/10 hover:bg-white/15 border border-white/15 hover:border-[#B9F6CA]/45 rounded-full transition-colors whitespace-nowrap"
              >
                <MessageCircle
                  className="w-4 h-4 text-[#B9F6CA] transition-transform duration-200 group-hover:scale-110"
                  aria-hidden="true"
                />
                <AnimatedText text="Chat on WhatsApp" />
              </MagneticLink>
            </ScrollReveal>
          </div>
        </div>
      </section>
    </div>
  );
};
