import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Clock,
  FileText,
  IndianRupee,
  Plus,
  Receipt,
  Rocket,
  ShieldCheck,
  ShoppingCart,
  Timer,
} from 'lucide-react';
import { ChartCard } from '../components/ChartCard.tsx';
import { PageLayout } from '../components/PageLayout.tsx';
import { StatTile, type StatTone } from '../components/StatTile.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useErpData } from '../contexts/ErpDataContext.tsx';
import { theme } from '../theme.ts';
import type { NavRoute } from '../types/erp.ts';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDisplayDate,
  getMonthKey,
  isOverdue,
  toIsoDate,
} from '../utils/business.ts';

const CHART_COLORS = theme.colors.charts;

type DateRangeKey = 'all' | '7d' | '30d' | '90d' | 'ytd';

const DATE_RANGE_OPTIONS: Array<{ value: DateRangeKey; label: string }> = [
  { value: 'all', label: 'All time' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'ytd', label: 'This year' },
];

function getRangeCutoff(range: DateRangeKey): string | null {
  if (range === 'all') return null;
  const now = new Date();
  if (range === 'ytd') return `${now.getFullYear()}-01-01`;
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  const d = new Date(now.getTime() - days * 86400000);
  return d.toISOString().slice(0, 10);
}

function inRange(dateVal: string | undefined, cutoff: string | null): boolean {
  if (!cutoff) return true;
  if (!dateVal) return false;
  return dateVal.slice(0, 10) >= cutoff;
}

interface DashboardPageProps {
  onNavigate: (r: NavRoute, filter?: string) => void;
  onNewPurchaseRequest: () => void;
}

