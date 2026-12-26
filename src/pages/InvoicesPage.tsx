import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Receipt,
} from 'lucide-react';
import { DataTable, type RowAction } from '../components/DataTable.tsx';
import { FormField, FormSection, formInputClass } from '../components/FormSection.tsx';
import { Modal } from '../components/Modal.tsx';
import { PageLayout } from '../components/PageLayout.tsx';
import { StatTile } from '../components/StatTile.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useErpData } from '../contexts/ErpDataContext.tsx';
import { useToast } from '../contexts/ToastContext.tsx';
import {
  createInvoiceRecord,
  listSubcollection,
  updateInvoiceVerification,
} from '../services/erpService.ts';
import type { Invoice, LineItem } from '../types/erp.ts';
import {
  evaluateThreeWayMatch,
  formatCurrency,
  formatDisplayDate,
} from '../utils/business.ts';

interface InvDraftLine {
  poItemId: string;
  itemName: string;
  orderedQty: number;
  acceptedQty: number;
  poUnitPrice: number;
  quantity: number;
  unitPrice: number;
}

type DetailTab = 'match' | 'details' | 'exceptions';

function InvoiceStageStepper({ inv }: { inv: Invoice }) {
  const isRejected = inv.verificationStatus === 'Rejected';
  const isMismatch = inv.verificationStatus === 'Mismatch';
  const isVerified = inv.verificationStatus === 'Verified';
  const isPaid = inv.paymentStatus === 'Paid';

  const steps = [
    { label: 'Recorded', state: 'completed' },
    {
      label: '3-Way Match',
      state: isRejected ? 'failed' : isMismatch ? 'delayed' : 'completed',
    },
    {
      label: 'Verified',
      state: isRejected ? 'failed' : isVerified ? 'completed' : isMismatch ? 'delayed' : 'current',
    },
    {
      label: 'Payment',
      state: isPaid ? 'completed' : isRejected ? 'failed' : 'pending',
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

export function InvoicesPage({ initialFilter }: { initialFilter?: string } = {}) {
  const { profile, settings } = useAuth();
  const { invoices, purchaseOrders, goodsReceipts, vendors, loading, refreshAll } = useErpData();
  const { toast, confirm } = useToast();

  const [activeFilter, setActiveFilter] = useState(initialFilter || 'all');
  const [vendorFilter, setVendorFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [viewing, setViewing] = useState<Invoice | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('match');
  const [viewInvItems, setViewInvItems] = useState<LineItem[]>([]);
  const [viewPoItems, setViewPoItems] = useState<LineItem[]>([]);

  const [poId, setPoId] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [poItems, setPoItems] = useState<LineItem[]>([]);
  const [lines, setLines] = useState<InvDraftLine[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setActiveFilter(initialFilter || 'all');
  }, [initialFilter]);

  const canWrite = profile?.role === 'Admin' || profile?.role === 'Finance Officer';

  const counts = useMemo(
    () => ({
      total: invoices.length,
      pending: invoices.filter(
        (i) => i.verificationStatus !== 'Verified' && i.verificationStatus !== 'Rejected'
      ).length,
      mismatch: invoices.filter((i) => i.verificationStatus === 'Mismatch').length,
      verified: invoices.filter((i) => i.verificationStatus === 'Verified').length,
    }),
    [invoices]
  );

  const extraFilteredRows = useMemo(() => {
    return invoices.filter((inv) => {
      if (vendorFilter && inv.vendorId !== vendorFilter) return false;
      if (paymentFilter && inv.paymentStatus !== paymentFilter) return false;
      return true;
    });
  }, [invoices, vendorFilter, paymentFilter]);

  const extraFilterCount = [vendorFilter, paymentFilter].filter(Boolean).length;

  const loadPoLines = async (nextPoId: string) => {
    setPoId(nextPoId);
    if (!nextPoId) {
      setPoItems([]);
      setLines([]);
      return;
    }
    const items = await listSubcollection<LineItem & { id: string }>(
      'purchase_orders',
      nextPoId,
      'items'
    );
    setPoItems(items);
    setLines(
      items.map((it) => ({
        poItemId: it.id || '',
        itemName: it.itemName,
        orderedQty: Number(it.orderedQty ?? 0),
        acceptedQty: Number(it.acceptedQty ?? 0),
        poUnitPrice: Number(it.unitPrice ?? 0),
        quantity: Number(it.acceptedQty ?? it.orderedQty ?? 0),
        unitPrice: Number(it.unitPrice ?? 0),
      }))
    );
  };

  const openNew = () => {
    setInvoiceNumber('');
    setInvoiceDate(new Date().toISOString().slice(0, 10));
    setDueDate(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
    setModalOpen(true);
    if (purchaseOrders[0]) void loadPoLines(purchaseOrders[0].id);
  };

  const openDetail = async (inv: Invoice) => {
    setViewing(inv);
    setDetailTab('match');
    try {
      const [invSubs, poSubs] = await Promise.all([
        listSubcollection<LineItem & { id: string }>('invoices', inv.id, 'items'),
        listSubcollection<LineItem & { id: string }>('purchase_orders', inv.poId, 'items'),
      ]);
      setViewInvItems(invSubs);
      setViewPoItems(poSubs);
    } catch {
      setViewInvItems([]);
      setViewPoItems([]);
    }
  };

  const draftTotal = lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const po = purchaseOrders.find((p) => p.id === poId);
    if (!po || !invoiceNumber.trim()) {
      toast.error('Invoice number and Purchase Order are required.');
      return;
    }
    setSaving(true);
    try {
      const priorByPoItem: Record<string, number> = {};
      const poInvoices = invoices.filter(
        (i) => i.poId === po.id && i.verificationStatus !== 'Rejected'
      );
      for (const prevInv of poInvoices) {
        const sub = await listSubcollection<LineItem & { id: string }>(
          'invoices',
          prevInv.id,
          'items'
        );
        for (const s of sub) {
          if (s.poItemId) {
            priorByPoItem[s.poItemId] = (priorByPoItem[s.poItemId] || 0) + Number(s.quantity ?? 0);
          }
        }
      }

      const relatedGrns = goodsReceipts.filter((g) => g.poId === po.id);
      const match = evaluateThreeWayMatch({
        invoiceNumber: invoiceNumber.trim(),
        vendorId: po.vendorId,
        poId: po.id,
        invoiceItems: lines.map((l) => ({
          poItemId: l.poItemId,
          itemName: l.itemName,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
        })),
        poItems,
        relatedGrns,
        existingInvoices: invoices,
        priorInvoicedQtyByPoItem: priorByPoItem,
      });

      const totalAmount = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);

      await createInvoiceRecord(
        profile,
        {
          invoiceNumber: invoiceNumber.trim(),
          vendorId: po.vendorId,
          vendorName: po.vendorName,
          poId: po.id,
          poNumber: po.poNumber,
          departmentId: po.departmentId,
          departmentName: po.departmentName,
          totalAmount: Math.round(totalAmount * 100) / 100,
          currency: po.currency,
          invoiceDate,
          dueDate,
          verificationStatus: match.verificationStatus,
          paymentStatus: 'Pending',
          mismatchFlags: match.flags,
          duplicateFlag: match.duplicateFlag,
          missingGrnFlag: match.missingGrnFlag,
        },
        lines.map((l) => ({
          poItemId: l.poItemId,
          itemName: l.itemName,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
        })),
        po.prId,
        settings.slaInvoiceVerificationDays
      );

      await refreshAll();
      toast.success(
        match.verificationStatus === 'Matched'
          ? `Invoice ${invoiceNumber} passed three-way matching.`
          : `Invoice ${invoiceNumber} flagged with ${match.flags.length} exception(s).`
      );
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create invoice.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async (inv: Invoice, status: 'Verified' | 'Rejected') => {
    if (!profile) return;
    if (status === 'Rejected') {
      const ok = await confirm({
        title: 'Reject Vendor Invoice',
        message: `Reject invoice ${inv.invoiceNumber} from ${inv.vendorName}? This marks the invoice as declined.`,
        confirmLabel: 'Reject Invoice',
        destructive: true,
      });
      if (!ok) return;
    }
    try {
      await updateInvoiceVerification(profile, inv, status);
      await refreshAll();
      setViewing({ ...inv, verificationStatus: status });
      toast.success(`Invoice ${inv.invoiceNumber} marked ${status}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Verification update denied.');
    }
  };

  const rowActions: RowAction<Invoice>[] = [
    { label: 'View 3-way match', onClick: (r) => void openDetail(r) },
    {
      label: 'Reject invoice',
      destructive: true,
      onClick: (r) => void handleVerify(r, 'Rejected'),
      hidden: (r) =>
        !(canWrite && ['Matched', 'Mismatch', 'Pending'].includes(r.verificationStatus)),
    },
  ];

  // Side-by-side comparison rows for viewing invoice
  const comparisonRows = useMemo(() => {
    if (!viewing) return [];
    const poByKey = new Map<string, LineItem>();
    viewPoItems.forEach((p) => {
      if ((p as LineItem & { id?: string }).id) poByKey.set((p as LineItem & { id?: string }).id!, p);
      poByKey.set(p.itemName.toLowerCase(), p);
    });
    return viewInvItems.map((invItem) => {
      const matchedPo =
        (invItem.poItemId ? poByKey.get(invItem.poItemId) : undefined) ||
        poByKey.get(invItem.itemName.toLowerCase());
      const invQty = Number(invItem.quantity ?? 0);
      const invPrice = Number(invItem.unitPrice ?? 0);
      const poQty = Number(matchedPo?.orderedQty ?? 0);
      const grnQty = Number(matchedPo?.acceptedQty ?? 0);
      const poPrice = Number(matchedPo?.unitPrice ?? 0);
      const qtyMismatch = matchedPo ? invQty > grnQty : true;
      const priceMismatch = matchedPo ? Math.abs(invPrice - poPrice) > 0.01 : true;
      return {
        itemName: invItem.itemName,
        poQty,
        grnQty,
        invQty,
        poPrice,
        invPrice,
        qtyMismatch,
        priceMismatch,
      };
    });
  }, [viewing, viewInvItems, viewPoItems]);

  return (
    <PageLayout
      hero={{
        title: 'Invoices',
        description:
          'Verify vendor invoices using automated three-way matching across Purchase Order price, accepted GRN quantity, and duplicates.',
        illustration: 'invoices',
        primaryAction: canWrite
          ? {
              label: 'Record Invoice',
              icon: Plus,
              onClick: openNew,
            }
          : undefined,
      }}
      tiles={
        <>
          <StatTile
            label="Total Invoices"
            value={counts.total}
            hint="All vendor bills"
            tone="teal"
            icon={Receipt}
            active={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
          />
          <StatTile
            label="Pending Verification"
            value={counts.pending}
            hint="Needs review"
            tone="amber"
            icon={Clock}
            alert={counts.pending > 0}
            active={activeFilter === 'Pending'}
            onClick={() => setActiveFilter('Pending')}
          />
          <StatTile
            label="Mismatch Exceptions"
            value={counts.mismatch}
            hint="Price or qty discrepancy"
            tone="red"
            icon={AlertTriangle}
            alert={counts.mismatch > 0}
            active={activeFilter === 'Mismatch'}
            onClick={() => setActiveFilter('Mismatch')}
          />
          <StatTile
            label="Verified"
            value={counts.verified}
            hint="Ready for payment"
            tone="green"
            icon={CheckCircle2}
            active={activeFilter === 'Verified'}
            onClick={() => setActiveFilter('Verified')}
          />
        </>
      }
    >
      <DataTable
        rows={extraFilteredRows}
        loading={loading}
        searchPlaceholder="Search invoice number, PO ref, vendor..."
        searchKeys={(r) => `${r.invoiceNumber} ${r.poNumber} ${r.vendorName}`}
        filterOptions={[
          { label: 'Pending', value: 'Pending' },
          { label: 'Matched', value: 'Matched' },
          { label: 'Mismatch', value: 'Mismatch' },
          { label: 'Verified', value: 'Verified' },
          { label: 'Rejected', value: 'Rejected' },
        ]}
        filterFn={(r, f) => {
          if (f === 'Pending') {
            return r.verificationStatus !== 'Verified' && r.verificationStatus !== 'Rejected';
          }
          return r.verificationStatus === f;
        }}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        moreFiltersActiveCount={extraFilterCount}
        onClearMoreFilters={() => {
          setVendorFilter('');
          setPaymentFilter('');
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
              <span className="font-medium text-body">Payment Status</span>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="mt-1 block w-40 px-2.5 py-1.5 text-xs bg-white border border-border-strong rounded-lg"
              >
                <option value="">All</option>
                <option value="Pending">Pending</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Paid">Paid</option>
                <option value="Failed">Failed</option>
              </select>
            </label>
          </>
        }
        emptyIllustration="invoices"
        emptyTitle="No invoices yet"
        emptyDescription="Record vendor invoices against Purchase Orders to run automatic three-way matching."
        emptyActionLabel={canWrite ? 'Record Invoice' : undefined}
        onEmptyAction={canWrite ? openNew : undefined}
        onRowClick={(r) => void openDetail(r)}
        rowActions={rowActions}
        columns={[
          {
            key: 'inv',
            label: 'Invoice #',
            sortable: true,
            sortValue: (r) => r.invoiceNumber,
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-primary">{r.invoiceNumber}</span>
            ),
          },
          {
            key: 'po',
            label: 'PO Ref',
            render: (r) => <span className="font-mono text-xs text-muted">{r.poNumber}</span>,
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
            label: 'Amount',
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
            key: 'due',
            label: 'Due Date',
            sortable: true,
            sortValue: (r) => r.dueDate,
            render: (r) => (
              <span className="font-mono text-xs text-muted">
                {formatDisplayDate(r.dueDate)}
              </span>
            ),
          },
          {
            key: 'ver',
            label: 'Verification',
            render: (r) => <StatusBadge status={r.verificationStatus} />,
          },
          {
            key: 'pay',
            label: 'Payment',
            render: (r) => <StatusBadge status={r.paymentStatus} />,
          },
        ]}
      />

      <Modal
        open={modalOpen}
        title="Record Vendor Invoice"
        subtitle="Three-way matching validates price, accepted GRN quantity, and duplicates."
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-3xl"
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
              form="inv-create-form"
              disabled={saving || !poId}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg disabled:opacity-60 transition-colors"
            >
              {saving ? 'Matching...' : 'Run 3-Way Match & Save'}
            </button>
          </>
        }
      >
        <form id="inv-create-form" onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <FormSection title="Invoice Header" icon={Receipt}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Vendor Invoice Number" htmlFor="inv-num" required>
                <input
                  id="inv-num"
                  className={formInputClass}
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder="INV-2026-001"
                  required
                />
              </FormField>

              <FormField label="Purchase Order" htmlFor="inv-po" required>
                <select
                  id="inv-po"
                  className={formInputClass}
                  value={poId}
                  onChange={(e) => void loadPoLines(e.target.value)}
                  required
                >
                  <option value="">Select PO</option>
                  {purchaseOrders.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.poNumber} — {p.vendorName}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Invoice Date" htmlFor="inv-date" required>
                <input
                  id="inv-date"
                  type="date"
                  className={formInputClass}
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  required
                />
              </FormField>

              <FormField label="Due Date" htmlFor="inv-due" required>
                <input
                  id="inv-due"
                  type="date"
                  className={formInputClass}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                />
              </FormField>
            </div>
          </FormSection>

          {lines.length > 0 && (
            <FormSection
              title="Three-Way Match Line Items"
              description="Rows highlight if invoice quantity exceeds accepted GRN quantity or price differs from the PO."
            >
              <div className="border border-border-subtle rounded-lg overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-surface-subtle border-b border-border-subtle text-muted">
                    <tr>
                      <th className="px-3 py-2.5 text-left font-semibold">Item</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Accepted GRN</th>
                      <th className="px-3 py-2.5 text-right font-semibold">PO Price</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Inv Qty</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Inv Unit Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle bg-white">
                    {lines.map((l, idx) => {
                      const qtyDiff = l.quantity > l.acceptedQty;
                      const priceDiff = Math.abs(l.unitPrice - l.poUnitPrice) > 0.01;
                      return (
                        <tr key={l.poItemId} className={qtyDiff || priceDiff ? 'bg-status-red-bg/35' : ''}>
                          <td className="px-3 py-2 font-medium text-heading">{l.itemName}</td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums text-accent-teal font-semibold">
                            {l.acceptedQty}
                          </td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums text-muted">
                            {l.poUnitPrice.toFixed(2)}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <input
                              type="number"
                              min="0"
                              aria-label={`Invoice qty for ${l.itemName}`}
                              className={`w-16 px-2 py-1 border rounded-md font-mono text-right ${
                                qtyDiff ? 'border-status-red-text bg-white text-status-red-text' : 'border-border-strong'
                              }`}
                              value={l.quantity}
                              onChange={(e) =>
                                setLines((p) =>
                                  p.map((x, i) =>
                                    i === idx ? { ...x, quantity: Number(e.target.value) } : x
                                  )
                                )
                              }
                            />
                          </td>
                          <td className="px-3 py-2 text-right">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              aria-label={`Invoice unit price for ${l.itemName}`}
                              className={`w-24 px-2 py-1 border rounded-md font-mono text-right ${
                                priceDiff ? 'border-status-red-text bg-white text-status-red-text' : 'border-border-strong'
                              }`}
                              value={l.unitPrice}
                              onChange={(e) =>
                                setLines((p) =>
                                  p.map((x, i) =>
                                    i === idx ? { ...x, unitPrice: Number(e.target.value) } : x
                                  )
                                )
                              }
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 bg-primary-soft border border-border-strong rounded-lg px-4 py-2.5 flex items-center justify-between text-xs">
                <span className="text-body">Calculated invoice total</span>
                <span className="font-mono font-bold text-sm text-heading tabular-nums">
                  {formatCurrency(draftTotal, settings.currency)}
                </span>
              </div>
            </FormSection>
          )}
        </form>
      </Modal>

      <Modal
        open={Boolean(viewing)}
        title={viewing?.invoiceNumber || ''}
        subtitle={viewing ? `${viewing.vendorName} · PO ${viewing.poNumber}` : ''}
        onClose={() => setViewing(null)}
        maxWidth="max-w-3xl"
        footer={
          viewing ? (
            <>
              {canWrite &&
                ['Matched', 'Mismatch', 'Pending'].includes(viewing.verificationStatus) && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleVerify(viewing, 'Rejected')}
                      className="px-4 py-2 text-xs font-semibold text-status-red-text bg-status-red-bg border border-status-red-border hover:opacity-90 rounded-lg transition-colors"
                    >
                      Reject Invoice
                    </button>
                    <button
                      type="button"
                      disabled={
                        viewing.duplicateFlag ||
                        viewing.missingGrnFlag ||
                        viewing.verificationStatus === 'Mismatch'
                      }
                      onClick={() => void handleVerify(viewing, 'Verified')}
                      className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg disabled:opacity-40 transition-colors"
                    >
                      Verify Invoice
                    </button>
                  </>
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
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-border-subtle rounded-xl px-4 py-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge status={viewing.verificationStatus} size="md" />
                <StatusBadge status={viewing.paymentStatus} size="md" />
              </div>
              <div className="font-mono text-base font-bold text-heading tabular-nums">
                {formatCurrency(viewing.totalAmount, viewing.currency)}
              </div>
            </div>

            <InvoiceStageStepper inv={viewing} />

            <div
              role="tablist"
              aria-label="Invoice details"
              className="flex items-center gap-1 border-b border-border-subtle"
            >
              {(
                [
                  { id: 'match', label: 'Side-by-side 3-way match' },
                  { id: 'details', label: 'Details' },
                  { id: 'exceptions', label: `Exceptions (${viewing.mismatchFlags?.length ?? 0})` },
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

            {detailTab === 'match' && (
              <div className="space-y-3">
                {comparisonRows.length === 0 ? (
                  <div className="bg-white border border-border-subtle rounded-xl p-6 text-center text-xs text-muted">
                    No line-item breakdown found for this invoice.
                  </div>
                ) : (
                  <div className="bg-white border border-border-subtle rounded-xl overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-surface-subtle border-b border-border-subtle text-muted">
                        <tr>
                          <th className="px-3 py-2.5 text-left font-semibold">Item</th>
                          <th className="px-3 py-2.5 text-right font-semibold">PO Qty</th>
                          <th className="px-3 py-2.5 text-right font-semibold">GRN Accepted</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Invoice Qty</th>
                          <th className="px-3 py-2.5 text-right font-semibold">PO Price</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Invoice Price</th>
                          <th className="px-3 py-2.5 text-left font-semibold">Check</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {comparisonRows.map((row, idx) => {
                          const hasIssue = row.qtyMismatch || row.priceMismatch;
                          return (
                            <tr key={idx} className={hasIssue ? 'bg-status-red-bg/40' : ''}>
                              <td className="px-3 py-2.5 font-medium text-heading">{row.itemName}</td>
                              <td className="px-3 py-2.5 text-right font-mono tabular-nums">{row.poQty}</td>
                              <td className="px-3 py-2.5 text-right font-mono tabular-nums text-accent-teal font-semibold">
                                {row.grnQty}
                              </td>
                              <td
                                className={`px-3 py-2.5 text-right font-mono tabular-nums font-semibold ${
                                  row.qtyMismatch ? 'text-status-red-text' : 'text-heading'
                                }`}
                              >
                                {row.invQty}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                                {formatCurrency(row.poPrice, viewing.currency)}
                              </td>
                              <td
                                className={`px-3 py-2.5 text-right font-mono tabular-nums font-semibold ${
                                  row.priceMismatch ? 'text-status-red-text' : 'text-heading'
                                }`}
                              >
                                {formatCurrency(row.invPrice, viewing.currency)}
                              </td>
                              <td className="px-3 py-2.5">
                                {hasIssue ? (
                                  <span className="text-[11px] font-semibold text-status-red-text">
                                    {[
                                      row.qtyMismatch ? 'Qty exceeds GRN' : '',
                                      row.priceMismatch ? 'Price differs from PO' : '',
                                    ]
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </span>
                                ) : (
                                  <span className="text-[11px] font-semibold text-status-green-text">Matched</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {detailTab === 'details' && (
              <div className="bg-white border border-border-subtle rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-muted font-medium">Vendor</div>
                  <div className="text-heading font-semibold mt-0.5">{viewing.vendorName}</div>
                </div>
                <div>
                  <div className="text-muted font-medium">PO Reference</div>
                  <div className="font-mono text-primary font-semibold mt-0.5">{viewing.poNumber}</div>
                </div>
                <div>
                  <div className="text-muted font-medium">Invoice Date</div>
                  <div className="font-mono text-heading mt-0.5">
                    {formatDisplayDate(viewing.invoiceDate)}
                  </div>
                </div>
                <div>
                  <div className="text-muted font-medium">Due Date</div>
                  <div className="font-mono text-heading mt-0.5">
                    {formatDisplayDate(viewing.dueDate)}
                  </div>
                </div>
              </div>
            )}

            {detailTab === 'exceptions' && (
              <div className="space-y-2">
                {(viewing.mismatchFlags?.length ?? 0) === 0 ? (
                  <div className="p-4 bg-status-green-bg border border-status-green-border rounded-xl text-xs font-medium text-status-green-text">
                    No three-way matching exceptions found for this invoice.
                  </div>
                ) : (
                  <div className="p-4 bg-status-red-bg border border-status-red-border rounded-xl space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-status-red-text">
                      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Three-Way Matching Exceptions
                    </div>
                    <ul className="list-disc list-inside text-xs text-status-red-text space-y-1">
                      {viewing.mismatchFlags?.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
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
