import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Upload, Save, ArrowUpRight, Building2 } from 'lucide-react';
import { RecordManager, RecordField, RecordColumn, StatusBadge } from './RecordManager';
import { tenantFetch } from '../../lib/tenantApi';
import { useToast } from '../../context/ToastContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useAuth } from '../../context/AuthContext';

const PERMISSIONS = [
  'View dashboard',
  'Manage sales',
  'Manage orders',
  'Manage inventory',
  'Manage CRM & leads',
  'Manage campaigns',
  'Manage marketers',
  'Handle enquiries',
  'Manage employees',
  'View reports',
  'Manage settings',
  'Manage billing'
];

const INDUSTRIES = [
  'Retail & E-commerce',
  'FMCG & Consumer Goods',
  'Financial Services',
  'Telecommunications',
  'Real Estate',
  'Healthcare & Pharma',
  'Education',
  'Technology & Software',
  'Manufacturing',
  'Agriculture',
  'Logistics & Transport',
  'Hospitality & Travel',
  'Energy',
  'Professional Services',
  'Other'
];

const CATEGORIES = ['Startup', 'SME', 'Enterprise', 'NGO / Non-profit', 'Government', 'Sole Proprietorship'];
const PLATFORMS = ['Facebook', 'Instagram', 'X (Twitter)', 'LinkedIn', 'TikTok', 'YouTube', 'WhatsApp Business', 'Other'];
const DAYS: [string, string][] = [
  ['mon', 'Monday'],
  ['tue', 'Tuesday'],
  ['wed', 'Wednesday'],
  ['thu', 'Thursday'],
  ['fri', 'Friday'],
  ['sat', 'Saturday'],
  ['sun', 'Sunday']
];

const inputCls =
  'w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb] bg-white';

interface SectionProps {
  marketers: string[];
}

const Field: React.FC<{ label: string; children: React.ReactNode; wide?: boolean }> = ({ label, children, wide }) => (
  <div className={wide ? 'sm:col-span-2' : ''}>
    <label className="block text-xs font-bold text-slate-600 mb-1">{label}</label>
    {children}
  </div>
);

/* ------------------------------ Sales & Orders ------------------------------ */
export const SalesOrdersSection: React.FC<SectionProps> = ({ marketers }) => {
  const { formatCurrency } = useSiteConfig();
  const { hasPermission } = useAuth();
  const canSales = hasPermission('Manage sales');
  const canOrders = hasPermission('Manage orders');
  const dyn = { marketer: marketers };
  if (!canSales && !canOrders) {
    return (
      <div className="bg-white rounded-3xl border border-amber-200 p-8 text-center text-sm text-slate-600">
        Your role does not include <strong>Manage sales</strong> or <strong>Manage orders</strong> permissions.
      </div>
    );
  }
  return (
    <div className="space-y-6">
      {canSales && (
      <RecordManager
        kind="sale"
        title="Sales"
        subtitle="Direct sales recorded by your business. Counted in total revenue."
        addLabel="Record Sale"
        emptyText="No sales recorded yet."
        dynamicOptions={dyn}
        fields={[
          { key: 'customer', label: 'Customer', placeholder: 'Customer name' },
          { key: 'amount', label: 'Amount', type: 'number', required: true },
          { key: 'date', label: 'Date', type: 'date' },
          { key: 'channel', label: 'Channel', type: 'select', options: ['In-store', 'Field Marketer', 'WhatsApp', 'Phone', 'Website', 'Email', 'Other'] },
          { key: 'marketer', label: 'Marketer', type: 'select' },
          { key: 'note', label: 'Note', type: 'textarea' }
        ]}
        columns={[
          { key: 'date', label: 'Date' },
          { key: 'customer', label: 'Customer' },
          { key: 'amount', label: 'Amount', render: (d) => <strong>{formatCurrency(Number(d.amount) || 0)}</strong> },
          { key: 'channel', label: 'Channel' },
          { key: 'marketer', label: 'Marketer' }
        ]}
      />
      )}
      {canOrders && (
      <RecordManager
        kind="order"
        title="Orders"
        subtitle="Customer orders. Fulfilled orders count toward revenue; pending ones appear on your overview."
        addLabel="New Order"
        emptyText="No orders yet."
        dynamicOptions={dyn}
        fields={[
          { key: 'customer', label: 'Customer', required: true },
          { key: 'items', label: 'Items / description' },
          { key: 'amount', label: 'Order value', type: 'number' },
          { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'Processing', 'Fulfilled', 'Cancelled'] },
          { key: 'date', label: 'Date', type: 'date' },
          { key: 'marketer', label: 'Marketer', type: 'select' }
        ]}
        columns={[
          { key: 'date', label: 'Date' },
          { key: 'customer', label: 'Customer' },
          { key: 'items', label: 'Items' },
          { key: 'amount', label: 'Value', render: (d) => formatCurrency(Number(d.amount) || 0) },
          { key: 'status', label: 'Status', render: (d) => <StatusBadge value={d.status || 'Pending'} /> }
        ]}
      />
      )}
    </div>
  );
};

