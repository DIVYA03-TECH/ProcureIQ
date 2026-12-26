import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  listApprovals,
  listCollection,
  listDocumentsForUser,
  listPurchaseRequests,
  listUsers,
  loadSettings,
} from '../services/erpService.ts';
import type {
  AiInsight,
  ApprovalRecord,
  ApprovalRule,
  AuditLog,
  Department,
  DocumentRecord,
  Employee,
  GoodsReceipt,
  Invoice,
  Payment,
  ProcessLog,
  Product,
  PurchaseOrder,
  PurchaseRequest,
  SlaRule,
  UserProfile,
  Vendor,
} from '../types/erp.ts';
import { useAuth } from './AuthContext.tsx';

interface ErpDataContextValue {
  loading: boolean;
  error: string | null;
  departments: Department[];
  employees: Employee[];
  vendors: Vendor[];
  products: Product[];
  users: UserProfile[];
  approvalRules: ApprovalRule[];
  slaRules: SlaRule[];
  purchaseRequests: PurchaseRequest[];
  approvals: ApprovalRecord[];
  purchaseOrders: PurchaseOrder[];
  goodsReceipts: GoodsReceipt[];
  invoices: Invoice[];
  payments: Payment[];
  processLogs: ProcessLog[];
  documents: DocumentRecord[];
  aiInsights: AiInsight[];
  auditLogs: AuditLog[];
  refreshAll: () => Promise<void>;
}

const ErpDataContext = createContext<ErpDataContextValue | null>(null);

export function ErpDataProvider({ children }: { children: React.ReactNode }) {
  const { profile, firebaseUser, emailVerified, authReady, refreshSettings } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [approvalRules, setApprovalRules] = useState<ApprovalRule[]>([]);
  const [slaRules, setSlaRules] = useState<SlaRule[]>([]);
  const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequest[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRecord[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [goodsReceipts, setGoodsReceipts] = useState<GoodsReceipt[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [processLogs, setProcessLogs] = useState<ProcessLog[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [aiInsights, setAiInsights] = useState<AiInsight[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const safeFetch = async <T,>(fn: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await fn();
    } catch (err) {
      console.warn('Collection load skipped or denied:', err);
      return fallback;
    }
  };

  const refreshAll = useCallback(async () => {
    if (!profile || profile.status !== 'Active' || (firebaseUser && !emailVerified)) return;
    setLoading(true);
    setError(null);
    const isAdmin = profile.role === 'Admin';
    const isEmployee = profile.role === 'Employee';
    const isFinanceOrMgrOrAdmin = ['Admin', 'Manager', 'Finance Officer'].includes(profile.role);

    try {
      await Promise.all([refreshSettings(), loadSettings()]);
      const [
        depts,
        emps,
        vends,
        prods,
        usrs,
        arules,
        srules,
        prs,
        aprs,
        pos,
        grns,
        invs,
        pays,
        plogs,
        docs,
        insights,
        auds,
      ] = await Promise.all([
        safeFetch(() => listCollection<Department>('departments'), []),
        !isEmployee ? safeFetch(() => listCollection<Employee>('employees'), []) : Promise.resolve([]),
        safeFetch(() => listCollection<Vendor>('vendors'), []),
        safeFetch(() => listCollection<Product>('products'), []),
        isAdmin ? safeFetch(() => listUsers(), []) : Promise.resolve([]),
        safeFetch(() => listCollection<ApprovalRule>('approval_rules'), []),
        safeFetch(() => listCollection<SlaRule>('sla_rules'), []),
        safeFetch(() => listPurchaseRequests(profile), []),
        safeFetch(() => listApprovals(profile), []),
        !isEmployee ? safeFetch(() => listCollection<PurchaseOrder>('purchase_orders'), []) : Promise.resolve([]),
        !isEmployee ? safeFetch(() => listCollection<GoodsReceipt>('goods_receipts'), []) : Promise.resolve([]),
        !isEmployee ? safeFetch(() => listCollection<Invoice>('invoices'), []) : Promise.resolve([]),
        isFinanceOrMgrOrAdmin ? safeFetch(() => listCollection<Payment>('payments'), []) : Promise.resolve([]),
        !isEmployee ? safeFetch(() => listCollection<ProcessLog>('process_logs'), []) : Promise.resolve([]),
        safeFetch(() => listDocumentsForUser(profile), []),
        !isEmployee ? safeFetch(() => listCollection<AiInsight>('ai_insights'), []) : Promise.resolve([]),
        isAdmin ? safeFetch(() => listCollection<AuditLog>('audit_logs'), []) : Promise.resolve([]),
      ]);

      setDepartments(depts);
      setEmployees(emps);
      setVendors(vends);
      setProducts(prods);
      setUsers(usrs);
      setApprovalRules(arules);
      setSlaRules(srules);
      setPurchaseRequests(prs);
      setApprovals(aprs);
      setPurchaseOrders(pos);
      setGoodsReceipts(grns);
      setInvoices(invs);
      setPayments(pays);
      setProcessLogs(plogs);
      setDocuments(docs);
      setAiInsights(insights);
      setAuditLogs(auds);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workspace data.');
    } finally {
      setLoading(false);
    }
  }, [profile, firebaseUser, emailVerified, refreshSettings]);

  useEffect(() => {
    const canLoad =
      authReady &&
      Boolean(profile) &&
      profile?.status === 'Active' &&
      (!firebaseUser || emailVerified);
    if (canLoad) {
      void refreshAll();
    } else if (authReady) {
      setDepartments([]);
      setEmployees([]);
      setVendors([]);
      setProducts([]);
      setUsers([]);
      setApprovalRules([]);
      setSlaRules([]);
      setPurchaseRequests([]);
      setApprovals([]);
      setPurchaseOrders([]);
      setGoodsReceipts([]);
      setInvoices([]);
      setPayments([]);
      setProcessLogs([]);
      setDocuments([]);
      setAiInsights([]);
      setAuditLogs([]);
    }
  }, [authReady, profile, firebaseUser, emailVerified, refreshAll]);

  return (
    <ErpDataContext.Provider
      value={{
        loading,
        error,
        departments,
        employees,
        vendors,
        products,
        users,
        approvalRules,
        slaRules,
        purchaseRequests,
        approvals,
        purchaseOrders,
        goodsReceipts,
        invoices,
        payments,
        processLogs,
        documents,
        aiInsights,
        auditLogs,
        refreshAll,
      }}
    >
      {children}
    </ErpDataContext.Provider>
  );
}

export function useErpData(): ErpDataContextValue {
  const ctx = useContext(ErpDataContext);
  if (!ctx) throw new Error('useErpData must be used inside ErpDataProvider');
  return ctx;
}
