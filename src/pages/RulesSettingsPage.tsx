import React, { useEffect, useState } from 'react';
import { Clock, Cpu, IndianRupee, Save, ShieldCheck, Sliders } from 'lucide-react';
import { FormField, FormSection, formInputClass } from '../components/FormSection.tsx';
import { PageLayout } from '../components/PageLayout.tsx';
import { StatTile } from '../components/StatTile.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useErpData } from '../contexts/ErpDataContext.tsx';
import { useToast } from '../contexts/ToastContext.tsx';
import { apiGetJson } from '../services/api.ts';
import { saveSettings } from '../services/erpService.ts';
import type { CurrencyCode } from '../types/erp.ts';
import { formatCurrency } from '../utils/business.ts';

interface ProviderInfo {
  llm: { provider: string; model: string; configured: boolean };
  embedding: { provider: string; model: string; configured: boolean };
}

export function RulesSettingsPage() {
  const { profile, settings, refreshSettings } = useAuth();
  const { refreshAll } = useErpData();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [providerInfo, setProviderInfo] = useState<ProviderInfo | null>(null);

  const [form, setForm] = useState({
    organizationName: settings.organizationName,
    currency: settings.currency,
    tier1MaxAmount: String(settings.tier1MaxAmount),
    tier2MaxAmount: String(settings.tier2MaxAmount),
    slaApprovalDays: String(settings.slaApprovalDays),
    slaPoCreationDays: String(settings.slaPoCreationDays),
    slaInvoiceVerificationDays: String(settings.slaInvoiceVerificationDays),
    businessDaysLabel: settings.businessDaysLabel || 'Monday to Friday',
  });

  useEffect(() => {
    setForm({
      organizationName: settings.organizationName,
      currency: settings.currency,
      tier1MaxAmount: String(settings.tier1MaxAmount),
      tier2MaxAmount: String(settings.tier2MaxAmount),
      slaApprovalDays: String(settings.slaApprovalDays),
      slaPoCreationDays: String(settings.slaPoCreationDays),
      slaInvoiceVerificationDays: String(settings.slaInvoiceVerificationDays),
      businessDaysLabel: settings.businessDaysLabel || 'Monday to Friday',
    });
  }, [settings]);

  useEffect(() => {
    apiGetJson<ProviderInfo>('/api/settings/providers')
      .then(setProviderInfo)
      .catch(() => setProviderInfo(null));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const t1 = Number(form.tier1MaxAmount);
    const t2 = Number(form.tier2MaxAmount);
    if (!Number.isFinite(t1) || !Number.isFinite(t2) || t1 < 0 || t2 < t1) {
      toast.error('Tier 2 threshold must be greater than or equal to Tier 1 threshold.');
      return;
    }
    setSaving(true);
    try {
      await saveSettings(profile, {
        id: 'p2p_defaults',
        organizationName: form.organizationName.trim() || 'ProcureIQ Organization',
        currency: form.currency as CurrencyCode,
        tier1MaxAmount: t1,
        tier2MaxAmount: t2,
        slaApprovalDays: Math.max(1, Math.round(Number(form.slaApprovalDays) || 2)),
        slaPoCreationDays: Math.max(1, Math.round(Number(form.slaPoCreationDays) || 2)),
        slaInvoiceVerificationDays: Math.max(
          1,
          Math.round(Number(form.slaInvoiceVerificationDays) || 3)
        ),
        businessDaysLabel: form.businessDaysLabel.trim() || 'Monday to Friday',
      });
      await refreshSettings();
      await refreshAll();
      toast.success('Organization P2P rules updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save rules.');
    } finally {
      setSaving(false);
    }
  };

  const t1Num = Number(form.tier1MaxAmount) || 0;
  const t2Num = Number(form.tier2MaxAmount) || 0;

  return (
    <PageLayout
      hero={{
        title: 'Rules & Defaults',
        description:
          'Configure organization currency, multi-level approval thresholds, and business-day SLA targets across the P2P workflow.',
        illustration: 'settings-rules',
      }}
      tiles={
        <>
          <StatTile label="Currency" value={form.currency} hint="Default display" tone="teal" icon={IndianRupee} />
          <StatTile label="Tier 1 Max" value={formatCurrency(t1Num, form.currency as CurrencyCode)} hint="Manager only" tone="teal" icon={ShieldCheck} />
          <StatTile label="Tier 2 Max" value={formatCurrency(t2Num, form.currency as CurrencyCode)} hint="Manager → Finance" tone="warm" icon={Sliders} />
          <StatTile label="Approval SLA" value={`${form.slaApprovalDays}d`} hint="Business days" tone="amber" icon={Clock} />
        </>
      }
    >
      <form onSubmit={(e) => void handleSave(e)} className="max-w-4xl space-y-5">
        <FormSection
          title="Organization & Currency Defaults"
          description="Currency defaults to INR. Changes apply to new requisitions, orders, and dashboard formatting."
          icon={IndianRupee}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Organization Name" htmlFor="org-name">
              <input
                id="org-name"
                className={formInputClass}
                value={form.organizationName}
                onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
              />
            </FormField>
            <FormField label="Base Currency" htmlFor="base-currency">
              <select
                id="base-currency"
                className={formInputClass}
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value as CurrencyCode })}
              >
                <option value="INR">INR (Indian Rupee)</option>
                <option value="USD">USD (US Dollar)</option>
                <option value="EUR">EUR (Euro)</option>
              </select>
            </FormField>
          </div>
        </FormSection>

        <FormSection
          title="Approval Thresholds"
          description="Self-approval and automatic approval are strictly disabled across all tiers."
          icon={ShieldCheck}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label={`Tier 1 Maximum (${form.currency})`} htmlFor="tier1-max">
                <input
                  id="tier1-max"
                  className={`${formInputClass} font-mono`}
                  type="number"
                  min="0"
                  value={form.tier1MaxAmount}
                  onChange={(e) => setForm({ ...form, tier1MaxAmount: e.target.value })}
                />
              </FormField>
              <FormField label={`Tier 2 Maximum (${form.currency})`} htmlFor="tier2-max">
                <input
                  id="tier2-max"
                  className={`${formInputClass} font-mono`}
                  type="number"
                  min="0"
                  value={form.tier2MaxAmount}
                  onChange={(e) => setForm({ ...form, tier2MaxAmount: e.target.value })}
                />
              </FormField>
            </div>

            <div className="bg-primary-soft border border-border-strong rounded-lg p-4 text-xs text-heading space-y-1.5">
              <div>
                Up to <span className="font-mono font-semibold">{formatCurrency(t1Num, form.currency as CurrencyCode)}</span> → Manager
              </div>
              <div>
                Above <span className="font-mono font-semibold">{formatCurrency(t1Num, form.currency as CurrencyCode)}</span> up to{' '}
                <span className="font-mono font-semibold">{formatCurrency(t2Num, form.currency as CurrencyCode)}</span> → Manager, then Finance Officer
              </div>
              <div>
                Above <span className="font-mono font-semibold">{formatCurrency(t2Num, form.currency as CurrencyCode)}</span> → Manager, Finance Officer, then Admin
              </div>
            </div>
          </div>
        </FormSection>

        <FormSection
          title="Stage SLA Rules (Business Days)"
          description="Business days are calculated Monday to Friday. Deliveries track expected date; payments track due date."
          icon={Clock}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField label="Approval SLA (Days)" htmlFor="sla-approval">
              <input
                id="sla-approval"
                className={`${formInputClass} font-mono`}
                type="number"
                min="1"
                max="90"
                value={form.slaApprovalDays}
                onChange={(e) => setForm({ ...form, slaApprovalDays: e.target.value })}
              />
            </FormField>
            <FormField label="PO Creation SLA (Days)" htmlFor="sla-po">
              <input
                id="sla-po"
                className={`${formInputClass} font-mono`}
                type="number"
                min="1"
                max="90"
                value={form.slaPoCreationDays}
                onChange={(e) => setForm({ ...form, slaPoCreationDays: e.target.value })}
              />
            </FormField>
            <FormField label="Invoice Verification SLA (Days)" htmlFor="sla-inv">
              <input
                id="sla-inv"
                className={`${formInputClass} font-mono`}
                type="number"
                min="1"
                max="90"
                value={form.slaInvoiceVerificationDays}
                onChange={(e) => setForm({ ...form, slaInvoiceVerificationDays: e.target.value })}
              />
            </FormField>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg disabled:opacity-60 transition-colors"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              {saving ? 'Saving...' : 'Save Rules & Defaults'}
            </button>
          </div>
        </FormSection>
      </form>

      {providerInfo && (
        <div className="max-w-4xl">
          <FormSection
            title="Active AI Provider Abstraction"
            description="All LLM and embedding calls run exclusively through the server layer."
            icon={Cpu}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="border border-border-subtle bg-surface-subtle rounded-lg p-3.5">
                <div className="text-muted font-medium">Language Model Provider</div>
                <div className="mt-1 font-semibold text-heading font-mono">
                  {providerInfo.llm.provider} · {providerInfo.llm.model}
                </div>
              </div>
              <div className="border border-border-subtle bg-surface-subtle rounded-lg p-3.5">
                <div className="text-muted font-medium">Embedding Model Provider</div>
                <div className="mt-1 font-semibold text-heading font-mono">
                  {providerInfo.embedding.provider} · {providerInfo.embedding.model}
                </div>
              </div>
            </div>
          </FormSection>
        </div>
      )}
    </PageLayout>
  );
}
