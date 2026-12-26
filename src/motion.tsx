import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, type Transition, type Variants } from 'framer-motion';

/**
 * Single shared motion configuration for ProcureIQ.
 * - UI transitions stay within 150-400ms with ease-out.
 * - Only count-ups (600ms), chart draws (700ms), and decorative loops (6s+) may be longer.
 * - Only transform and opacity are animated wherever possible.
 */
export const motionTokens = {
  duration: {
    fast: 0.16,
    route: 0.2,
    base: 0.22,
    medium: 0.28,
    dialog: 0.22,
    toast: 0.26,
    slow: 0.36,
    countUp: 0.6,
    chartDraw: 0.7,
    floatLoop: 6,
    driftLoop: 9,
  },
  stagger: {
    card: 0.04,
    row: 0.025,
    chip: 0.035,
  },
  ease: {
    out: [0.16, 1, 0.3, 1] as const,
    inOut: [0.4, 0, 0.2, 1] as const,
  },
  spring: {
    pill: { type: 'spring', stiffness: 460, damping: 36, mass: 0.8 } as const,
    sidebar: { type: 'tween', duration: 0.24, ease: [0.16, 1, 0.3, 1] } as const,
  },
} as const;

export const routeTransition: Transition = {
  duration: motionTokens.duration.route,
  ease: motionTokens.ease.out,
};

export const uiTransition: Transition = {
  duration: motionTokens.duration.base,
  ease: motionTokens.ease.out,
};

export const pageContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: motionTokens.stagger.card,
      delayChildren: 0.02,
    },
  },
};

export const cardEnterVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: motionTokens.duration.medium,
      ease: motionTokens.ease.out,
    },
  },
};

export const dropdownVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: -4 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: motionTokens.duration.fast, ease: motionTokens.ease.out },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: -4,
    transition: { duration: 0.14, ease: motionTokens.ease.out },
  },
};

export const modalBackdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.18, ease: motionTokens.ease.out } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: motionTokens.ease.out } },
};

export const modalPanelVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 6 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: motionTokens.duration.dialog, ease: motionTokens.ease.out },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 4,
    transition: { duration: 0.15, ease: motionTokens.ease.out },
  },
};

/**
 * Counts a numeric KPI (or numeric prefix/suffix string like "₹1.2L" or "84.5%")
 * up once on mount over 600ms. Skips animation when prefers-reduced-motion is enabled.
 */
export function CountUpValue({ value }: { value: string | number }) {
  const prefersReduced = useReducedMotion();
  const hasAnimated = useRef(false);

  const raw = String(value);
  const match = raw.match(/^([^0-9-]*)(-?\d+(?:,\d+)*(?:\.\d+)?)(.*)$/);
  const canAnimate = Boolean(match) && !prefersReduced && !hasAnimated.current;

  const [display, setDisplay] = useState<string>(raw);

  useEffect(() => {
    if (!match || prefersReduced || hasAnimated.current) {
      setDisplay(raw);
      return;
    }

    const prefix = match[1];
    const numStr = match[2].replace(/,/g, '');
    const suffix = match[3];
    const target = Number(numStr);

    if (!Number.isFinite(target) || target === 0) {
      setDisplay(raw);
      hasAnimated.current = true;
      return;
    }

    const decimalPlaces = numStr.includes('.') ? numStr.split('.')[1].length : 0;
    const useCommas = match[2].includes(',');
    const durationMs = motionTokens.duration.countUp * 1000;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = target * eased;

      let formatted =
        decimalPlaces > 0 ? current.toFixed(decimalPlaces) : String(Math.round(current));
      if (useCommas) {
        const [intPart, decPart] = formatted.split('.');
        const withCommas = Number(intPart).toLocaleString('en-IN');
        formatted = decPart !== undefined ? `${withCommas}.${decPart}` : withCommas;
      }

      setDisplay(`${prefix}${formatted}${suffix}`);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(raw);
        hasAnimated.current = true;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [raw, prefersReduced]);

  if (!canAnimate) {
    return <>{raw}</>;
  }
  return <>{display}</>;
}

/** Self-drawing green tick SVG for approvals and success states. */
export function AnimatedTickIcon({ className = 'w-4 h-4' }: { className?: string }) {
  const prefersReduced = useReducedMotion();
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="2" opacity="0.28" />
      <motion.path
        d="M7.5 12.5L10.5 15.5L16.5 9.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={prefersReduced ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0.2 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: prefersReduced ? 0 : 0.34, ease: motionTokens.ease.out }}
      />
    </svg>
  );
}

/** Smoothly filling progress bar using transform scaleX only. */
export function ProgressBar({
  value,
  max = 100,
  color = 'var(--color-primary)',
  className = '',
  heightClass = 'h-2',
}: {
  value: number;
  max?: number;
  color?: string;
  className?: string;
  heightClass?: string;
}) {
  const prefersReduced = useReducedMotion();
  const ratio = Math.max(0, Math.min(1, max > 0 ? value / max : 0));

  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-surface-subtle border border-border-subtle ${heightClass} ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(ratio * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        className="h-full w-full origin-left rounded-full"
        style={{ backgroundColor: color }}
        initial={prefersReduced ? { scaleX: ratio } : { scaleX: 0 }}
        animate={{ scaleX: ratio }}
        transition={{ duration: prefersReduced ? 0 : 0.4, ease: motionTokens.ease.out }}
      />
    </div>
  );
}

/** Circular progress ring for document processing and indexing feedback. */
export function ProgressRing({
  progress,
  size = 22,
  strokeWidth = 2.5,
  className = '',
}: {
  progress?: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const indeterminate = progress === undefined;
  const clamped = Math.max(0, Math.min(100, progress ?? 0));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={`${indeterminate && !prefersReduced ? 'animate-spin' : ''} ${className}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : Math.round(clamped)}
      aria-label="Processing progress"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--color-border-strong)"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--color-primary)"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={indeterminate ? circumference * 0.68 : offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: prefersReduced ? 'none' : 'stroke-dashoffset 320ms ease-out' }}
      />
    </svg>
  );
}

/** Three bouncing dots indicator while ProcureIQ Assistant is thinking. */
export function ThinkingDots() {
  const prefersReduced = useReducedMotion();
  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-primary"
          animate={
            prefersReduced
              ? { opacity: 0.6 }
              : { y: [0, -4, 0], opacity: [0.45, 1, 0.45] }
          }
          transition={
            prefersReduced
              ? { duration: 0.2 }
              : {
                  duration: 0.75,
                  repeat: Infinity,
                  delay: i * 0.14,
                  ease: motionTokens.ease.inOut,
                }
          }
        />
      ))}
    </span>
  );
}

/** Button label wrapper that replaces label with spinner without shifting button width. */
export function ButtonSpinnerContent({
  loading,
  children,
}: {
  loading: boolean;
  children: React.ReactNode;
}) {
  return (
    <span className="relative inline-flex items-center justify-center">
      <span className={`inline-flex items-center gap-1.5 ${loading ? 'opacity-0' : 'opacity-100'}`}>
        {children}
      </span>
      {loading && (
        <span className="absolute inset-0 inline-flex items-center justify-center">
          <span
            className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin"
            aria-hidden="true"
          />
          <span className="sr-only">Loading...</span>
        </span>
      )}
    </span>
  );
}
