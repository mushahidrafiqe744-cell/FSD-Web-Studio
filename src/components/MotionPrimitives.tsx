'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { Image as ImageIcon } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

export const STUDIO_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const VIEWPORT_CONFIG = {
  once: true,
  amount: 0.16,
} as const;

export function useSupportsHover(): boolean {
  const [supportsHover, setSupportsHover] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setSupportsHover(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return supportsHover;
}

interface ScrollRevealProps {
  children: React.ReactNode;
  direction?: 'up' | 'down' | 'left' | 'right' | 'none';
  delay?: number;
  duration?: number;
  distance?: number;
  className?: string;
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  direction = 'up',
  delay = 0,
  duration = 0.6,
  distance = 26,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;

    const fromX = direction === 'left' ? distance : direction === 'right' ? -distance : 0;
    const fromY = direction === 'up' ? distance : direction === 'down' ? -distance : 0;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, x: fromX, y: fromY },
        {
          opacity: 1,
          x: 0,
          y: 0,
          duration,
          delay,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true,
          },
        }
      );
    }, ref);

    return () => ctx.revert();
  }, [delay, direction, distance, duration, reduced]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};

interface ParallaxBoxProps {
  children: React.ReactNode;
  offset?: number;
  className?: string;
}

export const ParallaxBox: React.FC<ParallaxBoxProps> = ({
  children,
  offset = 24,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const supportsHover = useSupportsHover();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || !supportsHover) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { y: -offset },
        {
          y: offset,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          },
        }
      );
    }, ref);

    return () => ctx.revert();
  }, [offset, reduced, supportsHover]);

  return (
    <div ref={ref} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
};

interface StaggerContainerProps {
  children: React.ReactNode;
  stagger?: number;
  delayChildren?: number;
  className?: string;
}

export const StaggerContainer: React.FC<StaggerContainerProps> = ({
  children,
  stagger = 0.06,
  delayChildren = 0.04,
  className = '',
}) => {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT_CONFIG}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: reduced ? 0 : stagger,
            delayChildren: reduced ? 0 : delayChildren,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface StaggerItemProps {
  children: React.ReactNode;
  direction?: 'up' | 'down' | 'left' | 'right' | 'none';
  distance?: number;
  duration?: number;
  className?: string;
}

export const StaggerItem: React.FC<StaggerItemProps> = ({
  children,
  direction = 'up',
  distance = 20,
  duration = 0.5,
  className = '',
}) => {
  const reduced = useReducedMotion();

  const offset = (() => {
    if (reduced || direction === 'none') return { x: 0, y: 0 };
    switch (direction) {
      case 'up':
        return { x: 0, y: distance };
      case 'down':
        return { x: 0, y: -distance };
      case 'left':
        return { x: distance, y: 0 };
      case 'right':
        return { x: -distance, y: 0 };
    }
  })();

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, x: offset.x, y: offset.y },
        visible: {
          opacity: 1,
          x: 0,
          y: 0,
          transition: { duration: reduced ? 0.01 : duration, ease: STUDIO_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface AnimatedTextProps {
  text: string;
  className?: string;
  letterClassName?: string;
  delay?: number;
  stagger?: number;
  duration?: number;
  yOffset?: number;
  trigger?: 'view' | 'mount';
  hoverLetter?: boolean;
}

export const AnimatedText: React.FC<AnimatedTextProps> = ({
  text,
  className = '',
  letterClassName = '',
  delay = 0,
  stagger,
  duration = 0.38,
  yOffset = 14,
  trigger = 'view',
  hoverLetter = true,
}) => {
  const reduced = useReducedMotion();
  const supportsHover = useSupportsHover();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.12 });

  const charCount = text.replace(/\s+/g, '').length;
  const computedStagger = stagger ?? Math.min(0.022, Math.max(0.0035, 0.42 / Math.max(charCount, 1)));
  const tokens = text.split(/(\s+)/);
  const shouldShow = trigger === 'mount' || inView;
  const canHoverLetter = hoverLetter && supportsHover && !reduced;

  if (reduced) {
    return <span className={className}>{text}</span>;
  }

  let charIndex = 0;

  return (
    <span ref={ref} aria-label={text} className={`inline ${className}`}>
      {tokens.map((token, tokenIdx) => {
        if (!token) return null;
        if (/^\s+$/.test(token)) {
          return (
            <span key={`sp-${tokenIdx}`} aria-hidden="true">
              {token}
            </span>
          );
        }
        const chars = Array.from(token);
        return (
          <span key={`wd-${tokenIdx}`} aria-hidden="true" className="inline-block whitespace-nowrap">
            {chars.map((char, chIdx) => {
              const currentIdx = charIndex++;
              return (
                <motion.span
                  key={`ch-${tokenIdx}-${chIdx}`}
                  initial={{ opacity: 0, y: yOffset, rotateX: 28 }}
                  animate={shouldShow ? { opacity: 1, y: 0, rotateX: 0 } : { opacity: 0, y: yOffset, rotateX: 28 }}
                  whileHover={
                    canHoverLetter
                      ? {
                          y: -3,
                          scale: 1.12,
                          transition: { type: 'spring', stiffness: 460, damping: 18 },
                        }
                      : undefined
                  }
                  transition={{
                    duration,
                    delay: delay + currentIdx * computedStagger,
                    ease: STUDIO_EASE,
                  }}
                  className={`inline-block will-change-transform ${letterClassName}`}
                >
                  {char}
                </motion.span>
              );
            })}
          </span>
        );
      })}
    </span>
  );
};

