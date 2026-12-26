import {
  Activity,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  FileText,
  GitBranch,
  Layers,
  ShieldCheck,
  ShoppingCart,
  Users,
} from 'lucide-react';
import type React from 'react';

type IconComponent = React.ComponentType<{ className?: string; strokeWidth?: number }>;

export interface WhyFeature {
  title: string;
  description: string;
  icon: IconComponent;
}

export const WHY_FEATURES: WhyFeature[] = [
  {
    title: 'Centralized Procurement',
    description:
      'Manage purchase requests, purchase orders, invoices and payments through one unified workspace.',
    icon: Layers,
  },
  {
    title: 'Automated Approval Workflows',
    description:
      'Automatically route purchase requests based on approval limits, department and assigned roles.',
    icon: GitBranch,
  },
  {
    title: 'Three-Way Invoice Matching',
    description:
      'Match purchase orders, goods receipts and supplier invoices to identify discrepancies.',
    icon: FileCheck2,
  },
  {
    title: 'Real-Time Process Monitoring',
    description:
      'Monitor pending approvals, processing times, workflow bottlenecks and SLA performance.',
    icon: Activity,
  },
  {
    title: 'AI-Powered Procurement Assistant',
    description:
      'Ask questions about procurement policies, uploaded documents and transaction information.',
    icon: Bot,
  },
  {
    title: 'Role-Based Access Control',
    description:
      'Provide controlled access to employees, managers, finance teams and administrators.',
    icon: ShieldCheck,
  },
];

export interface WorkflowStage {
  step: number;
  number: string;
  title: string;
  description: string;
  icon: IconComponent;
}

export const WORKFLOW_STAGES: WorkflowStage[] = [
  {
    step: 1,
    number: '01',
    title: 'Purchase Request',
    description:
      'Employees create purchase requisitions with item details, quantities and estimated costs.',
    icon: FileText,
  },
  {
    step: 2,
    number: '02',
    title: 'Approval Workflow',
    description:
      'Requests are automatically routed to authorized managers based on configured rules.',
    icon: CheckCircle2,
  },
  {
    step: 3,
    number: '03',
    title: 'Purchase Order',
    description:
      'Approved requisitions proceed to purchase order creation.',
    icon: ShoppingCart,
  },
  {
    step: 4,
    number: '04',
    title: 'Goods Receipt & Invoice',
    description:
      'Record received goods and match invoices against purchase orders and receipts.',
    icon: ClipboardCheck,
  },
  {
    step: 5,
    number: '05',
    title: 'Payment',
    description:
      'Track payment status and complete the purchasing lifecycle.',
    icon: CreditCard,
  },
];

export interface OnboardingStep {
  number: string;
  title: string;
  description: string;
}

export const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    number: 'Step 1',
    title: 'Sign In',
    description: 'Access the application using approved company credentials.',
  },
  {
    number: 'Step 2',
    title: 'Explore Your Dashboard',
    description: 'View modules and information based on your assigned role.',
  },
  {
    number: 'Step 3',
    title: 'Create Purchase Requests',
    description: 'Enter the department, vendor, items, quantities and estimated costs.',
  },
  {
    number: 'Step 4',
    title: 'Track Approvals',
    description: 'Monitor approval progress and identify pending actions.',
  },
  {
    number: 'Step 5',
    title: 'Manage Transactions',
    description: 'Track purchase orders, goods receipts, invoices and payments.',
  },
  {
    number: 'Step 6',
    title: 'Ask AI Copilot',
    description:
      'Ask procurement questions and retrieve answers from available company documents.',
  },
];

export interface RoleCardItem {
  role: string;
  badge: string;
  summary: string;
  permissions: string[];
  icon: IconComponent;
  tone: 'mint' | 'teal' | 'coral' | 'deep';
}

export const ROLE_CARDS: RoleCardItem[] = [
  {
    role: 'Employee',
    badge: 'EMPLOYEE',
    summary: 'Initiate purchasing needs and follow request progress.',
    permissions: [
      'Create purchase requests.',
      'Track submitted requests.',
      'View request status.',
    ],
    icon: Users,
    tone: 'mint',
  },
  {
    role: 'Manager / Approver',
    badge: 'MANAGER / APPROVER',
    summary: 'Review requests within your approval authority.',
    permissions: [
      'Review purchase requests.',
      'Approve or reject requests.',
      'Add comments.',
      'Track approval history.',
    ],
    icon: CheckCircle2,
    tone: 'teal',
  },
  {
    role: 'Finance Team',
    badge: 'FINANCE TEAM',
    summary: 'Validate supplier billing and oversee payment records.',
    permissions: [
      'Review invoices.',
      'Monitor payments.',
      'Track financial transactions.',
    ],
    icon: CreditCard,
    tone: 'coral',
  },
  {
    role: 'Procurement Admin',
    badge: 'PROCUREMENT ADMIN',
    summary: 'Maintain master data, workflow rules and oversight.',
    permissions: [
      'Manage vendors.',
      'Manage purchase orders.',
      'Configure approval rules.',
      'Monitor procurement performance.',
    ],
    icon: ShieldCheck,
    tone: 'deep',
  },
];

export interface SampleCopilotPrompt {
  id: string;
  question: string;
  category: string;
  answer: string;
  details: string[];
  sources: Array<{ name: string; page: string; note: string }>;
}

