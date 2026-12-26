import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  PackageCheck,
  PackageX,
  Plus,
} from 'lucide-react';
import { DataTable } from '../components/DataTable.tsx';
import { FormField, FormSection, formInputClass } from '../components/FormSection.tsx';
import { Modal } from '../components/Modal.tsx';
import { PageLayout } from '../components/PageLayout.tsx';
import { StatTile } from '../components/StatTile.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useErpData } from '../contexts/ErpDataContext.tsx';
import { useToast } from '../contexts/ToastContext.tsx';
import { createGoodsReceipt, listSubcollection } from '../services/erpService.ts';
import type { GoodsReceipt, LineItem } from '../types/erp.ts';
import { formatDisplayDate, generateDocNumber } from '../utils/business.ts';

interface GrnDraftLine {
  poItemId: string;
  itemName: string;
  orderedQty: number;
  alreadyAccepted: number;
  receivedQty: number;
  acceptedQty: number;
  rejectedQty: number;
}

export function GoodsReceiptsPage() {
  const { profile } = useAuth();
  const { goodsReceipts, purchaseOrders, vendors, loading, refreshAll } = useErpData();
  const { toast } = useToast();

  const [activeFilter, setActiveFilter] = useState('all');
  const [vendorFilter, setVendorFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [poId, setPoId] = useState('');
  const [receivedDate, setReceivedDate] = useState(new Date().toISOString().slice(0, 10));
  const [inspectionStatus, setInspectionStatus] =
    useState<GoodsReceipt['inspectionStatus']>('Accepted');
  const [notes, setNotes] = useState('');
  const [poItems, setPoItems] = useState<LineItem[]>([]);
  const [lines, setLines] = useState<GrnDraftLine[]>([]);
  const [saving, setSaving] = useState(false);

  const canWrite = profile?.role === 'Admin' || profile?.role === 'Procurement Officer';
  const eligiblePos = purchaseOrders.filter((p) => !['Cancelled', 'Completed'].includes(p.status));

  const counts = useMemo(
    () => ({
      total: goodsReceipts.length,
      accepted: goodsReceipts.filter((g) => g.inspectionStatus === 'Accepted').length,
      partial: goodsReceipts.filter((g) => g.inspectionStatus === 'Partially Accepted').length,
      rejected: goodsReceipts.filter((g) => g.inspectionStatus === 'Rejected').length,
    }),
    [goodsReceipts]
  );

  const filteredRows = useMemo(
    () => goodsReceipts.filter((g) => (!vendorFilter ? true : g.vendorId === vendorFilter)),
    [goodsReceipts, vendorFilter]
  );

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
      items.map((it) => {
        const remaining = Math.max(0, Number(it.orderedQty ?? 0) - Number(it.acceptedQty ?? 0));
        return {
          poItemId: it.id || '',
          itemName: it.itemName,
          orderedQty: Number(it.orderedQty ?? 0),
          alreadyAccepted: Number(it.acceptedQty ?? 0),
          receivedQty: remaining,
          acceptedQty: remaining,
          rejectedQty: 0,
        };
      })
    );
  };

  const openNew = () => {
    setNotes('');
    setReceivedDate(new Date().toISOString().slice(0, 10));
    setInspectionStatus('Accepted');
    setModalOpen(true);
    if (eligiblePos[0]) void loadPoLines(eligiblePos[0].id);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const po = purchaseOrders.find((p) => p.id === poId);
    if (!po || lines.length === 0) {
      toast.error('Select a Purchase Order with line items.');
      return;
    }
    for (const l of lines) {
      if (l.acceptedQty + l.rejectedQty > l.receivedQty) {
        toast.error(`Accepted + rejected qty cannot exceed received qty for "${l.itemName}".`);
        return;
      }
    }
    setSaving(true);
    try {
      const grnNumber = generateDocNumber('GRN', goodsReceipts.length);
      await createGoodsReceipt(
        profile,
        po,
        grnNumber,
        receivedDate,
        inspectionStatus,
        notes.trim(),
        lines,
        poItems
      );
      await refreshAll();
      toast.success(`Recorded ${grnNumber} for ${po.poNumber}.`);
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save goods receipt.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageLayout
      hero={{
        title: 'Goods Receipts',
        description:
          'Log partial or full deliveries with accepted and rejected inspection quantities for three-way matching.',
        illustration: 'goods-receipts',
        primaryAction: canWrite
          ? {
              label: 'Record Goods Receipt',
              icon: Plus,
              onClick: openNew,
            }
          : undefined,
      }}
      tiles={
        <>
          <StatTile
            label="Total GRNs"
            value={counts.total}
            hint="All delivery notes"
            tone="teal"
            icon={PackageCheck}
            active={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
          />
          <StatTile
            label="Accepted"
            value={counts.accepted}
            hint="Passed inspection"
            tone="green"
            icon={CheckCircle2}
            active={activeFilter === 'Accepted'}
            onClick={() => setActiveFilter('Accepted')}
          />
          <StatTile
            label="Partially Accepted"
            value={counts.partial}
            hint="Partial pass quantities"
            tone="amber"
            icon={AlertCircle}
            active={activeFilter === 'Partially Accepted'}
            onClick={() => setActiveFilter('Partially Accepted')}
          />
          <StatTile
            label="Rejected"
            value={counts.rejected}
            hint="Failed inspection"
            tone="red"
            icon={PackageX}
            alert={counts.rejected > 0}
            active={activeFilter === 'Rejected'}
            onClick={() => setActiveFilter('Rejected')}
          />
        </>
      }
    >
      <DataTable
        rows={filteredRows}
        loading={loading}
        searchPlaceholder="Search GRN, PO number, vendor..."
        searchKeys={(r) => `${r.grnNumber} ${r.poNumber} ${r.vendorName}`}
        filterOptions={[
          { label: 'Accepted', value: 'Accepted' },
          { label: 'Partially Accepted', value: 'Partially Accepted' },
          { label: 'Pending Inspection', value: 'Pending Inspection' },
          { label: 'Rejected', value: 'Rejected' },
        ]}
        filterFn={(r, f) => r.inspectionStatus === f}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        moreFiltersActiveCount={vendorFilter ? 1 : 0}
        onClearMoreFilters={() => setVendorFilter('')}
        moreFiltersContent={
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
        }
        emptyIllustration="goods-receipts"
        emptyTitle="No goods receipts yet"
        emptyDescription="Record goods receipts against issued Purchase Orders to enable invoice matching."
        emptyActionLabel={canWrite ? 'Record Goods Receipt' : undefined}
        onEmptyAction={canWrite ? openNew : undefined}
        columns={[
          {
            key: 'grn',
            label: 'GRN Number',
            sortable: true,
            sortValue: (r) => r.grnNumber,
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-primary">{r.grnNumber}</span>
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
            key: 'ord',
            label: 'Ordered',
            align: 'right',
            render: (r) => <span className="font-mono text-xs">{r.totalOrderedQty ?? 0}</span>,
          },
          {
            key: 'rec',
            label: 'Received',
            align: 'right',
            render: (r) => <span className="font-mono text-xs">{r.totalReceivedQty ?? 0}</span>,
          },
          {
            key: 'acc',
            label: 'Accepted',
            align: 'right',
            render: (r) => (
              <span className="font-mono text-xs text-accent-teal font-semibold">
                {r.totalAcceptedQty ?? 0}
              </span>
            ),
          },
          {
            key: 'rej',
            label: 'Rejected',
            align: 'right',
            render: (r) => (
              <span className={`font-mono text-xs ${(r.totalRejectedQty ?? 0) > 0 ? 'text-status-red-text font-semibold' : 'text-muted'}`}>
                {r.totalRejectedQty ?? 0}
              </span>
            ),
          },
          {
            key: 'date',
            label: 'Date',
            sortable: true,
            sortValue: (r) => r.receivedDate,
            render: (r) => (
              <span className="font-mono text-xs text-muted">
                {formatDisplayDate(r.receivedDate)}
              </span>
            ),
          },
          {
            key: 'status',
            label: 'Inspection',
            render: (r) => <StatusBadge status={r.inspectionStatus} />,
          },
        ]}
      />

      <Modal
        open={modalOpen}
        title="Record Goods Receipt Note"
        subtitle="Inspect delivered quantities against the selected Purchase Order."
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
              form="grn-create-form"
              disabled={saving || !poId}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg disabled:opacity-60 transition-colors"
            >
              {saving ? 'Recording...' : 'Save Goods Receipt'}
            </button>
          </>
        }
      >
        <form id="grn-create-form" onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <FormSection title="Delivery Details" icon={PackageCheck}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField label="Purchase Order" htmlFor="grn-po" required>
                <select
                  id="grn-po"
                  className={formInputClass}
                  value={poId}
                  onChange={(e) => void loadPoLines(e.target.value)}
                  required
                >
                  <option value="">Select PO</option>
                  {eligiblePos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.poNumber} — {p.vendorName}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Received Date" htmlFor="grn-date" required>
                <input
                  id="grn-date"
                  type="date"
                  className={formInputClass}
                  value={receivedDate}
                  onChange={(e) => setReceivedDate(e.target.value)}
                  required
                />
              </FormField>

              <FormField label="Inspection Status" htmlFor="grn-status">
                <select
                  id="grn-status"
                  className={formInputClass}
                  value={inspectionStatus}
                  onChange={(e) =>
                    setInspectionStatus(e.target.value as GoodsReceipt['inspectionStatus'])
                  }
                >
                  <option value="Accepted">Accepted</option>
                  <option value="Partially Accepted">Partially Accepted</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Pending Inspection">Pending Inspection</option>
                </select>
              </FormField>
            </div>
          </FormSection>

          {lines.length > 0 && (
            <FormSection
              title="Inspection Quantities"
              description="Accepted + rejected quantities must not exceed the received quantity."
            >
              <div className="border border-border-subtle rounded-lg overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-surface-subtle border-b border-border-subtle text-muted">
                    <tr>
                      <th className="px-3 py-2.5 text-left font-semibold">Item</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Ordered</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Prev Acc.</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Received</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Accepted</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Rejected</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle bg-white">
                    {lines.map((l, idx) => {
                      const invalid = l.acceptedQty + l.rejectedQty > l.receivedQty;
                      return (
                        <tr key={l.poItemId} className={invalid ? 'bg-status-red-bg/40' : ''}>
                          <td className="px-3 py-2 font-medium text-heading">{l.itemName}</td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums">{l.orderedQty}</td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums text-muted">
                            {l.alreadyAccepted}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <input
                              type="number"
                              min="0"
                              aria-label={`Received qty for ${l.itemName}`}
                              className="w-16 px-2 py-1 border border-border-strong rounded-md font-mono text-right"
                              value={l.receivedQty}
                              onChange={(e) =>
                                setLines((p) =>
                                  p.map((x, i) =>
                                    i === idx ? { ...x, receivedQty: Number(e.target.value) } : x
                                  )
                                )
                              }
                            />
                          </td>
                          <td className="px-3 py-2 text-right">
                            <input
                              type="number"
                              min="0"
                              aria-label={`Accepted qty for ${l.itemName}`}
                              className="w-16 px-2 py-1 border border-border-strong rounded-md font-mono text-right"
                              value={l.acceptedQty}
                              onChange={(e) =>
                                setLines((p) =>
                                  p.map((x, i) =>
                                    i === idx ? { ...x, acceptedQty: Number(e.target.value) } : x
                                  )
                                )
                              }
                            />
                          </td>
                          <td className="px-3 py-2 text-right">
                            <input
                              type="number"
                              min="0"
                              aria-label={`Rejected qty for ${l.itemName}`}
                              className="w-16 px-2 py-1 border border-border-strong rounded-md font-mono text-right"
                              value={l.rejectedQty}
                              onChange={(e) =>
                                setLines((p) =>
                                  p.map((x, i) =>
                                    i === idx ? { ...x, rejectedQty: Number(e.target.value) } : x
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
            </FormSection>
          )}

          <FormSection title="Inspection Notes">
            <FormField label="Notes" htmlFor="grn-notes">
              <textarea
                id="grn-notes"
                rows={2}
                className={formInputClass}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Record packaging condition, damage remarks, or delivery challan details..."
              />
            </FormField>
          </FormSection>
        </form>
      </Modal>
    </PageLayout>
  );
}
