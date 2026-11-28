import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { STUDIO_EASE, useSupportsHover } from './MotionPrimitives';

export const CustomCursor: React.FC = () => {
  const supportsHover = useSupportsHover();
  const reduced = useReducedMotion();
  const active = supportsHover && !reduced;

  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [mode, setMode] = useState<'default' | 'interactive' | 'team' | 'view'>('default');

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);

  const springX = useSpring(rawX, { stiffness: 320, damping: 28, mass: 0.45 });
  const springY = useSpring(rawY, { stiffness: 320, damping: 28, mass: 0.45 });

  useEffect(() => {
    if (!active) return;

    const handleMove = (e: MouseEvent) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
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
  }, [active, rawX, rawY]);

  if (!active) return null;

  const size = mode === 'view' ? 68 : mode === 'interactive' || mode === 'team' ? 42 : 28;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      <motion.div
        style={{
          x: springX,
          y: springY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          width: size,
          height: size,
          opacity: visible ? 1 : 0,
          scale: pressed ? 0.84 : 1,
          backgroundColor:
            mode === 'view'
              ? 'rgba(16, 27, 22, 0.9)'
              : mode === 'interactive'
                ? 'rgba(185, 246, 202, 0.22)'
                : 'rgba(185, 246, 202, 0)',
          borderColor:
            mode === 'view'
              ? 'rgba(185, 246, 202, 0.9)'
              : mode === 'interactive' || mode === 'team'
                ? 'rgba(16, 27, 22, 0.45)'
                : 'rgba(16, 27, 22, 0.28)',
        }}
        transition={{ duration: 0.18, ease: STUDIO_EASE }}
        className="fixed top-0 left-0 rounded-full border flex items-center justify-center backdrop-blur-[1px]"
      >
        {mode === 'view' && (
          <span className="font-display font-bold text-[11px] tracking-wide text-[#B9F6CA]">View</span>
        )}
      </motion.div>

      {mode !== 'view' && (
        <motion.div
          style={{
            x: rawX,
            y: rawY,
            translateX: '-50%',
            translateY: '-50%',
          }}
          animate={{
            opacity: visible ? 1 : 0,
            scale: pressed ? 0.7 : mode === 'interactive' ? 0.6 : 1,
          }}
          transition={{ duration: 0.12 }}
          className="fixed top-0 left-0 w-1.5 h-1.5 rounded-full bg-[#101B16] ring-1 ring-[#B9F6CA]"
        />
      )}
    </div>
  );
};
