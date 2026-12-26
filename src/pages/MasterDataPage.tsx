import React, { useMemo, useState } from 'react';
import {
  Activity,
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  Package,
  Plus,
  ScrollText,
  ShieldCheck,
  Store,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { DataTable, type RowAction } from '../components/DataTable.tsx';
import { FormField, FormSection, formInputClass } from '../components/FormSection.tsx';
import { Modal } from '../components/Modal.tsx';
import { PageLayout } from '../components/PageLayout.tsx';
import { StatTile } from '../components/StatTile.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useErpData } from '../contexts/ErpDataContext.tsx';
import { useToast } from '../contexts/ToastContext.tsx';
import {
  deleteRecord,
  saveDepartment,
  saveEmployee,
  saveProduct,
  saveVendor,
  updateUserRoleAndDept,
} from '../services/erpService.ts';
import type {
  Department,
  Employee,
  Product,
  UserProfile,
  UserRole,
  Vendor,
} from '../types/erp.ts';
import { ALL_ROLES, formatCurrency, formatDisplayDate, toIsoDate } from '../utils/business.ts';

// ---------------- Departments ----------------
export function DepartmentsPage() {
  const { profile } = useAuth();
  const { departments, loading, refreshAll } = useErpData();
  const { toast, confirm } = useToast();
  const [activeFilter, setActiveFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    code: '',
    name: '',
    costCenter: '',
    headEmail: '',
    status: 'Active' as 'Active' | 'Inactive',
  });

  const canWrite = profile?.role === 'Admin';

  const counts = useMemo(
    () => ({
      total: departments.length,
      active: departments.filter((d) => d.status === 'Active').length,
      inactive: departments.filter((d) => d.status === 'Inactive').length,
      withHead: departments.filter((d) => Boolean(d.headEmail)).length,
    }),
    [departments]
  );

  const openNew = () => {
    setEditing(null);
    setForm({ code: '', name: '', costCenter: '', headEmail: '', status: 'Active' });
    setModalOpen(true);
  };

  const openEdit = (d: Department) => {
    setEditing(d);
    setForm({
      code: d.code,
      name: d.name,
      costCenter: d.costCenter || '',
      headEmail: d.headEmail || '',
      status: d.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!form.code.trim() || !form.name.trim()) {
      toast.error('Department code and name are required.');
      return;
    }
    setSaving(true);
    try {
      await saveDepartment(profile, form, editing?.id);
      await refreshAll();
      toast.success(editing ? 'Department updated.' : 'Department created.');
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save department.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (d: Department) => {
    if (!profile) return;
    const ok = await confirm({
      title: 'Delete department',
      message: `Remove "${d.name}" (${d.code}) from master data?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteRecord(profile, 'departments', d.id, d.name);
      await refreshAll();
      toast.success('Department deleted.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete department.');
    }
  };

  const rowActions: RowAction<Department>[] = canWrite
    ? [
        { label: 'Edit department', onClick: openEdit },
        { label: 'Delete department', destructive: true, onClick: (r) => void handleDelete(r) },
      ]
    : [];

  return (
    <PageLayout
      hero={{
        title: 'Departments',
        description:
          'Configure organizational departments and cost centers used across purchase requests and spend reporting.',
        illustration: 'settings-departments',
        primaryAction: canWrite ? { label: 'Add Department', icon: Plus, onClick: openNew } : undefined,
      }}
      tiles={
        <>
          <StatTile
            label="Total Departments"
            value={counts.total}
            hint="Configured units"
            tone="teal"
            icon={Building2}
            active={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
          />
          <StatTile
            label="Active"
            value={counts.active}
            hint="Available for PRs"
            tone="green"
            icon={CheckCircle2}
            active={activeFilter === 'Active'}
            onClick={() => setActiveFilter('Active')}
          />
          <StatTile
            label="Inactive"
            value={counts.inactive}
            hint="Disabled units"
            tone="grey"
            icon={XCircle}
            active={activeFilter === 'Inactive'}
            onClick={() => setActiveFilter('Inactive')}
          />
          <StatTile
            label="With Dept Head"
            value={counts.withHead}
            hint="Head email assigned"
            tone="teal"
            icon={UserCheck}
          />
        </>
      }
    >
      <DataTable
        rows={departments}
        loading={loading}
        searchPlaceholder="Search departments..."
        searchKeys={(r) => `${r.code} ${r.name} ${r.costCenter ?? ''} ${r.headEmail ?? ''}`}
        filterOptions={[
          { label: 'Active', value: 'Active' },
          { label: 'Inactive', value: 'Inactive' },
        ]}
        filterFn={(r, f) => r.status === f}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        emptyIllustration="settings-departments"
        emptyTitle="No departments yet"
        emptyDescription="Add your first department or import a CSV file from Settings > CSV Import."
        emptyActionLabel={canWrite ? 'Add Department' : undefined}
        onEmptyAction={canWrite ? openNew : undefined}
        rowActions={rowActions}
        columns={[
          {
            key: 'code',
            label: 'Code',
            sortable: true,
            sortValue: (r) => r.code,
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-primary">{r.code}</span>
            ),
          },
          {
            key: 'name',
            label: 'Department Name',
            sortable: true,
            sortValue: (r) => r.name,
            render: (r) => <span className="font-medium text-heading">{r.name}</span>,
          },
          {
            key: 'cc',
            label: 'Cost Center',
            render: (r) => (
              <span className="text-muted font-mono text-xs">{r.costCenter || '—'}</span>
            ),
          },
          {
            key: 'head',
            label: 'Head Email',
            render: (r) => <span className="text-muted">{r.headEmail || '—'}</span>,
          },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Department' : 'New Department'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-body bg-white border border-border-strong rounded-lg hover:bg-primary-soft transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="dept-form"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg disabled:opacity-60 transition-colors"
            >
              {saving ? 'Saving...' : 'Save Department'}
            </button>
          </>
        }
      >
        <form id="dept-form" onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <FormSection title="Department Information" icon={Building2}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Department Code" htmlFor="dept-code" required>
                <input
                  id="dept-code"
                  className={formInputClass}
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="ENG"
                  required
                />
              </FormField>
              <FormField label="Status" htmlFor="dept-status">
                <select
                  id="dept-status"
                  className={formInputClass}
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as 'Active' | 'Inactive' })
                  }
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </FormField>
              <FormField label="Department Name" htmlFor="dept-name" required className="sm:col-span-2">
                <input
                  id="dept-name"
                  className={formInputClass}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Engineering"
                  required
                />
              </FormField>
              <FormField label="Cost Center" htmlFor="dept-cc">
                <input
                  id="dept-cc"
                  className={formInputClass}
                  value={form.costCenter}
                  onChange={(e) => setForm({ ...form, costCenter: e.target.value })}
                  placeholder="CC-100"
                />
              </FormField>
              <FormField label="Department Head Email" htmlFor="dept-head">
                <input
                  id="dept-head"
                  className={formInputClass}
                  type="email"
                  value={form.headEmail}
                  onChange={(e) => setForm({ ...form, headEmail: e.target.value })}
                />
              </FormField>
            </div>
          </FormSection>
        </form>
      </Modal>
    </PageLayout>
  );
}

// ---------------- Employees ----------------
export function EmployeesPage() {
  const { profile } = useAuth();
  const { employees, departments, loading, refreshAll } = useErpData();
  const { toast, confirm } = useToast();
  const [activeFilter, setActiveFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    employeeCode: '',
    name: '',
    email: '',
    departmentId: '',
    designation: '',
    status: 'Active' as 'Active' | 'Inactive',
  });

  const canWrite = profile?.role === 'Admin';

  const counts = useMemo(
    () => ({
      total: employees.length,
      active: employees.filter((e) => e.status === 'Active').length,
      inactive: employees.filter((e) => e.status === 'Inactive').length,
      depts: new Set(employees.map((e) => e.departmentId).filter(Boolean)).size,
    }),
    [employees]
  );

  const filteredRows = useMemo(
    () => employees.filter((e) => (!deptFilter ? true : e.departmentId === deptFilter)),
    [employees, deptFilter]
  );

  const openNew = () => {
    setEditing(null);
    setForm({
      employeeCode: '',
      name: '',
      email: '',
      departmentId: departments[0]?.id || '',
      designation: '',
      status: 'Active',
    });
    setModalOpen(true);
  };

  const openEdit = (emp: Employee) => {
    setEditing(emp);
    setForm({
      employeeCode: emp.employeeCode,
      name: emp.name,
      email: emp.email,
      departmentId: emp.departmentId,
      designation: emp.designation || '',
      status: emp.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!form.departmentId) {
      toast.error('Please create and select a department first.');
      return;
    }
    const dept = departments.find((d) => d.id === form.departmentId);
    setSaving(true);
    try {
      await saveEmployee(profile, { ...form, departmentName: dept?.name }, editing?.id);
      await refreshAll();
      toast.success(editing ? 'Employee updated.' : 'Employee added.');
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save employee.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (emp: Employee) => {
    if (!profile) return;
    const ok = await confirm({
      title: 'Delete employee',
      message: `Remove "${emp.name}" (${emp.employeeCode})?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteRecord(profile, 'employees', emp.id, emp.name);
      await refreshAll();
      toast.success('Employee deleted.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete employee.');
    }
  };

  const rowActions: RowAction<Employee>[] = canWrite
    ? [
        { label: 'Edit employee', onClick: openEdit },
        { label: 'Delete employee', destructive: true, onClick: (r) => void handleDelete(r) },
      ]
    : [];

  return (
    <PageLayout
      hero={{
        title: 'Employees',
        description:
          'Maintain employee master records linked to departments for requisition attribution.',
        illustration: 'settings-employees',
        primaryAction: canWrite ? { label: 'Add Employee', icon: Plus, onClick: openNew } : undefined,
      }}
      tiles={
        <>
          <StatTile
            label="Total Employees"
            value={counts.total}
            hint="Directory records"
            tone="teal"
            icon={Users}
            active={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
          />
          <StatTile
            label="Active"
            value={counts.active}
            hint="Active staff"
            tone="green"
            icon={CheckCircle2}
            active={activeFilter === 'Active'}
            onClick={() => setActiveFilter('Active')}
          />
          <StatTile
            label="Inactive"
            value={counts.inactive}
            hint="Deactivated records"
            tone="grey"
            icon={XCircle}
            active={activeFilter === 'Inactive'}
            onClick={() => setActiveFilter('Inactive')}
          />
          <StatTile
            label="Departments Covered"
            value={counts.depts}
            hint="Distinct departments"
            tone="teal"
            icon={Building2}
          />
        </>
      }
    >
      <DataTable
        rows={filteredRows}
        loading={loading}
        searchPlaceholder="Search employees..."
        searchKeys={(r) => `${r.employeeCode} ${r.name} ${r.email} ${r.departmentName ?? ''}`}
        filterOptions={[
          { label: 'Active', value: 'Active' },
          { label: 'Inactive', value: 'Inactive' },
        ]}
        filterFn={(r, f) => r.status === f}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        moreFiltersActiveCount={deptFilter ? 1 : 0}
        onClearMoreFilters={() => setDeptFilter('')}
        moreFiltersContent={
          <label className="block text-xs">
            <span className="font-medium text-body">Department</span>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="mt-1 block w-44 px-2.5 py-1.5 text-xs bg-white border border-border-strong rounded-lg"
            >
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        }
        emptyIllustration="settings-employees"
        emptyTitle="No employees yet"
        emptyDescription="Add employee records after setting up departments."
        emptyActionLabel={canWrite ? 'Add Employee' : undefined}
        onEmptyAction={canWrite ? openNew : undefined}
        rowActions={rowActions}
        columns={[
          {
            key: 'code',
            label: 'Employee ID',
            sortable: true,
            sortValue: (r) => r.employeeCode,
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-primary">{r.employeeCode}</span>
            ),
          },
          {
            key: 'name',
            label: 'Name',
            sortable: true,
            sortValue: (r) => r.name,
            render: (r) => <span className="font-medium text-heading">{r.name}</span>,
          },
          {
            key: 'email',
            label: 'Email',
            render: (r) => <span className="text-muted">{r.email}</span>,
          },
          {
            key: 'dept',
            label: 'Department',
            render: (r) => r.departmentName || '—',
          },
          {
            key: 'desig',
            label: 'Designation',
            render: (r) => <span className="text-muted">{r.designation || '—'}</span>,
          },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Employee' : 'New Employee'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-body bg-white border border-border-strong rounded-lg hover:bg-primary-soft transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="emp-form"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg disabled:opacity-60 transition-colors"
            >
              {saving ? 'Saving...' : 'Save Employee'}
            </button>
          </>
        }
      >
        <form id="emp-form" onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <FormSection title="Employee Profile" icon={Users}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Employee Code" htmlFor="emp-code" required>
                <input
                  id="emp-code"
                  className={formInputClass}
                  value={form.employeeCode}
                  onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
                  placeholder="EMP-001"
                  required
                />
              </FormField>
              <FormField label="Status" htmlFor="emp-status">
                <select
                  id="emp-status"
                  className={formInputClass}
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as 'Active' | 'Inactive' })
                  }
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </FormField>
              <FormField label="Full Name" htmlFor="emp-name" required className="sm:col-span-2">
                <input
                  id="emp-name"
                  className={formInputClass}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </FormField>
              <FormField label="Work Email" htmlFor="emp-email" required className="sm:col-span-2">
                <input
                  id="emp-email"
                  className={formInputClass}
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </FormField>
              <FormField label="Department" htmlFor="emp-dept" required>
                <select
                  id="emp-dept"
                  className={formInputClass}
                  value={form.departmentId}
                  onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                  required
                >
                  <option value="">Select department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Designation" htmlFor="emp-desig">
                <input
                  id="emp-desig"
                  className={formInputClass}
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                />
              </FormField>
            </div>
          </FormSection>
        </form>
      </Modal>
    </PageLayout>
  );
}

// ---------------- Vendors ----------------
export function VendorsPage() {
  const { profile } = useAuth();
  const { vendors, loading, refreshAll } = useErpData();
  const { toast, confirm } = useToast();
  const [activeFilter, setActiveFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Vendor | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    vendorCode: '',
    name: '',
    contactName: '',
    email: '',
    phone: '',
    address: '',
    gstin: '',
    category: '',
    status: 'Active' as Vendor['status'],
  });

  const canWrite = profile?.role === 'Admin' || profile?.role === 'Procurement Officer';

  const categories = useMemo(
    () => Array.from(new Set(vendors.map((v) => v.category).filter(Boolean) as string[])).sort(),
    [vendors]
  );

  const counts = useMemo(
    () => ({
      total: vendors.length,
      active: vendors.filter((v) => v.status === 'Active').length,
      inactive: vendors.filter((v) => v.status === 'Inactive').length,
      blocked: vendors.filter((v) => v.status === 'Blocked').length,
    }),
    [vendors]
  );

  const filteredRows = useMemo(
    () => vendors.filter((v) => (!categoryFilter ? true : v.category === categoryFilter)),
    [vendors, categoryFilter]
  );

  const openNew = () => {
    setEditing(null);
    setForm({
      vendorCode: '',
      name: '',
      contactName: '',
      email: '',
      phone: '',
      address: '',
      gstin: '',
      category: '',
      status: 'Active',
    });
    setModalOpen(true);
  };

  const openEdit = (v: Vendor) => {
    setEditing(v);
    setForm({
      vendorCode: v.vendorCode,
      name: v.name,
      contactName: v.contactName || '',
      email: v.email || '',
      phone: v.phone || '',
      address: v.address || '',
      gstin: v.gstin || '',
      category: v.category || '',
      status: v.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      await saveVendor(profile, form, editing?.id);
      await refreshAll();
      toast.success(editing ? 'Vendor updated.' : 'Vendor added.');
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save vendor.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (v: Vendor) => {
    if (!profile) return;
    const ok = await confirm({
      title: 'Delete vendor',
      message: `Remove vendor "${v.name}" (${v.vendorCode})?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteRecord(profile, 'vendors', v.id, v.name);
      await refreshAll();
      toast.success('Vendor deleted.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete vendor.');
    }
  };

  const rowActions: RowAction<Vendor>[] = canWrite
    ? [
        { label: 'Edit vendor', onClick: openEdit },
        {
          label: 'Delete vendor',
          destructive: true,
          onClick: (r) => void handleDelete(r),
          hidden: () => profile?.role !== 'Admin',
        },
      ]
    : [];

  return (
    <PageLayout
      hero={{
        title: 'Vendors',
        description:
          'Approved vendor directory including GSTIN, contact details, category, and active status.',
        illustration: 'vendors',
        primaryAction: canWrite ? { label: 'Add Vendor', icon: Plus, onClick: openNew } : undefined,
      }}
      tiles={
        <>
          <StatTile
            label="Total Vendors"
            value={counts.total}
            hint="Supplier directory"
            tone="teal"
            icon={Store}
            active={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
          />
          <StatTile
            label="Active"
            value={counts.active}
            hint="Eligible for POs"
            tone="green"
            icon={CheckCircle2}
            active={activeFilter === 'Active'}
            onClick={() => setActiveFilter('Active')}
          />
          <StatTile
            label="Inactive"
            value={counts.inactive}
            hint="Temporarily disabled"
            tone="grey"
            icon={Clock}
            active={activeFilter === 'Inactive'}
            onClick={() => setActiveFilter('Inactive')}
          />
          <StatTile
            label="Blocked"
            value={counts.blocked}
            hint="Restricted suppliers"
            tone="red"
            icon={Ban}
            alert={counts.blocked > 0}
            active={activeFilter === 'Blocked'}
            onClick={() => setActiveFilter('Blocked')}
          />
        </>
      }
    >
      <DataTable
        rows={filteredRows}
        loading={loading}
        searchPlaceholder="Search vendor name, code, GSTIN, category..."
        searchKeys={(r) =>
          `${r.vendorCode} ${r.name} ${r.gstin ?? ''} ${r.category ?? ''} ${r.contactName ?? ''}`
        }
        filterOptions={[
          { label: 'Active', value: 'Active' },
          { label: 'Inactive', value: 'Inactive' },
          { label: 'Blocked', value: 'Blocked' },
        ]}
        filterFn={(r, f) => r.status === f}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        moreFiltersActiveCount={categoryFilter ? 1 : 0}
        onClearMoreFilters={() => setCategoryFilter('')}
        moreFiltersContent={
          categories.length > 0 ? (
            <label className="block text-xs">
              <span className="font-medium text-body">Category</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="mt-1 block w-44 px-2.5 py-1.5 text-xs bg-white border border-border-strong rounded-lg"
              >
                <option value="">All categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          ) : undefined
        }
        emptyIllustration="vendors"
        emptyTitle="No vendors yet"
        emptyDescription="Add your suppliers before issuing Purchase Orders."
        emptyActionLabel={canWrite ? 'Add Vendor' : undefined}
        onEmptyAction={canWrite ? openNew : undefined}
        rowActions={rowActions}
        columns={[
          {
            key: 'code',
            label: 'Vendor ID',
            sortable: true,
            sortValue: (r) => r.vendorCode,
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-primary">{r.vendorCode}</span>
            ),
          },
          {
            key: 'name',
            label: 'Vendor Name',
            sortable: true,
            sortValue: (r) => r.name,
            render: (r) => <span className="font-medium text-heading">{r.name}</span>,
          },
          {
            key: 'gstin',
            label: 'GSTIN',
            render: (r) => (
              <span className="font-mono text-xs text-muted">{r.gstin || '—'}</span>
            ),
          },
          { key: 'cat', label: 'Category', render: (r) => r.category || '—' },
          {
            key: 'contact',
            label: 'Contact',
            render: (r) => (
              <span className="text-muted text-xs">
                {[r.contactName, r.phone || r.email].filter(Boolean).join(' · ') || '—'}
              </span>
            ),
          },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Vendor' : 'New Vendor'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-body bg-white border border-border-strong rounded-lg hover:bg-primary-soft transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="vendor-form"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg disabled:opacity-60 transition-colors"
            >
              {saving ? 'Saving...' : 'Save Vendor'}
            </button>
          </>
        }
      >
        <form id="vendor-form" onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <FormSection title="Vendor Identity" icon={Store}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Vendor Code" htmlFor="vnd-code" required>
                <input
                  id="vnd-code"
                  className={formInputClass}
                  value={form.vendorCode}
                  onChange={(e) => setForm({ ...form, vendorCode: e.target.value })}
                  placeholder="VND-001"
                  required
                />
              </FormField>
              <FormField label="Status" htmlFor="vnd-status">
                <select
                  id="vnd-status"
                  className={formInputClass}
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as Vendor['status'] })
                  }
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Blocked">Blocked</option>
                </select>
              </FormField>
              <FormField label="Vendor Name" htmlFor="vnd-name" required className="sm:col-span-2">
                <input
                  id="vnd-name"
                  className={formInputClass}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </FormField>
              <FormField label="GSTIN" htmlFor="vnd-gstin">
                <input
                  id="vnd-gstin"
                  className={`${formInputClass} font-mono`}
                  value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                  placeholder="27AAAAA0000A1Z5"
                />
              </FormField>
              <FormField label="Category" htmlFor="vnd-cat">
                <input
                  id="vnd-cat"
                  className={formInputClass}
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="IT Hardware"
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Contact & Address">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField label="Contact Person" htmlFor="vnd-contact">
                <input
                  id="vnd-contact"
                  className={formInputClass}
                  value={form.contactName}
                  onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                />
              </FormField>
              <FormField label="Email" htmlFor="vnd-email">
                <input
                  id="vnd-email"
                  className={formInputClass}
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </FormField>
              <FormField label="Phone" htmlFor="vnd-phone">
                <input
                  id="vnd-phone"
                  className={formInputClass}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </FormField>
              <FormField label="Address" htmlFor="vnd-addr" className="sm:col-span-3">
                <textarea
                  id="vnd-addr"
                  className={formInputClass}
                  rows={2}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </FormField>
            </div>
          </FormSection>
        </form>
      </Modal>
    </PageLayout>
  );
}

// ---------------- Products ----------------
export function ProductsPage() {
  const { profile, settings } = useAuth();
  const { products, loading, refreshAll } = useErpData();
  const { toast, confirm } = useToast();
  const [activeFilter, setActiveFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    sku: '',
    name: '',
    description: '',
    category: '',
    unit: 'Nos',
    estimatedUnitPrice: '0',
    status: 'Active' as 'Active' | 'Inactive',
  });

  const canWrite = profile?.role === 'Admin';

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter(Boolean) as string[])).sort(),
    [products]
  );

  const counts = useMemo(
    () => ({
      total: products.length,
      active: products.filter((p) => p.status === 'Active').length,
      inactive: products.filter((p) => p.status === 'Inactive').length,
      categories: categories.length,
    }),
    [products, categories]
  );

  const filteredRows = useMemo(
    () => products.filter((p) => (!categoryFilter ? true : p.category === categoryFilter)),
    [products, categoryFilter]
  );

  const openNew = () => {
    setEditing(null);
    setForm({
      sku: '',
      name: '',
      description: '',
      category: '',
      unit: 'Nos',
      estimatedUnitPrice: '0',
      status: 'Active',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      sku: p.sku,
      name: p.name,
      description: p.description || '',
      category: p.category || '',
      unit: p.unit,
      estimatedUnitPrice: String(p.estimatedUnitPrice),
      status: p.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const price = Number(form.estimatedUnitPrice);
    if (!Number.isFinite(price) || price < 0) {
      toast.error('Enter a valid non-negative estimated unit price.');
      return;
    }
    setSaving(true);
    try {
      await saveProduct(profile, { ...form, estimatedUnitPrice: price }, editing?.id);
      await refreshAll();
      toast.success(editing ? 'Product updated.' : 'Product added.');
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Product) => {
    if (!profile) return;
    const ok = await confirm({
      title: 'Delete product',
      message: `Remove "${p.name}" (${p.sku}) from the catalog?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteRecord(profile, 'products', p.id, p.name);
      await refreshAll();
      toast.success('Product deleted.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete product.');
    }
  };

  const rowActions: RowAction<Product>[] = canWrite
    ? [
        { label: 'Edit product', onClick: openEdit },
        { label: 'Delete product', destructive: true, onClick: (r) => void handleDelete(r) },
      ]
    : [];

  return (
    <PageLayout
      hero={{
        title: 'Products',
        description:
          'Item and service catalog for standardized purchase requisitions and pricing references.',
        illustration: 'settings-products',
        primaryAction: canWrite ? { label: 'Add Product', icon: Plus, onClick: openNew } : undefined,
      }}
      tiles={
        <>
          <StatTile
            label="Total Products"
            value={counts.total}
            hint="Catalog items"
            tone="teal"
            icon={Package}
            active={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
          />
          <StatTile
            label="Active"
            value={counts.active}
            hint="Selectable on PRs"
            tone="green"
            icon={CheckCircle2}
            active={activeFilter === 'Active'}
            onClick={() => setActiveFilter('Active')}
          />
          <StatTile
            label="Inactive"
            value={counts.inactive}
            hint="Archived items"
            tone="grey"
            icon={XCircle}
            active={activeFilter === 'Inactive'}
            onClick={() => setActiveFilter('Inactive')}
          />
          <StatTile
            label="Categories"
            value={counts.categories}
            hint="Distinct product groups"
            tone="teal"
            icon={Activity}
          />
        </>
      }
    >
      <DataTable
        rows={filteredRows}
        loading={loading}
        searchPlaceholder="Search SKU, product name, category..."
        searchKeys={(r) => `${r.sku} ${r.name} ${r.category ?? ''}`}
        filterOptions={[
          { label: 'Active', value: 'Active' },
          { label: 'Inactive', value: 'Inactive' },
        ]}
        filterFn={(r, f) => r.status === f}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        moreFiltersActiveCount={categoryFilter ? 1 : 0}
        onClearMoreFilters={() => setCategoryFilter('')}
        moreFiltersContent={
          categories.length > 0 ? (
            <label className="block text-xs">
              <span className="font-medium text-body">Category</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="mt-1 block w-44 px-2.5 py-1.5 text-xs bg-white border border-border-strong rounded-lg"
              >
                <option value="">All categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          ) : undefined
        }
        emptyIllustration="settings-products"
        emptyTitle="No products yet"
        emptyDescription="Add catalog products or import via CSV."
        emptyActionLabel={canWrite ? 'Add Product' : undefined}
        onEmptyAction={canWrite ? openNew : undefined}
        rowActions={rowActions}
        columns={[
          {
            key: 'sku',
            label: 'SKU',
            sortable: true,
            sortValue: (r) => r.sku,
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-primary">{r.sku}</span>
            ),
          },
          {
            key: 'name',
            label: 'Name',
            sortable: true,
            sortValue: (r) => r.name,
            render: (r) => <span className="font-medium text-heading">{r.name}</span>,
          },
          { key: 'cat', label: 'Category', render: (r) => r.category || '—' },
          { key: 'unit', label: 'Unit', render: (r) => r.unit },
          {
            key: 'price',
            label: 'Est. Unit Price',
            align: 'right',
            sortable: true,
            sortValue: (r) => r.estimatedUnitPrice,
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-heading">
                {formatCurrency(r.estimatedUnitPrice, settings.currency)}
              </span>
            ),
          },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Product' : 'New Product'}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-body bg-white border border-border-strong rounded-lg hover:bg-primary-soft transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="prod-form"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg disabled:opacity-60 transition-colors"
            >
              {saving ? 'Saving...' : 'Save Product'}
            </button>
          </>
        }
      >
        <form id="prod-form" onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <FormSection title="Catalog Details" icon={Package}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="SKU" htmlFor="prod-sku" required>
                <input
                  id="prod-sku"
                  className={formInputClass}
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  required
                />
              </FormField>
              <FormField label="Status" htmlFor="prod-status">
                <select
                  id="prod-status"
                  className={formInputClass}
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as 'Active' | 'Inactive' })
                  }
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </FormField>
              <FormField label="Product Name" htmlFor="prod-name" required className="sm:col-span-2">
                <input
                  id="prod-name"
                  className={formInputClass}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </FormField>
              <FormField label="Category" htmlFor="prod-cat">
                <input
                  id="prod-cat"
                  className={formInputClass}
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </FormField>
              <FormField label="Unit" htmlFor="prod-unit" required>
                <input
                  id="prod-unit"
                  className={formInputClass}
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  required
                />
              </FormField>
              <FormField
                label={`Est. Price (${settings.currency})`}
                htmlFor="prod-price"
                required
                className="sm:col-span-2"
              >
                <input
                  id="prod-price"
                  className={`${formInputClass} font-mono`}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.estimatedUnitPrice}
                  onChange={(e) => setForm({ ...form, estimatedUnitPrice: e.target.value })}
                  required
                />
              </FormField>
              <FormField label="Description" htmlFor="prod-desc" className="sm:col-span-2">
                <textarea
                  id="prod-desc"
                  className={formInputClass}
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </FormField>
            </div>
          </FormSection>
        </form>
      </Modal>
    </PageLayout>
  );
}

// ---------------- Users & Roles ----------------
export function UsersRolesPage() {
  const { profile } = useAuth();
  const { users, departments, loading, refreshAll } = useErpData();
  const { toast } = useToast();
  const [activeFilter, setActiveFilter] = useState('all');
  const [editing, setEditing] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<UserRole>('Employee');
  const [deptId, setDeptId] = useState('');
  const [status, setStatus] = useState<'Pending' | 'Active' | 'Inactive'>('Pending');

  const counts = useMemo(
    () => ({
      total: users.length,
      active: users.filter((u) => u.status === 'Active').length,
      pending: users.filter((u) => u.status === 'Pending').length,
      inactive: users.filter((u) => u.status === 'Inactive').length,
    }),
    [users]
  );

  const openEdit = (u: UserProfile) => {
    setEditing(u);
    setRole(u.role);
    setDeptId(u.departmentId || '');
    setStatus(u.status);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !editing) return;
    const dept = departments.find((d) => d.id === deptId);
    try {
      await updateUserRoleAndDept(profile, editing.uid, {
        role,
        status,
        departmentId: deptId || undefined,
        departmentName: dept?.name,
      });
      await refreshAll();
      toast.success('User role updated.');
      setEditing(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update user.');
    }
  };

  const tableRows = useMemo(
    () => users.map((u) => ({ ...u, id: u.uid })),
    [users]
  );

  return (
    <PageLayout
      hero={{
        title: 'Users & Roles',
        description:
          'Approve pending accounts and assign RBAC roles and departments. New sign-ups stay Pending until activated.',
        illustration: 'settings-users',
      }}
      tiles={
        <>
          <StatTile
            label="Total Users"
            value={counts.total}
            hint="Registered accounts"
            tone="teal"
            icon={Users}
            active={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
          />
          <StatTile
            label="Active"
            value={counts.active}
            hint="Approved users"
            tone="green"
            icon={CheckCircle2}
            active={activeFilter === 'Active'}
            onClick={() => setActiveFilter('Active')}
          />
          <StatTile
            label="Pending Approval"
            value={counts.pending}
            hint="Waiting activation"
            tone="amber"
            icon={Clock}
            alert={counts.pending > 0}
            active={activeFilter === 'Pending'}
            onClick={() => setActiveFilter('Pending')}
          />
          <StatTile
            label="Inactive"
            value={counts.inactive}
            hint="Revoked access"
            tone="grey"
            icon={XCircle}
            active={activeFilter === 'Inactive'}
            onClick={() => setActiveFilter('Inactive')}
          />
        </>
      }
    >
      <DataTable
        rows={tableRows}
        loading={loading}
        searchPlaceholder="Search users..."
        searchKeys={(r) => `${r.displayName} ${r.email} ${r.role}`}
        filterOptions={[
          { label: 'Active', value: 'Active' },
          { label: 'Pending', value: 'Pending' },
          { label: 'Inactive', value: 'Inactive' },
        ]}
        filterFn={(r, f) => r.status === f}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        emptyIllustration="settings-users"
        emptyTitle="No users found"
        emptyDescription="Users appear here after signing in or registering."
        rowActions={[{ label: 'Manage access', onClick: openEdit }]}
        columns={[
          {
            key: 'name',
            label: 'Display Name',
            sortable: true,
            sortValue: (r) => r.displayName,
            render: (r) => <span className="font-medium text-heading">{r.displayName}</span>,
          },
          {
            key: 'email',
            label: 'Email',
            render: (r) => <span className="text-muted">{r.email}</span>,
          },
          {
            key: 'role',
            label: 'Role',
            render: (r) => <span className="font-medium text-primary">{r.role}</span>,
          },
          {
            key: 'dept',
            label: 'Department',
            render: (r) => r.departmentName || '—',
          },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'actions',
            label: '',
            align: 'right',
            render: (r) => (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openEdit(r);
                }}
                className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
              >
                Manage Role
              </button>
            ),
          },
        ]}
      />

      <Modal
        open={Boolean(editing)}
        title={`Manage Access: ${editing?.displayName ?? ''}`}
        onClose={() => setEditing(null)}
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-sm font-medium text-body bg-white border border-border-strong rounded-lg hover:bg-primary-soft transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="user-access-form"
              className="px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors"
            >
              Save Access
            </button>
          </>
        }
      >
        <form id="user-access-form" onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <FormSection title="Role & Activation" icon={ShieldCheck}>
            <div className="space-y-4">
              <FormField label="Assigned Role" htmlFor="user-role" required>
                <select
                  id="user-role"
                  className={formInputClass}
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Department" htmlFor="user-dept">
                <select
                  id="user-dept"
                  className={formInputClass}
                  value={deptId}
                  onChange={(e) => setDeptId(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Account Status" htmlFor="user-status">
                <select
                  id="user-status"
                  className={formInputClass}
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as 'Pending' | 'Active' | 'Inactive')
                  }
                >
                  <option value="Pending">Pending (Waiting for approval)</option>
                  <option value="Active">Active (Approved)</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </FormField>
            </div>
          </FormSection>
        </form>
      </Modal>
    </PageLayout>
  );
}

