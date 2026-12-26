import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  GitBranch,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import { ChartCard } from '../components/ChartCard.tsx';
import { DataTable } from '../components/DataTable.tsx';
import { Modal } from '../components/Modal.tsx';
import { PageLayout } from '../components/PageLayout.tsx';
import { StatTile } from '../components/StatTile.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { useErpData } from '../contexts/ErpDataContext.tsx';
import { theme } from '../theme.ts';
import type { PurchaseRequest, WorkflowStage } from '../types/erp.ts';
import { formatDisplayDate } from '../utils/business.ts';

const STAGES: WorkflowStage[] = [
  'Requisition',
  'Approval',
  'PO',
  'Goods Receipt',
  'Invoice Verification',
  'Payment',
];

const CHART_COLORS = theme.colors.charts;

export function WorkflowTrackerPage() {
  const { purchaseRequests, purchaseOrders, goodsReceipts, invoices, payments, processLogs, departments, loading } =
    useErpData();
  const [selectedPr, setSelectedPr] = useState<PurchaseRequest | null>(null);
  const [activeFilter, setActiveFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('');

  const filteredRows = useMemo(
    () => purchaseRequests.filter((pr) => (!deptFilter ? true : pr.departmentId === deptFilter)),
    [purchaseRequests, deptFilter]
  );

  const stageTimeline = useMemo(() => {
    if (!selectedPr) return [];
    const po = purchaseOrders.find((p) => p.prId === selectedPr.id);
    const grn = po ? goodsReceipts.find((g) => g.poId === po.id) : undefined;
    const inv = po ? invoices.find((i) => i.poId === po.id) : undefined;
    const pay = inv ? payments.find((p) => p.invoiceId === inv.id) : undefined;

    return STAGES.map((stage) => {
      const log = processLogs.find(
        (l) =>
          (l.prId === selectedPr.id ||
            l.entityId === selectedPr.id ||
            (po && l.entityId === po.id) ||
            (grn && l.entityId === grn.id) ||
            (inv && l.entityId === inv.id) ||
            (pay && l.entityId === pay.id)) &&
          l.stage === stage
      );

      let status = 'Pending';
      let ref = '—';
      if (stage === 'Requisition') {
        status = selectedPr.status === 'Draft' ? 'Current' : 'Completed';
        ref = selectedPr.prNumber;
      } else if (stage === 'Approval') {
        status =
          selectedPr.status === 'Approved'
            ? 'Completed'
            : selectedPr.status === 'Rejected'
            ? 'Failed'
            : selectedPr.status === 'Pending'
            ? 'Current'
            : 'Pending';
        ref = selectedPr.prNumber;
      } else if (stage === 'PO') {
        status = po ? 'Completed' : selectedPr.status === 'Approved' ? 'Current' : 'Pending';
        ref = po?.poNumber || '—';
      } else if (stage === 'Goods Receipt') {
        status = grn
          ? grn.inspectionStatus === 'Rejected'
            ? 'Failed'
            : 'Completed'
          : po
          ? 'Current'
          : 'Pending';
        ref = grn?.grnNumber || '—';
      } else if (stage === 'Invoice Verification') {
        status = inv
          ? inv.verificationStatus === 'Mismatch' || inv.verificationStatus === 'Rejected'
            ? 'Failed'
            : inv.verificationStatus === 'Verified'
            ? 'Completed'
            : 'Current'
          : grn
          ? 'Current'
          : 'Pending';
        ref = inv?.invoiceNumber || '—';
      } else if (stage === 'Payment') {
        status = pay
          ? pay.status === 'Paid'
            ? 'Completed'
            : pay.status === 'Failed'
            ? 'Failed'
            : 'Current'
          : inv?.verificationStatus === 'Verified'
          ? 'Current'
          : 'Pending';
        ref = pay?.paymentRef || '—';
      }
      if (log?.status === 'Delayed') status = 'Delayed';

      return {
        stage,
        ref,
        status,
        startedAt: log?.startedAt,
        endedAt: log?.endedAt,
        duration: log?.durationBusinessDays,
        delay: log?.delayBusinessDays,
        assignee: log?.assigneeName || '—',
      };
    });
  }, [selectedPr, purchaseOrders, goodsReceipts, invoices, payments, processLogs]);

  const counts = useMemo(
    () => ({
      total: purchaseRequests.length,
      inProgress: purchaseRequests.filter((p) => p.status === 'Pending').length,
      approved: purchaseRequests.filter((p) => p.status === 'Approved').length,
      delayedLogs: processLogs.filter((l) => l.status === 'Delayed' || (l.delayBusinessDays ?? 0) > 0).length,
    }),
    [purchaseRequests, processLogs]
  );

  return (
    <PageLayout
      hero={{
        title: 'Workflow Tracker',
        description:
          'Inspect the complete Requisition → Approval → PO → Goods Receipt → Invoice → Payment timeline for every transaction.',
        illustration: 'workflow-tracker',
      }}
      tiles={
        <>
          <StatTile
            label="Tracked Requests"
            value={counts.total}
            hint="End-to-end journeys"
            tone="teal"
            icon={GitBranch}
            active={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
          />
          <StatTile
            label="In Approval"
            value={counts.inProgress}
            hint="Awaiting decision"
            tone="amber"
            icon={Clock}
            active={activeFilter === 'Pending'}
            onClick={() => setActiveFilter('Pending')}
          />
          <StatTile
            label="Approved"
            value={counts.approved}
            hint="Converted or ready"
            tone="green"
            icon={CheckCircle2}
            active={activeFilter === 'Approved'}
            onClick={() => setActiveFilter('Approved')}
          />
          <StatTile
            label="Delayed Stage Logs"
            value={counts.delayedLogs}
            hint="SLA threshold exceeded"
            tone="red"
            icon={AlertTriangle}
            alert={counts.delayedLogs > 0}
          />
        </>
      }
    >
      <DataTable
        rows={filteredRows}
        loading={loading}
        searchPlaceholder="Search PR number or department..."
        searchKeys={(r) => `${r.prNumber} ${r.departmentName ?? ''} ${r.employeeName}`}
        filterOptions={[
          { label: 'Draft', value: 'Draft' },
          { label: 'Pending', value: 'Pending' },
          { label: 'Approved', value: 'Approved' },
          { label: 'Rejected', value: 'Rejected' },
        ]}
        filterFn={(r, f) => r.status === f}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        moreFiltersActiveCount={deptFilter ? 1 : 0}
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
        emptyIllustration="workflow-tracker"
        emptyTitle="No workflow transactions yet"
        emptyDescription="Create a Purchase Request to track end-to-end stage progression."
        onRowClick={(r) => setSelectedPr(r)}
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
          { key: 'dept', label: 'Department', render: (r) => r.departmentName || '—' },
          {
            key: 'po',
            label: 'Linked PO',
            render: (r) => (
              <span className="font-mono text-xs text-muted">
                {purchaseOrders.find((p) => p.prId === r.id)?.poNumber || '—'}
              </span>
            ),
          },
          { key: 'status', label: 'PR Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'date',
            label: 'Required Date',
            sortable: true,
            sortValue: (r) => r.requiredDate,
            render: (r) => (
              <span className="font-mono text-xs text-muted">
                {formatDisplayDate(r.requiredDate)}
              </span>
            ),
          },
        ]}
      />

      <Modal
        open={Boolean(selectedPr)}
        title={selectedPr ? `Workflow Timeline · ${selectedPr.prNumber}` : ''}
        subtitle={selectedPr?.departmentName}
        onClose={() => setSelectedPr(null)}
        maxWidth="max-w-3xl"
        footer={
          <button
            type="button"
            onClick={() => setSelectedPr(null)}
            className="px-4 py-2 text-xs font-medium text-body bg-white border border-border-strong rounded-lg hover:bg-primary-soft transition-colors"
          >
            Close
          </button>
        }
      >
        <div className="divide-y divide-border-subtle border border-border-subtle rounded-xl overflow-hidden bg-white">
          {stageTimeline.map((st, idx) => {
            const dotCls =
              st.status === 'Completed'
                ? 'bg-status-green-bg border-status-green-text text-status-green-text'
                : st.status === 'Current'
                ? 'bg-primary border-primary text-white'
                : st.status === 'Delayed'
                ? 'bg-status-amber-bg border-status-amber-text text-status-amber-text'
                : st.status === 'Failed'
                ? 'bg-status-red-bg border-status-red-text text-status-red-text'
                : 'bg-white border-border-strong text-muted';
            return (
              <div
                key={st.stage}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-[200px]">
                  <span
                    className={`w-6 h-6 rounded-full border flex items-center justify-center font-bold text-[11px] shrink-0 ${dotCls}`}
                    aria-hidden="true"
                  >
                    {idx + 1}
                  </span>
                  <div>
                    <div className="font-semibold text-heading">{st.stage}</div>
                    <div className="font-mono text-muted">{st.ref}</div>
                  </div>
                </div>
                <div className="text-muted">Assignee: {st.assignee}</div>
                <div className="font-mono text-body tabular-nums">
                  {typeof st.duration === 'number' ? `${st.duration}d` : '—'}
                  {typeof st.delay === 'number' && st.delay > 0 ? ` (+${st.delay}d late)` : ''}
                </div>
                <StatusBadge status={st.status} />
              </div>
            );
          })}
        </div>
      </Modal>
    </PageLayout>
  );
}

