import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Bot,
  Database,
  FileText,
  GitMerge,
  MessageSquare,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Square,
  Trash2,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState.tsx';
import { PageLayout } from '../components/PageLayout.tsx';
import { StatTile } from '../components/StatTile.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useErpData } from '../contexts/ErpDataContext.tsx';
import { useToast } from '../contexts/ToastContext.tsx';
import { motionTokens, ThinkingDots } from '../motion.tsx';
import { apiPostJson } from '../services/api.ts';
import {
  appendChatMessage,
  createChatSession,
  deleteChatSession,
  listChatMessages,
  listChatSessions,
  listChunksForUser,
} from '../services/erpService.ts';
import type {
  ChatMessage,
  ChatSession,
  CopilotCitation,
  CopilotEvidenceItem,
  CopilotQueryType,
  CopilotRetrievalSummary,
  CopilotSourceDocument,
} from '../types/erp.ts';

interface CopilotApiResponse {
  answer: string;
  directAnswer: string;
  queryType: CopilotQueryType;
  facts: string[];
  supportingEvidence: CopilotEvidenceItem[];
  sourceDocuments: CopilotSourceDocument[];
  recommendations: string[];
  citations: CopilotCitation[];
  toolsUsed: string[];
  missingInfo: boolean;
  retrievalSummary: CopilotRetrievalSummary;
  provider: string;
  model: string;
}

function dedupeMessages(items: ChatMessage[]): ChatMessage[] {
  const seen = new Set<string>();
  const result: ChatMessage[] = [];
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

const SUGGESTED_PROMPTS = [
  'Can I raise a purchase request without manager approval?',
  'Which purchase orders are delayed?',
  'Why is PO101 delayed according to company policy?',
  'Explain the three-way matching process.',
];

function RouteLabel({
  queryType,
  summary,
}: {
  queryType?: CopilotQueryType;
  summary?: CopilotRetrievalSummary;
}) {
  if (!queryType) return null;
  const meta =
    queryType === 'knowledge'
      ? { label: 'Knowledge Query (Policy RAG Only)', icon: BookOpen, color: 'text-primary' }
      : queryType === 'transaction'
      ? { label: 'Transaction Query (ERP Data Tools Only)', icon: Database, color: 'text-accent-teal' }
      : { label: 'Combined Query (ERP Data + Policy RAG)', icon: GitMerge, color: 'text-heading' };
  const Icon = meta.icon;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted pb-2 border-b border-border-subtle">
      <span className={`inline-flex items-center gap-1 font-semibold ${meta.color}`}>
        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
        {meta.label}
      </span>
      {summary && summary.toolsCalled.length > 0 && (
        <span className="font-mono">Tools: {summary.toolsCalled.join(', ')}</span>
      )}
      {summary && summary.ragExecuted && (
        <span className="font-mono">
          RAG: {summary.matchedChunks} matched / {summary.permittedChunks} permitted
          {summary.missingEmbeddings > 0 ? ` (${summary.missingEmbeddings} unembedded)` : ''}
        </span>
      )}
    </div>
  );
}

