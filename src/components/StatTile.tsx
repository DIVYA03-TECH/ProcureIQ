import React from 'react';
import { motion } from 'framer-motion';
import { cardEnterVariants, CountUpValue } from '../motion.tsx';

export type StatTone =
  | 'grey'
  | 'teal'
  | 'aqua'
  | 'warm'
  | 'amber'
  | 'green'
  | 'orange'
  | 'red';

export interface StatTileProps {
  label: string;
  value: string | number | null | undefined;
  hint?: string;
  emptyHint?: string;
  tone?: StatTone;
  alert?: boolean;
  active?: boolean;
  icon?: React.ComponentType<{ className?: string }>;
  onClick?: () => void;
}

const ICON_BADGE_CLASSES: Record<StatTone, string> = {
  grey: 'bg-status-grey-bg text-status-grey-text',
  teal: 'bg-status-teal-bg text-status-teal-text',
  aqua: 'bg-aqua/30 text-heading',
  warm: 'bg-status-warm-bg text-status-warm-text',
  amber: 'bg-status-amber-bg text-status-amber-text',
  green: 'bg-status-green-bg text-status-green-text',
  orange: 'bg-status-orange-bg text-status-orange-text',
  red: 'bg-status-red-bg text-status-red-text',
};

const TOP_ACCENT_CLASSES: Record<StatTone, string> = {
  grey: 'border-t-border-strong',
  teal: 'border-t-primary',
  aqua: 'border-t-aqua',
  warm: 'border-t-accent',
  amber: 'border-t-status-amber-text',
  green: 'border-t-status-green-text',
  orange: 'border-t-accent',
  red: 'border-t-status-red-text',
};

export function StatTile({
  label,
  value,
  hint,
  emptyHint,
  tone = 'teal',
  alert = false,
  active = false,
  icon: Icon,
  onClick,
}: StatTileProps) {
  const isEmpty = value === null || value === undefined || value === '';

  const inner = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="text-xs font-medium text-muted truncate">{label}</div>
        <div
          className={`mt-1.5 text-2xl font-bold tabular-nums leading-tight ${
            isEmpty ? 'text-muted/60' : alert ? 'text-status-red-text' : 'text-heading'
          }`}
        >
          {isEmpty ? '—' : <CountUpValue value={value} />}
        </div>
        {(hint || emptyHint) && (
          <div className="mt-1 text-[11px] text-muted truncate">
            {isEmpty ? emptyHint || hint : hint}
          </div>
        )}
      </div>
      {Icon && (
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${ICON_BADGE_CLASSES[tone]}`}
          aria-hidden="true"
        >
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );

  const baseClass = `card-surface card-hover-lift border-t-2 ${TOP_ACCENT_CLASSES[tone]} p-4 text-left ${
    active ? 'border-primary ring-2 ring-primary/15' : 'border-border-subtle'
  }`;

  if (onClick) {
    return (
      <motion.button
        type="button"
        variants={cardEnterVariants}
        onClick={onClick}
        aria-pressed={active || undefined}
        className={`${baseClass} w-full cursor-pointer`}
      >
        {inner}
      </motion.button>
    );
  }

  return (
    <motion.div variants={cardEnterVariants} className={baseClass}>
      {inner}
    </motion.div>
  );
}
