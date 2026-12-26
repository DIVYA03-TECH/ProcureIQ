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
  Building2,
  Calendar,
  CheckCircle2,
  IndianRupee,
  ShoppingCart,
  Store,
  Timer,
} from 'lucide-react';
import { ChartCard } from '../components/ChartCard.tsx';
import { DataTable } from '../components/DataTable.tsx';
import { PageLayout } from '../components/PageLayout.tsx';
import { StatTile } from '../components/StatTile.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useErpData } from '../contexts/ErpDataContext.tsx';
import { theme } from '../theme.ts';
import { formatCompactCurrency, formatCurrency } from '../utils/business.ts';

const CHART_COLORS = theme.colors.charts;

type RangeKey = 'all' | '30d' | '90d' | 'ytd';

function getCutoff(range: RangeKey): string | null {
  if (range === 'all') return null;
  const now = new Date();
  if (range === 'ytd') return `${now.getFullYear()}-01-01`;
  const days = range === '30d' ? 30 : 90;
  return new Date(now.getTime() - days * 86400000).toISOString().slice(0, 10);
}

export function ProcurementAnalyticsPage() {
  const { settings } = useAuth();
  const { purchaseOrders, vendors, departments } = useErpData();
  const [range, setRange] = useState<RangeKey>('all');
  const [deptFilter, setDeptFilter] = useState('');

  const cutoff = getCutoff(range);

  const filteredPos = useMemo(
    () =>
      purchaseOrders.filter((po) => {
        if (cutoff && po.orderDate.slice(0, 10) < cutoff) return false;
        if (deptFilter && po.departmentId !== deptFilter) return false;
        return true;
      }),
    [purchaseOrders, cutoff, deptFilter]
  );

  const vendorStats = useMemo(() => {
    const map = new Map<
      string,
      { id: string; vendor: string; poCount: number; totalSpend: number; completed: number }
    >();
    for (const po of filteredPos) {
      if (po.status === 'Cancelled') continue;
      const curr = map.get(po.vendorId) || {
        id: po.vendorId,
        vendor: po.vendorName,
        poCount: 0,
        totalSpend: 0,
        completed: 0,
      };
      curr.poCount += 1;
      curr.totalSpend += po.totalAmount;
      if (po.status === 'Completed' || po.status === 'Received') curr.completed += 1;
      map.set(po.vendorId, curr);
    }
    return Array.from(map.values()).sort((a, b) => b.totalSpend - a.totalSpend);
  }, [filteredPos]);

  const activePos = filteredPos.filter((p) => p.status !== 'Cancelled');
  const totalSpend = activePos.reduce((s, p) => s + p.totalAmount, 0);
  const fulfilled = activePos.filter((p) => p.status === 'Completed' || p.status === 'Received').length;
  const fulfillRate = activePos.length > 0 ? Math.round((fulfilled / activePos.length) * 100) : null;

  return (
    <PageLayout
      hero={{
        title: 'Procurement Analytics',
        description:
          'Analyze vendor spend concentration, order fulfillment rate, and active supplier commitments.',
        illustration: 'analytics-procurement',
        rightSlot: (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 bg-surface border border-border-subtle p-1 rounded-lg">
              <Calendar className="w-3.5 h-3.5 text-muted ml-1.5" aria-hidden="true" />
              {(['all', '30d', '90d', 'ytd'] as RangeKey[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setRange(k)}
                  aria-pressed={range === k}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                    range === k ? 'bg-primary text-white' : 'text-body hover:bg-canvas'
                  }`}
                >
                  {k === 'all' ? 'All' : k === 'ytd' ? 'YTD' : k.toUpperCase()}
                </button>
              ))}
            </div>
            <select
              aria-label="Filter by department"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-surface border border-border-strong rounded-lg"
            >
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        ),
      }}
      tiles={
        <>
          <StatTile
            label="Active Vendors"
            value={vendors.length > 0 ? vendors.filter((v) => v.status === 'Active').length : null}
            emptyHint="Add vendors to track"
            hint="Eligible suppliers"
            tone="teal"
            icon={Store}
          />
          <StatTile
            label="Total Committed Spend"
            value={activePos.length > 0 ? formatCompactCurrency(totalSpend, settings.currency) : null}
            emptyHint="Appears from POs"
            hint="Excludes cancelled POs"
            tone="teal"
            icon={IndianRupee}
          />
          <StatTile
            label="PO Fulfillment Rate"
            value={fulfillRate !== null ? `${fulfillRate}%` : null}
            emptyHint="Appears from POs"
            hint="Received / completed"
            tone="green"
            icon={CheckCircle2}
          />
          <StatTile
            label="Active POs"
            value={activePos.length}
            hint="In selected period"
            tone="warm"
            icon={ShoppingCart}
          />
        </>
      }
    >
      <ChartCard
        title="Top Vendors by Spend"
        units={settings.currency}
        hasData={vendorStats.length > 0}
        emptyHint="Record Purchase Orders to compare vendor spend."
        emptyIllustration="analytics-procurement"
        legend={[{ label: 'Total Spend', color: CHART_COLORS[0] }]}
        summary={
          vendorStats.length > 0
            ? `Top vendor: ${vendorStats[0].vendor} (${formatCurrency(vendorStats[0].totalSpend, settings.currency)}).`
            : undefined
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={vendorStats.slice(0, 8)}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-subtle)" />
            <XAxis dataKey="vendor" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
            <Tooltip formatter={(val) => formatCurrency(Number(val), settings.currency)} />
            <Bar
              dataKey="totalSpend"
              fill={CHART_COLORS[0]}
              radius={[4, 4, 0, 0]}
              animationDuration={700}
              animationEasing="ease-out"
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <DataTable
        rows={vendorStats}
        searchPlaceholder="Search vendor name..."
        searchKeys={(r) => r.vendor}
        emptyIllustration="analytics-procurement"
        emptyTitle="No procurement spend yet"
        emptyDescription="Spend by vendor populates from recorded Purchase Orders."
        columns={[
          {
            key: 'vendor',
            label: 'Vendor',
            sortable: true,
            sortValue: (r) => r.vendor,
            render: (r) => <span className="font-medium text-heading">{r.vendor}</span>,
          },
          {
            key: 'po',
            label: 'PO Count',
            align: 'right',
            sortable: true,
            sortValue: (r) => r.poCount,
            render: (r) => <span className="font-mono text-xs">{r.poCount}</span>,
          },
          {
            key: 'done',
            label: 'Received / Completed',
            align: 'right',
            render: (r) => <span className="font-mono text-xs">{r.completed}</span>,
          },
          {
            key: 'spend',
            label: 'Total Spend',
            align: 'right',
            sortable: true,
            sortValue: (r) => r.totalSpend,
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-heading">
                {formatCurrency(r.totalSpend, settings.currency)}
              </span>
            ),
          },
        ]}
      />
    </PageLayout>
  );
}

export function ProcessPerformancePage() {
  const { processLogs, invoices, departments } = useErpData();
  const [deptFilter, setDeptFilter] = useState('');

  const filteredLogs = useMemo(
    () => processLogs.filter((l) => (!deptFilter ? true : l.departmentId === deptFilter)),
    [processLogs, deptFilter]
  );

  const mismatchCount = invoices.filter((i) => i.verificationStatus === 'Mismatch').length;
  const breachCount = filteredLogs.filter((l) => (l.delayBusinessDays ?? 0) > 0).length;

  const byStage = useMemo(() => {
    const map = new Map<string, { stage: string; total: number; count: number; breached: number }>();
    for (const l of filteredLogs) {
      if (typeof l.durationBusinessDays !== 'number') continue;
      const curr = map.get(l.stage) || { stage: l.stage, total: 0, count: 0, breached: 0 };
      curr.total += l.durationBusinessDays;
      curr.count += 1;
      if ((l.delayBusinessDays ?? 0) > 0) curr.breached += 1;
      map.set(l.stage, curr);
    }
    return Array.from(map.values()).map((x) => ({
      stage: x.stage,
      avgDays: Number((x.total / x.count).toFixed(2)),
      breached: x.breached,
    }));
  }, [filteredLogs]);

  const avgAll =
    filteredLogs.filter((l) => typeof l.durationBusinessDays === 'number').length > 0
      ? filteredLogs.reduce((s, l) => s + Number(l.durationBusinessDays ?? 0), 0) /
        filteredLogs.filter((l) => typeof l.durationBusinessDays === 'number').length
      : null;

  return (
    <PageLayout
      hero={{
        title: 'Process Performance',
        description:
          'Evaluate stage turnaround times, invoice matching exceptions, and SLA breach frequency.',
        illustration: 'analytics-performance',
        rightSlot: (
          <select
            aria-label="Filter by department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-surface border border-border-strong rounded-lg"
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        ),
      }}
      tiles={
        <>
          <StatTile
            label="Stage Logs Analyzed"
            value={filteredLogs.length > 0 ? filteredLogs.length : null}
            emptyHint="Tracks once stages run"
            hint="Completed transitions"
            tone="teal"
            icon={Activity}
          />
          <StatTile
            label="Avg Stage Time"
            value={avgAll !== null ? `${avgAll.toFixed(1)}d` : null}
            emptyHint="Tracks once stages run"
            hint="Business days per stage"
            tone="teal"
            icon={Timer}
          />
          <StatTile
            label="Invoice Mismatches"
            value={invoices.length > 0 ? mismatchCount : null}
            emptyHint="Appears from invoices"
            hint="3-way match exceptions"
            tone="amber"
            icon={AlertTriangle}
            alert={mismatchCount > 0}
          />
          <StatTile
            label="SLA Breaches"
            value={filteredLogs.length > 0 ? breachCount : null}
            emptyHint="Tracks once stages run"
            hint="Overdue stage logs"
            tone="red"
            icon={AlertTriangle}
            alert={breachCount > 0}
          />
        </>
      }
    >
      <ChartCard
        title="Average Processing Time by Stage"
        units="business days"
        hasData={byStage.length > 0}
        emptyHint="Average stage durations appear automatically once workflow transactions progress."
        emptyIllustration="analytics-performance"
        legend={[
          { label: 'Avg Days', color: CHART_COLORS[1] },
        ]}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={byStage}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-subtle)" />
            <XAxis dataKey="stage" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
            <Tooltip />
            <Bar
              dataKey="avgDays"
              fill={CHART_COLORS[1]}
              radius={[4, 4, 0, 0]}
              animationDuration={700}
              animationEasing="ease-out"
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </PageLayout>
  );
}

export function DepartmentAnalyticsPage() {
  const { settings } = useAuth();
  const { departments, purchaseRequests, purchaseOrders, processLogs } = useErpData();

  const rows = useMemo(() => {
    return departments.map((d) => {
      const prs = purchaseRequests.filter((p) => p.departmentId === d.id);
      const pos = purchaseOrders.filter((p) => p.departmentId === d.id && p.status !== 'Cancelled');
      const logs = processLogs.filter(
        (l) => l.departmentId === d.id && typeof l.durationBusinessDays === 'number'
      );
      const avgDays =
        logs.length > 0
          ? logs.reduce((s, l) => s + Number(l.durationBusinessDays ?? 0), 0) / logs.length
          : null;
      return {
        id: d.id,
        name: d.name,
        code: d.code,
        prCount: prs.length,
        poCount: pos.length,
        spend: pos.reduce((s, p) => s + p.totalAmount, 0),
        avgDays,
      };
    });
  }, [departments, purchaseRequests, purchaseOrders, processLogs]);

  const totalSpend = rows.reduce((s, r) => s + r.spend, 0);
  const totalPrs = rows.reduce((s, r) => s + r.prCount, 0);
  const totalPos = rows.reduce((s, r) => s + r.poCount, 0);

  return (
    <PageLayout
      hero={{
        title: 'Department Analytics',
        description:
          'Compare procurement spend, requisition volume, PO counts, and average processing time per department.',
        illustration: 'analytics-departments',
      }}
      tiles={
        <>
          <StatTile label="Departments" value={departments.length} hint="Active units" tone="teal" icon={Building2} />
          <StatTile label="Total PRs" value={totalPrs} hint="Across departments" tone="warm" icon={Activity} />
          <StatTile label="Total POs" value={totalPos} hint="Active orders" tone="teal" icon={ShoppingCart} />
          <StatTile
            label="Total Spend"
            value={totalPos > 0 ? formatCompactCurrency(totalSpend, settings.currency) : null}
            emptyHint="Appears from POs"
            hint="Combined commitments"
            tone="green"
            icon={IndianRupee}
          />
        </>
      }
    >
      <ChartCard
        title="Spend Comparison by Department"
        units={settings.currency}
        hasData={rows.some((r) => r.spend > 0)}
        emptyHint="Department spend charts populate once active Purchase Orders exist."
        emptyIllustration="analytics-departments"
        legend={[{ label: 'PO Spend', color: CHART_COLORS[0] }]}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows.filter((r) => r.spend > 0)}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-subtle)" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
            <Tooltip formatter={(val) => formatCurrency(Number(val), settings.currency)} />
            <Bar
              dataKey="spend"
              fill={CHART_COLORS[0]}
              radius={[4, 4, 0, 0]}
              animationDuration={700}
              animationEasing="ease-out"
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <DataTable
        rows={rows}
        searchPlaceholder="Search department code or name..."
        searchKeys={(r) => `${r.code} ${r.name}`}
        emptyIllustration="analytics-departments"
        emptyTitle="No department analytics yet"
        emptyDescription="Add departments and record transactions to compare performance."
        columns={[
          {
            key: 'code',
            label: 'Code',
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-primary">{r.code}</span>
            ),
          },
          {
            key: 'name',
            label: 'Department',
            sortable: true,
            sortValue: (r) => r.name,
            render: (r) => <span className="font-medium text-heading">{r.name}</span>,
          },
          {
            key: 'pr',
            label: 'PRs',
            align: 'right',
            sortable: true,
            sortValue: (r) => r.prCount,
            render: (r) => <span className="font-mono text-xs">{r.prCount}</span>,
          },
          {
            key: 'po',
            label: 'POs',
            align: 'right',
            sortable: true,
            sortValue: (r) => r.poCount,
            render: (r) => <span className="font-mono text-xs">{r.poCount}</span>,
          },
          {
            key: 'spend',
            label: 'PO Spend',
            align: 'right',
            sortable: true,
            sortValue: (r) => r.spend,
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-heading">
                {formatCurrency(r.spend, settings.currency)}
              </span>
            ),
          },
          {
            key: 'avg',
            label: 'Avg Days',
            align: 'right',
            render: (r) => (
              <span className="font-mono text-xs">
                {r.avgDays !== null ? r.avgDays.toFixed(1) : '—'}
              </span>
            ),
          },
        ]}
      />
    </PageLayout>
  );
}
