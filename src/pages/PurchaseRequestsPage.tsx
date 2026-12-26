import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileEdit,
  FileText,
  Layers,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import { DataTable, type RowAction } from '../components/DataTable.tsx';
import { FormField, FormSection, formInputClass, formInputErrorClass } from '../components/FormSection.tsx';
import { Modal } from '../components/Modal.tsx';
import { PageLayout } from '../components/PageLayout.tsx';
import { StatTile } from '../components/StatTile.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useErpData } from '../contexts/ErpDataContext.tsx';
import { useToast } from '../contexts/ToastContext.tsx';
import {
  cancelPurchaseRequest,
  createOrUpdatePurchaseRequest,
  listSubcollection,
} from '../services/erpService.ts';
import type { LineItem, PurchaseRequest } from '../types/erp.ts';
import {
  computeApprovalSequence,
  formatCurrency,
  formatDisplayDate,
  generateDocNumber,
} from '../utils/business.ts';

const emptyLine = (): LineItem => ({
  productId: '',
  itemName: '',
  description: '',
  quantity: 1,
  unitPrice: 0,
});

type DetailTab = 'details' | 'items' | 'linked' | 'timeline';

function PrStageStepper({ pr }: { pr: PurchaseRequest }) {
  const isRejected = pr.status === 'Rejected';
  const isCancelled = pr.status === 'Cancelled';
  const isReturned = pr.status === 'Returned for Modification';
  const isApproved = pr.status === 'Approved';
  const isPending = pr.status === 'Pending';
  const isDraft = pr.status === 'Draft';

  const steps = [
    {
      label: 'Draft Created',
      state: isDraft ? 'current' : 'completed',
    },
    {
      label: 'Submitted',
      state: isDraft ? 'pending' : 'completed',
    },
    {
      label: 'Approval Review',
      state: isRejected || isCancelled
        ? 'failed'
        : isReturned
        ? 'delayed'
        : isPending
        ? 'current'
        : isApproved
        ? 'completed'
        : 'pending',
    },
    {
      label: 'Approved',
      state: isApproved ? 'completed' : isRejected || isCancelled ? 'failed' : 'pending',
    },
  ] as const;

  const badgeStyles: Record<string, string> = {
    completed: 'bg-status-green-bg border-status-green-text text-status-green-text',
    current: 'bg-primary border-primary text-white',
    delayed: 'bg-status-amber-bg border-status-amber-text text-status-amber-text',
    failed: 'bg-status-red-bg border-status-red-text text-status-red-text',
    pending: 'bg-white border-border-strong text-muted',
  };

  return (
    <div className="bg-white border border-border-subtle rounded-xl p-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {steps.map((step, idx) => (
          <div key={step.label} className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${badgeStyles[step.state]}`}
              aria-hidden="true"
            >
              {idx + 1}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-heading truncate">{step.label}</div>
              <div className="text-[11px] text-muted capitalize">{step.state}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PurchaseRequestsPage({
  initialFilter,
  autoOpenNew,
  onAutoOpenHandled,
}: {
  initialFilter?: string;
  autoOpenNew?: boolean;
  onAutoOpenHandled?: () => void;
} = {}) {
  const { profile, settings } = useAuth();
  const {
    purchaseRequests,
    purchaseOrders,
    departments,
    products,
    approvals,
    loading,
    refreshAll,
  } = useErpData();
  const { toast, confirm } = useToast();

  const [activeFilter, setActiveFilter] = useState(initialFilter || 'all');
  const [deptFilter, setDeptFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [viewing, setViewing] = useState<PurchaseRequest | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('details');
  const [viewItems, setViewItems] = useState<LineItem[]>([]);
  const [editing, setEditing] = useState<PurchaseRequest | null>(null);
  const [saving, setSaving] = useState(false);

  const [departmentId, setDepartmentId] = useState('');
  const [requiredDate, setRequiredDate] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [justification, setJustification] = useState('');
  const [items, setItems] = useState<LineItem[]>([emptyLine()]);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    setActiveFilter(initialFilter || 'all');
  }, [initialFilter]);

  const openNew = () => {
    setEditing(null);
    setDepartmentId(profile?.departmentId || departments[0]?.id || '');
    setRequiredDate(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
    setJustification('');
    setItems([emptyLine()]);
    setFormErrors({});
    setIsDirty(false);
    setModalOpen(true);
  };

  useEffect(() => {
    if (autoOpenNew) {
      setEditing(null);
      setDepartmentId(profile?.departmentId || departments[0]?.id || '');
      setRequiredDate(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
      setJustification('');
      setItems([emptyLine()]);
      setFormErrors({});
      setIsDirty(false);
      setModalOpen(true);
      onAutoOpenHandled?.();
    }
  }, [autoOpenNew, profile?.departmentId, departments, onAutoOpenHandled]);

  const closeFormModal = async () => {
    if (isDirty && !saving) {
      const ok = await confirm({
        title: 'Discard unsaved changes?',
        message: 'You have unsaved changes in this purchase request. Closing will discard them.',
        confirmLabel: 'Discard changes',
        destructive: true,
      });
      if (!ok) return;
    }
    setModalOpen(false);
    setIsDirty(false);
    setFormErrors({});
  };

  const openEdit = async (pr: PurchaseRequest) => {
    const existingItems = await listSubcollection<LineItem & { id: string }>(
      'purchase_requests',
      pr.id,
      'items'
    );
    setEditing(pr);
    setDepartmentId(pr.departmentId);
    setRequiredDate(pr.requiredDate);
    setJustification(pr.justification);
    setItems(existingItems.length > 0 ? existingItems : [emptyLine()]);
    setFormErrors({});
    setIsDirty(false);
    setModalOpen(true);
  };

  const openDetail = async (pr: PurchaseRequest) => {
    setViewing(pr);
    setDetailTab('details');
    try {
      const sub = await listSubcollection<LineItem & { id: string }>(
        'purchase_requests',
        pr.id,
        'items'
      );
      setViewItems(sub);
    } catch {
      setViewItems([]);
    }
  };

  const selectProduct = (idx: number, prodId: string) => {
    const prod = products.find((p) => p.id === prodId);
    setIsDirty(true);
    setItems((prev) =>
      prev.map((it, i) =>
        i === idx
          ? {
              ...it,
              productId: prodId,
              itemName: prod?.name || it.itemName,
              description: prod?.description || it.description,
              unitPrice: prod?.estimatedUnitPrice ?? it.unitPrice,
            }
          : it
      )
    );
  };

  const totalEstimate = items.reduce(
    (sum, it) => sum + Number(it.quantity ?? 0) * Number(it.unitPrice ?? 0),
    0
  );
  const predictedChain = computeApprovalSequence(totalEstimate, settings);

  const handleSave = async (submitNow: boolean) => {
    if (!profile) return;
    const errors: Record<string, string> = {};
    if (!departmentId) {
      errors.departmentId = 'Create and select a department before saving.';
    }
    if (!requiredDate) {
      errors.requiredDate = 'Select a required delivery date.';
    }
    const cleanItems = items.filter((it) => it.itemName.trim() && Number(it.quantity) > 0);
    if (cleanItems.length === 0) {
      errors.items = 'Add at least one line item with a name and positive quantity.';
    }
    if (submitNow && !justification.trim()) {
      errors.justification = 'Provide a business justification before submitting for approval.';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast.error('Please fix the highlighted fields before continuing.');
      return;
    }

    setFormErrors({});
    const dept = departments.find((d) => d.id === departmentId);
    const prNumber = editing?.prNumber || generateDocNumber('PR', purchaseRequests.length);
    const sequence = computeApprovalSequence(totalEstimate, settings);

    setSaving(true);
    try {
      await createOrUpdatePurchaseRequest(
        profile,
        {
          prNumber,
          employeeName: profile.displayName,
          employeeUid: editing?.employeeUid || profile.uid,
          departmentId,
          departmentName: dept?.name || '',
          totalAmount: totalEstimate,
          currency: settings.currency,
          requiredDate,
          justification: justification.trim(),
          itemCount: cleanItems.length,
          status: submitNow ? 'Pending' : 'Draft',
          requiredSequence: sequence,
          approvalStepIndex: 0,
          currentApproverRole: submitNow ? sequence[0] : '',
          submittedAt: submitNow ? new Date().toISOString().slice(0, 10) : undefined,
        },
        cleanItems,
        editing?.id
      );
      await refreshAll();
      toast.success(
        submitNow ? `${prNumber} submitted for approval.` : `${prNumber} saved as draft.`
      );
      setIsDirty(false);
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save purchase request.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (pr: PurchaseRequest) => {
    if (!profile) return;
    const ok = await confirm({
      title: 'Cancel Purchase Request',
      message: `Cancel ${pr.prNumber}? This action cannot be undone.`,
      confirmLabel: 'Cancel Request',
      destructive: true,
    });
    if (!ok) return;
    try {
      await cancelPurchaseRequest(profile, pr);
      await refreshAll();
      setViewing(null);
      toast.success(`${pr.prNumber} cancelled.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to cancel PR.');
    }
  };

  // Apply extra filters (Department, Required date range) before passing into DataTable
  const extraFilteredRows = useMemo(() => {
    return purchaseRequests.filter((pr) => {
      if (deptFilter && pr.departmentId !== deptFilter) return false;
      if (dateFrom && pr.requiredDate < dateFrom) return false;
      if (dateTo && pr.requiredDate > dateTo) return false;
      return true;
    });
  }, [purchaseRequests, deptFilter, dateFrom, dateTo]);

  const extraFilterCount = [deptFilter, dateFrom, dateTo].filter(Boolean).length;

  const counts = useMemo(() => {
    return {
      total: purchaseRequests.length,
      draft: purchaseRequests.filter((p) => p.status === 'Draft').length,
      pending: purchaseRequests.filter((p) => p.status === 'Pending').length,
      approved: purchaseRequests.filter((p) => p.status === 'Approved').length,
      rejected: purchaseRequests.filter((p) => p.status === 'Rejected').length,
    };
  }, [purchaseRequests]);

  const rowActions: RowAction<PurchaseRequest>[] = [
    {
      label: 'View details',
      onClick: (r) => void openDetail(r),
    },
    {
      label: 'Edit & submit',
      onClick: (r) => void openEdit(r),
      hidden: (r) =>
        !(
          (r.status === 'Draft' || r.status === 'Returned for Modification') &&
          (r.employeeUid === profile?.uid || profile?.role === 'Admin')
        ),
    },
    {
      label: 'Cancel request',
      destructive: true,
      onClick: (r) => void handleCancel(r),
      hidden: (r) =>
        !(
          ['Draft', 'Pending', 'Returned for Modification'].includes(r.status) &&
          (r.employeeUid === profile?.uid || profile?.role === 'Admin')
        ),
    },
  ];

  const linkedPos = viewing ? purchaseOrders.filter((po) => po.prId === viewing.id) : [];
  const prApprovals = viewing ? approvals.filter((a) => a.prId === viewing.id) : [];

  return (
    <PageLayout
      hero={{
        title: 'Purchase Requests',
        description:
          'Create multi-line purchase requisitions with automatic approval routing based on INR thresholds.',
        illustration: 'purchase-requests',
        primaryAction: {
          label: 'New Purchase Request',
          icon: Plus,
          onClick: openNew,
        },
      }}
      tilesColumnsClass="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4"
      tiles={
        <>
          <StatTile
            label="Total Requests"
            value={counts.total > 0 ? counts.total : 0}
            hint="All requisitions"
            tone="teal"
            icon={FileText}
            active={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
          />
          <StatTile
            label="Draft"
            value={counts.draft}
            hint="Not yet submitted"
            tone="grey"
            icon={FileEdit}
            active={activeFilter === 'Draft'}
            onClick={() => setActiveFilter('Draft')}
          />
          <StatTile
            label="Pending"
            value={counts.pending}
            hint="Awaiting approval"
            tone="amber"
            icon={Clock}
            active={activeFilter === 'Pending'}
            onClick={() => setActiveFilter('Pending')}
          />
          <StatTile
            label="Approved"
            value={counts.approved}
            hint="Ready for PO"
            tone="green"
            icon={CheckCircle2}
            active={activeFilter === 'Approved'}
            onClick={() => setActiveFilter('Approved')}
          />
          <StatTile
            label="Rejected"
            value={counts.rejected}
            hint="Declined requests"
            tone="red"
            icon={XCircle}
            alert={counts.rejected > 0}
            active={activeFilter === 'Rejected'}
            onClick={() => setActiveFilter('Rejected')}
          />
        </>
      }
    >

      {/* 3. Filter Card + Table + 4. Matching Empty State */}
      <DataTable
        rows={extraFilteredRows}
        loading={loading}
        searchPlaceholder="Search PR ID, employee, department..."
        searchKeys={(r) =>
          `${r.prNumber} ${r.employeeName} ${r.departmentName ?? ''} ${r.justification}`
        }
        filterOptions={[
          { label: 'Draft', value: 'Draft' },
          { label: 'Pending', value: 'Pending' },
          { label: 'Approved', value: 'Approved' },
          { label: 'Returned', value: 'Returned for Modification' },
          { label: 'Rejected', value: 'Rejected' },
        ]}
        filterFn={(r, f) => r.status === f}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        moreFiltersActiveCount={extraFilterCount}
        onClearMoreFilters={() => {
          setDeptFilter('');
          setDateFrom('');
          setDateTo('');
        }}
        moreFiltersContent={
          <>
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
            <label className="block text-xs">
              <span className="font-medium text-body">Required from</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="mt-1 block px-2.5 py-1.5 text-xs bg-white border border-border-strong rounded-lg"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-body">Required to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="mt-1 block px-2.5 py-1.5 text-xs bg-white border border-border-strong rounded-lg"
              />
            </label>
          </>
        }
        emptyIllustration="purchase-requests"
        emptyTitle="No purchase requests yet"
        emptyDescription="Submit your first purchase request to start the Procure-to-Pay workflow."
        emptyActionLabel="New Purchase Request"
        onEmptyAction={openNew}
        onRowClick={(r) => void openDetail(r)}
        rowActions={rowActions}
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
            key: 'items',
            label: 'Items',
            align: 'right',
            render: (r) => <span className="font-mono text-xs">{r.itemCount ?? 0}</span>,
          },
          {
            key: 'total',
            label: 'Estimated Total',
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
            key: 'reqDate',
            label: 'Required Date',
            sortable: true,
            sortValue: (r) => r.requiredDate,
            render: (r) => (
              <span className="font-mono text-xs text-muted">
                {formatDisplayDate(r.requiredDate)}
              </span>
            ),
          },
          {
            key: 'status',
            label: 'Status',
            render: (r) => <StatusBadge status={r.status} />,
          },
          {
            key: 'stage',
            label: 'Awaiting',
            render: (r) => (
              <span className="text-xs text-muted">{r.currentApproverRole || '—'}</span>
            ),
          },
        ]}
      />

      {/* Create / Edit Modal with sectioned cards, inline errors, live totals, Save as draft */}
      <Modal
        open={modalOpen}
        title={editing ? `Edit ${editing.prNumber}` : 'New Purchase Request'}
        subtitle="Multi-line requisition. Estimated total determines the required approval chain."
        onClose={() => void closeFormModal()}
        maxWidth="max-w-3xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => void closeFormModal()}
              className="px-4 py-2 text-sm font-medium text-body bg-white border border-border-strong rounded-lg hover:bg-primary-soft transition-colors"
            >
              Close
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(false)}
              className="px-4 py-2 text-sm font-medium text-heading bg-white border border-border-strong rounded-lg hover:bg-primary-soft disabled:opacity-60 transition-colors"
            >
              Save as draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(true)}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg disabled:opacity-60 transition-colors"
            >
              {saving ? 'Submitting...' : 'Submit for Approval'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <FormSection
            title="Requisition Details"
            description="Choose the requesting department, target delivery date, and justification."
            icon={FileText}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                label="Department"
                htmlFor="pr-dept"
                required
                error={formErrors.departmentId}
              >
                <select
                  id="pr-dept"
                  className={`${formInputClass} ${formErrors.departmentId ? formInputErrorClass : ''}`}
                  value={departmentId}
                  onChange={(e) => {
                    setDepartmentId(e.target.value);
                    setIsDirty(true);
                    setFormErrors((prev) => ({ ...prev, departmentId: '' }));
                  }}
                >
                  <option value="">Select department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                label="Required Date"
                htmlFor="pr-req-date"
                required
                error={formErrors.requiredDate}
              >
                <input
                  id="pr-req-date"
                  type="date"
                  className={`${formInputClass} ${formErrors.requiredDate ? formInputErrorClass : ''}`}
                  value={requiredDate}
                  onChange={(e) => {
                    setRequiredDate(e.target.value);
                    setIsDirty(true);
                    setFormErrors((prev) => ({ ...prev, requiredDate: '' }));
                  }}
                />
              </FormField>

              <FormField
                label="Business Justification"
                htmlFor="pr-justification"
                required
                error={formErrors.justification}
                className="md:col-span-2"
              >
                <textarea
                  id="pr-justification"
                  className={`${formInputClass} ${formErrors.justification ? formInputErrorClass : ''}`}
                  rows={2}
                  value={justification}
                  onChange={(e) => {
                    setJustification(e.target.value);
                    setIsDirty(true);
                    setFormErrors((prev) => ({ ...prev, justification: '' }));
                  }}
                  placeholder="Explain why this purchase is needed and the expected operational benefit."
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection
            title="Line Items"
            description="Select from your product catalog or enter custom items."
            icon={Layers}
            rightSlot={
              <button
                type="button"
                onClick={() => {
                  setItems((p) => [...p, emptyLine()]);
                  setIsDirty(true);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-hover whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add line item
              </button>
            }
          >
            <div className="space-y-2.5">
              {formErrors.items && (
                <div
                  role="alert"
                  className="flex items-center gap-2 text-xs text-status-red-text bg-status-red-bg border border-status-red-border rounded-lg px-3 py-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{formErrors.items}</span>
                </div>
              )}

              {items.map((it, idx) => {
                const lineSubtotal = Number(it.quantity ?? 0) * Number(it.unitPrice ?? 0);
                return (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2.5 items-center border border-border-subtle bg-surface-subtle rounded-lg p-2.5"
                  >
                    <div className="col-span-12 sm:col-span-3">
                      <select
                        aria-label={`Product for line ${idx + 1}`}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-border-strong rounded-lg"
                        value={it.productId || ''}
                        onChange={(e) => selectProduct(idx, e.target.value)}
                      >
                        <option value="">Custom item</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.sku} - {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-12 sm:col-span-3">
                      <input
                        aria-label={`Item name for line ${idx + 1}`}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-border-strong rounded-lg"
                        placeholder="Item name *"
                        value={it.itemName}
                        onChange={(e) => {
                          setIsDirty(true);
                          setFormErrors((prev) => ({ ...prev, items: '' }));
                          setItems((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, itemName: e.target.value } : x))
                          );
                        }}
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-2">
                      <input
                        aria-label={`Quantity for line ${idx + 1}`}
                        type="number"
                        min="1"
                        step="1"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-border-strong rounded-lg font-mono text-right"
                        placeholder="Qty"
                        value={it.quantity ?? 1}
                        onChange={(e) => {
                          setIsDirty(true);
                          setItems((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, quantity: Number(e.target.value) } : x
                            )
                          );
                        }}
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-2">
                      <input
                        aria-label={`Unit price for line ${idx + 1}`}
                        type="number"
                        min="0"
                        step="0.01"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-border-strong rounded-lg font-mono text-right"
                        placeholder="Unit price"
                        value={it.unitPrice ?? 0}
                        onChange={(e) => {
                          setIsDirty(true);
                          setItems((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, unitPrice: Number(e.target.value) } : x
                            )
                          );
                        }}
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-1 text-right font-mono text-[11px] font-semibold text-heading tabular-nums truncate">
                      {formatCurrency(lineSubtotal, settings.currency)}
                    </div>
                    <div className="col-span-1 text-right">
                      {items.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Remove line item ${idx + 1}`}
                          onClick={() => {
                            setIsDirty(true);
                            setItems((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          className="p-1 text-muted hover:text-status-red-text rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              <div className="mt-3 bg-primary-soft border border-border-strong rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-body">Approval routing: </span>
                  <span className="font-semibold text-heading">{predictedChain.join(' → ')}</span>
                </div>
                <div className="text-sm font-bold text-heading font-mono tabular-nums">
                  Total: {formatCurrency(totalEstimate, settings.currency)}
                </div>
              </div>
            </div>
          </FormSection>
        </div>
      </Modal>

      {/* Detail Modal: header + stage stepper + tabs (Details, Line items, Linked records, Timeline) */}
      <Modal
        open={Boolean(viewing)}
        title={viewing ? viewing.prNumber : ''}
        subtitle={
          viewing ? `${viewing.departmentName || '—'} · Requested by ${viewing.employeeName}` : ''
        }
        onClose={() => setViewing(null)}
        maxWidth="max-w-3xl"
        footer={
          viewing ? (
            <>
              {(viewing.status === 'Draft' || viewing.status === 'Returned for Modification') &&
                (viewing.employeeUid === profile?.uid || profile?.role === 'Admin') && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewing;
                      setViewing(null);
                      void openEdit(target);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors"
                  >
                    Edit & Submit
                  </button>
                )}
              {['Draft', 'Pending', 'Returned for Modification'].includes(viewing.status) &&
                (viewing.employeeUid === profile?.uid || profile?.role === 'Admin') && (
                  <button
                    type="button"
                    onClick={() => void handleCancel(viewing)}
                    className="px-4 py-2 text-xs font-semibold text-status-red-text bg-status-red-bg border border-status-red-border hover:opacity-90 rounded-lg transition-colors"
                  >
                    Cancel Request
                  </button>
                )}
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="px-4 py-2 text-xs font-medium text-body bg-white border border-border-strong rounded-lg hover:bg-primary-soft transition-colors"
              >
                Close
              </button>
            </>
          ) : undefined
        }
      >
        {viewing && (
          <div className="space-y-4 text-sm">
            {/* Summary row */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-border-subtle rounded-xl px-4 py-3">
              <div className="flex items-center gap-2.5">
                <StatusBadge status={viewing.status} size="md" />
                {viewing.currentApproverRole && (
                  <span className="text-xs text-muted">
                    Awaiting <strong className="text-heading">{viewing.currentApproverRole}</strong>
                  </span>
                )}
              </div>
              <div className="font-mono text-base font-bold text-heading tabular-nums">
                {formatCurrency(viewing.totalAmount, viewing.currency)}
              </div>
            </div>

            {/* Stage stepper */}
            <PrStageStepper pr={viewing} />

            {/* Tabs */}
            <div
              role="tablist"
              aria-label="Purchase request details"
              className="flex items-center gap-1 border-b border-border-subtle"
            >
              {(
                [
                  { id: 'details', label: 'Details' },
                  { id: 'items', label: `Line items (${viewItems.length})` },
                  { id: 'linked', label: `Linked records (${linkedPos.length})` },
                  { id: 'timeline', label: `Timeline (${prApprovals.length})` },
                ] as const
              ).map((t) => {
                const active = detailTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setDetailTab(t.id)}
                    className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap -mb-px ${
                      active
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted hover:text-heading'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {detailTab === 'details' && (
              <div className="bg-white border border-border-subtle rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-muted font-medium">Required Date</div>
                  <div className="font-mono text-heading font-semibold mt-0.5">
                    {formatDisplayDate(viewing.requiredDate)}
                  </div>
                </div>
                <div>
                  <div className="text-muted font-medium">Approval Chain</div>
                  <div className="text-heading font-semibold mt-0.5">
                    {(viewing.requiredSequence ?? ['Manager']).join(' → ')}
                  </div>
                </div>
                <div>
                  <div className="text-muted font-medium">Department</div>
                  <div className="text-heading mt-0.5">{viewing.departmentName || '—'}</div>
                </div>
                <div>
                  <div className="text-muted font-medium">Requester</div>
                  <div className="text-heading mt-0.5">{viewing.employeeName}</div>
                </div>
                <div className="sm:col-span-2">
                  <div className="text-muted font-medium">Business Justification</div>
                  <div className="text-body mt-1 leading-relaxed">
                    {viewing.justification || '—'}
                  </div>
                </div>
              </div>
            )}

            {detailTab === 'items' && (
              <div className="bg-white border border-border-subtle rounded-xl overflow-hidden">
                {viewItems.length === 0 ? (
                  <p className="p-6 text-xs text-center text-muted">
                    No line items found for this purchase request.
                  </p>
                ) : (
                  <table className="w-full text-xs">
                    <thead className="bg-surface-subtle border-b border-border-subtle text-muted">
                      <tr>
                        <th className="px-4 py-2.5 text-left font-semibold">Item</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Qty</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Unit Price</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Line Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {viewItems.map((it, i) => (
                        <tr key={i}>
                          <td className="px-4 py-2.5 font-medium text-heading">{it.itemName}</td>
                          <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                            {it.quantity}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                            {formatCurrency(Number(it.unitPrice ?? 0), viewing.currency)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-heading">
                            {formatCurrency(
                              Number(it.lineTotal ?? Number(it.quantity ?? 0) * Number(it.unitPrice ?? 0)),
                              viewing.currency
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {detailTab === 'linked' && (
              <div className="bg-white border border-border-subtle rounded-xl p-4">
                {linkedPos.length === 0 ? (
                  <p className="py-4 text-xs text-center text-muted">
                    No purchase orders linked to this request yet.
                  </p>
                ) : (
                  <div className="divide-y divide-border-subtle">
                    {linkedPos.map((po) => (
                      <div key={po.id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-mono font-semibold text-primary">{po.poNumber}</div>
                          <div className="text-muted">{po.vendorName}</div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-semibold tabular-nums">
                            {formatCurrency(po.totalAmount, po.currency)}
                          </span>
                          <StatusBadge status={po.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {detailTab === 'timeline' && (
              <div className="bg-white border border-border-subtle rounded-xl p-4">
                {prApprovals.length === 0 ? (
                  <p className="py-4 text-xs text-center text-muted">
                    No approval actions recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {prApprovals.map((a) => (
                      <div
                        key={a.id}
                        className="border border-border-subtle rounded-lg p-3 text-xs bg-surface-subtle"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-heading">
                            {a.approverName} · {a.requiredRole}
                          </span>
                          <StatusBadge status={a.action} />
                        </div>
                        {a.reason && <p className="mt-1.5 text-body">{a.reason}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </PageLayout>
  );
}
