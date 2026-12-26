import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  IndianRupee,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { DataTable, type RowAction } from '../components/DataTable.tsx';
import {
  FormField,
  FormSection,
  formInputClass,
  formInputErrorClass,
} from '../components/FormSection.tsx';
import { Modal } from '../components/Modal.tsx';
import { PageLayout } from '../components/PageLayout.tsx';
import { StatTile } from '../components/StatTile.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useErpData } from '../contexts/ErpDataContext.tsx';
import { useToast } from '../contexts/ToastContext.tsx';
import { submitApprovalDecision } from '../services/erpService.ts';
import type { PurchaseRequest } from '../types/erp.ts';
import { formatCurrency, formatDisplayDate, toIsoDate } from '../utils/business.ts';

type ViewTab = 'queue' | 'history';

export function ApprovalsPage() {
  const { profile, settings } = useAuth();
  const { purchaseRequests, approvals, departments, loading, refreshAll } = useErpData();
  const { toast, confirm } = useToast();

  const [tab, setTab] = useState<ViewTab>('queue');
  const [deptFilter, setDeptFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [historyFilter, setHistoryFilter] = useState('all');

  const [selected, setSelected] = useState<PurchaseRequest | null>(null);
  const [action, setAction] = useState<'Approved' | 'Rejected' | 'Returned for Modification'>('Approved');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const pendingQueue = useMemo(() => {
    return purchaseRequests.filter((pr) => {
      if (pr.status !== 'Pending') return false;
      if (deptFilter && pr.departmentId !== deptFilter) return false;
      if (profile?.role === 'Admin') return true;
      return !pr.currentApproverRole || pr.currentApproverRole === profile?.role;
    });
  }, [purchaseRequests, profile, deptFilter]);

  const highValueCount = useMemo(
    () => pendingQueue.filter((pr) => pr.totalAmount >= settings.tier1MaxAmount).length,
    [pendingQueue, settings.tier1MaxAmount]
  );

  const approvedCount = useMemo(
    () => approvals.filter((a) => a.action === 'Approved').length,
    [approvals]
  );

  const returnedOrRejectedCount = useMemo(
    () => approvals.filter((a) => a.action === 'Rejected' || a.action === 'Returned for Modification').length,
    [approvals]
  );

  const openReview = (pr: PurchaseRequest) => {
    setSelected(pr);
    setAction('Approved');
    setReason('');
    setReasonError('');
  };

  const handleDecision = async () => {
    if (!profile || !selected) return;
    if (!reason.trim()) {
      setReasonError('Please enter a mandatory approval/rejection reason.');
      toast.error('Please enter a mandatory approval/rejection reason.');
      return;
    }

    if (action === 'Rejected' || action === 'Returned for Modification') {
      const ok = await confirm({
        title: action === 'Rejected' ? 'Reject Purchase Request' : 'Return Purchase Request',
        message: `${action === 'Rejected' ? 'Reject' : 'Return'} ${selected.prNumber} (${formatCurrency(selected.totalAmount, selected.currency)})? This decision will be logged immutably.`,
        confirmLabel: action === 'Rejected' ? 'Confirm Reject' : 'Confirm Return',
        destructive: action === 'Rejected',
      });
      if (!ok) return;
    }

    setSubmitting(true);
    try {
      await submitApprovalDecision(profile, selected, action, reason.trim(), settings.slaApprovalDays);
      await refreshAll();
      toast.success(`${selected.prNumber}: ${action}.`);
      setSelected(null);
      setReason('');
      setReasonError('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Approval action failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const queueActions: RowAction<PurchaseRequest>[] = [
    {
      label: 'Review & decide',
      onClick: (r) => openReview(r),
      hidden: (r) => r.employeeUid === profile?.uid,
    },
  ];

  const queueFilterCount = deptFilter ? 1 : 0;

  return (
    <PageLayout
      hero={{
        title: 'Approvals',
        description:
          'Review pending purchase requests for your role. Self-approval is blocked and every decision is recorded immutably.',
        illustration: 'approvals',
        meta: (
          <StatusBadge
            status={pendingQueue.length > 0 ? 'Pending' : 'Approved'}
            label={pendingQueue.length > 0 ? `${pendingQueue.length} pending` : 'All caught up'}
          />
        ),
      }}
      tiles={
        <>
          <StatTile
            label="Pending Queue"
            value={pendingQueue.length}
            hint="Awaiting your review"
            tone="amber"
            icon={Clock}
            alert={pendingQueue.length > 0}
            active={tab === 'queue' && roleFilter === 'all'}
            onClick={() => {
              setTab('queue');
              setRoleFilter('all');
            }}
          />
          <StatTile
            label="High Value Pending"
            value={highValueCount}
            hint={`Above ${formatCurrency(settings.tier1MaxAmount, settings.currency)}`}
            tone="red"
            icon={IndianRupee}
            onClick={() => setTab('queue')}
          />
          <StatTile
            label="Approved Decisions"
            value={approvedCount}
            hint="Logged approvals"
            tone="green"
            icon={CheckCircle2}
            active={tab === 'history' && historyFilter === 'Approved'}
            onClick={() => {
              setTab('history');
              setHistoryFilter('Approved');
            }}
          />
          <StatTile
            label="Returned / Rejected"
            value={returnedOrRejectedCount}
            hint="Declined or sent back"
            tone="warm"
            icon={RotateCcw}
            active={tab === 'history' && historyFilter === 'Rejected'}
            onClick={() => {
              setTab('history');
              setHistoryFilter('Rejected');
            }}
          />
        </>
      }
    >
      {/* Switch between Pending Queue and Decision History */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Approval views"
          className="inline-flex items-center p-1 bg-white border border-border-subtle rounded-xl gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'queue'}
            onClick={() => setTab('queue')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              tab === 'queue'
                ? 'bg-primary text-white'
                : 'text-body hover:bg-canvas'
            }`}
          >
            Pending Queue ({pendingQueue.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'history'}
            onClick={() => setTab('history')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              tab === 'history'
                ? 'bg-primary text-white'
                : 'text-body hover:bg-canvas'
            }`}
          >
            Decision History ({approvals.length})
          </button>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs text-muted">
          <ShieldAlert className="w-3.5 h-3.5 text-accent-teal" aria-hidden="true" />
          Mandatory reason required for every decision
        </span>
      </div>

      {tab === 'queue' ? (
        <DataTable
          rows={pendingQueue}
          loading={loading}
          searchPlaceholder="Search PR number, requester, department..."
          searchKeys={(r) => `${r.prNumber} ${r.employeeName} ${r.departmentName ?? ''} ${r.justification}`}
          filterOptions={[
            { label: 'Manager', value: 'Manager' },
            { label: 'Finance Officer', value: 'Finance Officer' },
            { label: 'Admin', value: 'Admin' },
          ]}
          filterFn={(r, f) => (r.currentApproverRole || 'Manager') === f}
          activeFilter={roleFilter}
          onFilterChange={setRoleFilter}
          moreFiltersActiveCount={queueFilterCount}
          onClearMoreFilters={() => setDeptFilter('')}
          moreFiltersContent={
            <label className="block text-xs">
              <span className="font-medium text-body">Department</span>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="mt-1 block w-44 px-2.5 py-1.5 text-xs bg-white border border-border-strong rounded-lg"
              >
                <option value="">All departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
          }
          emptyIllustration="approvals"
          emptyTitle="No pending approvals"
          emptyDescription="Purchase requests awaiting your role's approval will appear here."
          rowActions={queueActions}
          columns={[
            {
              key: 'pr',
              label: 'PR Number',
              sortable: true,
              sortValue: (r) => r.prNumber,
              render: (r) => (
                <span className="font-mono text-xs font-semibold text-primary">{r.prNumber}</span>
              ),
            },
            {
              key: 'dept',
              label: 'Department',
              sortable: true,
              sortValue: (r) => r.departmentName ?? '',
              render: (r) => <span className="text-heading">{r.departmentName || '—'}</span>,
            },
            {
              key: 'emp',
              label: 'Requester',
              render: (r) => <span className="text-body">{r.employeeName}</span>,
            },
            {
              key: 'total',
              label: 'Total Amount',
              align: 'right',
              sortable: true,
              sortValue: (r) => r.totalAmount,
              render: (r) => (
                <span className="font-mono text-xs font-semibold text-heading">
                  {formatCurrency(r.totalAmount, r.currency)}
                </span>
              ),
            },
            {
              key: 'step',
              label: 'Required Role',
              render: (r) => (
                <span className="text-xs font-medium text-accent-teal">
                  {r.currentApproverRole || 'Manager'}
                </span>
              ),
            },
            {
              key: 'status',
              label: 'Status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'action',
              label: '',
              align: 'right',
              render: (r) =>
                r.employeeUid === profile?.uid ? (
                  <span className="text-xs text-muted">Self-approval blocked</span>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openReview(r);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors"
                  >
                    Review
                  </button>
                ),
            },
          ]}
        />
      ) : (
        <DataTable
          rows={approvals}
          loading={loading}
          searchPlaceholder="Search approval history..."
          searchKeys={(r) => `${r.prNumber} ${r.approverName} ${r.action} ${r.reason}`}
          filterOptions={[
            { label: 'Approved', value: 'Approved' },
            { label: 'Returned', value: 'Returned for Modification' },
            { label: 'Rejected', value: 'Rejected' },
          ]}
          filterFn={(r, f) => r.action === f}
          activeFilter={historyFilter}
          onFilterChange={setHistoryFilter}
          emptyIllustration="approvals"
          emptyTitle="No approval history yet"
          emptyDescription="Completed approval, return, and rejection decisions will appear here."
          columns={[
            {
              key: 'date',
              label: 'Date',
              sortable: true,
              sortValue: (r) => toIsoDate(r.createdAt),
              render: (r) => (
                <span className="font-mono text-xs text-muted">
                  {formatDisplayDate(r.createdAt)}
                </span>
              ),
            },
            {
              key: 'pr',
              label: 'PR Number',
              sortable: true,
              sortValue: (r) => r.prNumber,
              render: (r) => (
                <span className="font-mono text-xs font-semibold text-primary">{r.prNumber}</span>
              ),
            },
            {
              key: 'role',
              label: 'Step Role',
              render: (r) => <span className="text-body">{r.requiredRole}</span>,
            },
            {
              key: 'approver',
              label: 'Approver',
              render: (r) => <span className="text-heading font-medium">{r.approverName}</span>,
            },
            {
              key: 'action',
              label: 'Decision',
              render: (r) => <StatusBadge status={r.action} />,
            },
            {
              key: 'reason',
              label: 'Reason',
              render: (r) => <span className="text-xs text-muted">{r.reason}</span>,
            },
          ]}
        />
      )}

      <Modal
        open={Boolean(selected)}
        title={selected ? `Review ${selected.prNumber}` : ''}
        subtitle={
          selected
            ? `${selected.employeeName} · ${formatCurrency(selected.totalAmount, selected.currency)}`
            : ''
        }
        onClose={() => setSelected(null)}
        maxWidth="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="px-4 py-2 text-sm font-medium text-body bg-white border border-border-strong rounded-lg hover:bg-primary-soft transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleDecision()}
              disabled={submitting}
              className={`px-4 py-2 text-sm font-semibold text-white rounded-lg transition-colors disabled:opacity-60 ${
                action === 'Rejected'
                  ? 'bg-status-red-text hover:opacity-90'
                  : action === 'Returned for Modification'
                  ? 'bg-status-orange-text hover:opacity-90'
                  : 'bg-primary hover:bg-primary-hover'
              }`}
            >
              {submitting ? 'Recording...' : 'Record Decision'}
            </button>
          </>
        }
      >
        {selected && (
          <div className="space-y-4">
            <FormSection title="Request Summary" icon={ClipboardCheck}>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-muted font-medium">Department</dt>
                  <dd className="text-heading mt-0.5">{selected.departmentName || '—'}</dd>
                </div>
                <div>
                  <dt className="text-muted font-medium">Approval Chain</dt>
                  <dd className="text-heading font-medium mt-0.5">
                    {(selected.requiredSequence ?? ['Manager']).join(' → ')}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-muted font-medium">Business Justification</dt>
                  <dd className="text-body mt-0.5 leading-relaxed">{selected.justification || '—'}</dd>
                </div>
              </dl>
            </FormSection>

            <FormSection title="Your Decision" description="Select an action and document your reason for the audit trail.">
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { value: 'Approved', label: 'Approve', icon: CheckCircle2, activeCls: 'bg-status-green-bg text-status-green-text border-status-green-text' },
                      { value: 'Returned for Modification', label: 'Return', icon: RotateCcw, activeCls: 'bg-status-orange-bg text-status-orange-text border-status-orange-text' },
                      { value: 'Rejected', label: 'Reject', icon: XCircle, activeCls: 'bg-status-red-bg text-status-red-text border-status-red-text' },
                    ] as const
                  ).map((opt) => {
                    const OptIcon = opt.icon;
                    const active = action === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setAction(opt.value)}
                        aria-pressed={active}
                        className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                          active
                            ? opt.activeCls
                            : 'bg-white text-body border-border-strong hover:bg-primary-soft'
                        }`}
                      >
                        <OptIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                <FormField
                  label="Reason / Comments"
                  htmlFor="approval-reason"
                  required
                  error={reasonError}
                >
                  <textarea
                    id="approval-reason"
                    rows={3}
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value);
                      if (reasonError) setReasonError('');
                    }}
                    placeholder="Document your rationale for the audit trail..."
                    className={`${formInputClass} ${reasonError ? formInputErrorClass : ''}`}
                  />
                </FormField>
              </div>
            </FormSection>
          </div>
        )}
      </Modal>
    </PageLayout>
  );
}
