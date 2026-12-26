export type UserRole =
  | 'Admin'
  | 'Manager'
  | 'Procurement Officer'
  | 'Finance Officer'
  | 'Employee';

export type CurrencyCode = 'INR' | 'USD' | 'EUR';

export type PrStatus =
  | 'Draft'
  | 'Pending'
  | 'Returned for Modification'
  | 'Approved'
  | 'Rejected'
  | 'Cancelled';

export type PoStatus =
  | 'Created'
  | 'Issued'
  | 'Partially Received'
  | 'Received'
  | 'Completed'
  | 'Cancelled';

export type InvoiceVerificationStatus =
  | 'Pending'
  | 'Matched'
  | 'Mismatch'
  | 'Verified'
  | 'Rejected';

export type PaymentStatus = 'Pending' | 'Scheduled' | 'Paid' | 'Failed';

export type InspectionStatus =
  | 'Accepted'
  | 'Partially Accepted'
  | 'Rejected'
  | 'Pending Inspection';

export type WorkflowStage =
  | 'Requisition'
  | 'Approval'
  | 'PO'
  | 'Goods Receipt'
  | 'Invoice Verification'
  | 'Payment';

export type StageStatus = 'Completed' | 'Current' | 'Pending' | 'Delayed' | 'Failed';

export interface TimestampLike {
  seconds?: number;
  nanoseconds?: number;
  toDate?: () => Date;
}

