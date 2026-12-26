import React from 'react';
import { BarChart3 } from 'lucide-react';
import { PageIllustration, type IllustrationKey } from './PageIllustrations.tsx';

export interface ChartLegendItem {
  label: string;
  color: string;
}

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  units?: string;
  legend?: ChartLegendItem[];
  summary?: string;
  hasData: boolean;
  emptyTitle?: string;
  emptyHint: string;
  emptyIllustration?: IllustrationKey;
  heightClass?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

export function ChartCard({
  title,
  subtitle,
  units,
  legend,
  summary,
  hasData,
  emptyTitle = 'No chart data yet',
  emptyHint,
  emptyIllustration,
  heightClass = 'h-60',
  headerRight,
  children,
}: ChartCardProps) {
  return (
    <div className="card-surface card-hover-lift p-5 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <h3 className="text-sm font-semibold text-heading">{title}</h3>
            {units && <span className="text-[11px] text-muted font-medium">({units})</span>}
          </div>
          {subtitle && <p className="text-xs text-muted mt-0.5 leading-relaxed">{subtitle}</p>}
        </div>
        {headerRight}
      </div>

      {hasData && legend && legend.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-3 text-xs text-body">
          {legend.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                className="w-2.5 h-2.5 rounded-xs shrink-0"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      )}

      {hasData ? (
        <div className={`${heightClass} w-full min-w-0`}>{children}</div>
      ) : (
        <div className="py-6 px-4 flex flex-col items-center justify-center text-center rounded-lg border border-dashed border-border-strong bg-canvas/80">
          {emptyIllustration ? (
            <div className="animate-float-slow">
              <PageIllustration name={emptyIllustration} className="w-24 h-16 mb-2" />
            </div>
          ) : (
            <div className="w-9 h-9 rounded-lg bg-primary-soft border border-border-strong text-primary flex items-center justify-center mb-2">
              <BarChart3 className="w-4 h-4" aria-hidden="true" />
            </div>
          )}
          <p className="text-xs font-semibold text-heading">{emptyTitle}</p>
          <p className="mt-1 text-xs text-muted max-w-xs leading-relaxed">{emptyHint}</p>
        </div>
      )}

      {hasData && summary && (
        <p className="mt-3 pt-3 border-t border-border-subtle text-xs text-body leading-relaxed">
          {summary}
        </p>
      )}
    </div>
  );
}
