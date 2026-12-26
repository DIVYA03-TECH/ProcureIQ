import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  AiInsight,
  ApprovalRecord,
  ApprovalRule,
  AuditLog,
  ChatMessage,
  ChatSession,
  Department,
  DocumentChunk,
  DocumentRecord,
  Employee,
  GoodsReceipt,
  Invoice,
  KnowledgeBaseIndexDiagnostic,
  LineItem,
  OrgSettings,
  Payment,
  ProcessLog,
  Product,
  PurchaseOrder,
  PurchaseRequest,
  SlaRule,
  UserProfile,
  UserRole,
  Vendor,
} from '../types/erp.ts';
import {
  countBusinessDays,
  DEFAULT_SETTINGS,
  toIsoDate,
  toSafeId,
} from '../utils/business.ts';
import { auth, db, handleFirestoreError, OperationType } from './firebase.ts';

const MAX_LIST = 250;

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as T;
}

export async function logAudit(
  actor: UserProfile,
  action: string,
  entityType: string,
  entityId?: string,
  details?: string
): Promise<void> {
  const id = toSafeId('aud');
  const path = 'audit_logs';
  try {
    await setDoc(
      doc(db, path, id),
      stripUndefined({
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: action.slice(0, 120),
        entityType: entityType.slice(0, 60),
        entityId: entityId?.slice(0, 128),
        details: details?.slice(0, 1000),
        createdAt: serverTimestamp(),
      })
    );
  } catch (err) {
    console.warn('Audit log failed:', err);
  }
}

