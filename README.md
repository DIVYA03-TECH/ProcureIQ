# ProcureIQ

**AI-powered Procure-to-Pay (P2P) management platform** with end-to-end procurement workflows, business-day SLA analytics, role-filtered document RAG, and an evidence-backed AI assistant.

---

## Overview

ProcureIQ brings organizational purchasing into a single role-based workspace—from initial purchase requisitions and multi-tier approvals to purchase orders, goods receipt inspections, automated three-way invoice matching, and payment record tracking.

Built around a **zero-fabricated-data** principle, every KPI, chart, table, and AI answer reflects only real user-entered or CSV-imported records and uploaded policy documents.

---

## Key Features

### Procure-to-Pay Lifecycle
- **Purchase Requests (PR)**: Multi-line requisitions with Draft / Returned editing and automatic threshold-based approval routing.
- **Multi-Level Approvals**: Configurable sequential routing (default INR thresholds: up to ₹50,000 → Manager; ₹50,001–₹5,00,000 → Manager → Finance; above ₹5,00,000 → Manager → Finance → Admin) with strict **no self-approval**, reviewer comments, and immutable approval history.
- **Purchase Orders (PO)**: Created strictly from Approved PRs with vendor, delivery terms, and expected delivery dates.
- **Goods Receipts (GRN)**: Supports partial deliveries and received, accepted, and rejected inspection quantities.
- **Invoices & Three-Way Matching**: Automatically checks PO unit price equality, accepted GRN quantity ceilings, missing GRN flags, and duplicate invoice numbers per vendor.
- **Payments**: Record-only payment tracking with transaction references (no banking execution).

### Analytics, Governance & Onboarding
- **Executive Dashboard & Process Monitoring**: Stage-level workflow timeline, Mon–Fri business-day SLA compliance, bottleneck ranking, department spend, and vendor fulfillment views.
- **Master Data & Bulk Import**: Departments, employees, vendors (with GSTIN), product catalog, configurable approval/SLA rules, multi-currency (`INR`, `USD`, `EUR`), and CSV import.
- **In-App Help / User Manual**: Context-sensitive `?` triggers and role-aware documentation built from the actual app.
- **Landing & Auth Experience**: Responsive split-screen login and sign-up page with Google OAuth, email/password auth, Remember Me session persistence, Forgot Password, email verification, Admin approval gate, workflow timeline, roles overview, interactive AI Copilot preview, FAQ accordion, contact form, and legal modals.

### AI & Knowledge Base
- **Role-Filtered RAG Knowledge Base**: Admins upload **PDF, DOCX, or TXT** files (up to 12 MB). The server extracts text per page, chunks documents (`1100` chars / `180` overlap, max `200` chunks per file), computes `gemini-embedding-2` vectors, and stores them with role visibility. Deleting a document also removes its chunks.
- **ProcureIQ Assistant**: Combines intelligent query routing (`knowledge`, `transaction`, or `combined`), role-filtered cosine-similarity RAG retrieval, allowlisted read-only ERP tool calling, and structured JSON synthesis via `gemini-helium`—returning direct answers, verified facts, supporting evidence, verified source documents, and human-review recommendations.
- **AI Process Analyst**: Deterministic rule checks (SLA breaches, mismatches, delivery delays, and spend anomalies when ≥10 POs exist) plus optional Gemini daily/weekly executive summaries.

---

## Roles & Access Control

Enforced across UI navigation, Knowledge Base retrieval, Copilot tool context, and `firestore.rules`:

| Role | Capabilities |
| --- | --- |
| **Employee** | Submit and track own purchase requests; ask questions against role-permitted policies. |
| **Manager** | Review, approve, return, or reject purchase requests within authority; view team activity. |
| **Procurement Officer** | Convert approved PRs to POs, manage vendors/products, and record goods receipts. |
| **Finance Officer** | Verify invoices via three-way matching, handle financial approval tiers, and record payments. |
| **Admin** | Full access: Settings, user approvals/role assignment, approval & SLA rules, master data, CSV imports, Knowledge Base uploads, and audit logs. |

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Framer Motion, Recharts, Lucide React
- **Backend**: Node.js, Express 4 (`server.ts`, mounting Vite middleware in dev and serving `dist/` in prod), Zod
- **Auth & Database**: Firebase Authentication (Google OAuth + Email/Password), Cloud Firestore, Firebase Admin SDK
- **AI & Embeddings**: `@google/genai` SDK (`gemini-helium` via Interactions API + `gemini-embedding-2`) behind swappable provider interfaces in `server/llm/` and `server/rag/`
- **Document & CSV Parsing**: `multer` (memory-only), `pdf-parse`, `mammoth`, `papaparse`
- **Validation & Testing**: `tsc --noEmit`, ESLint (`@firebase/eslint-plugin-security-rules`), `tests/authSecurity.test.ts`

