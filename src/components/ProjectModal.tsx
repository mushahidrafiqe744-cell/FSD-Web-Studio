'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, ExternalLink, Monitor, Smartphone, X } from 'lucide-react';
import { normalizeExternalUrl } from '../data/studioData';
import type { ProjectItem } from '../types';
import { AnimatedText, MagneticButton, STUDIO_EASE, StudioImage } from './MotionPrimitives';

interface ProjectModalProps {
  project: ProjectItem | null;
  initialTab?: 'details' | 'live';
  onClose: () => void;
  onStartSimilar: (serviceTitle: string) => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({
  project,
  initialTab = 'details',
  onClose,
  onStartSimilar,
}) => {
  const [activeTab, setActiveTab] = useState<'details' | 'live'>(initialTab);
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');

  useEffect(() => {
    setActiveTab(initialTab);
    setViewportMode('desktop');
  }, [project, initialTab]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, onClose]);

  const mapCategoryToService = (category: string) => {
    switch (category) {
      case 'E-Commerce':
        return 'E-Commerce Development';
      case 'Web Applications':
        return 'Web Applications';
      default:
        return 'Website Development';
    }
  };

  const safeLiveUrl = project ? normalizeExternalUrl(project.liveDemoUrl) : undefined;

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: STUDIO_EASE }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#101B16]/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.26, ease: STUDIO_EASE }}
            className="bg-white rounded-2xl border border-[#101B16]/10 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 sm:px-7 py-4 border-b border-[#101B16]/10 flex items-center justify-between gap-4 bg-white">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#101B16]/60">
                  <AnimatedText text={project.category} trigger="mount" />
                </div>
                <h2
                  id="project-modal-title"
                  className="font-display font-bold text-xl sm:text-2xl text-[#101B16] truncate mt-0.5"
                >
                  <AnimatedText text={project.title} trigger="mount" />
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="hidden sm:flex items-center p-1 bg-[#F4F6F4] rounded-xl">
                  {(['details', 'live'] as const).map((tab) => {
                    const active = activeTab === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveTab(tab)}
                        className={`relative px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active ? 'text-white' : 'text-[#101B16]/70 hover:text-[#101B16]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="project-modal-tab-bg"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 bg-[#101B16] rounded-lg"
                          />
                        )}
                        <span className="relative z-10">
                          {tab === 'details' ? 'Project Overview' : 'Live Demo'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <motion.button
                  type="button"
                  whileHover={{ rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                  onClick={onClose}
                  aria-label="Close project modal"
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-[#101B16]/70 hover:text-[#101B16] hover:bg-[#F4F6F4] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </motion.button>
              </div>
            </div>

            <div className="sm:hidden px-5 py-2.5 border-b border-[#101B16]/10 bg-[#F4F6F4] flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('details')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'details' ? 'bg-[#101B16] text-white' : 'bg-white text-[#101B16]'
                }`}
              >
                Project Overview
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('live')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'live' ? 'bg-[#101B16] text-white' : 'bg-white text-[#101B16]'
                }`}
              >
                Live Demo
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
              <AnimatePresence mode="wait">
                {activeTab === 'details' ? (
                  <motion.div
                    key="details"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.22, ease: STUDIO_EASE }}
                    className="space-y-6"
                  >
                    <div className="aspect-[16/9] w-full rounded-2xl overflow-hidden border border-[#101B16]/10 bg-[#F4F6F4]">
                      <StudioImage
                        src={project.thumbnail}
                        alt={project.title}
                        fallbackTitle={project.title}
                        fallbackSubtitle={project.category}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <p className="text-sm sm:text-base text-[#101B16]/80 leading-relaxed">
                      <AnimatedText text={project.overview} trigger="mount" />
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                      <div>
                        <h4 className="font-display font-bold text-sm text-[#101B16] mb-3">
                          <AnimatedText text="Key Capabilities" trigger="mount" />
                        </h4>
                        <ul className="space-y-2.5">
                          {project.highlights.map((item) => (
                            <li key={item} className="flex items-start gap-2.5 text-sm text-[#101B16]/80">
                              <Check className="w-4 h-4 text-[#101B16] shrink-0 mt-0.5" aria-hidden="true" />
                              <AnimatedText text={item} trigger="mount" />
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-5 rounded-2xl bg-[#F4F6F4] flex flex-col justify-between gap-4">
                        <div>
                          <h4 className="font-display font-bold text-sm text-[#101B16] mb-2">
                            <AnimatedText text="Technology Stack" trigger="mount" />
                          </h4>
                          <p className="text-sm text-[#101B16]/75">
                            <AnimatedText text={project.techStack.join(' · ')} trigger="mount" />
                          </p>
                        </div>

                        <div className="pt-3 border-t border-[#101B16]/10">
                          <span className="text-xs font-medium text-[#101B16]/60">
                            <AnimatedText
                              text={safeLiveUrl ? 'Live Website' : 'Project Status'}
                              trigger="mount"
                            />
                          </span>
                          {safeLiveUrl ? (
                            <a
                              href={safeLiveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-0.5 flex items-center gap-1.5 font-mono text-xs text-[#101B16] hover:underline truncate"
                            >
                              <span className="truncate">{safeLiveUrl}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                            </a>
                          ) : (
                            <div className="text-xs font-medium text-[#101B16]/75 mt-0.5">
                              <AnimatedText text="Sample interactive studio preview" trigger="mount" />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="live"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.22, ease: STUDIO_EASE }}
                    className="space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F4F6F4] px-4 py-2.5 rounded-xl">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-semibold text-[#101B16]/60 shrink-0">
                          {safeLiveUrl ? 'Live URL:' : 'Preview Mode:'}
                        </span>
                        {safeLiveUrl ? (
                          <a
                            href={safeLiveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-xs text-[#101B16] hover:underline truncate"
                          >
                            {safeLiveUrl}
                          </a>
                        ) : (
                          <span className="text-xs font-medium text-[#101B16]/75 truncate">
                            {project.isSample ? 'Sample Interactive Preview' : 'Interactive Studio Preview'}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewportMode('desktop')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                            viewportMode === 'desktop'
                              ? 'bg-[#101B16] text-white'
                              : 'text-[#101B16]/70 hover:text-[#101B16]'
                          }`}
                        >
                          <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Desktop</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewportMode('mobile')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                            viewportMode === 'mobile'
                              ? 'bg-[#101B16] text-white'
                              : 'text-[#101B16]/70 hover:text-[#101B16]'
                          }`}
                        >
                          <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Mobile</span>
                        </button>
                      </div>
                    </div>

                    <div className="bg-[#F4F6F4] rounded-2xl p-3 sm:p-5 flex justify-center">
                      <div
                        className={`bg-white rounded-2xl border border-[#101B16]/15 overflow-hidden shadow-xl transition-all duration-300 ease-out flex flex-col ${
                          viewportMode === 'mobile' ? 'w-[360px] h-[640px]' : 'w-full h-[620px]'
                        }`}
                      >
                        {/* Browser Window Header Bar */}
                        <div className="h-9 px-4 bg-[#18181B] border-b border-white/10 flex items-center justify-between gap-3 shrink-0 select-none">
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] inline-block" />
                            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] inline-block" />
                            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] inline-block" />
                          </div>
                          <div className="flex-1 max-w-sm h-6 px-3 rounded-full bg-white/10 border border-white/10 flex items-center justify-center gap-1.5 overflow-hidden">
                            <span className="font-mono text-[10px] text-white/80 truncate">
                              {safeLiveUrl || `${project.title.toLowerCase().replace(/\s+/g, '-')}.vercel.app`}
                            </span>
                          </div>
                          {safeLiveUrl && (
                            <a
                              href={safeLiveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] font-bold text-[#B9F6CA] hover:underline shrink-0 flex items-center gap-1"
                            >
                              <span>Open</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </div>

                        {/* Interactive Viewport */}
                        <div className="flex-1 w-full relative bg-white overflow-hidden">
                          {safeLiveUrl ? (
                            <iframe
                              src={safeLiveUrl}
                              title={`${project.title} live interactive preview`}
                              className="w-full h-full border-0 bg-white"
                              sandbox="allow-scripts allow-same-origin allow-forms"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#101B16] text-white">
                              <h3 className="font-display font-bold text-2xl mb-2">{project.title}</h3>
                              <p className="text-sm text-white/70 max-w-md">{project.previewHeadline}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="px-5 sm:px-7 py-4 border-t border-[#101B16]/10 bg-[#F4F6F4] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[#101B16]/70">
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {project.isSample ? 'FSD Web Studio · Sample Project' : 'FSD Web Studio Live Showcase'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {safeLiveUrl && (
                  <a
                    href={safeLiveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold text-[#101B16] bg-white border border-[#101B16]/15 hover:border-[#101B16]/35 rounded-full transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Visit Live Site</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}

                <a
                  href={`https://wa.me/923290725117?text=${encodeURIComponent(
                    `Hello FSD Web Studio, I want to order a website like "${project.title}" (${safeLiveUrl || ''}). Please share details & packages!`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#10B981] hover:bg-[#059669] rounded-full transition-all shadow-sm shadow-emerald-600/30 whitespace-nowrap shrink-0"
                >
                  <span>Order Web</span>
                </a>

                <MagneticButton
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartSimilar(mapCategoryToService(project.category));
                  }}
                  className="group inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-[#101B16] bg-[#B9F6CA] hover:bg-[#9ef0b5] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <AnimatedText text="Start Project" trigger="mount" />
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </MagneticButton>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
