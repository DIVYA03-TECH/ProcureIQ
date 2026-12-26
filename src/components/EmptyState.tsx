import React from 'react';
import { motion } from 'framer-motion';
import { Inbox } from 'lucide-react';
import { motionTokens } from '../motion.tsx';
import { PageIllustration, type IllustrationKey } from './PageIllustrations.tsx';

export interface EmptyStateProps {
  title: string;
  description: string;
  illustration?: IllustrationKey;
  icon?: React.ComponentType<{ className?: string }>;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: React.ComponentType<{ className?: string }>;
  compact?: boolean;
}

export function EmptyState({
  title,
  description,
  illustration,
  icon: Icon = Inbox,
  actionLabel,
  onAction,
  actionIcon: ActionIcon,
  compact = false,
}: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: motionTokens.duration.medium, ease: motionTokens.ease.out }}
      className={`${
        compact ? 'py-8 px-4' : 'py-12 px-6'
      } text-center flex flex-col items-center justify-center`}
    >
      {illustration ? (
        <div className={`${compact ? 'mb-2.5' : 'mb-3.5'} animate-float-slow`}>
          <PageIllustration
            name={illustration}
            className={compact ? 'w-28 h-[74px]' : 'w-36 h-[96px]'}
          />
        </div>
      ) : (
        <div
          className={`${
            compact ? 'w-10 h-10 rounded-xl mb-3' : 'w-12 h-12 rounded-xl mb-3.5'
          } bg-primary-soft border border-border-strong text-primary flex items-center justify-center animate-float-slow`}
        >
          <Icon className={compact ? 'w-5 h-5' : 'w-6 h-6'} aria-hidden="true" />
        </div>
      )}

      <h3 className="text-sm sm:text-base font-bold text-heading">{title}</h3>
      <p className="mt-1 text-sm text-muted max-w-md leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg whitespace-nowrap shadow-sm"
        >
          {ActionIcon && <ActionIcon className="w-4 h-4 shrink-0" aria-hidden="true" />}
          <span>{actionLabel}</span>
        </button>
      )}
    </motion.div>
  );
}
