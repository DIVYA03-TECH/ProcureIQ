import type {
  CurrencyCode,
  GoodsReceipt,
  Invoice,
  LineItem,
  OrgSettings,
  TimestampLike,
  UserRole,
} from '../types/erp.ts';

export const DEFAULT_SETTINGS: Omit<OrgSettings, 'updatedAt'> = {
  id: 'p2p_defaults',
  organizationName: 'ProcureIQ Organization',
  currency: 'INR',
  tier1MaxAmount: 50000,
  tier2MaxAmount: 500000,
  slaApprovalDays: 2,
  slaPoCreationDays: 2,
  slaInvoiceVerificationDays: 3,
  businessDaysLabel: 'Monday to Friday',
};

export const ALL_ROLES: UserRole[] = [
  'Admin',
  'Manager',
  'Procurement Officer',
  'Finance Officer',
  'Employee',
];

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(safe);
  } catch {
    return `${currency} ${safe.toLocaleString('en-IN')}`;
  }
}

export function formatCompactCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const symbol = currency === 'INR' ? '₹' : currency === 'EUR' ? '€' : '$';
  if (currency === 'INR') {
    if (safe >= 10000000) return `${symbol}${(safe / 10000000).toFixed(2)} Cr`;
    if (safe >= 100000) return `${symbol}${(safe / 100000).toFixed(2)} L`;
    if (safe >= 1000) return `${symbol}${(safe / 1000).toFixed(1)}K`;
  } else {
    if (safe >= 1000000) return `${symbol}${(safe / 1000000).toFixed(2)}M`;
    if (safe >= 1000) return `${symbol}${(safe / 1000).toFixed(1)}K`;
  }
  return `${symbol}${safe.toFixed(0)}`;
}

export function toIsoDate(value?: TimestampLike | string | null): string {
  if (!value) return '';
  if (typeof value === 'string') return value.slice(0, 10);
  if (typeof value.toDate === 'function') return value.toDate().toISOString().slice(0, 10);
  if (typeof value.seconds === 'number') return new Date(value.seconds * 1000).toISOString().slice(0, 10);
  return '';
}