// ---------------- Audit Logs ----------------
export function AuditLogsPage() {
  const { auditLogs, loading } = useErpData();
  const [activeFilter, setActiveFilter] = useState('all');

  const uniqueActors = useMemo(
    () => new Set(auditLogs.map((a) => a.actorEmail).filter(Boolean)).size,
    [auditLogs]
  );

  const entityOptions = useMemo(() => {
    const types = Array.from(new Set(auditLogs.map((a) => a.entityType).filter(Boolean))).slice(0, 5);
    return types.map((t) => ({ label: t, value: t }));
  }, [auditLogs]);

  return (
    <PageLayout
      hero={{
        title: 'Audit Logs',
        description:
          'Append-only audit trail recording role changes, approvals, orders, invoice checks, payments, and document indexing.',
        illustration: 'settings-audit',
      }}
      tiles={
        <>
          <StatTile
            label="Total Events"
            value={auditLogs.length}
            hint="Immutable entries"
            tone="teal"
            icon={ScrollText}
          />
          <StatTile
            label="Unique Actors"
            value={uniqueActors}
            hint="Users logged"
            tone="teal"
            icon={Users}
          />
          <StatTile
            label="Entity Types"
            value={new Set(auditLogs.map((a) => a.entityType).filter(Boolean)).size}
            hint="Tracked record types"
            tone="grey"
            icon={Activity}
          />
          <StatTile
            label="Integrity Mode"
            value="Append-Only"
            hint="Tamper-resistant log"
            tone="green"
            icon={ShieldCheck}
          />
        </>
      }
    >
      <DataTable
        rows={auditLogs}
        loading={loading}
        searchPlaceholder="Search audit events..."
        searchKeys={(r) => `${r.actorEmail} ${r.action} ${r.entityType} ${r.details ?? ''}`}
        filterOptions={entityOptions.length > 0 ? entityOptions : undefined}
        filterFn={entityOptions.length > 0 ? (r, f) => r.entityType === f : undefined}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        emptyIllustration="settings-audit"
        emptyTitle="No audit events yet"
        emptyDescription="Sensitive actions taken by users will be logged immutably here."
        columns={[
          {
            key: 'date',
            label: 'Date',
            sortable: true,
            sortValue: (r) => toIsoDate(r.createdAt),
            render: (r) => (
              <span className="font-mono text-xs text-muted">
                {formatDisplayDate(r.createdAt)}
              </span>
            ),
          },
          {
            key: 'actor',
            label: 'Actor',
            render: (r) => (
              <span className="text-xs">
                <span className="font-medium text-heading">{r.actorEmail}</span> ·{' '}
                <span className="text-muted">{r.actorRole}</span>
              </span>
            ),
          },
          {
            key: 'action',
            label: 'Action',
            render: (r) => <span className="font-medium text-heading">{r.action}</span>,
          },
          {
            key: 'entity',
            label: 'Entity',
            render: (r) => <span className="text-xs text-accent-teal font-medium">{r.entityType}</span>,
          },
          {
            key: 'details',
            label: 'Details',
            render: (r) => <span className="text-xs text-muted">{r.details || '—'}</span>,
          },
        ]}
      />
    </PageLayout>
  );
}
