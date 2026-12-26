import gettingStartedMd from '../docs/01-getting-started.md?raw';
import rolesMd from '../docs/02-roles-and-access.md?raw';
import adminSetupMd from '../docs/03-admin-setup.md?raw';
import p2pProcessMd from '../docs/04-p2p-process.md?raw';
import dashboardReportsMd from '../docs/05-dashboard-monitoring-reports.md?raw';
import kbCopilotMd from '../docs/06-knowledge-base-and-copilot.md?raw';
import troubleshootingMd from '../docs/07-troubleshooting.md?raw';
import glossaryMd from '../docs/08-glossary.md?raw';
import type { NavRoute, UserRole } from '../types/erp.ts';

export interface ManualTopic {
  id: string;
  title: string;
  summary: string;
  primaryRoles: UserRole[];
  relatedRoutes: NavRoute[];
  content: string;
}

export const MANUAL_TOPICS: ManualTopic[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    summary: 'Sign in, sign out, layout, sidebar, top bar, and working with tables.',
    primaryRoles: ['Employee', 'Admin', 'Manager', 'Procurement Officer', 'Finance Officer'],
    relatedRoutes: [],
    content: gettingStartedMd,
  },
  {
    id: 'roles',
    title: 'Roles and Permissions',
    summary: 'What Admin, Manager, Procurement Officer, Finance Officer, and Employee can do.',
    primaryRoles: ['Admin'],
    relatedRoutes: ['settings-users', 'settings-audit'],
    content: rolesMd,
  },
  {
    id: 'admin-setup',
    title: 'First-Time Setup for Admin',
    summary: 'Configure rules, departments, users, employees, vendors, products, CSV import, and policies.',
    primaryRoles: ['Admin'],
    relatedRoutes: [
      'settings-departments',
      'settings-employees',
      'settings-products',
      'settings-rules',
      'settings-imports',
    ],
    content: adminSetupMd,
  },
  {
    id: 'p2p-process',
    title: 'The Full Procure-to-Pay Process',
    summary: 'Purchase request, approval, purchase order, goods receipt, invoice matching, and payment.',
    primaryRoles: ['Manager', 'Procurement Officer', 'Finance Officer', 'Employee'],
    relatedRoutes: [
      'purchase-requests',
      'approvals',
      'purchase-orders',
      'vendors',
      'goods-receipts',
      'invoices',
      'payments',
    ],
    content: p2pProcessMd,
  },
  {
    id: 'dashboard-reports',
    title: 'Dashboard, Monitoring, and Reports',
    summary: 'Meaning of every KPI, workflow tracking, bottlenecks, SLA monitoring, analytics, and AI Insights.',
    primaryRoles: ['Manager', 'Finance Officer', 'Procurement Officer', 'Admin'],
    relatedRoutes: [
      'dashboard',
      'workflow-tracker',
      'approval-monitoring',
      'bottlenecks',
      'sla-monitoring',
      'analytics-procurement',
      'analytics-performance',
      'analytics-departments',
      'ai-insights',
    ],
    content: dashboardReportsMd,
  },
  {
    id: 'kb-copilot',
    title: 'Knowledge Base and ProcureIQ Assistant',
    summary: 'Upload policies, verify embeddings, ask routed questions, check sources, and know AI limits.',
    primaryRoles: ['Admin', 'Manager', 'Procurement Officer', 'Finance Officer', 'Employee'],
    relatedRoutes: ['copilot', 'kb-documents', 'kb-upload', 'kb-status'],
    content: kbCopilotMd,
  },
  {
    id: 'troubleshooting',
    title: 'Common Problems and Error Messages',
    summary: 'Exact error messages you may see and step-by-step fixes.',
    primaryRoles: ['Employee'],
    relatedRoutes: [],
    content: troubleshootingMd,
  },
  {
    id: 'glossary',
    title: 'Glossary',
    summary: 'Plain-language definitions for PR, PO, GRN, SLA, three-way matching, RAG, and more.',
    primaryRoles: [],
    relatedRoutes: [],
    content: glossaryMd,
  },
];

const ROLE_TOPIC_ORDER: Record<UserRole, string[]> = {
  Admin: [
    'admin-setup',
    'roles',
    'p2p-process',
    'kb-copilot',
    'dashboard-reports',
    'getting-started',
    'troubleshooting',
    'glossary',
  ],
  Manager: [
    'p2p-process',
    'dashboard-reports',
    'kb-copilot',
    'roles',
    'getting-started',
    'troubleshooting',
    'glossary',
    'admin-setup',
  ],
  'Procurement Officer': [
    'p2p-process',
    'kb-copilot',
    'dashboard-reports',
    'roles',
    'getting-started',
    'troubleshooting',
    'glossary',
    'admin-setup',
  ],
  'Finance Officer': [
    'p2p-process',
    'dashboard-reports',
    'kb-copilot',
    'roles',
    'getting-started',
    'troubleshooting',
    'glossary',
    'admin-setup',
  ],
  Employee: [
    'getting-started',
    'p2p-process',
    'kb-copilot',
    'roles',
    'troubleshooting',
    'glossary',
    'dashboard-reports',
    'admin-setup',
  ],
};

const ROLE_RECOMMENDED_COUNT: Record<UserRole, number> = {
  Admin: 5,
  Manager: 4,
  'Procurement Officer': 4,
  'Finance Officer': 4,
  Employee: 3,
};

const TOPIC_MAP = new Map(MANUAL_TOPICS.map((t) => [t.id, t]));

export function getTopicById(id: string): ManualTopic | undefined {
  return TOPIC_MAP.get(id);
}

export function getOrderedTopicsForRole(role: UserRole): {
  recommended: ManualTopic[];
  more: ManualTopic[];
  all: ManualTopic[];
} {
  const ids = ROLE_TOPIC_ORDER[role] || ROLE_TOPIC_ORDER.Employee;
  const all = ids
    .map((id) => TOPIC_MAP.get(id))
    .filter((t): t is ManualTopic => Boolean(t));

  // Include any topic accidentally omitted from the order map
  for (const t of MANUAL_TOPICS) {
    if (!all.some((x) => x.id === t.id)) all.push(t);
  }

  const cut = ROLE_RECOMMENDED_COUNT[role] ?? 3;
  return {
    recommended: all.slice(0, cut),
    more: all.slice(cut),
    all,
  };
}

export function getTopicIdForRoute(route: NavRoute): string {
  if (route === 'help') return 'getting-started';
  for (const topic of MANUAL_TOPICS) {
    if (topic.relatedRoutes.includes(route)) {
      return topic.id;
    }
  }
  return 'getting-started';
}