/* -------------------------------- Enquiries -------------------------------- */
export const EnquiriesSection: React.FC = () => (
  <RecordManager
    kind="enquiry"
    title="Customer Enquiries"
    subtitle="Log customer questions from every channel and track whether ShotoraAI or your team handled them."
    addLabel="Log Enquiry"
    emptyText="No customer enquiries logged yet."
    fields={[
      { key: 'customer', label: 'Customer', required: true },
      { key: 'subject', label: 'Subject', required: true, span: 2 },
      { key: 'channel', label: 'Channel', type: 'select', options: ['WhatsApp', 'Phone', 'Web Chat', 'Email', 'Social Media', 'In-person'] },
      { key: 'handledBy', label: 'Handled by', type: 'select', options: ['AI', 'Human'] },
      { key: 'status', label: 'Status', type: 'select', options: ['Open', 'Resolved'] },
      { key: 'date', label: 'Date', type: 'date' },
      { key: 'details', label: 'Details', type: 'textarea' }
    ]}
    columns={[
      { key: 'date', label: 'Date' },
      { key: 'customer', label: 'Customer' },
      { key: 'subject', label: 'Subject' },
      { key: 'channel', label: 'Channel' },
      { key: 'handledBy', label: 'Handled by' },
      { key: 'status', label: 'Status', render: (d) => <StatusBadge value={d.status || 'Open'} /> }
    ]}
  />
);

/* ------------------------- Tasks & Team Activities ------------------------- */
export const TasksSection: React.FC<SectionProps> = ({ marketers }) => (
  <div className="space-y-6">
    <RecordManager
      kind="task"
      title="Tasks"
      subtitle="Pending tasks feed your dashboard notifications."
      addLabel="Add Task"
      emptyText="No tasks yet."
      fields={[
        { key: 'title', label: 'Task', required: true, span: 2 },
        { key: 'due', label: 'Due date', type: 'date' },
        { key: 'priority', label: 'Priority', type: 'select', options: ['Normal', 'High', 'Urgent'] },
        { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'Done'] },
        { key: 'assignee', label: 'Assignee' }
      ]}
      columns={[
        { key: 'title', label: 'Task' },
        { key: 'due', label: 'Due' },
        { key: 'priority', label: 'Priority', render: (d) => <StatusBadge value={d.priority || 'Normal'} /> },
        { key: 'assignee', label: 'Assignee' },
        { key: 'status', label: 'Status', render: (d) => <StatusBadge value={d.status || 'Pending'} /> }
      ]}
    />
    <RecordManager
      kind="activity"
      title="Marketing Team Activities"
      subtitle="Log what your marketing team is doing in the field and online."
      addLabel="Log Activity"
      emptyText="No team activity logged yet."
      dynamicOptions={{ marketer: marketers }}
      fields={[
        { key: 'marketer', label: 'Marketer', type: 'select' },
        { key: 'date', label: 'Date', type: 'date' },
        { key: 'activity', label: 'Activity', required: true, type: 'textarea' }
      ]}
      columns={[
        { key: 'date', label: 'Date' },
        { key: 'marketer', label: 'Marketer' },
        { key: 'activity', label: 'Activity' }
      ]}
    />
  </div>
);

