'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUp } from 'lucide-react';
import { MagneticButton, STUDIO_EASE } from './MotionPrimitives';
import { scrollToTop } from './SmoothScrollController';

export const BackToTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
      setProgress(ratio);
      setVisible(scrollTop > 360);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progress);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={reduced ? { opacity: 1 } : { opacity: 0, y: 16, scale: 0.88 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.88 }}
          transition={{ duration: 0.24, ease: STUDIO_EASE }}
          className="fixed bottom-20 right-5 z-40"
        >
          <MagneticButton
            type="button"
            onClick={() => scrollToTop(false)}
            aria-label="Scroll back to top"
            className="group relative w-11 h-11 rounded-full bg-[#101B16] hover:bg-[#172820] text-white shadow-[0_10px_28px_rgba(16,27,22,0.28)] border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
          >
            <svg
              width="44"
              height="44"
              viewBox="0 0 44 44"
              aria-hidden="true"
              className="absolute inset-0 -rotate-90 pointer-events-none"
            >
              <circle cx="22" cy="22" r={radius} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
              <circle
                cx="22"
                cy="22"
                r={radius}
                fill="none"
                stroke="#B9F6CA"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
              />
            </svg>
            <ArrowUp
              className="relative z-10 w-4 h-4 text-[#B9F6CA] transition-transform duration-200 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </MagneticButton>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
