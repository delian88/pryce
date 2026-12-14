import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Users,
  Plus,
  Pencil,
  Trash2,
  X,
  Eye,
  EyeOff,
  CheckCircle2,
  RotateCcw,
  KeyRound,
  Lock
} from 'lucide-react';
import { tenantFetch, useTenantRecords, TenantRecordRow } from '../../lib/tenantApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const PERMISSION_GROUPS: { group: string; items: { id: string; desc: string }[] }[] = [
  {
    group: 'Dashboard & Reports',
    items: [
      { id: 'View dashboard', desc: 'View main overview, KPIs, tasks & notifications' },
      { id: 'View reports', desc: 'Access performance, campaign ROI & financial reports' }
    ]
  },
  {
    group: 'Marketing & Growth',
    items: [
      { id: 'Manage campaigns', desc: 'Campaigns, Email Engine, Flyers, Social Media & AI Studio' },
      { id: 'Manage marketers', desc: 'Recruitment & KYM marketers and Brand Training' }
    ]
  },
  {
    group: 'Sales, CRM & Operations',
    items: [
      { id: 'Manage CRM & leads', desc: 'CRM pipeline, prospects & commission tracking' },
      { id: 'Manage sales', desc: 'Record direct sales and revenue transactions' },
      { id: 'Manage orders', desc: 'Create, process and fulfill customer orders' },
      { id: 'Manage inventory', desc: 'Warehouse stock, unit pricing & marketer allocations' }
    ]
  },
  {
    group: 'Customer Experience',
    items: [
      { id: 'Handle enquiries', desc: 'Customer enquiries, Social Inbox & ShotoraAI Care' }
    ]
  },
  {
    group: 'Administration & Billing',
    items: [
      { id: 'Manage employees', desc: 'Create users, assign roles & manage portal logins' },
      { id: 'Manage settings', desc: 'Company profile, branches, departments, brand & hours' },
      { id: 'Manage billing', desc: 'Subscription plans, upgrades & payment settings' }
    ]
  }
];

const ALL_PERMISSION_IDS = PERMISSION_GROUPS.flatMap((g) => g.items.map((i) => i.id));

const inputCls =
  'w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb] bg-white';

