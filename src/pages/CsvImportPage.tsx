import React, { useState } from 'react';
import Papa from 'papaparse';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { FormField, FormSection, formInputClass } from '../components/FormSection.tsx';
import { PageLayout } from '../components/PageLayout.tsx';
import { StatTile } from '../components/StatTile.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useErpData } from '../contexts/ErpDataContext.tsx';
import { useToast } from '../contexts/ToastContext.tsx';
import {
  saveDepartment,
  saveEmployee,
  saveProduct,
  saveVendor,
} from '../services/erpService.ts';

type ImportEntity = 'departments' | 'employees' | 'vendors' | 'products';

const TEMPLATES: Record<ImportEntity, string[]> = {
  departments: ['code', 'name', 'costCenter', 'headEmail', 'status'],
  employees: ['employeeCode', 'name', 'email', 'departmentCode', 'designation', 'status'],
  vendors: ['vendorCode', 'name', 'contactName', 'email', 'phone', 'address', 'gstin', 'category', 'status'],
  products: ['sku', 'name', 'description', 'category', 'unit', 'estimatedUnitPrice', 'status'],
};

interface RowIssue {
  row: number;
  message: string;
}

export function CsvImportPage() {
  const { profile } = useAuth();
  const { departments, refreshAll } = useErpData();
  const { toast } = useToast();
  const [entity, setEntity] = useState<ImportEntity>('departments');
  const [dragging, setDragging] = useState(false);
  const [parsedRows, setParsedRows] = useState<Array<Record<string, string>>>([]);
  const [errors, setErrors] = useState<RowIssue[]>([]);
  const [importing, setImporting] = useState(false);
  const [importedCount, setImportedCount] = useState<number | null>(null);

  const downloadTemplate = () => {
    const header = TEMPLATES[entity].join(',') + '\n';
    const blob = new Blob([header], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${entity}_template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const validateRows = (rows: Array<Record<string, string>>, target: ImportEntity): RowIssue[] => {
    const issues: RowIssue[] = [];
    rows.forEach((r, idx) => {
      const rowNum = idx + 2;
      if (target === 'departments') {
        if (!r.code?.trim()) issues.push({ row: rowNum, message: 'Missing required column "code".' });
        if (!r.name?.trim()) issues.push({ row: rowNum, message: 'Missing required column "name".' });
      } else if (target === 'employees') {
        if (!r.employeeCode?.trim()) issues.push({ row: rowNum, message: 'Missing "employeeCode".' });
        if (!r.name?.trim()) issues.push({ row: rowNum, message: 'Missing "name".' });
        if (!r.email?.trim() || !r.email.includes('@'))
          issues.push({ row: rowNum, message: 'Invalid or missing "email".' });
        const match = departments.find(
          (d) => d.code.toLowerCase() === (r.departmentCode || '').trim().toLowerCase()
        );
        if (!match)
          issues.push({ row: rowNum, message: `Department code "${r.departmentCode || ''}" not found.` });
      } else if (target === 'vendors') {
        if (!r.vendorCode?.trim()) issues.push({ row: rowNum, message: 'Missing "vendorCode".' });
        if (!r.name?.trim()) issues.push({ row: rowNum, message: 'Missing "name".' });
      } else if (target === 'products') {
        if (!r.sku?.trim()) issues.push({ row: rowNum, message: 'Missing "sku".' });
        if (!r.name?.trim()) issues.push({ row: rowNum, message: 'Missing "name".' });
        if (!r.unit?.trim()) issues.push({ row: rowNum, message: 'Missing "unit".' });
        const price = Number(r.estimatedUnitPrice);
        if (!Number.isFinite(price) || price < 0)
          issues.push({ row: rowNum, message: 'Invalid "estimatedUnitPrice".' });
      }
    });
    return issues;
  };

  const parseFile = (file: File) => {
    setImportedCount(null);
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const rows = res.data || [];
        setParsedRows(rows);
        setErrors(validateRows(rows, entity));
      },
      error: (err) => {
        toast.error(`CSV parse failed: ${err.message}`);
      },
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) parseFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) parseFile(file);
  };

  const handleCommit = async () => {
    if (!profile || parsedRows.length === 0) return;
    const errorRows = new Set(errors.map((e) => e.row));
    const validRows = parsedRows.filter((_, idx) => !errorRows.has(idx + 2));
    if (validRows.length === 0) {
      toast.error('No valid rows available to import.');
      return;
    }

    setImporting(true);
    let success = 0;
    try {
      for (const r of validRows) {
        if (entity === 'departments') {
          await saveDepartment(profile, {
            code: r.code.trim(),
            name: r.name.trim(),
            costCenter: r.costCenter?.trim() || '',
            headEmail: r.headEmail?.trim() || '',
            status: r.status?.trim() === 'Inactive' ? 'Inactive' : 'Active',
          });
        } else if (entity === 'employees') {
          const dept = departments.find(
            (d) => d.code.toLowerCase() === r.departmentCode.trim().toLowerCase()
          );
          if (!dept) continue;
          await saveEmployee(profile, {
            employeeCode: r.employeeCode.trim(),
            name: r.name.trim(),
            email: r.email.trim(),
            departmentId: dept.id,
            departmentName: dept.name,
            designation: r.designation?.trim() || '',
            status: r.status?.trim() === 'Inactive' ? 'Inactive' : 'Active',
          });
        } else if (entity === 'vendors') {
          await saveVendor(profile, {
            vendorCode: r.vendorCode.trim(),
            name: r.name.trim(),
            contactName: r.contactName?.trim() || '',
            email: r.email?.trim() || '',
            phone: r.phone?.trim() || '',
            address: r.address?.trim() || '',
            gstin: r.gstin?.trim().toUpperCase() || '',
            category: r.category?.trim() || '',
            status:
              r.status?.trim() === 'Blocked'
                ? 'Blocked'
                : r.status?.trim() === 'Inactive'
                ? 'Inactive'
                : 'Active',
          });
        } else if (entity === 'products') {
          await saveProduct(profile, {
            sku: r.sku.trim(),
            name: r.name.trim(),
            description: r.description?.trim() || '',
            category: r.category?.trim() || '',
            unit: r.unit.trim(),
            estimatedUnitPrice: Number(r.estimatedUnitPrice),
            status: r.status?.trim() === 'Inactive' ? 'Inactive' : 'Active',
          });
        }
        success++;
      }
      await refreshAll();
      setImportedCount(success);
      toast.success(`Imported ${success} ${entity} record(s).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  const validRowCount = parsedRows.length - new Set(errors.map((e) => e.row)).size;

  return (
    <PageLayout
      hero={{
        title: 'CSV Import',
        description:
          'Bulk validate and import Departments, Employees, Vendors, or Products from CSV files.',
        illustration: 'settings-imports',
        primaryAction: {
          label: 'Download Template',
          icon: Download,
          onClick: downloadTemplate,
        },
      }}
      tiles={
        <>
          <StatTile label="Selected Type" value={entity.charAt(0).toUpperCase() + entity.slice(1)} hint="Master data target" tone="teal" icon={Database} />
          <StatTile label="Parsed Rows" value={parsedRows.length} hint="Uploaded CSV" tone="teal" icon={FileSpreadsheet} />
          <StatTile label="Valid Rows" value={validRowCount} hint="Ready to import" tone="green" icon={CheckCircle2} />
          <StatTile label="Errors" value={errors.length} hint="Skipped on import" tone="red" icon={AlertTriangle} alert={errors.length > 0} />
        </>
      }
    >
      <div className="max-w-4xl space-y-5">
        <FormSection
          title="1. Choose Data Type"
          description="Select the master data collection and download its required column template."
          icon={Database}
        >
          <div className="flex flex-wrap items-end gap-3">
            <FormField label="Record Type" htmlFor="csv-entity" className="w-60">
              <select
                id="csv-entity"
                value={entity}
                onChange={(e) => {
                  setEntity(e.target.value as ImportEntity);
                  setParsedRows([]);
                  setErrors([]);
                  setImportedCount(null);
                }}
                className={formInputClass}
              >
                <option value="departments">Departments</option>
                <option value="employees">Employees</option>
                <option value="vendors">Vendors</option>
                <option value="products">Products</option>
              </select>
            </FormField>

            <button
              type="button"
              onClick={downloadTemplate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-heading bg-white border border-border-strong rounded-lg hover:bg-primary-soft transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Download CSV Template
            </button>
          </div>
        </FormSection>

        <FormSection
          title="2. Upload & Validate CSV"
          description={`Required headers: ${TEMPLATES[entity].join(', ')}`}
          icon={Upload}
        >
          <div className="space-y-4">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl py-10 px-6 cursor-pointer transition-colors ${
                dragging
                  ? 'border-primary bg-primary-soft'
                  : 'border-border-strong bg-surface-subtle hover:border-primary'
              }`}
            >
              <div className="w-11 h-11 rounded-xl bg-primary-soft text-primary flex items-center justify-center mb-3">
                <Upload className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-sm font-semibold text-heading">
                Drop a CSV file here, or click to select
              </span>
              <span className="text-xs text-muted mt-1">Rows with validation errors are reported and skipped</span>
              <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleFileChange} />
            </label>

            {parsedRows.length > 0 && (
              <div className="border-t border-border-subtle pt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    <span className="inline-flex items-center gap-1.5 text-status-green-text font-semibold tabular-nums">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      {validRowCount} valid rows
                    </span>
                    {errors.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 text-status-red-text font-semibold tabular-nums">
                        <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                        {errors.length} validation error{errors.length === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCommit()}
                    disabled={importing || validRowCount === 0}
                    className="px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg disabled:opacity-60 transition-colors"
                  >
                    {importing ? 'Importing...' : 'Import Valid Rows'}
                  </button>
                </div>

                {errors.length > 0 && (
                  <div className="border border-status-red-border rounded-xl overflow-hidden">
                    <div className="bg-status-red-bg px-4 py-2.5 text-xs font-semibold text-status-red-text">
                      Validation Error Report
                    </div>
                    <div className="divide-y divide-red-100 max-h-56 overflow-y-auto bg-white">
                      {errors.map((err, i) => (
                        <div key={i} className="px-4 py-2 text-xs text-status-red-text flex items-center gap-3">
                          <span className="font-mono font-semibold w-16 shrink-0">Row {err.row}</span>
                          <span>{err.message}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {importedCount !== null && (
                  <div className="p-3.5 rounded-xl bg-status-green-bg border border-status-green-border text-xs font-medium text-status-green-text">
                    Successfully imported {importedCount} valid record(s) into {entity}.
                  </div>
                )}
              </div>
            )}
          </div>
        </FormSection>
      </div>
    </PageLayout>
  );
}
