'use client';

import React, { Suspense } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import {
  ABOUT_CONTENT,
  ABOUT_GALLERY,
  DEFAULT_PROJECTS,
  PROCESS_STAGES,
  SERVICES,
  STUDIO_IMAGES,
  STUDIO_INFO,
  WHY_CHOOSE_US,
} from '../data/studioData';
import type { PageId } from '../types';
import {
  AnimatedCounter,
  AnimatedText,
  MagneticButton,
  ParallaxBox,
  ScrollReveal,
  StaggerContainer,
  StaggerItem,
  STUDIO_EASE,
  StudioImage,
  useSupportsHover,
  WordByWordText,
} from '../components/MotionPrimitives';
import { WhyChooseIcon } from '../components/ServiceIcons';

const DigitalGlobe3D = React.lazy(() =>
  import('../components/DigitalGlobe3D').then((m) => ({ default: m.DigitalGlobe3D }))
);

interface AboutPageProps {
  onNavigate: (page: PageId, preselectedService?: string) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const reduced = useReducedMotion();
  const supportsHover = useSupportsHover();

  return (
    <div className="bg-white text-[#101B16]">
      <section className="relative overflow-hidden pt-12 pb-14 lg:pt-16 lg:pb-20 border-b border-[#101B16]/10">
        <motion.div
          aria-hidden="true"
          animate={reduced ? undefined : { x: [0, 20, 0], y: [0, -14, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#B9F6CA]/30 blur-3xl"
        />

        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <ScrollReveal direction="right" className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-wider text-[#101B16]/65 mb-3">
                <AnimatedText text={`About ${STUDIO_INFO.brandName}`} trigger="mount" />
              </p>
              <h1
                className="font-display font-extrabold text-[#101B16] tracking-tight leading-[1.08] text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                <WordByWordText text={ABOUT_CONTENT.title} trigger="mount" delay={0.05} stagger={0.095} />
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#101B16]/75 leading-relaxed">
                <AnimatedText text={ABOUT_CONTENT.whoWeAre} trigger="mount" delay={0.22} />
              </p>

              <div className="mt-7 grid grid-cols-3 gap-4 max-w-md pt-6 border-t border-[#101B16]/10">
                <div>
                  <div className="font-display font-extrabold text-2xl sm:text-3xl text-[#101B16]">
                    <AnimatedCounter to={SERVICES.length} />
                  </div>
                  <div className="text-xs font-semibold text-[#101B16]/65 mt-0.5">Core Services</div>
                </div>
                <div>
                  <div className="font-display font-extrabold text-2xl sm:text-3xl text-[#101B16]">
                    <AnimatedCounter to={PROCESS_STAGES.length} />
                  </div>
                  <div className="text-xs font-semibold text-[#101B16]/65 mt-0.5">Delivery Stages</div>
                </div>
                <div>
                  <div className="font-display font-extrabold text-2xl sm:text-3xl text-[#101B16]">
                    <AnimatedCounter to={DEFAULT_PROJECTS.length} />
                  </div>
                  <div className="text-xs font-semibold text-[#101B16]/65 mt-0.5">Focus Sectors</div>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <MagneticButton
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="group inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold text-[#101B16] bg-[#B9F6CA] hover:bg-[#9ef0b5] rounded-full border border-[#101B16]/10 shadow-sm hover:shadow-[0_10px_24px_rgba(185,246,202,0.5)] transition-all cursor-pointer"
                >
                  <span>Start a Project</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </MagneticButton>

                <MagneticButton
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold text-[#101B16] bg-[#F4F6F4] hover:bg-[#101B16] hover:text-white rounded-full transition-colors cursor-pointer"
                >
                  <span>Explore Services</span>
                </MagneticButton>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="left" delay={0.1} className="lg:col-span-5">
              <ParallaxBox offset={14}>
                <motion.div
                  whileHover={supportsHover ? { scale: 1.015 } : undefined}
                  transition={{ duration: 0.3, ease: STUDIO_EASE }}
                  className="group relative aspect-[4/3] w-full rounded-3xl overflow-hidden bg-[#101B16] border border-[#101B16]/10 shadow-lg"
                >
                  <StudioImage
                    src={STUDIO_IMAGES.aboutWorkspace}
                    alt="FSD Web Studio minimalist architectural studio workspace"
                    loading="eager"
                    fallbackTitle={STUDIO_INFO.brandName}
                    fallbackSubtitle={STUDIO_INFO.tagline}
                    className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#101B16]/75 via-transparent to-transparent"
                  />
                  <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between gap-2 text-white">
                    <span className="font-display font-bold text-sm">{STUDIO_INFO.brandName}</span>
                    <span className="text-xs font-semibold text-[#B9F6CA]">{STUDIO_INFO.tagline}</span>
                  </div>
                </motion.div>
              </ParallaxBox>
            </ScrollReveal>
          </div>

          <StaggerContainer stagger={0.08} className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5">
            {ABOUT_GALLERY.map((item) => (
              <StaggerItem key={item.title}>
                <div className="group relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#101B16] border border-[#101B16]/10 shadow-sm">
                  <StudioImage
                    src={item.src}
                    alt={`${item.title} at FSD Web Studio`}
                    fallbackTitle={item.title}
                    className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#101B16]/85 via-[#101B16]/25 to-transparent"
                  />
                  <div className="absolute bottom-3.5 left-4 right-4 text-white">
                    <h3 className="font-display font-bold text-sm sm:text-base">
                      <AnimatedText text={item.title} />
                    </h3>
                    <p className="text-xs text-white/80 mt-0.5">
                      <AnimatedText text={item.caption} />
                    </p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      <section className="relative overflow-hidden py-16 lg:py-24 bg-[#101B16] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <StudioImage src={STUDIO_IMAGES.ctaBackdrop} alt="" className="w-full h-full object-cover opacity-20" />
          <div className="absolute inset-0 bg-gradient-to-br from-[#101B16]/94 via-[#101B16]/88 to-[#101B16]/94" />
        </div>
        <motion.div
          aria-hidden="true"
          animate={reduced ? undefined : { scale: [1, 1.15, 1], opacity: [0.1, 0.18, 0.1] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -bottom-24 right-10 w-80 h-80 rounded-full bg-[#B9F6CA]/20 blur-3xl"
        />

        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <ScrollReveal direction="right" className="lg:col-span-7 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#B9F6CA]">Global Digital Footprint</p>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white tracking-tight text-balance">
                Engineering web platforms for ambitious teams across borders.
              </h2>
              <p className="text-sm sm:text-base text-white/75 leading-relaxed max-w-2xl">
                From local startups to international e-commerce and SaaS brands, every website we ship is engineered for fast global response and crisp cross-device clarity.
              </p>
            </ScrollReveal>

            <ScrollReveal direction="left" delay={0.08} className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-white/15 bg-[#09150F] shadow-xl">
                <div className="h-[230px] sm:h-[260px]">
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
                <div className="px-4 py-2.5 bg-[#0b1812] border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="font-display font-bold text-white">FSD Global Network</span>
                  <span className="font-semibold text-[#B9F6CA]">24/7 Worldwide Delivery</span>
                </div>
              </div>
            </ScrollReveal>
          </div>

          <StaggerContainer stagger={0.1} className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <StaggerItem direction="up">
              <motion.div
                whileHover={supportsHover ? { y: -4 } : undefined}
                transition={{ duration: 0.22, ease: STUDIO_EASE }}
                className="h-full rounded-2xl bg-white/5 hover:bg-white/[0.08] border border-white/10 hover:border-[#B9F6CA]/35 p-8 space-y-3 transition-colors duration-200"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-[#B9F6CA]">
                  <AnimatedText text="Our Mission" />
                </p>
                <h2 className="font-display font-bold text-2xl text-white">
                  <AnimatedText text="Clarity, speed, and purposeful design for every client." />
                </h2>
                <p className="text-sm sm:text-base text-white/75 leading-relaxed">
                  <AnimatedText text={ABOUT_CONTENT.mission} />
                </p>
              </motion.div>
            </StaggerItem>

            <StaggerItem direction="up">
              <motion.div
                whileHover={supportsHover ? { y: -4 } : undefined}
                transition={{ duration: 0.22, ease: STUDIO_EASE }}
                className="h-full rounded-2xl bg-white/5 hover:bg-white/[0.08] border border-white/10 hover:border-[#B9F6CA]/35 p-8 space-y-3 transition-colors duration-200"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-[#B9F6CA]">
                  <AnimatedText text="Our Vision" />
                </p>
                <h2 className="font-display font-bold text-2xl text-white">
                  <AnimatedText text="A long-term digital partner for ambitious businesses." />
                </h2>
                <p className="text-sm sm:text-base text-white/75 leading-relaxed">
                  <AnimatedText text={ABOUT_CONTENT.vision} />
                </p>
              </motion.div>
            </StaggerItem>
          </StaggerContainer>
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-[#F4F6F4]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start mb-12">
            <ScrollReveal direction="right" className="lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#101B16]/65 mb-2">
                <AnimatedText text="Why Clients Work With Us" />
              </p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#101B16] tracking-tight text-balance">
                <AnimatedText text="Engineering discipline paired with clean minimal aesthetics." />
              </h2>
            </ScrollReveal>

            <ScrollReveal
              direction="left"
              delay={0.08}
              className="lg:col-span-7 bg-white rounded-2xl border border-[#101B16]/8 p-6 sm:p-8 shadow-[0_4px_18px_rgba(16,27,22,0.03)]"
            >
              <StaggerContainer stagger={0.05} className="space-y-3.5">
                {ABOUT_CONTENT.whyWorkWithUs.map((point) => (
                  <StaggerItem key={point} direction="up" distance={12}>
                    <li className="flex items-start gap-3 text-sm sm:text-base text-[#101B16]/85 list-none">
                      <span className="w-6 h-6 rounded-full bg-[#B9F6CA] text-[#101B16] flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                      <AnimatedText text={point} />
                    </li>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </ScrollReveal>
          </div>

          <StaggerContainer stagger={0.06} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_CHOOSE_US.map((item) => (
              <StaggerItem key={item.title}>
                <motion.div
                  whileHover={supportsHover ? { y: -4 } : undefined}
                  transition={{ duration: 0.22, ease: STUDIO_EASE }}
                  className="group h-full bg-white rounded-2xl border border-[#101B16]/8 hover:border-[#101B16]/20 p-5 sm:p-6 shadow-[0_4px_18px_rgba(16,27,22,0.03)] hover:shadow-[0_14px_30px_rgba(16,27,22,0.07)] transition-[border-color,box-shadow] duration-200"
                >
                  <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-[#101B16] mb-4">
                    <StudioImage
                      src={item.image}
                      alt={`${item.title} at FSD Web Studio`}
                      fallbackTitle={item.title}
                      className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#101B16]/65 via-transparent to-transparent"
                    />
                    <div className="absolute bottom-2.5 left-2.5 w-9 h-9 rounded-xl bg-[#101B16]/90 text-[#B9F6CA] border border-[#B9F6CA]/30 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                      <WhyChooseIcon name={item.iconName} className="w-4 h-4" />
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
    </div>
  );
};