/* ------------------------------ Business Settings ------------------------------ */
interface Profile {
  [key: string]: any;
  operatingHours: Record<string, { closed: boolean; open: string; close: string }>;
  brand: Record<string, string>;
  billing: Record<string, any>;
}

export const SETTINGS_TABS: { id: string; label: string }[] = [
  { id: 'profile', label: 'Company Profile' },
  { id: 'registration', label: 'Registration & Industry' },
  { id: 'locations', label: 'Branches & Locations' },
  { id: 'departments', label: 'Departments' },
  { id: 'employees', label: 'Employees' },
  { id: 'roles', label: 'Roles & Permissions' },
  { id: 'hours', label: 'Operating Hours' },
  { id: 'brand', label: 'Brand Identity' },
  { id: 'social', label: 'Social Accounts' },
  { id: 'billing', label: 'Payment & Billing' }
];

function useNames(kind: string, key = 'name') {
  const [names, setNames] = useState<string[]>([]);
  const load = useCallback(async () => {
    const r = await tenantFetch<{ records: { data: Record<string, any> }[] }>(`/records/${kind}`);
    if (r.ok) setNames((r.data.records || []).map((x) => String(x.data[key] || '')).filter(Boolean));
  }, [kind, key]);
  useEffect(() => {
    load();
  }, [load]);
  return { names, reload: load };
}

interface SettingsProps {
  sub: string;
  companyName: string;
  email: string;
  subscriptionLabel: string;
  onUpgrade: () => void;
}

