# Glossary

Plain-language definitions of terms used throughout ProcureIQ.

---

## Core Procure-to-Pay Terms

### PR (Purchase Request)
A formal internal request created by an employee or team asking permission to buy goods or services. It includes the department, required date, business justification, and line items. A PR must be `Approved` before a Purchase Order can be created.

### PO (Purchase Order)
An official order sent to an `Active` vendor after a PR is approved. It lists agreed items, quantities, unit prices, total amount, order date, and expected delivery date.

### GRN (Goods Receipt Note)
A record created when delivered items arrive from a vendor. It records the ordered, received, **accepted**, and **rejected** quantities and an inspection status (`Accepted`, `Partially Accepted`, `Rejected`, or `Pending Inspection`).

### Invoice
The vendor's bill requesting payment for goods or services linked to a Purchase Order.

### Three-Way Matching
An automatic check run when an invoice is recorded. It compares three records before allowing verification:
1. **Purchase Order (PO)** — agreed unit price for each line item.
2. **Goods Receipt Note (GRN)** — total accepted quantity delivered.
3. **Invoice** — vendor's billed price and quantity (plus duplicate invoice check).

If any check fails, the invoice is flagged `Mismatch` and cannot be verified automatically.

### Approval Chain
The ordered list of roles that must approve a Purchase Request based on its total amount and the thresholds in **Settings → Rules & Defaults**:
- Up to **Tier 1**: `Manager`
- Between **Tier 1** and **Tier 2**: `Manager`, then `Finance Officer`
- Above **Tier 2**: `Manager`, `Finance Officer`, then `Admin`

### Self-Approval Rule
A control that prevents any user from approving, rejecting, or returning a Purchase Request they submitted themselves.

---

## Monitoring and Analytics Terms

### SLA (Service Level Agreement)
The target maximum number of **business days** allowed to complete a workflow stage (Approval, PO Creation, or Invoice Verification). Thresholds are set by an Admin under **Settings → Rules & Defaults**.

### Business Days
Monday through Friday only. Weekends (Saturday and Sunday) are excluded when ProcureIQ counts stage durations and SLA delays.

### Bottleneck
A workflow stage where requests or orders slow down or breach SLA targets most often. Listed under **Process Monitoring → Bottleneck Analysis**.

### PO Fulfillment Rate
The percentage of total Purchase Orders whose status is `Completed` or `Received`. Shown on **Analytics & Reports → Procurement**.

### Audit Log
A read-only history of important actions (who performed the action, their role, what record changed, and when). Visible to Admins under **Settings → Audit Logs**.

---

## AI and Knowledge Base Terms

### RAG (Retrieval-Augmented Generation)
The process ProcureIQ Assistant uses to answer policy questions from **your own uploaded documents** instead of guessing. When you ask a policy question, ProcureIQ Assistant searches the text chunks your role is allowed to access, retrieves the most relevant excerpts with page numbers, and builds its answer from them.

### Chunk
A smaller piece of text extracted from one page of an uploaded PDF, DOCX, or TXT file. Each uploaded document can contain up to **200 chunks**.

### Vector Embedding
A numeric representation of a chunk's meaning, generated during upload using Gemini embeddings. It helps ProcureIQ Assistant find relevant policy passages even when your question uses slightly different words than the document.

### Allowed Roles
The list of user roles permitted to read and retrieve a Knowledge Base document in ProcureIQ Assistant. Chosen by an Admin when uploading the file.

### Query Router
The step in ProcureIQ Assistant that classifies each question as a **Knowledge Query** (Policy RAG only), **Transaction Query** (read-only ERP data tools only), or **Combined Query** (both), so irrelevant tools are not called.

---

## Business Data Terms

### P2P (Procure-to-Pay)
The full purchasing cycle covered by ProcureIQ: Requisition → Approval → Purchase Order → Goods Receipt → Invoice Verification → Payment Record.

### SKU (Stock Keeping Unit)
A unique product code stored in the Products catalog under **Settings → Products**.

### GSTIN
Goods and Services Tax Identification Number, an optional tax ID stored on Vendor records.

### UTR / Transaction Reference
An optional bank or payment reference number saved when recording a payment under **Process Management → Payments**.
