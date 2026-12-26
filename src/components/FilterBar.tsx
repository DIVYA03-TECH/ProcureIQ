import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, SlidersHorizontal } from 'lucide-react';
import { motionTokens } from '../motion.tsx';
import { FilterPills, type FilterPillOption } from './FilterPills.tsx';

export interface FilterBarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filterOptions?: FilterPillOption[];
  activeFilter?: string;
  onFilterChange?: (value: string) => void;
  includeAll?: boolean;
  allLabel?: string;
  allCount?: number;
  moreFiltersContent?: React.ReactNode;
  moreFiltersActiveCount?: number;
  onClearMoreFilters?: () => void;
  rightSlot?: React.ReactNode;
}

export function FilterBar({
  search = '',
  onSearchChange,
  searchPlaceholder = 'Search records...',
  filterOptions,
  activeFilter = 'all',
  onFilterChange,
  includeAll = true,
  allLabel = 'All',
  allCount,
  moreFiltersContent,
  moreFiltersActiveCount = 0,
  onClearMoreFilters,
  rightSlot,
}: FilterBarProps) {
  const [showMore, setShowMore] = useState(false);

  return (
    <div className="border-b border-border-subtle bg-surface">
      <div className="px-4 py-3.5 flex flex-wrap items-center gap-3">
        {onSearchChange && (
          <div className="relative w-full sm:w-64 lg:w-72 shrink-0">
            <Search
              className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm text-heading bg-canvas border border-border-subtle rounded-lg placeholder:text-muted focus:outline-none focus:bg-surface focus:ring-2 focus:ring-primary/15 focus:border-primary"
            />
          </div>
        )}

        {filterOptions && filterOptions.length > 0 && onFilterChange && (
          <div className="flex-1 min-w-[200px]">
            <FilterPills
              options={filterOptions}
              value={activeFilter}
              onChange={onFilterChange}
              includeAll={includeAll}
              allLabel={allLabel}
              allCount={allCount}
            />
          </div>
        )}

        <div className="ml-auto flex items-center gap-2 shrink-0">
          {rightSlot}
          {moreFiltersContent && (
            <button
              type="button"
              onClick={() => setShowMore((v) => !v)}
              aria-expanded={showMore}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border whitespace-nowrap ${
                showMore || moreFiltersActiveCount > 0
                  ? 'bg-primary-soft text-primary border-border-strong'
                  : 'bg-surface text-body border-border-subtle hover:bg-primary-soft'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>More Filters</span>
              {moreFiltersActiveCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-primary text-white text-[10px] font-semibold font-mono tabular-nums leading-none">
                  {moreFiltersActiveCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {moreFiltersContent && showMore && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: motionTokens.duration.base, ease: motionTokens.ease.out }}
            className="overflow-hidden"
          >
            <div className="px-4 py-3 border-t border-border-subtle bg-canvas/70 flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap items-end gap-3 flex-1">{moreFiltersContent}</div>
              {onClearMoreFilters && moreFiltersActiveCount > 0 && (
                <button
                  type="button"
                  onClick={onClearMoreFilters}
                  className="text-xs font-medium text-primary hover:underline whitespace-nowrap py-1.5"
                >
                  Clear extra filters
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