export function DashboardPage({ onNavigate, onNewPurchaseRequest }: DashboardPageProps) {
  const { profile, settings } = useAuth();
  const {
    departments,
    vendors,
    products,
    purchaseRequests,
    purchaseOrders,
    invoices,
    processLogs,
    aiInsights,
  } = useErpData();

  const [dateRange, setDateRange] = useState<DateRangeKey>('all');
  const cutoff = useMemo(() => getRangeCutoff(dateRange), [dateRange]);

  const isAdmin = profile?.role === 'Admin';
  const isEmployee = profile?.role === 'Employee';

  // Show setup banner for Admins only until core master data is set up (or transactions exist)
  const hasMasterSetup = departments.length > 0 && vendors.length > 0 && products.length > 0;
  const hasTransactions =
    purchaseRequests.length > 0 || purchaseOrders.length > 0 || invoices.length > 0;
  const showSetupBanner = isAdmin && !hasMasterSetup && !hasTransactions;

  const firstSetupRoute: NavRoute =
    departments.length === 0
      ? 'settings-departments'
      : vendors.length === 0
      ? 'vendors'
      : 'settings-products';

  const filteredPrs = useMemo(
    () =>
      purchaseRequests.filter((pr) =>
        inRange(pr.submittedAt || toIsoDate(pr.createdAt) || pr.requiredDate, cutoff)
      ),
    [purchaseRequests, cutoff]
  );

  const filteredPos = useMemo(
    () => purchaseOrders.filter((po) => inRange(po.orderDate, cutoff)),
    [purchaseOrders, cutoff]
  );

  const filteredInvoices = useMemo(
    () => invoices.filter((inv) => inRange(inv.invoiceDate, cutoff)),
    [invoices, cutoff]
  );

  const filteredLogs = useMemo(
    () => processLogs.filter((l) => inRange(l.startedAt, cutoff)),
    [processLogs, cutoff]
  );

  const metrics = useMemo(() => {
    const activePos = filteredPos.filter((p) => p.status !== 'Cancelled');
    const pendingRequests = filteredPrs.filter((p) => p.status === 'Pending').length;
    const delayedPos = activePos.filter((po) =>
      isOverdue(po.expectedDeliveryDate, ['Completed', 'Received'].includes(po.status))
    ).length;
    const spend = activePos.reduce((s, p) => s + p.totalAmount, 0);
    const pendingInvoices = filteredInvoices.filter(
      (i) => i.verificationStatus !== 'Verified' && i.verificationStatus !== 'Rejected'
    ).length;

    const logsWithDuration = filteredLogs.filter((l) => typeof l.durationBusinessDays === 'number');
    const avgStageDays =
      logsWithDuration.length > 0
        ? logsWithDuration.reduce((s, l) => s + Number(l.durationBusinessDays ?? 0), 0) /
          logsWithDuration.length
        : null;

    const slaTracked = filteredLogs.filter((l) => typeof l.slaBusinessDays === 'number');
    const slaMet = slaTracked.filter((l) => Number(l.delayBusinessDays ?? 0) === 0).length;
    const slaRate = slaTracked.length > 0 ? Math.round((slaMet / slaTracked.length) * 100) : null;

    return {
      totalPos: activePos.length,
      pendingRequests,
      pendingApprovals: pendingRequests,
      delayedPos,
      avgStageDays,
      slaRate,
      spend,
      pendingInvoices,
    };
  }, [filteredPrs, filteredPos, filteredInvoices, filteredLogs]);

  const monthlyPoData = useMemo(() => {
    const map = new Map<string, { month: string; count: number; spend: number }>();
    for (const po of filteredPos) {
      if (po.status === 'Cancelled') continue;
      const m = getMonthKey(po.orderDate);
      const curr = map.get(m) || { month: m, count: 0, spend: 0 };
      curr.count += 1;
      curr.spend += po.totalAmount;
      map.set(m, curr);
    }
    return Array.from(map.values());
  }, [filteredPos]);

  const deptSpendData = useMemo(() => {
    const map = new Map<string, { department: string; spend: number; count: number }>();
    for (const po of filteredPos) {
      if (po.status === 'Cancelled') continue;
      const key = po.departmentName || 'Unassigned';
      const curr = map.get(key) || { department: key, spend: 0, count: 0 };
      curr.spend += po.totalAmount;
      curr.count += 1;
      map.set(key, curr);
    }
    return Array.from(map.values())
      .sort((a, b) => b.spend - a.spend)
      .slice(0, 8);
  }, [filteredPos]);

  const poStatusData = useMemo(() => {
    const map = new Map<string, number>();
    for (const po of filteredPos) {
      map.set(po.status, (map.get(po.status) || 0) + 1);
    }
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [filteredPos]);

  const stageTimeData = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    for (const l of filteredLogs) {
      if (typeof l.durationBusinessDays !== 'number') continue;
      const curr = map.get(l.stage) || { total: 0, count: 0 };
      curr.total += l.durationBusinessDays;
      curr.count += 1;
      map.set(l.stage, curr);
    }
    return Array.from(map.entries()).map(([stage, v]) => ({
      stage,
      avgDays: Number((v.total / v.count).toFixed(2)),
    }));
  }, [filteredLogs]);

  const recentTx = useMemo(() => {
    const items: Array<{
      id: string;
      ref: string;
      type: string;
      party: string;
      amount: number;
      status: string;
      date: string;
      route: NavRoute;
    }> = [];
    filteredPrs.slice(0, 4).forEach((p) =>
      items.push({
        id: `pr-${p.id}`,
        ref: p.prNumber,
        type: 'PR',
        party: p.departmentName || p.employeeName,
        amount: p.totalAmount,
        status: p.status,
        date: p.requiredDate,
        route: 'purchase-requests',
      })
    );
    filteredPos.slice(0, 4).forEach((p) =>
      items.push({
        id: `po-${p.id}`,
        ref: p.poNumber,
        type: 'PO',
        party: p.vendorName,
        amount: p.totalAmount,
        status: p.status,
        date: p.orderDate,
        route: 'purchase-orders',
      })
    );
    filteredInvoices.slice(0, 4).forEach((i) =>
      items.push({
        id: `inv-${i.id}`,
        ref: i.invoiceNumber,
        type: 'Invoice',
        party: i.vendorName,
        amount: i.totalAmount,
        status: i.verificationStatus,
        date: i.invoiceDate,
        route: 'invoices',
      })
    );
    return items.slice(0, 8);
  }, [filteredPrs, filteredPos, filteredInvoices]);

  const rangeLabel = DATE_RANGE_OPTIONS.find((o) => o.value === dateRange)?.label ?? 'All time';

  const kpis: Array<{
    label: string;
    value: string | null;
    hint: string;
    emptyHint: string;
    tone: StatTone;
    icon: typeof Clock;
    alert?: boolean;
    route: NavRoute;
    filter?: string;
  }> = [
    // Urgent action KPIs first
    {
      label: 'Pending Approvals',
      value: filteredPrs.length > 0 ? String(metrics.pendingApprovals) : null,
      hint: dateRange !== 'all' ? `Awaiting decision · ${rangeLabel}` : 'Awaiting decision',
      emptyHint: 'Submit a PR to track',
      tone: 'amber',
      icon: Clock,
      alert: metrics.pendingApprovals > 0,
      route: isEmployee ? 'purchase-requests' : 'approvals',
      filter: isEmployee ? 'Pending' : undefined,
    },
    {
      label: 'Delayed POs',
      value: filteredPos.length > 0 ? String(metrics.delayedPos) : null,
      hint: dateRange !== 'all' ? `Past delivery · ${rangeLabel}` : 'Past expected delivery',
      emptyHint: 'Create a PO to track',
      tone: 'red',
      icon: AlertTriangle,
      alert: metrics.delayedPos > 0,
      route: 'purchase-orders',
      filter: 'Delayed',
    },
    {
      label: 'Pending Invoices',
      value: filteredInvoices.length > 0 ? String(metrics.pendingInvoices) : null,
      hint: dateRange !== 'all' ? `Needs verify · ${rangeLabel}` : 'Needs match or verify',
      emptyHint: 'Record an invoice to track',
      tone: 'amber',
      icon: Receipt,
      alert: metrics.pendingInvoices > 0,
      route: 'invoices',
      filter: 'Pending',
    },
    {
      label: 'Pending Requests',
      value: filteredPrs.length > 0 ? String(metrics.pendingRequests) : null,
      hint: 'Open requisitions',
      emptyHint: 'Create a PR to start',
      tone: 'teal',
      icon: FileText,
      route: 'purchase-requests',
      filter: 'Pending',
    },
    {
      label: 'Total POs',
      value: filteredPos.length > 0 ? String(metrics.totalPos) : null,
      hint: 'Excluding cancelled',
      emptyHint: 'Approve a PR to order',
      tone: 'teal',
      icon: ShoppingCart,
      route: 'purchase-orders',
      filter: 'Active',
    },
    {
      label: 'Procurement Spend',
      value: filteredPos.length > 0 ? formatCompactCurrency(metrics.spend, settings.currency) : null,
      hint: 'Active PO commitments',
      emptyHint: 'From recorded POs',
      tone: 'teal',
      icon: IndianRupee,
      route: 'analytics-procurement',
    },
    {
      label: 'SLA Compliance',
      value: metrics.slaRate !== null ? `${metrics.slaRate}%` : null,
      hint: 'On-time stage logs',
      emptyHint: 'Tracks once stages run',
      tone: 'green',
      icon: ShieldCheck,
      route: 'sla-monitoring',
    },
    // Kept as "Avg Stage Time" because it averages individual stage logs, not full request-to-payment duration
    {
      label: 'Avg Stage Time',
      value: metrics.avgStageDays !== null ? `${metrics.avgStageDays.toFixed(1)}d` : null,
      hint: 'Per workflow stage',
      emptyHint: 'Tracks once stages run',
      tone: 'warm',
      icon: Timer,
      route: 'analytics-performance',
    },
  ];

  const setupBanner = showSetupBanner ? (
    <div className="rounded-xl bg-sidebar text-sidebar-text p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-sidebar-text/20">
      <div className="flex items-start gap-3.5 max-w-2xl">
        <div className="w-10 h-10 rounded-lg bg-accent text-heading flex items-center justify-center shrink-0">
          <Rocket className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-base sm:text-lg font-semibold text-white">
            Set up your workspace to get started
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-sidebar-text leading-relaxed">
            Add your departments, vendors, and products before your team creates purchase requests. Remaining:{' '}
            <span className="font-semibold text-white">
              {[
                departments.length === 0 ? 'Departments' : null,
                vendors.length === 0 ? 'Vendors' : null,
                products.length === 0 ? 'Products' : null,
              ]
                .filter(Boolean)
                .join(', ')}
            </span>
            .
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onNavigate(firstSetupRoute)}
        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-heading bg-accent hover:brightness-95 rounded-lg transition-colors whitespace-nowrap"
      >
        Start setup
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  ) : undefined;

  return (
    <PageLayout
      hero={{
        title: 'Executive Dashboard',
        description:
          'Monitor urgent approvals, delayed purchase orders, invoice exceptions, and procurement spend across your organization.',
        illustration: 'dashboard',
        primaryAction: {
          label: 'New purchase request',
          icon: Plus,
          onClick: onNewPurchaseRequest,
        },
        rightSlot: (
          <div className="inline-flex flex-wrap items-center gap-1 bg-white border border-border-subtle p-1 rounded-lg">
            <Calendar className="w-3.5 h-3.5 text-muted ml-1.5 mr-0.5" aria-hidden="true" />
            {DATE_RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setDateRange(opt.value)}
                aria-pressed={dateRange === opt.value}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  dateRange === opt.value
                    ? 'bg-primary text-white'
                    : 'text-body hover:bg-canvas'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        ),
      }}
      banner={setupBanner}
      tilesColumnsClass="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      tiles={
        <>
          {kpis.map((k) => (
            <StatTile
              key={k.label}
              label={k.label}
              value={k.value}
              hint={k.hint}
              emptyHint={k.emptyHint}
              tone={k.tone}
              icon={k.icon}
              alert={k.alert}
              onClick={() => onNavigate(k.route, k.filter)}
            />
          ))}
        </>
      }
    >
      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard
          title="Monthly PO Trends"
          subtitle="Purchase order value over time from recorded orders"
          units={settings.currency}
          hasData={monthlyPoData.length > 0}
          emptyHint="Appears once you create a Purchase Order from an approved Purchase Request."
          emptyIllustration="purchase-orders"
          legend={[{ label: 'Order Value', color: CHART_COLORS[0] }]}
          summary={
            monthlyPoData.length > 0
              ? `Tracks ${monthlyPoData.length} month(s) of active PO commitments totalling ${formatCurrency(metrics.spend, settings.currency)}.`
              : undefined
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyPoData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-subtle)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
              <Tooltip formatter={(val) => formatCurrency(Number(val), settings.currency)} />
              <Line
                type="monotone"
                dataKey="spend"
                stroke={CHART_COLORS[0]}
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: CHART_COLORS[0] }}
                animationDuration={700}
                animationEasing="ease-out"
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Spend by Department"
          subtitle="Active PO commitments grouped by department"
          units={settings.currency}
          hasData={deptSpendData.length > 0}
          emptyHint="Appears once active Purchase Orders are linked to departments."
          emptyIllustration="analytics-departments"
          legend={[{ label: 'Department Spend', color: CHART_COLORS[1] }]}
          summary={
            deptSpendData.length > 0
              ? `Highest commitment: ${deptSpendData[0].department} (${formatCurrency(deptSpendData[0].spend, settings.currency)}).`
              : undefined
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={deptSpendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-subtle)" />
              <XAxis dataKey="department" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
              <Tooltip formatter={(val) => formatCurrency(Number(val), settings.currency)} />
              <Bar dataKey="spend" fill={CHART_COLORS[1]} radius={[4, 4, 0, 0]} animationDuration={700} animationEasing="ease-out" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard
          title="PO Status Distribution"
          units="count"
          hasData={poStatusData.length > 0}
          emptyHint="Appears once Purchase Orders are created or change status."
          legend={poStatusData.map((d, idx) => ({
            label: d.name,
            color: CHART_COLORS[idx % CHART_COLORS.length],
          }))}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={poStatusData}
                dataKey="value"
                nameKey="name"
                innerRadius={48}
                outerRadius={78}
                paddingAngle={2}
                animationDuration={700}
                animationEasing="ease-out"
              >
                {poStatusData.map((_, idx) => (
                  <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Average Business Days per Stage"
          units="days"
          hasData={stageTimeData.length > 0}
          emptyHint="Appears once workflow stages (Approval, PO, Goods Receipt, Invoice) are logged."
          legend={[{ label: 'Avg Days', color: CHART_COLORS[1] }]}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stageTimeData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-subtle)" />
              <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
              <YAxis dataKey="stage" type="category" width={110} tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
              <Tooltip />
              <Bar dataKey="avgDays" fill={CHART_COLORS[1]} radius={[0, 4, 4, 0]} animationDuration={700} animationEasing="ease-out" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Department PO Volume"
          units="orders"
          hasData={deptSpendData.length > 0}
          emptyHint="Appears once departments have active Purchase Orders."
          legend={[{ label: 'PO Count', color: CHART_COLORS[0] }]}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={deptSpendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-subtle)" />
              <XAxis dataKey="department" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
              <Tooltip />
              <Bar dataKey="count" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} animationDuration={700} animationEasing="ease-out" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Bottom Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 card-surface overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border-subtle flex items-center justify-between">
            <h3 className="text-sm font-semibold text-heading">Recent Transactions</h3>
            <button
              type="button"
              onClick={() => onNavigate('workflow-tracker')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline rounded"
            >
              Workflow Tracker <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          {recentTx.length === 0 ? (
            <div className="py-10 px-4 text-center text-xs text-muted">
              {dateRange === 'all'
                ? 'No transactions yet. Click "New purchase request" above to begin tracking.'
                : `No transactions recorded in ${rangeLabel.toLowerCase()}. Try selecting All time.`}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-surface-subtle border-b border-border-subtle text-muted">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-semibold">Ref</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Type</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Department / Vendor</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Date</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {recentTx.map((tx) => (
                    <tr
                      key={tx.id}
                      onClick={() => onNavigate(tx.route)}
                      className="hover:bg-canvas/80 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-2.5 font-mono font-semibold text-primary">{tx.ref}</td>
                      <td className="px-4 py-2.5 text-muted">{tx.type}</td>
                      <td className="px-4 py-2.5 text-heading">{tx.party}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium text-heading">
                        {formatCurrency(tx.amount, settings.currency)}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-muted">
                        {formatDisplayDate(tx.date)}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={tx.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-heading">AI Insights</h3>
            <button
              type="button"
              onClick={() => onNavigate('ai-insights')}
              className="text-xs font-semibold text-primary hover:underline rounded"
            >
              View all
            </button>
          </div>
          {aiInsights.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted leading-relaxed">
              No insights generated yet. Run the AI Process Analyst from Analytics &amp; Reports.
            </div>
          ) : (
            <div className="space-y-3">
              {aiInsights.slice(0, 4).map((ins) => (
                <div
                  key={ins.id}
                  className="pb-3 border-b border-border-subtle last:border-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-muted">{ins.type}</span>
                    <StatusBadge status={ins.severity} />
                  </div>
                  <div className="mt-1 text-xs font-semibold text-heading">{ins.title}</div>
                  {(ins.evidenceRefs?.length ?? 0) > 0 && (
                    <div className="mt-1 text-[11px] font-mono text-muted truncate">
                      Evidence: {ins.evidenceRefs?.join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageLayout>
  );
}
