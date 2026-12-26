import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
} from 'lucide-react';
import { dropdownVariants, motionTokens } from '../motion.tsx';
import { EmptyState } from './EmptyState.tsx';
import { FilterBar } from './FilterBar.tsx';
import type { IllustrationKey } from './PageIllustrations.tsx';
import { TableSkeleton } from './Skeleton.tsx';

export interface ColumnDef<T> {
  key: string;
  label: string;
  align?: 'left' | 'right';
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

export interface RowAction<T> {
  label: string;
  onClick: (row: T) => void;
  destructive?: boolean;
  hidden?: (row: T) => boolean;
}

interface DataTableProps<T extends { id: string }> {
  rows: T[];
  columns: ColumnDef<T>[];
  loading?: boolean;
  searchPlaceholder?: string;
  searchKeys?: (row: T) => string;
  filterOptions?: Array<{ label: string; value: string }>;
  filterFn?: (row: T, activeFilter: string) => boolean;
  initialFilter?: string;
  activeFilter?: string;
  onFilterChange?: (filter: string) => void;
  showFilterCounts?: boolean;
  moreFiltersContent?: React.ReactNode;
  moreFiltersActiveCount?: number;
  onClearMoreFilters?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIllustration?: IllustrationKey;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  onRowClick?: (row: T) => void;
  rowActions?: RowAction<T>[];
  pageSize?: number;
  toolbarRight?: React.ReactNode;
  maxBodyHeightClass?: string;
}

function RowActionsMenu<T extends { id: string }>({
  row,
  actions,
}: {
  row: T;
  actions: RowAction<T>[];
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const visibleActions = actions.filter((a) => !a.hidden || !a.hidden(row));

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (visibleActions.length === 0) return null;

  return (
    <div
      ref={menuRef}
      className="relative inline-block text-left"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Row actions"
        onClick={() => setOpen((v) => !v)}
        className="p-1.5 rounded-lg text-muted hover:text-heading hover:bg-primary-soft"
      >
        <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            variants={dropdownVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute right-0 mt-1 w-44 bg-surface border border-border-subtle rounded-xl shadow-card-hover py-1 z-30 origin-top-right"
          >
            {visibleActions.map((action) => (
              <button
                key={action.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  action.onClick(row);
                }}
                className={`w-full px-3 py-2 text-left text-xs font-medium ${
                  action.destructive
                    ? 'text-status-red-text hover:bg-status-red-bg/70'
                    : 'text-heading hover:bg-primary-soft'
                }`}
              >
                {action.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function getRowSignature(row: object): string {
  try {
    return JSON.stringify(row);
  } catch {
    return '';
  }
}

export function DataTable<T extends { id: string }>({
  rows,
  columns,
  loading = false,
  searchPlaceholder = 'Search records...',
  searchKeys,
  filterOptions,
  filterFn,
  initialFilter = 'all',
  activeFilter: controlledFilter,
  onFilterChange,
  showFilterCounts = true,
  moreFiltersContent,
  moreFiltersActiveCount,
  onClearMoreFilters,
  emptyTitle = 'No data yet',
  emptyDescription = 'Records you create or import will appear here.',
  emptyIllustration,
  emptyActionLabel,
  onEmptyAction,
  onRowClick,
  rowActions,
  pageSize = 10,
  toolbarRight,
  maxBodyHeightClass = 'max-h-[560px]',
}: DataTableProps<T>) {
  const [search, setSearch] = useState('');
  const [internalFilter, setInternalFilter] = useState(initialFilter);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  // Track newly added or updated rows so they flash once softly
  const prevRowMapRef = useRef<Map<string, string> | null>(null);
  const [flashedIds, setFlashedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const nextMap = new Map<string, string>();
    const changed = new Set<string>();
    const prev = prevRowMapRef.current;

    for (const r of rows) {
      const sig = getRowSignature(r);
      nextMap.set(r.id, sig);
      if (prev && (!prev.has(r.id) || prev.get(r.id) !== sig)) {
        changed.add(r.id);
      }
    }
    prevRowMapRef.current = nextMap;

    if (changed.size > 0) {
      setFlashedIds(changed);
      const t = window.setTimeout(() => setFlashedIds(new Set()), 950);
      return () => window.clearTimeout(t);
    }
  }, [rows]);

  const activeFilter = controlledFilter ?? internalFilter;

  useEffect(() => {
    setInternalFilter(initialFilter || 'all');
    setPage(1);
  }, [initialFilter]);

  const setFilter = (val: string) => {
    if (onFilterChange) {
      onFilterChange(val);
    } else {
      setInternalFilter(val);
    }
    setPage(1);
  };

  const filterPillOptions = useMemo(() => {
    if (!filterOptions || !filterFn) return [];
    return filterOptions.map((opt) => ({
      label: opt.label,
      value: opt.value,
      count: showFilterCounts ? rows.filter((r) => filterFn(r, opt.value)).length : undefined,
    }));
  }, [filterOptions, filterFn, rows, showFilterCounts]);

  const filtered = useMemo(() => {
    let data = [...rows];
    if (search.trim() && searchKeys) {
      const q = search.trim().toLowerCase();
      data = data.filter((r) => searchKeys(r).toLowerCase().includes(q));
    }
    if (activeFilter !== 'all' && filterFn) {
      data = data.filter((r) => filterFn(r, activeFilter));
    }
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      if (col?.sortValue) {
        data.sort((a, b) => {
          const va = col.sortValue!(a);
          const vb = col.sortValue!(b);
          if (typeof va === 'number' && typeof vb === 'number') {
            return sortDir === 'asc' ? va - vb : vb - va;
          }
          return sortDir === 'asc'
            ? String(va).localeCompare(String(vb))
            : String(vb).localeCompare(String(va));
        });
      }
    }
    return data;
  }, [rows, search, searchKeys, activeFilter, filterFn, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const hasToolbar = Boolean(
    searchKeys || (filterOptions && filterFn) || toolbarRight || moreFiltersContent
  );

  return (
    <div className="card-surface overflow-hidden">
      {hasToolbar && (
        <FilterBar
          search={search}
          onSearchChange={
            searchKeys
              ? (val) => {
                  setSearch(val);
                  setPage(1);
                }
              : undefined
          }
          searchPlaceholder={searchPlaceholder}
          filterOptions={filterOptions && filterFn ? filterPillOptions : undefined}
          activeFilter={activeFilter}
          onFilterChange={filterOptions && filterFn ? setFilter : undefined}
          includeAll
          allCount={showFilterCounts ? rows.length : undefined}
          moreFiltersContent={moreFiltersContent}
          moreFiltersActiveCount={moreFiltersActiveCount}
          onClearMoreFilters={onClearMoreFilters}
          rightSlot={toolbarRight}
        />
      )}

      {loading ? (
        <TableSkeleton rows={5} columns={Math.min(columns.length, 6)} />
      ) : paged.length === 0 ? (
        <EmptyState
          illustration={emptyIllustration}
          title={rows.length === 0 ? emptyTitle : 'No matching records'}
          description={
            rows.length === 0
              ? emptyDescription
              : 'Try adjusting your search query or active filter.'
          }
          actionLabel={rows.length === 0 ? emptyActionLabel : undefined}
          onAction={rows.length === 0 ? onEmptyAction : undefined}
        />
      ) : (
        <div className={`overflow-x-auto overflow-y-auto ${maxBodyHeightClass}`}>
          <table className="w-full text-sm border-collapse">
            <thead className="sticky top-0 z-10 bg-canvas border-b border-border-subtle">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {col.sortable && col.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className={`inline-flex items-center gap-1 hover:text-heading rounded ${
                          col.align === 'right' ? 'flex-row-reverse' : ''
                        }`}
                      >
                        <span>{col.label}</span>
                        {sortKey === col.key ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-45" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                ))}
                {rowActions && rowActions.length > 0 && (
                  <th scope="col" className="px-3 py-3 text-right w-12">
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle bg-surface">
              {paged.map((row, idx) => (
                <motion.tr
                  key={row.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: motionTokens.duration.base,
                    delay: Math.min(idx * motionTokens.stagger.row, 0.2),
                    ease: motionTokens.ease.out,
                  }}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`hover:bg-primary-soft/60 ${
                    onRowClick ? 'cursor-pointer' : ''
                  } ${flashedIds.has(row.id) ? 'animate-row-flash' : ''}`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 align-middle text-body ${
                        col.align === 'right' ? 'text-right tabular-nums' : 'text-left'
                      }`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                  {rowActions && rowActions.length > 0 && (
                    <td className="px-3 py-2 text-right align-middle">
                      <RowActionsMenu row={row} actions={rowActions} />
                    </td>
                  )}
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="px-4 py-3 border-t border-border-subtle bg-canvas/70 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span className="tabular-nums">
            Showing{' '}
            <span className="font-semibold text-heading">
              {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)}
            </span>{' '}
            of <span className="font-semibold text-heading">{filtered.length}</span>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center justify-center p-1.5 rounded-lg bg-surface border border-border-subtle text-body hover:bg-primary-soft hover:text-heading disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="px-2 tabular-nums font-semibold text-heading">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center justify-center p-1.5 rounded-lg bg-surface border border-border-subtle text-body hover:bg-primary-soft hover:text-heading disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
