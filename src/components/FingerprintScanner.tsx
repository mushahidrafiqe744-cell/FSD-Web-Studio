import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, Fingerprint, Loader2, RotateCcw } from 'lucide-react';
import { STUDIO_EASE } from './MotionPrimitives';

export type FingerprintScanStatus = 'idle' | 'scanning' | 'verified';

interface FingerprintScannerProps {
  onBeforeScan?: () => boolean;
  onScanComplete?: () => void | Promise<void>;
  onScanReset?: () => void;
  statusLabel?: string;
  idleActionLabel?: string;
  isAuthenticating?: boolean;
  compact?: boolean;
}

const FINGERPRINT_RIDGE_PATHS: string[] = [
  'M100 32 C68 32 45 55 45 92 C45 128 50 156 64 186',
  'M100 32 C132 32 155 55 155 92 C155 128 150 156 136 186',
  'M100 41 C74 41 54 61 54 94 C54 127 59 154 73 182',
  'M100 41 C126 41 146 61 146 94 C146 127 141 154 127 182',
  'M100 50 C79 50 63 67 63 96 C63 125 68 151 82 178',
  'M100 50 C121 50 137 67 137 96 C137 125 132 151 118 178',
  'M100 59 C84 59 72 73 72 98 C72 123 76 147 90 174',
  'M100 59 C116 59 128 73 128 98 C128 123 124 147 110 174',
  'M100 68 C89 68 80 79 80 100 C80 121 84 144 97 170',
  'M100 68 C111 68 120 79 120 100 C120 121 116 144 103 170',
  'M100 77 C93 77 88 85 88 102 C88 119 91 139 100 163',
  'M100 77 C107 77 112 85 112 102 C112 119 109 139 100 163',
  'M100 86 C96 86 94 92 94 104 C94 117 96 131 100 148',
  'M100 86 C104 86 106 92 106 104 C106 117 104 131 100 148',
  'M60 112 C62 134 69 156 80 174',
  'M140 112 C138 134 131 156 120 174',
  'M40 76 C37 95 38 119 45 148',
  'M160 76 C163 95 162 119 155 148',
  'M72 44 C82 36 91 34 100 34',
  'M128 44 C118 36 109 34 100 34',
  'M78 164 C86 177 93 185 100 192',
  'M122 164 C114 177 107 185 100 192',
];

const DOT_ROWS = 11;
const DOT_COLS = 9;
const EDGE_WAVE_BARS = [0.35, 0.72, 0.48, 0.9, 0.56, 0.82, 0.4, 0.68, 0.5, 0.88, 0.42, 0.64];
const HUD_DIAL_INDICES = [0, 1, 2];

