# Common Problems and Error Messages

Use this page to find quick fixes for common errors and unexpected behavior in ProcureIQ.

---

## Access and Setup Issues

### I cannot see a page in the sidebar
- **Cause:** Each role only sees the pages allowed for that role. For example, **Employees** only see Executive Dashboard, Purchase Requests, ProcureIQ Assistant, and Knowledge Base → Documents. Only **Admin** sees **Settings** and **Knowledge Base → Upload**.
- **Fix:** Check your role at the bottom of the left sidebar. If you need different access, ask an **Admin** to update your role under **Settings → Users & Roles**.

### "Create and select a department before saving a purchase request." / "Please create and select a department first."
- **Cause:** No active department exists yet, or no department is selected in the form.
- **Fix:** Ask an **Admin** to create a department under **Settings → Departments**, then select it before saving.

### "Department code and name are required."
- **Cause:** You tried to save a department without both fields filled in.
- **Fix:** Enter a short code (for example, `IT` or `FIN`) and a full department name, then save again.

### "Tier 2 threshold must be greater than or equal to Tier 1 threshold."
- **Cause:** Under **Settings → Rules & Defaults**, the **Tier 2** approval amount is lower than **Tier 1**.
- **Fix:** Set **Tier 2** equal to or higher than **Tier 1**, then save again.

### "Enter a valid non-negative estimated unit price."
- **Cause:** A product price is blank, negative, or not a number.
- **Fix:** Enter `0` or a positive number for the estimated unit price.

---

## Purchase Requests, Approvals, and Purchase Orders

### "Add at least one line item with a name and positive quantity."
- **Cause:** Your Purchase Request has no item name, or the quantity is `0` or negative.
- **Fix:** Enter an item name and a quantity of at least `1`.

### "Provide a business justification before submitting for approval."
- **Cause:** You clicked submit for approval while the business justification field was empty.
- **Fix:** Briefly explain why the items are needed, then submit again.

### "Self-approval is strictly prohibited by business rules."
- **Cause:** You tried to approve, reject, or return a Purchase Request that you created yourself.
- **Fix:** Another user with the required role must open **Process Management → Approvals** and make the decision.

### "Please enter a mandatory approval/rejection reason."
- **Cause:** You clicked **Approve**, **Reject**, or **Return for Modification** without entering a reason.
- **Fix:** Type a short reason in the reason box, then click the action button again.

### "Purchase Orders can only be created from Approved Purchase Requests."
- **Cause:** The selected Purchase Request is still `Draft`, `Pending`, `Returned for Modification`, `Rejected`, or `Cancelled`.
- **Fix:** Complete the required approval chain first so the PR status becomes `Approved`.

### "Select both an Approved Purchase Request and an Active Vendor."
- **Cause:** Either the PR or vendor field is empty when creating a Purchase Order.
- **Fix:** Choose an `Approved` PR and an `Active` vendor. If no active vendors appear, ask an Admin or Procurement Officer to add or activate one under **Vendors**.

---

## Goods Receipts and Invoices

### "Accepted + rejected qty cannot exceed received qty for ..."
- **Cause:** For a line item in a Goods Receipt (GRN), the sum of accepted and rejected quantities is greater than the quantity received.
- **Fix:** Adjust the accepted and rejected numbers so they add up to no more than the received quantity.

### "Missing accepted Goods Receipt Note (GRN) for this Purchase Order."
- **Cause:** An invoice was recorded before any GRN with accepted items existed for that PO.
- **Fix:** Record a Goods Receipt with accepted quantity greater than `0` under **Process Management → Goods Receipts**, then re-check the invoice.

### Invoice is flagged as `Mismatch` (duplicate, price, or quantity)
- **Cause:** Three-way matching found one or more of the following:
  - **Duplicate invoice**: the same invoice number already exists for that vendor.
  - **Price mismatch**: invoice unit price differs from PO unit price by more than `0.01`.
  - **Quantity mismatch**: total invoiced quantity exceeds total accepted GRN quantity.
  - **Unmatched line**: an invoice line does not match a PO line item.
- **Fix:** Compare the invoice against the PO and GRN. Correct the vendor invoice, record any missing accepted GRN, or reject the duplicate/incorrect invoice.

### "Mismatched, duplicate, or missing-GRN invoices cannot be verified automatically."
- **Cause:** You tried to verify an invoice that still has a three-way matching flag.
- **Fix:** Resolve the mismatch first (for example, record the missing GRN or fix the incorrect invoice record). Only clean `Matched` invoices can be verified automatically.

---

## CSV Imports

### "No valid rows available to import."
- **Cause:** Every row in the CSV file failed validation, or the file had no data rows.
- **Fix:** Read the error report shown after validation, correct the flagged rows in your spreadsheet, re-export as `.csv`, and validate again.

### `Department code "<code>" not found.`
- **Cause:** A row in your CSV references a department code that does not exist yet in ProcureIQ.
- **Fix:** Create that department under **Settings → Departments** (or fix the spelling in your CSV), then re-upload.

---

## Knowledge Base and ProcureIQ Assistant

### "Select at least one role allowed to access this document."
- **Cause:** All role buttons were turned off on **Knowledge Base → Upload**.
- **Fix:** Click at least one role (for example, `Admin`, `Manager`, or `Employee`) before uploading.

### "No file uploaded. Provide a PDF, DOCX, or TXT file." / "Unsupported file format. Only PDF, DOCX, and TXT are allowed."
- **Cause:** No file was attached, or the file extension is not `.pdf`, `.docx`, or `.txt`.
- **Fix:** Save or export your document as PDF, DOCX, or TXT and upload it again.

### "The uploaded PDF contains no extractable text (it may be scanned images)."
- **Cause:** The PDF is a scanned image without embedded text.
- **Fix:** Convert the document with OCR software to create a searchable PDF, or upload a DOCX or TXT version.

### "Document produced ... chunks, which exceeds the 200-chunk per-document limit."
- **Cause:** The document is too long for a single upload.
- **Fix:** Split the document into smaller files (for example, by chapter or section) and upload each part separately.

### "I could not find an applicable policy document in the knowledge base. Please upload the relevant company policy or contact your administrator."
- **Cause:** No `Indexed` document allowed for your role matched your question.
- **Fix:**
  1. Ask an Admin to check **Knowledge Base → Documents** and confirm a relevant policy is uploaded with status `Indexed`.
  2. Confirm your role is included in that document's **Allowed Roles**.
  3. Open **Knowledge Base → Processing Status** and click **Verify Embeddings** to check for `Missing Chunks`, `Missing Embeddings`, or `Dimension Mismatch`.

### "GEMINI_API_KEY is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets to enable AI features."
- **Cause:** The server does not have a Gemini API key set.
- **Fix:** Ask your administrator or app owner to add `GEMINI_API_KEY` in the app's **Settings > Secrets** panel, then try again.

---

## Charts or KPIs Show "No data yet"
- **Cause:** ProcureIQ never inserts fake or sample records. Empty screens mean no matching records exist yet.
- **Fix:** Create records in **Process Management**, import master data via **Settings → CSV Import**, or ask an Admin to complete first-time setup.
