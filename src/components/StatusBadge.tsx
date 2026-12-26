import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Clock,
  FileText,
  XCircle,
} from 'lucide-react';
import { AnimatedTickIcon } from '../motion.tsx';

export type StatusTone =
  | 'grey'
  | 'amber'
  | 'green'
  | 'orange'
  | 'red'
  | 'teal'
  | 'warm';

export interface StatusBadgeProps {
  status: string;
  tone?: StatusTone;
  label?: string;
  size?: 'sm' | 'md';
  showIcon?: boolean;
  className?: string;
}

const TONE_STYLES: Record<StatusTone, { bg: string; text: string; border: string }> = {
  // Draft -> grey token
  grey: {
    bg: 'bg-status-grey-bg',
    text: 'text-status-grey-text',
    border: 'border-status-grey-border',
  },
  // Pending -> amber token
  amber: {
    bg: 'bg-status-amber-bg',
    text: 'text-status-amber-text',
    border: 'border-status-amber-border',
  },
  // Approved -> green token
  green: {
    bg: 'bg-status-green-bg',
    text: 'text-status-green-text',
    border: 'border-status-green-border',
  },
  // Returned -> soft orange token
  orange: {
    bg: 'bg-status-orange-bg',
    text: 'text-status-orange-text',
    border: 'border-status-orange-border',
  },
  // Rejected -> red token
  red: {
    bg: 'bg-status-red-bg',
    text: 'text-status-red-text',
    border: 'border-status-red-border',
  },
  // Active / In-progress informational -> Stormy Teal token
  teal: {
    bg: 'bg-status-teal-bg',
    text: 'text-status-teal-text',
    border: 'border-status-teal-border',
  },
  // Warm highlight / review -> Almond Silk with dark teal text
  warm: {
    bg: 'bg-status-warm-bg',
    text: 'text-status-warm-text',
    border: 'border-status-warm-border',
  },
};

const GREEN_STATUSES = new Set([
  'Approved',
  'Completed',
  'Verified',
  'Matched',
  'Paid',
  'Active',
  'Accepted',
  'Indexed',
  'Resolved',
  'On Time',
  'Success',
]);

const AMBER_STATUSES = new Set([
  'Pending',
  'Delayed',
  'Warning',
  'Acknowledged',
  'Partially Received',
  'Partially Accepted',
  'Pending Inspection',
  'Scheduled',
  'Open',
  'Due Soon',
  'Partial',
]);

const RETURNED_STATUSES = new Set([
  'Returned for Modification',
  'Returned',
]);

const TEAL_STATUSES = new Set([
  'Processing',
  'Current',
  'In Progress',
  'Created',
  'Issued',
  'Info',
  'Submitted',
  'In Review',
]);

const WARM_STATUSES = new Set(['Human Review Required', 'Human review required']);

const RED_STATUSES = new Set([
  'Rejected',
  'Mismatch',
  'Failed',
  'Blocked',
  'Critical',
  'Overdue',
  'Error',
  'High',
  'Duplicate',
]);

const GREY_STATUSES = new Set([
  'Draft',
  'Cancelled',
  'Inactive',
  'Archived',
  'Closed',
  'Pending Setup',
]);

export function resolveStatusTone(status: string): StatusTone {
  const s = (status || '').trim();
  if (GREEN_STATUSES.has(s)) return 'green';
  if (AMBER_STATUSES.has(s)) return 'amber';
  if (RETURNED_STATUSES.has(s)) return 'orange';
  if (TEAL_STATUSES.has(s)) return 'teal';
  if (WARM_STATUSES.has(s)) return 'warm';
  if (RED_STATUSES.has(s)) return 'red';
  if (GREY_STATUSES.has(s)) return 'grey';
  return 'grey';
}

function getStatusIcon(tone: StatusTone) {
  switch (tone) {
    case 'amber':
    case 'orange':
      return AlertTriangle;
    case 'teal':
    case 'warm':
      return Clock;
    case 'red':
      return XCircle;
    case 'grey':
    default:
      return AlertCircle;
  }
}

export function StatusBadge({
  status,
  tone,
  label,
  size = 'sm',
  showIcon = true,
  className = '',
}: StatusBadgeProps) {
  const displayLabel = label || status || 'Unknown';
  const resolvedTone = tone ?? resolveStatusTone(status);
  const styles = TONE_STYLES[resolvedTone];
  const sizing = size === 'md' ? 'px-2.5 py-1 text-xs gap-1.5' : 'px-2.5 py-0.5 text-[11px] gap-1';

  const prevStatusRef = useRef(displayLabel);
  const [pulseKey, setPulseKey] = useState(0);

  useEffect(() => {
    if (prevStatusRef.current !== displayLabel) {
      prevStatusRef.current = displayLabel;
      setPulseKey((k) => k + 1);
    }
  }, [displayLabel]);

  const isApproved = resolvedTone === 'green';
  const isRejected = resolvedTone === 'red' && pulseKey > 0;
  const Icon = displayLabel === 'Unknown' ? FileText : getStatusIcon(resolvedTone);

  return (
    <span
      key={pulseKey > 0 ? `${displayLabel}-${pulseKey}` : undefined}
      className={`inline-flex items-center font-medium rounded-full border whitespace-nowrap ${sizing} ${styles.bg} ${styles.text} ${styles.border} ${
        isRejected ? 'animate-shake-once' : pulseKey > 0 ? 'animate-badge-pulse' : ''
      } ${className}`}
    >
      {showIcon &&
        (isApproved ? (
          <AnimatedTickIcon className="w-3 h-3 shrink-0" />
        ) : (
          <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
        ))}
      <span>{displayLabel}</span>
    </span>
  );
}