/* ========================= ROLES & PERMISSIONS MANAGER ========================= */
export const RolesPermissionsManager: React.FC<{ onRolesChanged?: () => void }> = ({ onRolesChanged }) => {
  const { employee } = useAuth();
  const toast = useToast();
  const roles = useTenantRecords('role');
  const employees = useTenantRecords('employee');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const userCountByRole = useMemo(() => {
    const map: Record<string, number> = {};
    employees.records.forEach((e) => {
      const r = String(e.data.role || '').trim().toLowerCase();
      if (r) map[r] = (map[r] || 0) + 1;
    });
    return map;
  }, [employees.records]);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setSelectedPerms(['View dashboard']);
    setShowModal(true);
  };

  const openEdit = (row: TenantRecordRow) => {
    setEditingId(row.id);
    setName(String(row.data.name || ''));
    setDescription(String(row.data.description || ''));
    setSelectedPerms(Array.isArray(row.data.permissions) ? row.data.permissions : []);
    setShowModal(true);
  };

  const togglePerm = (p: string) =>
    setSelectedPerms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error('Enter a role name.');
    setSaving(true);
    const r = await tenantFetch(editingId ? `/records/role/${editingId}` : '/records/role', {
      method: editingId ? 'PUT' : 'POST',
      body: { name: name.trim(), description: description.trim(), permissions: selectedPerms }
    });
    setSaving(false);
    if (r.ok) {
      toast.success(editingId ? 'Role permissions updated.' : `Role "${name.trim()}" created!`);
      setShowModal(false);
      await roles.reload();
      onRolesChanged?.();
    } else {
      toast.error(r.data.message || 'Unable to save role.');
    }
  };

  const handleRestoreDefaults = async () => {
    setRestoring(true);
    const r = await tenantFetch('/roles/seed-defaults', { method: 'POST' });
    setRestoring(false);
    if (r.ok) {
      toast.success('All default roles & permissions restored.');
      await roles.reload();
      onRolesChanged?.();
    } else {
      toast.error(r.data.message || 'Unable to restore default roles.');
    }
  };

  const handleDelete = async (row: TenantRecordRow) => {
    if (!window.confirm(`Delete role "${row.data.name}"?`)) return;
    const r = await tenantFetch(`/records/role/${row.id}`, { method: 'DELETE' });
    if (r.ok) {
      toast.success('Role deleted.');
      await roles.reload();
      onRolesChanged?.();
    } else {
      toast.error(r.data.message || 'Unable to delete role.');
    }
  };

  return (
    <section className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black font-display text-pryce-navy">Roles &amp; Permissions Matrix</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pre-configured with all core company roles. Create custom roles and toggle granular permissions anytime.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!employee && (
            <button
              type="button"
              disabled={restoring}
              onClick={handleRestoreDefaults}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{restoring ? 'Restoring...' : 'Restore Default Roles'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-4 py-2.5 rounded-full shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Custom Role</span>
          </button>
        </div>
      </div>

      {roles.loading ? (
        <div className="h-32 rounded-2xl bg-slate-50 animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {roles.records.map((row) => {
            const perms: string[] = Array.isArray(row.data.permissions) ? row.data.permissions : [];
            const assignedCount = userCountByRole[String(row.data.name || '').trim().toLowerCase()] || 0;
            return (
              <div
                key={row.id}
                className="rounded-2xl border border-slate-200/80 hover:border-blue-200 p-4 flex flex-col justify-between space-y-3 bg-slate-50/40 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center space-x-2">
                        <ShieldCheck className="w-4 h-4 text-[#2563eb] shrink-0" />
                        <h3 className="font-black text-sm text-pryce-navy">{row.data.name}</h3>
                      </div>
                      {row.data.description && (
                        <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{row.data.description}</p>
                      )}
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d4ed8] shrink-0">
                      {assignedCount} user{assignedCount === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1 pt-1">
                    {perms.length === 0 ? (
                      <span className="text-[10px] text-slate-400">No permissions assigned</span>
                    ) : (
                      perms.map((p) => (
                        <span
                          key={p}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700"
                        >
                          {p}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-slate-200/70 text-xs">
                  <span className="text-[11px] font-semibold text-slate-400">
                    {perms.length} / {ALL_PERMISSION_IDS.length} permissions
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(row)}
                      className="inline-flex items-center space-x-1 font-bold text-[#2563eb] hover:underline"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(row)}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Delete role"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Role Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">{editingId ? `Edit Role — ${name}` : 'Create Custom Role'}</h3>
              <button type="button" onClick={() => setShowModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Role Name *</label>
                  <input
                    required
                    placeholder="e.g. Regional Sales Lead"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Description</label>
                  <input
                    placeholder="What is this role responsible for?"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-pryce-navy">
                    Assign Permissions ({selectedPerms.length}/{ALL_PERMISSION_IDS.length})
                  </span>
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setSelectedPerms([...ALL_PERMISSION_IDS])}
                      className="text-[#2563eb] hover:underline"
                    >
                      Select All
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setSelectedPerms([])}
                      className="text-slate-500 hover:underline"
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {PERMISSION_GROUPS.map((grp) => (
                    <div key={grp.group} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{grp.group}</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {grp.items.map((item) => {
                          const checked = selectedPerms.includes(item.id);
                          return (
                            <label
                              key={item.id}
                              className={`flex items-start space-x-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                                checked ? 'bg-blue-50/70 border-[#2563eb]/40' : 'bg-white border-slate-200/80'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => togglePerm(item.id)}
                                className="mt-0.5"
                              />
                              <div>
                                <div className="text-xs font-bold text-pryce-navy">{item.id}</div>
                                <div className="text-[10px] text-slate-500">{item.desc}</div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-xs text-slate-600">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-6 py-2.5 rounded-full disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};

/* ========================= USERS & ROLE ASSIGNMENT MANAGER ========================= */
export const UsersAccessManager: React.FC = () => {
  const toast = useToast();
  const employees = useTenantRecords('employee');
  const roles = useTenantRecords('role');
  const departments = useTenantRecords('department');
  const branches = useTenantRecords('branch');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    jobTitle: '',
    role: '',
    department: '',
    branch: '',
    status: 'Active',
    password: '',
    extraPermissions: [] as string[]
  });

  const rolePermMap = useMemo(() => {
    const m: Record<string, string[]> = {};
    roles.records.forEach((r) => {
      const k = String(r.data.name || '').trim().toLowerCase();
      m[k] = Array.isArray(r.data.permissions) ? r.data.permissions : [];
    });
    return m;
  }, [roles.records]);

  const inheritedPerms = rolePermMap[form.role.trim().toLowerCase()] || [];

  const openCreate = () => {
    setEditingId(null);
    setShowPass(false);
    setForm({
      name: '',
      email: '',
      phone: '',
      jobTitle: '',
      role: roles.records[0]?.data.name || 'Sales Representative',
      department: '',
      branch: '',
      status: 'Active',
      password: '',
      extraPermissions: []
    });
    setShowModal(true);
  };

  const openEdit = (row: TenantRecordRow) => {
    setEditingId(row.id);
    setShowPass(false);
    setForm({
      name: String(row.data.name || ''),
      email: String(row.data.email || ''),
      phone: String(row.data.phone || ''),
      jobTitle: String(row.data.jobTitle || ''),
      role: String(row.data.role || ''),
      department: String(row.data.department || ''),
      branch: String(row.data.branch || ''),
      status: String(row.data.status || 'Active'),
      password: '',
      extraPermissions: Array.isArray(row.data.extraPermissions) ? row.data.extraPermissions : []
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload: Record<string, any> = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      jobTitle: form.jobTitle.trim(),
      role: form.role,
      department: form.department,
      branch: form.branch,
      status: form.status,
      extraPermissions: form.extraPermissions.filter((p) => !inheritedPerms.includes(p))
    };
    if (form.password.trim()) payload.password = form.password;

    const r = await tenantFetch(editingId ? `/records/employee/${editingId}` : '/records/employee', {
      method: editingId ? 'PUT' : 'POST',
      body: payload
    });
    setSaving(false);
    if (r.ok) {
      toast.success(editingId ? 'User account & permissions updated.' : 'User created! They can now sign in at /login.');
      setShowModal(false);
      await employees.reload();
    } else {
      toast.error(r.data.message || 'Unable to save user.');
    }
  };

  const handleDelete = async (row: TenantRecordRow) => {
    if (!window.confirm(`Delete user "${row.data.name}" and revoke their login access?`)) return;
    const r = await tenantFetch(`/records/employee/${row.id}`, { method: 'DELETE' });
    if (r.ok) {
      toast.success('User deleted & login revoked.');
      await employees.reload();
    } else {
      toast.error(r.data.message || 'Unable to delete user.');
    }
  };

  return (
    <section className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black font-display text-pryce-navy">Company Users &amp; Role-Based Access</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create team users, assign them a role (plus optional extra permissions), and set their portal login password.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-4 py-2.5 rounded-full shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create User</span>
        </button>
      </div>

      {employees.loading ? (
        <div className="h-28 rounded-2xl bg-slate-50 animate-pulse" />
      ) : employees.records.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3 bg-slate-50/50">
          <p className="text-sm font-bold text-pryce-navy">No team users created yet</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Create users for your marketers, sales reps, support agents, or managers and assign them a role so they can sign in with controlled access.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center space-x-1.5 bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create First User</span>
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px] text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-3">User</th>
                <th className="py-3 px-3">Assigned Role</th>
                <th className="py-3 px-3">Effective Permissions</th>
                <th className="py-3 px-3">Portal Login</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.records.map((row) => {
                const d = row.data;
                const rPerms = rolePermMap[String(d.role || '').trim().toLowerCase()] || [];
                const extra: string[] = Array.isArray(d.extraPermissions) ? d.extraPermissions : [];
                const effective = Array.from(new Set([...rPerms, ...extra]));
                return (
                  <tr key={row.id} className="hover:bg-[#eef4ff]/60">
                    <td className="py-3 px-3">
                      <div className="font-bold text-pryce-navy">{d.name}</div>
                      <div className="text-[11px] text-slate-500">{d.email || 'No email'}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center space-x-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-[#1d4ed8]">
                        <ShieldCheck className="w-3 h-3" />
                        <span>{d.role || 'Unassigned'}</span>
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-xs font-bold text-slate-700">{effective.length} granted</div>
                      <div className="text-[10px] text-slate-400 truncate max-w-[220px]">
                        {effective.slice(0, 3).join(', ')}
                        {effective.length > 3 ? ` +${effective.length - 3} more` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center space-x-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          d.loginEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>{d.loginEnabled ? 'Enabled' : 'No Login'}</span>
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          d.status === 'Inactive'
                            ? 'bg-rose-50 text-rose-700'
                            : d.status === 'Invited'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {d.status || 'Active'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#2563eb] hover:bg-blue-50"
                        title="Edit user, role & password"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(row)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                        title="Delete user"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* User Create / Edit Modal with Live Role Permission Preview */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">{editingId ? `Edit User — ${form.name}` : 'Create Team User & Assign Role'}</h3>
              <button type="button" onClick={() => setShowModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Full Name *</label>
                  <input required placeholder="e.g. Amina Bello" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Work Email *</label>
                  <input required type="email" placeholder="amina@company.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Assign Role *</label>
                  <select required value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={inputCls}>
                    <option value="">Select a role</option>
                    {roles.records.map((r) => (
                      <option key={r.id} value={r.data.name}>
                        {r.data.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Account Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
                    <option value="Active">Active</option>
                    <option value="Invited">Invited</option>
                    <option value="Inactive">Inactive (Revokes Login)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Job Title</label>
                  <input placeholder="e.g. Senior BDR" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Phone</label>
                  <input placeholder="+234..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Department</label>
                  <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className={inputCls}>
                    <option value="">— None —</option>
                    {departments.records.map((d) => (
                      <option key={d.id} value={d.data.name}>
                        {d.data.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Branch</label>
                  <select value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} className={inputCls}>
                    <option value="">— None —</option>
                    {branches.records.map((b) => (
                      <option key={b.id} value={b.data.name}>
                        {b.data.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Portal Login Password (min 8 chars) {!editingId && <span className="text-rose-500">*</span>}
                  </label>
                  <div className="relative">
                    <input
                      required={!editingId}
                      type={showPass ? 'text' : 'password'}
                      minLength={form.password ? 8 : undefined}
                      placeholder={editingId ? 'Leave blank to keep existing password' : 'Set initial login password for this user'}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className={`${inputCls} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((p) => !p)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Live Inherited Role Permissions Preview */}
              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 space-y-2">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-pryce-navy">
                  <CheckCircle2 className="w-4 h-4 text-[#2563eb]" />
                  <span>Permissions Inherited from Role "{form.role || 'None'}" ({inheritedPerms.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {inheritedPerms.length === 0 ? (
                    <span className="text-[11px] text-slate-500">Select a role above to preview its permissions.</span>
                  ) : (
                    inheritedPerms.map((p) => (
                      <span key={p} className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white border border-blue-200 text-[#1d4ed8]">
                        {p}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Optional Per-User Extra Permissions */}
              <div className="space-y-2">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-600">
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Optional Extra Permissions (in addition to role)</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 p-3 rounded-2xl border border-slate-200 bg-slate-50/60">
                  {ALL_PERMISSION_IDS.map((p) => {
                    const fromRole = inheritedPerms.includes(p);
                    const checked = fromRole || form.extraPermissions.includes(p);
                    return (
                      <label
                        key={p}
                        className={`flex items-center space-x-2 text-[11px] ${fromRole ? 'text-slate-400' : 'text-slate-700 cursor-pointer'}`}
                      >
                        <input
                          type="checkbox"
                          disabled={fromRole}
                          checked={checked}
                          onChange={() =>
                            setForm((prev) => ({
                              ...prev,
                              extraPermissions: prev.extraPermissions.includes(p)
                                ? prev.extraPermissions.filter((x) => x !== p)
                                : [...prev.extraPermissions, p]
                            }))
                          }
                        />
                        <span className="truncate">{p}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-xs text-slate-600">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-6 py-2.5 rounded-full disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Save User' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};

/* ========================= COMBINED USERS & ROLES HUB ========================= */
export const RolesUsersHub: React.FC<{ initialTab?: 'users' | 'roles' }> = ({ initialTab = 'users' }) => {
  const [tab, setTab] = useState<'users' | 'roles'>(initialTab);
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <div className="space-y-5">
      <div className="inline-flex gap-1.5 p-1 bg-slate-100 rounded-2xl">
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            tab === 'users' ? 'bg-white text-[#2563eb] shadow-xs' : 'text-slate-600 hover:text-pryce-navy'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Users &amp; Access</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('roles')}
          className={`inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            tab === 'roles' ? 'bg-white text-[#2563eb] shadow-xs' : 'text-slate-600 hover:text-pryce-navy'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Roles &amp; Permissions</span>
        </button>
      </div>

      {tab === 'users' ? (
        <UsersAccessManager key={reloadKey} />
      ) : (
        <RolesPermissionsManager onRolesChanged={() => setReloadKey((k) => k + 1)} />
      )}
    </div>
  );
};
