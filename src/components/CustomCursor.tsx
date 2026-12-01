'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useReducedMotion } from 'motion/react';
import { useSupportsHover } from './MotionPrimitives';

export const CustomCursor: React.FC = () => {
  const supportsHover = useSupportsHover();
  const reduced = useReducedMotion();
  const active = supportsHover && !reduced;

  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [mode, setMode] = useState<'default' | 'interactive' | 'team' | 'view'>('default');

  useEffect(() => {
    if (!active || !ringRef.current || !dotRef.current) return;

    const ringX = gsap.quickTo(ringRef.current, 'x', { duration: 0.24, ease: 'power3.out' });
    const ringY = gsap.quickTo(ringRef.current, 'y', { duration: 0.24, ease: 'power3.out' });
    const dotX = gsap.quickTo(dotRef.current, 'x', { duration: 0.08, ease: 'power2.out' });
    const dotY = gsap.quickTo(dotRef.current, 'y', { duration: 0.08, ease: 'power2.out' });

    const handleMove = (e: MouseEvent) => {
      ringX(e.clientX);
      ringY(e.clientY);
      dotX(e.clientX);
      dotY(e.clientY);
      setVisible(true);

      const target = e.target as HTMLElement | null;
      if (!target) {
        setMode('default');
        return;
      }

      const cursorAttr = target.closest<HTMLElement>('[data-cursor]')?.dataset.cursor;
      if (cursorAttr === 'view') {
        setMode('view');
        return;
      }
      if (cursorAttr === 'team') {
        setMode('team');
        return;
      }
      const interactive = target.closest(
        'a, button, [role="button"], [role="tab"], input, select, textarea, label'
      );
      setMode(interactive ? 'interactive' : 'default');
    };

    const handleDown = () => setPressed(true);
    const handleUp = () => setPressed(false);
    const handleLeave = () => setVisible(false);

    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('mousedown', handleDown);
    window.addEventListener('mouseup', handleUp);
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('mouseup', handleUp);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [active]);

  if (!active) return null;

  const size = mode === 'view' ? 68 : mode === 'team' ? 54 : mode === 'interactive' ? 42 : 28;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      <div
        ref={ringRef}
        style={{
          width: size,
          height: size,
          opacity: visible ? 1 : 0,
          transform: `translate(-50%, -50%) scale(${pressed ? 0.85 : 1})`,
          backgroundColor:
            mode === 'view'
              ? 'rgba(16, 27, 22, 0.92)'
              : mode === 'team'
                ? 'rgba(16, 27, 22, 0.85)'
                : mode === 'interactive'
                  ? 'rgba(185, 246, 202, 0.24)'
                  : 'rgba(185, 246, 202, 0.04)',
          borderColor:
            mode === 'view' || mode === 'team'
              ? 'rgba(185, 246, 202, 0.95)'
              : mode === 'interactive'
                ? 'rgba(16, 185, 129, 0.7)'
                : 'rgba(16, 27, 22, 0.28)',
          boxShadow:
            mode === 'view' || mode === 'interactive'
              ? '0 0 18px rgba(185, 246, 202, 0.35)'
              : 'none',
          transition: 'width 0.2s ease, height 0.2s ease, opacity 0.18s ease, background-color 0.2s ease, border-color 0.2s ease',
        }}
        className="fixed top-0 left-0 rounded-full border flex items-center justify-center will-change-transform"
      >
        {mode === 'view' && (
          <span className="font-display font-bold text-[11px] tracking-wide text-[#B9F6CA]">View</span>
        )}
        {mode === 'team' && (
          <span className="font-display font-bold text-[10px] tracking-wide text-[#B9F6CA]">Team</span>
        )}
      </div>

      <div
        ref={dotRef}
        style={{
          opacity: visible && mode !== 'view' && mode !== 'team' ? 1 : 0,
          transform: `translate(-50%, -50%) scale(${pressed ? 0.65 : mode === 'interactive' ? 0.65 : 1})`,
          transition: 'opacity 0.14s ease',
        }}
        className="fixed top-0 left-0 w-1.5 h-1.5 rounded-full bg-[#101B16] ring-1 ring-[#B9F6CA] will-change-transform"
      />
    </div>
  );
};
