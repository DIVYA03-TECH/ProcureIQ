import type { GoogleGenAI } from '@google/genai';
import type { CopilotQueryType } from '../llm/types.ts';

export const ALL_READ_ONLY_TOOLS = [
  'get_pending_purchase_requests',
  'get_purchase_orders',
  'get_invoice_exceptions',
  'get_spend_summary',
  'get_sla_breaches',
  'get_vendor_list',
] as const;

export type ReadOnlyToolName = (typeof ALL_READ_ONLY_TOOLS)[number];

export interface QueryRouteResult {
  queryType: CopilotQueryType;
  rationale: string;
  requestedRefs: string[];
  categoryHints: string[];
  allowedTools: ReadOnlyToolName[];
  requiresPolicy: boolean;
  requiresTransactions: boolean;
}

const KNOWN_POLICY_CATEGORIES = [
  'Procurement Policy',
  'Approval Matrix',
  'Invoice & Payment SOP',
  'Vendor Onboarding',
  'SLA Guidelines',
  'Compliance & Audit',
];

const ROUTER_SCHEMA = {
  type: 'object',
  properties: {
    queryType: {
      type: 'string',
      enum: ['knowledge', 'transaction', 'combined'],
      description:
        'knowledge: general policy, SOP, process, or conceptual P2P questions with no request for live ERP records. transaction: live status, counts, lists, spend, overdue invoices, delayed POs, or specific record lookups with no policy/compliance explanation requested. combined: requires BOTH live ERP transaction records AND company policy/SOP rules (e.g. why a specific PO is delayed according to policy, or whether an invoice complies with policy).',
    },
    rationale: {
      type: 'string',
      description: 'Short one-sentence reason for choosing this route.',
    },
    selectedTools: {
      type: 'array',
      items: {
        type: 'string',
        enum: [...ALL_READ_ONLY_TOOLS],
      },
      description:
        'Minimal set of read-only ERP tools strictly needed for this question. MUST be empty array [] for knowledge queries.',
    },
    categoryHints: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Optional relevant knowledge base categories from: Procurement Policy, Approval Matrix, Invoice & Payment SOP, Vendor Onboarding, SLA Guidelines, Compliance & Audit. Empty [] for transaction-only queries.',
    },
  },
  required: ['queryType', 'rationale', 'selectedTools', 'categoryHints'],
};

const REF_PATTERN = /\b(PR|PO|GRN|INV|PAY)[-_ ]?\d+\b/gi;

export function extractEntityRefs(text: string): string[] {
  const matches = text.match(REF_PATTERN) ?? [];
  const unique = new Set<string>();
  for (const m of matches) {
    unique.add(m.trim().toUpperCase());
  }
  return Array.from(unique);
}

export function normalizeEntityRef(value: string): string {
  const compact = value.toLowerCase().replace(/[^a-z0-9]/g, '');
  const m = compact.match(/^([a-z]+)0*(\d+)$/);
  if (m) {
    return `${m[1]}${m[2]}`;
  }
  return compact;
}

function sanitizeTools(raw: unknown): ReadOnlyToolName[] {
  if (!Array.isArray(raw)) return [];
  const allowSet = new Set<string>(ALL_READ_ONLY_TOOLS);
  const out = new Set<ReadOnlyToolName>();
  for (const item of raw) {
    if (typeof item === 'string' && allowSet.has(item)) {
      out.add(item as ReadOnlyToolName);
    }
  }
  return Array.from(out);
}

function sanitizeCategories(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const validMap = new Map(KNOWN_POLICY_CATEGORIES.map((c) => [c.toLowerCase(), c]));
  const out = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string') {
      const hit = validMap.get(item.trim().toLowerCase());
      if (hit) out.add(hit);
    }
  }
  return Array.from(out);
}