export function ApprovalMonitoringPage() {
  const { processLogs, departments, loading } = useErpData();
  const [activeFilter, setActiveFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('');

  const rows = useMemo(
    () =>
      processLogs.filter(
        (l) => l.stage === 'Approval' && (!deptFilter ? true : l.departmentId === deptFilter)
      ),
    [processLogs, deptFilter]
  );

  const delayedCount = rows.filter((r) => (r.delayBusinessDays ?? 0) > 0).length;
  const onTimeCount = rows.filter((r) => (r.delayBusinessDays ?? 0) === 0).length;
  const avgDays =
    rows.length > 0
      ? rows.reduce((s, r) => s + Number(r.durationBusinessDays ?? 0), 0) / rows.length
      : null;

  return (
    <PageLayout
      hero={{
        title: 'Approval Monitoring',
        description:
          'Monitor approval stage turnaround time, assigned approvers, and SLA delays in business days.',
        illustration: 'approval-monitoring',
      }}
      tiles={
        <>
          <StatTile label="Approval Logs" value={rows.length} hint="Tracked decisions" tone="teal" icon={Activity} />
          <StatTile label="On-Time" value={onTimeCount} hint="Within SLA target" tone="green" icon={CheckCircle2} />
          <StatTile
            label="Delayed"
            value={delayedCount}
            hint="Exceeded SLA"
            tone="red"
            icon={AlertTriangle}
            alert={delayedCount > 0}
          />
          <StatTile
            label="Avg Turnaround"
            value={avgDays !== null ? `${avgDays.toFixed(1)}d` : null}
            emptyHint="No approvals yet"
            hint="Business days"
            tone="teal"
            icon={Timer}
          />
        </>
      }
    >
      <DataTable
        rows={rows}
        loading={loading}
        searchPlaceholder="Search reference, approver, department..."
        searchKeys={(r) => `${r.refNumber} ${r.departmentName ?? ''} ${r.assigneeName ?? ''}`}
        filterOptions={[
          { label: 'On Time', value: 'On Time' },
          { label: 'Delayed', value: 'Delayed' },
        ]}
        filterFn={(r, f) =>
          f === 'Delayed' ? r.status === 'Delayed' || (r.delayBusinessDays ?? 0) > 0 : r.status !== 'Delayed' && (r.delayBusinessDays ?? 0) === 0
        }
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        moreFiltersActiveCount={deptFilter ? 1 : 0}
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
        emptyIllustration="approval-monitoring"
        emptyTitle="No approval stage logs yet"
        emptyDescription="Approval durations and delays populate automatically as decisions are recorded."
        columns={[
          {
            key: 'ref',
            label: 'Reference',
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-primary">{r.refNumber}</span>
            ),
          },
          { key: 'dept', label: 'Department', render: (r) => r.departmentName || '—' },
          { key: 'asg', label: 'Approver', render: (r) => r.assigneeName || '—' },
          {
            key: 'dur',
            label: 'Duration (Days)',
            align: 'right',
            render: (r) => <span className="font-mono text-xs">{r.durationBusinessDays ?? 0}</span>,
          },
          {
            key: 'sla',
            label: 'SLA (Days)',
            align: 'right',
            render: (r) => <span className="font-mono text-xs">{r.slaBusinessDays ?? '—'}</span>,
          },
          {
            key: 'delay',
            label: 'Delay',
            align: 'right',
            render: (r) => (
              <span
                className={`font-mono text-xs ${
                  (r.delayBusinessDays ?? 0) > 0 ? 'text-status-red-text font-semibold' : 'text-muted'
                }`}
              >
                {r.delayBusinessDays ?? 0}d
              </span>
            ),
          },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </PageLayout>
  );
}

export function BottlenecksPage() {
  const { processLogs } = useErpData();
  const summary = useMemo(() => {
    const map = new Map<string, { stage: string; count: number; totalDur: number; delayed: number }>();
    for (const l of processLogs) {
      const curr = map.get(l.stage) || { stage: l.stage, count: 0, totalDur: 0, delayed: 0 };
      curr.count += 1;
      curr.totalDur += Number(l.durationBusinessDays ?? 0);
      if (l.status === 'Delayed' || (l.delayBusinessDays ?? 0) > 0) curr.delayed += 1;
      map.set(l.stage, curr);
    }
    return Array.from(map.values())
      .map((x) => ({
        id: x.stage,
        stage: x.stage,
        count: x.count,
        avgDuration: x.count > 0 ? Number((x.totalDur / x.count).toFixed(2)) : 0,
        delayed: x.delayed,
        delayRate: x.count > 0 ? (x.delayed / x.count) * 100 : 0,
      }))
      .sort((a, b) => b.delayed - a.delayed || b.avgDuration - a.avgDuration);
  }, [processLogs]);

  const topStage = summary[0];
  const totalDelayed = summary.reduce((s, x) => s + x.delayed, 0);

  return (
    <PageLayout
      hero={{
        title: 'Bottleneck Analysis',
        description:
          'Stages ranked by delay count and average business-day processing time to spotlight slowdowns.',
        illustration: 'bottlenecks',
      }}
      tiles={
        <>
          <StatTile label="Stages Tracked" value={summary.length} hint="Active workflow stages" tone="teal" icon={Activity} />
          <StatTile
            label="Total Delayed Logs"
            value={totalDelayed}
            hint="Across all stages"
            tone="red"
            icon={AlertTriangle}
            alert={totalDelayed > 0}
          />
          <StatTile
            label="Top Bottleneck"
            value={topStage ? topStage.stage : null}
            emptyHint="No stage logs yet"
            hint={topStage ? `${topStage.delayed} delayed` : undefined}
            tone="amber"
            icon={Clock}
          />
          <StatTile
            label="Highest Avg Time"
            value={topStage ? `${topStage.avgDuration.toFixed(1)}d` : null}
            emptyHint="Tracks once logged"
            hint="Business days"
            tone="teal"
            icon={Timer}
          />
        </>
      }
    >
      <ChartCard
        title="Average Processing Time by Stage"
        units="business days"
        hasData={summary.length > 0}
        emptyHint="Process more transactions across P2P stages to chart stage bottlenecks."
        emptyIllustration="bottlenecks"
        legend={[{ label: 'Avg Days', color: CHART_COLORS[0] }]}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={summary}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-subtle)" />
            <XAxis dataKey="stage" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
            <Tooltip />
            <Bar dataKey="avgDuration" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} animationDuration={700} animationEasing="ease-out" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <DataTable
        rows={summary}
        emptyIllustration="bottlenecks"
        emptyTitle="No bottleneck data yet"
        emptyDescription="Process more transactions across P2P stages to surface bottlenecks."
        columns={[
          {
            key: 'stage',
            label: 'Workflow Stage',
            render: (r) => <span className="font-semibold text-heading">{r.stage}</span>,
          },
          {
            key: 'count',
            label: 'Logs Tracked',
            align: 'right',
            render: (r) => <span className="font-mono text-xs">{r.count}</span>,
          },
          {
            key: 'avg',
            label: 'Avg Days',
            align: 'right',
            render: (r) => <span className="font-mono text-xs">{r.avgDuration.toFixed(2)}</span>,
          },
          {
            key: 'del',
            label: 'Delayed Count',
            align: 'right',
            render: (r) => (
              <span
                className={`font-mono text-xs ${r.delayed > 0 ? 'text-status-red-text font-semibold' : ''}`}
              >
                {r.delayed}
              </span>
            ),
          },
          {
            key: 'rate',
            label: 'Delay Rate',
            align: 'right',
            render: (r) => <span className="font-mono text-xs">{r.delayRate.toFixed(1)}%</span>,
          },
        ]}
      />
    </PageLayout>
  );
}

