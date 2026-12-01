'use client';

import React from 'react';
import { ArrowRight, ArrowUpRight, ExternalLink } from 'lucide-react';
import { STUDIO_IMAGES } from '../data/studioData';
import type { PageId, ProjectItem } from '../types';
import {
  AnimatedText,
  MagneticButton,
  ScrollReveal,
  StaggerContainer,
  StaggerItem,
  STUDIO_EASE,
  StudioImage,
  useSupportsHover,
  WordByWordText,
} from '../components/MotionPrimitives';
import { ShowcaseSection } from '../components/ShowcaseSection';
import { motion } from 'motion/react';

interface ProjectsPageProps {
  onNavigate: (page: PageId, preselectedService?: string) => void;
  onOpenProject: (project: ProjectItem, initialTab?: 'details' | 'live') => void;
  projects: ProjectItem[];
  isLoadingProjects?: boolean;
  isModalOpen?: boolean;
  onAddProject?: (project: Omit<ProjectItem, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onUpdateProject?: (project: ProjectItem) => Promise<{ ok: boolean; error?: string }>;
  onDeleteProject?: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onResetProjects?: () => Promise<{ ok: boolean; error?: string }>;
}

interface LiveGridBrowserViewportProps {
  project: ProjectItem;
  index: number;
  onOpenLive: () => void;
}

const LiveGridBrowserViewport: React.FC<LiveGridBrowserViewportProps> = ({
  project,
  index,
  onOpenLive,
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = React.useState(380);
  const [iframeLoaded, setIframeLoaded] = React.useState(false);
  const [isHovered, setIsHovered] = React.useState(false);

  const liveUrl = project.liveDemoUrl?.trim();

  React.useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setContainerWidth(entry.contentRect.width);
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const scale = Math.max(0.2, Math.min(0.45, containerWidth / 1280));

  return (
    <div className="flex flex-col">
      {/* Browser Bar */}
      <div className="h-8 px-3 bg-[#18181B] border-b border-white/10 flex items-center justify-between gap-2 shrink-0 select-none">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
          <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
          <span className="w-2 h-2 rounded-full bg-[#10B981]" />
        </div>
        <div className="flex-1 max-w-[190px] h-5 px-2 rounded-full bg-white/10 flex items-center justify-center overflow-hidden">
          <span className="text-[9px] font-mono text-white/75 truncate">
            {liveUrl ? liveUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '') : 'vercel.app'}
          </span>
        </div>
        <span className="text-[9px] font-bold text-[#B9F6CA] font-mono">
          #{index + 1}
        </span>
      </div>

      {/* Live Website Homepage Viewport */}
      <div
        ref={containerRef}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={onOpenLive}
        role="button"
        tabIndex={0}
        aria-label={`Preview ${project.title} live website`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenLive();
          }
        }}
        className="relative aspect-[16/10] w-full overflow-hidden bg-[#101B16] cursor-pointer"
      >
        <div
          className="absolute inset-x-0 top-0 will-change-transform"
          style={{
            transform: liveUrl && isHovered ? 'translateY(-55%)' : 'translateY(0%)',
            transitionProperty: 'transform',
            transitionDuration: isHovered ? '5500ms' : '900ms',
            transitionTimingFunction: isHovered
              ? 'cubic-bezier(0.25, 0.1, 0.25, 1)'
              : 'cubic-bezier(0.25, 1, 0.5, 1)',
          }}
        >
          {liveUrl ? (
            <div
              style={{
                width: '1280px',
                height: '2000px',
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
              className="relative bg-white"
            >
              <iframe
                src={liveUrl}
                title={`${project.title} live preview`}
                className={`w-full h-full border-0 bg-white transition-opacity duration-500 ${
                  iframeLoaded ? 'opacity-100' : 'opacity-0'
                }`}
                loading="lazy"
                sandbox="allow-scripts allow-same-origin allow-forms"
                onLoad={() => setIframeLoaded(true)}
              />
              {!iframeLoaded && (
                <div className="absolute inset-0 bg-[#101B16]">
                  <StudioImage
                    src={project.thumbnail}
                    alt={project.title}
                    fallbackTitle={project.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          ) : (
            <StudioImage
              src={project.thumbnail}
              alt={project.title}
              fallbackTitle={project.title}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          )}
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-60 group-hover:opacity-25 transition-opacity"
        />
        <div className="pointer-events-none absolute top-3 left-3">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-black/65 text-white backdrop-blur-md border border-white/15">
            {project.category}
          </span>
        </div>
        <div className="pointer-events-none absolute top-3 right-3">
          <span className="font-mono text-xs font-bold text-[#B9F6CA] bg-black/65 px-2 py-0.5 rounded-md border border-white/15">
            {project.year || '2024'}
          </span>
        </div>
      </div>
    </div>
  );
};

export const ProjectsPage: React.FC<ProjectsPageProps> = ({
  onNavigate,
  onOpenProject,
  projects,
  isLoadingProjects = false,
  isModalOpen = false,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  onResetProjects,
}) => {
  const supportsHover = useSupportsHover();

  return (
    <div className="bg-white text-[#101B16]">
      <section className="pt-12 pb-10 lg:pt-16 lg:pb-14 border-b border-[#101B16]/10 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <ScrollReveal direction="up" className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-wider text-[#101B16]/65 mb-3">
                <AnimatedText text="Projects Gallery" trigger="mount" />
              </p>
              <h1
                className="font-display font-extrabold text-[#101B16] tracking-tight leading-[1.08] text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                <span className="block">
                  <WordByWordText text="Digital work crafted for clarity," trigger="mount" delay={0.05} stagger={0.09} />
                </span>
                <span className="block">
                  <WordByWordText text="speed, and modern brands." trigger="mount" delay={0.5} stagger={0.09} />
                </span>
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#101B16]/75 leading-relaxed max-w-2xl">
                <AnimatedText
                  text="Explore our live featured web projects across web applications, e-commerce stores, creative experiences, and corporate platforms. Click to test live deployments or view architectural details."
                  trigger="mount"
                  delay={0.36}
                />
              </p>
            </ScrollReveal>

            <ScrollReveal direction="left" delay={0.08} className="lg:col-span-5">
              <div className="group relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#101B16] border border-[#101B16]/10 shadow-md">
                <StudioImage
                  src={STUDIO_IMAGES.portfolioCraft}
                  alt="Curated editorial web layouts on tablet in architectural studio"
                  loading="eager"
                  fallbackTitle="Selected Projects"
                  className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#101B16]/75 via-transparent to-transparent"
                />
                <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-white">
                  <span className="font-display font-bold text-sm">Interactive 3D Showcase</span>
                  <span className="text-xs font-semibold text-[#B9F6CA]">Live Deployments</span>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 3D Cinematic Showcase Section */}
      <ShowcaseSection
        projects={projects}
        isLoading={isLoadingProjects}
        isModalBlockingKeys={isModalOpen}
        showFilters
        variant="gray"
        onOpenProject={onOpenProject}
        onAddProject={onAddProject}
        onUpdateProject={onUpdateProject}
        onDeleteProject={onDeleteProject}
        onResetProjects={onResetProjects}
      />

      {/* Grid of All Projects with Direct Live Links */}
      <section className="py-16 lg:py-24 bg-[#F8FAF8] border-b border-[#101B16]/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#101B16]/65 mb-2">
                All Live Projects
              </p>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#101B16] tracking-tight">
                Featured Deployments & Case Studies
              </h2>
            </div>
            <span className="text-xs font-bold text-[#101B16]/60 bg-white px-3 py-1.5 rounded-full border border-[#101B16]/10 w-fit">
              {projects.length} Active Project{projects.length === 1 ? '' : 's'}
            </span>
          </div>

          <StaggerContainer stagger={0.08} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {projects.map((project, idx) => (
              <StaggerItem key={project.id}>
                <motion.div
                  whileHover={supportsHover ? { y: -6 } : undefined}
                  transition={{ duration: 0.25, ease: STUDIO_EASE }}
                  className="group flex flex-col h-full bg-white rounded-2xl overflow-hidden border border-[#101B16]/10 shadow-sm hover:shadow-[0_16px_36px_rgba(16,27,22,0.1)] transition-all duration-300"
                >
                  <LiveGridBrowserViewport
                    project={project}
                    index={idx}
                    onOpenLive={() => onOpenProject(project, 'live')}
                  />

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-display font-extrabold text-lg text-[#101B16] group-hover:text-[#0c6b3e] transition-colors leading-snug">
                        {project.title}
                      </h3>
                      <p className="mt-2 text-xs sm:text-sm text-[#101B16]/75 leading-relaxed line-clamp-2">
                        {project.description}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {project.techStack.map((tech) => (
                          <span
                            key={tech}
                            className="text-[11px] font-semibold text-[#101B16]/75 bg-[#F4F6F4] px-2.5 py-0.5 rounded-md"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-[#101B16]/8 flex items-center justify-between gap-2">
                      {project.liveDemoUrl ? (
                        <a
                          href={project.liveDemoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2 px-3 rounded-xl bg-white border border-gray-300 hover:bg-gray-50 text-[#101B16] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                        >
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Live Demo</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenProject(project, 'live')}
                          className="py-2 px-3 rounded-xl bg-white border border-gray-300 hover:bg-gray-50 text-[#101B16] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <span>Preview</span>
                        </button>
                      )}

                      <a
                        href={`https://wa.me/923290725117?text=${encodeURIComponent(
                          `Hello FSD Web Studio, I want to order a website like "${project.title}" (${project.liveDemoUrl || ''}). Please share packages and details!`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-2 px-3 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold inline-flex items-center justify-center gap-1 transition-all shadow-sm shadow-emerald-600/25 whitespace-nowrap"
                      >
                        <span>Order Web</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => onOpenProject(project, 'details')}
                        className="py-2 px-3 rounded-xl bg-[#F4F6F4] hover:bg-[#e6ebe6] text-[#101B16] text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <span>Details</span>
                        <ArrowUpRight className="w-3 h-3 text-[#101B16]/65" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      <section className="relative overflow-hidden py-16 bg-[#101B16] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <StudioImage src={STUDIO_IMAGES.ctaBackdrop} alt="" className="w-full h-full object-cover opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#101B16]/94 via-[#101B16]/86 to-[#101B16]/78" />
        </div>

        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <ScrollReveal direction="right">
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight">
              <AnimatedText text="Want to build something similar for your business?" />
            </h2>
            <p className="mt-2 text-white/80 text-sm sm:text-base">
              <AnimatedText text="Share your vision and we will engineer a custom, high-performance platform." />
            </p>
          </ScrollReveal>

          <ScrollReveal direction="left" delay={0.08}>
            <MagneticButton
              type="button"
              onClick={() => onNavigate('contact')}
              className="group inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold text-[#101B16] bg-[#B9F6CA] hover:bg-[#9ef0b5] rounded-full shadow-sm hover:shadow-[0_10px_24px_rgba(185,246,202,0.38)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Start a Project</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </MagneticButton>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
};
