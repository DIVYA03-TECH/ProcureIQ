import { cosineSimilarity } from '../rag/embeddingProvider.ts';
import { normalizeEntityRef } from './router.ts';

export interface RagChunkInput {
  id: string;
  docId: string;
  documentName: string;
  category: string;
  pageNumber: number;
  chunkIndex: number;
  text: string;
  embedding?: number[];
  embeddingModel?: string;
  docStatus?: string;
  allowedRoles: string[];
}

export interface RetrievedRagChunk extends RagChunkInput {
  score: number;
  cosineScore: number;
  keywordScore: number;
  matchedTerms: string[];
}

export interface RagRetrievalStats {
  totalChunksChecked: number;
  indexedChunks: number;
  permittedChunks: number;
  indexedWithEmbeddings: number;
  missingEmbeddings: number;
  matchedChunks: number;
}

export interface ErpContextSnapshot {
  userRole: string;
  userDepartment?: string;
  currency: string;
  settings?: Record<string, unknown>;
  departments?: Array<Record<string, unknown>>;
  vendors?: Array<Record<string, unknown>>;
  purchaseRequests?: Array<Record<string, unknown>>;
  purchaseOrders?: Array<Record<string, unknown>>;
  goodsReceipts?: Array<Record<string, unknown>>;
  invoices?: Array<Record<string, unknown>>;
  payments?: Array<Record<string, unknown>>;
  processLogs?: Array<Record<string, unknown>>;
  approvals?: Array<Record<string, unknown>>;
  chunks?: RagChunkInput[];
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'were',
  'have', 'has', 'had', 'not', 'but', 'what', 'when', 'where', 'which', 'who',
  'whom', 'why', 'how', 'can', 'could', 'would', 'should', 'does', 'did', 'will',
  'shall', 'may', 'might', 'about', 'into', 'over', 'after', 'before', 'between',
  'under', 'without', 'within', 'according', 'explain', 'describe', 'tell',
  'show', 'give', 'list', 'find', 'our', 'your', 'their', 'its', 'any', 'all',
  'some', 'more', 'most', 'only', 'also', 'very', 'just', 'than', 'then',
  'company', 'process', 'please', 'need', 'want', 'know', 'does', 'raise',
  'status', 'delayed', 'currently', 'these', 'those', 'there', 'here',
]);

function asArray<T>(val: T[] | undefined): T[] {
  return Array.isArray(val) ? val : [];
}