interface WordByWordTextProps {
  text: string;
  className?: string;
  wordClassName?: string;
  delay?: number;
  stagger?: number;
  duration?: number;
  yOffset?: number;
  trigger?: 'view' | 'mount';
}

export const WordByWordText: React.FC<WordByWordTextProps> = ({
  text,
  className = '',
  wordClassName = '',
  delay = 0.04,
  stagger = 0.095,
  duration = 0.44,
  yOffset = 18,
  trigger = 'mount',
}) => {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = ref.current;
    if (!container || reduced) return;

    const ctx = gsap.context(() => {
      const words = container.querySelectorAll<HTMLElement>('[data-word-item]');
      if (!words.length) return;

      gsap.fromTo(
        words,
        {
          opacity: 0,
          y: yOffset,
          filter: 'blur(4px)',
        },
        {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          duration,
          delay,
          stagger,
          ease: 'power3.out',
          clearProps: 'transform,opacity,filter',
          ...(trigger === 'view'
            ? {
                scrollTrigger: {
                  trigger: container,
                  start: 'top 90%',
                  once: true,
                },
              }
            : {}),
        }
      );
    }, ref);

    return () => ctx.revert();
  }, [delay, duration, reduced, stagger, text, trigger, yOffset]);

  if (reduced) {
    return <span className={className}>{text}</span>;
  }

  const tokens = text.split(/(\s+)/);

  return (
    <span ref={ref} aria-label={text} className={`inline ${className}`}>
      {tokens.map((token, idx) => {
        if (!token) return null;
        if (/^\s+$/.test(token)) {
          return (
            <span key={`sp-${idx}`} aria-hidden="true">
              {token}
            </span>
          );
        }
        return (
          <span
            key={`word-${idx}-${token}`}
            data-word-item
            aria-hidden="true"
            className={`inline-block will-change-transform ${wordClassName}`}
          >
            {token}
          </span>
        );
      })}
    </span>
  );
};

interface MagneticButtonProps {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  className?: string;
  strength?: number;
  'aria-label'?: string;
  'data-cursor'?: string;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  onClick,
  type = 'button',
  disabled = false,
  className = '',
  strength = 0.24,
  'aria-label': ariaLabel,
  'data-cursor': dataCursor = 'interactive',
}) => {
  const ref = useRef<HTMLButtonElement>(null);
  const supportsHover = useSupportsHover();
  const reduced = useReducedMotion();
  const active = supportsHover && !reduced && !disabled;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 300, damping: 22, mass: 0.4 });
  const y = useSpring(rawY, { stiffness: 300, damping: 22, mass: 0.4 });

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={(e) => {
        if (!active || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const dx = e.clientX - (rect.left + rect.width / 2);
        const dy = e.clientY - (rect.top + rect.height / 2);
        rawX.set(Math.max(-10, Math.min(10, dx * strength)));
        rawY.set(Math.max(-8, Math.min(8, dy * strength)));
      }}
      onMouseLeave={() => {
        rawX.set(0);
        rawY.set(0);
      }}
      style={active ? { x, y } : undefined}
      whileHover={active ? { scale: 1.02 } : undefined}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.2, ease: STUDIO_EASE }}
      aria-label={ariaLabel}
      data-cursor={dataCursor}
      className={className}
    >
      {children}
    </motion.button>
  );
};

interface MagneticLinkProps {
  children: React.ReactNode;
  href: string;
  target?: string;
  rel?: string;
  className?: string;
  strength?: number;
  'aria-label'?: string;
  'data-cursor'?: string;
}