function inferFallbackToolsForQuestion(question: string, refs: string[]): ReadOnlyToolName[] {
  const q = question.toLowerCase();
  const tools = new Set<ReadOnlyToolName>();
  for (const ref of refs) {
    if (ref.startsWith('PO')) tools.add('get_purchase_orders');
    if (ref.startsWith('PR')) tools.add('get_pending_purchase_requests');
    if (ref.startsWith('INV')) tools.add('get_invoice_exceptions');
  }
  if (/\b(po|purchase order|deliver|delayed|shipment|grn|receipt)\b/.test(q)) {
    tools.add('get_purchase_orders');
  }
  if (/\b(pr|purchase request|requisition|approval queue|pending request)\b/.test(q)) {
    tools.add('get_pending_purchase_requests');
  }
  if (/\b(invoice|overdue|mismatch|duplicate|payment)\b/.test(q)) {
    tools.add('get_invoice_exceptions');
  }
  if (/\b(spend|total|budget|cost|expense)\b/.test(q)) {
    tools.add('get_spend_summary');
  }
  if (/\b(sla|breach|bottleneck|delayed|late|overdue)\b/.test(q)) {
    tools.add('get_sla_breaches');
  }
  if (/\b(vendor|supplier|gstin)\b/.test(q)) {
    tools.add('get_vendor_list');
  }
  return Array.from(tools);
}

export async function classifyCopilotQuery(
  question: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  ai: GoogleGenAI,
  model: string
): Promise<QueryRouteResult> {
  const refs = extractEntityRefs(question);
  const recentContext = history
    .slice(-4)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content.slice(0, 220)}`)
    .join('\n');

  const systemInstruction = `You are a strict intent router for ProcureIQ, an AI-powered Procure-to-Pay (P2P) platform.
Classify the user's question into EXACTLY ONE category:

1. "knowledge" — General rules, policy, SOPs, workflows, definitions, or permission questions where the user is NOT asking to inspect live records in the database.
   Examples:
   - "What is the P2P process?"
   - "What is the manager approval policy?"
   - "Explain three-way matching."
   - "Can I raise a purchase request without manager approval?"
   -> selectedTools MUST be [].

2. "transaction" — Live ERP record lookups, statuses, lists, counts, delays, overdue items, or spend summaries with NO request for company policy/SOP explanation.
   Examples:
   - "Show pending purchase orders."
   - "What is the status of PO101?"
   - "Which purchase orders are delayed?"
   - "Which invoices are overdue?"
   -> categoryHints MUST be [].

3. "combined" — Explicitly needs BOTH live ERP transaction records AND company policy/SOP/compliance rules.
   Examples:
   - "Why is PO101 delayed according to company policy?"
   - "Does this invoice comply with procurement policy?"
   - "Are our pending PRs following approval rules?"
   -> Select the minimal relevant ERP tools AND relevant categoryHints.

Be strict: never select irrelevant tools, and never classify a pure policy question as transaction or combined.`;

  const prompt = `${recentContext ? `Recent conversation (for pronoun resolution only):\n${recentContext}\n\n` : ''}Detected record references in question: ${refs.length > 0 ? refs.join(', ') : 'none'}\n\nUser question:\n${question}`;

  const interaction = await ai.interactions.create({
    model,
    input: prompt,
    system_instruction: systemInstruction,
    generation_config: { thinking_level: 'minimal' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: ROUTER_SCHEMA,
    },
  });

  const raw = interaction.output_text?.trim();
  if (!raw) {
    throw new Error('Query router returned an empty classification.');
  }

  const parsed = JSON.parse(raw) as {
    queryType: CopilotQueryType;
    rationale: string;
    selectedTools: string[];
    categoryHints: string[];
  };

  let queryType: CopilotQueryType =
    parsed.queryType === 'knowledge' ||
    parsed.queryType === 'transaction' ||
    parsed.queryType === 'combined'
      ? parsed.queryType
      : refs.length > 0
      ? 'transaction'
      : 'knowledge';

  // Enforce strict guardrails on tool selection per route
  let allowedTools = sanitizeTools(parsed.selectedTools);
  let categoryHints = sanitizeCategories(parsed.categoryHints);

  if (queryType === 'knowledge') {
    allowedTools = [];
  } else if (queryType === 'transaction') {
    categoryHints = [];
    if (allowedTools.length === 0) {
      allowedTools = inferFallbackToolsForQuestion(question, refs);
    }
  } else {
    // combined
    if (allowedTools.length === 0) {
      allowedTools = inferFallbackToolsForQuestion(question, refs);
    }
  }

  return {
    queryType,
    rationale: parsed.rationale?.trim() || `Routed as ${queryType} query.`,
    requestedRefs: refs,
    categoryHints,
    allowedTools,
    requiresPolicy: queryType === 'knowledge' || queryType === 'combined',
    requiresTransactions: queryType === 'transaction' || queryType === 'combined',
  };
}
