/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { ErpDataProvider } from './contexts/ErpDataContext.tsx';
import { ToastProvider } from './contexts/ToastContext.tsx';
import { getTopicIdForRoute } from './data/manualTopics.ts';
import { AppShell } from './layouts/AppShell.tsx';
import { AiInsightsPage } from './pages/AiInsightsPage.tsx';
import {
  DepartmentAnalyticsPage,
  ProcessPerformancePage,
  ProcurementAnalyticsPage,
} from './pages/AnalyticsPages.tsx';
import { ApprovalsPage } from './pages/ApprovalsPage.tsx';
import { CopilotPage } from './pages/CopilotPage.tsx';
import { CsvImportPage } from './pages/CsvImportPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { GoodsReceiptsPage } from './pages/GoodsReceiptsPage.tsx';
import { HelpManualPage } from './pages/HelpManualPage.tsx';
import { InvoicesPage } from './pages/InvoicesPage.tsx';
import {
  KbDocumentsPage,
  KbProcessingStatusPage,
  KbUploadPage,
} from './pages/KnowledgeBasePages.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import {
  AuditLogsPage,
  DepartmentsPage,
  EmployeesPage,
  ProductsPage,
  UsersRolesPage,
  VendorsPage,
} from './pages/MasterDataPage.tsx';
import {
  ApprovalMonitoringPage,
  BottlenecksPage,
  SlaMonitoringPage,
  WorkflowTrackerPage,
} from './pages/MonitoringPages.tsx';
import { PaymentsPage } from './pages/PaymentsPage.tsx';
import { PurchaseOrdersPage } from './pages/PurchaseOrdersPage.tsx';
import { PurchaseRequestsPage } from './pages/PurchaseRequestsPage.tsx';
import { RulesSettingsPage } from './pages/RulesSettingsPage.tsx';
import type { NavRoute } from './types/erp.ts';
import { roleCanAccessNav } from './utils/business.ts';

function Workspace() {
  const { authReady, firebaseUser, emailVerified, profile } = useAuth();
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const [routeFilter, setRouteFilter] = useState<{ route: NavRoute; filter: string } | null>(null);
  const [autoOpenNewPr, setAutoOpenNewPr] = useState(false);
  const [helpTopicId, setHelpTopicId] = useState<string | undefined>(undefined);

  const handleNavigate = (route: NavRoute, filter?: string) => {
    setRouteFilter(filter ? { route, filter } : null);
    setAutoOpenNewPr(false);
    setActiveRoute(route);
  };

  const handleNewPurchaseRequest = () => {
    setRouteFilter(null);
    setAutoOpenNewPr(true);
    setActiveRoute('purchase-requests');
  };

  const handleOpenHelp = (fromRoute: NavRoute) => {
    setHelpTopicId(getTopicIdForRoute(fromRoute));
    setActiveRoute('help');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center text-sm text-muted">
        Loading ProcureIQ...
      </div>
    );
  }

  if (!firebaseUser || !profile || !emailVerified || profile.status !== 'Active') {
    return <LoginPage />;
  }

  const safeRoute = roleCanAccessNav(profile.role, activeRoute) ? activeRoute : 'dashboard';

  const renderPage = () => {
    switch (safeRoute) {
      case 'dashboard':
        return (
          <DashboardPage
            onNavigate={handleNavigate}
            onNewPurchaseRequest={handleNewPurchaseRequest}
          />
        );
      case 'purchase-requests':
        return (
          <PurchaseRequestsPage
            initialFilter={routeFilter?.route === 'purchase-requests' ? routeFilter.filter : undefined}
            autoOpenNew={autoOpenNewPr}
            onAutoOpenHandled={() => setAutoOpenNewPr(false)}
          />
        );
      case 'approvals':
        return <ApprovalsPage />;
      case 'purchase-orders':
        return (
          <PurchaseOrdersPage
            initialFilter={routeFilter?.route === 'purchase-orders' ? routeFilter.filter : undefined}
          />
        );
      case 'vendors':
        return <VendorsPage />;
      case 'goods-receipts':
        return <GoodsReceiptsPage />;
      case 'invoices':
        return (
          <InvoicesPage
            initialFilter={routeFilter?.route === 'invoices' ? routeFilter.filter : undefined}
          />
        );
      case 'payments':
        return <PaymentsPage />;
      case 'workflow-tracker':
        return <WorkflowTrackerPage />;
      case 'approval-monitoring':
        return <ApprovalMonitoringPage />;
      case 'bottlenecks':
        return <BottlenecksPage />;
      case 'sla-monitoring':
        return <SlaMonitoringPage />;
      case 'copilot':
        return <CopilotPage />;
      case 'kb-documents':
        return <KbDocumentsPage onGoUpload={() => setActiveRoute('kb-upload')} />;
      case 'kb-upload':
        return <KbUploadPage onDone={() => setActiveRoute('kb-documents')} />;
      case 'kb-status':
        return <KbProcessingStatusPage />;
      case 'analytics-procurement':
        return <ProcurementAnalyticsPage />;
      case 'analytics-performance':
        return <ProcessPerformancePage />;
      case 'analytics-departments':
        return <DepartmentAnalyticsPage />;
      case 'ai-insights':
        return <AiInsightsPage />;
      case 'settings-users':
        return <UsersRolesPage />;
      case 'settings-departments':
        return <DepartmentsPage />;
      case 'settings-employees':
        return <EmployeesPage />;
      case 'settings-products':
        return <ProductsPage />;
      case 'settings-rules':
        return <RulesSettingsPage />;
      case 'settings-imports':
        return <CsvImportPage />;
      case 'settings-audit':
        return <AuditLogsPage />;
      case 'help':
        return (
          <HelpManualPage
            initialTopicId={helpTopicId}
            onTopicChange={setHelpTopicId}
          />
        );
      default:
        return (
          <DashboardPage
            onNavigate={handleNavigate}
            onNewPurchaseRequest={handleNewPurchaseRequest}
          />
        );
    }
  };

  return (
    <AppShell activeRoute={safeRoute} onNavigate={(r) => handleNavigate(r)} onOpenHelp={handleOpenHelp}>
      {renderPage()}
    </AppShell>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <AuthProvider>
          <ToastProvider>
            <ErpDataProvider>
              <Workspace />
            </ErpDataProvider>
          </ToastProvider>
        </AuthProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
