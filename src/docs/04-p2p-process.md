# The Full Procure-to-Pay (P2P) Process

Every purchase follows six clear steps:

**Purchase Request → Approval → Purchase Order → Goods Receipt → Invoice & 3-Way Match → Payment Record**

No step is skipped and no purchase is approved automatically.

---

## 1. Create and Submit a Purchase Request (PR)

**Who can do it:** Any signed-in role (Employee, Manager, Procurement Officer, Finance Officer, or Admin).

**What is needed first:** At least one Department configured by an Admin.

**Steps:**
1. Open **Process Management → Purchase Requests**.
2. Click **New Purchase Request**.
3. Select the **Department** and **Required Date**.
4. Write the **Business Justification** (required before submitting).
5. Under **Line Items**, pick a catalog product or leave it on **Custom item** and enter the item name, quantity, and estimated unit price. Click **+ Add line item** for more rows.
6. Check the **Required approval chain** preview and **Total** at the bottom.
7. Click **Save Draft** to finish later, or **Submit for Approval** to send it to the approval queue.

**Expected result:**
- A new PR number is generated (format `PR-YYYY-NNNN`).
- Submitting changes status to **Pending** and assigns the first required approver role.
- You can edit a PR while it is **Draft** or **Returned for Modification**, and cancel it while **Draft**, **Pending**, or **Returned for Modification** (click the row to open details).

---

## 2. Review and Approve a Purchase Request

**Who can do it:**
- **Manager**: approves steps requiring `Manager`.
- **Finance Officer**: approves steps requiring `Finance Officer`.
- **Admin**: can approve any step (except their own PR).

**What is needed first:** A **Pending** PR created by someone else. **Self-approval is strictly blocked.**

**Steps:**
1. Open **Process Management → Approvals**.
2. In **Pending Approval Queue**, click **Review** on a request.
3. Read the Department, Justification, and Approval Chain.
4. Choose a decision:
   - **Approve** — moves the PR to the next required role, or marks it **Approved** if it is the final step.
   - **Return** — sets status to **Returned for Modification** so the requester can edit and resubmit.
   - **Reject** — ends the request with status **Rejected**.
5. Enter **Reason / Comments** (mandatory).
6. Click **Record Decision**.

**Expected result:** The decision, approver name, role, timestamp, and reason are saved in **Approval Decision History**. A stage log is also recorded for SLA tracking.

---

## 3. Create a Purchase Order (PO)

**Who can do it:** Admin or Procurement Officer.

**What is needed first:**
- An **Approved** Purchase Request that does not already have a PO.
- At least one **Active** Vendor.

**Steps:**
1. Open **Process Management → Purchase Orders**.
2. Click **Create Purchase Order**.
3. Select the **Approved Purchase Request** and an **Active Vendor**.
4. Confirm **Order Date** and **Expected Delivery** date.
5. Optionally enter **Delivery & Payment Terms** (for example, Net 30 days).
6. Click **Create PO**.
7. To send the order to the vendor, click the PO row to open details, then click **Mark Issued**.

**Expected result:**
- A PO number (`PO-YYYY-NNNN`) is created with status **Created**, then **Issued** when you mark it issued.
- The original PR is linked to this PO and cannot be turned into a second PO.
- If a PO is past its expected delivery date and not yet `Received`, `Completed`, or `Cancelled`, the table marks it **(Delayed)** in red.

---

## 4. Record a Goods Receipt Note (GRN)

**Who can do it:** Admin or Procurement Officer.

**What is needed first:** A Purchase Order that is not `Cancelled` or `Completed`.

**Steps:**
1. Open **Process Management → Goods Receipts**.
2. Click **Record Goods Receipt**.
3. Select the **Purchase Order**. Line items load with ordered quantity and any previously accepted quantity.
4. Enter **Received Date** and select **Inspection Status** (`Accepted`, `Partially Accepted`, `Rejected`, or `Pending Inspection`).
5. For each item, fill in **Received**, **Accepted**, and **Rejected** quantities.
   - Rule: `Accepted + Rejected` cannot exceed `Received` for any item.
6. Optionally add **Inspection Notes**.
7. Click **Save Goods Receipt**.

**Expected result:**
- A GRN number (`GRN-YYYY-NNNN`) is saved.
- Partial deliveries are supported: the PO updates its received and accepted totals and moves to **Partially Received** or **Received**.

---

## 5. Record an Invoice and Run Three-Way Matching

**Who can do it:** Admin or Finance Officer.

**What is needed first:**
- A Purchase Order.
- An accepted Goods Receipt Note (without one, the invoice is flagged for missing GRN).
- The vendor's invoice number, date, due date, quantities, and unit prices.

**Steps:**
1. Open **Process Management → Invoices**.
2. Click **Record Invoice**.
3. Enter the **Vendor Invoice Number**, select the **Purchase Order**, and set **Invoice Date** and **Due Date**.
4. Review the line items loaded from the PO. Adjust **Inv Qty** and **Inv Unit Price** to match the vendor's actual invoice.
5. Click **Run 3-Way Match & Save**.

**What three-way matching checks automatically:**
- **Price match:** each invoice unit price must equal the PO unit price (within `0.01`).
- **Quantity match:** total invoiced quantity (including earlier non-rejected invoices for the same PO line) cannot exceed total accepted GRN quantity.
- **GRN present:** at least one accepted GRN must exist for the PO.
- **No duplicates:** the same invoice number cannot already exist for the same vendor.

**Expected result:**
- If all four checks pass, status is **Matched**.
- If any check fails, status is **Mismatch** and the specific exceptions are listed under **Three-Way Matching Exceptions**.

### Verify or Reject an Invoice
1. Click the invoice row to open details.
2. Read the verification status and any exception list.
3. Click **Verify Invoice** (disabled if the invoice is flagged as `Mismatch`, `Duplicate`, or `Missing GRN`) or **Reject Invoice**.

---

## 6. Record a Payment Entry

**Who can do it:** Admin or Finance Officer.

> **Important:** ProcureIQ records payment details for tracking and audit only. It does **not** connect to a bank or transfer money.

**What is needed first:** An invoice in the system (recommended: **Verified**).

**Steps:**
1. Open **Process Management → Payments**.
2. Click **Record Payment**.
3. Select the **Invoice**. The **Amount** fills in automatically with the invoice total.
4. Set **Payment Date** and **Status** (`Paid`, `Scheduled`, `Pending`, or `Failed`).
5. Optionally add **Transaction / UTR Ref** and **Notes**.
6. Click **Record Payment**.

**Expected result:** A payment entry (`PAY-YYYY-NNNN`) is saved and appears in the Payments table with the selected status.
