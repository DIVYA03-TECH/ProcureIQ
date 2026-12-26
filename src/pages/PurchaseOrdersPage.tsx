import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Plus,
  ShoppingCart,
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
import {
  createPurchaseOrderFromPr,
  listSubcollection,
  updatePoStatus,
} from '../services/erpService.ts';
import type { LineItem, PurchaseOrder } from '../types/erp.ts';
import {
  formatCurrency,
  formatDisplayDate,
  generateDocNumber,
  isOverdue,
} from '../utils/business.ts';

type DetailTab = 'details' | 'items' | 'linked' | 'timeline';

function PoStageStepper({ po }: { po: PurchaseOrder }) {
  const isCancelled = po.status === 'Cancelled';
  const order = ['Created', 'Issued', 'Partially Received', 'Received', 'Completed'];
  const currentIdx = order.indexOf(po.status);
  const late = isOverdue(po.expectedDeliveryDate, ['Completed', 'Cancelled', 'Received'].includes(po.status));

  const steps = [
    { label: 'Created', state: isCancelled ? 'failed' : currentIdx >= 0 ? (currentIdx === 0 ? 'current' : 'completed') : 'pending' },
    { label: 'Issued', state: isCancelled ? 'failed' : currentIdx >= 1 ? (currentIdx === 1 ? (late ? 'delayed' : 'current') : 'completed') : 'pending' },
    { label: 'Goods Received', state: isCancelled ? 'failed' : currentIdx >= 3 ? 'completed' : currentIdx === 2 ? (late ? 'delayed' : 'current') : 'pending' },
    { label: 'Completed', state: isCancelled ? 'failed' : currentIdx >= 4 ? 'completed' : 'pending' },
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

export function PurchaseOrdersPage({ initialFilter }: { initialFilter?: string } = {}) {
  const { profile, settings } = useAuth();
  const {
    purchaseOrders,
    purchaseRequests,
    vendors,
    departments,
    goodsReceipts,
    invoices,
    loading,
    refreshAll,
  } = useErpData();
  const { toast, confirm } = useToast();

  const [activeFilter, setActiveFilter] = useState(initialFilter || 'all');
  const [vendorFilter, setVendorFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [prId, setPrId] = useState('');
  const [vendorId, setVendorId] = useState('');
  const [orderDate, setOrderDate] = useState(new Date().toISOString().slice(0, 10));
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );
  const [deliveryTerms, setDeliveryTerms] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [viewing, setViewing] = useState<PurchaseOrder | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('details');
  const [viewItems, setViewItems] = useState<LineItem[]>([]);

  useEffect(() => {
    setActiveFilter(initialFilter || 'all');
  }, [initialFilter]);

  const canWrite = profile?.role === 'Admin' || profile?.role === 'Procurement Officer';

  const approvedPrs = useMemo(
    () => purchaseRequests.filter((p) => p.status === 'Approved' && !p.poId),
    [purchaseRequests]
  );

  const activeVendors = useMemo(
    () => vendors.filter((v) => v.status === 'Active'),
    [vendors]
  );

  const counts = useMemo(() => {
    const active = purchaseOrders.filter((p) => p.status !== 'Cancelled').length;
    const delayed = purchaseOrders.filter((p) =>
      isOverdue(p.expectedDeliveryDate, ['Completed', 'Cancelled', 'Received'].includes(p.status))
    ).length;
    const spend = purchaseOrders
      .filter((p) => p.status !== 'Cancelled')
      .reduce((sum, p) => sum + Number(p.totalAmount ?? 0), 0);
    return { total: purchaseOrders.length, active, delayed, spend };
  }, [purchaseOrders]);

  const extraFilteredRows = useMemo(() => {
    return purchaseOrders.filter((po) => {
      if (vendorFilter && po.vendorId !== vendorFilter) return false;
      if (deptFilter && po.departmentId !== deptFilter) return false;
      return true;
    });
  }, [purchaseOrders, vendorFilter, deptFilter]);

  const extraFilterCount = [vendorFilter, deptFilter].filter(Boolean).length;

  const openNew = () => {
    setPrId(approvedPrs[0]?.id || '');
    setVendorId(activeVendors[0]?.id || '');
    setOrderDate(new Date().toISOString().slice(0, 10));
    setExpectedDeliveryDate(new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));
    setDeliveryTerms('');
    setFormErrors({});
    setModalOpen(true);
  };

  const openDetail = async (po: PurchaseOrder) => {
    setViewing(po);
    setDetailTab('details');
    try {
      const items = await listSubcollection<LineItem & { id: string }>('purchase_orders', po.id, 'items');
      setViewItems(items);
    } catch {
      setViewItems([]);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const errors: Record<string, string> = {};
    const pr = approvedPrs.find((p) => p.id === prId);
    const vendor = activeVendors.find((v) => v.id === vendorId);
    if (!pr) errors.prId = 'Select an Approved Purchase Request.';
    if (!vendor) errors.vendorId = 'Select an Active Vendor.';
    if (!orderDate) errors.orderDate = 'Select an order date.';
    if (!expectedDeliveryDate) errors.expectedDeliveryDate = 'Select an expected delivery date.';
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast.error('Please fix the highlighted fields.');
      return;
    }

    setSaving(true);
    try {
      const prItems = await listSubcollection<LineItem & { id: string }>('purchase_requests', pr!.id, 'items');
      const poNumber = generateDocNumber('PO', purchaseOrders.length);
      await createPurchaseOrderFromPr(
        profile,
        pr!,
        vendor!,
        poNumber,
        orderDate,
        expectedDeliveryDate,
        deliveryTerms.trim(),
        prItems,
        settings.slaPoCreationDays
      );
      await refreshAll();
      toast.success(`Created ${poNumber} from ${pr!.prNumber}.`);
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create purchase order.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (po: PurchaseOrder, nextStatus: PurchaseOrder['status']) => {
    if (!profile) return;
    if (nextStatus === 'Cancelled') {
      const ok = await confirm({
        title: 'Cancel Purchase Order',
        message: `Cancel ${po.poNumber} for ${po.vendorName}? This action cannot be undone.`,
        confirmLabel: 'Cancel PO',
        destructive: true,
      });
      if (!ok) return;
    }
    try {
      await updatePoStatus(profile, po, nextStatus);
      await refreshAll();
      setViewing({ ...po, status: nextStatus });
      toast.success(`${po.poNumber} marked ${nextStatus}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const rowActions: RowAction<PurchaseOrder>[] = [
    { label: 'View details', onClick: (r) => void openDetail(r) },
    {
      label: 'Mark issued',
      onClick: (r) => void handleStatusChange(r, 'Issued'),
      hidden: (r) => !(canWrite && r.status === 'Created'),
    },
    {
      label: 'Cancel PO',
      destructive: true,
      onClick: (r) => void handleStatusChange(r, 'Cancelled'),
      hidden: (r) => !(canWrite && r.status !== 'Cancelled' && r.status !== 'Completed'),
    },
  ];

  const linkedGrns = viewing ? goodsReceipts.filter((g) => g.poId === viewing.id) : [];
  const linkedInvoices = viewing ? invoices.filter((i) => i.poId === viewing.id) : [];

  return (
    <PageLayout
      hero={{
        title: 'Purchase Orders',
        description:
          'Generate binding purchase orders from approved requisitions and track vendor delivery schedules.',
        illustration: 'purchase-orders',
        primaryAction: canWrite
          ? {
              label: 'Create Purchase Order',
              icon: Plus,
              onClick: openNew,
            }
          : undefined,
      }}
      tiles={
        <>
          <StatTile
            label="Total POs"
            value={counts.total}
            hint="All issued orders"
            tone="teal"
            icon={ShoppingCart}
            active={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
          />
          <StatTile
            label="Active Orders"
            value={counts.active}
            hint="Open & completed"
            tone="teal"
            icon={CheckCircle2}
            active={activeFilter === 'Active'}
            onClick={() => setActiveFilter('Active')}
          />
          <StatTile
            label="Delayed POs"
            value={counts.delayed}
            hint="Past expected delivery"
            tone="red"
            icon={AlertTriangle}
            alert={counts.delayed > 0}
            active={activeFilter === 'Delayed'}
            onClick={() => setActiveFilter('Delayed')}
          />
          <StatTile
            label="Committed Spend"
            value={counts.total > 0 ? formatCurrency(counts.spend, settings.currency) : null}
            emptyHint="Appears once POs exist"
            hint="Excludes cancelled POs"
            tone="green"
            icon={IndianRupee}
          />
        </>
      }
    >
      <DataTable
        rows={extraFilteredRows}
        loading={loading}
        searchPlaceholder="Search PO number, PR ref, vendor..."
        searchKeys={(r) => `${r.poNumber} ${r.prNumber} ${r.vendorName} ${r.departmentName ?? ''}`}
        filterOptions={[
          { label: 'Active', value: 'Active' },
          { label: 'Delayed', value: 'Delayed' },
          { label: 'Created', value: 'Created' },
          { label: 'Issued', value: 'Issued' },
          { label: 'Partially Received', value: 'Partially Received' },
          { label: 'Received', value: 'Received' },
          { label: 'Completed', value: 'Completed' },
        ]}
        filterFn={(r, f) => {
          if (f === 'Active') return r.status !== 'Cancelled';
          if (f === 'Delayed') {
            return isOverdue(
              r.expectedDeliveryDate,
              ['Completed', 'Cancelled', 'Received'].includes(r.status)
            );
          }
          return r.status === f;
        }}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        moreFiltersActiveCount={extraFilterCount}
        onClearMoreFilters={() => {
          setVendorFilter('');
          setDeptFilter('');
        }}
        moreFiltersContent={
          <>
            <label className="block text-xs">
              <span className="font-medium text-body">Vendor</span>
              <select
                value={vendorFilter}
                onChange={(e) => setVendorFilter(e.target.value)}
                className="mt-1 block w-44 px-2.5 py-1.5 text-xs bg-white border border-border-strong rounded-lg"
              >
                <option value="">All vendors</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </label>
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
          </>
        }
        emptyIllustration="purchase-orders"
        emptyTitle="No purchase orders yet"
        emptyDescription="Approve a Purchase Request and ensure an active vendor exists to create your first PO."
        emptyActionLabel={canWrite ? 'Create Purchase Order' : undefined}
        onEmptyAction={canWrite ? openNew : undefined}
        onRowClick={(r) => void openDetail(r)}
        rowActions={rowActions}
        columns={[
          {
            key: 'po',
            label: 'PO Number',
            sortable: true,
            sortValue: (r) => r.poNumber,
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-primary">{r.poNumber}</span>
            ),
          },
          {
            key: 'pr',
            label: 'PR Ref',
            render: (r) => <span className="font-mono text-xs text-muted">{r.prNumber}</span>,
          },
          {
            key: 'vendor',
            label: 'Vendor',
            sortable: true,
            sortValue: (r) => r.vendorName,
            render: (r) => <span className="font-medium text-heading">{r.vendorName}</span>,
          },
          {
            key: 'total',
            label: 'Total',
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
            key: 'exp',
            label: 'Expected Delivery',
            sortable: true,
            sortValue: (r) => r.expectedDeliveryDate,
            render: (r) => {
              const late = isOverdue(
                r.expectedDeliveryDate,
                ['Completed', 'Cancelled', 'Received'].includes(r.status)
              );
              return (
                <span className={`font-mono text-xs ${late ? 'text-status-red-text font-semibold' : 'text-muted'}`}>
                  {formatDisplayDate(r.expectedDeliveryDate)}
                  {late ? ' (Delayed)' : ''}
                </span>
              );
            },
          },
          {
            key: 'status',
            label: 'Status',
            render: (r) => <StatusBadge status={r.status} />,
          },
        ]}
      />

      <Modal
        open={modalOpen}
        title="Create Purchase Order"
        subtitle="Select an approved purchase request and active vendor."
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-body bg-white border border-border-strong rounded-lg hover:bg-primary-soft transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="po-create-form"
              disabled={saving || !prId || !vendorId}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg disabled:opacity-60 transition-colors"
            >
              {saving ? 'Creating...' : 'Create PO'}
            </button>
          </>
        }
      >
        <form id="po-create-form" onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <FormSection title="Order Reference" icon={ClipboardList}>
            <div className="space-y-4">
              <FormField label="Approved Purchase Request" htmlFor="po-pr" required error={formErrors.prId}>
                <select
                  id="po-pr"
                  className={`${formInputClass} ${formErrors.prId ? formInputErrorClass : ''}`}
                  value={prId}
                  onChange={(e) => {
                    setPrId(e.target.value);
                    setFormErrors((prev) => ({ ...prev, prId: '' }));
                  }}
                  required
                >
                  <option value="">
                    {approvedPrs.length === 0 ? 'No approved PRs available' : 'Select approved PR'}
                  </option>
                  {approvedPrs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.prNumber} — {formatCurrency(p.totalAmount, p.currency)} ({p.departmentName})
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Vendor" htmlFor="po-vendor" required error={formErrors.vendorId}>
                <select
                  id="po-vendor"
                  className={`${formInputClass} ${formErrors.vendorId ? formInputErrorClass : ''}`}
                  value={vendorId}
                  onChange={(e) => {
                    setVendorId(e.target.value);
                    setFormErrors((prev) => ({ ...prev, vendorId: '' }));
                  }}
                  required
                >
                  <option value="">
                    {activeVendors.length === 0 ? 'No active vendors found' : 'Select vendor'}
                  </option>
                  {activeVendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.vendorCode} — {v.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Schedule & Terms">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Order Date" htmlFor="po-order-date" required error={formErrors.orderDate}>
                <input
                  id="po-order-date"
                  type="date"
                  className={formInputClass}
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                  required
                />
              </FormField>
              <FormField
                label="Expected Delivery"
                htmlFor="po-expected-date"
                required
                error={formErrors.expectedDeliveryDate}
              >
                <input
                  id="po-expected-date"
                  type="date"
                  className={formInputClass}
                  value={expectedDeliveryDate}
                  onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                  required
                />
              </FormField>
              <FormField
                label="Delivery & Payment Terms"
                htmlFor="po-terms"
                className="sm:col-span-2"
              >
                <textarea
                  id="po-terms"
                  rows={2}
                  className={formInputClass}
                  value={deliveryTerms}
                  onChange={(e) => setDeliveryTerms(e.target.value)}
                  placeholder="e.g., Net 30 days, Door delivery"
                />
              </FormField>
            </div>
          </FormSection>
        </form>
      </Modal>

      <Modal
        open={Boolean(viewing)}
        title={viewing?.poNumber || ''}
        subtitle={viewing ? `${viewing.vendorName} · Ref ${viewing.prNumber}` : ''}
        onClose={() => setViewing(null)}
        maxWidth="max-w-3xl"
        footer={
          viewing ? (
            <>
              {canWrite && viewing.status === 'Created' && (
                <button
                  type="button"
                  onClick={() => void handleStatusChange(viewing, 'Issued')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors"
                >
                  Mark Issued
                </button>
              )}
              {canWrite && viewing.status !== 'Cancelled' && viewing.status !== 'Completed' && (
                <button
                  type="button"
                  onClick={() => void handleStatusChange(viewing, 'Cancelled')}
                  className="px-4 py-2 text-xs font-semibold text-status-red-text bg-status-red-bg border border-status-red-border hover:opacity-90 rounded-lg transition-colors"
                >
                  Cancel PO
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
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-border-subtle rounded-xl px-4 py-3">
              <div className="flex items-center gap-2.5">
                <StatusBadge status={viewing.status} size="md" />
                <span className="text-xs text-muted">{viewing.vendorName}</span>
              </div>
              <div className="font-mono text-base font-bold text-heading tabular-nums">
                {formatCurrency(viewing.totalAmount, viewing.currency)}
              </div>
            </div>

            <PoStageStepper po={viewing} />

            <div
              role="tablist"
              aria-label="Purchase order details"
              className="flex items-center gap-1 border-b border-border-subtle"
            >
              {(
                [
                  { id: 'details', label: 'Details' },
                  { id: 'items', label: `Line items (${viewItems.length})` },
                  { id: 'linked', label: `Linked GRN / Invoices (${linkedGrns.length + linkedInvoices.length})` },
                  { id: 'timeline', label: 'Schedule' },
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
                  <div className="text-muted font-medium">Order Date</div>
                  <div className="font-mono text-heading font-semibold mt-0.5">
                    {formatDisplayDate(viewing.orderDate)}
                  </div>
                </div>
                <div>
                  <div className="text-muted font-medium">Expected Delivery</div>
                  <div className="font-mono text-heading font-semibold mt-0.5">
                    {formatDisplayDate(viewing.expectedDeliveryDate)}
                  </div>
                </div>
                <div>
                  <div className="text-muted font-medium">Department</div>
                  <div className="text-heading mt-0.5">{viewing.departmentName || '—'}</div>
                </div>
                <div>
                  <div className="text-muted font-medium">PR Reference</div>
                  <div className="font-mono text-primary font-semibold mt-0.5">{viewing.prNumber}</div>
                </div>
                <div className="sm:col-span-2">
                  <div className="text-muted font-medium">Delivery & Payment Terms</div>
                  <div className="text-body mt-0.5">{viewing.deliveryTerms || '—'}</div>
                </div>
              </div>
            )}

            {detailTab === 'items' && (
              <div className="bg-white border border-border-subtle rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-surface-subtle border-b border-border-subtle text-muted">
                    <tr>
                      <th className="px-4 py-2.5 text-left font-semibold">Item</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Ordered</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Accepted</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Unit Price</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {viewItems.map((it, i) => (
                      <tr key={i}>
                        <td className="px-4 py-2.5 font-medium text-heading">{it.itemName}</td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">{it.orderedQty ?? 0}</td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums text-accent-teal font-semibold">
                          {it.acceptedQty ?? 0}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                          {formatCurrency(Number(it.unitPrice ?? 0), viewing.currency)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-heading">
                          {formatCurrency(Number(it.lineTotal ?? 0), viewing.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {detailTab === 'linked' && (
              <div className="space-y-3 text-xs">
                <div className="bg-white border border-border-subtle rounded-xl p-4">
                  <div className="font-semibold text-heading mb-2">Goods Receipts ({linkedGrns.length})</div>
                  {linkedGrns.length === 0 ? (
                    <p className="text-muted">No goods receipts logged yet.</p>
                  ) : (
                    <div className="divide-y divide-border-subtle">
                      {linkedGrns.map((g) => (
                        <div key={g.id} className="py-2 flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-primary">{g.grnNumber}</span>
                          <span className="font-mono text-muted">{formatDisplayDate(g.receivedDate)}</span>
                          <StatusBadge status={g.inspectionStatus} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="bg-white border border-border-subtle rounded-xl p-4">
                  <div className="font-semibold text-heading mb-2">Invoices ({linkedInvoices.length})</div>
                  {linkedInvoices.length === 0 ? (
                    <p className="text-muted">No vendor invoices logged yet.</p>
                  ) : (
                    <div className="divide-y divide-border-subtle">
                      {linkedInvoices.map((inv) => (
                        <div key={inv.id} className="py-2 flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-primary">{inv.invoiceNumber}</span>
                          <span className="font-mono tabular-nums">
                            {formatCurrency(inv.totalAmount, inv.currency)}
                          </span>
                          <StatusBadge status={inv.verificationStatus} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {detailTab === 'timeline' && (
              <div className="bg-white border border-border-subtle rounded-xl p-4 text-xs space-y-2">
                <div className="flex justify-between py-1.5 border-b border-border-subtle">
                  <span className="text-muted">Order Date</span>
                  <span className="font-mono font-semibold text-heading">
                    {formatDisplayDate(viewing.orderDate)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border-subtle">
                  <span className="text-muted">Expected Delivery Date</span>
                  <span className="font-mono font-semibold text-heading">
                    {formatDisplayDate(viewing.expectedDeliveryDate)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-muted">Current Status</span>
                  <StatusBadge status={viewing.status} />
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </PageLayout>
  );
}
