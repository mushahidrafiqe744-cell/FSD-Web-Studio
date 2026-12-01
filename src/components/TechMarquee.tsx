'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useReducedMotion } from 'motion/react';
import { useSupportsHover } from './MotionPrimitives';

const TECH_STACK = [
  {
    name: 'React',
    subtitle: 'Interactive UI',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-[#B9F6CA]" aria-hidden="true">
        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        <ellipse cx="12" cy="12" rx="9" ry="3.5" stroke="currentColor" strokeWidth="1.5" />
        <ellipse cx="12" cy="12" rx="9" ry="3.5" stroke="currentColor" strokeWidth="1.5" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="9" ry="3.5" stroke="currentColor" strokeWidth="1.5" transform="rotate(120 12 12)" />
      </svg>
    ),
  },
  {
    name: 'Next.js',
    subtitle: 'Full-Stack SSR',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-[#B9F6CA]" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
        <path d="M9 15.5V8.5L16.5 17.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M15.5 8.5V12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'TypeScript',
    subtitle: 'Type-Safe Code',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-[#B9F6CA]" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="4" stroke="currentColor" strokeWidth="1.6" />
        <path d="M7.5 11H12.5M10 11V17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M16.5 11.5C15.8 11 14.5 11.1 14.2 12C13.9 13 16.8 13.4 16.5 15C16.2 16.3 14.7 16.6 13.8 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'Supabase',
    subtitle: 'Postgres & Auth',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-[#B9F6CA]" aria-hidden="true">
        <path d="M13 3L5.5 13H12L11 21L18.5 11H12L13 3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    name: 'UI/UX',
    subtitle: 'Design Systems',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-[#B9F6CA]" aria-hidden="true">
        <rect x="3.5" y="4.5" width="7" height="7" rx="1.8" stroke="currentColor" strokeWidth="1.6" />
        <rect x="13.5" y="4.5" width="7" height="7" rx="1.8" stroke="currentColor" strokeWidth="1.6" />
        <rect x="3.5" y="14.5" width="17" height="5" rx="1.8" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
];

export const TechMarquee: React.FC = () => {
  const trackRef = useRef<HTMLDivElement>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const reduced = useReducedMotion();
  const supportsHover = useSupportsHover();

  useEffect(() => {
    const track = trackRef.current;
    if (!track || reduced) return;

    const ctx = gsap.context(() => {
      tweenRef.current = gsap.to(track, {
        xPercent: -50,
        duration: 24,
        ease: 'none',
        repeat: -1,
      });
    }, trackRef);

    return () => {
      tweenRef.current = null;
      ctx.revert();
    };
  }, [reduced]);

  if (reduced) {
    return (
      <section aria-label="Core Studio Technologies" className="bg-[#101B16] text-white border-b border-white/10 py-5">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          {TECH_STACK.map((item) => (
            <div key={item.name} className="inline-flex items-center gap-2.5 whitespace-nowrap">
              {item.icon}
              <span className="font-display font-bold text-sm text-white">{item.name}</span>
              <span className="text-xs text-white/55">· {item.subtitle}</span>
            </div>
          ))}
        </div>
      </section>
    );
  }

  const repeatedItems = [...TECH_STACK, ...TECH_STACK, ...TECH_STACK, ...TECH_STACK];

  return (
    <section
      aria-label="Core Studio Technologies"
      className="relative overflow-hidden bg-[#101B16] text-white border-b border-white/10 py-4 sm:py-5 select-none"
      onMouseEnter={() => {
        if (supportsHover) tweenRef.current?.pause();
      }}
      onMouseLeave={() => {
        if (supportsHover) tweenRef.current?.play();
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-28 bg-gradient-to-r from-[#101B16] to-transparent z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-28 bg-gradient-to-l from-[#101B16] to-transparent z-10"
      />

      <div ref={trackRef} className="flex w-max items-center will-change-transform">
        {repeatedItems.map((item, idx) => (
          <div key={`${item.name}-${idx}`} className="inline-flex items-center gap-3 px-6 sm:px-8 whitespace-nowrap shrink-0">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/8 border border-white/10">
              {item.icon}
            </span>
            <span className="font-display font-bold text-sm sm:text-base tracking-tight text-white">
              {item.name}
            </span>
            <span className="text-xs font-medium text-[#B9F6CA]/85">{item.subtitle}</span>
            <span aria-hidden="true" className="ml-4 text-white/25 font-mono text-xs">
              /
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};
