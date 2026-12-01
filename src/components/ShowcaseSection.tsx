'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type PanInfo,
} from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  Lock,
  Maximize2,
  MessageCircle,
  MousePointer,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  buildWhatsAppUrl,
  CINEMA_BACKDROPS,
  normalizeExternalUrl,
  PROJECT_CATEGORIES,
} from '../data/studioData';
import type { ProjectItem } from '../types';
import {
  AnimatedText,
  ScrollReveal,
  STUDIO_EASE,
  StudioImage,
  useSupportsHover,
} from './MotionPrimitives';

function padIndex(n: number): string {
  return String(n).padStart(2, '0');
}

function getCircularOffset(idx: number, activeIdx: number, length: number): number {
  if (length <= 1) return 0;
  let offset = idx - activeIdx;
  const half = Math.floor(length / 2);
  while (offset > half) offset -= length;
  while (offset < -half) offset += length;
  if (length === 4 && offset === -2) return 2;
  return offset;
}

interface BrowserMockupCardProps {
  project: ProjectItem;
  index: number;
  total: number;
  isCenter: boolean;
  onOpenDetails: () => void;
  onOpenLive: () => void;
  onSelect: () => void;
  reloadKey?: number;
}

const BrowserMockupCard: React.FC<BrowserMockupCardProps> = ({
  project,
  index,
  total: _total,
  isCenter,
  onOpenDetails,
  onOpenLive,
  onSelect,
  reloadKey = 0,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(410);

  const liveUrl = normalizeExternalUrl(project.liveDemoUrl);
  const displayHost = liveUrl ? liveUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '') : 'vercel.app';
  const whatsappOrderHref = buildWhatsAppUrl(
    `Hello FSD Web Studio, I want to order a website like "${project.title}" (${liveUrl || ''}). Please share packages, timeline, and details!`
  );

  useEffect(() => {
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

  // 1280px standard desktop design scale
  const scale = Math.max(0.2, Math.min(0.42, containerWidth / 1280));

  // Reset hover state when moving away from center
  useEffect(() => {
    if (!isCenter) {
      setIsHovered(false);
    }
  }, [isCenter]);

  const supportsHover = useSupportsHover();
  const reduced = useReducedMotion();
  const canTiltCard = isCenter && supportsHover && !reduced;

  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(50);
  const spotOpacity = useMotionValue(0);

  const springRotX = useSpring(tiltX, { stiffness: 240, damping: 24 });
  const springRotY = useSpring(tiltY, { stiffness: 240, damping: 24 });
  const cardSpotlight = useMotionTemplate`radial-gradient(360px circle at ${spotX}% ${spotY}%, rgba(185, 246, 202, 0.24), transparent 70%)`;

  const handleCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canTiltCard) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1);
    tiltY.set((px - 0.5) * 9);
    tiltX.set((0.5 - py) * 7);
    spotX.set(px * 100);
    spotY.set(py * 100);
    spotOpacity.set(1);
  };

  const handleCardLeave = () => {
    tiltX.set(0);
    tiltY.set(0);
    spotOpacity.set(0);
  };

  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-label={isCenter ? `Project: ${project.title}` : `Select ${project.title}`}
      data-cursor={isCenter ? 'view' : undefined}
      onClick={isCenter ? undefined : onSelect}
      onMouseMove={handleCardMove}
      onMouseLeave={handleCardLeave}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !isCenter) {
          e.preventDefault();
          onSelect();
        }
      }}
      style={{
        background: '#FAF9F5',
        ...(canTiltCard
          ? {
              transformPerspective: 1100,
              rotateX: springRotX,
              rotateY: springRotY,
            }
          : {}),
      }}
      className={`relative w-full h-full rounded-[26px] overflow-hidden flex flex-col transition-all duration-300 shadow-[0_30px_90px_rgba(0,0,0,0.65)] ${
        isCenter ? 'ring-1 ring-[#B9F6CA]/35' : 'ring-1 ring-white/10 opacity-80 cursor-pointer'
      }`}
    >
      {canTiltCard && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-200"
          style={{ background: cardSpotlight, opacity: spotOpacity }}
        />
      )}
      {/* 1. TOP MAC BROWSER HEADER */}
      <div className="h-10 px-3.5 bg-[#18181B] border-b border-white/10 flex items-center justify-between gap-2 shrink-0 select-none">
        {/* Mac Traffic Lights */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] border border-[#DC2626] inline-block shadow-xs" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] border border-[#D97706] inline-block shadow-xs" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] border border-[#059669] inline-block shadow-xs" />
        </div>

        {/* Address Bar Pill */}
        <div className="flex-1 max-w-[210px] sm:max-w-[230px] h-6 px-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 flex items-center justify-center gap-1.5 transition-colors overflow-hidden">
          <Lock className="w-2.5 h-2.5 text-white/50 shrink-0" aria-hidden="true" />
          <span className="font-mono text-[10px] text-white/80 truncate">
            {displayHost}
          </span>
        </div>

        {/* Hover to Scroll Indicator Badge */}
        <div className="shrink-0">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border transition-colors ${
              isHovered
                ? 'bg-[#10B981]/25 text-[#B9F6CA] border-[#10B981]/40'
                : 'bg-white/10 text-white/70 border-white/10'
            }`}
          >
            <MousePointer className={`w-2.5 h-2.5 ${isHovered ? 'animate-bounce text-[#B9F6CA]' : 'text-white/60'}`} aria-hidden="true" />
            <span className="hidden sm:inline">{isHovered ? 'SCROLLING' : 'HOVER TO SCROLL'}</span>
            <span className="sm:hidden">SCROLL</span>
          </span>
        </div>
      </div>

      {/* 2. REAL HOMEPAGE VIEWPORT (HOVER SCROLL CONTAINER) */}
      <div
        ref={containerRef}
        onMouseEnter={() => isCenter && setIsHovered(true)}
        onMouseLeave={() => isCenter && setIsHovered(false)}
        className="relative w-full h-[235px] sm:h-[265px] lg:h-[295px] overflow-hidden bg-[#0A0E0C] shrink-0 group/viewport cursor-pointer"
        onClick={isCenter ? onOpenLive : undefined}
      >
        {/* Animated Scrolling Track */}
        <div
          className="absolute inset-x-0 top-0 will-change-transform"
          style={{
            transform: isHovered ? 'translateY(-62%)' : 'translateY(0%)',
            transitionProperty: 'transform',
            transitionDuration: isHovered ? '6500ms' : '1100ms',
            transitionTimingFunction: isHovered
              ? 'cubic-bezier(0.25, 0.1, 0.25, 1)'
              : 'cubic-bezier(0.25, 1, 0.5, 1)',
          }}
        >
          {/* Scaled Desktop Live Website Iframe */}
          {liveUrl ? (
            <div
              style={{
                width: '1280px',
                height: '2400px',
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
              className="relative bg-white"
            >
              <iframe
                key={`${liveUrl}-${reloadKey}`}
                src={liveUrl}
                title={`${project.title} live homepage`}
                className={`w-full h-full border-0 bg-white transition-opacity duration-700 ${
                  iframeLoaded ? 'opacity-100' : 'opacity-0'
                }`}
                loading="lazy"
                sandbox="allow-scripts allow-same-origin allow-forms"
                onLoad={() => setIframeLoaded(true)}
              />

              {/* Instant High-Fidelity Poster / Fallback beneath until iframe is fully loaded */}
              {!iframeLoaded && (
                <div className="absolute inset-0 bg-[#0F1713] flex flex-col">
                  <div className="h-16 px-8 border-b border-white/10 bg-[#16201B] flex items-center justify-between">
                    <span className="font-display font-bold text-xl text-white">{project.title}</span>
                    <span className="text-sm font-semibold text-[#B9F6CA]">{project.category}</span>
                  </div>
                  <div className="flex-1 p-10 flex flex-col justify-center items-center text-center max-w-2xl mx-auto space-y-4">
                    <span className="font-mono text-xs text-[#B9F6CA] uppercase tracking-widest">
                      Live Vercel Deployment
                    </span>
                    <h3 className="font-display font-extrabold text-4xl text-white">
                      {project.previewHeadline}
                    </h3>
                    <p className="text-lg text-white/75">{project.previewSubheadline}</p>
                    <div className="pt-4 flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] animate-ping" />
                      <span className="text-sm text-white/60">Loading live interactive homepage...</span>
                    </div>
                  </div>
                  <div className="h-[900px] w-full">
                    <StudioImage
                      src={project.thumbnail}
                      alt={project.title}
                      className="w-full h-full object-cover opacity-60"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="w-full h-[600px] relative">
              <StudioImage
                src={project.thumbnail}
                alt={project.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        {/* Non-blocking Transparent Overlay for Smooth Dragging & Hover */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none transition-colors duration-300"
        />

        {/* Viewport Bottom Category Badge */}
        <div className="absolute bottom-2.5 left-3 z-10 pointer-events-none">
          <span className="font-mono text-[9px] sm:text-[10px] font-bold text-[#B9F6CA] uppercase tracking-wider bg-black/75 backdrop-blur-md px-2 py-0.5 rounded border border-white/15">
            {project.category}
          </span>
        </div>

        {/* Viewport Bottom Index / Year Badge */}
        <div className="absolute bottom-2.5 right-3 z-10 pointer-events-none">
          <span className="font-mono text-[9px] sm:text-[10px] font-bold text-amber-300 bg-black/75 backdrop-blur-md px-2 py-0.5 rounded border border-white/15">
            #{padIndex(index + 1)} · {project.year || '2024'}
          </span>
        </div>
      </div>

      {/* 3. WARM OFF-WHITE LUXURY CARD BODY */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between bg-[#FAF9F5] text-[#111827]">
        <div>
          {/* Metadata Badges Row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-[10px] uppercase tracking-wider text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-full border border-emerald-200">
              {project.category}
            </span>
            <span className="text-[10px] font-semibold text-gray-700 bg-gray-100 px-2 py-0.5 rounded-full border border-gray-200">
              {project.year || '2024'}
            </span>
            {(project.priceTag || project.badgeTag) && (
              <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                {project.priceTag || project.badgeTag}
              </span>
            )}
          </div>

          {/* Project Title */}
          <h3 className="font-display font-extrabold text-lg sm:text-[1.3rem] text-[#111827] tracking-tight leading-snug truncate mt-2">
            {project.title}
          </h3>

          {/* Project Description */}
          <p className="mt-1 text-xs sm:text-[13px] text-[#4B5563] leading-relaxed line-clamp-2">
            {project.description}
          </p>

          {/* Tech Stack Pills */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {project.techStack.slice(0, 4).map((tech) => (
              <span
                key={tech}
                className="text-[10px] sm:text-[11px] font-medium text-gray-700 bg-white border border-gray-200/90 px-2 py-0.5 rounded-md shadow-2xs"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        {/* Action Buttons Row */}
        <div
          className="mt-3.5 pt-3 border-t border-gray-200/80 flex items-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Button 1: Live Demo / GitHub */}
          {liveUrl ? (
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${project.title} in new tab`}
              className="h-9 px-3 rounded-xl bg-white hover:bg-gray-100 text-[#1F2937] border border-[#D1D5DB] text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs transition-colors shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Live Demo</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={onOpenLive}
              className="h-9 px-3 rounded-xl bg-white hover:bg-gray-100 text-[#1F2937] border border-[#D1D5DB] text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs transition-colors shrink-0 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Preview</span>
            </button>
          )}

          {/* Button 2: PROMINENT GREEN 'Order Web' BUTTON */}
          <a
            href={whatsappOrderHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Order website like ${project.title} on WhatsApp`}
            className="flex-1 h-9 px-3 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Order Web</span>
          </a>

          {/* Button 3: Details */}
          <button
            type="button"
            onClick={onOpenDetails}
            aria-label={`View details of ${project.title}`}
            className="h-9 px-3 rounded-xl bg-white hover:bg-gray-100 text-[#4B5563] border border-[#D1D5DB] text-xs font-semibold inline-flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
          >
            <span>Details</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

interface ShowcaseSectionProps {
  projects: ProjectItem[];
  isLoading?: boolean;
  isModalBlockingKeys?: boolean;
  showFilters?: boolean;
  variant?: 'light' | 'gray';
  onOpenProject: (project: ProjectItem, initialTab?: 'details' | 'live') => void;
  onAddProject?: (project: Omit<ProjectItem, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onUpdateProject?: (project: ProjectItem) => Promise<{ ok: boolean; error?: string }>;
  onDeleteProject?: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onResetProjects?: () => Promise<{ ok: boolean; error?: string }>;
}

export const ShowcaseSection: React.FC<ShowcaseSectionProps> = ({
  projects,
  isLoading = false,
  isModalBlockingKeys = false,
  showFilters = false,
  onOpenProject,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [viewportWidth, setViewportWidth] = useState(1280);
  const [reloadCounter, setReloadCounter] = useState(0);

  const supportsHover = useSupportsHover();
  const reduced = useReducedMotion();
  const isMobile = viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth < 1120;
  const interactiveTilt = supportsHover && !reduced && !isMobile;

  const sectionRef = useRef<HTMLElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const bgX = useMotionValue(0);
  const bgY = useMotionValue(0);
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(50);
  const spotOpacity = useMotionValue(0);

  const stageX = useSpring(rawX, { stiffness: 150, damping: 24 });
  const stageY = useSpring(rawY, { stiffness: 150, damping: 24 });
  const parallaxBgX = useSpring(bgX, { stiffness: 90, damping: 24 });
  const parallaxBgY = useSpring(bgY, { stiffness: 90, damping: 24 });
  const stageRotX = useSpring(useMotionValue(0), { stiffness: 170, damping: 25 });
  const stageRotY = useSpring(useMotionValue(0), { stiffness: 170, damping: 25 });
  const spotlightBg = useMotionTemplate`radial-gradient(560px circle at ${spotX}% ${spotY}%, rgba(185, 246, 202, 0.16), transparent 72%)`;

  useEffect(() => {
    const updateWidth = () => setViewportWidth(window.innerWidth);
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const filteredProjects =
    showFilters && selectedCategory !== 'All'
      ? projects.filter((p) => p.category === selectedCategory)
      : projects;

  const total = filteredProjects.length;
  const safeIndex = total > 0 ? Math.min(activeIndex, total - 1) : 0;
  const activeProject = total > 0 ? filteredProjects[safeIndex] : null;
  const activeBackdrop = CINEMA_BACKDROPS[safeIndex % CINEMA_BACKDROPS.length];

  useEffect(() => {
    setActiveIndex(0);
  }, [selectedCategory]);

  useEffect(() => {
    if (activeIndex >= total && total > 0) {
      setActiveIndex(total - 1);
    }
  }, [activeIndex, total]);

  const handleNext = useCallback(() => {
    if (total <= 1) return;
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const handlePrev = useCallback(() => {
    if (total <= 1) return;
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const handleSelect = useCallback(
    (idx: number) => {
      if (idx === safeIndex || total <= 1) return;
      const offset = getCircularOffset(idx, safeIndex, total);
      setDirection(offset >= 0 ? 1 : -1);
      setActiveIndex(idx);
    },
    [safeIndex, total]
  );

  const handleReload = () => {
    setReloadCounter((prev) => prev + 1);
  };

  useEffect(() => {
    if (isModalBlockingKeys || total <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return;
      if (e.key === 'ArrowRight') handleNext();
      else if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, isModalBlockingKeys, total]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!interactiveTilt || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawX.set(nx * 18);
    rawY.set(ny * 12);
    bgX.set(-nx * 26);
    bgY.set(-ny * 18);
    stageRotY.set(nx * 4);
    stageRotX.set(-ny * 3.5);
    spotX.set((nx + 0.5) * 100);
    spotY.set((ny + 0.5) * 100);
    spotOpacity.set(1);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
    bgX.set(0);
    bgY.set(0);
    stageRotX.set(0);
    stageRotY.set(0);
    spotOpacity.set(0);
  };

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -45 || info.velocity.x < -280) {
      handleNext();
    } else if (info.offset.x > 45 || info.velocity.x > 280) {
      handlePrev();
    }
  };

  const activeLiveUrl = activeProject ? normalizeExternalUrl(activeProject.liveDemoUrl) : undefined;
  const activeWhatsAppOrder = activeProject
    ? buildWhatsAppUrl(
        `Hello FSD Web Studio, I want to order a website like "${activeProject.title}" (${activeLiveUrl || ''}). Please share packages and pricing!`
      )
    : undefined;

  return (
    <section
      id="projects-showcase"
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden min-h-[820px] lg:min-h-[890px] py-14 lg:py-18 bg-[#070E0B] text-white border-t border-b border-white/10 flex flex-col justify-between"
    >
      {/* Background Atmosphere & Parallax */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <AnimatePresence mode="sync">
          <motion.div
            key={activeBackdrop.src}
            initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 1.07 }}
            animate={{ opacity: 1, scale: 1.02 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: STUDIO_EASE }}
            style={interactiveTilt ? { x: parallaxBgX, y: parallaxBgY } : undefined}
            className="absolute -inset-6"
          >
            <StudioImage src={activeBackdrop.src} alt="" className="w-full h-full object-cover" />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-[#070E0B]/90 via-[#070E0B]/60 to-[#070E0B]/95" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070E0B]/80 via-transparent to-[#070E0B]/80" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[820px] h-[400px] rounded-full bg-[#10B981]/15 blur-3xl" />
        {interactiveTilt && (
          <motion.div
            className="absolute inset-0 transition-opacity duration-300"
            style={{ background: spotlightBg, opacity: spotOpacity }}
          />
        )}
      </div>

      {/* Top Header Section */}
      <div className="relative z-20 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <ScrollReveal direction="up" className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#B9F6CA] mb-2">
              <AnimatedText text={`Featured Live Projects · ${activeBackdrop.label}`} />
            </p>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-[2.85rem] text-white tracking-tight leading-[1.08] text-balance">
              <AnimatedText text="Interactive Projects Showcase." />
            </h2>
            <p className="mt-2 text-sm sm:text-base text-white/75 leading-relaxed max-w-xl">
              <AnimatedText text="Realistic desktop browser mockups. Hover over any website card to scroll through its live homepage, or click Order Web to begin your project on WhatsApp." />
            </p>
          </ScrollReveal>
        </div>

        {showFilters && (
          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="mt-6 flex flex-wrap items-center gap-2"
          >
            {PROJECT_CATEGORIES.map((category) => {
              const selected = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setSelectedCategory(category)}
                  className={`relative px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'text-[#101B16]'
                      : 'bg-white/10 text-white/80 hover:bg-white/18 hover:text-white backdrop-blur-md border border-white/12'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="showcase-category-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-[#B9F6CA] rounded-full"
                    />
                  )}
                  <span className="relative z-10">
                    <AnimatedText text={category} trigger="mount" />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3D Browser Mockup Carousel Stage */}
      <div className="relative z-20 w-full my-6 lg:my-8">
        {isLoading ? (
          <div className="max-w-[1280px] mx-auto px-4 flex items-center justify-center gap-6 h-[500px]">
            <div className="hidden md:block w-72 h-[460px] rounded-3xl bg-white/8 backdrop-blur-md border border-white/10 animate-pulse" />
            <div className="w-80 sm:w-[410px] h-[520px] rounded-3xl bg-white/14 backdrop-blur-md border border-white/20 animate-pulse" />
            <div className="hidden md:block w-72 h-[460px] rounded-3xl bg-white/8 backdrop-blur-md border border-white/10 animate-pulse" />
          </div>
        ) : activeProject ? (
          <motion.div
            drag={total > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.16}
            onDragEnd={handleDragEnd}
            style={
              interactiveTilt
                ? {
                    x: stageX,
                    y: stageY,
                    rotateX: stageRotX,
                    rotateY: stageRotY,
                    perspective: '1600px',
                    transformStyle: 'preserve-3d',
                  }
                : {
                    perspective: '1600px',
                    transformStyle: 'preserve-3d',
                  }
            }
            className="relative w-full h-[520px] sm:h-[560px] lg:h-[590px] flex items-center justify-center select-none cursor-grab active:cursor-grabbing"
          >
            {filteredProjects.map((project, idx) => {
              const offset = getCircularOffset(idx, safeIndex, total);
              const absOffset = Math.abs(offset);
              if (absOffset > (isMobile || isTablet ? 1 : 2)) return null;

              const isCenter = offset === 0;
              const spacing = isMobile ? 260 : isTablet ? 310 : 365;
              const x = offset === 0 ? 0 : Math.sign(offset) * (absOffset === 1 ? spacing : spacing * 1.78);
              const y = isCenter ? -8 : absOffset === 1 ? 16 : 40;
              const scaleVal = isCenter ? 1 : absOffset === 1 ? 0.84 : 0.7;
              const rotateY = isCenter ? 0 : -offset * (isMobile ? 8 : 13);
              const rotateZ = isCenter ? 0 : offset * 2.2;
              const opacity = isCenter ? 1 : absOffset === 1 ? (isMobile ? 0.38 : 0.72) : 0.38;
              const zIndex = isCenter ? 40 : absOffset === 1 ? 25 : 12;

              return (
                <motion.article
                  key={project.id}
                  initial={false}
                  animate={{
                    x,
                    y,
                    scale: scaleVal,
                    rotateY: reduced ? 0 : rotateY,
                    rotateZ: reduced ? 0 : rotateZ,
                    opacity,
                  }}
                  whileHover={
                    !reduced && supportsHover && !isCenter
                      ? {
                          scale: scaleVal + 0.03,
                          opacity: 0.9,
                        }
                      : undefined
                  }
                  transition={{ type: 'spring', stiffness: 210, damping: 26, mass: 0.9 }}
                  style={{ zIndex, transformStyle: 'preserve-3d' }}
                  className="absolute w-[305px] sm:w-[370px] lg:w-[420px] h-[500px] sm:h-[545px] lg:h-[575px]"
                >
                  <BrowserMockupCard
                    project={project}
                    index={idx}
                    total={total}
                    isCenter={isCenter}
                    reloadKey={reloadCounter}
                    onOpenDetails={() => onOpenProject(project, 'details')}
                    onOpenLive={() => onOpenProject(project, 'live')}
                    onSelect={() => handleSelect(idx)}
                  />
                </motion.article>
              );
            })}
          </motion.div>
        ) : (
          <div className="max-w-xl mx-auto px-4">
            <div className="rounded-3xl bg-white/10 backdrop-blur-lg border border-white/15 p-10 text-center space-y-4">
              <h3 className="font-display font-bold text-xl text-white">
                <AnimatedText text="No projects in this category yet" />
              </h3>
              <p className="text-sm text-white/75">
                <AnimatedText text="Switch back to All projects to browse our complete showcase." />
              </p>
              {showFilters && selectedCategory !== 'All' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-[#101B16] bg-[#B9F6CA] hover:bg-[#9ef0b5] rounded-full cursor-pointer transition-colors"
                >
                  <AnimatedText text="Show All Projects" trigger="mount" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 4. FLOATING BOTTOM CONTROL DOCK (MATCHING THE VIDEO) */}
      {!isLoading && activeProject && (
        <div className="relative z-30 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 mt-2">
          <div className="mx-auto w-fit rounded-full bg-[#0C1410]/90 backdrop-blur-2xl border border-white/15 px-3.5 sm:px-4 py-2 flex items-center gap-2.5 sm:gap-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
            {/* Previous Arrow */}
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={handlePrev}
              disabled={total <= 1}
              aria-label="Previous project"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#B9F6CA] text-white hover:text-[#0C1410] border border-white/15 disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </motion.button>

            {/* Counter: < 01 / 06 > */}
            <div className="px-1.5 inline-flex items-baseline gap-1 font-mono tabular-nums select-none">
              <AnimatePresence mode="wait">
                <motion.span
                  key={safeIndex}
                  initial={{ opacity: 0, y: direction * 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: direction * -6 }}
                  transition={{ duration: 0.18, ease: STUDIO_EASE }}
                  className="text-sm font-extrabold text-white"
                >
                  {padIndex(safeIndex + 1)}
                </motion.span>
              </AnimatePresence>
              <span className="text-xs font-semibold text-white/50">/ {padIndex(total)}</span>
            </div>

            {/* Next Arrow */}
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={handleNext}
              disabled={total <= 1}
              aria-label="Next project"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#B9F6CA] text-white hover:text-[#0C1410] border border-white/15 disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </motion.button>

            {/* Vertical Divider */}
            <span className="h-4 w-px bg-white/20 mx-0.5" aria-hidden="true" />

            {/* Action 1: External Link */}
            {activeLiveUrl && (
              <a
                href={activeLiveUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open live website in new tab"
                aria-label="Open live website in new tab"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center justify-center transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}

            {/* Action 2: Reload / Reset Preview */}
            <button
              type="button"
              onClick={handleReload}
              title="Reset preview scroll"
              aria-label="Reset preview scroll"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            {/* Action 3: WhatsApp Inquiry */}
            {activeWhatsAppOrder && (
              <a
                href={activeWhatsAppOrder}
                target="_blank"
                rel="noopener noreferrer"
                title="Discuss this project on WhatsApp"
                aria-label="Discuss this project on WhatsApp"
                className="w-8 h-8 rounded-full bg-[#25D366]/20 hover:bg-[#25D366] text-[#25D366] hover:text-white border border-[#25D366]/30 flex items-center justify-center transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}

            {/* Action 4: Fullscreen / Expand Interactive Modal */}
            <button
              type="button"
              onClick={() => onOpenProject(activeProject, 'live')}
              title="Expand live interactive preview"
              aria-label="Expand live interactive preview"
              className="w-8 h-8 rounded-full bg-[#10B981] hover:bg-[#059669] text-white flex items-center justify-center transition-colors shadow-sm cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