export interface UserProfile {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  departmentId?: string;
  departmentName?: string;
  status: 'Pending' | 'Active' | 'Inactive';
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface OrgSettings {
  id: string;
  organizationName: string;
  currency: CurrencyCode;
  tier1MaxAmount: number;
  tier2MaxAmount: number;
  slaApprovalDays: number;
  slaPoCreationDays: number;
  slaInvoiceVerificationDays: number;
  businessDaysLabel?: string;
  updatedAt?: TimestampLike | string;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  costCenter?: string;
  headEmail?: string;
  status: 'Active' | 'Inactive';
  createdByUid: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface Employee {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  departmentId: string;
  departmentName?: string;
  designation?: string;
  status: 'Active' | 'Inactive';
  createdByUid: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface Vendor {
  id: string;
  vendorCode: string;
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: string;
  gstin?: string;
  category?: string;
  status: 'Active' | 'Inactive' | 'Blocked';
  createdByUid: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string;
  category?: string;
  unit: string;
  estimatedUnitPrice: number;
  status: 'Active' | 'Inactive';
  createdByUid: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface ApprovalRule {
  id: string;
  name: string;
  minAmount: number;
  maxAmount: number;
  sequenceRoles: UserRole[];
  active: boolean;
  updatedAt?: TimestampLike | string;
}

export interface SlaRule {
  id: string;
  stage: WorkflowStage;
  businessDays: number;
  description?: string;
  active: boolean;
  updatedAt?: TimestampLike | string;
}

export interface LineItem {
  id?: string;
  productId?: string;
  itemName: string;
  description?: string;
  quantity?: number;
  orderedQty?: number;
  receivedQty?: number;
  acceptedQty?: number;
  rejectedQty?: number;
  unitPrice?: number;
  lineTotal?: number;
  poItemId?: string;
}

export interface PurchaseRequest {
  id: string;
  prNumber: string;
  employeeId?: string;
  employeeName: string;
  employeeUid: string;
  departmentId: string;
  departmentName?: string;
  totalAmount: number;
  currency: CurrencyCode;
  requiredDate: string;
  justification: string;
  itemCount?: number;
  status: PrStatus;
  requiredSequence?: UserRole[];
  approvalStepIndex: number;
  currentApproverRole?: string;
  submittedAt?: string;
  approvedAt?: string;
  poId?: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface ApprovalRecord {
  id: string;
  prId: string;
  prNumber: string;
  departmentId?: string;
  stepIndex: number;
  requiredRole: string;
  approverUid: string;
  approverName: string;
  action: 'Approved' | 'Rejected' | 'Returned for Modification';
  reason: string;
  createdAt?: TimestampLike | string;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  prId: string;
  prNumber: string;
  vendorId: string;
  vendorName: string;
  departmentId: string;
  departmentName?: string;
  totalAmount: number;
  currency: CurrencyCode;
  orderDate: string;
  expectedDeliveryDate: string;
  deliveryTerms?: string;
  status: PoStatus;
  createdByUid: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface GoodsReceipt {
  id: string;
  grnNumber: string;
  poId: string;
  poNumber: string;
  vendorId: string;
  vendorName: string;
  departmentId?: string;
  receivedDate: string;
  totalOrderedQty?: number;
  totalReceivedQty?: number;
  totalAcceptedQty?: number;
  totalRejectedQty?: number;
  inspectionStatus: InspectionStatus;
  notes?: string;
  createdByUid: string;
  createdAt?: TimestampLike | string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  vendorId: string;
  vendorName: string;
  poId: string;
  poNumber: string;
  departmentId?: string;
  departmentName?: string;
  totalAmount: number;
  currency: CurrencyCode;
  invoiceDate: string;
  dueDate: string;
  verificationStatus: InvoiceVerificationStatus;
  paymentStatus: PaymentStatus;
  mismatchFlags?: string[];
  duplicateFlag: boolean;
  missingGrnFlag: boolean;
  verifiedByUid?: string;
  verifiedAt?: string;
  createdByUid: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface Payment {
  id: string;
  paymentRef: string;
  invoiceId: string;
  invoiceNumber: string;
  vendorId: string;
  vendorName: string;
  amount: number;
  currency: CurrencyCode;
  paymentDate: string;
  status: PaymentStatus;
  transactionReference?: string;
  notes?: string;
  createdByUid: string;
  createdAt?: TimestampLike | string;
}

export interface ProcessLog {
  id: string;
  entityType: 'PR' | 'PO' | 'GRN' | 'Invoice' | 'Payment';
  entityId: string;
  refNumber: string;
  prId?: string;
  stage: WorkflowStage;
  departmentId?: string;
  departmentName?: string;
  assigneeUid?: string;
  assigneeName?: string;
  startedAt: string;
  endedAt?: string;
  durationBusinessDays?: number;
  slaBusinessDays?: number;
  delayBusinessDays?: number;
  status: StageStatus;
  createdByUid: string;
  createdAt?: TimestampLike | string;
}

export interface DocumentRecord {
  id: string;
  name: string;
  category: string;
  fileType: 'PDF' | 'DOCX' | 'TXT';
  sizeBytes: number;
  allowedRoles: UserRole[];
  status: 'Processing' | 'Indexed' | 'Failed';
  chunkCount: number;
  errorMessage?: string;
  uploadedByUid: string;
  uploadedByName?: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface DocumentChunk {
  id: string;
  docId: string;
  documentName: string;
  category: string;
  pageNumber: number;
  chunkIndex: number;
  text: string;
  embedding?: number[];
  embeddingModel?: string;
  allowedRoles: UserRole[];
  uploadedByUid: string;
  createdAt?: TimestampLike | string;
}

export interface ChatSession {
  id: string;
  userUid: string;
  title: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export type CopilotQueryType = 'knowledge' | 'transaction' | 'combined';

export interface CopilotCitation {
  type: 'document' | 'transaction';
  id: string;
  label: string;
  detail?: string;
}

export interface CopilotEvidenceItem {
  sourceType: 'document' | 'transaction';
  reference: string;
  excerpt: string;
  pageNumber?: number;
}

export interface CopilotSourceDocument {
  docId: string;
  documentName: string;
  category?: string;
  pageNumber?: number;
  excerpt?: string;
  score?: number;
}

export interface CopilotRetrievalSummary {
  queryType: CopilotQueryType;
  routeRationale: string;
  ragExecuted: boolean;
  totalChunksChecked: number;
  permittedChunks: number;
  indexedWithEmbeddings: number;
  missingEmbeddings: number;
  matchedChunks: number;
  toolsCalled: string[];
  policyAvailable: boolean;
}

export interface KnowledgeBaseIndexDiagnostic {
  docId: string;
  documentName: string;
  category: string;
  docStatus: DocumentRecord['status'];
  allowedRoles: UserRole[];
  expectedChunks: number;
  actualChunks: number;
  embeddedChunks: number;
  embeddingDimensions: number[];
  embeddingModels: string[];
  health: 'Healthy' | 'Missing Chunks' | 'Missing Embeddings' | 'Dimension Mismatch' | 'Failed';
  note: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  userUid: string;
  role: 'user' | 'assistant';
  content: string;
  queryType?: CopilotQueryType;
  facts?: string[];
  supportingEvidence?: CopilotEvidenceItem[];
  sourceDocuments?: CopilotSourceDocument[];
  recommendations?: string[];
  citations?: CopilotCitation[];
  toolsUsed?: string[];
  missingInfo?: boolean;
  retrievalSummary?: CopilotRetrievalSummary;
  createdAt?: TimestampLike | string;
}

export interface AiInsight {
  id: string;
  type: 'SLA Breach' | 'Bottleneck' | 'Spend Anomaly' | 'Mismatch Pattern' | 'Delivery Delay' | 'Summary';
  severity: 'Info' | 'Warning' | 'Critical';
  title: string;
  summary: string;
  evidenceRefs?: string[];
  policyRefs?: string[];
  recommendation?: string;
  status: 'Open' | 'Acknowledged' | 'Resolved';
  createdByUid: string;
  createdAt?: TimestampLike | string;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: string;
  createdAt?: TimestampLike | string;
}

export type NavRoute =
  | 'dashboard'
  | 'purchase-requests'
  | 'approvals'
  | 'purchase-orders'
  | 'vendors'
  | 'goods-receipts'
  | 'invoices'
  | 'payments'
  | 'workflow-tracker'
  | 'approval-monitoring'
  | 'bottlenecks'
  | 'sla-monitoring'
  | 'copilot'
  | 'kb-documents'
  | 'kb-upload'
  | 'kb-status'
  | 'analytics-procurement'
  | 'analytics-performance'
  | 'analytics-departments'
  | 'ai-insights'
  | 'settings-users'
  | 'settings-departments'
  | 'settings-employees'
  | 'settings-products'
  | 'settings-rules'
  | 'settings-imports'
  | 'settings-audit'
  | 'help';