function num(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function str(val: unknown): string {
  return typeof val === 'string' ? val : '';
}

function extractDomainTerms(text: string): string[] {
  const tokens = text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
  return Array.from(new Set(tokens));
}

export function retrieveTopChunksDetailed(
  queryEmbedding: number[] | null,
  question: string,
  chunks: RagChunkInput[],
  userRole: string,
  options?: {
    topK?: number;
    categoryHints?: string[];
  }
): { chunks: RetrievedRagChunk[]; stats: RagRetrievalStats } {
  const topK = options?.topK ?? 5;
  const categoryHints = (options?.categoryHints ?? []).map((c) => c.toLowerCase());

  const totalChunksChecked = chunks.length;

  // Exclude chunks belonging to Failed or Processing documents when docStatus is provided
  const indexedChunks = chunks.filter(
    (c) => !c.docStatus || c.docStatus === 'Indexed'
  );

  // Enforce RBAC role visibility strictly server-side
  const permitted = indexedChunks.filter(
    (c) =>
      userRole === 'Admin' ||
      (Array.isArray(c.allowedRoles) && c.allowedRoles.includes(userRole))
  );

  const indexedWithEmbeddings = permitted.filter(
    (c) => Array.isArray(c.embedding) && c.embedding.length > 0
  ).length;
  const missingEmbeddings = permitted.length - indexedWithEmbeddings;

  if (permitted.length === 0) {
    return {
      chunks: [],
      stats: {
        totalChunksChecked,
        indexedChunks: indexedChunks.length,
        permittedChunks: 0,
        indexedWithEmbeddings: 0,
        missingEmbeddings: 0,
        matchedChunks: 0,
      },
    };
  }

  const domainTerms = extractDomainTerms(question);

  const scored: RetrievedRagChunk[] = permitted.map((chunk) => {
    const hasCompatibleEmbedding = Boolean(
      queryEmbedding &&
        queryEmbedding.length > 0 &&
        Array.isArray(chunk.embedding) &&
        chunk.embedding.length === queryEmbedding.length
    );

    const cosineScore = hasCompatibleEmbedding
      ? Math.max(0, cosineSimilarity(queryEmbedding!, chunk.embedding!))
      : 0;

    const haystack = `${chunk.documentName} ${chunk.category} ${chunk.text}`.toLowerCase();
    const matchedTerms = domainTerms.filter((term) => haystack.includes(term));
    const keywordScore = domainTerms.length > 0 ? matchedTerms.length / domainTerms.length : 0;

    // Soft metadata category boost when the query router identifies relevant categories
    const categoryBoost =
      categoryHints.length > 0 &&
      categoryHints.some((hint) => chunk.category.toLowerCase().includes(hint))
        ? 0.08
        : 0;

    // Combined hybrid score
    const score = hasCompatibleEmbedding
      ? Math.min(1, cosineScore * 0.78 + keywordScore * 0.22 + categoryBoost)
      : Math.min(1, keywordScore + categoryBoost);

    return {
      ...chunk,
      score: Math.round(score * 1000) / 1000,
      cosineScore: Math.round(cosineScore * 1000) / 1000,
      keywordScore: Math.round(keywordScore * 1000) / 1000,
      matchedTerms,
    };
  });

  // Strict relevance gate to avoid returning unrelated chunks or hallucinated policy hits
  const relevant = scored.filter((c) => {
    const hasCompatibleEmbedding = Boolean(
      queryEmbedding &&
        queryEmbedding.length > 0 &&
        Array.isArray(c.embedding) &&
        c.embedding.length === queryEmbedding.length
    );

    if (hasCompatibleEmbedding) {
      return (
        c.cosineScore >= 0.52 ||
        (c.cosineScore >= 0.38 && c.keywordScore >= 0.25 && c.matchedTerms.length >= 1) ||
        (c.keywordScore >= 0.45 && c.matchedTerms.length >= 2)
      );
    }

    // Keyword-only fallback requires meaningful domain-term hits
    if (domainTerms.length >= 4) {
      return c.matchedTerms.length >= 2 && c.keywordScore >= 0.3;
    }
    return c.matchedTerms.length >= 1 && c.keywordScore >= 0.35;
  });

  const sorted = relevant.sort((a, b) => b.score - a.score).slice(0, topK);

  return {
    chunks: sorted,
    stats: {
      totalChunksChecked,
      indexedChunks: indexedChunks.length,
      permittedChunks: permitted.length,
      indexedWithEmbeddings,
      missingEmbeddings,
      matchedChunks: sorted.length,
    },
  };
}

export function retrieveTopChunks(
  queryEmbedding: number[] | null,
  question: string,
  chunks: RagChunkInput[],
  userRole: string,
  topK = 5
): Array<RagChunkInput & { score: number }> {
  return retrieveTopChunksDetailed(queryEmbedding, question, chunks, userRole, { topK }).chunks;
}

// Predefined, parameterized, strictly read-only tool definitions for Gemini function calling
export const COPILOT_TOOL_DECLARATIONS = [
  {
    type: 'function' as const,
    name: 'get_pending_purchase_requests',
    description: 'Returns purchase requests filtered by PR number, status, or department name.',
    parameters: {
      type: 'object',
      properties: {
        prNumber: {
          type: 'string',
          description: 'Optional PR number (handles formats like PR101 or PR-0101)',
        },
        status: {
          type: 'string',
          description:
            'Optional status filter: Draft, Pending, Returned for Modification, Approved, Rejected, Cancelled',
        },
        departmentName: {
          type: 'string',
          description: 'Optional department name substring filter',
        },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'get_purchase_orders',
    description:
      'Returns purchase orders filtered by status, PO number (normalized matching e.g. PO101 matches PO-0101), or delayed flag. When searching a specific PO, also returns linked PR, GRN, invoice, and SLA log details.',
    parameters: {
      type: 'object',
      properties: {
        poNumber: { type: 'string', description: 'Optional exact or normalized PO number' },
        status: { type: 'string', description: 'Optional status filter' },
        onlyDelayed: {
          type: 'boolean',
          description: 'Set true to return only POs past expectedDeliveryDate',
        },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'get_invoice_exceptions',
    description:
      'Returns invoices with mismatches, duplicate flags, missing GRNs, or overdue payment status. Can also look up a specific invoice or PO number.',
    parameters: {
      type: 'object',
      properties: {
        invoiceNumber: { type: 'string', description: 'Optional invoice number filter' },
        poNumber: { type: 'string', description: 'Optional PO number filter' },
        includeAll: {
          type: 'boolean',
          description: 'Set true to return all visible invoices instead of only exceptions',
        },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'get_spend_summary',
    description: 'Computes spend totals by department or vendor from actual recorded POs.',
    parameters: {
      type: 'object',
      properties: {
        groupBy: {
          type: 'string',
          description: 'department or vendor',
        },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'get_sla_breaches',
    description: 'Returns workflow stages that are delayed or exceeded configured SLA business days.',
    parameters: {
      type: 'object',
      properties: {
        stage: { type: 'string', description: 'Optional stage name filter' },
        refNumber: { type: 'string', description: 'Optional PR/PO/Invoice reference filter' },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'get_vendor_list',
    description: 'Returns vendors with category, status, and linked PO counts.',
    parameters: {
      type: 'object',
      properties: {
        search: { type: 'string', description: 'Optional vendor name or category filter' },
      },
    },
  },
];

export function getToolDeclarationsForNames(names: string[]) {
  const allow = new Set(names);
  return COPILOT_TOOL_DECLARATIONS.filter((t) => allow.has(t.name));
}

function refMatches(candidate: unknown, filterRaw: string): boolean {
  const cStr = str(candidate);
  if (!cStr) return false;
  const fLow = filterRaw.trim().toLowerCase();
  if (cStr.toLowerCase().includes(fLow)) return true;
  const normCandidate = normalizeEntityRef(cStr);
  const normFilter = normalizeEntityRef(filterRaw);
  return Boolean(normFilter) && (normCandidate === normFilter || normCandidate.includes(normFilter));
}

export function executeReadOnlyTool(
  name: string,
  args: Record<string, unknown>,
  snapshot: ErpContextSnapshot
): Record<string, unknown> {
  const today = new Date().toISOString().slice(0, 10);

  switch (name) {
    case 'get_pending_purchase_requests': {
      const prFilter = str(args.prNumber);
      const statusFilter = str(args.status).toLowerCase();
      const deptFilter = str(args.departmentName).toLowerCase();
      let items = asArray(snapshot.purchaseRequests);
      if (prFilter) {
        items = items.filter((r) => refMatches(r.prNumber, prFilter));
      }
      if (statusFilter) {
        items = items.filter((r) => str(r.status).toLowerCase() === statusFilter);
      }
      if (deptFilter) {
        items = items.filter((r) => str(r.departmentName).toLowerCase().includes(deptFilter));
      }
      return {
        count: items.length,
        currency: snapshot.currency,
        records: items.slice(0, 25).map((r) => ({
          prNumber: r.prNumber,
          departmentName: r.departmentName,
          employeeName: r.employeeName,
          totalAmount: r.totalAmount,
          status: r.status,
          currentApproverRole: r.currentApproverRole,
          requiredDate: r.requiredDate,
          submittedAt: r.submittedAt,
        })),
      };
    }

    case 'get_purchase_orders': {
      const poFilter = str(args.poNumber);
      const statusFilter = str(args.status).toLowerCase();
      const onlyDelayed = Boolean(args.onlyDelayed);
      let items = asArray(snapshot.purchaseOrders);
      if (poFilter) {
        items = items.filter((po) => refMatches(po.poNumber, poFilter));
      }
      if (statusFilter) {
        items = items.filter((po) => str(po.status).toLowerCase() === statusFilter);
      }
      if (onlyDelayed) {
        items = items.filter(
          (po) =>
            !['Completed', 'Cancelled', 'Received'].includes(str(po.status)) &&
            str(po.expectedDeliveryDate) &&
            str(po.expectedDeliveryDate) < today
        );
      }

      const grns = asArray(snapshot.goodsReceipts);
      const invoices = asArray(snapshot.invoices);
      const logs = asArray(snapshot.processLogs);

      return {
        count: items.length,
        asOfDate: today,
        currency: snapshot.currency,
        records: items.slice(0, 25).map((po) => {
          const poNum = str(po.poNumber);
          const expectedDate = str(po.expectedDeliveryDate);
          const isDelayed =
            !['Completed', 'Cancelled', 'Received'].includes(str(po.status)) &&
            Boolean(expectedDate) &&
            expectedDate < today;

          const base = {
            poNumber: po.poNumber,
            prNumber: po.prNumber,
            vendorName: po.vendorName,
            departmentName: po.departmentName,
            totalAmount: po.totalAmount,
            status: po.status,
            orderDate: po.orderDate,
            expectedDeliveryDate: po.expectedDeliveryDate,
            isDelayed,
          };

          if (poFilter && poNum) {
            const linkedGrns = grns
              .filter((g) => refMatches(g.poNumber, poNum))
              .map((g) => ({
                grnNumber: g.grnNumber,
                totalAcceptedQty: g.totalAcceptedQty,
                totalRejectedQty: g.totalRejectedQty,
                inspectionStatus: g.inspectionStatus,
              }));
            const linkedInvoices = invoices
              .filter((i) => refMatches(i.poNumber, poNum))
              .map((i) => ({
                invoiceNumber: i.invoiceNumber,
                totalAmount: i.totalAmount,
                verificationStatus: i.verificationStatus,
                paymentStatus: i.paymentStatus,
                mismatchFlags: i.mismatchFlags,
                missingGrnFlag: i.missingGrnFlag,
              }));
            const linkedSlaLogs = logs
              .filter((l) => refMatches(l.refNumber, poNum) || (po.prNumber && refMatches(l.refNumber, str(po.prNumber))))
              .map((l) => ({
                refNumber: l.refNumber,
                stage: l.stage,
                status: l.status,
                durationBusinessDays: l.durationBusinessDays,
                slaBusinessDays: l.slaBusinessDays,
                delayBusinessDays: l.delayBusinessDays,
              }));
            return {
              ...base,
              linkedGoodsReceipts: linkedGrns,
              linkedInvoices,
              linkedSlaLogs,
            };
          }

          return base;
        }),
      };
    }

    case 'get_invoice_exceptions': {
      const invFilter = str(args.invoiceNumber);
      const poFilter = str(args.poNumber);
      const includeAll = Boolean(args.includeAll) || Boolean(invFilter);
      let items = asArray(snapshot.invoices);
      if (invFilter) {
        items = items.filter((inv) => refMatches(inv.invoiceNumber, invFilter));
      }
      if (poFilter) {
        items = items.filter((inv) => refMatches(inv.poNumber, poFilter));
      }
      if (!includeAll) {
        items = items.filter(
          (inv) =>
            str(inv.verificationStatus) === 'Mismatch' ||
            Boolean(inv.duplicateFlag) ||
            Boolean(inv.missingGrnFlag) ||
            (str(inv.paymentStatus) !== 'Paid' && str(inv.dueDate) && str(inv.dueDate) < today)
        );
      }
      return {
        count: items.length,
        asOfDate: today,
        currency: snapshot.currency,
        records: items.slice(0, 25).map((inv) => ({
          invoiceNumber: inv.invoiceNumber,
          poNumber: inv.poNumber,
          vendorName: inv.vendorName,
          totalAmount: inv.totalAmount,
          dueDate: inv.dueDate,
          isOverdue: str(inv.paymentStatus) !== 'Paid' && Boolean(str(inv.dueDate)) && str(inv.dueDate) < today,
          verificationStatus: inv.verificationStatus,
          paymentStatus: inv.paymentStatus,
          duplicateFlag: inv.duplicateFlag,
          missingGrnFlag: inv.missingGrnFlag,
          mismatchFlags: inv.mismatchFlags,
        })),
      };
    }

    case 'get_spend_summary': {
      const groupBy = str(args.groupBy).toLowerCase() === 'vendor' ? 'vendorName' : 'departmentName';
      const pos = asArray(snapshot.purchaseOrders).filter((p) => str(p.status) !== 'Cancelled');
      const totals: Record<string, { total: number; poCount: number }> = {};
      for (const po of pos) {
        const key = str(po[groupBy]) || 'Unassigned';
        if (!totals[key]) totals[key] = { total: 0, poCount: 0 };
        totals[key].total += num(po.totalAmount);
        totals[key].poCount += 1;
      }
      return {
        currency: snapshot.currency,
        groupBy,
        totalSpend: pos.reduce((s, p) => s + num(p.totalAmount), 0),
        breakdown: Object.entries(totals)
          .map(([label, val]) => ({ label, ...val }))
          .sort((a, b) => b.total - a.total),
      };
    }

    case 'get_sla_breaches': {
      const stageFilter = str(args.stage).toLowerCase();
      const refFilter = str(args.refNumber);
      let logs = asArray(snapshot.processLogs).filter(
        (l) => str(l.status) === 'Delayed' || num(l.delayBusinessDays) > 0
      );
      if (stageFilter) {
        logs = logs.filter((l) => str(l.stage).toLowerCase().includes(stageFilter));
      }
      if (refFilter) {
        logs = logs.filter((l) => refMatches(l.refNumber, refFilter));
      }
      return {
        count: logs.length,
        records: logs.slice(0, 25).map((l) => ({
          refNumber: l.refNumber,
          stage: l.stage,
          departmentName: l.departmentName,
          assigneeName: l.assigneeName,
          durationBusinessDays: l.durationBusinessDays,
          slaBusinessDays: l.slaBusinessDays,
          delayBusinessDays: l.delayBusinessDays,
          status: l.status,
        })),
      };
    }

    case 'get_vendor_list': {
      const search = str(args.search).toLowerCase();
      const pos = asArray(snapshot.purchaseOrders);
      let vendors = asArray(snapshot.vendors);
      if (search) {
        vendors = vendors.filter(
          (v) =>
            str(v.name).toLowerCase().includes(search) ||
            str(v.category).toLowerCase().includes(search)
        );
      }
      return {
        count: vendors.length,
        records: vendors.slice(0, 30).map((v) => ({
          vendorCode: v.vendorCode,
          name: v.name,
          category: v.category,
          gstin: v.gstin,
          status: v.status,
          poCount: pos.filter((p) => str(p.vendorId) === str(v.id)).length,
        })),
      };
    }

    default:
      return { error: `Unknown read-only tool: ${name}` };
  }
}
