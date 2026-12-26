import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  FileText,
  Layers,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { DataTable, type RowAction } from '../components/DataTable.tsx';
import { FormField, FormSection, formInputClass } from '../components/FormSection.tsx';
import { PageLayout } from '../components/PageLayout.tsx';
import { StatTile } from '../components/StatTile.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { ButtonSpinnerContent, ProgressRing } from '../motion.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useErpData } from '../contexts/ErpDataContext.tsx';
import { useToast } from '../contexts/ToastContext.tsx';
import { apiUploadFile } from '../services/api.ts';
import {
  createDocumentWithChunks,
  deleteDocumentAndChunks,
  recordFailedDocument,
  verifyKnowledgeBaseIndex,
} from '../services/erpService.ts';
import type { DocumentRecord, KnowledgeBaseIndexDiagnostic, UserRole } from '../types/erp.ts';
import { ALL_ROLES, formatDisplayDate } from '../utils/business.ts';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function KbDocumentsPage({ onGoUpload }: { onGoUpload?: () => void }) {
  const { profile } = useAuth();
  const { documents, loading, refreshAll } = useErpData();
  const { toast, confirm } = useToast();
  const [activeFilter, setActiveFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('');

  const isAdmin = profile?.role === 'Admin';

  const categories = useMemo(
    () => Array.from(new Set(documents.map((d) => d.category).filter(Boolean))).sort(),
    [documents]
  );

  const counts = useMemo(
    () => ({
      total: documents.length,
      indexed: documents.filter((d) => d.status === 'Indexed').length,
      failed: documents.filter((d) => d.status === 'Failed').length,
      chunks: documents.reduce((s, d) => s + Number(d.chunkCount ?? 0), 0),
    }),
    [documents]
  );

  const filteredRows = useMemo(
    () => documents.filter((d) => (!categoryFilter ? true : d.category === categoryFilter)),
    [documents, categoryFilter]
  );

  const handleDelete = async (d: DocumentRecord) => {
    if (!profile) return;
    const ok = await confirm({
      title: 'Delete document and vectors',
      message: `Remove "${d.name}" and all ${d.chunkCount} indexed vector chunk(s) from the knowledge base?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteDocumentAndChunks(profile, d);
      await refreshAll();
      toast.success('Document and associated vectors deleted.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete document.');
    }
  };

  const rowActions: RowAction<DocumentRecord>[] = isAdmin
    ? [
        {
          label: 'Delete document',
          destructive: true,
          onClick: (r) => void handleDelete(r),
        },
      ]
    : [];

  return (
    <PageLayout
      hero={{
        title: 'Knowledge Base Documents',
        description:
          'Role-filtered policy and SOP documents indexed for semantic RAG retrieval inside ProcureIQ Assistant.',
        illustration: 'kb-documents',
        primaryAction:
          isAdmin && onGoUpload
            ? { label: 'Upload Document', icon: Upload, onClick: onGoUpload }
            : undefined,
      }}
      tiles={
        <>
          <StatTile
            label="Total Documents"
            value={counts.total}
            hint="Uploaded files"
            tone="teal"
            icon={FileText}
            active={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
          />
          <StatTile
            label="Indexed"
            value={counts.indexed}
            hint="Ready for RAG"
            tone="green"
            icon={FileCheck2}
            active={activeFilter === 'Indexed'}
            onClick={() => setActiveFilter('Indexed')}
          />
          <StatTile
            label="Failed"
            value={counts.failed}
            hint="Needs attention"
            tone="red"
            icon={AlertTriangle}
            alert={counts.failed > 0}
            active={activeFilter === 'Failed'}
            onClick={() => setActiveFilter('Failed')}
          />
          <StatTile
            label="Vector Chunks"
            value={counts.chunks}
            hint="Indexed passages"
            tone="teal"
            icon={Layers}
          />
        </>
      }
    >
      <DataTable
        rows={filteredRows}
        loading={loading}
        searchPlaceholder="Search document name or category..."
        searchKeys={(r) => `${r.name} ${r.category} ${r.fileType}`}
        filterOptions={[
          { label: 'Indexed', value: 'Indexed' },
          { label: 'Processing', value: 'Processing' },
          { label: 'Failed', value: 'Failed' },
        ]}
        filterFn={(r, f) => r.status === f}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        moreFiltersActiveCount={categoryFilter ? 1 : 0}
        onClearMoreFilters={() => setCategoryFilter('')}
        moreFiltersContent={
          categories.length > 0 ? (
            <label className="block text-xs">
              <span className="font-medium text-body">Category</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="mt-1 block w-48 px-2.5 py-1.5 text-xs bg-white border border-border-strong rounded-lg"
              >
                <option value="">All categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          ) : undefined
        }
        emptyIllustration="kb-documents"
        emptyTitle="No knowledge base documents yet"
        emptyDescription="Upload PDF, DOCX, or TXT procurement policies so the Copilot can cite them accurately."
        emptyActionLabel={isAdmin && onGoUpload ? 'Upload Document' : undefined}
        onEmptyAction={isAdmin ? onGoUpload : undefined}
        rowActions={rowActions}
        columns={[
          {
            key: 'name',
            label: 'Document Name',
            sortable: true,
            sortValue: (r) => r.name,
            render: (r) => <span className="font-medium text-heading">{r.name}</span>,
          },
          { key: 'cat', label: 'Category', render: (r) => r.category },
          {
            key: 'type',
            label: 'Format',
            render: (r) => <span className="font-mono text-xs">{r.fileType}</span>,
          },
          {
            key: 'chunks',
            label: 'Chunks',
            align: 'right',
            render: (r) => <span className="font-mono text-xs">{r.chunkCount}</span>,
          },
          {
            key: 'roles',
            label: 'Allowed Roles',
            render: (r) => <span className="text-xs text-muted">{r.allowedRoles.join(', ')}</span>,
          },
          {
            key: 'size',
            label: 'Size',
            align: 'right',
            render: (r) => (
              <span className="font-mono text-xs text-muted">{formatBytes(r.sizeBytes)}</span>
            ),
          },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </PageLayout>
  );
}

interface ProcessedDocResponse {
  fileName: string;
  fileType: 'PDF' | 'DOCX' | 'TXT';
  sizeBytes: number;
  pageCount: number;
  embeddingModel: string;
  chunks: Array<{ pageNumber: number; chunkIndex: number; text: string; embedding: number[] }>;
}

export function KbUploadPage({ onDone }: { onDone: () => void }) {
  const { profile } = useAuth();
  const { documents, refreshAll } = useErpData();
  const { toast } = useToast();

  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [category, setCategory] = useState('Procurement Policy');
  const [allowedRoles, setAllowedRoles] = useState<UserRole[]>([...ALL_ROLES]);
  const [processing, setProcessing] = useState(false);
  const [progressNote, setProgressNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const toggleRole = (role: UserRole) => {
    setAllowedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      setFile(dropped);
      setErrorMsg(null);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !file) return;
    if (allowedRoles.length === 0) {
      toast.error('Select at least one role allowed to access this document.');
      return;
    }

    setProcessing(true);
    setErrorMsg(null);
    setProgressNote('Extracting text, chunking pages, and generating embeddings...');

    try {
      const processed = await apiUploadFile<ProcessedDocResponse>('/api/rag/process-document', file);
      setProgressNote(`Storing ${processed.chunks.length} embedded vector chunks...`);

      await createDocumentWithChunks(
        profile,
        {
          name: processed.fileName,
          category: category.trim() || 'General',
          fileType: processed.fileType,
          sizeBytes: processed.sizeBytes,
          allowedRoles,
          embeddingModel: processed.embeddingModel,
        },
        processed.chunks
      );

      await refreshAll();
      toast.success(`Indexed "${processed.fileName}" (${processed.chunks.length} chunks).`);
      setFile(null);
      setProgressNote('');
      onDone();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Document processing failed.';
      setErrorMsg(msg);
      const ext = file.name.toLowerCase().endsWith('.pdf')
        ? 'PDF'
        : file.name.toLowerCase().endsWith('.docx')
        ? 'DOCX'
        : 'TXT';
      await recordFailedDocument(profile, file.name, category, ext, file.size, allowedRoles, msg);
      await refreshAll();
      toast.error(msg);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <PageLayout
      hero={{
        title: 'Upload Policy Document',
        description:
          'Upload PDF, DOCX, or TXT files (max 12 MB). Documents are chunked by page, embedded, and role-gated for Copilot RAG.',
        illustration: 'kb-upload',
        secondaryAction: { label: 'View Documents', onClick: onDone },
      }}
      tiles={
        <>
          <StatTile label="Existing Docs" value={documents.length} hint="In knowledge base" tone="teal" icon={FileText} />
          <StatTile label="Max File Size" value="12 MB" hint="PDF, DOCX, TXT" tone="teal" icon={Upload} />
          <StatTile label="Selected Roles" value={allowedRoles.length} hint={`of ${ALL_ROLES.length} roles`} tone="warm" icon={ShieldCheck} />
          <StatTile label="Upload Status" value={processing ? 'Indexing' : file ? 'Ready' : 'Idle'} hint={file ? file.name : 'Choose a file'} tone={processing ? 'amber' : file ? 'green' : 'grey'} icon={FileCheck2} />
        </>
      }
    >
      <form onSubmit={(e) => void handleUpload(e)} className="max-w-3xl space-y-5">
        <FormSection
          title="Document Metadata & Access Control"
          description="Choose a category and which roles are allowed to retrieve excerpts from this policy."
          icon={ShieldCheck}
        >
          <div className="space-y-4">
            <FormField label="Category" htmlFor="kb-category" required>
              <select
                id="kb-category"
                className={formInputClass}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option>Procurement Policy</option>
                <option>Approval Matrix</option>
                <option>Invoice &amp; Payment SOP</option>
                <option>Vendor Onboarding</option>
                <option>SLA Guidelines</option>
                <option>Compliance &amp; Audit</option>
              </select>
            </FormField>

            <div>
              <span className="block text-xs font-medium text-body mb-2">
                Allowed Roles (RAG Access Control) <span className="text-status-red-text">*</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {ALL_ROLES.map((role) => {
                  const checked = allowedRoles.includes(role);
                  return (
                    <button
                      key={role}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => toggleRole(role)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors ${
                        checked
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-body border-border-strong hover:bg-canvas'
                      }`}
                    >
                      {role}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </FormSection>

        <FormSection title="Select File" description="Drag and drop a file here or click to browse." icon={Upload}>
          <div className="space-y-4">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl py-10 px-6 cursor-pointer transition-colors ${
                dragging
                  ? 'border-primary bg-primary-soft'
                  : 'border-border-strong bg-surface-subtle hover:border-primary'
              }`}
            >
              <div className="w-11 h-11 rounded-xl bg-primary-soft text-primary flex items-center justify-center mb-3">
                <Upload className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-sm font-semibold text-heading">
                {file ? file.name : 'Drop PDF, DOCX, or TXT file here, or click to select'}
              </span>
              <span className="text-xs text-muted mt-1">
                {file ? formatBytes(file.size) : 'Up to 12 MB per file'}
              </span>
              <input
                type="file"
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  setErrorMsg(null);
                }}
              />
            </label>

            {progressNote && (
              <div className="p-3.5 rounded-lg bg-primary-soft border border-border-strong text-xs font-medium text-primary flex items-center gap-3">
                {processing && <ProgressRing size={20} strokeWidth={2.5} className="shrink-0" />}
                <span>{progressNote}</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-status-red-bg border border-status-red-border text-xs text-status-red-text leading-relaxed"
              >
                {errorMsg}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onDone}
                className="px-4 py-2 text-sm font-medium text-body bg-white border border-border-strong rounded-lg hover:bg-primary-soft transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={processing || !file}
                className="px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg disabled:opacity-60"
              >
                <ButtonSpinnerContent loading={processing}>
                  <span>Extract, Embed &amp; Index</span>
                </ButtonSpinnerContent>
              </button>
            </div>
          </div>
        </FormSection>
      </form>
    </PageLayout>
  );
}

export function KbProcessingStatusPage() {
  const { profile } = useAuth();
  const { documents, loading } = useErpData();
  const { toast } = useToast();
  const [activeFilter, setActiveFilter] = useState('all');
  const [verifying, setVerifying] = useState(false);
  const [diagnostics, setDiagnostics] = useState<KnowledgeBaseIndexDiagnostic[] | null>(null);

  const counts = useMemo(
    () => ({
      total: documents.length,
      indexed: documents.filter((d) => d.status === 'Indexed').length,
      failed: documents.filter((d) => d.status === 'Failed').length,
      chunks: documents.reduce((s, d) => s + Number(d.chunkCount ?? 0), 0),
    }),
    [documents]
  );

  const handleVerify = async () => {
    if (!profile) return;
    setVerifying(true);
    try {
      const results = await verifyKnowledgeBaseIndex(profile, documents);
      setDiagnostics(results);
      const unhealthy = results.filter((r) => r.health !== 'Healthy').length;
      if (results.length === 0) {
        toast.info('No documents available to verify.');
      } else if (unhealthy === 0) {
        toast.success(`Verified ${results.length} indexed document(s) with valid embeddings.`);
      } else {
        toast.info(`${unhealthy} of ${results.length} document(s) need attention.`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Index verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <PageLayout
      hero={{
        title: 'Processing Status',
        description:
          'Monitor ingestion pipeline status, verify vector embedding integrity, and inspect role-permission diagnostics.',
        illustration: 'kb-status',
        primaryAction: {
          label: verifying ? 'Verifying Index...' : 'Verify Embeddings',
          icon: ShieldCheck,
          onClick: () => void handleVerify(),
          disabled: verifying || loading || documents.length === 0,
        },
      }}
      tiles={
        <>
          <StatTile label="Total Jobs" value={counts.total} hint="Uploaded documents" tone="teal" icon={FileText} active={activeFilter === 'all'} onClick={() => setActiveFilter('all')} />
          <StatTile label="Indexed" value={counts.indexed} hint="Healthy pipeline" tone="green" icon={CheckCircle2} active={activeFilter === 'Indexed'} onClick={() => setActiveFilter('Indexed')} />
          <StatTile label="Failed" value={counts.failed} hint="Requires retry" tone="red" icon={AlertTriangle} alert={counts.failed > 0} active={activeFilter === 'Failed'} onClick={() => setActiveFilter('Failed')} />
          <StatTile label="Total Chunks" value={counts.chunks} hint="Stored vectors" tone="teal" icon={Layers} />
        </>
      }
      banner={
        diagnostics ? (
          <div className="card-surface overflow-hidden">
            <div className="px-4 py-3 border-b border-border-subtle flex items-center justify-between bg-surface-subtle">
              <span className="text-xs font-semibold text-heading">
                Vector Index Verification Results ({diagnostics.length} document{diagnostics.length === 1 ? '' : 's'})
              </span>
              <span className="text-xs font-medium text-muted">
                Healthy: {diagnostics.filter((d) => d.health === 'Healthy').length} / {diagnostics.length}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="border-b border-border-subtle text-muted text-left bg-surface-subtle">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Document</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Chunks</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Embedded</th>
                    <th className="px-4 py-2.5 font-semibold">Dimensions</th>
                    <th className="px-4 py-2.5 font-semibold">Model</th>
                    <th className="px-4 py-2.5 font-semibold">Health</th>
                    <th className="px-4 py-2.5 font-semibold">Diagnostic Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle bg-white">
                  {diagnostics.map((d) => (
                    <tr key={d.docId}>
                      <td className="px-4 py-2.5 font-medium text-heading">{d.documentName}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                        {d.actualChunks}/{d.expectedChunks}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">{d.embeddedChunks}</td>
                      <td className="px-4 py-2.5 font-mono text-muted">
                        {d.embeddingDimensions.length > 0 ? d.embeddingDimensions.join(', ') : '—'}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-muted">
                        {d.embeddingModels.length > 0 ? d.embeddingModels.join(', ') : '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge
                          status={d.health === 'Healthy' ? 'Healthy' : 'Warning'}
                          label={d.health}
                        />
                      </td>
                      <td className="px-4 py-2.5 text-muted">{d.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : undefined
      }
    >
      <DataTable
        rows={documents}
        loading={loading}
        searchPlaceholder="Search document name..."
        searchKeys={(r) => `${r.name} ${r.category} ${r.errorMessage ?? ''}`}
        filterOptions={[
          { label: 'Indexed', value: 'Indexed' },
          { label: 'Processing', value: 'Processing' },
          { label: 'Failed', value: 'Failed' },
        ]}
        filterFn={(r, f) => r.status === f}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        emptyIllustration="kb-status"
        emptyTitle="No processing jobs yet"
        emptyDescription="Upload a document to monitor extraction and embedding status."
        columns={[
          {
            key: 'name',
            label: 'Document',
            render: (r) => <span className="font-medium text-heading">{r.name}</span>,
          },
          {
            key: 'date',
            label: 'Uploaded',
            render: (r) => (
              <span className="font-mono text-xs text-muted">
                {formatDisplayDate(r.createdAt)}
              </span>
            ),
          },
          {
            key: 'chunks',
            label: 'Chunks Indexed',
            align: 'right',
            render: (r) => <span className="font-mono text-xs">{r.chunkCount}</span>,
          },
          {
            key: 'roles',
            label: 'Allowed Roles',
            render: (r) => <span className="text-xs text-muted">{r.allowedRoles.join(', ')}</span>,
          },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'err',
            label: 'Diagnostics',
            render: (r) => (
              <span className="text-xs text-status-red-text">{r.errorMessage || '—'}</span>
            ),
          },
        ]}
      />
    </PageLayout>
  );
}