---

## Project Structure

```text
├── server.ts                    # Express API entry point + Vite dev middleware / static prod server
├── server/
│   ├── analytics/               # Rule-based + Gemini Process Analyst
│   ├── auth/                    # Email/password policy & IP/email rate limiters
│   ├── copilot/                 # Query router, read-only ERP tools, grounded synthesis
│   ├── llm/                     # Swappable LLM provider (Gemini default, Ollama stub)
│   ├── middleware/              # Firebase ID token verification & profile lookup
│   └── rag/                     # PDF/DOCX/TXT extraction, chunking, embedding provider
├── src/
│   ├── components/              # Shared UI primitives & landing/ components
│   ├── contexts/                # Auth & app state contexts
│   ├── layouts/                 # Authenticated workspace shell
│   ├── pages/                   # 17 route pages (P2P, analytics, KB, Copilot, Help, Login)
│   ├── services/                # Firebase client, API client, ERP data services
│   ├── index.css                # Tailwind v4 + scoped workspace & landing design tokens
│   ├── motion.tsx               # Shared Framer Motion primitives & tokens
│   └── theme.ts                 # Theme definitions
├── tests/
│   └── authSecurity.test.ts     # Auth policy, rate-limiter, and Firestore rule checks
├── firestore.rules              # RBAC & data access security rules
├── firebase-blueprint.json      # Firestore entity & collection schema reference
└── .env.example                 # Environment variable template
```

---

## API Endpoints

All protected routes require a verified Firebase ID token via `Authorization: Bearer <token>`.

| Method & Path | Auth | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | Health check (`{ ok: true, service: 'procureiq-api' }`) |
| `GET /api/auth/session-status` | Firebase Token | Checks email verification, initial Admin status, role & status |
| `POST /api/auth/login-check` | Public | IP & email rate-limit check before login |
| `POST /api/auth/login-result` | Public / Token | Records failed attempts; resets counter only with verified token |
| `POST /api/auth/register-check` | Public | Input validation & IP rate limiting for sign-up |
| `POST /api/auth/password-reset-check` | Public | IP & email rate limiting for password resets |
| `GET /api/settings/providers` | Active User | Reports active LLM & embedding provider/model config |
| `POST /api/rag/process-document` | Active User | Parses PDF/DOCX/TXT, chunks by page, generates embeddings |
| `POST /api/copilot/chat` | Active User | Hybrid query routing, role-filtered RAG, read-only ERP tools |
| `POST /api/ai-insights/analyze` | Active User | Runs rule-based analyst checks and optional Gemini summaries |

---

## Environment Variables

Configure these in your runtime environment (see `.env.example`):

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes (for AI/RAG) | Server-side Gemini API key (never exposed to the browser) |
| `APP_URL` | Yes | Hosted application URL |
| `INITIAL_ADMIN_EMAIL` | Yes (first run) | Verified email address for the initial Admin account (keep in sync with `isBootstrappedAdmin()` in `firestore.rules`) |
| `PORT` | No | Server port (defaults to `3000`) |
| `LLM_PROVIDER` | No | `gemini` (default) or `ollama` (stub) |
| `EMBEDDING_PROVIDER` | No | `gemini` (default) or `ollama` / `nomic` (stub) |
| `GEMINI_TEXT_MODEL` | No | Defaults to `gemini-helium` |
| `GEMINI_EMBEDDING_MODEL` | No | Defaults to `gemini-embedding-2` |

---

## Getting Started

```bash
# Install dependencies
npm install

# Run Express API + Vite dev server on port 3000
npm run dev

# Build production frontend bundle to dist/
npm run build

# Start production server
npm start
```

### Verification & Testing

```bash
# TypeScript type check
npm run lint

# Run auth security tests
npx tsx tests/authSecurity.test.ts

# Validate Firestore security rules
npx eslint firestore.rules
```

---

## Security Notes

- **Server-Side AI Keys**: `GEMINI_API_KEY` is read exclusively in Express routes; never shipped to the client bundle.
- **No Self-Promotion**: New non-admin accounts always start as `Pending` `Employee` and require email verification + Admin approval. Initial Admin promotion requires both `INITIAL_ADMIN_EMAIL` match and a verified email.
- **Prompt Injection Defense**: Untrusted policy excerpts and ERP record values are delimited inside `<<<DATA_ONLY>>>` blocks, and citations are cross-checked against actual retrieved chunk IDs/pages before returning to the UI.
- **Rate Limiting**: IP and email-level throttling protects login, registration, and password reset endpoints.
- **Record-Only Payments**: Payment entries record references and statuses only—no financial transfers are executed.
