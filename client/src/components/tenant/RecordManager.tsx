import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Pencil, Trash2, X, Eye, EyeOff } from 'lucide-react';
import { tenantFetch, useTenantRecords, TenantRecordRow } from '../../lib/tenantApi';
import { useToast } from '../../context/ToastContext';

export interface RecordField {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'select' | 'textarea' | 'email' | 'password' | 'multicheck';
  options?: string[];
  required?: boolean;
  placeholder?: string;
  defaultValue?: string | number | string[];
  span?: 1 | 2;
}

export interface RecordColumn {
  key: string;
  label: string;
  render?: (data: Record<string, any>, row: TenantRecordRow) => React.ReactNode;
}

interface Props {
  kind: string;
  title: string;
  subtitle?: string;
  addLabel: string;
  emptyText: string;
  fields: RecordField[];
  columns: RecordColumn[];
  dynamicOptions?: Record<string, string[]>;
  onChanged?: () => void;
  header?: React.ReactNode;
}

const badge = (value: string) => {
  const v = (value || '').toLowerCase();
  const cls =
    ['fulfilled', 'resolved', 'done', 'connected', 'active', 'high'].includes(v) && v !== 'high'
      ? 'bg-emerald-50 text-emerald-700'
      : ['pending', 'open', 'processing', 'normal', 'invited'].includes(v)
      ? 'bg-amber-50 text-amber-700'
      : ['cancelled', 'disconnected', 'inactive', 'high', 'urgent'].includes(v)
      ? 'bg-rose-50 text-rose-700'
      : 'bg-blue-50 text-[#1d4ed8]';
  return <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${cls}`}>{value || '—'}</span>;
};

export const StatusBadge = ({ value }: { value: string }) => badge(value);

export const RecordManager: React.FC<Props> = ({
  kind,
  title,
  subtitle,
  addLabel,
  emptyText,
  fields,
  columns,
  dynamicOptions,
  onChanged,
  header
}) => {
  const toast = useToast();
  const { records, loading, reload } = useTenantRecords(kind);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  const initialForm = useMemo(() => {
    const f: Record<string, any> = {};
    fields.forEach((fl) => {
      if (fl.defaultValue !== undefined) f[fl.key] = fl.defaultValue;
      else if (fl.type === 'select') f[fl.key] = (dynamicOptions?.[fl.key] || fl.options || [''])[0] ?? '';
      else if (fl.type === 'multicheck') f[fl.key] = [];
      else if (fl.type === 'date') f[fl.key] = new Date().toISOString().slice(0, 10);
      else f[fl.key] = '';
    });
    return f;
  }, [fields, dynamicOptions]);

  const openCreate = () => {
    setEditingId(null);
    setForm(initialForm);
    setOpen(true);
  };

  const openEdit = (row: TenantRecordRow) => {
    setEditingId(row.id);
    const next: Record<string, any> = { ...initialForm, ...row.data };
    fields.forEach((fl) => {
      if (fl.type === 'password') next[fl.key] = '';
    });
    setForm(next);
    setOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload: Record<string, any> = {};
    fields.forEach((fl) => {
      const v = form[fl.key];
      if (fl.type === 'password') {
        if (typeof v === 'string' && v.trim() !== '') payload[fl.key] = v;
      } else {
        payload[fl.key] = fl.type === 'number' ? Number(v) || 0 : v;
      }
    });
    const r = await tenantFetch(editingId ? `/records/${kind}/${editingId}` : `/records/${kind}`, {
      method: editingId ? 'PUT' : 'POST',
      body: payload
    });
    setSaving(false);
    if (r.ok) {
      toast.success(editingId ? 'Changes saved.' : 'Saved to your workspace.');
      setOpen(false);
      await reload();
      onChanged?.();
    } else {
      toast.error(r.data.message || 'Unable to save.');
    }
  };

  const remove = async (row: TenantRecordRow) => {
    if (!window.confirm('Delete this record? This cannot be undone.')) return;
    const r = await tenantFetch(`/records/${kind}/${row.id}`, { method: 'DELETE' });
    if (r.ok) {
      toast.success('Record deleted.');
      await reload();
      onChanged?.();
    } else {
      toast.error(r.data.message || 'Unable to delete.');
    }
  };

  const inputCls =
    'w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb] bg-white';

  return (
    <section className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black font-display text-pryce-navy">{title}</h2>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={openCreate}
          className="inline-flex items-center justify-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-4 py-2.5 rounded-full shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{addLabel}</span>
        </motion.button>
      </div>

      {header}

      {loading ? (
        <div className="h-24 rounded-2xl bg-slate-50 animate-pulse" />
      ) : records.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3 bg-slate-50/50">
          <p className="text-sm font-semibold text-slate-700">{emptyText}</p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center space-x-1.5 bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{addLabel}</span>
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[560px]">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {columns.map((c) => (
                  <th key={c.key} className="py-3 px-3">
                    {c.label}
                  </th>
                ))}
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {records.map((row) => (
                <tr key={row.id} className="hover:bg-[#eef4ff]/60 transition-colors">
                  {columns.map((c) => (
                    <td key={c.key} className="py-3 px-3 text-slate-700">
                      {c.render
                        ? c.render(row.data, row)
                        : Array.isArray(row.data[c.key])
                        ? row.data[c.key].join(', ')
                        : String(row.data[c.key] ?? '—')}
                    </td>
                  ))}
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(row)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-[#2563eb] hover:bg-blue-50"
                      title="Edit"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(row)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
            >
              <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
                <h3 className="font-bold text-base">{editingId ? `Edit — ${title}` : addLabel}</h3>
                <button type="button" onClick={() => setOpen(false)} className="text-white/80 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={submit} className="p-6 space-y-3 overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {fields.map((fl) => {
                    const opts = dynamicOptions?.[fl.key] || fl.options || [];
                    return (
                      <div key={fl.key} className={fl.span === 2 || fl.type === 'textarea' || fl.type === 'multicheck' ? 'sm:col-span-2' : ''}>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          {fl.label}
                          {fl.required && <span className="text-rose-500"> *</span>}
                        </label>
                        {fl.type === 'select' ? (
                          <select
                            value={form[fl.key] ?? ''}
                            onChange={(e) => setForm({ ...form, [fl.key]: e.target.value })}
                            className={inputCls}
                          >
                            {fl.key in (dynamicOptions || {}) && <option value="">— None —</option>}
                            {opts.map((o) => (
                              <option key={o} value={o}>
                                {o}
                              </option>
                            ))}
                          </select>
                        ) : fl.type === 'textarea' ? (
                          <textarea
                            rows={3}
                            value={form[fl.key] ?? ''}
                            placeholder={fl.placeholder}
                            onChange={(e) => setForm({ ...form, [fl.key]: e.target.value })}
                            className={inputCls}
                          />
                        ) : fl.type === 'multicheck' ? (
                          <div className="grid grid-cols-2 gap-1.5 p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                            {opts.map((o) => {
                              const checked = (form[fl.key] || []).includes(o);
                              return (
                                <label key={o} className="flex items-center space-x-2 text-xs text-slate-700">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      setForm({
                                        ...form,
                                        [fl.key]: checked
                                          ? (form[fl.key] || []).filter((x: string) => x !== o)
                                          : [...(form[fl.key] || []), o]
                                      })
                                    }
                                  />
                                  <span>{o}</span>
                                </label>
                              );
                            })}
                          </div>
                        ) : fl.type === 'password' ? (
                          <div className="relative">
                            <input
                              required={fl.required && !editingId}
                              type={showPasswords[fl.key] ? 'text' : 'password'}
                              value={form[fl.key] ?? ''}
                              placeholder={editingId ? 'Leave blank to keep current password' : fl.placeholder}
                              onChange={(e) => setForm({ ...form, [fl.key]: e.target.value })}
                              className={`${inputCls} pr-10`}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPasswords((prev) => ({ ...prev, [fl.key]: !prev[fl.key] }))}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                              aria-label={showPasswords[fl.key] ? 'Hide password' : 'Show password'}
                            >
                              {showPasswords[fl.key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        ) : (
                          <input
                            required={fl.required}
                            type={fl.type === 'number' ? 'number' : fl.type === 'date' ? 'date' : fl.type === 'email' ? 'email' : 'text'}
                            min={fl.type === 'number' ? 0 : undefined}
                            step={fl.type === 'number' ? 'any' : undefined}
                            value={form[fl.key] ?? ''}
                            placeholder={fl.placeholder}
                            onChange={(e) => setForm({ ...form, [fl.key]: e.target.value })}
                            className={inputCls}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-end space-x-2 pt-2">
                  <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-600">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-full disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
