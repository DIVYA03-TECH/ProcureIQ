# Knowledge Base and ProcureIQ Assistant

This guide explains how to upload company policy documents, verify that they are indexed properly, ask questions in **ProcureIQ Assistant**, check sources, and understand the limits of AI answers.

---

## Upload a Policy Document

**Who can do it:** **Admin** only.

**What is needed first:**
- A text-readable file in `PDF`, `DOCX`, or `TXT` format.
- File size must be **12 MB or smaller**.
- The document must split into **200 chunks or fewer** (if larger, split it into smaller files first).
- `GEMINI_API_KEY` must be configured on the server to generate vector embeddings.

**Steps:**
1. Open **Knowledge Base → Upload** (or click **Upload Document** on **Knowledge Base → Documents**).
2. Choose a **Category**:
   - `Procurement Policy`
   - `Approval Matrix`
   - `Invoice & Payment SOP`
   - `Vendor Onboarding`
   - `SLA Guidelines`
   - `Compliance & Audit`
3. Under **Allowed Roles (RAG Access Control)**, select every role that should be allowed to see and retrieve this document in ProcureIQ Assistant.
4. Click the upload box and select your `PDF`, `DOCX`, or `TXT` file.
5. Click **Extract, Embed & Index**.
6. Wait while the server extracts text, splits it by page, creates embeddings, and saves the chunks to the database.

**Expected result:**
- A confirmation message displays the file name and number of indexed chunks.
- You are taken to **Knowledge Base → Documents**, where the document shows status `Indexed`.
- If processing fails, the document is logged with status `Failed` and the error reason appears under **Knowledge Base → Processing Status**.

---

## Manage Documents and Delete Outdated Files

**Who can do it:**
- All roles can open **Knowledge Base → Documents** to view documents allowed for their role.
- Only **Admin** can delete documents.

**Steps to delete a document (Admin only):**
1. Open **Knowledge Base → Documents**.
2. Click the trash icon at the right end of the document row.
3. Confirm by clicking **Delete** in the pop-up dialog.

**Expected result:** The document and all of its indexed vector chunks are removed from the knowledge base.

---

## Verify Document Indexing and Embeddings

**Who can do it:** Admin, Manager, Procurement Officer, and Finance Officer.

**What is needed first:** At least one uploaded document.

**Steps:**
1. Open **Knowledge Base → Processing Status**.
2. Click **Verify Embeddings**.
3. Review the **Vector Index Verification Results** table.

**Expected result:** Each document receives a health status:
- `Healthy`: all expected chunks exist and have valid vector embeddings with consistent dimensions.
- `Missing Chunks`: stored chunk count does not match expected chunk count.
- `Missing Embeddings`: one or more chunks have no embedding vector.
- `Dimension Mismatch`: chunks in the same document have different vector sizes.
- `Failed`: upload or indexing failed. Check the **Diagnostics** column for the reason.

> **How storage works:** Uploaded document records and their embedded chunks are stored in Firebase Firestore using Gemini embeddings.

---

## Ask Questions in ProcureIQ Assistant

**Who can do it:** All signed-in roles. Answers only use data and policy documents your role is permitted to access.

**What is needed first:**
- `GEMINI_API_KEY` configured on the server.
- For policy questions: at least one `Indexed` policy document that allows your role.
- For transaction questions: recorded PRs, POs, GRNs, invoices, payments, vendors, or process logs.

**Steps:**
1. Open **Intelligence → ProcureIQ Assistant**.
2. Optionally click **New** under **Conversations** to start a fresh chat thread.
3. Type your question in the box at the bottom, or click one of the suggested questions:
   - `Can I raise a purchase request without manager approval?`
   - `Which purchase orders are delayed?`
   - `Why is PO101 delayed according to company policy?`
   - `Explain the three-way matching process.`
4. Click **Send** and wait for the response.

**Expected result:** ProcureIQ Assistant automatically routes your question into one of three modes, shown at the top of each answer:

| Query Mode | When it is used | What ProcureIQ Assistant checks |
| --- | --- | --- |
| **Knowledge Query (Policy RAG Only)** | Policy, SOP, or process questions (for example, approval rules or three-way matching). | Searches your role-allowed `Indexed` policy documents only. Does **not** call ERP transaction tools. |
| **Transaction Query (ERP Data Tools Only)** | Live record questions (for example, pending PRs, overdue invoices, or PO status like `PO101`). | Calls read-only ERP data tools only. Does **not** search policy documents. |
| **Combined Query (ERP Data + Policy RAG)** | Questions combining a live record and a policy (for example, why a PO is delayed according to policy). | Calls both read-only ERP data tools and role-allowed policy RAG search. |

When you mention a short reference like `PO101`, ProcureIQ Assistant matches formatted numbers such as `PO-2026-0101` automatically.

---

## Read and Check AI Answers

Every ProcureIQ Assistant reply uses five clearly separated sections:

1. **Direct Answer** — short summary answering your question.
2. **Verified Facts** — bullet points drawn strictly from retrieved ERP records or policy text.
3. **Supporting Evidence** — exact record references or document excerpts (with page numbers) used to answer.
4. **Source Documents** — file name, page number, category, and excerpt of matched Knowledge Base documents. For transaction-only queries, this says `Not used (transaction-only query).`
5. **Recommended Next Steps (AI-Generated — Requires Human Review)** — optional suggestions generated by the AI. Always double-check these against verified facts and your team's judgment.

At the top of each reply, you can also see:
- Which **Tools** were called (for example, `get_purchase_orders`).
- How many **RAG** chunks matched out of the chunks your role is permitted to access.

---

## Limits of AI Answers

- **Read-only**: ProcureIQ Assistant cannot create, edit, approve, reject, verify, or pay any record.
- **Role-restricted**: ProcureIQ Assistant only searches documents whose **Allowed Roles** include your role.
- **No invented policies**: If no matching policy document is indexed for your role, ProcureIQ Assistant responds with:
  > `I could not find an applicable policy document in the knowledge base. Please upload the relevant company policy or contact your administrator.`
- **Scanned PDFs**: PDFs that contain only scanned images (no selectable text) cannot be read or indexed.
- **Human review required**: AI summaries and **Recommended Next Steps** can be incomplete or miss business context. Verify important decisions directly on the ERP screen or in the original source document.
- **Starting a clean chat**: You can delete saved chat threads with the trash icon next to a conversation name, or click **New** to begin a separate thread.
