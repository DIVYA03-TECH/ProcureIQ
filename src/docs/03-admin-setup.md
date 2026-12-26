# First-Time Setup for Admin

Complete these setup steps **in order** before staff start creating purchase requests. Because ProcureIQ never includes sample data, your workspace starts empty until you enter or import these records.

---

## Step 1: Set Rules & Defaults

**Who can do it:** Admin only.

**What is needed first:** Sign in as the Admin account.

**Steps:**
1. In the left sidebar, open **Settings → Rules & Defaults**.
2. Enter your **Organization Name**.
3. Choose the **Base Currency** (`INR`, `USD`, or `EUR`). Default is `INR`.
4. Review or update **Approval Thresholds**:
   - Default Tier 1 Maximum: `₹50,000` (Manager only).
   - Default Tier 2 Maximum: `₹5,00,000` (Manager → Finance Officer).
   - Above Tier 2 Maximum: Manager → Finance Officer → Admin.
5. Review or update **Stage SLA Rules (Business Days, Monday to Friday)**:
   - Approval SLA: default `2` days.
   - PO Creation SLA: default `2` days.
   - Invoice Verification SLA: default `3` days.
6. Click **Save Rules & Defaults**.

**Expected result:** A confirmation message reads `Organization P2P rules updated.` New requests and dashboard formatting use these defaults.

---

## Step 2: Create Departments

**Who can do it:** Admin only.

**What is needed first:** None. (You can also bulk-import departments from **Settings → CSV Import**.)

**Steps:**
1. Open **Settings → Departments**.
2. Click **Add Department**.
3. Fill in **Department Code** (required), **Department Name** (required), and **Status** (`Active` or `Inactive`).
4. Optionally add **Cost Center** and **Department Head Email**.
5. Click **Save Department**.
6. Repeat for each department in your company.

**Expected result:** Each department appears in the table and becomes selectable when assigning users, adding employees, and creating purchase requests.

---

## Step 3: Assign Users & Roles

**Who can do it:** Admin only.

**What is needed first:**
- Team members must sign in once with Google so their accounts appear in the list.
- Departments created in Step 2 (recommended so each user is linked to a department).

**Steps:**
1. Open **Settings → Users & Roles**.
2. Find the user and click **Manage Role**.
3. Choose **Assigned Role** (`Admin`, `Manager`, `Procurement Officer`, `Finance Officer`, or `Employee`).
4. Choose their **Department** (optional) and **Account Status** (`Active` or `Inactive`).
5. Click **Save Access**.

**Expected result:** A message reads `User role updated.` The user receives their new permissions immediately on their next refresh or sign-in.

---

## Step 4: Add Employees (Optional Directory)

**Who can do it:** Admin only.

**What is needed first:** At least one Department from Step 2.

**Steps:**
1. Open **Settings → Employees**.
2. Click **Add Employee**.
3. Enter **Employee Code**, **Full Name**, **Work Email**, **Department**, optional **Designation**, and **Status**.
4. Click **Save Employee**.

**Expected result:** The employee record is stored in your directory for requisition attribution.

---

## Step 5: Add Vendors

**Who can do it:** Admin or Procurement Officer (only Admin can delete vendors).

**What is needed first:** Supplier contact details.

**Steps:**
1. Open **Process Management → Vendors**.
2. Click **Add Vendor**.
3. Enter **Vendor Code** (required), **Vendor Name** (required), and **Status** (`Active`, `Inactive`, or `Blocked`).
4. Optionally add **GSTIN** (automatically uppercased), **Category**, **Contact Person**, **Email**, **Phone**, and **Address**.
5. Click **Save Vendor**.

**Expected result:** Active vendors appear in the Vendor dropdown when creating Purchase Orders. (`Inactive` and `Blocked` vendors cannot be chosen for new POs.)

---

## Step 6: Add Products (Catalog)

**Who can do it:** Admin only.

**What is needed first:** Item SKU codes, units, and estimated prices.

**Steps:**
1. Open **Settings → Products**.
2. Click **Add Product**.
3. Enter **SKU**, **Product Name**, **Unit** (default `Nos`), **Est. Price** (must be `0` or higher), and **Status**.
4. Optionally add **Category** and **Description**.
5. Click **Save Product**.

**Expected result:** Products appear in the item selector inside the Purchase Request form and auto-fill the item name, description, and estimated unit price.

---

## Step 7: Bulk CSV Import (Optional Shortcut)

**Who can do it:** Admin only.

**What is needed first:** Create **Departments** before importing **Employees** (employee rows match by `departmentCode`).

**Steps:**
1. Open **Settings → CSV Import**.
2. Choose the record type (`Departments`, `Employees`, `Vendors`, or `Products`).
3. Click **Download CSV Template** to get the exact required column headers.
4. Fill in your spreadsheet and save it as `.csv`.
5. Click the upload area and select your CSV file.
6. Review the count of **valid rows** and the **Validation Error Report** (if any rows have missing or invalid values).
7. Click **Import Valid Rows**.

**Expected result:** Valid rows are saved and invalid rows are skipped. Check the target list page to confirm your records.

---

## Step 8: Upload Company Policies (Recommended)

**Who can do it:** Admin only.

**What is needed first:** Policy or SOP files in `PDF`, `DOCX`, or `TXT` format (max 12 MB each).

**Steps:**
1. Open **Knowledge Base → Upload**.
2. Choose a **Category** and select all **Allowed Roles** that should read this document.
3. Click the upload box, choose your file, and click **Extract, Embed & Index**.

**Expected result:** The document status becomes **Indexed** and **ProcureIQ Assistant** can cite it when answering policy questions. See **Knowledge Base and ProcureIQ Assistant** for full details.

---

## Review Audit Logs

**Who can do it:** Admin only.

Open **Settings → Audit Logs** at any time to see the append-only history of role changes, master data updates, approvals, purchase orders, goods receipts, invoice checks, payments, and document uploads.