export async function recordProcessStage(
  actorUid: string,
  data: Omit<ProcessLog, 'id' | 'createdByUid' | 'createdAt'>
): Promise<void> {
  const id = toSafeId('plog');
  const path = 'process_logs';
  try {
    await setDoc(
      doc(db, path, id),
      stripUndefined({
        ...data,
        createdByUid: actorUid,
        createdAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// ---- Generic List Helpers ----
export async function listCollection<T extends { id: string }>(
  colName: string,
  maxDocs = MAX_LIST
): Promise<T[]> {
  try {
    const snap = await getDocs(query(collection(db, colName), limit(maxDocs)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) } as T));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colName);
  }
}

export async function listSubcollection<T extends { id: string }>(
  parentCol: string,
  parentId: string,
  subCol: string
): Promise<T[]> {
  const path = `${parentCol}/${parentId}/${subCol}`;
  try {
    const snap = await getDocs(query(collection(db, parentCol, parentId, subCol), limit(200)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) } as T));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// ---- Settings ----
export async function loadSettings(): Promise<OrgSettings> {
  const path = 'settings/p2p_defaults';
  try {
    const snap = await getDoc(doc(db, 'settings', 'p2p_defaults'));
    if (!snap.exists()) return { ...DEFAULT_SETTINGS };
    return { id: snap.id, ...(snap.data() as Omit<OrgSettings, 'id'>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(actor: UserProfile, data: Omit<OrgSettings, 'updatedAt'>): Promise<void> {
  const path = 'settings/p2p_defaults';
  try {
    const existing = await getDoc(doc(db, 'settings', 'p2p_defaults'));
    const payload = stripUndefined({
      ...data,
      id: 'p2p_defaults',
      updatedAt: serverTimestamp(),
    });
    if (existing.exists()) {
      await updateDoc(doc(db, 'settings', 'p2p_defaults'), payload);
    } else {
      await setDoc(doc(db, 'settings', 'p2p_defaults'), payload);
    }
    await logAudit(actor, 'Updated organization settings', 'Settings', 'p2p_defaults', `Currency: ${data.currency}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---- Users ----
export async function listUsers(): Promise<UserProfile[]> {
  return listCollection<UserProfile>('users');
}

export async function updateUserRoleAndDept(
  actor: UserProfile,
  targetUid: string,
  updates: Pick<UserProfile, 'role' | 'status' | 'departmentId' | 'departmentName'>
): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    await updateDoc(
      doc(db, 'users', targetUid),
      stripUndefined({
        ...updates,
        updatedAt: serverTimestamp(),
      })
    );
    if (updates.role === 'Admin') {
      const target = await getDoc(doc(db, 'users', targetUid));
      if (target.exists()) {
        await setDoc(doc(db, 'admins', targetUid), {
          uid: targetUid,
          email: String(target.data().email || ''),
          grantedAt: serverTimestamp(),
        });
      }
    }
    await logAudit(actor, `Updated user role to ${updates.role}`, 'User', targetUid, updates.status);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---- Master Data CRUD ----
export async function saveDepartment(
  actor: UserProfile,
  input: Omit<Department, 'id' | 'createdByUid' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || toSafeId('dept');
  const path = `departments/${id}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, 'departments', id), stripUndefined({ ...input, updatedAt: serverTimestamp() }));
      await logAudit(actor, 'Updated department', 'Department', id, input.name);
    } else {
      await setDoc(
        doc(db, 'departments', id),
        stripUndefined({
          ...input,
          createdByUid: actor.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await logAudit(actor, 'Created department', 'Department', id, input.name);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteRecord(actor: UserProfile, colName: string, id: string, label: string): Promise<void> {
  const path = `${colName}/${id}`;
  try {
    await deleteDoc(doc(db, colName, id));
    await logAudit(actor, `Deleted ${colName}`, colName, id, label);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveEmployee(
  actor: UserProfile,
  input: Omit<Employee, 'id' | 'createdByUid' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || toSafeId('emp');
  const path = `employees/${id}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, 'employees', id), stripUndefined({ ...input, updatedAt: serverTimestamp() }));
      await logAudit(actor, 'Updated employee', 'Employee', id, input.name);
    } else {
      await setDoc(
        doc(db, 'employees', id),
        stripUndefined({
          ...input,
          createdByUid: actor.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await logAudit(actor, 'Created employee', 'Employee', id, input.name);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveVendor(
  actor: UserProfile,
  input: Omit<Vendor, 'id' | 'createdByUid' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || toSafeId('vnd');
  const path = `vendors/${id}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, 'vendors', id), stripUndefined({ ...input, updatedAt: serverTimestamp() }));
      await logAudit(actor, 'Updated vendor', 'Vendor', id, input.name);
    } else {
      await setDoc(
        doc(db, 'vendors', id),
        stripUndefined({
          ...input,
          createdByUid: actor.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await logAudit(actor, 'Created vendor', 'Vendor', id, input.name);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveProduct(
  actor: UserProfile,
  input: Omit<Product, 'id' | 'createdByUid' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || toSafeId('prd');
  const path = `products/${id}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, 'products', id), stripUndefined({ ...input, updatedAt: serverTimestamp() }));
      await logAudit(actor, 'Updated product', 'Product', id, input.name);
    } else {
      await setDoc(
        doc(db, 'products', id),
        stripUndefined({
          ...input,
          createdByUid: actor.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await logAudit(actor, 'Created product', 'Product', id, input.name);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveApprovalRule(
  actor: UserProfile,
  input: Omit<ApprovalRule, 'id' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || toSafeId('arule');
  const path = `approval_rules/${id}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, 'approval_rules', id), stripUndefined({ ...input, updatedAt: serverTimestamp() }));
    } else {
      await setDoc(doc(db, 'approval_rules', id), stripUndefined({ ...input, updatedAt: serverTimestamp() }));
    }
    await logAudit(actor, 'Saved approval rule', 'ApprovalRule', id, input.name);
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveSlaRule(
  actor: UserProfile,
  input: Omit<SlaRule, 'id' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || toSafeId('srule');
  const path = `sla_rules/${id}`;
  try {
    if (existingId) {
      await updateDoc(doc(db, 'sla_rules', id), stripUndefined({ ...input, updatedAt: serverTimestamp() }));
    } else {
      await setDoc(doc(db, 'sla_rules', id), stripUndefined({ ...input, updatedAt: serverTimestamp() }));
    }
    await logAudit(actor, 'Saved SLA rule', 'SlaRule', id, `${input.stage}: ${input.businessDays}d`);
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

// ---- Purchase Requests ----
export async function listPurchaseRequests(user: UserProfile): Promise<PurchaseRequest[]> {
  const path = 'purchase_requests';
  try {
    const q =
      user.role === 'Employee'
        ? query(collection(db, path), where('employeeUid', '==', user.uid), limit(MAX_LIST))
        : query(collection(db, path), limit(MAX_LIST));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PurchaseRequest, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createOrUpdatePurchaseRequest(
  actor: UserProfile,
  prData: Omit<PurchaseRequest, 'id' | 'createdAt' | 'updatedAt'>,
  items: LineItem[],
  existingId?: string
): Promise<string> {
  const id = existingId || toSafeId('pr');
  const path = `purchase_requests/${id}`;
  try {
    const total = items.reduce((sum, it) => sum + Number(it.quantity ?? 0) * Number(it.unitPrice ?? 0), 0);
    const payload = stripUndefined({
      ...prData,
      totalAmount: Math.round(total * 100) / 100,
      itemCount: items.length,
      updatedAt: serverTimestamp(),
    });

    if (existingId) {
      await updateDoc(doc(db, 'purchase_requests', id), payload);
      // Replace subcollection items cleanly
      const existingItems = await getDocs(collection(db, 'purchase_requests', id, 'items'));
      const batch = writeBatch(db);
      for (const d of existingItems.docs) batch.delete(d.ref);
      for (const it of items) {
        const itemId = toSafeId('pri');
        batch.set(
          doc(db, 'purchase_requests', id, 'items', itemId),
          stripUndefined({
            productId: it.productId,
            itemName: it.itemName,
            description: it.description,
            quantity: Number(it.quantity ?? 0),
            unitPrice: Number(it.unitPrice ?? 0),
            lineTotal: Math.round(Number(it.quantity ?? 0) * Number(it.unitPrice ?? 0) * 100) / 100,
          })
        );
      }
      await batch.commit();
      await logAudit(actor, `Updated PR (${prData.status})`, 'PurchaseRequest', id, prData.prNumber);
    } else {
      await setDoc(doc(db, 'purchase_requests', id), {
        ...payload,
        employeeUid: actor.uid,
        createdAt: serverTimestamp(),
      });
      const batch = writeBatch(db);
      for (const it of items) {
        const itemId = toSafeId('pri');
        batch.set(
          doc(db, 'purchase_requests', id, 'items', itemId),
          stripUndefined({
            productId: it.productId,
            itemName: it.itemName,
            description: it.description,
            quantity: Number(it.quantity ?? 0),
            unitPrice: Number(it.unitPrice ?? 0),
            lineTotal: Math.round(Number(it.quantity ?? 0) * Number(it.unitPrice ?? 0) * 100) / 100,
          })
        );
      }
      await batch.commit();
      await logAudit(actor, `Created PR (${prData.status})`, 'PurchaseRequest', id, prData.prNumber);
      if (prData.status === 'Pending') {
        await recordProcessStage(actor.uid, {
          entityType: 'PR',
          entityId: id,
          refNumber: prData.prNumber,
          prId: id,
          stage: 'Requisition',
          departmentId: prData.departmentId,
          departmentName: prData.departmentName,
          assigneeUid: actor.uid,
          assigneeName: actor.displayName,
          startedAt: new Date().toISOString().slice(0, 10),
          endedAt: new Date().toISOString().slice(0, 10),
          durationBusinessDays: 0,
          status: 'Completed',
        });
      }
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function cancelPurchaseRequest(actor: UserProfile, pr: PurchaseRequest): Promise<void> {
  const path = `purchase_requests/${pr.id}`;
  try {
    await updateDoc(doc(db, 'purchase_requests', pr.id), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
    await logAudit(actor, 'Cancelled PR', 'PurchaseRequest', pr.id, pr.prNumber);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---- Approvals ----
export async function listApprovals(user: UserProfile): Promise<ApprovalRecord[]> {
  const path = 'approvals';
  try {
    const q =
      user.role === 'Employee'
        ? query(collection(db, path), where('approverUid', '==', user.uid), limit(MAX_LIST))
        : query(collection(db, path), limit(MAX_LIST));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApprovalRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function submitApprovalDecision(
  actor: UserProfile,
  pr: PurchaseRequest,
  action: 'Approved' | 'Rejected' | 'Returned for Modification',
  reason: string,
  slaApprovalDays: number
): Promise<void> {
  if (pr.employeeUid === actor.uid) {
    throw new Error('Self-approval is strictly prohibited by business rules.');
  }

  const approvalId = toSafeId('apr');
  const today = new Date().toISOString().slice(0, 10);
  const seq = (pr.requiredSequence && pr.requiredSequence.length > 0
    ? pr.requiredSequence
    : ['Manager']) as UserRole[];
  const stepIndex = pr.approvalStepIndex || 0;
  const requiredRole = seq[stepIndex] || pr.currentApproverRole || 'Manager';

  let nextStatus = pr.status;
  let nextStep = stepIndex;
  let nextRole = pr.currentApproverRole || '';
  let approvedAt = pr.approvedAt;

  if (action === 'Approved') {
    if (stepIndex + 1 < seq.length) {
      nextStatus = 'Pending';
      nextStep = stepIndex + 1;
      nextRole = seq[nextStep];
    } else {
      nextStatus = 'Approved';
      nextStep = seq.length;
      nextRole = '';
      approvedAt = today;
    }
  } else if (action === 'Rejected') {
    nextStatus = 'Rejected';
    nextRole = '';
  } else {
    nextStatus = 'Returned for Modification';
    nextStep = 0;
    nextRole = '';
  }

  try {
    await setDoc(
      doc(db, 'approvals', approvalId),
      stripUndefined({
        prId: pr.id,
        prNumber: pr.prNumber,
        departmentId: pr.departmentId,
        stepIndex,
        requiredRole,
        approverUid: actor.uid,
        approverName: actor.displayName,
        action,
        reason,
        createdAt: serverTimestamp(),
      })
    );

    await updateDoc(
      doc(db, 'purchase_requests', pr.id),
      stripUndefined({
        status: nextStatus,
        approvalStepIndex: nextStep,
        currentApproverRole: nextRole,
        approvedAt,
        updatedAt: serverTimestamp(),
      })
    );

    const startDate = pr.submittedAt || toIsoDate(pr.createdAt) || today;
    const duration = countBusinessDays(startDate, today);
    const delay = Math.max(0, duration - slaApprovalDays);

    await recordProcessStage(actor.uid, {
      entityType: 'PR',
      entityId: pr.id,
      refNumber: pr.prNumber,
      prId: pr.id,
      stage: 'Approval',
      departmentId: pr.departmentId,
      departmentName: pr.departmentName,
      assigneeUid: actor.uid,
      assigneeName: actor.displayName,
      startedAt: startDate,
      endedAt: today,
      durationBusinessDays: duration,
      slaBusinessDays: slaApprovalDays,
      delayBusinessDays: delay,
      status: action === 'Rejected' ? 'Failed' : delay > 0 ? 'Delayed' : 'Completed',
    });

    await logAudit(actor, `${action} PR step (${requiredRole})`, 'PurchaseRequest', pr.id, `${pr.prNumber}: ${reason}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'approvals');
  }
}

// ---- Purchase Orders ----
export async function createPurchaseOrderFromPr(
  actor: UserProfile,
  pr: PurchaseRequest,
  vendor: Vendor,
  poNumber: string,
  orderDate: string,
  expectedDeliveryDate: string,
  deliveryTerms: string,
  items: LineItem[],
  slaPoDays: number
): Promise<string> {
  if (pr.status !== 'Approved') {
    throw new Error('Purchase Orders can only be created from Approved Purchase Requests.');
  }
  const id = toSafeId('po');
  const total = items.reduce((s, it) => s + Number(it.quantity ?? 0) * Number(it.unitPrice ?? 0), 0);

  try {
    await setDoc(
      doc(db, 'purchase_orders', id),
      stripUndefined({
        poNumber,
        prId: pr.id,
        prNumber: pr.prNumber,
        vendorId: vendor.id,
        vendorName: vendor.name,
        departmentId: pr.departmentId,
        departmentName: pr.departmentName,
        totalAmount: Math.round(total * 100) / 100,
        currency: pr.currency,
        orderDate,
        expectedDeliveryDate,
        deliveryTerms,
        status: 'Created',
        createdByUid: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    const batch = writeBatch(db);
    for (const it of items) {
      const itemId = toSafeId('poi');
      batch.set(
        doc(db, 'purchase_orders', id, 'items', itemId),
        stripUndefined({
          productId: it.productId,
          itemName: it.itemName,
          description: it.description,
          orderedQty: Number(it.quantity ?? 0),
          receivedQty: 0,
          acceptedQty: 0,
          rejectedQty: 0,
          unitPrice: Number(it.unitPrice ?? 0),
          lineTotal: Math.round(Number(it.quantity ?? 0) * Number(it.unitPrice ?? 0) * 100) / 100,
        })
      );
    }
    await batch.commit();

    await updateDoc(doc(db, 'purchase_requests', pr.id), {
      poId: id,
      updatedAt: serverTimestamp(),
    });

    const startDate = pr.approvedAt || orderDate;
    const duration = countBusinessDays(startDate, orderDate);
    const delay = Math.max(0, duration - slaPoDays);

    await recordProcessStage(actor.uid, {
      entityType: 'PO',
      entityId: id,
      refNumber: poNumber,
      prId: pr.id,
      stage: 'PO',
      departmentId: pr.departmentId,
      departmentName: pr.departmentName,
      assigneeUid: actor.uid,
      assigneeName: actor.displayName,
      startedAt: startDate,
      endedAt: orderDate,
      durationBusinessDays: duration,
      slaBusinessDays: slaPoDays,
      delayBusinessDays: delay,
      status: delay > 0 ? 'Delayed' : 'Completed',
    });

    await logAudit(actor, 'Created Purchase Order', 'PurchaseOrder', id, `${poNumber} from ${pr.prNumber}`);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `purchase_orders/${id}`);
  }
}

export async function updatePoStatus(
  actor: UserProfile,
  po: PurchaseOrder,
  status: PurchaseOrder['status']
): Promise<void> {
  const path = `purchase_orders/${po.id}`;
  try {
    await updateDoc(doc(db, 'purchase_orders', po.id), {
      status,
      updatedAt: serverTimestamp(),
    });
    await logAudit(actor, `Updated PO status to ${status}`, 'PurchaseOrder', po.id, po.poNumber);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---- Goods Receipts ----
export async function createGoodsReceipt(
  actor: UserProfile,
  po: PurchaseOrder,
  grnNumber: string,
  receivedDate: string,
  inspectionStatus: GoodsReceipt['inspectionStatus'],
  notes: string,
  items: Array<{
    poItemId: string;
    itemName: string;
    orderedQty: number;
    receivedQty: number;
    acceptedQty: number;
    rejectedQty: number;
  }>,
  currentPoItems: LineItem[]
): Promise<string> {
  const id = toSafeId('grn');
  const totalOrderedQty = items.reduce((s, i) => s + i.orderedQty, 0);
  const totalReceivedQty = items.reduce((s, i) => s + i.receivedQty, 0);
  const totalAcceptedQty = items.reduce((s, i) => s + i.acceptedQty, 0);
  const totalRejectedQty = items.reduce((s, i) => s + i.rejectedQty, 0);

  try {
    await setDoc(
      doc(db, 'goods_receipts', id),
      stripUndefined({
        grnNumber,
        poId: po.id,
        poNumber: po.poNumber,
        vendorId: po.vendorId,
        vendorName: po.vendorName,
        departmentId: po.departmentId,
        receivedDate,
        totalOrderedQty,
        totalReceivedQty,
        totalAcceptedQty,
        totalRejectedQty,
        inspectionStatus,
        notes,
        createdByUid: actor.uid,
        createdAt: serverTimestamp(),
      })
    );

    const batch = writeBatch(db);
    let allReceived = true;
    for (const it of items) {
      batch.set(doc(db, 'goods_receipts', id, 'items', toSafeId('grni')), {
        poItemId: it.poItemId,
        itemName: it.itemName,
        orderedQty: it.orderedQty,
        receivedQty: it.receivedQty,
        acceptedQty: it.acceptedQty,
        rejectedQty: it.rejectedQty,
      });

      const poItem = currentPoItems.find((p) => p.id === it.poItemId);
      if (poItem && poItem.id) {
        const newReceived = Number(poItem.receivedQty ?? 0) + it.receivedQty;
        const newAccepted = Number(poItem.acceptedQty ?? 0) + it.acceptedQty;
        const newRejected = Number(poItem.rejectedQty ?? 0) + it.rejectedQty;
        if (newAccepted < Number(poItem.orderedQty ?? 0)) allReceived = false;
        batch.update(doc(db, 'purchase_orders', po.id, 'items', poItem.id), {
          receivedQty: newReceived,
          acceptedQty: newAccepted,
          rejectedQty: newRejected,
        });
      }
    }
    await batch.commit();

    const nextPoStatus: PurchaseOrder['status'] = allReceived ? 'Received' : 'Partially Received';
    await updateDoc(doc(db, 'purchase_orders', po.id), {
      status: nextPoStatus,
      updatedAt: serverTimestamp(),
    });

    const delay =
      receivedDate > po.expectedDeliveryDate
        ? countBusinessDays(po.expectedDeliveryDate, receivedDate)
        : 0;

    await recordProcessStage(actor.uid, {
      entityType: 'GRN',
      entityId: id,
      refNumber: grnNumber,
      prId: po.prId,
      stage: 'Goods Receipt',
      departmentId: po.departmentId,
      departmentName: po.departmentName,
      assigneeUid: actor.uid,
      assigneeName: actor.displayName,
      startedAt: po.orderDate,
      endedAt: receivedDate,
      durationBusinessDays: countBusinessDays(po.orderDate, receivedDate),
      delayBusinessDays: delay,
      status: delay > 0 ? 'Delayed' : 'Completed',
    });

    await logAudit(actor, 'Recorded Goods Receipt', 'GoodsReceipt', id, `${grnNumber} for ${po.poNumber}`);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `goods_receipts/${id}`);
  }
}

// ---- Invoices ----
export async function createInvoiceRecord(
  actor: UserProfile,
  data: Omit<Invoice, 'id' | 'createdByUid' | 'createdAt' | 'updatedAt'>,
  items: LineItem[],
  prId: string | undefined,
  slaInvoiceDays: number
): Promise<string> {
  const id = toSafeId('inv');
  try {
    await setDoc(
      doc(db, 'invoices', id),
      stripUndefined({
        ...data,
        createdByUid: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    const batch = writeBatch(db);
    for (const it of items) {
      batch.set(
        doc(db, 'invoices', id, 'items', toSafeId('invi')),
        stripUndefined({
          poItemId: it.poItemId,
          itemName: it.itemName,
          quantity: Number(it.quantity ?? 0),
          unitPrice: Number(it.unitPrice ?? 0),
          lineTotal: Math.round(Number(it.quantity ?? 0) * Number(it.unitPrice ?? 0) * 100) / 100,
        })
      );
    }
    await batch.commit();

    const today = new Date().toISOString().slice(0, 10);
    const delay = Math.max(0, countBusinessDays(data.invoiceDate, today) - slaInvoiceDays);

    await recordProcessStage(actor.uid, {
      entityType: 'Invoice',
      entityId: id,
      refNumber: data.invoiceNumber,
      prId,
      stage: 'Invoice Verification',
      departmentId: data.departmentId,
      departmentName: data.departmentName,
      assigneeUid: actor.uid,
      assigneeName: actor.displayName,
      startedAt: data.invoiceDate,
      slaBusinessDays: slaInvoiceDays,
      delayBusinessDays: delay,
      status:
        data.verificationStatus === 'Mismatch'
          ? 'Failed'
          : delay > 0
          ? 'Delayed'
          : 'Current',
    });

    await logAudit(
      actor,
      `Created Invoice (${data.verificationStatus})`,
      'Invoice',
      id,
      data.invoiceNumber
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `invoices/${id}`);
  }
}

export async function updateInvoiceVerification(
  actor: UserProfile,
  inv: Invoice,
  status: 'Verified' | 'Rejected'
): Promise<void> {
  if (
    status === 'Verified' &&
    (inv.duplicateFlag || inv.missingGrnFlag || inv.verificationStatus === 'Mismatch')
  ) {
    throw new Error('Mismatched, duplicate, or missing-GRN invoices cannot be verified automatically.');
  }
  const path = `invoices/${inv.id}`;
  try {
    await updateDoc(
      doc(db, 'invoices', inv.id),
      stripUndefined({
        verificationStatus: status,
        verifiedByUid: actor.uid,
        verifiedAt: new Date().toISOString().slice(0, 10),
        updatedAt: serverTimestamp(),
      })
    );
    await logAudit(actor, `${status} invoice`, 'Invoice', inv.id, inv.invoiceNumber);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---- Payments (record only, no banking integration) ----
export async function recordPayment(
  actor: UserProfile,
  inv: Invoice,
  data: Omit<Payment, 'id' | 'invoiceId' | 'invoiceNumber' | 'vendorId' | 'vendorName' | 'currency' | 'createdByUid' | 'createdAt'>
): Promise<string> {
  const id = toSafeId('pay');
  try {
    await setDoc(
      doc(db, 'payments', id),
      stripUndefined({
        ...data,
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        vendorId: inv.vendorId,
        vendorName: inv.vendorName,
        currency: inv.currency,
        createdByUid: actor.uid,
        createdAt: serverTimestamp(),
      })
    );

    await updateDoc(doc(db, 'invoices', inv.id), {
      paymentStatus: data.status,
      updatedAt: serverTimestamp(),
    });

    if (data.status === 'Paid') {
      const poRef = doc(db, 'purchase_orders', inv.poId);
      const poSnap = await getDoc(poRef);
      if (poSnap.exists() && poSnap.data().status === 'Received') {
        await updateDoc(poRef, {
          status: 'Completed',
          updatedAt: serverTimestamp(),
        });
      }
    }

    const delay =
      data.paymentDate > inv.dueDate ? countBusinessDays(inv.dueDate, data.paymentDate) : 0;

    await recordProcessStage(actor.uid, {
      entityType: 'Payment',
      entityId: id,
      refNumber: data.paymentRef,
      stage: 'Payment',
      departmentId: inv.departmentId,
      departmentName: inv.departmentName,
      assigneeUid: actor.uid,
      assigneeName: actor.displayName,
      startedAt: inv.invoiceDate,
      endedAt: data.paymentDate,
      durationBusinessDays: countBusinessDays(inv.invoiceDate, data.paymentDate),
      delayBusinessDays: delay,
      status: data.status === 'Failed' ? 'Failed' : delay > 0 ? 'Delayed' : data.status === 'Paid' ? 'Completed' : 'Current',
    });

    await logAudit(actor, `Recorded payment (${data.status})`, 'Payment', id, `${data.paymentRef} for ${inv.invoiceNumber}`);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `payments/${id}`);
  }
}

// ---- Knowledge Base Documents & Chunks ----
export async function listDocumentsForUser(user: UserProfile): Promise<DocumentRecord[]> {
  const path = 'documents';
  try {
    const q =
      user.role === 'Admin'
        ? query(collection(db, path), limit(MAX_LIST))
        : query(collection(db, path), where('allowedRoles', 'array-contains', user.role), limit(MAX_LIST));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DocumentRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listChunksForUser(user: UserProfile): Promise<DocumentChunk[]> {
  const path = 'document_chunks';
  try {
    const q =
      user.role === 'Admin'
        ? query(collection(db, path), limit(400))
        : query(collection(db, path), where('allowedRoles', 'array-contains', user.role), limit(400));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DocumentChunk, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function verifyKnowledgeBaseIndex(
  user: UserProfile,
  documents: DocumentRecord[]
): Promise<KnowledgeBaseIndexDiagnostic[]> {
  const chunks = await listChunksForUser(user);
  const byDoc = new Map<string, DocumentChunk[]>();
  for (const ch of chunks) {
    const list = byDoc.get(ch.docId) ?? [];
    list.push(ch);
    byDoc.set(ch.docId, list);
  }

  return documents.map((d) => {
    const docChunks = byDoc.get(d.id) ?? [];
    const embeddedChunks = docChunks.filter(
      (c) => Array.isArray(c.embedding) && c.embedding.length > 0
    ).length;
    const dimSet = new Set<number>();
    const modelSet = new Set<string>();
    for (const c of docChunks) {
      if (Array.isArray(c.embedding) && c.embedding.length > 0) {
        dimSet.add(c.embedding.length);
      }
      if (c.embeddingModel) {
        modelSet.add(c.embeddingModel);
      }
    }
    const embeddingDimensions = Array.from(dimSet).sort((a, b) => a - b);
    const embeddingModels = Array.from(modelSet);

    let health: KnowledgeBaseIndexDiagnostic['health'] = 'Healthy';
    let note = 'All chunks and embeddings verified.';

    if (d.status === 'Failed') {
      health = 'Failed';
      note = d.errorMessage || 'Document ingestion failed.';
    } else if (docChunks.length < d.chunkCount) {
      health = 'Missing Chunks';
      note = `Found ${docChunks.length} of ${d.chunkCount} expected chunk(s) in index.`;
    } else if (embeddedChunks < docChunks.length) {
      health = 'Missing Embeddings';
      note = `${docChunks.length - embeddedChunks} chunk(s) are missing embedding vectors.`;
    } else if (embeddingDimensions.length > 1) {
      health = 'Dimension Mismatch';
      note = `Inconsistent vector dimensions detected: ${embeddingDimensions.join(', ')}.`;
    } else if (d.chunkCount === 0) {
      health = 'Missing Chunks';
      note = 'No chunks recorded for this document.';
    }

    return {
      docId: d.id,
      documentName: d.name,
      category: d.category,
      docStatus: d.status,
      allowedRoles: d.allowedRoles,
      expectedChunks: d.chunkCount,
      actualChunks: docChunks.length,
      embeddedChunks,
      embeddingDimensions,
      embeddingModels,
      health,
      note,
    };
  });
}

export async function createDocumentWithChunks(
  actor: UserProfile,
  meta: {
    name: string;
    category: string;
    fileType: 'PDF' | 'DOCX' | 'TXT';
    sizeBytes: number;
    allowedRoles: UserRole[];
    embeddingModel: string;
  },
  chunks: Array<{ pageNumber: number; chunkIndex: number; text: string; embedding: number[] }>
): Promise<string> {
  const docId = toSafeId('doc');
  try {
    await setDoc(doc(db, 'documents', docId), {
      name: meta.name.slice(0, 200),
      category: meta.category.slice(0, 80),
      fileType: meta.fileType,
      sizeBytes: Math.round(meta.sizeBytes),
      allowedRoles: meta.allowedRoles,
      status: 'Indexed',
      chunkCount: chunks.length,
      uploadedByUid: actor.uid,
      uploadedByName: actor.displayName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Write chunks in batches of 40
    const batchSize = 40;
    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = writeBatch(db);
      for (const ch of chunks.slice(i, i + batchSize)) {
        const chunkId = toSafeId('chk');
        batch.set(doc(db, 'document_chunks', chunkId), {
          docId,
          documentName: meta.name.slice(0, 200),
          category: meta.category.slice(0, 80),
          pageNumber: ch.pageNumber,
          chunkIndex: ch.chunkIndex,
          text: ch.text.slice(0, 4000),
          embedding: ch.embedding,
          embeddingModel: meta.embeddingModel,
          allowedRoles: meta.allowedRoles,
          uploadedByUid: actor.uid,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }

    await logAudit(actor, 'Indexed knowledge base document', 'Document', docId, `${meta.name} (${chunks.length} chunks)`);
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `documents/${docId}`);
  }
}

export async function recordFailedDocument(
  actor: UserProfile,
  name: string,
  category: string,
  fileType: 'PDF' | 'DOCX' | 'TXT',
  sizeBytes: number,
  allowedRoles: UserRole[],
  errorMessage: string
): Promise<void> {
  const docId = toSafeId('doc');
  try {
    await setDoc(doc(db, 'documents', docId), {
      name: name.slice(0, 200),
      category: category.slice(0, 80),
      fileType,
      sizeBytes: Math.round(sizeBytes),
      allowedRoles,
      status: 'Failed',
      chunkCount: 0,
      errorMessage: errorMessage.slice(0, 600),
      uploadedByUid: actor.uid,
      uploadedByName: actor.displayName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Could not log failed document:', err);
  }
}

export async function deleteDocumentAndChunks(actor: UserProfile, docRec: DocumentRecord): Promise<void> {
  try {
    const chunksSnap = await getDocs(
      query(collection(db, 'document_chunks'), where('docId', '==', docRec.id), limit(500))
    );
    const batch = writeBatch(db);
    for (const d of chunksSnap.docs) batch.delete(d.ref);
    batch.delete(doc(db, 'documents', docRec.id));
    await batch.commit();
    await logAudit(actor, 'Deleted document and vectors', 'Document', docRec.id, docRec.name);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `documents/${docRec.id}`);
  }
}

// ---- Chat Sessions & Messages ----
export async function listChatSessions(uid: string): Promise<ChatSession[]> {
  const path = 'chat_sessions';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('userUid', '==', uid), limit(50))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatSession, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createChatSession(uid: string, title: string): Promise<ChatSession> {
  const id = toSafeId('chat');
  try {
    await setDoc(doc(db, 'chat_sessions', id), {
      userUid: uid,
      title: title.slice(0, 160),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, userUid: uid, title };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `chat_sessions/${id}`);
  }
}

export async function listChatMessages(sessionId: string): Promise<ChatMessage[]> {
  const path = `chat_sessions/${sessionId}/messages`;
  try {
    const snap = await getDocs(query(collection(db, 'chat_sessions', sessionId, 'messages'), limit(200)));
    const seen = new Set<string>();
    const msgs: ChatMessage[] = [];
    for (const d of snap.docs) {
      if (seen.has(d.id)) continue;
      seen.add(d.id);
      msgs.push({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) });
    }
    return msgs.sort((a, b) => {
      const sa = typeof a.createdAt === 'object' && a.createdAt && 'seconds' in a.createdAt ? (a.createdAt.seconds ?? 0) : 0;
      const sb = typeof b.createdAt === 'object' && b.createdAt && 'seconds' in b.createdAt ? (b.createdAt.seconds ?? 0) : 0;
      if (sa !== sb) return sa - sb;
      const na = typeof a.createdAt === 'object' && a.createdAt && 'nanoseconds' in a.createdAt ? (a.createdAt.nanoseconds ?? 0) : 0;
      const nb = typeof b.createdAt === 'object' && b.createdAt && 'nanoseconds' in b.createdAt ? (b.createdAt.nanoseconds ?? 0) : 0;
      if (na !== nb) return na - nb;
      if (a.role !== b.role) return a.role === 'user' ? -1 : 1;
      return a.id.localeCompare(b.id);
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function appendChatMessage(
  sessionId: string,
  uid: string,
  msg: Omit<ChatMessage, 'id' | 'sessionId' | 'userUid' | 'createdAt'>
): Promise<string> {
  const id = toSafeId('msg');
  try {
    const cleanMsg = JSON.parse(JSON.stringify(stripUndefined(msg as Record<string, unknown>))) as Record<string, unknown>;
    await setDoc(
      doc(db, 'chat_sessions', sessionId, 'messages', id),
      {
        ...cleanMsg,
        sessionId,
        userUid: uid,
        createdAt: serverTimestamp(),
      }
    );
    await updateDoc(doc(db, 'chat_sessions', sessionId), {
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `chat_sessions/${sessionId}/messages/${id}`);
  }
}

export async function deleteChatSession(sessionId: string): Promise<void> {
  try {
    const msgs = await getDocs(query(collection(db, 'chat_sessions', sessionId, 'messages'), limit(200)));
    const batch = writeBatch(db);
    for (const d of msgs.docs) batch.delete(d.ref);
    batch.delete(doc(db, 'chat_sessions', sessionId));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `chat_sessions/${sessionId}`);
  }
}

// ---- AI Insights ----
export async function saveAiInsights(
  actor: UserProfile,
  insights: Array<Omit<AiInsight, 'id' | 'createdByUid' | 'createdAt' | 'status'>>
): Promise<void> {
  const batch = writeBatch(db);
  for (const ins of insights) {
    const id = toSafeId('ins');
    batch.set(
      doc(db, 'ai_insights', id),
      stripUndefined({
        ...ins,
        status: 'Open',
        createdByUid: actor.uid,
        createdAt: serverTimestamp(),
      })
    );
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'ai_insights');
  }
}

export async function updateInsightStatus(
  actor: UserProfile,
  insightId: string,
  status: AiInsight['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'ai_insights', insightId), { status });
    await logAudit(actor, `Marked AI insight ${status}`, 'AiInsight', insightId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `ai_insights/${insightId}`);
  }
}

export async function getCurrentUserIdToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Not authenticated');
  return user.getIdToken();
}