export function SlaMonitoringPage() {
  const { processLogs, departments, loading } = useErpData();
  const [deptFilter, setDeptFilter] = useState('');

  const delayed = useMemo(
    () =>
      processLogs.filter(
        (l) =>
          (l.status === 'Delayed' || (l.delayBusinessDays ?? 0) > 0) &&
          (!deptFilter ? true : l.departmentId === deptFilter)
      ),
    [processLogs, deptFilter]
  );

  const trackedCount = processLogs.filter((l) => typeof l.slaBusinessDays === 'number').length;
  const compliantCount = processLogs.filter(
    (l) => typeof l.slaBusinessDays === 'number' && Number(l.delayBusinessDays ?? 0) === 0
  ).length;
  const complianceRate = trackedCount > 0 ? Math.round((compliantCount / trackedCount) * 100) : null;

  return (
    <PageLayout
      hero={{
        title: 'SLA Monitoring',
        description:
          'Track transactions exceeding configured business-day SLA thresholds (Monday–Friday).',
        illustration: 'sla-monitoring',
      }}
      tiles={
        <>
          <StatTile
            label="SLA Compliance"
            value={complianceRate !== null ? `${complianceRate}%` : null}
            emptyHint="No SLA logs yet"
            hint="On-time completion rate"
            tone="green"
            icon={CheckCircle2}
          />
          <StatTile
            label="Active Breaches"
            value={delayed.length}
            hint="Overdue stage logs"
            tone="red"
            icon={ShieldAlert}
            alert={delayed.length > 0}
          />
          <StatTile label="SLA-Tracked Logs" value={trackedCount} hint="Measured stages" tone="teal" icon={Activity} />
          <StatTile label="On-Time Logs" value={compliantCount} hint="Met target days" tone="teal" icon={Timer} />
        </>
      }
    >
      <DataTable
        rows={delayed}
        loading={loading}
        searchPlaceholder="Search reference, stage, department..."
        searchKeys={(r) => `${r.refNumber} ${r.stage} ${r.departmentName ?? ''}`}
        moreFiltersActiveCount={deptFilter ? 1 : 0}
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
        emptyIllustration="sla-monitoring"
        emptyTitle="No SLA breaches recorded"
        emptyDescription="Delayed workflow stages will appear here whenever duration exceeds the configured SLA."
        columns={[
          {
            key: 'ref',
            label: 'Reference',
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-primary">{r.refNumber}</span>
            ),
          },
          { key: 'stage', label: 'Stage', render: (r) => r.stage },
          { key: 'dept', label: 'Department', render: (r) => r.departmentName || '—' },
          {
            key: 'dur',
            label: 'Actual Days',
            align: 'right',
            render: (r) => <span className="font-mono text-xs">{r.durationBusinessDays ?? '—'}</span>,
          },
          {
            key: 'sla',
            label: 'SLA Days',
            align: 'right',
            render: (r) => <span className="font-mono text-xs">{r.slaBusinessDays ?? '—'}</span>,
          },
          {
            key: 'delay',
            label: 'Overdue Days',
            align: 'right',
            render: (r) => (
              <span className="font-mono text-xs text-status-red-text font-semibold">
                +{r.delayBusinessDays ?? 0}d
              </span>
            ),
          },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </PageLayout>
  );
}
