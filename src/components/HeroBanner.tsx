import React from 'react';
import { theme } from '../theme.ts';
import { PageIllustration, type IllustrationKey } from './PageIllustrations.tsx';

export interface HeroAction {
  label: string;
  onClick: () => void;
  icon?: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
}

export interface HeroBannerProps {
  title: string;
  description: string;
  illustration: IllustrationKey;
  primaryAction?: HeroAction;
  secondaryAction?: HeroAction;
  meta?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

export function HeroBanner({
  title,
  description,
  illustration,
  primaryAction,
  secondaryAction,
  meta,
  rightSlot,
}: HeroBannerProps) {
  const PrimaryIcon = primaryAction?.icon;
  const SecondaryIcon = secondaryAction?.icon;
  const c = theme.colors.illustration;

  return (
    <section className="relative overflow-hidden rounded-xl border border-border-subtle border-b-[3px] border-b-accent bg-hero-gradient px-5 py-5 sm:px-7 sm:py-6 flex items-center justify-between gap-6">
      {/* Soft Pearl Aqua drifting shapes behind illustration */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden md:block absolute right-14 -top-8 w-48 h-48 rounded-full blur-2xl opacity-45 animate-drift-slow"
        style={{ backgroundColor: c.teal }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none hidden md:block absolute right-2 -bottom-12 w-44 h-44 rounded-full blur-2xl opacity-55 animate-drift-alt"
        style={{ backgroundColor: c.warm }}
      />

      <svg
        aria-hidden="true"
        className="pointer-events-none hidden md:block absolute right-0 bottom-0 h-full w-80 opacity-85"
        viewBox="0 0 320 140"
        fill="none"
        preserveAspectRatio="xMaxYMax slice"
      >
        <g className="animate-drift-slow">
          {Array.from({ length: 5 }).map((_, row) =>
            Array.from({ length: 7 }).map((__, col) => (
              <circle
                key={`${row}-${col}`}
                cx={140 + col * 24}
                cy={18 + row * 20}
                r="2"
                fill={col % 2 === 0 ? c.teal : c.accent}
                opacity={col % 2 === 0 ? '0.45' : '0.32'}
              />
            ))
          )}
        </g>
        <path
          d="M40 140C90 96 155 128 215 86C255 58 292 70 320 52V140H40Z"
          fill={c.teal}
          opacity="0.22"
        />
        <path
          d="M95 140C150 108 205 134 265 98C288 84 306 86 320 82V140H95Z"
          fill={c.teal}
          opacity="0.34"
        />
      </svg>

      {/* Left content: Title, one-line description, solid Stormy Teal primary button */}
      <div className="relative z-10 min-w-0 max-w-2xl">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-heading text-balance">
            {title}
          </h2>
          {meta}
        </div>
        <p className="mt-1.5 text-sm text-body leading-relaxed">{description}</p>

        {(primaryAction || secondaryAction || rightSlot) && (
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {primaryAction && (
              <button
                type="button"
                onClick={primaryAction.onClick}
                disabled={primaryAction.disabled}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg whitespace-nowrap disabled:opacity-50 shadow-sm"
              >
                {PrimaryIcon && <PrimaryIcon className="w-4 h-4 shrink-0" aria-hidden="true" />}
                <span>{primaryAction.label}</span>
              </button>
            )}
            {secondaryAction && (
              <button
                type="button"
                onClick={secondaryAction.onClick}
                disabled={secondaryAction.disabled}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-heading bg-surface border border-border-subtle hover:bg-primary-soft rounded-lg whitespace-nowrap disabled:opacity-50"
              >
                {SecondaryIcon && <SecondaryIcon className="w-4 h-4 shrink-0" aria-hidden="true" />}
                <span>{secondaryAction.label}</span>
              </button>
            )}
            {rightSlot}
          </div>
        )}
      </div>

      {/* Right flat SVG illustration with gentle 6s float loop */}
      <div className="relative z-10 hidden md:flex items-center justify-end shrink-0 pr-2 animate-float-slow">
        <PageIllustration name={illustration} className="w-48 h-[118px]" />
      </div>
    </section>
  );
}
