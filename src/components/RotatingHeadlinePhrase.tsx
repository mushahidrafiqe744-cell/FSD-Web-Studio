'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useReducedMotion } from 'motion/react';
import { WordByWordText } from './MotionPrimitives';

interface RotatingHeadlinePhraseProps {
  phrases: string[];
  initialDelay?: number;
  intervalMs?: number;
}

export const RotatingHeadlinePhrase: React.FC<RotatingHeadlinePhraseProps> = ({
  phrases,
  initialDelay = 0.43,
  intervalMs = 3200,
}) => {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [hasEntered, setHasEntered] = useState(false);
  const wordRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (reduced || phrases.length <= 1) return;

    const startTimeout = window.setTimeout(() => {
      setHasEntered(true);
    }, 1450);

    return () => window.clearTimeout(startTimeout);
  }, [phrases.length, reduced]);

  useEffect(() => {
    if (reduced || !hasEntered || phrases.length <= 1) return;

    const interval = window.setInterval(() => {
      const el = wordRef.current;
      if (!el) return;

      gsap.killTweensOf(el);
      gsap.to(el, {
        y: -14,
        opacity: 0,
        duration: 0.28,
        ease: 'power2.in',
        onComplete: () => {
          setIndex((prev) => (prev + 1) % phrases.length);
          if (!wordRef.current) return;
          gsap.fromTo(
            wordRef.current,
            { y: 16, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.38, ease: 'power3.out', clearProps: 'transform,opacity' }
          );
        },
      });
    }, intervalMs);

    return () => {
      window.clearInterval(interval);
      if (wordRef.current) {
        gsap.killTweensOf(wordRef.current);
      }
    };
  }, [hasEntered, intervalMs, phrases.length, reduced]);

  if (reduced) {
    return <span className="text-[#0c6b47]">{phrases[0]}</span>;
  }

  if (!hasEntered) {
    return (
      <span className="inline-block text-[#0c6b47]">
        <WordByWordText text={phrases[0]} trigger="mount" delay={initialDelay} stagger={0.095} />
      </span>
    );
  }

  return (
    <span className="inline-block overflow-hidden align-bottom">
      <span
        ref={wordRef}
        className="inline-block text-[#0c6b47] underline decoration-[#10B981]/45 decoration-4 underline-offset-[6px] will-change-transform"
      >
        {phrases[index]}
      </span>
    </span>
  );
};