export function formatDisplayDate(value?: TimestampLike | string | null): string {
  const iso = toIsoDate(value);
  if (!iso) return '—';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function toSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function generateDocNumber(prefix: string, existingCount: number): string {
  const year = new Date().getFullYear();
  const seq = String(existingCount + 1).padStart(4, '0');
  return `${prefix}-${year}-${seq}`;
}

/**
 * Counts business days (Monday-Friday) between two ISO date strings.
 */
export function countBusinessDays(startIso: string, endIso: string): number {
  const start = new Date(`${startIso.slice(0, 10)}T00:00:00`);
  const end = new Date(`${endIso.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  if (end < start) return 0;
  let days = 0;
  const cursor = new Date(start);
  cursor.setDate(cursor.getDate() + 1);
  while (cursor <= end) {
    const dow = cursor.getDay();
    if (dow !== 0 && dow !== 6) days++;
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

/**
 * Computes the required approval chain based on INR amount & configured thresholds.
 */
export function computeApprovalSequence(
  amount: number,
  settings: OrgSettings
): UserRole[] {
  if (amount <= settings.tier1MaxAmount) {
    return ['Manager'];
  }
  if (amount <= settings.tier2MaxAmount) {
    return ['Manager', 'Finance Officer'];
  }
  return ['Manager', 'Finance Officer', 'Admin'];
}

export interface ThreeWayMatchResult {
  verificationStatus: 'Matched' | 'Mismatch';
  duplicateFlag: boolean;
  missingGrnFlag: boolean;
  flags: string[];
}

/**
 * Three-way matching rule engine:
 * 1. Invoice unit price must equal PO unit price for every line item.
 * 2. Total invoiced quantity must not exceed total accepted GRN quantity.
 * 3. Flag missing goods receipts.
 * 4. Flag duplicate invoice numbers from the same vendor.
 */
export function evaluateThreeWayMatch(params: {
  invoiceNumber: string;
  vendorId: string;
  poId: string;
  invoiceItems: LineItem[];
  poItems: LineItem[];
  relatedGrns: GoodsReceipt[];
  existingInvoices: Invoice[];
  priorInvoicedQtyByPoItem: Record<string, number>;
}): ThreeWayMatchResult {
  const flags: string[] = [];

  const duplicateFlag = params.existingInvoices.some(
    (inv) =>
      inv.vendorId === params.vendorId &&
      inv.invoiceNumber.trim().toLowerCase() === params.invoiceNumber.trim().toLowerCase()
  );
  if (duplicateFlag) {
    flags.push(`Duplicate invoice number "${params.invoiceNumber}" already exists for this vendor.`);
  }

  const missingGrnFlag =
    params.relatedGrns.length === 0 ||
    params.relatedGrns.every((g) => (g.totalAcceptedQty ?? 0) === 0);
  if (missingGrnFlag) {
    flags.push('Missing accepted Goods Receipt Note (GRN) for this Purchase Order.');
  }

  for (const invItem of params.invoiceItems) {
    const poItem = params.poItems.find((p) => p.id === invItem.poItemId);
    if (!poItem) {
      flags.push(`Invoice line "${invItem.itemName}" does not match any PO line item.`);
      continue;
    }

    const invPrice = Number(invItem.unitPrice ?? 0);
    const poPrice = Number(poItem.unitPrice ?? 0);
    if (Math.abs(invPrice - poPrice) > 0.01) {
      flags.push(
        `Price mismatch on "${invItem.itemName}": Invoice ${invPrice.toFixed(2)} vs PO ${poPrice.toFixed(2)}.`
      );
    }

    const priorQty = params.priorInvoicedQtyByPoItem[poItem.id ?? ''] ?? 0;
    const totalInvoicedQty = priorQty + Number(invItem.quantity ?? 0);
    const acceptedQty = Number(poItem.acceptedQty ?? 0);
    if (totalInvoicedQty > acceptedQty + 0.0001) {
      flags.push(
        `Quantity mismatch on "${invItem.itemName}": Total invoiced (${totalInvoicedQty}) exceeds accepted GRN qty (${acceptedQty}).`
      );
    }
  }

  return {
    verificationStatus: flags.length === 0 ? 'Matched' : 'Mismatch',
    duplicateFlag,
    missingGrnFlag,
    flags,
  };
}

export function roleCanAccessNav(role: UserRole, nav: string): boolean {
  if (nav === 'help') return true;
  if (role === 'Admin') return true;
  if (role === 'Employee') {
    return ['dashboard', 'purchase-requests', 'copilot', 'kb-documents'].includes(nav);
  }
  if (role === 'Manager') {
    return ![
      'settings-users',
      'settings-departments',
      'settings-employees',
      'settings-products',
      'settings-rules',
      'settings-imports',
      'settings-audit',
      'kb-upload',
    ].includes(nav);
  }
  if (role === 'Procurement Officer') {
    return ![
      'payments',
      'settings-users',
      'settings-departments',
      'settings-employees',
      'settings-products',
      'settings-rules',
      'settings-imports',
      'settings-audit',
      'kb-upload',
    ].includes(nav);
  }
  if (role === 'Finance Officer') {
    return ![
      'settings-users',
      'settings-departments',
      'settings-employees',
      'settings-products',
      'settings-rules',
      'settings-imports',
      'settings-audit',
      'kb-upload',
    ].includes(nav);
  }
  return false;
}

export function getMonthKey(isoDate: string): string {
  if (!isoDate || isoDate.length < 7) return 'Unknown';
  const d = new Date(`${isoDate.slice(0, 7)}-01T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate.slice(0, 7);
  return d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
}

export function isOverdue(dateStr: string | undefined, excluded: boolean): boolean {
  if (excluded || !dateStr) return false;
  const today = new Date().toISOString().slice(0, 10);
  return dateStr.slice(0, 10) < today;
}
