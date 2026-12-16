import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Building2,
  CheckCircle2,
  Coins,
  Copy,
  FileCheck2,
  Loader2,
  Lock,
  MapPin,
  Megaphone,
  Plus,
  Radio,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  Wallet,
  X
} from 'lucide-react';
import { tenantFetch } from '../../lib/tenantApi';
import { useToast } from '../../context/ToastContext';
import { useSiteConfig } from '../../context/SiteConfigContext';

// ============================================================================
// 1. PREPAID AD WALLET & DOUBLE-ENTRY INTEGER-KOBO LEDGER (BIL-4, MON-1..8)
// ============================================================================
export const AdWalletHub: React.FC = () => {
  const toast = useToast();
  const { formatCurrency } = useSiteConfig();
  const [loading, setLoading] = useState(true);
  const [wallet, setWallet] = useState<any>(null);
  const [entryType, setEntryType] = useState<'topup' | 'hold' | 'spend' | 'release'>('topup');
  const [amountNaira, setAmountNaira] = useState('100000');
  const [description, setDescription] = useState('');
  const [includeVat, setIncludeVat] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await tenantFetch<{ wallet: any }>('/wallet');
    if (res.ok) setWallet(res.data.wallet);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submitEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const idempotencyKey = `ui_${entryType}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const res = await tenantFetch<any>('/wallet/entry', {
        method: 'POST',
        body: {
          entryType,
          amountNaira: Number(amountNaira) || 0,
          description: description.trim() || `${entryType.toUpperCase()} via Ad Wallet`,
          includeVat,
          idempotencyKey
        }
      });
      if (!res.ok) throw new Error(res.data?.message || 'Wallet transaction failed.');
      setWallet(res.data.wallet);
      setDescription('');
      toast.success(res.data.message);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-14 flex items-center justify-center text-slate-500 text-sm gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#2563eb]" /> Loading Ad Wallet...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#1e2756] via-[#253b80] to-[#2563eb] p-6 text-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-bold uppercase">
              <Wallet className="w-3.5 h-3.5 text-emerald-300" /> Ad Wallet
            </div>
            <h3 className="text-xl font-bold text-white mt-2">Budget Holds &amp; Ad Spend</h3>
            <p className="text-xs text-blue-100 mt-1 max-w-xl">
              Ad spend is passed through at cost and never exceeds your funded balance. Campaigns place a hold before going live and pause automatically when the hold is exhausted.
            </p>
          </div>
          {wallet && (
            <div className="p-4 rounded-2xl bg-white/10 border border-white/20 text-xs space-y-1 shrink-0">
              <div className="text-blue-200 font-semibold">Dedicated Uverus Virtual Account</div>
              <div className="text-base font-mono font-extrabold text-white flex items-center gap-2">
                {wallet.virtualAccountNumber}
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(wallet.virtualAccountNumber);
                    toast.success('Virtual account number copied.');
                  }}
                  className="p-1 rounded bg-white/15 hover:bg-white/25"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-[11px] text-blue-100">{wallet.virtualBankName}</div>
            </div>
          )}
        </div>
      </div>

      {wallet && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <div className="text-[11px] font-bold uppercase text-slate-400">Total Ledger Balance</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{formatCurrency(wallet.balanceKobo / 100)}</div>
          </div>
          <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 shadow-sm">
            <div className="text-[11px] font-bold uppercase text-amber-700">Active Campaign Holds</div>
            <div className="text-2xl font-extrabold text-amber-800 mt-1">{formatCurrency(wallet.heldKobo / 100)}</div>
          </div>
          <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 shadow-sm">
            <div className="text-[11px] font-bold uppercase text-emerald-700">Available to Allocate</div>
            <div className="text-2xl font-extrabold text-emerald-800 mt-1">{formatCurrency(wallet.availableKobo / 100)}</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={submitEntry} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
          <h4 className="text-sm font-bold text-slate-900">Record Wallet Transaction (Idempotent)</h4>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Action Type</label>
            <select
              value={entryType}
              onChange={(e) => setEntryType(e.target.value as any)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
            >
              <option value="topup">Fund Ad Wallet (Top-Up)</option>
              <option value="hold">Place Campaign Budget Hold</option>
              <option value="spend">Settle Ad Platform Spend</option>
              <option value="release">Release Unused Hold</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Amount (₦ NGN)</label>
            <input
              type="number"
              min={100}
              required
              value={amountNaira}
              onChange={(e) => setAmountNaira(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Description / Campaign Name</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Meta Lead Gen — Q4 Lagos"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={includeVat} onChange={(e) => setIncludeVat(e.target.checked)} className="accent-[#2563eb]" />
            Apply 7.5% Nigerian VAT
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-60"
          >
            {submitting ? 'Posting to Ledger...' : 'Post Ledger Transaction'}
          </button>
        </form>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h4 className="text-sm font-bold text-slate-900">Wallet Transaction History</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-400">
                  <th className="py-2 px-3">Type</th>
                  <th className="py-2 px-3">Description</th>
                  <th className="py-2 px-3 text-right">Amount</th>
                  <th className="py-2 px-3 text-right">VAT</th>
                  <th className="py-2 px-3 text-right">Balance After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(wallet?.ledger || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No wallet entries yet. Fund your Ad Wallet to launch paid campaigns.
                    </td>
                  </tr>
                ) : (
                  (wallet?.ledger || []).map((l: any) => (
                    <tr key={l.id}>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                          {l.entryType}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{l.description}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">{formatCurrency(l.amountKobo / 100)}</td>
                      <td className="py-2.5 px-3 text-right text-slate-500">{formatCurrency(l.vatKobo / 100)}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#2563eb]">{formatCurrency(l.balanceAfterKobo / 100)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. PHASE 2 OUTDOOR & BROADCAST MEDIA CONFIGURATOR (MED-1..7, OPS-2)
// ============================================================================
export const MediaConfiguratorHub: React.FC = () => {
  const toast = useToast();
  const { formatCurrency } = useSiteConfig();
  const [loading, setLoading] = useState(true);
  const [inventory, setInventory] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [typeFilter, setTypeFilter] = useState('All');
  const [basketIds, setBasketIds] = useState<string[]>([]);
  const [flightStart, setFlightStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [flightEnd, setFlightEnd] = useState(() => new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await tenantFetch<any>('/media/bookings');
    if (res.ok) {
      setInventory(res.data.inventory || []);
      setBookings(res.data.bookings || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleBasket = (id: string) => {
    setBasketIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  const selectedItems = inventory.filter((i) => basketIds.includes(i.id));
  const subtotalKobo = selectedItems.reduce((s, i) => s + Number(i.rateKobo), 0);
  const vatKobo = Math.floor((subtotalKobo * 75 + 500) / 1000);
  const totalKobo = subtotalKobo + vatKobo;
  const depositKobo = Math.round(totalKobo * 0.5);

  const submitBasket = async () => {
    if (basketIds.length === 0) return;
    setSubmitting(true);
    try {
      const res = await tenantFetch<any>('/media/bookings', {
        method: 'POST',
        body: { itemIds: basketIds, flightStart, flightEnd }
      });
      if (!res.ok) throw new Error(res.data?.message || 'Booking failed.');
      toast.success(res.data.message);
      setBasketIds([]);
      load();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const types = ['All', 'Billboard', 'LED / DOOH', 'Radio', 'TV', 'Transit', 'Print', 'Trade Activation'];
  const filtered = typeFilter === 'All' ? inventory : inventory.filter((i) => i.mediaType === typeFilter);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#1e2756] via-[#253b80] to-[#2563eb] p-6 text-white">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-bold uppercase">
          <Radio className="w-3.5 h-3.5 text-sky-300" /> Phase 2 Outdoor &amp; Broadcast
        </div>
        <h3 className="text-xl font-bold text-white mt-2">Billboards, LED, Radio, TV &amp; Transit Configurator</h3>
        <p className="text-xs text-blue-100 mt-1 max-w-2xl">
          Live Naira rate cards, estimated reach &amp; CPM, ARCON &amp; LASAA compliance flags, and instant 48-hour slot holds upon basket submission.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {types.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
              typeFilter === t ? 'bg-[#2563eb] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 flex items-center justify-center text-slate-500 text-sm gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-[#2563eb]" /> Loading Nigerian Media Inventory...
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((item) => {
              const inBasket = basketIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border-2 overflow-hidden bg-white shadow-sm flex flex-col justify-between transition-all ${
                    inBasket ? 'border-[#2563eb] ring-2 ring-blue-100' : 'border-slate-200'
                  }`}
                >
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563eb] text-[10px] font-bold uppercase">
                        {item.mediaType}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          item.availability === 'available'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {item.availability}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#2563eb]" /> {item.city}, {item.state}
                    </div>
                    <div className="text-[11px] text-slate-600">{item.format}</div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-600">
                        Reach: {Number(item.estimatedReach).toLocaleString()}
                      </span>
                      {item.arconRequired && (
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-[10px] font-bold text-amber-800">ARCON Vetting</span>
                      )}
                      {item.lasaaRequired && (
                        <span className="px-2 py-0.5 rounded bg-sky-50 text-[10px] font-bold text-sky-800">LASAA Permit</span>
                      )}
                    </div>
                  </div>
                  <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-extrabold text-slate-900">{formatCurrency(item.rateKobo / 100)}</div>
                      <div className="text-[10px] text-slate-400">excl. 7.5% VAT</div>
                    </div>
                    <button
                      type="button"
                      disabled={item.availability !== 'available' && !inBasket}
                      onClick={() => toggleBasket(item.id)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        inBasket
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                          : 'bg-[#2563eb] text-white hover:bg-blue-700 disabled:opacity-40'
                      }`}
                    >
                      {inBasket ? 'Remove' : '+ Add to Basket'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Media Basket & 48h Hold */}
          <div className="space-y-5">
            <div className="p-5 rounded-2xl bg-white border-2 border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900">Campaign Media Basket</h4>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563eb] text-xs font-bold">
                  {selectedItems.length} slot(s)
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Flight Start</label>
                  <input type="date" value={flightStart} onChange={(e) => setFlightStart(e.target.value)} className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Flight End</label>
                  <input type="date" value={flightEnd} onChange={(e) => setFlightEnd(e.target.value)} className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs" />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between"><span className="text-slate-500">Subtotal:</span><span className="font-bold">{formatCurrency(subtotalKobo / 100)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">VAT (7.5%):</span><span className="font-bold">{formatCurrency(vatKobo / 100)}</span></div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5"><span className="font-bold text-slate-800">Total Quote:</span><span className="font-extrabold text-[#2563eb]">{formatCurrency(totalKobo / 100)}</span></div>
                <div className="flex justify-between text-[11px] text-emerald-700 font-semibold"><span>50% Booking Deposit:</span><span>{formatCurrency(depositKobo / 100)}</span></div>
              </div>

              <button
                type="button"
                disabled={basketIds.length === 0 || submitting}
                onClick={submitBasket}
                className="w-full py-2.5 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {submitting ? 'Placing 48h Hold...' : 'Submit Basket & Hold Slots (48 Hours)'}
              </button>
            </div>

            {bookings.length > 0 && (
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
                <h4 className="text-sm font-bold text-slate-900">Your Media Bookings ({bookings.length})</h4>
                <div className="space-y-2.5">
                  {bookings.map((b) => (
                    <div key={b.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <div className="flex justify-between font-bold">
                        <span className="font-mono text-[#2563eb]">{b.id}</span>
                        <span className="uppercase text-amber-700">{b.status}</span>
                      </div>
                      <div className="text-slate-600">{(b.items || []).length} slot(s) · {b.flightStart} → {b.flightEnd}</div>
                      <div className="font-extrabold text-slate-900">Total: {formatCurrency(b.totalKobo / 100)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. PRYCE REACH B2B (RCH-1..4) + PRYCE LOYALTY TOKENS (LOY-1..6)
// ============================================================================
export const ReachLoyaltyHub: React.FC = () => {
  const toast = useToast();
  const { formatCurrency } = useSiteConfig();
  const [tab, setTab] = useState<'reach' | 'loyalty'>('reach');

  // Reach
  const [reachList, setReachList] = useState<any[]>([]);
  const [reachForm, setReachForm] = useState({ name: '', industry: 'FMCG Distributors', state: 'Lagos', lga: 'Ikeja', targetCount: '500' });

  // Loyalty
  const [loyalty, setLoyalty] = useState<any>(null);
  const [loyEvent, setLoyEvent] = useState({ customerPhone: '', entryType: 'earn' as 'earn' | 'redeem', tokens: '50', receiptRef: '' });

  const loadAll = useCallback(async () => {
    const [rRes, lRes] = await Promise.all([
      tenantFetch<any>('/reach'),
      tenantFetch<any>('/loyalty')
    ]);
    if (rRes.ok) setReachList(rRes.data.campaigns || []);
    if (lRes.ok) setLoyalty(lRes.data);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const launchReach = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await tenantFetch<any>('/reach', {
      method: 'POST',
      body: { ...reachForm, targetCount: Number(reachForm.targetCount) || 500 }
    });
    if (!res.ok) return toast.error(res.data?.message || 'Failed to launch Reach campaign.');
    toast.success(res.data.message);
    setReachForm({ ...reachForm, name: '' });
    loadAll();
  };

  const recordLoyalty = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await tenantFetch<any>('/loyalty/events', {
      method: 'POST',
      body: { ...loyEvent, tokens: Number(loyEvent.tokens) || 10 }
    });
    if (!res.ok) return toast.error(res.data?.message || 'Loyalty event failed.');
    setLoyalty(res.data);
    setLoyEvent({ customerPhone: '', entryType: 'earn', tokens: '50', receiptRef: '' });
    toast.success(res.data.message);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab('reach')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold ${tab === 'reach' ? 'bg-[#2563eb] text-white' : 'bg-slate-100 text-slate-600'}`}
        >
          <Megaphone className="w-4 h-4" /> Pryce Reach B2B Outreach
        </button>
        <button
          type="button"
          onClick={() => setTab('loyalty')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold ${tab === 'loyalty' ? 'bg-[#2563eb] text-white' : 'bg-slate-100 text-slate-600'}`}
        >
          <Award className="w-4 h-4" /> Pryce Loyalty Tokens
        </button>
      </div>

      {tab === 'reach' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={launchReach} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">B2B Audience Builder (RCH-1)</h4>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                <Lock className="w-3 h-3" /> No Raw Export
              </span>
            </div>
            <input required placeholder="Campaign Name" value={reachForm.name} onChange={(e) => setReachForm({ ...reachForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <input required placeholder="Target Industry" value={reachForm.industry} onChange={(e) => setReachForm({ ...reachForm, industry: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="State (e.g. Lagos)" value={reachForm.state} onChange={(e) => setReachForm({ ...reachForm, state: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input placeholder="LGA (e.g. Ikeja)" value={reachForm.lga} onChange={(e) => setReachForm({ ...reachForm, lga: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Target Contacts (₦45/contact)</label>
              <input type="number" min={50} max={50000} value={reachForm.targetCount} onChange={(e) => setReachForm({ ...reachForm, targetCount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
              <div className="text-[11px] text-[#2563eb] font-bold mt-1">
                Est. Cost: {formatCurrency((Number(reachForm.targetCount) || 500) * 45)}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 text-[11px] text-slate-600">
              Sequence: <strong>Email → ShotoraAI Call → DND SMS → WhatsApp (Opt-in Only)</strong>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5">
              <Send className="w-3.5 h-3.5" /> Launch B2B Sequence
            </button>
          </form>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h4 className="text-sm font-bold text-slate-900">Active Pryce Reach Sequences ({reachList.length})</h4>
            {reachList.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">No B2B Reach campaigns yet. Build an audience to start booking meetings straight into your CRM.</p>
            ) : (
              <div className="space-y-2.5">
                {reachList.map((c) => (
                  <div key={c.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{c.name}</div>
                      <div className="text-[11px] text-slate-500">{c.filters?.industry} · {c.filters?.state} ({c.filters?.lga}) · {c.estimatedContacts} contacts</div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-[#2563eb]">{formatCurrency(c.estimatedCostKobo / 100)}</div>
                      <div className="text-[10px] uppercase font-bold text-emerald-700">{c.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {loyalty && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-white border border-slate-200">
                <div className="text-[11px] font-bold uppercase text-slate-400">Issued Tokens</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{loyalty.summary?.issuedTokens ?? 0}</div>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200">
                <div className="text-[11px] font-bold uppercase text-slate-400">Outstanding Tokens</div>
                <div className="text-2xl font-extrabold text-[#2563eb] mt-1">{loyalty.summary?.outstandingTokens ?? 0}</div>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200">
                <div className="text-[11px] font-bold uppercase text-slate-400">Accounting Liability (IgniteERP Sync)</div>
                <div className="text-2xl font-extrabold text-emerald-700 mt-1">{formatCurrency((loyalty.summary?.liabilityKobo ?? 0) / 100)}</div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form onSubmit={recordLoyalty} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-[#2563eb]" /> Issue or Redeem Tokens (LOY-1/LOY-6)
              </h4>
              <input required placeholder="Customer Phone (+234...)" value={loyEvent.customerPhone} onChange={(e) => setLoyEvent({ ...loyEvent, customerPhone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <select value={loyEvent.entryType} onChange={(e) => setLoyEvent({ ...loyEvent, entryType: e.target.value as any })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white">
                <option value="earn">Earn Tokens (Purchase / Receipt)</option>
                <option value="redeem">Redeem (Airtime / Data / Voucher)</option>
              </select>
              <input type="number" min={1} required placeholder="Tokens" value={loyEvent.tokens} onChange={(e) => setLoyEvent({ ...loyEvent, tokens: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
              <input placeholder="Receipt ID / Ref (SHA-256 anti-duplicate)" value={loyEvent.receiptRef} onChange={(e) => setLoyEvent({ ...loyEvent, receiptRef: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold">
                Record Token Event
              </button>
            </form>

            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h4 className="text-sm font-bold text-slate-900 mb-3">White-Label Token Ledger (Keyed by Phone)</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-400">
                      <th className="py-2 px-3">Customer Phone</th>
                      <th className="py-2 px-3">Action</th>
                      <th className="py-2 px-3">Receipt Ref</th>
                      <th className="py-2 px-3 text-right">Tokens</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(loyalty?.ledger || []).length === 0 ? (
                      <tr><td colSpan={4} className="py-8 text-center text-slate-400">No loyalty token events yet.</td></tr>
                    ) : (
                      (loyalty?.ledger || []).map((r: any) => (
                        <tr key={r.id}>
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{r.customerPhone}</td>
                          <td className="py-2.5 px-3 uppercase font-bold text-[10px] text-[#2563eb]">{r.entryType}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-500">{r.reference || '—'}</td>
                          <td className="py-2.5 px-3 text-right font-extrabold">{r.entryType === 'earn' ? '+' : '-'}{r.tokens}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. KYB / CAC VERIFICATION, NDPA CONSENT & RESTRICTED REVIEW (ACC-2, ACC-5, ADM-4)
// ============================================================================
export const KybComplianceHub: React.FC = () => {
  const toast = useToast();
  const [kyb, setKyb] = useState<any>({
    rcNumber: '',
    businessType: 'Limited Liability (RC)',
    tin: '',
    registeredName: '',
    status: 'unverified',
    documents: []
  });
  const [docLabel, setDocLabel] = useState('CAC Certificate');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingKyb, setSavingKyb] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{ label: string; dataUrl: string; mimeType: string } | null>(null);
  const [consents, setConsents] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [optOutPhone, setOptOutPhone] = useState('');
  const [revForm, setRevForm] = useState({ campaignTitle: '', category: 'Loans / Fintech', arconRef: '', nafdacRef: '' });

  const loadAll = useCallback(async () => {
    const [kRes, rRes] = await Promise.all([
      tenantFetch<any>('/kyb'),
      tenantFetch<any>('/restricted-reviews')
    ]);
    if (kRes.ok) {
      const k = kRes.data.kyb || {};
      setKyb({ ...k, documents: Array.isArray(k.documents) ? k.documents : [] });
      setConsents(kRes.data.consents || []);
    }
    if (rRes.ok) setReviews(rRes.data.reviews || []);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const currentDocs = Array.isArray(kyb.documents) ? kyb.documents : [];
    if (currentDocs.length + files.length > 6) {
      toast.error('You can upload up to 6 KYB / CAC document images.');
      e.target.value = '';
      return;
    }

    setUploadingImg(true);
    try {
      const added: any[] = [];
      for (const file of files) {
        if (!/^(image\/(png|jpeg|jpg|webp)|application\/pdf)$/i.test(file.type)) {
          toast.error(`${file.name}: Only PNG, JPG, WEBP, or PDF files are allowed.`);
          continue;
        }
        if (file.size > 4 * 1024 * 1024) {
          toast.error(`${file.name}: File must be under 4 MB.`);
          continue;
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read file'));
          reader.readAsDataURL(file);
        });
        added.push({
          id: `kybdoc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          label: docLabel,
          fileName: file.name,
          mimeType: file.type,
          dataUrl,
          uploadedAt: new Date().toISOString()
        });
      }
      if (added.length > 0) {
        setKyb((prev: any) => ({
          ...prev,
          documents: [...(Array.isArray(prev.documents) ? prev.documents : []), ...added]
        }));
        toast.success(`${added.length} document(s) attached. Click Submit to save.`);
      }
    } catch {
      toast.error('Unable to read selected image.');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  const removeDocument = (id: string) => {
    setKyb((prev: any) => ({
      ...prev,
      documents: (Array.isArray(prev.documents) ? prev.documents : []).filter((d: any) => d.id !== id)
    }));
  };

  const submitKyb = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingKyb(true);
    try {
      const res = await tenantFetch<any>('/kyb', { method: 'PUT', body: kyb });
      if (!res.ok) return toast.error(res.data?.message || 'KYB submission failed.');
      toast.success(res.data.message);
      loadAll();
    } finally {
      setSavingKyb(false);
    }
  };

  const logConsent = async (recordType: 'dpa' | 'opt_out', contactIdentifier = '') => {
    const res = await tenantFetch<any>('/consents', {
      method: 'POST',
      body: { recordType, contactIdentifier, lawfulBasis: recordType === 'dpa' ? 'NDPA 2023 Data Processing Agreement (2026-v1)' : 'Global Opt-Out Request (INT-10)' }
    });
    if (!res.ok) return toast.error(res.data?.message);
    toast.success(res.data.message);
    setOptOutPhone('');
    loadAll();
  };

  const submitRestricted = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await tenantFetch<any>('/restricted-reviews', { method: 'POST', body: revForm });
    if (!res.ok) return toast.error(res.data?.message);
    toast.success(res.data.message);
    setRevForm({ campaignTitle: '', category: 'Loans / Fintech', arconRef: '', nafdacRef: '' });
    loadAll();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* CAC / KYB Verification (ACC-2) */}
      <form onSubmit={submitKyb} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3.5">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-[#2563eb]" /> Business KYB &amp; CAC Lookup (ACC-2)
          </h4>
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${kyb.status === 'verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
            {kyb.status || 'unverified'}
          </span>
        </div>
        <p className="text-xs text-slate-500">Required via CAC / Dojah / Prembly before paid media campaigns go live.</p>
        <input required placeholder="Registered Business Name" value={kyb.registeredName || ''} onChange={(e) => setKyb({ ...kyb, registeredName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={kyb.businessType || 'Limited Liability (RC)'}
            onChange={(e) => setKyb({ ...kyb, businessType: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold"
          >
            <option>Limited Liability (RC)</option>
            <option>Business Name (BN)</option>
            <option>Incorporated Trustee (IT)</option>
          </select>
          <input required placeholder="CAC RC / BN Number" value={kyb.rcNumber || ''} onChange={(e) => setKyb({ ...kyb, rcNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
          <input placeholder="FIRS TIN (optional)" value={kyb.tin || ''} onChange={(e) => setKyb({ ...kyb, tin: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
        </div>

        {/* KYB / CAC Image & Document Upload */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-dashed border-slate-300 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-800">Upload CAC &amp; KYB Document Images</div>
              <div className="text-[11px] text-slate-500">PNG, JPG, WEBP or PDF (max 4 MB each, up to 6 files)</div>
            </div>
            <select
              value={docLabel}
              onChange={(e) => setDocLabel(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700"
            >
              <option>CAC Certificate</option>
              <option>CAC Status Report (CO7)</option>
              <option>Director Government ID</option>
              <option>FIRS TIN Certificate</option>
              <option>Utility Bill / Proof of Address</option>
            </select>
          </div>

          <label className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white border border-slate-200 hover:border-[#2563eb] hover:bg-blue-50/40 text-xs font-bold text-[#2563eb] cursor-pointer transition-all">
            {uploadingImg ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            <span>{uploadingImg ? 'Reading image...' : `Upload ${docLabel} Image`}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          {Array.isArray(kyb.documents) && kyb.documents.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
              {kyb.documents.map((doc: any) => {
                const isImg = /^image\//i.test(doc.mimeType || '') || /^data:image\//i.test(doc.dataUrl || '');
                return (
                  <div key={doc.id} className="relative group rounded-xl border border-slate-200 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc({ label: doc.label, dataUrl: doc.dataUrl, mimeType: doc.mimeType })}
                      className="block w-full text-left"
                    >
                      {isImg ? (
                        <img src={doc.dataUrl} alt={doc.label} className="w-full h-20 object-cover" />
                      ) : (
                        <div className="w-full h-20 bg-blue-50 flex flex-col items-center justify-center text-[10px] font-bold text-[#2563eb] px-2 text-center">
                          <FileCheck2 className="w-5 h-5 mb-1" />
                          PDF Document
                        </div>
                      )}
                      <div className="p-1.5">
                        <div className="text-[10px] font-bold text-slate-800 truncate">{doc.label}</div>
                        <div className="text-[9px] text-slate-400 truncate">{doc.fileName}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeDocument(doc.id)}
                      className="absolute top-1 right-1 p-1 rounded-full bg-rose-600 text-white opacity-90 hover:opacity-100 shadow-sm"
                      title="Remove document"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <button type="submit" disabled={savingKyb} className="w-full py-2.5 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-60">
          {savingKyb ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
          {savingKyb ? 'Submitting KYB & Images...' : 'Submit CAC / KYB for Verification'}
        </button>
      </form>

      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setPreviewDoc(null)}>
          <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-[#1e2756] to-[#2563eb] px-5 py-3.5 text-white flex items-center justify-between">
              <h4 className="font-bold text-sm text-white">{previewDoc.label}</h4>
              <button type="button" onClick={() => setPreviewDoc(null)} className="p-1 rounded-lg bg-white/15 hover:bg-white/25 text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-50 flex items-center justify-center max-h-[75vh] overflow-auto">
              {/^data:image\//i.test(previewDoc.dataUrl) ? (
                <img src={previewDoc.dataUrl} alt={previewDoc.label} className="max-w-full max-h-[68vh] rounded-xl shadow-sm" />
              ) : (
                <a href={previewDoc.dataUrl} download={`${previewDoc.label}.pdf`} className="px-5 py-2.5 rounded-full bg-[#2563eb] text-white text-xs font-bold">
                  Download PDF Document
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* NDPA Consent & Global Opt-Out (ACC-5, INT-10) */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <FileCheck2 className="w-4 h-4 text-[#2563eb]" /> NDPA Consent, DPA &amp; Global Opt-Out
          </h4>
          <button type="button" onClick={() => logConsent('dpa')} className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-bold">
            Accept DPA (2026-v1)
          </button>
        </div>
        <div className="flex gap-2">
          <input
            placeholder="Add phone or email to Global Opt-Out list..."
            value={optOutPhone}
            onChange={(e) => setOptOutPhone(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
          <button
            type="button"
            disabled={!optOutPhone.trim()}
            onClick={() => logConsent('opt_out', optOutPhone.trim())}
            className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold disabled:opacity-40"
          >
            Block Contact
          </button>
        </div>
        <div className="max-h-36 overflow-y-auto space-y-1.5 text-xs">
          {consents.length === 0 ? (
            <p className="text-slate-400">No consent or opt-out records logged yet.</p>
          ) : (
            consents.map((c) => (
              <div key={c.id} className="p-2 rounded-lg bg-slate-50 flex items-center justify-between">
                <span className="font-bold uppercase text-[10px] text-[#2563eb]">{c.recordType}</span>
                <span className="text-slate-600 truncate max-w-[200px]">{c.contactIdentifier || c.lawfulBasis}</span>
                <span className="text-[10px] text-slate-400">{new Date(c.createdAt).toLocaleDateString()}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Restricted-Category Pre-Launch Review (ADM-4) */}
      <form onSubmit={submitRestricted} className="lg:col-span-2 p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4 text-amber-600" /> Regulated / Restricted-Category Pre-Launch Review (ARCON &amp; NAFDAC)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input required placeholder="Campaign Title" value={revForm.campaignTitle} onChange={(e) => setRevForm({ ...revForm, campaignTitle: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <select value={revForm.category} onChange={(e) => setRevForm({ ...revForm, category: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white">
            <option>Loans / Fintech</option>
            <option>Betting / Gaming</option>
            <option>Health Claims / Pharma</option>
            <option>Food &amp; Drugs (NAFDAC)</option>
            <option>Alcohol / Spirits</option>
          </select>
          <input placeholder="ARCON Vetting Ref" value={revForm.arconRef} onChange={(e) => setRevForm({ ...revForm, arconRef: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563eb] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Submit for Review
          </button>
        </div>
        {reviews.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {reviews.map((r) => (
              <span key={r.id} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-xs">
                <CheckCircle2 className={`w-3.5 h-3.5 ${r.status === 'approved' ? 'text-emerald-600' : 'text-amber-600'}`} />
                <strong>{r.campaignTitle}</strong> ({r.category}) — <span className="uppercase font-bold">{r.status}</span>
              </span>
            ))}
          </div>
        )}
      </form>
    </div>
  );
};
