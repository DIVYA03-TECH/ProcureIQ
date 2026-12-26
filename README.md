# ProcureIQ

AI-powered Procure-to-Pay (P2P) management, process analytics, role-filtered document RAG, and ProcureIQ Assistant.

## Key Features
- **Zero Fabricated Data**: Every KPI, chart, table, and insight reflects only user-entered or CSV-imported records. Empty states display `No data yet`.
- **Role-Based Access Control (RBAC)**: Admin, Manager, Procurement Officer, Finance Officer, and Employee roles enforced in Firestore security rules, UI navigation, Knowledge Base retrieval, and ProcureIQ Assistant tool context.
- **Complete P2P Workflow**:
  - Purchase Requests (multi-line, Draft/Returned editing, threshold-based approval routing)
  - Multi-tier Approvals (default INR thresholds: up to ₹50,000 Manager; ₹50,001–₹5,00,000 Manager → Finance; above ₹5,00,000 Manager → Finance → Admin; no self-approval)
  - Purchase Orders (strictly created from Approved PRs)
  - Goods Receipts (partial deliveries, accepted/rejected inspection quantities)
  - Invoices (automated three-way matching checking PO unit price equality, accepted GRN quantity ceiling, missing GRN, and duplicate invoice numbers per vendor)
  - Payments (record-only tracking with transaction reference; no banking execution)
- **Process Monitoring & Analytics**: End-to-end workflow timeline, business-day (Mon–Fri) SLA compliance, bottleneck ranking, department spend, and vendor fulfillment views.
- **Knowledge Base & RAG**: Admin uploads PDF, DOCX, or TXT files. The server extracts text, chunks by page, computes `gemini-embedding-2` vectors, and stores them with role visibility. Deleting a document deletes its vectors.
- **ProcureIQ Assistant**: Combines predefined, parameterized, read-only transaction query tools with role-filtered policy RAG using `gemini-helium` behind a swappable LLM provider interface (`server/llm/`).
- **AI Process Analyst**: Rule-based SLA breach, mismatch, delivery delay, and statistical spend checks (when ≥10 POs exist) plus optional Gemini daily/weekly executive summaries.

## Environment Variables
- `GEMINI_API_KEY`: Server-side Gemini API key (configured via Settings → Secrets; never exposed to browser).
- `APP_URL`: Application URL injected at runtime.
- Optional provider overrides: `LLM_PROVIDER` (`gemini`), `EMBEDDING_PROVIDER` (`gemini`), `GEMINI_TEXT_MODEL` (`gemini-helium`), `GEMINI_EMBEDDING_MODEL` (`gemini-embedding-2`).

## Scripts
- `npm run dev`: Starts Express API + Vite dev middleware on port 3000.
- `npm run build`: Builds the production frontend bundle to `dist/`.
- `npm run lint`: Runs TypeScript type checking (`tsc --noEmit`).
- `npx eslint firestore.rules`: Validates Firestore security rules.

## First-Run Access
Sign in with Google using the configured administrator account to unlock Settings, user role assignments, departments, employees, vendors, products, approval/SLA defaults, CSV import, and Knowledge Base uploads.
