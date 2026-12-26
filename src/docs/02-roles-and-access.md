# Roles and Access

ProcureIQ uses **role-based access**. What you can see, change, and ask ProcureIQ Assistant depends on your assigned role.

---

## The Five Roles

### Employee
Best for staff who request goods or services.
- **Can access:** Executive Dashboard, Purchase Requests, ProcureIQ Assistant, Knowledge Base → Documents, and Help / User Manual.
- **Can do:** Create, edit (while Draft or Returned), submit, and cancel their own purchase requests. Read policy documents shared with the `Employee` role. Ask ProcureIQ Assistant about their allowed documents and rules.
- **Cannot do:** Approve requests, view other departments' POs/invoices/payments, upload policy documents, or open Settings.

### Manager
Best for department leads who review purchase requests.
- **Can access:** Everything except Settings pages and Knowledge Base → Upload.
- **Can do:** Review and approve, return, or reject pending purchase requests assigned to `Manager` (never their own). View orders, goods receipts, invoices, payments, monitoring, analytics, AI Insights, and Knowledge Base documents allowed for `Manager`. Acknowledge or resolve AI Insights.
- **Cannot do:** Create vendors/POs/GRNs/invoices/payments, upload policy documents, or change users/rules in Settings.

### Procurement Officer
Best for purchasing staff who manage suppliers and deliveries.
- **Can access:** Everything except Payments, Knowledge Base → Upload, and Settings pages.
- **Can do:** Add and edit **Vendors** (only Admin can delete vendors). Create **Purchase Orders** from approved purchase requests and update PO status (`Mark Issued` or `Cancel PO`). Record **Goods Receipts** (full or partial deliveries) and inspection results. View monitoring, analytics, and allowed Knowledge Base documents.
- **Cannot do:** Record payments, verify invoices, approve requests (unless Admin), delete vendors, upload documents, or open Settings.

### Finance Officer
Best for accounts payable and finance reviewers.
- **Can access:** Everything except Knowledge Base → Upload and Settings pages.
- **Can do:** Approve pending purchase requests assigned to `Finance Officer` (never their own). Record **Invoices** and run three-way matching. Verify or reject invoices (mismatched, duplicate, or missing-GRN invoices cannot be verified). Record **Payments** against invoices. Acknowledge or resolve AI Insights.
- **Cannot do:** Create/edit vendors, POs, or goods receipts, upload documents, or open Settings.

### Admin
Full access to the entire workspace.
- **Can access:** Every page, including all **Settings** pages and **Knowledge Base → Upload**.
- **Can do:** Set organization rules, currency, approval thresholds, and SLA days. Create, edit, and delete master data (Departments, Employees, Vendors, Products). Assign user roles. Run bulk CSV imports. Upload and delete Knowledge Base documents and vectors. View Audit Logs. Perform all workflow steps (except self-approval).

---

## Quick Access Table

| Screen | Admin | Manager | Procurement Officer | Finance Officer | Employee |
| --- | --- | --- | --- | --- | --- |
| Executive Dashboard | Yes | Yes | Yes | Yes | Yes |
| Purchase Requests | Create & Manage | View & Own PRs | View & Own PRs | View & Own PRs | Own PRs Only |
| Approvals | Yes (not own) | Manager Step | Read History | Finance Step | No |
| Purchase Orders | Create & Update | View | Create & Update | View | No |
| Vendors | Full (incl. Delete) | View | Add & Edit | View | No |
| Goods Receipts | Create | View | Create | View | No |
| Invoices | Create & Verify | View | View | Create & Verify | No |
| Payments | Create | View | No | Create | No |
| Process Monitoring | Yes | Yes | Yes | Yes | No |
| Analytics & Reports | Yes | Yes | Yes | Yes | No |
| AI Insights | Run & Resolve | Run & Resolve | Run (View) | Run & Resolve | No |
| ProcureIQ Assistant | Yes | Yes | Yes | Yes | Yes |
| KB: Documents | Full (incl. Delete) | Allowed Only | Allowed Only | Allowed Only | Allowed Only |
| KB: Upload | Yes | No | No | No | No |
| KB: Processing Status | Yes | Yes | Yes | Yes | No |
| Settings (all) | Yes | No | No | No | No |
| Help / User Manual | Yes | Yes | Yes | Yes | Yes |

> **Important rule:** No user can approve their own purchase request, even an Admin. Every approval also requires a written reason.
