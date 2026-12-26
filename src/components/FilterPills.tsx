import { useId } from 'react';
import { motion } from 'framer-motion';
import { motionTokens } from '../motion.tsx';

export interface FilterPillOption {
  label: string;
  value: string;
  count?: number;
}

export interface FilterPillsProps {
  options: FilterPillOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  includeAll?: boolean;
  allLabel?: string;
  allCount?: number;
}

export function FilterPills({
  options,
  value,
  onChange,
  ariaLabel = 'Filter records',
  includeAll = false,
  allLabel = 'All',
  allCount,
}: FilterPillsProps) {
  const layoutGroupId = useId();
  const items: FilterPillOption[] = includeAll
    ? [{ label: allLabel, value: 'all', count: allCount }, ...options]
    : options;

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="flex flex-wrap items-center gap-1.5"
    >
      {items.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border whitespace-nowrap ${
              active
                ? 'text-white border-primary'
                : 'bg-surface text-body border-border-subtle hover:bg-primary-soft hover:border-border-strong'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`filter-pill-${layoutGroupId}`}
                transition={motionTokens.spring.pill}
                className="absolute inset-0 rounded-full bg-primary"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                className={`relative z-10 px-1.5 py-0.5 rounded-full text-[10px] font-semibold font-mono tabular-nums leading-none ${
                  active ? 'bg-white/20 text-white' : 'bg-pill-bg text-heading'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
