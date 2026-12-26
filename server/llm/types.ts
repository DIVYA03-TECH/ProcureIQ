export interface ChatTurnMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface LlmGenerateRequest {
  systemInstruction: string;
  prompt: string;
  responseSchema?: Record<string, unknown>;
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
}

export interface LlmGenerateResult {
  text: string;
  model: string;
  provider: string;
}

export interface LlmProvider {
  readonly name: string;
  readonly model: string;
  generateText(req: LlmGenerateRequest): Promise<LlmGenerateResult>;
}

export interface EmbeddingProvider {
  readonly name: string;
  readonly model: string;
  embedTexts(texts: string[]): Promise<number[][]>;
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

export interface CopilotStructuredResponse {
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
