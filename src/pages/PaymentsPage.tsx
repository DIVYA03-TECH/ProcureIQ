import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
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
import { recordPayment } from '../services/erpService.ts';
import type { PaymentStatus } from '../types/erp.ts';
import { formatCurrency, formatDisplayDate, generateDocNumber } from '../utils/business.ts';

export function PaymentsPage() {
  const { profile, settings } = useAuth();
  const { payments, invoices, vendors, loading, refreshAll } = useErpData();
  const { toast, confirm } = useToast();

  const [activeFilter, setActiveFilter] = useState('all');
  const [vendorFilter, setVendorFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [invoiceId, setInvoiceId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<PaymentStatus>('Paid');
  const [transactionReference, setTransactionReference] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const canWrite = profile?.role === 'Admin' || profile?.role === 'Finance Officer';
  const payableInvoices = invoices.filter(
    (i) => i.verificationStatus === 'Verified' || i.paymentStatus !== 'Paid'
  );

  const counts = useMemo(() => {
    const paid = payments.filter((p) => p.status === 'Paid').length;
    const pendingOrScheduled = payments.filter(
      (p) => p.status === 'Scheduled' || p.status === 'Pending'
    ).length;
    const totalDisbursed = payments
      .filter((p) => p.status === 'Paid')
      .reduce((sum, p) => sum + Number(p.amount ?? 0), 0);
    return { total: payments.length, paid, pendingOrScheduled, totalDisbursed };
  }, [payments]);

  const filteredRows = useMemo(
    () =>
      payments.filter((p) => {
        if (!vendorFilter) return true;
        const vName = vendors.find((v) => v.id === vendorFilter)?.name;
        return p.vendorName === vName;
      }),
    [payments, vendorFilter, vendors]
  );

  const openNew = () => {
    const first = payableInvoices[0];
    setInvoiceId(first?.id || '');
    setAmount(first ? String(first.totalAmount) : '');
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setStatus('Paid');
    setTransactionReference('');
    setNotes('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const inv = invoices.find((i) => i.id === invoiceId);
    const numAmt = Number(amount);
    if (!inv || !Number.isFinite(numAmt) || numAmt <= 0) {
      toast.error('Select an invoice and enter a valid payment amount.');
      return;
    }

    const ok = await confirm({
      title: `Record payment as ${status}?`,
      message: `Record ${formatCurrency(numAmt, inv.currency)} for invoice ${inv.invoiceNumber} (${inv.vendorName}) with status "${status}"?`,
      confirmLabel: 'Confirm & Record',
      destructive: status === 'Failed',
    });
    if (!ok) return;

    setSaving(true);
    try {
      const paymentRef = generateDocNumber('PAY', payments.length);
      await recordPayment(profile, inv, {
        paymentRef,
        amount: numAmt,
        paymentDate,
        status,
        transactionReference: transactionReference.trim(),
        notes: notes.trim(),
      });
      await refreshAll();
      toast.success(`Recorded ${paymentRef} (${status}).`);
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to record payment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageLayout
      hero={{
        title: 'Payments',
        description:
          'Record offline and external payment entries against verified invoices. No bank transfers execute here.',
        illustration: 'payments',
        primaryAction: canWrite
          ? {
              label: 'Record Payment',
              icon: Plus,
              onClick: openNew,
            }
          : undefined,
      }}
      tiles={
        <>
          <StatTile
            label="Total Payments"
            value={counts.total}
            hint="All payment entries"
            tone="teal"
            icon={CreditCard}
            active={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
          />
          <StatTile
            label="Paid"
            value={counts.paid}
            hint="Settled invoices"
            tone="green"
            icon={CheckCircle2}
            active={activeFilter === 'Paid'}
            onClick={() => setActiveFilter('Paid')}
          />
          <StatTile
            label="Scheduled / Pending"
            value={counts.pendingOrScheduled}
            hint="Awaiting settlement"
            tone="amber"
            icon={Clock}
            active={activeFilter === 'Pending'}
            onClick={() => setActiveFilter('Pending')}
          />
          <StatTile
            label="Total Disbursed"
            value={counts.paid > 0 ? formatCurrency(counts.totalDisbursed, settings.currency) : null}
            emptyHint="Appears once paid"
            hint="Settled amount (INR)"
            tone="teal"
            icon={IndianRupee}
          />
        </>
      }
    >
      <DataTable
        rows={filteredRows}
        loading={loading}
        searchPlaceholder="Search payment ref, invoice, vendor, UTR..."
        searchKeys={(r) =>
          `${r.paymentRef} ${r.invoiceNumber} ${r.vendorName} ${r.transactionReference ?? ''}`
        }
        filterOptions={[
          { label: 'Paid', value: 'Paid' },
          { label: 'Scheduled', value: 'Scheduled' },
          { label: 'Pending', value: 'Pending' },
          { label: 'Failed', value: 'Failed' },
        ]}
        filterFn={(r, f) => r.status === f}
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
        emptyIllustration="payments"
        emptyTitle="No payments recorded yet"
        emptyDescription="Record settlements against verified invoices to close out the P2P cycle."
        emptyActionLabel={canWrite ? 'Record Payment' : undefined}
        onEmptyAction={canWrite ? openNew : undefined}
        columns={[
          {
            key: 'ref',
            label: 'Payment Ref',
            sortable: true,
            sortValue: (r) => r.paymentRef,
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-primary">{r.paymentRef}</span>
            ),
          },
          {
            key: 'inv',
            label: 'Invoice #',
            render: (r) => (
              <span className="font-mono text-xs text-muted">{r.invoiceNumber}</span>
            ),
          },
          {
            key: 'vendor',
            label: 'Vendor',
            sortable: true,
            sortValue: (r) => r.vendorName,
            render: (r) => <span className="font-medium text-heading">{r.vendorName}</span>,
          },
          {
            key: 'amt',
            label: 'Amount',
            align: 'right',
            sortable: true,
            sortValue: (r) => r.amount,
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-heading">
                {formatCurrency(r.amount, r.currency)}
              </span>
            ),
          },
          {
            key: 'date',
            label: 'Date',
            sortable: true,
            sortValue: (r) => r.paymentDate,
            render: (r) => (
              <span className="font-mono text-xs text-muted">
                {formatDisplayDate(r.paymentDate)}
              </span>
            ),
          },
          {
            key: 'tx',
            label: 'Bank / UTR Ref',
            render: (r) => (
              <span className="font-mono text-xs text-muted">
                {r.transactionReference || '—'}
              </span>
            ),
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
        title="Record Payment Entry"
        subtitle="Log settlement details only — does not execute a bank transfer."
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
              form="pay-create-form"
              disabled={saving || !invoiceId}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg disabled:opacity-60 transition-colors"
            >
              {saving ? 'Recording...' : 'Record Payment'}
            </button>
          </>
        }
      >
        <form id="pay-create-form" onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <FormSection title="Settlement Details" icon={CreditCard}>
            <div className="space-y-4">
              <FormField label="Invoice" htmlFor="pay-inv" required>
                <select
                  id="pay-inv"
                  className={formInputClass}
                  value={invoiceId}
                  onChange={(e) => {
                    setInvoiceId(e.target.value);
                    const found = invoices.find((i) => i.id === e.target.value);
                    if (found) setAmount(String(found.totalAmount));
                  }}
                  required
                >
                  <option value="">Select invoice</option>
                  {payableInvoices.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.invoiceNumber} — {i.vendorName} ({formatCurrency(i.totalAmount, i.currency)})
                    </option>
                  ))}
                </select>
              </FormField>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Amount" htmlFor="pay-amt" required>
                  <input
                    id="pay-amt"
                    type="number"
                    step="0.01"
                    min="0.01"
                    className={`${formInputClass} font-mono`}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </FormField>
                <FormField label="Payment Date" htmlFor="pay-date" required>
                  <input
                    id="pay-date"
                    type="date"
                    className={formInputClass}
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    required
                  />
                </FormField>
                <FormField label="Status" htmlFor="pay-status">
                  <select
                    id="pay-status"
                    className={formInputClass}
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PaymentStatus)}
                  >
                    <option value="Paid">Paid</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Pending">Pending</option>
                    <option value="Failed">Failed</option>
                  </select>
                </FormField>
                <FormField label="Transaction / UTR Ref" htmlFor="pay-utr">
                  <input
                    id="pay-utr"
                    className={`${formInputClass} font-mono`}
                    value={transactionReference}
                    onChange={(e) => setTransactionReference(e.target.value)}
                    placeholder="NEFT/UTR reference"
                  />
                </FormField>
              </div>

              <FormField label="Notes" htmlFor="pay-notes">
                <textarea
                  id="pay-notes"
                  rows={2}
                  className={formInputClass}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </FormField>
            </div>
          </FormSection>
        </form>
      </Modal>
    </PageLayout>
  );
}