export function CopilotPage() {
  const { profile, settings } = useAuth();
  const {
    departments,
    vendors,
    purchaseRequests,
    purchaseOrders,
    goodsReceipts,
    invoices,
    payments,
    processLogs,
    approvals,
    documents,
  } = useErpData();
  const { toast, confirm } = useToast();

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [lastQuestion, setLastQuestion] = useState<string | null>(null);
  const [selectedSourceKey, setSelectedSourceKey] = useState<string | null>(null);
  const skipLoadForSessionRef = useRef<string | null>(null);
  const activeSessionIdRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    activeSessionIdRef.current = activeSessionId;
  }, [activeSessionId]);

  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    listChatSessions(profile.uid)
      .then((list) => {
        if (cancelled) return;
        setSessions(list);
        if (list.length > 0) setActiveSessionId((prev) => prev || list[0].id);
      })
      .catch(() => {
        if (!cancelled) setSessions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [profile]);

  useEffect(() => {
    if (!activeSessionId) {
      setMessages([]);
      return;
    }
    if (skipLoadForSessionRef.current === activeSessionId) {
      skipLoadForSessionRef.current = null;
      return;
    }
    let cancelled = false;
    listChatMessages(activeSessionId)
      .then((items) => {
        if (!cancelled) setMessages(dedupeMessages(items));
      })
      .catch(() => {
        if (!cancelled) setMessages([]);
      });
    return () => {
      cancelled = true;
    };
  }, [activeSessionId]);

  const startNewChat = async () => {
    if (!profile) return;
    const s = await createChatSession(profile.uid, `Conversation ${sessions.length + 1}`);
    skipLoadForSessionRef.current = s.id;
    activeSessionIdRef.current = s.id;
    setSessions((prev) => (prev.some((x) => x.id === s.id) ? prev : [s, ...prev]));
    setActiveSessionId(s.id);
    setMessages([]);
    setApiError(null);
    setSelectedSourceKey(null);
  };

  const handleDeleteSession = async (id: string) => {
    const ok = await confirm({
      title: 'Delete conversation',
      message: 'Delete this saved Copilot conversation history?',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteChatSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeSessionId === id) {
        setActiveSessionId(null);
        setMessages([]);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete chat.');
    }
  };

  const stopGeneration = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setSending(false);
    toast.info('Generation stopped.');
  };

  const sendMessage = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || !profile || sending) return;
    setApiError(null);
    setLastQuestion(q);
    setSending(true);
    setInput('');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let sessionId = activeSessionId;
      if (!sessionId) {
        const s = await createChatSession(profile.uid, q.slice(0, 60));
        skipLoadForSessionRef.current = s.id;
        activeSessionIdRef.current = s.id;
        setSessions((prev) => (prev.some((x) => x.id === s.id) ? prev : [s, ...prev]));
        setActiveSessionId(s.id);
        sessionId = s.id;
      }

      const userMsgId = await appendChatMessage(sessionId, profile.uid, {
        role: 'user',
        content: q,
      });

      const optimisticUser: ChatMessage = {
        id: userMsgId,
        sessionId,
        userUid: profile.uid,
        role: 'user',
        content: q,
      };
      if (activeSessionIdRef.current === sessionId) {
        setMessages((prev) => dedupeMessages([...prev, optimisticUser]));
      }

      // Fetch strictly role-filtered document chunks and annotate with parent document status
      const docStatusMap = new Map(documents.map((d) => [d.id, d.status]));
      const chunks = await listChunksForUser(profile).catch(() => []);

      const snapshot = {
        userRole: profile.role,
        userDepartment: profile.departmentName,
        currency: settings.currency,
        departments: departments.map((d) => ({ id: d.id, code: d.code, name: d.name })),
        vendors: vendors.map((v) => ({
          id: v.id,
          vendorCode: v.vendorCode,
          name: v.name,
          category: v.category,
          gstin: v.gstin,
          status: v.status,
        })),
        purchaseRequests: purchaseRequests.map((p) => ({
          id: p.id,
          prNumber: p.prNumber,
          departmentName: p.departmentName,
          employeeName: p.employeeName,
          totalAmount: p.totalAmount,
          status: p.status,
          currentApproverRole: p.currentApproverRole,
          requiredDate: p.requiredDate,
          submittedAt: p.submittedAt,
        })),
        purchaseOrders: purchaseOrders.map((p) => ({
          id: p.id,
          poNumber: p.poNumber,
          prNumber: p.prNumber,
          vendorId: p.vendorId,
          vendorName: p.vendorName,
          departmentName: p.departmentName,
          totalAmount: p.totalAmount,
          status: p.status,
          orderDate: p.orderDate,
          expectedDeliveryDate: p.expectedDeliveryDate,
        })),
        goodsReceipts: goodsReceipts.map((g) => ({
          id: g.id,
          grnNumber: g.grnNumber,
          poNumber: g.poNumber,
          vendorName: g.vendorName,
          totalAcceptedQty: g.totalAcceptedQty,
          totalRejectedQty: g.totalRejectedQty,
          inspectionStatus: g.inspectionStatus,
        })),
        invoices: invoices.map((i) => ({
          id: i.id,
          invoiceNumber: i.invoiceNumber,
          poNumber: i.poNumber,
          vendorName: i.vendorName,
          totalAmount: i.totalAmount,
          dueDate: i.dueDate,
          verificationStatus: i.verificationStatus,
          paymentStatus: i.paymentStatus,
          duplicateFlag: i.duplicateFlag,
          missingGrnFlag: i.missingGrnFlag,
          mismatchFlags: i.mismatchFlags,
        })),
        payments: payments.map((p) => ({
          id: p.id,
          paymentRef: p.paymentRef,
          invoiceNumber: p.invoiceNumber,
          vendorName: p.vendorName,
          amount: p.amount,
          paymentDate: p.paymentDate,
          status: p.status,
        })),
        processLogs: processLogs.map((l) => ({
          refNumber: l.refNumber,
          stage: l.stage,
          departmentName: l.departmentName,
          assigneeName: l.assigneeName,
          durationBusinessDays: l.durationBusinessDays,
          slaBusinessDays: l.slaBusinessDays,
          delayBusinessDays: l.delayBusinessDays,
          status: l.status,
        })),
        approvals: approvals.map((a) => ({
          prNumber: a.prNumber,
          approverName: a.approverName,
          requiredRole: a.requiredRole,
          action: a.action,
          reason: a.reason,
        })),
        chunks: chunks.map((c) => ({
          id: c.id,
          docId: c.docId,
          documentName: c.documentName,
          category: c.category,
          pageNumber: c.pageNumber,
          chunkIndex: c.chunkIndex,
          text: c.text,
          embedding: c.embedding,
          embeddingModel: c.embeddingModel,
          docStatus: docStatusMap.get(c.docId),
          allowedRoles: c.allowedRoles,
        })),
      };

      const res = await apiPostJson<CopilotApiResponse>(
        '/api/copilot/chat',
        {
          question: q,
          history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
          snapshot,
        },
        { signal: controller.signal }
      );

      const directAnswer = res.directAnswer || res.answer;

      const assistantPayload = {
        role: 'assistant' as const,
        content: directAnswer,
        queryType: res.queryType,
        facts: res.facts,
        supportingEvidence: res.supportingEvidence,
        sourceDocuments: res.sourceDocuments,
        recommendations: res.recommendations,
        citations: res.citations,
        toolsUsed: res.toolsUsed,
        missingInfo: res.missingInfo,
        retrievalSummary: res.retrievalSummary,
      };

      const assistantMsgId = await appendChatMessage(sessionId, profile.uid, assistantPayload);

      if (activeSessionIdRef.current === sessionId) {
        setMessages((prev) =>
          dedupeMessages([
            ...prev,
            {
              id: assistantMsgId,
              sessionId,
              userUid: profile.uid,
              ...assistantPayload,
            },
          ])
        );
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const msg = err instanceof Error ? err.message : 'Copilot request failed.';
      setApiError(msg);
      toast.error(msg);
    } finally {
      abortRef.current = null;
      setSending(false);
    }
  };

  // Collect latest assistant sources for the right-hand Sources panel
  const latestSources = useMemo(() => {
    const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
    return {
      docs: lastAssistant?.sourceDocuments ?? [],
      evidence: lastAssistant?.supportingEvidence ?? [],
      citations: lastAssistant?.citations ?? [],
    };
  }, [messages]);

  const indexedDocsCount = documents.filter((d) => d.status === 'Indexed').length;

  return (
    <PageLayout
      hero={{
        title: 'ProcureIQ Assistant',
        description:
          'Ask questions about policies, purchase orders, invoices, or delays with grounded citations separating facts from AI recommendations.',
        illustration: 'copilot',
        primaryAction: {
          label: 'New conversation',
          icon: Plus,
          onClick: () => void startNewChat(),
        },
      }}
      tiles={
        <>
          <StatTile label="Conversations" value={sessions.length} hint="Saved threads" tone="teal" icon={MessageSquare} />
          <StatTile label="Messages" value={messages.length} hint="Active thread" tone="teal" icon={Bot} />
          <StatTile label="Indexed Docs" value={indexedDocsCount} hint="Policy sources" tone="green" icon={BookOpen} />
          <StatTile label="Role Access" value={profile?.role ?? 'Employee'} hint="RBAC data scope" tone="warm" icon={ShieldCheck} />
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[560px]">
        {/* 1. History sidebar */}
        <aside className="lg:col-span-3 card-surface flex flex-col overflow-hidden max-h-[680px]">
          <div className="px-4 py-3 border-b border-border-subtle flex items-center justify-between bg-surface-subtle">
            <span className="text-xs font-semibold text-heading">Conversations</span>
            <button
              type="button"
              onClick={() => void startNewChat()}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              New
            </button>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-border-subtle">
            {sessions.length === 0 ? (
              <div className="p-5 text-xs text-muted text-center">No saved conversations yet.</div>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveSessionId(s.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveSessionId(s.id);
                    }
                  }}
                  className={`px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer text-xs transition-colors ${
                    activeSessionId === s.id
                      ? 'bg-primary-soft text-primary font-semibold'
                      : 'text-body hover:bg-canvas'
                  }`}
                >
                  <span className="truncate">{s.title}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleDeleteSession(s.id);
                    }}
                    className="text-muted hover:text-status-red-text p-1 rounded shrink-0"
                    aria-label="Delete session"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* 2. Chat panel */}
        <section className="lg:col-span-6 card-surface flex flex-col overflow-hidden max-h-[680px]">
          <div className="px-5 py-3 border-b border-border-subtle bg-surface-subtle flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold text-heading">ProcureIQ Assistant</h3>
              <p className="text-[11px] text-muted">
                Routes automatically to Policy RAG, read-only ERP tools, or both
              </p>
            </div>
            <StatusBadge status="Active" label={profile?.role ?? 'Employee'} tone="teal" />
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="py-4 space-y-4">
                <EmptyState
                  illustration="copilot"
                  title="ProcureIQ Assistant"
                  description="Hi, I'm ProcureIQ Assistant. Ask me about your purchase orders, invoices, approvals or company policies."
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SUGGESTED_PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => void sendMessage(p)}
                      className="p-3 text-left text-xs font-medium text-heading bg-surface-subtle border border-border-subtle rounded-xl hover:border-primary hover:bg-primary-soft transition-colors"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: motionTokens.duration.medium, ease: motionTokens.ease.out }}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-2xl w-full rounded-xl p-4 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-sidebar text-white'
                        : 'bg-canvas border border-border-subtle text-body space-y-3'
                    }`}
                  >
                    {m.role === 'user' ? (
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    ) : (
                      <>
                        <RouteLabel queryType={m.queryType} summary={m.retrievalSummary} />

                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wide text-heading mb-1">
                            Direct Answer
                          </div>
                          <p className="whitespace-pre-wrap text-sm text-heading">{m.content}</p>
                        </div>

                        <div className="pt-2 border-t border-border-subtle">
                          <div className="text-[11px] font-semibold uppercase tracking-wide text-accent-teal mb-1">
                            Verified Facts
                          </div>
                          {(m.facts?.length ?? 0) > 0 ? (
                            <ul className="list-disc list-inside text-xs text-body space-y-1">
                              {m.facts!.map((f, i) => (
                                <li key={`${m.id}-fact-${i}`}>{f}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs text-muted">No verified facts returned for this query.</p>
                          )}
                        </div>

                        <div className="pt-2 border-t border-border-subtle">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                              AI Recommendations
                            </span>
                            <StatusBadge status="Human review required" tone="warm" label="Human review required" />
                          </div>
                          {(m.recommendations?.length ?? 0) > 0 ? (
                            <ul className="list-disc list-inside text-xs text-body space-y-1">
                              {m.recommendations!.map((r, i) => (
                                <li key={`${m.id}-rec-${i}`}>{r}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs text-muted">No additional actions recommended.</p>
                          )}
                        </div>

                        {(m.sourceDocuments?.length ?? 0) > 0 && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: motionTokens.duration.base, delay: 0.12 }}
                            className="pt-2 border-t border-border-subtle flex flex-wrap gap-1.5"
                          >
                            {m.sourceDocuments!.map((doc, idx) => (
                              <span
                                key={`${m.id}-chip-${idx}`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-soft border border-border-strong text-[11px] font-medium text-primary"
                              >
                                <BookOpen className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span className="truncate max-w-[160px]">{doc.documentName}</span>
                                {doc.pageNumber ? <span className="text-muted">p.{doc.pageNumber}</span> : null}
                              </span>
                            ))}
                          </motion.div>
                        )}
                      </>
                    )}
                  </div>
                </motion.div>
              ))
            )}

            {sending && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: motionTokens.duration.fast }}
                className="flex items-center justify-between gap-3 rounded-xl bg-primary-soft border border-border-strong px-4 py-3 text-xs text-primary"
              >
                <span className="inline-flex items-center gap-2.5">
                  <ThinkingDots />
                  <span>Thinking and retrieving grounded records</span>
                  <span className="inline-block w-1.5 h-3.5 bg-primary/80 rounded-xs animate-cursor-blink" aria-hidden="true" />
                </span>
                <button
                  type="button"
                  onClick={stopGeneration}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-status-red-text bg-surface border border-status-red-border rounded-lg hover:bg-status-red-bg"
                >
                  <Square className="w-3 h-3" aria-hidden="true" />
                  Stop
                </button>
              </motion.div>
            )}

            {apiError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-status-red-bg border border-status-red-border text-xs text-status-red-text flex flex-wrap items-center justify-between gap-2"
              >
                <span>{apiError}</span>
                {lastQuestion && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastQuestion)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold bg-white border border-status-red-border rounded-lg hover:bg-red-50"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    Retry
                  </button>
                )}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="p-3 border-t border-border-subtle bg-surface-subtle flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              aria-label="Ask ProcureIQ Assistant"
              placeholder="Ask about policies, PO status, delayed orders, or compliance..."
              className="flex-1 px-3 py-2 text-sm bg-white border border-border-strong rounded-lg focus:outline-none focus:border-primary"
            />
            {sending ? (
              <button
                type="button"
                onClick={stopGeneration}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-status-red-text hover:opacity-90 rounded-lg transition-colors"
              >
                <Square className="w-4 h-4" aria-hidden="true" />
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg disabled:opacity-50 transition-colors"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                Send
              </button>
            )}
          </form>
        </section>

        {/* 3. Sources & Evidence Panel */}
        <aside className="lg:col-span-3 card-surface flex flex-col overflow-hidden max-h-[680px]">
          <div className="px-4 py-3 border-b border-border-subtle bg-surface-subtle">
            <span className="text-xs font-semibold text-heading">Sources &amp; Evidence</span>
            <p className="text-[11px] text-muted">Latest answer citations</p>
          </div>
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
            {latestSources.docs.length === 0 &&
            latestSources.evidence.length === 0 &&
            latestSources.citations.length === 0 ? (
              <p className="text-center text-muted py-8 leading-relaxed">
                Sources, document page numbers, and ERP record IDs from the latest response appear here.
              </p>
            ) : (
              <>
                {latestSources.docs.map((doc, idx) => {
                  const key = `doc-${doc.docId}-${doc.pageNumber ?? idx}`;
                  const active = selectedSourceKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedSourceKey(active ? null : key)}
                      className={`w-full text-left p-3 rounded-xl border transition-colors ${
                        active
                          ? 'bg-primary-soft border-primary'
                          : 'bg-white border-border-subtle hover:bg-surface-subtle'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-semibold text-primary">
                        <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{doc.documentName}</span>
                      </div>
                      <div className="mt-1 text-[11px] text-muted">
                        {doc.pageNumber ? `Page ${doc.pageNumber}` : 'Policy document'}
                        {doc.category ? ` · ${doc.category}` : ''}
                      </div>
                      {doc.excerpt && (
                        <p className={`mt-1.5 text-body leading-relaxed ${active ? '' : 'line-clamp-3'}`}>
                          {doc.excerpt}
                        </p>
                      )}
                    </button>
                  );
                })}

                {latestSources.evidence.map((ev, idx) => {
                  const key = `ev-${ev.reference}-${idx}`;
                  const active = selectedSourceKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedSourceKey(active ? null : key)}
                      className={`w-full text-left p-3 rounded-xl border transition-colors ${
                        active
                          ? 'bg-primary-soft border-primary'
                          : 'bg-white border-border-subtle hover:bg-surface-subtle'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-mono font-semibold text-accent-teal">
                        <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{ev.reference}</span>
                        {ev.pageNumber ? <span className="text-muted">p.{ev.pageNumber}</span> : null}
                      </div>
                      <p className={`mt-1 text-body leading-relaxed ${active ? '' : 'line-clamp-3'}`}>
                        {ev.excerpt}
                      </p>
                    </button>
                  );
                })}

                {latestSources.docs.length === 0 &&
                  latestSources.evidence.length === 0 &&
                  latestSources.citations.map((c, idx) => (
                    <div key={idx} className="p-3 rounded-xl border border-border-subtle bg-white">
                      <div className="font-mono font-semibold text-heading">{c.label}</div>
                      {c.detail && <div className="text-[11px] text-muted mt-0.5">{c.detail}</div>}
                    </div>
                  ))}
              </>
            )}
          </div>
        </aside>
      </div>
    </PageLayout>
  );
}