export const SettingsSection: React.FC<SettingsProps> = ({ sub, companyName, email, subscriptionLabel, onUpgrade }) => {
  const toast = useToast();
  const { employee, hasPermission } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [saving, setSaving] = useState(false);
  const roles = useNames('role');
  const departments = useNames('department');
  const branches = useNames('branch');

  const canTab = (id: string) => {
    if (!employee) return true;
    if (id === 'employees') return hasPermission('Manage employees');
    if (id === 'roles') return false;
    if (id === 'social') return hasPermission('Manage campaigns', 'Manage settings');
    if (id === 'billing') return hasPermission('Manage billing');
    return hasPermission('Manage settings');
  };

  const visibleTabs = SETTINGS_TABS.filter((t) => canTab(t.id));

  useEffect(() => {
    tenantFetch<{ profile: Profile }>('/profile').then((r) => {
      if (r.ok) {
        const p = r.data.profile;
        setProfile({ ...p, tradingName: p.tradingName || companyName });
      }
    });
  }, [companyName]);

  const save = async (patch: Record<string, any>, message = 'Settings saved.') => {
    setSaving(true);
    const r = await tenantFetch<{ profile: Profile }>('/profile', { method: 'PUT', body: patch });
    setSaving(false);
    if (r.ok) {
      setProfile(r.data.profile);
      toast.success(message);
    } else {
      toast.error(r.data.message || 'Unable to save settings.');
    }
  };

  const setField = (key: string, value: any) => setProfile((p) => (p ? { ...p, [key]: value } : p));
  const setNested = (group: 'brand' | 'billing', key: string, value: any) =>
    setProfile((p) => (p ? { ...p, [group]: { ...p[group], [key]: value } } : p));

  const onLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast.error('Please choose an image file.');
    if (file.size > 800 * 1024) return toast.error('Logo must be under 800 KB.');
    const reader = new FileReader();
    reader.onload = () => setField('logoUrl', String(reader.result));
    reader.readAsDataURL(file);
  };

  const SaveBar = ({ patch, label }: { patch: () => Record<string, any>; label?: string }) => (
    <div className="flex justify-end pt-2">
      <button
        type="button"
        disabled={saving}
        onClick={() => save(patch(), label)}
        className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-full disabled:opacity-50"
      >
        <Save className="w-4 h-4" />
        <span>{saving ? 'Saving...' : 'Save Changes'}</span>
      </button>
    </div>
  );

  const panel = (title: string, subtitle: string, body: React.ReactNode) => (
    <section className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
      <div>
        <h2 className="text-lg font-black font-display text-pryce-navy">{title}</h2>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>
      {body}
    </section>
  );

  let content: React.ReactNode;

  if (!canTab(sub)) {
    content = (
      <section className="bg-white rounded-3xl border border-amber-200 p-8 text-center space-y-2">
        <h3 className="text-base font-black text-pryce-navy">Restricted by Role</h3>
        <p className="text-xs sm:text-sm text-slate-500">
          {sub === 'roles'
            ? 'Only the company owner can create or modify roles & permissions.'
            : 'Your assigned role does not have permission to view or edit this settings section.'}
        </p>
      </section>
    );
  } else if (['profile', 'registration', 'hours', 'brand', 'billing'].includes(sub) && !profile) {
    content = <div className="h-48 rounded-3xl bg-slate-100 animate-pulse" />;
  } else if (sub === 'profile' && profile) {
    content = panel(
      'Company Profile',
      'How your business appears across the platform.',
      <>
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
            {profile.logoUrl ? <img src={profile.logoUrl} alt="Company logo" className="w-full h-full object-contain" /> : <Building2 className="w-8 h-8 text-slate-300" />}
          </div>
          <div className="space-x-2">
            <label className="inline-flex items-center space-x-1.5 cursor-pointer bg-blue-50 hover:bg-blue-100 text-[#1d4ed8] font-bold text-xs px-4 py-2 rounded-full">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload logo</span>
              <input type="file" accept="image/*" className="hidden" onChange={onLogo} />
            </label>
            {profile.logoUrl && (
              <button type="button" onClick={() => setField('logoUrl', '')} className="text-xs font-semibold text-rose-600">
                Remove
              </button>
            )}
            <p className="text-[11px] text-slate-400 mt-1">PNG, JPG or SVG, max 800 KB.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Trading / display name"><input className={inputCls} value={profile.tradingName} onChange={(e) => setField('tradingName', e.target.value)} /></Field>
          <Field label="Business phone"><input className={inputCls} value={profile.phone} onChange={(e) => setField('phone', e.target.value)} /></Field>
          <Field label="Website"><input className={inputCls} placeholder="https://" value={profile.website} onChange={(e) => setField('website', e.target.value)} /></Field>
          <Field label="Account email"><input className={`${inputCls} bg-slate-50`} value={email} disabled /></Field>
          <Field label="About the business" wide>
            <textarea rows={4} className={inputCls} value={profile.description} onChange={(e) => setField('description', e.target.value)} />
          </Field>
        </div>
        <SaveBar patch={() => ({ logoUrl: profile.logoUrl, tradingName: profile.tradingName, phone: profile.phone, website: profile.website, description: profile.description })} />
      </>
    );
  } else if (sub === 'registration' && profile) {
    content = panel(
      'Registration, Industry & Category',
      'Legal and classification details for your business.',
      <>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Business registration number (e.g. RC)"><input className={inputCls} value={profile.registrationNumber} onChange={(e) => setField('registrationNumber', e.target.value)} /></Field>
          <Field label="Tax identification number"><input className={inputCls} value={profile.taxId} onChange={(e) => setField('taxId', e.target.value)} /></Field>
          <Field label="Date of incorporation"><input type="date" className={inputCls} value={profile.incorporationDate} onChange={(e) => setField('incorporationDate', e.target.value)} /></Field>
          <Field label="Country"><input className={inputCls} value={profile.country} onChange={(e) => setField('country', e.target.value)} /></Field>
          <Field label="Industry">
            <select className={inputCls} value={profile.industry} onChange={(e) => setField('industry', e.target.value)}>
              <option value="">Select industry</option>
              {INDUSTRIES.map((i) => <option key={i}>{i}</option>)}
            </select>
          </Field>
          <Field label="Business category">
            <select className={inputCls} value={profile.category} onChange={(e) => setField('category', e.target.value)}>
              <option value="">Select category</option>
              {CATEGORIES.map((i) => <option key={i}>{i}</option>)}
            </select>
          </Field>
          <Field label="Registered address" wide><textarea rows={2} className={inputCls} value={profile.registeredAddress} onChange={(e) => setField('registeredAddress', e.target.value)} /></Field>
        </div>
        <SaveBar patch={() => ({ registrationNumber: profile.registrationNumber, taxId: profile.taxId, incorporationDate: profile.incorporationDate, country: profile.country, industry: profile.industry, category: profile.category, registeredAddress: profile.registeredAddress })} />
      </>
    );
  } else if (sub === 'locations') {
    content = (
      <RecordManager
        kind="branch"
        title="Branches & Locations"
        subtitle="Offices, shops and warehouses your business operates from."
        addLabel="Add Branch"
        emptyText="No branches added yet."
        onChanged={branches.reload}
        fields={[
          { key: 'name', label: 'Branch name', required: true },
          { key: 'city', label: 'City / State' },
          { key: 'address', label: 'Address', span: 2 },
          { key: 'phone', label: 'Phone' },
          { key: 'manager', label: 'Branch manager' }
        ]}
        columns={[
          { key: 'name', label: 'Branch' },
          { key: 'city', label: 'City / State' },
          { key: 'address', label: 'Address' },
          { key: 'phone', label: 'Phone' },
          { key: 'manager', label: 'Manager' }
        ]}
      />
    );
  } else if (sub === 'departments') {
    content = (
      <RecordManager
        kind="department"
        title="Departments"
        subtitle="Organise your teams."
        addLabel="Add Department"
        emptyText="No departments yet."
        onChanged={departments.reload}
        fields={[
          { key: 'name', label: 'Department', required: true },
          { key: 'head', label: 'Head of department' },
          { key: 'description', label: 'Description', type: 'textarea' }
        ]}
        columns={[
          { key: 'name', label: 'Department' },
          { key: 'head', label: 'Head' },
          { key: 'description', label: 'Description' }
        ]}
      />
    );
  } else if (sub === 'employees') {
    content = (
      <RecordManager
        kind="employee"
        title="Employee Management"
        subtitle="Your internal staff. Set an email and password to let an employee sign in at /login with their role permissions."
        addLabel="Add Employee"
        emptyText="No employees added yet."
        dynamicOptions={{ role: roles.names, department: departments.names, branch: branches.names }}
        fields={[
          { key: 'name', label: 'Full name', required: true },
          { key: 'email', label: 'Work Email', type: 'email', placeholder: 'employee@company.com' },
          { key: 'phone', label: 'Phone' },
          { key: 'jobTitle', label: 'Job title' },
          { key: 'role', label: 'Role', type: 'select' },
          { key: 'department', label: 'Department', type: 'select' },
          { key: 'branch', label: 'Branch', type: 'select' },
          { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Invited', 'Inactive'] },
          {
            key: 'password',
            label: 'Portal Login Password (min 8 chars)',
            type: 'password',
            placeholder: 'Set password to grant employee login access',
            span: 2
          }
        ]}
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'email', label: 'Email' },
          { key: 'role', label: 'Role' },
          { key: 'department', label: 'Department' },
          { key: 'loginEnabled', label: 'Portal Login', render: (d) => <StatusBadge value={d.loginEnabled ? 'Enabled' : 'No Login'} /> },
          { key: 'status', label: 'Status', render: (d) => <StatusBadge value={d.status || 'Active'} /> }
        ]}
      />
    );
  } else if (sub === 'roles') {
    content = (
      <RecordManager
        kind="role"
        title="Roles & Permissions"
        subtitle="Define what each role can do. Assign roles to employees."
        addLabel="Create Role"
        emptyText="No roles defined yet."
        onChanged={roles.reload}
        fields={[
          { key: 'name', label: 'Role name', required: true },
          { key: 'description', label: 'Description' },
          { key: 'permissions', label: 'Permissions', type: 'multicheck', options: PERMISSIONS }
        ]}
        columns={[
          { key: 'name', label: 'Role' },
          { key: 'description', label: 'Description' },
          {
            key: 'permissions',
            label: 'Permissions',
            render: (d) => <span className="text-xs text-slate-500">{(d.permissions || []).length} granted</span>
          }
        ]}
      />
    );
  } else if (sub === 'hours' && profile) {
    content = panel(
      'Business Operating Hours',
      'Used by ShotoraAI to tell customers when your team is available.',
      <>
        <Field label="Timezone"><input className={inputCls} value={profile.timezone} onChange={(e) => setField('timezone', e.target.value)} /></Field>
        <div className="space-y-2">
          {DAYS.map(([key, label]) => {
            const h = profile.operatingHours[key];
            const update = (patch: Partial<typeof h>) =>
              setProfile({ ...profile, operatingHours: { ...profile.operatingHours, [key]: { ...h, ...patch } } });
            return (
              <div key={key} className="grid grid-cols-[88px_1fr] sm:grid-cols-[110px_auto_1fr] items-center gap-3 p-3 rounded-2xl bg-slate-50/70">
                <span className="text-sm font-bold text-slate-700">{label}</span>
                <label className="flex items-center space-x-2 text-xs text-slate-600">
                  <input type="checkbox" checked={h.closed} onChange={(e) => update({ closed: e.target.checked })} />
                  <span>Closed</span>
                </label>
                {!h.closed && (
                  <div className="flex items-center gap-2 col-span-2 sm:col-span-1">
                    <input type="time" className={inputCls} value={h.open} onChange={(e) => update({ open: e.target.value })} />
                    <span className="text-xs text-slate-400">to</span>
                    <input type="time" className={inputCls} value={h.close} onChange={(e) => update({ close: e.target.value })} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <SaveBar patch={() => ({ timezone: profile.timezone, operatingHours: profile.operatingHours })} label="Operating hours saved." />
      </>
    );
  } else if (sub === 'brand' && profile) {
    content = panel(
      'Brand Identity & Guidelines',
      'Your marketers and AI tools use this to stay on-brand.',
      <>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Primary colour">
            <div className="flex items-center gap-2">
              <input type="color" className="w-12 h-10 rounded-lg border border-slate-200" value={profile.brand.primaryColor} onChange={(e) => setNested('brand', 'primaryColor', e.target.value)} />
              <input className={inputCls} value={profile.brand.primaryColor} onChange={(e) => setNested('brand', 'primaryColor', e.target.value)} />
            </div>
          </Field>
          <Field label="Secondary colour">
            <div className="flex items-center gap-2">
              <input type="color" className="w-12 h-10 rounded-lg border border-slate-200" value={profile.brand.secondaryColor} onChange={(e) => setNested('brand', 'secondaryColor', e.target.value)} />
              <input className={inputCls} value={profile.brand.secondaryColor} onChange={(e) => setNested('brand', 'secondaryColor', e.target.value)} />
            </div>
          </Field>
          <Field label="Brand tagline" wide><input className={inputCls} value={profile.brand.tagline} onChange={(e) => setNested('brand', 'tagline', e.target.value)} /></Field>
          <Field label="Tone of voice" wide><input className={inputCls} placeholder="e.g. Friendly, professional, concise" value={profile.brand.toneOfVoice} onChange={(e) => setNested('brand', 'toneOfVoice', e.target.value)} /></Field>
          <Field label="Brand guidelines" wide>
            <textarea rows={6} className={inputCls} placeholder="Messaging rules, dos and don'ts, approved claims, pricing language…" value={profile.brand.guidelines} onChange={(e) => setNested('brand', 'guidelines', e.target.value)} />
          </Field>
        </div>
        <div className="rounded-2xl p-4 text-white text-sm font-bold" style={{ background: `linear-gradient(135deg, ${profile.brand.primaryColor}, ${profile.brand.secondaryColor})` }}>
          {profile.tradingName || companyName}
          <div className="text-xs font-normal opacity-80">{profile.brand.tagline || 'Your brand tagline preview'}</div>
        </div>
        <SaveBar patch={() => ({ brand: profile.brand })} label="Brand identity saved." />
      </>
    );
  } else if (sub === 'social') {
    content = (
      <RecordManager
        kind="social"
        title="Connected Social Media Accounts"
        subtitle="Register the accounts your marketing team manages. Follower and engagement numbers power your dashboard."
        addLabel="Connect Account"
        emptyText="No social accounts connected yet."
        fields={[
          { key: 'platform', label: 'Platform', type: 'select', options: PLATFORMS, required: true },
          { key: 'handle', label: 'Handle / page URL' },
          { key: 'followers', label: 'Followers', type: 'number' },
          { key: 'engagement', label: 'Engagement rate (%)', type: 'number' },
          { key: 'status', label: 'Status', type: 'select', options: ['Connected', 'Disconnected'] }
        ]}
        columns={[
          { key: 'platform', label: 'Platform' },
          { key: 'handle', label: 'Handle' },
          { key: 'followers', label: 'Followers', render: (d) => Number(d.followers || 0).toLocaleString() },
          { key: 'engagement', label: 'Engagement', render: (d) => `${Number(d.engagement || 0)}%` },
          { key: 'status', label: 'Status', render: (d) => <StatusBadge value={d.status || 'Connected'} /> }
        ]}
      />
    );
  } else if (sub === 'billing' && profile) {
    content = panel(
      'Payment & Billing Settings',
      'Invoice details and your Pryce subscription.',
      <>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-[#2563eb] to-pryce-navy text-white">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-blue-200 font-bold">Current plan</div>
            <div className="text-lg font-black font-display">{subscriptionLabel}</div>
          </div>
          <button type="button" onClick={onUpgrade} className="inline-flex items-center justify-center space-x-1.5 bg-white text-[#1d4ed8] font-bold text-xs px-5 py-2.5 rounded-full">
            <span>Change / Upgrade plan</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Billing email"><input type="email" className={inputCls} value={profile.billing.billingEmail} onChange={(e) => setNested('billing', 'billingEmail', e.target.value)} /></Field>
          <Field label="Tax / VAT number"><input className={inputCls} value={profile.billing.taxId} onChange={(e) => setNested('billing', 'taxId', e.target.value)} /></Field>
          <Field label="Preferred payment method">
            <select className={inputCls} value={profile.billing.preferredMethod} onChange={(e) => setNested('billing', 'preferredMethod', e.target.value)}>
              {['Bank Transfer', 'Card', 'Direct Debit', 'USSD', 'Cheque'].map((m) => <option key={m}>{m}</option>)}
            </select>
          </Field>
          <Field label="Auto-renew subscription">
            <label className="flex items-center space-x-2 text-sm text-slate-700 py-2">
              <input type="checkbox" checked={Boolean(profile.billing.autoRenew)} onChange={(e) => setNested('billing', 'autoRenew', e.target.checked)} />
              <span>Renew automatically</span>
            </label>
          </Field>
          <Field label="Billing address" wide><textarea rows={2} className={inputCls} value={profile.billing.billingAddress} onChange={(e) => setNested('billing', 'billingAddress', e.target.value)} /></Field>
          <Field label="Invoice notes" wide><textarea rows={2} className={inputCls} value={profile.billing.invoiceNotes} onChange={(e) => setNested('billing', 'invoiceNotes', e.target.value)} /></Field>
        </div>
        <SaveBar patch={() => ({ billing: profile.billing })} label="Billing settings saved." />
      </>
    );
  } else {
    content = <p className="text-sm text-slate-500">Select a settings section.</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {visibleTabs.map((t) => (
          <Link
            key={t.id}
            to={`/dashboard/settings/${t.id}`}
            className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold transition-colors ${
              sub === t.id ? 'bg-[#2563eb] text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-blue-50'
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>
      {content}
    </div>
  );
};
