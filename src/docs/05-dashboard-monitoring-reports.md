# Dashboard, Process Monitoring, and Reports

This guide explains the numbers on the **Executive Dashboard**, how to track delays under **Process Monitoring**, and how to read **Analytics & Reports** and **AI Insights**.

---

## Executive Dashboard

**Who can do it:** All signed-in roles.

**What is needed first:** Sign in. Cards and charts display **No data yet** until records exist.

### KPI Cards

Click any KPI card to jump straight to its related page.

| KPI Card | What it means | Opens |
| --- | --- | --- |
| **Total POs** | Count of Purchase Orders whose status is not `Cancelled`. | **Purchase Orders** |
| **Pending Requests** | Count of Purchase Requests with status `Pending`. | **Purchase Requests** |
| **Pending Approvals** | Count of Purchase Requests waiting for an approval decision (`Pending`). | **Approvals** |
| **Delayed POs** | Count of active Purchase Orders (not `Completed`, `Received`, or `Cancelled`) whose expected delivery date is before today. Shown in red when greater than 0. | **Purchase Orders** |
| **Avg Stage Time** | Average number of business days across all tracked workflow stage logs that have a recorded duration (for example, `2.1d`). | **Process Performance** |
| **SLA Compliance** | Percentage of SLA-tracked stage logs where the delay is `0` business days. | **SLA Monitoring** |
| **Procurement Spend** | Total value of all non-`Cancelled` Purchase Orders, shown in compact form (for example, Lakhs `L` or Crores `Cr` for INR, or `K` / `M` for USD/EUR). | **Procurement** |
| **Pending Invoices** | Count of Invoices whose verification status is neither `Verified` nor `Rejected`. | **Invoices** |

### Charts

- **Monthly PO Trends**: line chart of non-cancelled Purchase Order value grouped by order month.
- **Spend by Department**: bar chart of active Purchase Order spend for the top 8 departments.
- **PO Status Distribution**: donut chart showing how many Purchase Orders are in each status.
- **Average Business Days per Stage**: horizontal bar chart showing average turnaround time for each workflow stage.
- **Department PO Volume**: bar chart showing the number of active Purchase Orders per department.

### Bottom Panels

- **Recent Transactions**: shows up to 8 recent PR, PO, and Invoice records. Click a row to open its page, or click **Workflow Tracker** to inspect timelines.
- **AI Insights**: shows up to 4 recent insight cards. Click **View all** to open **Analytics & Reports → AI Insights**.

---

## Process Monitoring

**Who can do it:** Admin, Manager, Procurement Officer, and Finance Officer. Employees do not have access to Process Monitoring.

### Track an End-to-End Purchase (Workflow Tracker)

**Who can do it:** Admin, Manager, Procurement Officer, Finance Officer.

**What is needed first:** At least one Purchase Request.

**Steps:**
1. Open **Process Monitoring → Workflow Tracker**.
2. Search by PR number or department if needed.
3. Click any Purchase Request row.

**Expected result:** A **Workflow Timeline** window opens showing all six stages in order:
1. `Requisition`
2. `Approval`
3. `PO`
4. `Goods Receipt`
5. `Invoice Verification`
6. `Payment`

Each stage displays the document reference, assignee name, duration in business days, any late days (`+Xd late`), and status.

### Check Approval Turnaround (Approval Monitoring)

1. Open **Process Monitoring → Approval Monitoring**.
2. Review every recorded `Approval` stage log with its approver, actual duration, SLA target, delay in business days, and status.

**Expected result:** Any delayed approval shows its delay count in red.

### Find Slow Stages (Bottleneck Analysis)

1. Open **Process Monitoring → Bottleneck Analysis**.
2. Review workflow stages ranked first by **Delayed Count** and then by **Avg Days**.

**Expected result:** You can see which stage causes the most delays and its **Delay Rate** percentage.

### Review SLA Breaches (SLA Monitoring)

1. Open **Process Monitoring → SLA Monitoring**.
2. Review transactions whose stage status is `Delayed` or whose overdue business days are greater than `0`.

**Expected result:** Only breached stages appear. Business days are counted Monday to Friday.

---

## Analytics & Reports

**Who can do it:** Admin, Manager, Procurement Officer, and Finance Officer. Employees cannot open these pages.

### Procurement

Open **Analytics & Reports → Procurement** to see:
- **Active Vendors**: count of vendors with status `Active`.
- **Total Committed Spend**: sum of all non-`Cancelled` Purchase Orders.
- **PO Fulfillment Rate**: percentage of total Purchase Orders marked `Completed` or `Received`.
- **Vendor Spend Table**: PO count, received/completed count, and total spend per vendor (sorted highest spend first).

### Process Performance

Open **Analytics & Reports → Process Performance** to see:
- **Stage Logs Analyzed**: total number of recorded process stage logs.
- **Invoice Mismatches**: count of invoices with verification status `Mismatch`.
- **SLA Breaches**: count of stage logs with delay greater than `0` business days.
- **Average Processing Time by Stage (Business Days)**: bar chart comparing stage turnaround times.

### Departments

Open **Analytics & Reports → Departments** to compare every department side by side:
- Code and Department name.
- **PRs** (Purchase Request count).
- **POs** (non-`Cancelled` Purchase Order count).
- **PO Spend** (total active PO value).
- **Avg Days** (average business days across that department's stage logs).

---

## AI Insights

**Who can do it:**
- Admin, Manager, Procurement Officer, and Finance Officer can open **AI Insights** and run checks or summaries.
- Only **Admin**, **Manager**, and **Finance Officer** can click **Acknowledge** or **Mark Resolved** on an insight.

**What is needed first:** Recorded transaction data. For AI-written daily or weekly summaries, the server must also have `GEMINI_API_KEY` configured.

**Steps:**
1. Open **Analytics & Reports → AI Insights**.
2. Choose one of the three buttons:
   - **Run Rule Checks** — checks your current transactions for SLA breaches, bottlenecks, delivery delays, and invoice flags.
   - **Daily Summary** — generates a short daily summary from your current records.
   - **Weekly Summary** — generates a weekly overview from your current records.
3. Read each insight card carefully. Review its severity, summary, recommended action, and evidence references.
4. If you are an Admin, Manager, or Finance Officer, click **Acknowledge** when reviewing an open insight, or **Mark Resolved** once handled.

**Expected result:** New insights are saved to the list and also appear in the **AI Insights** panel on the Executive Dashboard.

> **Important:** AI Insights never claim misconduct and always require human review before taking business action.
