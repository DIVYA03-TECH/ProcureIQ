import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  BookOpen,
  Bot,
  Building2,
  CheckSquare,
  Clock,
  CreditCard,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Gauge,
  History,
  LayoutDashboard,
  Package,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShoppingCart,
  Sparkles,
  Store,
  Upload,
  Users,
} from 'lucide-react';
import { Sidebar, type SidebarNavItem } from '../components/Sidebar.tsx';
import { TopBar, type NotificationItem, type SearchMatch } from '../components/TopBar.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useErpData } from '../contexts/ErpDataContext.tsx';
import { routeTransition } from '../motion.tsx';
import type { NavRoute } from '../types/erp.ts';
import { isOverdue, roleCanAccessNav } from '../utils/business.ts';

export const NAV_ITEMS: SidebarNavItem[] = [
  { id: 'dashboard', label: 'Executive Dashboard', group: 'Overview', icon: LayoutDashboard },

  { id: 'purchase-requests', label: 'Purchase Requests', group: 'Process Management', icon: FileText },
  { id: 'approvals', label: 'Approvals', group: 'Process Management', icon: CheckSquare },
  { id: 'purchase-orders', label: 'Purchase Orders', group: 'Process Management', icon: ShoppingCart },
  { id: 'vendors', label: 'Vendors', group: 'Process Management', icon: Store },
  { id: 'goods-receipts', label: 'Goods Receipts', group: 'Process Management', icon: Package },
  { id: 'invoices', label: 'Invoices', group: 'Process Management', icon: FileCheck2 },
  { id: 'payments', label: 'Payments', group: 'Process Management', icon: CreditCard },

  { id: 'workflow-tracker', label: 'Workflow Tracker', group: 'Process Monitoring', icon: Activity },
  { id: 'approval-monitoring', label: 'Approval Monitoring', group: 'Process Monitoring', icon: Clock },
  { id: 'bottlenecks', label: 'Bottleneck Analysis', group: 'Process Monitoring', icon: Gauge },
  { id: 'sla-monitoring', label: 'SLA Monitoring', group: 'Process Monitoring', icon: ShieldAlert },

  { id: 'copilot', label: 'ProcureIQ Assistant', group: 'Intelligence', icon: Bot },

  { id: 'kb-documents', label: 'Documents', group: 'Knowledge Base', icon: BookOpen },
  { id: 'kb-upload', label: 'Upload', group: 'Knowledge Base', icon: Upload },
  { id: 'kb-status', label: 'Processing Status', group: 'Knowledge Base', icon: RefreshCw },

  { id: 'analytics-procurement', label: 'Procurement', group: 'Analytics & Reports', icon: BarChart3 },
  { id: 'analytics-performance', label: 'Process Performance', group: 'Analytics & Reports', icon: Activity },
  { id: 'analytics-departments', label: 'Departments', group: 'Analytics & Reports', icon: Building2 },
  { id: 'ai-insights', label: 'AI Insights', group: 'Analytics & Reports', icon: Sparkles },

  { id: 'settings-users', label: 'Users & Roles', group: 'Settings', icon: Users },
  { id: 'settings-departments', label: 'Departments', group: 'Settings', icon: Building2 },
  { id: 'settings-employees', label: 'Employees', group: 'Settings', icon: Users },
  { id: 'settings-products', label: 'Products', group: 'Settings', icon: Package },
  { id: 'settings-rules', label: 'Rules & Defaults', group: 'Settings', icon: Settings },
  { id: 'settings-imports', label: 'CSV Import', group: 'Settings', icon: FileSpreadsheet },
  { id: 'settings-audit', label: 'Audit Logs', group: 'Settings', icon: History },
];

interface AppShellProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  onOpenHelp?: (fromRoute: NavRoute) => void;
  children: React.ReactNode;
}