export const MagneticLink: React.FC<MagneticLinkProps> = ({
  children,
  href,
  target,
  rel,
  className = '',
  strength = 0.22,
  'aria-label': ariaLabel,
  'data-cursor': dataCursor = 'interactive',
}) => {
  const ref = useRef<HTMLAnchorElement>(null);
  const supportsHover = useSupportsHover();
  const reduced = useReducedMotion();
  const active = supportsHover && !reduced;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 300, damping: 22, mass: 0.4 });
  const y = useSpring(rawY, { stiffness: 300, damping: 22, mass: 0.4 });

  return (
    <motion.a
      ref={ref}
      href={href}
      target={target}
      rel={rel}
      onMouseMove={(e) => {
        if (!active || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const dx = e.clientX - (rect.left + rect.width / 2);
        const dy = e.clientY - (rect.top + rect.height / 2);
        rawX.set(Math.max(-10, Math.min(10, dx * strength)));
        rawY.set(Math.max(-8, Math.min(8, dy * strength)));
      }}
      onMouseLeave={() => {
        rawX.set(0);
        rawY.set(0);
      }}
      style={active ? { x, y } : undefined}
      whileHover={active ? { scale: 1.02 } : undefined}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.2, ease: STUDIO_EASE }}
      aria-label={ariaLabel}
      data-cursor={dataCursor}
      className={className}
    >
      {children}
    </motion.a>
  );
};

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  liftY?: number;
  spotlight?: boolean;
  spotlightColor?: string;
  'data-cursor'?: string;
}

export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  maxTilt = 6,
  liftY = -5,
  spotlight = true,
  spotlightColor = 'rgba(185, 246, 202, 0.26)',
  'data-cursor': dataCursor,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const supportsHover = useSupportsHover();
  const reduced = useReducedMotion();
  const active = supportsHover && !reduced;

  const rawRotX = useMotionValue(0);
  const rawRotY = useMotionValue(0);
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(50);
  const spotOpacity = useMotionValue(0);

  const rotateX = useSpring(rawRotX, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(rawRotY, { stiffness: 260, damping: 24 });
  const background = useMotionTemplate`radial-gradient(360px circle at ${spotX}% ${spotY}%, ${spotlightColor}, transparent 72%)`;

  return (
    <motion.div
      ref={ref}
      onMouseMove={(e) => {
        if (!active || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        rawRotY.set((px - 0.5) * maxTilt * 2);
        rawRotX.set((0.5 - py) * maxTilt * 2);
        spotX.set(px * 100);
        spotY.set(py * 100);
        spotOpacity.set(1);
      }}
      onMouseLeave={() => {
        rawRotX.set(0);
        rawRotY.set(0);
        spotOpacity.set(0);
      }}
      whileHover={active ? { y: liftY } : undefined}
      transition={{ duration: 0.24, ease: STUDIO_EASE }}
      style={active ? { transformPerspective: 950, rotateX, rotateY } : undefined}
      data-cursor={dataCursor}
      className={`relative will-change-transform ${className}`}
    >
      {spotlight && active && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] z-0 transition-opacity duration-200"
          style={{ background, opacity: spotOpacity }}
        />
      )}
      <div className="relative z-10 h-full flex flex-col justify-between">{children}</div>
    </motion.div>
  );
};

interface AnimatedCounterProps {
  to: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  to,
  prefix = '',
  suffix = '',
  duration = 0.95,
  className = '',
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });
  const reduced = useReducedMotion();
  const [val, setVal] = useState(reduced ? to : 0);

  useEffect(() => {
    if (reduced) {
      setVal(to);
      return;
    }
    if (!inView) return;
    const controls = animate(0, to, {
      duration,
      ease: STUDIO_EASE,
      onUpdate: (latest) => setVal(Math.round(latest)),
    });
    return () => controls.stop();
  }, [inView, to, duration, reduced]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {val}
      {suffix}
    </span>
  );
};

interface StudioImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  loading?: 'lazy' | 'eager';
}

export const StudioImage: React.FC<StudioImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
  fallbackSubtitle,
  loading = 'lazy',
}) => {
  const [errored, setErrored] = useState(!src);

  useEffect(() => {
    setErrored(!src);
  }, [src]);

  if (errored || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-[#F4F6F4] via-[#e9f0ea] to-[#dce6de] text-[#101B16]"
      >
        <div className="w-11 h-11 rounded-xl bg-[#101B16] text-[#B9F6CA] flex items-center justify-center mb-3 shadow-sm">
          <ImageIcon className="w-5 h-5" aria-hidden="true" />
        </div>
        {fallbackTitle && <p className="font-display font-bold text-sm text-[#101B16] text-center">{fallbackTitle}</p>}
        {fallbackSubtitle && <p className="text-xs text-[#101B16]/65 mt-1 text-center">{fallbackSubtitle}</p>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
      loading={loading}
      decoding="async"
    />
  );
};