export const SAMPLE_COPILOT_PROMPTS: SampleCopilotPrompt[] = [
  {
    id: 'approval-limit',
    question: 'What is the approval limit for purchase requests?',
    category: 'Policy guidance · Illustrative preview',
    answer:
      'In ProcureIQ, purchase requests follow tiered approval rules configured by your Admin under Settings → Rules & Defaults.',
    details: [
      'Requests are routed automatically based on amount threshold, department and assigned role.',
      'Requesters cannot approve their own purchase requests.',
      'After signing in, the assistant checks your organization’s active approval policy and exact threshold values.',
    ],
    sources: [
      {
        name: 'Procurement Policy',
        page: 'Section: Approval Tiers',
        note: 'Uploaded PDF reference (example)',
      },
      {
        name: 'Rules & Defaults Guide',
        page: 'Workspace Settings',
        note: 'Configured by Admin',
      },
    ],
  },
  {
    id: 'pending-invoices',
    question: 'Which invoices are pending verification?',
    category: 'Transaction lookup · Illustrative preview',
    answer:
      'After login, the assistant queries live invoice records scoped to your role and lists invoices awaiting three-way matching.',
    details: [
      'Compares each supplier invoice against its Purchase Order and accepted Goods Receipt.',
      'Highlights price differences, quantity mismatches and duplicate invoice alerts before verification.',
      'Sign in to review your organization’s live pending invoices.',
    ],
    sources: [
      {
        name: 'ERP Invoices Table',
        page: 'Live query (post-login)',
        note: 'Role-scoped record access',
      },
      {
        name: 'Three-Way Match Guide',
        page: 'Verification Steps',
        note: 'Policy workflow reference',
      },
    ],
  },
  {
    id: 'awaiting-manager',
    question: 'Show requests awaiting manager approval.',
    category: 'Workflow lookup · Illustrative preview',
    answer:
      'When signed in as an authorized Manager or Admin, the assistant retrieves open purchase requests routed to your approval queue.',
    details: [
      'Displays requisition reference, department, estimated total and current SLA stage.',
      'Links straight to the Approvals screen where authorized users can approve, return or reject with comments.',
      'Employee views remain scoped to their own submitted requests.',
    ],
    sources: [
      {
        name: 'Approvals Queue',
        page: 'Live query (post-login)',
        note: 'Authorized reviewers only',
      },
      {
        name: 'Role Permissions Matrix',
        page: 'Access Control',
        note: 'Department & role scope',
      },
    ],
  },
  {
    id: 'vendor-onboarding',
    question: 'What is our vendor onboarding process?',
    category: 'Policy & ERP guide · Illustrative preview',
    answer:
      'Procurement Admins register approved suppliers under Vendors with tax identifiers, category and contact details before purchase orders are issued.',
    details: [
      'Admins can add vendors individually or bulk import verified lists using CSV Import.',
      'Active vendors appear in purchase request and purchase order dropdowns.',
      'Uploaded vendor compliance policies are cited directly alongside answers.',
    ],
    sources: [
      {
        name: 'Vendor Onboarding SOP',
        page: 'Master Data Setup',
        note: 'Uploaded document (example)',
      },
      {
        name: 'CSV Import Reference',
        page: 'Supported Templates',
        note: 'Admin setup reference',
      },
    ],
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'What is ProcureIQ?',
    answer:
      'ProcureIQ is an AI-powered Procure-to-Pay management platform that helps organizations manage purchase requests, approvals, purchase orders, goods receipts, invoices and payments.',
  },
  {
    question: 'Who can access ProcureIQ?',
    answer:
      'Employees, managers, approvers, finance teams and procurement administrators can access the platform according to their assigned roles once approved by an Admin.',
  },
  {
    question: 'How do approval workflows work?',
    answer:
      'Purchase requests are automatically routed to authorized approvers based on configured rules, such as department, role and purchase amount. Requesters cannot approve their own requests.',
  },
  {
    question: 'Can employees track purchase requests?',
    answer:
      'Yes. Employees can view their submitted requests, current status and approval progress from their workspace.',
  },
  {
    question: 'What is three-way invoice matching?',
    answer:
      'It compares the purchase order, accepted goods receipt and supplier invoice to identify price differences, quantity mismatches and duplicates before invoice verification.',
  },
  {
    question: 'What does the AI Copilot do?',
    answer:
      'The AI Copilot answers procurement-related questions using available company policies, uploaded documents and role-permitted ERP information, providing source references alongside answers.',
  },
  {
    question: 'Can I upload procurement documents?',
    answer:
      'Authorized users can upload procurement policies, guidelines and supporting documents to the Knowledge Base.',
  },
  {
    question: 'Is ProcureIQ role-based?',
    answer:
      'Yes. Access to modules, documents, approval actions and transaction data is governed by each user’s assigned role permissions.',
  },
  {
    question: 'Can I access ProcureIQ on mobile?',
    answer:
      'Yes. The interface is responsive and adapts cleanly to desktop, tablet and mobile screens.',
  },
  {
    question: 'How do I reset my password?',
    answer:
      'Use the Forgot password? option inside the login card to request a password reset link for your work email.',
  },
];
