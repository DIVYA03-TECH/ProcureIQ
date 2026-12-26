import React from 'react';
import { ArrowLeft } from 'lucide-react';

export interface PageHeaderAction {
  label: string;
  onClick: () => void;
  icon?: React.ComponentType<{ className?: string }>;
  disabled?: boolean;
  type?: 'button' | 'submit';
}

export interface PageHeaderProps {
  title: string;
  description?: string;
  primaryAction?: PageHeaderAction;
  secondaryAction?: PageHeaderAction;
  backLabel?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  meta?: React.ReactNode;
}

export function PageHeader({
  title,
  description,
  primaryAction,
  secondaryAction,
  backLabel,
  onBack,
  rightSlot,
  meta,
}: PageHeaderProps) {
  const SecondaryIcon = secondaryAction?.icon;
  const PrimaryIcon = primaryAction?.icon;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-heading transition-colors rounded"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{backLabel || 'Back'}</span>
          </button>
        )}
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-heading text-balance">
            {title}
          </h2>
          {meta}
        </div>
        {description && (
          <p className="mt-1 text-sm text-muted max-w-2xl leading-relaxed">{description}</p>
        )}
      </div>

      {(rightSlot || secondaryAction || primaryAction) && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {rightSlot}
          {secondaryAction && (
            <button
              type={secondaryAction.type || 'button'}
              onClick={secondaryAction.onClick}
              disabled={secondaryAction.disabled}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-heading bg-surface border border-border-strong rounded-lg hover:bg-canvas transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {SecondaryIcon && <SecondaryIcon className="w-4 h-4 shrink-0" aria-hidden="true" />}
              <span>{secondaryAction.label}</span>
            </button>
          )}
          {primaryAction && (
            <button
              type={primaryAction.type || 'button'}
              onClick={primaryAction.onClick}
              disabled={primaryAction.disabled}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {PrimaryIcon && <PrimaryIcon className="w-4 h-4 shrink-0" aria-hidden="true" />}
              <span>{primaryAction.label}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
