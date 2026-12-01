'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { STUDIO_INFO } from '../data/studioData';

export const IntroPreloader: React.FC = () => {
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(!reduced);
  const [percent, setPercent] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced) {
      setVisible(false);
      return;
    }

    const counter = { value: 0 };
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          setVisible(false);
        },
      });

      tl.to(counter, {
        value: 100,
        duration: 0.72,
        ease: 'power2.out',
        onUpdate: () => {
          const v = Math.round(counter.value);
          setPercent(v);
          if (barRef.current) {
            barRef.current.style.transform = `scaleX(${counter.value / 100})`;
          }
        },
      }).to({}, { duration: 0.12 });
    });

    return () => ctx.revert();
  }, [reduced]);

  if (reduced) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 bg-[#101B16] flex flex-col items-center justify-center pointer-events-none select-none"
          aria-hidden="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col items-center gap-4"
          >
            <div className="relative p-2 rounded-2xl border border-[#B9F6CA]/25 bg-white/5 shadow-[0_0_32px_rgba(185,246,202,0.18)]">
              <svg width="46" height="46" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="32" height="32" rx="8" fill="#FFFFFF" />
                <path d="M8.5 9.5H23.5V13H12.5V15H20.5V18.5H12.5V23H8.5V9.5Z" fill="#101B16" />
                <rect x="19.5" y="18.5" width="4" height="4.5" rx="1" fill="#10B981" />
              </svg>
            </div>

            <div className="text-center">
              <span className="font-display font-extrabold text-lg tracking-tight text-white block">
                {STUDIO_INFO.brandName}
              </span>
              <span className="font-mono text-xs font-semibold text-[#B9F6CA] tabular-nums mt-1 block">
                {String(percent).padStart(2, '0')}%
              </span>
            </div>

            <div className="w-36 h-1 rounded-full bg-white/15 overflow-hidden">
              <div
                ref={barRef}
                style={{ transform: 'scaleX(0)', transformOrigin: 'left center' }}
                className="w-full h-full bg-[#B9F6CA] rounded-full will-change-transform"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
