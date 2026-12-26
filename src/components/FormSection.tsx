import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { motionTokens } from '../motion.tsx';

export const formInputClass =
  'w-full px-3 py-2 text-sm text-heading bg-surface border border-border-strong rounded-lg placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:bg-canvas disabled:text-muted';

export const formInputErrorClass =
  'border-status-red-text focus:border-status-red-text focus:ring-status-red-text/20';

export interface FormSectionProps {
  title: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}

export function FormSection({
  title,
  description,
  icon: Icon,
  rightSlot,
  children,
}: FormSectionProps) {
  return (
    <section className="card-surface p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-border-subtle">
        <div className="flex items-start gap-2.5 min-w-0">
          {Icon && (
            <div className="w-8 h-8 rounded-lg bg-primary-soft border border-border-strong text-primary flex items-center justify-center shrink-0 mt-0.5">
              <Icon className="w-4 h-4" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-heading">{title}</h3>
            {description && (
              <p className="text-xs text-muted mt-0.5 leading-relaxed">{description}</p>
            )}
          </div>
        </div>
        {rightSlot}
      </div>
      <div>{children}</div>
    </section>
  );
}

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  children,
  className = '',
}: FormFieldProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-body">
        {label}
        {required && (
          <span className="text-status-red-text ml-0.5" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      <AnimatePresence initial={false} mode="wait">
        {error ? (
          <motion.p
            key="error"
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: motionTokens.duration.fast, ease: motionTokens.ease.out }}
            className="text-xs text-status-red-text font-medium"
          >
            {error}
          </motion.p>
        ) : hint ? (
          <motion.p
            key="hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: motionTokens.duration.fast }}
            className="text-xs text-muted"
          >
            {hint}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