export function AppShell({ activeRoute, onNavigate, onOpenHelp, children }: AppShellProps) {
  const { profile, firebaseUser, logout } = useAuth();
  const { purchaseRequests, purchaseOrders, invoices } = useErpData();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const visibleNav = useMemo(() => {
    if (!profile) return [];
    return NAV_ITEMS.filter((item) => roleCanAccessNav(profile.role, item.id));
  }, [profile]);

  const groups = useMemo(() => {
    const map = new Map<string, SidebarNavItem[]>();
    for (const item of visibleNav) {
      if (!map.has(item.group)) map.set(item.group, []);
      map.get(item.group)!.push(item);
    }
    return Array.from(map.entries());
  }, [visibleNav]);

  const currentItem =
    activeRoute === 'help'
      ? { id: 'help' as NavRoute, label: 'Help / User Manual', group: 'Support' }
      : NAV_ITEMS.find((n) => n.id === activeRoute) || NAV_ITEMS[0];

  const notifications = useMemo<NotificationItem[]>(() => {
    const list: NotificationItem[] = [];
    const pendingPrs = purchaseRequests.filter(
      (p) => p.status === 'Pending' && p.employeeUid !== profile?.uid
    );
    if (pendingPrs.length > 0 && profile?.role !== 'Employee') {
      list.push({
        id: 'pending-apr',
        title: `${pendingPrs.length} purchase request${pendingPrs.length === 1 ? '' : 's'} awaiting approval`,
        route: 'approvals',
      });
    }
    const delayedPos = purchaseOrders.filter((po) =>
      isOverdue(po.expectedDeliveryDate, ['Completed', 'Cancelled', 'Received'].includes(po.status))
    );
    if (delayedPos.length > 0) {
      list.push({
        id: 'delayed-po',
        title: `${delayedPos.length} purchase order${delayedPos.length === 1 ? '' : 's'} past expected delivery`,
        route: 'purchase-orders',
      });
    }
    const mismatched = invoices.filter(
      (i) => i.verificationStatus === 'Mismatch' || i.duplicateFlag || i.missingGrnFlag
    );
    if (mismatched.length > 0) {
      list.push({
        id: 'mismatch-inv',
        title: `${mismatched.length} invoice${mismatched.length === 1 ? '' : 's'} flagged by 3-way match`,
        route: 'invoices',
      });
    }
    return list;
  }, [purchaseRequests, purchaseOrders, invoices, profile]);

  const searchMatches = useMemo<SearchMatch[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: SearchMatch[] = [];
    for (const nav of visibleNav) {
      if (nav.label.toLowerCase().includes(q) || nav.group.toLowerCase().includes(q)) {
        results.push({ id: `nav-${nav.id}`, label: nav.label, sub: nav.group, route: nav.id });
      }
    }
    for (const pr of purchaseRequests) {
      if (pr.prNumber.toLowerCase().includes(q) || (pr.departmentName ?? '').toLowerCase().includes(q)) {
        results.push({
          id: `pr-${pr.id}`,
          label: pr.prNumber,
          sub: `PR · ${pr.status}`,
          route: 'purchase-requests',
        });
      }
    }
    for (const po of purchaseOrders) {
      if (po.poNumber.toLowerCase().includes(q) || po.vendorName.toLowerCase().includes(q)) {
        results.push({
          id: `po-${po.id}`,
          label: po.poNumber,
          sub: `PO · ${po.vendorName}`,
          route: 'purchase-orders',
        });
      }
    }
    for (const inv of invoices) {
      if (inv.invoiceNumber.toLowerCase().includes(q) || inv.vendorName.toLowerCase().includes(q)) {
        results.push({
          id: `inv-${inv.id}`,
          label: inv.invoiceNumber,
          sub: `Invoice · ${inv.verificationStatus}`,
          route: 'invoices',
        });
      }
    }
    return results.slice(0, 8);
  }, [searchQuery, visibleNav, purchaseRequests, purchaseOrders, invoices]);

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const handleNav = (route: NavRoute) => {
    onNavigate(route);
    setMobileOpen(false);
    setSearchQuery('');
  };

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-canvas flex text-body">
      <Sidebar
        groups={groups}
        activeRoute={activeRoute}
        onNavigate={handleNav}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((v) => !v)}
        displayName={profile?.displayName}
        role={profile?.role}
        photoURL={firebaseUser?.photoURL}
        onLogout={() => void logout()}
      />

      <div className="flex-1 flex flex-col min-w-0 h-[100dvh] overflow-hidden">
        <TopBar
          groupLabel={currentItem.group}
          pageLabel={currentItem.label}
          onOpenMobileMenu={() => setMobileOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchMatches={searchMatches}
          onSelectSearch={handleNav}
          dateFormatted={todayFormatted}
          activeRoute={activeRoute}
          onOpenHelp={() => (onOpenHelp ? onOpenHelp(activeRoute) : handleNav('help'))}
          notifications={notifications}
          onSelectNotification={handleNav}
          displayName={profile?.displayName}
          email={profile?.email}
          role={profile?.role}
          photoURL={firebaseUser?.photoURL}
          onLogout={() => void logout()}
        />

        <main className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-7 pt-5 sm:pt-6 pb-10">
          <div className="max-w-[1440px] w-full mx-auto">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeRoute}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={routeTransition}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}
