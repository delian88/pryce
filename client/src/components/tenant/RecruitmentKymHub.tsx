import React, { useEffect, useMemo, useState } from 'react';
import {
  UserPlus,
  ShieldCheck,
  FileCheck2,
  Upload,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  EyeOff,
  X,
  KeyRound,
  QrCode,
  Building2,
  Phone,
  MapPin,
  CreditCard,
  AlertTriangle,
  Pencil,
  Mail,
  Copy
} from 'lucide-react';
import { tenantFetch, useTenantRecords, TenantRecordRow } from '../../lib/tenantApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

type KymStatus = 'Pending Submission' | 'Under Review' | 'Verified' | 'Resubmit Required';
const KYM_STATUSES: KymStatus[] = ['Pending Submission', 'Under Review', 'Verified', 'Resubmit Required'];

const STATUS_BADGE: Record<KymStatus, string> = {
  'Pending Submission': 'bg-slate-100 text-slate-700',
  'Under Review': 'bg-amber-50 text-amber-700 border border-amber-200',
  Verified: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  'Resubmit Required': 'bg-rose-50 text-rose-700 border border-rose-200'
};

const inputCls =
  'w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb] bg-white';

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Read error'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image'));
        img.onload = () => {
          const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(String(reader.result));
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
      return;
    }
    if (file.size > 850 * 1024) {
      reject(new Error('PDF/document must be under 850 KB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Read error'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

const emptyRecruitForm = () => ({
  fullName: '',
  email: '',
  phone: '',
  dob: '',
  gender: 'Prefer not to say',
  address: '',
  cityState: '',
  role: 'Field Marketer',
  portalRole: 'Field Marketer',
  employmentType: 'Full-Time',
  territory: '',
  commissionRate: '5',
  idType: 'NIN Slip',
  idNumber: '',
  guarantorName: '',
  guarantorPhone: '',
  guarantorRelationship: '',
  emergencyContact: '',
  bankName: '',
  accountNumber: '',
  accountName: '',
  password: '',
  passportPhoto: '',
  govIdDoc: '',
  proofOfAddressDoc: '',
  signedNdaDoc: ''
});

const DocPreviewCard: React.FC<{ label: string; src?: string }> = ({ label, src }) => (
  <div className="rounded-2xl border border-slate-200 p-3 bg-slate-50/70 space-y-2">
    <div className="flex items-center justify-between text-xs">
      <span className="font-bold text-pryce-navy">{label}</span>
      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${src ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>
        {src ? 'Uploaded' : 'Missing'}
      </span>
    </div>
    {src ? (
      src.startsWith('data:image') ? (
        <img src={src} alt={label} className="w-full h-36 object-cover rounded-xl border border-slate-200 bg-white" />
      ) : (
        <a
          href={src}
          download={`${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`}
          className="inline-flex items-center space-x-1.5 text-xs font-bold text-[#2563eb] hover:underline py-2"
        >
          <FileCheck2 className="w-4 h-4" />
          <span>Download Uploaded Document</span>
        </a>
      )
    ) : (
      <div className="h-20 rounded-xl border border-dashed border-slate-300 flex items-center justify-center text-[11px] text-slate-400">
        Not uploaded yet
      </div>
    )}
  </div>
);

/* ========================= 1. COMPANY RECRUITMENT & KYM HUB ========================= */
export const RecruitmentKymHub: React.FC<{ searchQuery?: string; openRecruitTrigger?: number }> = ({
  searchQuery = '',
  openRecruitTrigger = 0
}) => {
  const { refreshProfile } = useAuth();
  const toast = useToast();
  const { records, loading, reload } = useTenantRecords('marketer_kym');
  const rolesData = useTenantRecords('role');

  const [statusFilter, setStatusFilter] = useState<'All' | KymStatus>('All');
  const [showRecruitModal, setShowRecruitModal] = useState(false);
  const [editingMarketerId, setEditingMarketerId] = useState<string | null>(null);
  const [showPass, setShowPass] = useState(false);
  const [showDossierPass, setShowDossierPass] = useState(false);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyRecruitForm);
  const [saving, setSaving] = useState(false);

  const [inspectRow, setInspectRow] = useState<TenantRecordRow | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [reviewing, setReviewing] = useState(false);

  useEffect(() => {
    if (openRecruitTrigger > 0) {
      setEditingMarketerId(null);
      setForm(emptyRecruitForm());
      setShowPass(false);
      setShowRecruitModal(true);
    }
  }, [openRecruitTrigger]);

  const openEditMarketer = (row: TenantRecordRow) => {
    const d = row.data || {};
    setEditingMarketerId(row.id);
    setShowPass(false);
    setForm({
      ...emptyRecruitForm(),
      ...d,
      portalRole: String(d.portalRole || 'Field Marketer'),
      password: ''
    });
    setShowRecruitModal(true);
  };

  const handleResendCredentials = async (row: TenantRecordRow) => {
    setResendingId(row.id);
    const r = await tenantFetch(`/marketers/${row.id}/resend-credentials`, { method: 'POST' });
    setResendingId(null);
    if (r.ok) {
      toast.success(r.data.message || 'Login credentials sent!');
      await reload();
    } else {
      toast.error(r.data.message || 'Could not resend credentials.');
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      const st = (r.data.kymStatus || 'Pending Submission') as KymStatus;
      if (statusFilter !== 'All' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        String(r.data.fullName || '').toLowerCase().includes(q) ||
        String(r.data.email || '').toLowerCase().includes(q) ||
        String(r.data.territory || '').toLowerCase().includes(q) ||
        String(r.data.qrId || '').toLowerCase().includes(q)
      );
    });
  }, [records, statusFilter, searchQuery]);

  const counts = useMemo(() => {
    const c = { total: records.length, verified: 0, review: 0, pending: 0 };
    records.forEach((r) => {
      const st = r.data.kymStatus || 'Pending Submission';
      if (st === 'Verified') c.verified += 1;
      else if (st === 'Under Review') c.review += 1;
      else c.pending += 1;
    });
    return c;
  }, [records]);

  const handleDocUpload = async (field: 'passportPhoto' | 'govIdDoc' | 'proofOfAddressDoc' | 'signedNdaDoc', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      setForm((prev) => ({ ...prev, [field]: dataUrl }));
      toast.success('Document attached.');
    } catch (err: any) {
      toast.error(err?.message || 'Could not process document.');
    } finally {
      e.target.value = '';
    }
  };

  const handleRecruitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const r = editingMarketerId
      ? await tenantFetch(`/marketers/${editingMarketerId}`, { method: 'PUT', body: form })
      : await tenantFetch('/marketers/recruit', { method: 'POST', body: form });
    setSaving(false);
    if (r.ok) {
      toast.success(r.data.message || (editingMarketerId ? 'Marketer profile updated!' : 'Marketer recruited!'));
      setShowRecruitModal(false);
      setEditingMarketerId(null);
      setForm(emptyRecruitForm());
      await reload();
      await refreshProfile();
    } else {
      toast.error(r.data.message || 'Unable to save marketer.');
    }
  };

  const handleReviewStatus = async (status: KymStatus) => {
    if (!inspectRow) return;
    setReviewing(true);
    const r = await tenantFetch(`/marketers/${inspectRow.id}/kym-status`, {
      method: 'PATCH',
      body: { status, reviewNote }
    });
    setReviewing(false);
    if (r.ok) {
      toast.success(r.data.message || `KYM marked as ${status}.`);
      setInspectRow(r.data.record || null);
      setReviewNote('');
      await reload();
      await refreshProfile();
    } else {
      toast.error(r.data.message || 'Unable to update KYM status.');
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Recruited Marketers</div>
          <div className="text-2xl font-black font-display text-pryce-navy mt-1">{counts.total}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">KYM Verified</div>
          <div className="text-2xl font-black font-display text-emerald-600 mt-1">{counts.verified}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Under Review</div>
          <div className="text-2xl font-black font-display text-amber-600 mt-1">{counts.review}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Pending KYM Docs</div>
          <div className="text-2xl font-black font-display text-slate-600 mt-1">{counts.pending}</div>
        </div>
      </div>

      {/* Main Recruitment & KYM Table Card */}
      <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', ...KYM_STATUSES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  statusFilter === st ? 'bg-[#2563eb] text-white' : 'bg-slate-100 text-slate-600 hover:bg-blue-50'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingMarketerId(null);
              setForm(emptyRecruitForm());
              setShowPass(false);
              setShowRecruitModal(true);
            }}
            className="inline-flex items-center justify-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-5 py-2.5 rounded-full shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            <span>Recruit Marketer</span>
          </button>
        </div>

        {loading ? (
          <div className="h-28 rounded-2xl bg-slate-50 animate-pulse" />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3 bg-slate-50/50">
            <p className="text-sm font-bold text-pryce-navy">No recruited marketers in this view yet</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Use the professional Marketer Recruitment form to onboard marketers with guarantor &amp; bank details, provision their portal login, and verify their KYM documents.
            </p>
            <button
              type="button"
              onClick={() => setShowRecruitModal(true)}
              className="inline-flex items-center space-x-1.5 bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Recruit First Marketer</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px] text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-3">Marketer</th>
                  <th className="py-3 px-3">Role &amp; Territory</th>
                  <th className="py-3 px-3">QR Digital ID</th>
                  <th className="py-3 px-3">Portal Login</th>
                  <th className="py-3 px-3">KYM Status</th>
                  <th className="py-3 px-3 text-right">Dossier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((row) => {
                  const d = row.data;
                  const st = (KYM_STATUSES.includes(d.kymStatus) ? d.kymStatus : 'Pending Submission') as KymStatus;
                  const docCount = [d.passportPhoto, d.govIdDoc, d.proofOfAddressDoc, d.signedNdaDoc].filter(Boolean).length;
                  return (
                    <tr key={row.id} className="hover:bg-[#eef4ff]/60 transition-colors">
                      <td className="py-3 px-3">
                        <div className="flex items-center space-x-2.5">
                          {d.passportPhoto ? (
                            <img src={d.passportPhoto} alt="" className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-blue-50 text-[#1d4ed8] font-bold text-xs flex items-center justify-center shrink-0">
                              {String(d.fullName || 'M').slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-pryce-navy">{d.fullName}</div>
                            <div className="text-[11px] text-slate-500">{d.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-700">{d.role || 'Field Marketer'}</div>
                        <div className="text-[11px] text-slate-400">{d.territory || d.cityState || '—'}</div>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs font-bold text-[#2563eb]">{d.qrId || '—'}</td>
                      <td className="py-3 px-3">
                        <span className={`inline-flex items-center space-x-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${d.loginEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                          <KeyRound className="w-3 h-3" />
                          <span>{d.loginEnabled ? (d.portalRole || 'Field Marketer') : 'Not Set'}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${STATUS_BADGE[st]}`}>{st}</span>
                        <div className="text-[10px] text-slate-400 mt-0.5">{docCount}/4 docs uploaded</div>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditMarketer(row)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#2563eb] hover:bg-blue-50"
                            title="Edit profile, role & password"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={resendingId === row.id}
                            onClick={() => handleResendCredentials(row)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 disabled:opacity-40"
                            title="Resend login credentials to marketer's email"
                          >
                            <Mail className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setInspectRow(row);
                              setShowDossierPass(false);
                              setReviewNote(String(d.reviewNote || ''));
                            }}
                            className="inline-flex items-center space-x-1 bg-blue-50 hover:bg-blue-100 text-[#1d4ed8] font-bold text-xs px-3 py-1.5 rounded-full"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Credentials &amp; KYM</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* PROFESSIONAL MARKETER RECRUITMENT MODAL */}
      {showRecruitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-white">
                  {editingMarketerId ? `Edit Marketer Profile & Role — ${form.fullName}` : 'Recruit Marketer & Provision KYM Portal'}
                </h3>
                <p className="text-xs text-blue-100">
                  {editingMarketerId
                    ? 'Update marketer details, assign a portal role, or reset their password.'
                    : 'Collect full marketer profile, assign role, provision login, and automatically send welcome email.'}
                </p>
              </div>
              <button type="button" onClick={() => setShowRecruitModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecruitSubmit} className="p-6 space-y-5 overflow-y-auto text-sm">
              {/* 1. Personal & Role Details */}
              <div className="space-y-3">
                <div className="text-xs font-black uppercase tracking-wider text-[#2563eb]">1. Personal &amp; Role Information</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Full Name *</label>
                    <input required placeholder="e.g. Chinedu Okafor" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Work Email *</label>
                    <input required type="email" placeholder="marketer@company.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Phone Number *</label>
                    <input required placeholder="+234 800 000 0000" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Date of Birth</label>
                    <input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Gender</label>
                    <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className={inputCls}>
                      <option>Prefer not to say</option>
                      <option>Male</option>
                      <option>Female</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">City / State</label>
                    <input placeholder="e.g. Ikeja, Lagos" value={form.cityState} onChange={(e) => setForm({ ...form, cityState: e.target.value })} className={inputCls} />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-bold text-slate-600 mb-1">Residential Address</label>
                    <input placeholder="Full residential street address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Marketer Role</label>
                    <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={inputCls}>
                      <option>Field Marketer</option>
                      <option>Business Development Rep</option>
                      <option>Brand Ambassador</option>
                      <option>Inside Sales Rep</option>
                      <option>Regional Sales Lead</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Assigned Territory *</label>
                    <input required placeholder="e.g. Victoria Island & Lekki" value={form.territory} onChange={(e) => setForm({ ...form, territory: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Employment / Commission (%)</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <select value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })} className={inputCls}>
                        <option>Full-Time</option>
                        <option>Contract</option>
                        <option>Commission</option>
                      </select>
                      <input type="number" min="0" max="100" step="0.5" placeholder="%" value={form.commissionRate} onChange={(e) => setForm({ ...form, commissionRate: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Guarantor & Emergency */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="text-xs font-black uppercase tracking-wider text-[#2563eb]">2. Guarantor &amp; Emergency Contact</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input placeholder="Guarantor Full Name" value={form.guarantorName} onChange={(e) => setForm({ ...form, guarantorName: e.target.value })} className={inputCls} />
                  <input placeholder="Guarantor Phone Number" value={form.guarantorPhone} onChange={(e) => setForm({ ...form, guarantorPhone: e.target.value })} className={inputCls} />
                  <input placeholder="Relationship to Marketer" value={form.guarantorRelationship} onChange={(e) => setForm({ ...form, guarantorRelationship: e.target.value })} className={inputCls} />
                  <input placeholder="Emergency Contact Name & Phone" value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} className={inputCls} />
                </div>
              </div>

              {/* 3. Bank Payout & Identification */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="text-xs font-black uppercase tracking-wider text-[#2563eb]">3. Identification &amp; Commission Bank Details</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select value={form.idType} onChange={(e) => setForm({ ...form, idType: e.target.value })} className={inputCls}>
                    <option>NIN Slip</option>
                    <option>National ID Card</option>
                    <option>International Passport</option>
                    <option>Driver's License</option>
                    <option>Voter's Card</option>
                  </select>
                  <input placeholder="ID Number (NIN / Passport No.)" value={form.idNumber} onChange={(e) => setForm({ ...form, idNumber: e.target.value })} className={`sm:col-span-2 ${inputCls}`} />
                  <input placeholder="Bank Name (e.g. GTBank, Zenith)" value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} className={inputCls} />
                  <input placeholder="Account Number" value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} className={inputCls} />
                  <input placeholder="Account Name" value={form.accountName} onChange={(e) => setForm({ ...form, accountName: e.target.value })} className={inputCls} />
                </div>
              </div>

              {/* 4. Portal Login Provisioning & Role Assignment */}
              <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 space-y-3">
                <div className="flex items-center space-x-2 text-xs font-black uppercase tracking-wider text-[#1d4ed8]">
                  <KeyRound className="w-4 h-4" />
                  <span>4. Portal Login &amp; Role Assignment</span>
                </div>
                <p className="text-xs text-slate-600">
                  {editingMarketerId
                    ? 'Change the marketer’s assigned portal role or enter a new password to reset their login.'
                    : 'A branded HTML Welcome Email with these login credentials will be sent automatically to the marketer’s email upon onboarding.'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Assigned Portal Role (Permissions)</label>
                    <select
                      value={form.portalRole}
                      onChange={(e) => setForm({ ...form, portalRole: e.target.value })}
                      className={inputCls}
                    >
                      {rolesData.records.length > 0 ? (
                        rolesData.records.map((r) => (
                          <option key={r.id} value={r.data.name}>
                            {r.data.name}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="Field Marketer">Field Marketer</option>
                          <option value="Sales Representative">Sales Representative</option>
                          <option value="Marketing Manager">Marketing Manager</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Portal Password (min 8 chars) {!editingMarketerId && <span className="text-rose-500">*</span>}
                    </label>
                    <div className="relative">
                      <input
                        required={!editingMarketerId}
                        minLength={form.password ? 8 : undefined}
                        type={showPass ? 'text' : 'password'}
                        placeholder={editingMarketerId ? 'Leave blank to keep current password' : 'Set initial login password'}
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
              </div>

              {/* 5. Optional Upfront KYM Uploads */}
              <div className="space-y-2.5 pt-2">
                <div className="text-xs font-black uppercase tracking-wider text-slate-500">5. KYM Documents (Optional now — marketer can also upload after login)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {([
                    ['passportPhoto', 'Passport Photograph'],
                    ['govIdDoc', 'Government ID Scan'],
                    ['proofOfAddressDoc', 'Proof of Address / Utility Bill'],
                    ['signedNdaDoc', 'Signed NDA / Guarantor Form']
                  ] as const).map(([key, label]) => (
                    <label key={key} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-[#2563eb] cursor-pointer bg-slate-50/60">
                      <span className="text-xs font-bold text-slate-700">{label}</span>
                      <span className={`inline-flex items-center space-x-1 text-[11px] font-bold px-2.5 py-1 rounded-full ${(form as any)[key] ? 'bg-emerald-50 text-emerald-700' : 'bg-white border border-slate-200 text-[#1d4ed8]'}`}>
                        <Upload className="w-3 h-3" />
                        <span>{(form as any)[key] ? 'Uploaded' : 'Upload'}</span>
                      </span>
                      <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => handleDocUpload(key, e)} />
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowRecruitModal(false)} className="px-4 py-2 text-xs font-semibold text-slate-600">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-full shadow-sm disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingMarketerId ? 'Save Profile & Role' : 'Recruit Marketer & Send Welcome Email'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* KYM DOSSIER & VERIFICATION MODAL */}
      {inspectRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          {(() => {
            const d = inspectRow.data;
            const st = (KYM_STATUSES.includes(d.kymStatus) ? d.kymStatus : 'Pending Submission') as KymStatus;
            return (
              <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
                <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-blue-200">
                      KYM Verification Dossier · {d.qrId}
                    </div>
                    <h3 className="font-black text-lg">{d.fullName}</h3>
                  </div>
                  <button type="button" onClick={() => setInspectRow(null)}>
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-5 overflow-y-auto text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
                    <div className="space-y-0.5">
                      <div className="text-[11px] text-slate-400 font-bold uppercase">Current KYM Status</div>
                      <span className={`inline-block text-xs font-bold px-3 py-1 rounded-full ${STATUS_BADGE[st]}`}>{st}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const target = inspectRow;
                          setInspectRow(null);
                          openEditMarketer(target);
                        }}
                        className="inline-flex items-center space-x-1 bg-white border border-slate-200 hover:border-[#2563eb] text-xs font-bold text-pryce-navy px-3 py-1.5 rounded-full"
                      >
                        <Pencil className="w-3.5 h-3.5 text-[#2563eb]" />
                        <span>Edit Profile / Role</span>
                      </button>
                      <button
                        type="button"
                        disabled={resendingId === inspectRow.id}
                        onClick={() => handleResendCredentials(inspectRow)}
                        className="inline-flex items-center space-x-1 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold px-3.5 py-1.5 rounded-full disabled:opacity-50"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>{resendingId === inspectRow.id ? 'Sending...' : 'Resend Login Email'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Viewable Login Credentials Box */}
                  <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-[#1d4ed8] uppercase tracking-wider flex items-center space-x-1.5">
                        <KeyRound className="w-4 h-4" />
                        <span>Marketer Portal Login Credentials</span>
                      </span>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white text-[#1d4ed8] border border-blue-200">
                        Role: {d.portalRole || 'Field Marketer'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="bg-white rounded-xl p-2.5 border border-blue-100">
                        <div className="text-[10px] font-bold uppercase text-slate-400">Portal URL</div>
                        <div className="font-bold text-pryce-navy truncate">https://gopryce.com/login</div>
                      </div>
                      <div className="bg-white rounded-xl p-2.5 border border-blue-100 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase text-slate-400">Login Email</div>
                          <div className="font-bold text-pryce-navy truncate">{d.email}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(String(d.email || ''));
                            toast.success('Email copied!');
                          }}
                          className="p-1 text-slate-400 hover:text-[#2563eb]"
                          title="Copy email"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="bg-white rounded-xl p-2.5 border border-blue-100 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase text-slate-400">Portal Password</div>
                          <div className="font-mono font-bold text-pryce-navy truncate">
                            {d.portalPassword
                              ? showDossierPass
                                ? d.portalPassword
                                : '••••••••••••'
                              : 'Click Resend Email to generate'}
                          </div>
                        </div>
                        {d.portalPassword && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setShowDossierPass((v) => !v)}
                              className="p-1 text-slate-400 hover:text-[#2563eb]"
                              title={showDossierPass ? 'Hide password' : 'Show password'}
                            >
                              {showDossierPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(String(d.portalPassword));
                                toast.success('Password copied!');
                              }}
                              className="p-1 text-slate-400 hover:text-[#2563eb]"
                              title="Copy password"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-2xl border border-slate-200 space-y-1.5">
                      <div className="font-black text-pryce-navy mb-1">Personal &amp; Contact</div>
                      <div><strong>Email:</strong> {d.email}</div>
                      <div><strong>Phone:</strong> {d.phone || '—'}</div>
                      <div><strong>DOB / Gender:</strong> {d.dob || '—'} · {d.gender || '—'}</div>
                      <div><strong>Address:</strong> {d.address || '—'} {d.cityState ? `(${d.cityState})` : ''}</div>
                      <div><strong>ID:</strong> {d.idType || '—'} — {d.idNumber || '—'}</div>
                    </div>
                    <div className="p-4 rounded-2xl border border-slate-200 space-y-1.5">
                      <div className="font-black text-pryce-navy mb-1">Guarantor &amp; Bank Payout</div>
                      <div><strong>Guarantor:</strong> {d.guarantorName || '—'} ({d.guarantorRelationship || '—'})</div>
                      <div><strong>Guarantor Phone:</strong> {d.guarantorPhone || '—'}</div>
                      <div><strong>Emergency:</strong> {d.emergencyContact || '—'}</div>
                      <div><strong>Bank:</strong> {d.bankName || '—'} · {d.accountNumber || '—'}</div>
                      <div><strong>Account Name:</strong> {d.accountName || '—'} ({d.commissionRate || 0}% comm.)</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <DocPreviewCard label="Passport Photograph" src={d.passportPhoto} />
                    <DocPreviewCard label="Government-Issued ID" src={d.govIdDoc} />
                    <DocPreviewCard label="Proof of Address / Utility Bill" src={d.proofOfAddressDoc} />
                    <DocPreviewCard label="Signed NDA / Guarantor Form" src={d.signedNdaDoc} />
                  </div>

                  {/* Verification Decision Controls */}
                  <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 space-y-3">
                    <label className="block text-xs font-bold text-pryce-navy">Verification Review Note (shown to marketer)</label>
                    <input
                      placeholder="e.g. All KYM documents verified. Welcome aboard! / Please re-upload a clearer NIN slip."
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      className={inputCls}
                    />
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        disabled={reviewing}
                        onClick={() => handleReviewStatus('Resubmit Required')}
                        className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Request Resubmission</span>
                      </button>
                      <button
                        type="button"
                        disabled={reviewing}
                        onClick={() => handleReviewStatus('Verified')}
                        className="inline-flex items-center space-x-1.5 px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approve &amp; Verify KYM</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};

/* ========================= 2. MARKETER SELF-SERVICE KYM PORTAL ========================= */
export const MyKymPortal: React.FC = () => {
  const { company, employee } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [kymStatus, setKymStatus] = useState<KymStatus>('Pending Submission');
  const [qrId, setQrId] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [form, setForm] = useState(emptyRecruitForm);

  useEffect(() => {
    tenantFetch<{ record: TenantRecordRow | null }>('/my-kym').then((r) => {
      if (r.ok && r.data.record) {
        const d = r.data.record.data;
        setForm({ ...emptyRecruitForm(), ...d });
        setKymStatus((KYM_STATUSES.includes(d.kymStatus) ? d.kymStatus : 'Pending Submission') as KymStatus);
        setQrId(String(d.qrId || ''));
        setReviewNote(String(d.reviewNote || ''));
      } else {
        setForm((prev) => ({
          ...prev,
          fullName: employee?.name || company?.contactName || '',
          email: employee?.email || company?.email || ''
        }));
      }
      setLoading(false);
    });
  }, [company, employee]);

  const handleUpload = async (field: 'passportPhoto' | 'govIdDoc' | 'proofOfAddressDoc' | 'signedNdaDoc', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      setForm((prev) => ({ ...prev, [field]: dataUrl }));
      toast.success('Document uploaded! Click Submit below to save.');
    } catch (err: any) {
      toast.error(err?.message || 'Unable to read file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { password: _p, ...payload } = form;
    const r = await tenantFetch<{ record: TenantRecordRow }>('/my-kym', { method: 'PUT', body: payload });
    setSaving(false);
    if (r.ok) {
      toast.success(r.data.message || 'KYM details & documents submitted for verification!');
      if (r.data.record) {
        const d = r.data.record.data;
        setKymStatus((KYM_STATUSES.includes(d.kymStatus) ? d.kymStatus : 'Under Review') as KymStatus);
        setQrId(String(d.qrId || ''));
      }
    } else {
      toast.error(r.data.message || 'Unable to submit KYM.');
    }
  };

  if (loading) return <div className="h-48 rounded-3xl bg-slate-100 animate-pulse" />;

  return (
    <div className="space-y-6">
      {/* Status Banner + Digital QR Marketer ID Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-black font-display text-pryce-navy">My KYM Verification &amp; Profile</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Complete your personal, guarantor, and bank details and upload your verification documents below.
              </p>
            </div>
            <span className={`inline-flex items-center space-x-1.5 text-xs font-bold px-3.5 py-1.5 rounded-full ${STATUS_BADGE[kymStatus]}`}>
              {kymStatus === 'Verified' ? <CheckCircle2 className="w-4 h-4" /> : kymStatus === 'Resubmit Required' ? <AlertTriangle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
              <span>{kymStatus}</span>
            </span>
          </div>

          {reviewNote && (
            <div className={`p-3.5 rounded-2xl text-xs font-medium ${kymStatus === 'Resubmit Required' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
              <strong>Reviewer Note:</strong> {reviewNote}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[
              ['Passport Photo', Boolean(form.passportPhoto)],
              ['Government ID', Boolean(form.govIdDoc)],
              ['Proof of Address', Boolean(form.proofOfAddressDoc)],
              ['Signed NDA', Boolean(form.signedNdaDoc)]
            ].map(([lbl, ok]) => (
              <div key={String(lbl)} className={`p-2.5 rounded-xl border ${ok ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                <div className="font-bold">{String(lbl)}</div>
                <div className="text-[10px]">{ok ? 'Uploaded' : 'Required'}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Digital Marketer QR ID Card */}
        <div className="rounded-3xl bg-gradient-to-br from-[#2563eb] via-[#1d4ed8] to-pryce-navy text-white p-5 shadow-xl flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-blue-200 flex items-center space-x-1">
              <Building2 className="w-3.5 h-3.5" />
              <span>{company?.companyName}</span>
            </span>
            <QrCode className="w-6 h-6 text-pryce-cyan" />
          </div>
          <div className="flex items-center space-x-3">
            {form.passportPhoto ? (
              <img src={form.passportPhoto} alt="" className="w-14 h-14 rounded-2xl object-cover border-2 border-white/40" />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-white/15 flex items-center justify-center font-black text-lg">
                {String(form.fullName || 'MK').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="font-black text-base truncate">{form.fullName || 'Marketer Name'}</div>
              <div className="text-xs text-blue-100 truncate">{form.role || 'Field Marketer'}</div>
              <div className="text-[11px] font-mono font-bold text-pryce-cyan mt-0.5">{qrId || 'PRY-PENDING'}</div>
            </div>
          </div>
          <div className="pt-2 border-t border-white/15 flex items-center justify-between text-[11px] text-blue-100">
            <span className="inline-flex items-center space-x-1"><MapPin className="w-3 h-3" /><span>{form.territory || 'Territory'}</span></span>
            <span className="font-bold">{kymStatus === 'Verified' ? 'KYM VERIFIED' : 'VERIFICATION PENDING'}</span>
          </div>
        </div>
      </div>

      {/* Self-Service Form & Document Uploader */}
      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-6">
        <div className="space-y-3">
          <div className="text-xs font-black uppercase tracking-wider text-[#2563eb] flex items-center space-x-1.5">
            <Phone className="w-3.5 h-3.5" />
            <span>Personal &amp; Contact Information</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputCls} />
            <input disabled value={form.email} className={`${inputCls} bg-slate-50`} />
            <input required placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} />
            <input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className={inputCls} />
            <input placeholder="City / State" value={form.cityState} onChange={(e) => setForm({ ...form, cityState: e.target.value })} className={inputCls} />
            <input placeholder="Residential Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputCls} />
          </div>
        </div>

        <div className="space-y-3 pt-4 border-t border-slate-100">
          <div className="text-xs font-black uppercase tracking-wider text-[#2563eb] flex items-center space-x-1.5">
            <CreditCard className="w-3.5 h-3.5" />
            <span>Identification, Guarantor &amp; Bank Payout</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select value={form.idType} onChange={(e) => setForm({ ...form, idType: e.target.value })} className={inputCls}>
              <option>NIN Slip</option>
              <option>National ID Card</option>
              <option>International Passport</option>
              <option>Driver's License</option>
              <option>Voter's Card</option>
            </select>
            <input placeholder="ID Number (NIN / Passport No.)" value={form.idNumber} onChange={(e) => setForm({ ...form, idNumber: e.target.value })} className={`sm:col-span-2 ${inputCls}`} />
            <input placeholder="Guarantor Full Name" value={form.guarantorName} onChange={(e) => setForm({ ...form, guarantorName: e.target.value })} className={inputCls} />
            <input placeholder="Guarantor Phone" value={form.guarantorPhone} onChange={(e) => setForm({ ...form, guarantorPhone: e.target.value })} className={inputCls} />
            <input placeholder="Guarantor Relationship" value={form.guarantorRelationship} onChange={(e) => setForm({ ...form, guarantorRelationship: e.target.value })} className={inputCls} />
            <input placeholder="Bank Name" value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} className={inputCls} />
            <input placeholder="Account Number" value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} className={inputCls} />
            <input placeholder="Account Name" value={form.accountName} onChange={(e) => setForm({ ...form, accountName: e.target.value })} className={inputCls} />
          </div>
        </div>

        <div className="space-y-3 pt-4 border-t border-slate-100">
          <div className="text-xs font-black uppercase tracking-wider text-[#2563eb] flex items-center space-x-1.5">
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Upload KYM Verification Documents (Image or PDF)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {([
              ['passportPhoto', '1. Passport Photograph / Selfie'],
              ['govIdDoc', '2. Government-Issued ID (NIN / Passport / License)'],
              ['proofOfAddressDoc', '3. Proof of Address / Utility Bill'],
              ['signedNdaDoc', '4. Signed NDA / Guarantor Form']
            ] as const).map(([key, label]) => (
              <div key={key} className="rounded-2xl border border-slate-200 p-4 space-y-2.5 bg-slate-50/50">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-pryce-navy">{label}</span>
                  <label className="cursor-pointer inline-flex items-center space-x-1 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[11px] font-bold px-3 py-1.5 rounded-full">
                    <Upload className="w-3 h-3" />
                    <span>{(form as any)[key] ? 'Replace' : 'Upload'}</span>
                    <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => handleUpload(key, e)} />
                  </label>
                </div>
                {(form as any)[key] && String((form as any)[key]).startsWith('data:image') && (
                  <img src={(form as any)[key]} alt={label} className="w-full h-32 object-cover rounded-xl border border-slate-200" />
                )}
                {(form as any)[key] && !String((form as any)[key]).startsWith('data:image') && (
                  <div className="text-xs font-semibold text-emerald-700">Document file attached and ready to submit.</div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center space-x-2 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm px-7 py-3 rounded-full shadow-md disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{saving ? 'Submitting...' : 'Submit Details & KYM Documents'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