const HudRingCluster: React.FC<{ active: boolean; reduced: boolean; position: 'top-left' | 'bottom-right' }> = ({
  active,
  reduced,
  position,
}) => {
  const isTopLeft = position === 'top-left';
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute flex items-center gap-1.5 ${
        isTopLeft ? 'top-3 left-3.5' : 'bottom-3 right-3.5'
      }`}
    >
      {HUD_DIAL_INDICES.map((idx) => (
        <motion.svg
          key={idx}
          width={idx === 0 ? 22 : 18}
          height={idx === 0 ? 22 : 18}
          viewBox="0 0 24 24"
          fill="none"
          animate={
            reduced
              ? undefined
              : {
                  rotate: idx % 2 === 0 ? 360 : -360,
                }
          }
          transition={{
            repeat: Infinity,
            ease: 'linear',
            duration: active ? 2.4 + idx * 0.6 : 9 + idx * 2,
          }}
          className="opacity-85"
        >
          <circle cx="12" cy="12" r="9.5" stroke="rgba(34,211,238,0.22)" strokeWidth="1.5" />
          <circle
            cx="12"
            cy="12"
            r="9.5"
            stroke="#22D3EE"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray={idx === 0 ? '24 36' : '16 44'}
          />
          <circle cx="12" cy="12" r="3.2" fill={active ? '#67E8F9' : 'rgba(34,211,238,0.45)'} />
        </motion.svg>
      ))}
    </div>
  );
};

export const FingerprintScanner: React.FC<FingerprintScannerProps> = ({
  onBeforeScan,
  onScanComplete,
  onScanReset,
  statusLabel = 'Verified · Unlocking...',
  idleActionLabel = 'Scan & Unlock',
  isAuthenticating = false,
  compact = false,
}) => {
  const clipId = useId();
  const reduced = useReducedMotion() ?? false;
  const [status, setStatus] = useState<FingerprintScanStatus>('idle');
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const completedRef = useRef(false);

  const stopAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopAnimation();
  }, [stopAnimation]);

  const finishScan = useCallback(() => {
    stopAnimation();
    setProgress(100);
    setStatus('verified');
    if (!completedRef.current) {
      completedRef.current = true;
      void onScanComplete?.();
    }
  }, [onScanComplete, stopAnimation]);

  const resetScan = useCallback(() => {
    stopAnimation();
    completedRef.current = false;
    setProgress(0);
    setStatus('idle');
    onScanReset?.();
  }, [onScanReset, stopAnimation]);

  const startScan = useCallback(() => {
    if (status === 'scanning' || isAuthenticating) return;
    if (onBeforeScan && !onBeforeScan()) {
      return;
    }

    completedRef.current = false;

    if (reduced) {
      finishScan();
      return;
    }

    stopAnimation();
    setStatus('scanning');
    setProgress(0);
    startTimeRef.current = performance.now();
    const durationMs = 2100;

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const rawT = Math.min(1, elapsed / durationMs);
      const eased = -(Math.cos(Math.PI * rawT) - 1) / 2;
      const pct = Math.min(100, Math.round(eased * 100));
      setProgress(pct);

      if (rawT < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        finishScan();
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [finishScan, isAuthenticating, onBeforeScan, reduced, status, stopAnimation]);

  const svgHeight = 220;
  const revealHeight = (progress / 100) * svgHeight;
  const revealY = svgHeight - revealHeight;
  const beamPercent = 100 - progress;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-cyan-400/35 bg-[#030A14] text-cyan-100 select-none shadow-[0_18px_46px_rgba(3,10,20,0.45)] ${
        compact ? 'p-4 pt-9 pb-8' : 'p-5 pt-11 pb-10'
      }`}
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 42%, rgba(8, 145, 178, 0.24) 0%, rgba(4, 15, 30, 0.94) 62%, rgba(2, 6, 14, 1) 100%)',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-1.5 rounded-xl border border-cyan-400/20"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 hidden sm:flex flex-col gap-1 opacity-70"
      >
        {EDGE_WAVE_BARS.map((ratio, idx) => (
          <motion.span
            key={idx}
            className="block h-[2px] w-2.5 origin-left rounded-full bg-cyan-400/75"
            animate={
              reduced
                ? { scaleX: ratio }
                : status === 'scanning'
                  ? { scaleX: [0.3, ratio, 0.45, 1, 0.35] }
                  : { scaleX: ratio * 0.55 }
            }
            transition={{
              repeat: status === 'scanning' && !reduced ? Infinity : 0,
              duration: 0.7 + (idx % 4) * 0.14,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 hidden sm:flex flex-col gap-1 opacity-70"
      >
        {EDGE_WAVE_BARS.map((ratio, idx) => (
          <motion.span
            key={idx}
            className="block h-[2px] w-2.5 origin-right rounded-full bg-cyan-400/75"
            animate={
              reduced
                ? { scaleX: ratio }
                : status === 'scanning'
                  ? { scaleX: [0.4, 1, 0.35, ratio, 0.4] }
                  : { scaleX: ratio * 0.55 }
            }
            transition={{
              repeat: status === 'scanning' && !reduced ? Infinity : 0,
              duration: 0.65 + (idx % 3) * 0.16,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      <HudRingCluster active={status === 'scanning'} reduced={reduced} position="top-left" />
      <HudRingCluster active={status === 'scanning'} reduced={reduced} position="bottom-right" />

      <div className="relative mx-auto flex flex-col items-center justify-center max-w-[244px]">
        <button
          type="button"
          onClick={status === 'verified' ? startScan : startScan}
          aria-label={
            status === 'scanning'
              ? 'Scanning fingerprint'
              : 'Tap to scan fingerprint and sign in'
          }
          className="group relative w-[156px] h-[174px] sm:w-[172px] sm:h-[190px] flex items-center justify-center rounded-xl bg-cyan-950/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-300 rounded-tl-sm"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-300 rounded-tr-sm"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-300 rounded-bl-sm"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyan-300 rounded-br-sm"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 grid grid-cols-9 grid-rows-11 place-items-center"
          >
            {Array.from({ length: DOT_ROWS * DOT_COLS }).map((_, i) => (
              <span
                key={i}
                className={`w-[2px] h-[2px] rounded-full transition-colors duration-200 ${
                  status === 'verified'
                    ? 'bg-emerald-300/60'
                    : status === 'scanning'
                      ? 'bg-cyan-300/55'
                      : 'bg-cyan-400/30 group-hover:bg-cyan-300/55'
                }`}
              />
            ))}
          </div>

          <svg
            viewBox="0 0 200 220"
            className="relative z-10 w-[118px] h-[134px] sm:w-[130px] sm:h-[146px] overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <clipPath id={clipId}>
                <rect x="0" y={revealY} width="200" height={revealHeight} />
              </clipPath>
              <filter id={`${clipId}-glow`} x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur stdDeviation="2.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g
              fill="none"
              stroke="rgba(34, 211, 238, 0.16)"
              strokeWidth="3.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {FINGERPRINT_RIDGE_PATHS.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>

            <g
              clipPath={`url(#${clipId})`}
              filter={`url(#${clipId}-glow)`}
              fill="none"
              stroke={status === 'verified' ? '#6EE7B7' : '#22D3EE'}
              strokeWidth="3.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {FINGERPRINT_RIDGE_PATHS.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
          </svg>

          {status === 'scanning' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1.5 right-1.5 z-20 transition-none"
              style={{ top: `${Math.max(4, Math.min(96, beamPercent))}%` }}
            >
              <div className="h-[2.5px] w-full rounded-full bg-cyan-200 shadow-[0_0_14px_4px_rgba(34,211,238,0.85)]" />
              <div className="h-6 w-full bg-gradient-to-b from-cyan-400/35 to-transparent" />
            </div>
          )}

          {status === 'idle' && (
            <span className="absolute bottom-2.5 inset-x-2 text-center text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-200/80">
              Tap to Scan
            </span>
          )}
        </button>

        <div className="mt-3.5 w-full rounded-lg border border-cyan-400/40 bg-[#051322]/90 px-3 py-2 shadow-[inset_0_0_12px_rgba(34,211,238,0.12)]">
          <div className="flex items-center justify-between text-[11px] font-mono tracking-[0.16em] text-cyan-200 tabular-nums">
            <span>{status === 'verified' ? 'SCAN COMPLETE' : 'LOADING'}</span>
            <span className={status === 'verified' ? 'text-emerald-300 font-bold' : 'text-cyan-300 font-bold'}>
              {progress}%
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-cyan-950/90">
            <div
              className={`h-full w-full origin-left rounded-full transition-colors duration-200 ${
                status === 'verified'
                  ? 'bg-gradient-to-r from-cyan-400 to-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.7)]'
                  : 'bg-gradient-to-r from-cyan-500 via-cyan-300 to-sky-200 shadow-[0_0_10px_rgba(34,211,238,0.7)]'
              }`}
              style={{ transform: `scaleX(${progress / 100})` }}
            />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-center gap-2 w-full">
          {status === 'verified' ? (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: STUDIO_EASE }}
              className="flex items-center justify-between w-full gap-2 px-3 py-2 rounded-xl bg-emerald-500/12 border border-emerald-400/35"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200 whitespace-nowrap truncate">
                {isAuthenticating ? (
                  <Loader2 className="w-3.5 h-3.5 text-emerald-300 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{isAuthenticating ? 'Unlocking...' : statusLabel}</span>
              </span>
              {!isAuthenticating && (
                <button
                  type="button"
                  onClick={resetScan}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-200 hover:text-white px-2 py-1 rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Rescan</span>
                </button>
              )}
            </motion.div>
          ) : (
            <button
              type="button"
              onClick={startScan}
              disabled={status === 'scanning' || isAuthenticating}
              className="w-full h-10 px-4 rounded-xl bg-cyan-500/18 hover:bg-cyan-500/28 disabled:opacity-75 border border-cyan-400/45 text-cyan-100 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Fingerprint className="w-4 h-4 text-cyan-300 shrink-0" aria-hidden="true" />
              <span>{status === 'scanning' ? 'Scanning & Verifying...' : idleActionLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
