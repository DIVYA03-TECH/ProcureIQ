import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Play,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState.tsx';
import { FilterBar } from '../components/FilterBar.tsx';
import { PageLayout } from '../components/PageLayout.tsx';
import { StatTile } from '../components/StatTile.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useErpData } from '../contexts/ErpDataContext.tsx';
import { useToast } from '../contexts/ToastContext.tsx';
import { apiPostJson } from '../services/api.ts';
import { saveAiInsights, updateInsightStatus } from '../services/erpService.ts';
import type { AiInsight } from '../types/erp.ts';
import { formatDisplayDate } from '../utils/business.ts';

interface AnalystResponse {
  insights: Array<Omit<AiInsight, 'id' | 'createdByUid' | 'createdAt' | 'status'>>;
  note?: string;
  usedAi: boolean;
}

export function AiInsightsPage() {
  const { profile, settings } = useAuth();
  const {
    aiInsights,
    purchaseRequests,
    purchaseOrders,
    invoices,
    processLogs,
    refreshAll,
  } = useErpData();
  const { toast } = useToast();
  const [running, setRunning] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('');

  const runAnalysis = async (mode: 'rules' | 'daily' | 'weekly') => {
    if (!profile) return;
    setRunning(mode);
    setNote(null);
    try {
      const res = await apiPostJson<AnalystResponse>('/api/ai-insights/analyze', {
        mode,
        snapshot: {
          userRole: profile.role,
          currency: settings.currency,
          purchaseRequests: purchaseRequests.map((p) => ({
            prNumber: p.prNumber,
            status: p.status,
            totalAmount: p.totalAmount,
          })),
          purchaseOrders: purchaseOrders.map((p) => ({
            poNumber: p.poNumber,
            status: p.status,
            totalAmount: p.totalAmount,
            expectedDeliveryDate: p.expectedDeliveryDate,
          })),
          invoices: invoices.map((i) => ({
            invoiceNumber: i.invoiceNumber,
            verificationStatus: i.verificationStatus,
            paymentStatus: i.paymentStatus,
            dueDate: i.dueDate,
            duplicateFlag: i.duplicateFlag,
            missingGrnFlag: i.missingGrnFlag,
          })),
          processLogs: processLogs.map((l) => ({
            refNumber: l.refNumber,
            stage: l.stage,
            status: l.status,
            delayBusinessDays: l.delayBusinessDays,
          })),
        },
      });
      if (res.note) setNote(res.note);
      if (res.insights.length > 0) {
        await saveAiInsights(profile, res.insights);
        await refreshAll();
        toast.success(`Generated ${res.insights.length} insight(s).`);
      } else {
        toast.info(res.note || 'No exceptions detected from current records.');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Process analyst failed.');
    } finally {
      setRunning(null);
    }
  };

  const handleStatus = async (ins: AiInsight, status: AiInsight['status']) => {
    if (!profile) return;
    try {
      await updateInsightStatus(profile, ins.id, status);
      await refreshAll();
      toast.success(`Marked ${status}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update status.');
    }
  };

  const counts = useMemo(
    () => ({
      total: aiInsights.length,
      open: aiInsights.filter((i) => i.status === 'Open').length,
      high: aiInsights.filter((i) => i.severity === 'Warning' || i.severity === 'Critical').length,
      resolved: aiInsights.filter((i) => i.status === 'Resolved').length,
    }),
    [aiInsights]
  );

  const filteredInsights = useMemo(() => {
    return aiInsights.filter((ins) => {
      if (activeFilter !== 'all' && ins.status !== activeFilter) return false;
      if (severityFilter && ins.severity !== severityFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${ins.title} ${ins.summary} ${ins.type} ${(ins.evidenceRefs ?? []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [aiInsights, activeFilter, severityFilter, search]);

  return (
    <PageLayout
      hero={{
        title: 'AI Insights',
        description:
          'Rule-based SLA, bottleneck, and mismatch detection with optional executive summaries. All recommendations require human review.',
        illustration: 'ai-insights',
        primaryAction: {
          label: running === 'rules' ? 'Running...' : 'Run Rule Checks',
          icon: Play,
          onClick: () => void runAnalysis('rules'),
          disabled: Boolean(running),
        },
        rightSlot: (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={Boolean(running)}
              onClick={() => void runAnalysis('daily')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-heading bg-white border border-border-strong rounded-lg hover:bg-primary-soft disabled:opacity-50 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-primary" aria-hidden="true" />
              {running === 'daily' ? 'Generating...' : 'Daily Summary'}
            </button>
            <button
              type="button"
              disabled={Boolean(running)}
              onClick={() => void runAnalysis('weekly')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-heading bg-white border border-border-strong rounded-lg hover:bg-primary-soft disabled:opacity-50 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-accent-teal" aria-hidden="true" />
              {running === 'weekly' ? 'Generating...' : 'Weekly Summary'}
            </button>
          </div>
        ),
      }}
      banner={
        note ? (
          <div className="p-3.5 rounded-xl bg-primary-soft border border-border-strong text-xs font-medium text-heading">
            {note}
          </div>
        ) : undefined
      }
      tiles={
        <>
          <StatTile
            label="Total Insights"
            value={counts.total}
            hint="Generated findings"
            tone="teal"
            icon={Lightbulb}
            active={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
          />
          <StatTile
            label="Open"
            value={counts.open}
            hint="Pending review"
            tone="amber"
            icon={ShieldAlert}
            alert={counts.open > 0}
            active={activeFilter === 'Open'}
            onClick={() => setActiveFilter('Open')}
          />
          <StatTile
            label="Warning / Critical"
            value={counts.high}
            hint="Priority findings"
            tone="red"
            icon={AlertTriangle}
            alert={counts.high > 0}
          />
          <StatTile
            label="Resolved"
            value={counts.resolved}
            hint="Closed findings"
            tone="green"
            icon={CheckCircle2}
            active={activeFilter === 'Resolved'}
            onClick={() => setActiveFilter('Resolved')}
          />
        </>
      }
    >
      <div className="card-surface overflow-hidden">
        <FilterBar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search insight title, summary, evidence..."
          filterOptions={[
            { label: 'Open', value: 'Open', count: aiInsights.filter((i) => i.status === 'Open').length },
            { label: 'Acknowledged', value: 'Acknowledged', count: aiInsights.filter((i) => i.status === 'Acknowledged').length },
            { label: 'Resolved', value: 'Resolved', count: aiInsights.filter((i) => i.status === 'Resolved').length },
          ]}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          includeAll
          allCount={aiInsights.length}
          moreFiltersActiveCount={severityFilter ? 1 : 0}
          onClearMoreFilters={() => setSeverityFilter('')}
          moreFiltersContent={
            <label className="block text-xs">
              <span className="font-medium text-body">Severity</span>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="mt-1 block w-40 px-2.5 py-1.5 text-xs bg-white border border-border-strong rounded-lg"
              >
                <option value="">All severities</option>
                <option value="Info">Info</option>
                <option value="Warning">Warning</option>
                <option value="Critical">Critical</option>
              </select>
            </label>
          }
        />

        {filteredInsights.length === 0 ? (
          <EmptyState
            illustration="ai-insights"
            title={aiInsights.length === 0 ? 'No AI insights yet' : 'No matching insights'}
            description={
              aiInsights.length === 0
                ? 'Run rule checks or generate a daily/weekly summary once transaction records exist.'
                : 'Try adjusting your search or filter selections.'
            }
            actionLabel={aiInsights.length === 0 ? 'Run Rule Checks' : undefined}
            onAction={aiInsights.length === 0 ? () => void runAnalysis('rules') : undefined}
          />
        ) : (
          <div className="p-4 space-y-3 bg-canvas/40">
            {filteredInsights.map((ins) => (
              <article key={ins.id} className="card-surface p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="font-medium text-accent-teal">{ins.type}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{formatDisplayDate(ins.createdAt)}</span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-heading">{ins.title}</h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status="Human review required" tone="warm" label="Human review required" />
                    <StatusBadge status={ins.severity} />
                    <StatusBadge status={ins.status} />
                  </div>
                </div>

                <p className="text-sm text-body leading-relaxed whitespace-pre-wrap">{ins.summary}</p>

                {ins.recommendation && (
                  <div className="rounded-lg bg-primary-soft border border-border-strong px-3.5 py-2.5 text-xs text-heading leading-relaxed">
                    <span className="font-semibold text-primary">Recommended action: </span>
                    {ins.recommendation}
                  </div>
                )}

                <div className="pt-2 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
                  <div className="font-mono">
                    {(ins.evidenceRefs?.length ?? 0) > 0 && `Evidence: ${ins.evidenceRefs?.join(', ')}`}
                    {(ins.policyRefs?.length ?? 0) > 0 && ` · Policy: ${ins.policyRefs?.join(', ')}`}
                  </div>
                  {['Admin', 'Manager', 'Finance Officer'].includes(profile?.role ?? '') &&
                    ins.status !== 'Resolved' && (
                      <div className="flex items-center gap-2">
                        {ins.status === 'Open' && (
                          <button
                            type="button"
                            onClick={() => void handleStatus(ins, 'Acknowledged')}
                            className="px-3 py-1.5 font-medium border border-border-strong rounded-lg hover:bg-primary-soft text-heading transition-colors"
                          >
                            Acknowledge
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleStatus(ins, 'Resolved')}
                          className="px-3 py-1.5 font-semibold bg-primary hover:bg-primary-hover text-white rounded-lg transition-colors"
                        >
                          Mark Resolved
                        </button>
                      </div>
                    )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </PageLayout>
  );
}
