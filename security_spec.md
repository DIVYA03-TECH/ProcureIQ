# ProcureIQ Security Specification

## 1. Data Invariants
1. Only authenticated users with verified emails (`email_verified == true`) can read or write application data.
2. Users cannot self-assign privileged roles (`Admin`, `Manager`, `Procurement Officer`, `Finance Officer`). Only the bootstrapped Admin or an existing Admin can modify roles or settings.
3. Employees can only create Purchase Requests referencing their own `employeeUid` and cannot approve their own requests (`employeeUid != approverUid`).
4. Purchase Orders can only be created by `Procurement Officer` or `Admin` from an existing Purchase Request with `status == 'Approved'`.
5. Invoices with mismatches (`duplicateFlag == true`, `missingGrnFlag == true`, or price/qty mismatch) cannot be automatically set to `Verified`. Only `Finance Officer` or `Admin` can verify/reject invoices.
6. Knowledge base documents and chunks enforce role-based access (`role in allowedRoles` or `Admin`).
7. Chat sessions and messages are strictly isolated to `userUid == request.auth.uid`.
8. Audit logs and approval history records are append-only (`allow update, delete: if false;`).
9. Document IDs must match `^[a-zA-Z0-9_\-]+$` and stay within 128 characters.
10. Timestamps (`createdAt`, `updatedAt`) are verified against `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Role Escalation**: Non-admin user creates `/users/{uid}` with `role: "Admin"`. -> `PERMISSION_DENIED`
2. **Email Spoofing**: Unverified token (`email_verified: false`) matches bootstrapped admin email. -> `PERMISSION_DENIED`
3. **Shadow Field Injection**: Create `/departments/{id}` with extra field `isSuper: true`. -> `PERMISSION_DENIED`
4. **ID Poisoning**: Create `/vendors/{1500-char-id}` with spaces and symbols. -> `PERMISSION_DENIED`
5. **Cross-User PR Spoofing**: Employee A creates `/purchase_requests/{id}` with `employeeUid: "employee-b"`. -> `PERMISSION_DENIED`
6. **Self-Approval Attack**: Employee creates `/approvals/{id}` for their own PR. -> `PERMISSION_DENIED`
7. **PO from Draft PR**: Create `/purchase_orders/{id}` referencing a PR whose status is `"Draft"`. -> `PERMISSION_DENIED`
8. **Unauthorized Invoice Verification**: Employee attempts to update `/invoices/{id}` to `verificationStatus: "Verified"`. -> `PERMISSION_DENIED`
9. **Chat Session Snooping**: User B attempts `get` on User A's `/chat_sessions/{sessionA}`. -> `PERMISSION_DENIED`
10. **Audit Log Tampering**: Non-admin (or even Admin) attempts `delete` or `update` on `/audit_logs/{id}`. -> `PERMISSION_DENIED`
11. **Timestamp Forgery**: Create `/payments/{id}` with `createdAt` forged to year 2020. -> `PERMISSION_DENIED`
12. **Blanket Query Scraping**: Non-privileged Employee attempts `list` on `/users` or `/audit_logs`. -> `PERMISSION_DENIED`
