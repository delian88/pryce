import React, { useEffect, useMemo, useState } from 'react';
import {
  Package,
  ArrowLeftRight,
  Truck,
  Plus,
  Pencil,
  Trash2,
  Download,
  Printer,
  X,
  AlertTriangle,
  ArrowUpCircle,
  UserCheck
} from 'lucide-react';
import { tenantFetch, useTenantRecords, TenantRecordRow } from '../../lib/tenantApi';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';

const CATEGORIES = [
  'FMCG & Packaged Goods',
  'Electronics & Gadgets',
  'Fashion & Apparel',
  'Beauty & Personal Care',
  'Home & Appliances',
  'Industrial & B2B',
  'Promotional Collateral',
  'Other'
];

const MOVEMENT_TYPES = [
  { id: 'restock', label: 'Restock (Incoming)' },
  { id: 'allocate', label: 'Allocate to Marketer / Van' },
  { id: 'return', label: 'Return from Marketer' },
  { id: 'sale', label: 'Field Sale / Dispatch (Out)' },
  { id: 'transfer', label: 'Branch Transfer' },
  { id: 'damaged', label: 'Damaged / Write-Off' }
];

const inputCls =
  'w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb] bg-white';

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const emptyStockForm = () => ({
  sku: '',
  product: '',
  category: CATEGORIES[0],
  warehouse: 'Main Warehouse',
  warehouseStock: '',
  allocatedToMarketers: '0',
  reorderLevel: '20',
  costPrice: '',
  unitPrice: '',
  supplier: '',
  batchNumber: '',
  expiryDate: '',
  notes: ''
});

interface Props {
  legacyMarketers: string[];
  searchQuery?: string;
  openCreateTrigger?: number;
}

export const InventoryMovementHub: React.FC<Props> = ({
  legacyMarketers,
  searchQuery = '',
  openCreateTrigger = 0
}) => {
  const { formatCurrency, settings } = useSiteConfig();
  const toast = useToast();

  const items = useTenantRecords('stock_item');
  const movements = useTenantRecords('stock_movement');
  const kymMarketers = useTenantRecords('marketer_kym');
  const branches = useTenantRecords('branch');

  const [tab, setTab] = useState<'catalog' | 'movements' | 'allocations'>('catalog');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Healthy' | 'Low Stock' | 'Out of Stock'>('All');
  const [moveFilter, setMoveFilter] = useState('All');

  // Log / Edit Stock Item Modal
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyStockForm);
  const [savingItem, setSavingItem] = useState(false);

  // Stock Movement Modal
  const [moveRow, setMoveRow] = useState<TenantRecordRow | null>(null);
  const [moveForm, setMoveForm] = useState({
    type: 'allocate',
    quantity: '1',
    marketerName: '',
    toLocation: '',
    note: ''
  });
  const [moving, setMoving] = useState(false);

  const allMarketerNames = useMemo(() => {
    const set = new Set<string>(legacyMarketers);
    kymMarketers.records.forEach((m) => {
      if (m.data.fullName) set.add(String(m.data.fullName));
    });
    return Array.from(set).filter(Boolean);
  }, [legacyMarketers, kymMarketers.records]);

  const branchNames = useMemo(() => {
    const list = ['Main Warehouse', ...branches.records.map((b) => String(b.data.name || '')).filter(Boolean)];
    return Array.from(new Set(list));
  }, [branches.records]);

  useEffect(() => {
    if (openCreateTrigger > 0) {
      setEditingId(null);
      setForm(emptyStockForm());
      setShowItemModal(true);
    }
  }, [openCreateTrigger]);

  const kpis = useMemo(() => {
    let warehouseUnits = 0;
    let allocatedUnits = 0;
    let valuation = 0;
    let lowCount = 0;
    items.records.forEach((r) => {
      const ws = num(r.data.warehouseStock);
      const alloc = num(r.data.allocatedToMarketers);
      const price = num(r.data.unitPrice);
      warehouseUnits += ws;
      allocatedUnits += alloc;
      valuation += (ws + alloc) * price;
      if (['Low Stock', 'Out of Stock'].includes(String(r.data.status || ''))) lowCount += 1;
    });
    return { skus: items.records.length, warehouseUnits, allocatedUnits, valuation, lowCount };
  }, [items.records]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.records.filter((r) => {
      const st = String(r.data.status || 'Healthy');
      if (statusFilter !== 'All' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        String(r.data.product || '').toLowerCase().includes(q) ||
        String(r.data.sku || '').toLowerCase().includes(q) ||
        String(r.data.category || '').toLowerCase().includes(q) ||
        String(r.data.warehouse || '').toLowerCase().includes(q)
      );
    });
  }, [items.records, statusFilter, searchQuery]);

  const filteredMovements = useMemo(() => {
    return movements.records.filter((m) => moveFilter === 'All' || String(m.data.type || '') === moveFilter);
  }, [movements.records, moveFilter]);

  // Net marketer allocations computed from movement audit trail
  const marketerAllocations = useMemo(() => {
    const map: Record<string, { marketer: string; units: number; value: number; skus: Set<string> }> = {};
    movements.records.forEach((m) => {
      const d = m.data;
      const mk = String(d.marketerName || '').trim();
      if (!mk) return;
      if (!map[mk]) map[mk] = { marketer: mk, units: 0, value: 0, skus: new Set() };
      const qty = num(d.quantity);
      const val = num(d.value);
      if (d.type === 'Allocated to Marketer') {
        map[mk].units += qty;
        map[mk].value += val;
        if (d.product) map[mk].skus.add(String(d.product));
      } else if (d.type === 'Marketer Return' || d.type === 'Field Sale (Out)') {
        map[mk].units = Math.max(0, map[mk].units - qty);
        map[mk].value = Math.max(0, map[mk].value - val);
      }
    });
    return Object.values(map).sort((a, b) => b.value - a.value);
  }, [movements.records]);

  const openEditItem = (row: TenantRecordRow) => {
    const d = row.data || {};
    setEditingId(row.id);
    setForm({
      ...emptyStockForm(),
      ...d,
      warehouseStock: String(d.warehouseStock ?? '0'),
      allocatedToMarketers: String(d.allocatedToMarketers ?? '0'),
      reorderLevel: String(d.reorderLevel ?? '20'),
      costPrice: String(d.costPrice ?? ''),
      unitPrice: String(d.unitPrice ?? '')
    });
    setShowItemModal(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingItem(true);
    const stock = num(form.warehouseStock);
    const reorder = num(form.reorderLevel || 20);
    const status = stock <= 0 ? 'Out of Stock' : stock <= reorder ? 'Low Stock' : 'Healthy';
    const payload = {
      ...form,
      sku: form.sku.trim() || `SKU-${Date.now().toString().slice(-5)}`,
      product: form.product.trim(),
      warehouseStock: stock,
      allocatedToMarketers: num(form.allocatedToMarketers),
      reorderLevel: reorder,
      costPrice: num(form.costPrice),
      unitPrice: num(form.unitPrice),
      status
    };

    const r = await tenantFetch(editingId ? `/records/stock_item/${editingId}` : '/records/stock_item', {
      method: editingId ? 'PUT' : 'POST',
      body: payload
    });
    setSavingItem(false);
    if (r.ok) {
      toast.success(editingId ? 'Stock item updated.' : 'Stock item logged to inventory!');
      setShowItemModal(false);
      await items.reload();
    } else {
      toast.error(r.data.message || 'Unable to save stock item.');
    }
  };

  const openMoveModal = (row: TenantRecordRow, defaultType: string) => {
    setMoveRow(row);
    setMoveForm({
      type: defaultType,
      quantity: '1',
      marketerName: allMarketerNames[0] || '',
      toLocation: '',
      note: ''
    });
  };

  const handleRecordMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveRow) return;
    setMoving(true);
    const r = await tenantFetch(`/inventory/items/${moveRow.id}/move`, {
      method: 'POST',
      body: {
        ...moveForm,
        quantity: num(moveForm.quantity)
      }
    });
    setMoving(false);
    if (r.ok) {
      toast.success(r.data.message || 'Stock movement recorded!');
      setMoveRow(null);
      await Promise.all([items.reload(), movements.reload()]);
    } else {
      toast.error(r.data.message || 'Unable to record stock movement.');
    }
  };

  const exportInventoryCsv = () => {
    const headers = ['SKU', 'Product', 'Category', 'Warehouse', 'Warehouse Stock', 'Allocated to Marketers', 'Unit Price', 'Total Valuation', 'Status', 'Supplier'];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredItems.map((r) => {
      const d = r.data;
      const val = (num(d.warehouseStock) + num(d.allocatedToMarketers)) * num(d.unitPrice);
      return [d.sku, d.product, d.category, d.warehouse, num(d.warehouseStock), num(d.allocatedToMarketers), num(d.unitPrice), val, d.status, d.supplier]
        .map(esc)
        .join(',');
    });
    const csv = [headers.map(esc).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pryce-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Inventory exported to CSV!');
  };

  const previewVal = num(form.warehouseStock) * num(form.unitPrice);
  const previewMargin = num(form.unitPrice) > 0 && num(form.costPrice) > 0
    ? Math.round(((num(form.unitPrice) - num(form.costPrice)) / num(form.unitPrice)) * 100)
    : 0;

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Warehouse Stock</div>
          <div className="text-2xl font-black font-display text-pryce-navy mt-1">
            {kpis.warehouseUnits.toLocaleString()} <span className="text-xs font-semibold text-slate-400">units ({kpis.skus} SKUs)</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Allocated to Marketers</div>
          <div className="text-2xl font-black font-display text-[#2563eb] mt-1">{kpis.allocatedUnits.toLocaleString()}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Inventory Value</div>
          <div className="text-xl sm:text-2xl font-black font-display text-emerald-600 mt-1">{formatCurrency(kpis.valuation)}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Low / Out of Stock</div>
          <div className={`text-2xl font-black font-display mt-1 ${kpis.lowCount > 0 ? 'text-rose-600' : 'text-slate-600'}`}>
            {kpis.lowCount}
          </div>
        </div>
      </div>

      {/* Sub-Tabs & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-2xl">
          {[
            { id: 'catalog' as const, label: `Inventory Catalog (${items.records.length})`, icon: <Package className="w-3.5 h-3.5" /> },
            { id: 'movements' as const, label: `Product Movement (${movements.records.length})`, icon: <ArrowLeftRight className="w-3.5 h-3.5" /> },
            { id: 'allocations' as const, label: `Marketer Allocations (${marketerAllocations.length})`, icon: <Truck className="w-3.5 h-3.5" /> }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                tab === t.id ? 'bg-white text-[#2563eb] shadow-xs' : 'text-slate-600 hover:text-pryce-navy'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportInventoryCsv}
            disabled={filteredItems.length === 0}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm(emptyStockForm());
              setShowItemModal(true);
            }}
            className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-4 py-2.5 rounded-full shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Stock Item</span>
          </button>
        </div>
      </div>

      {/* ==================== TAB 1: INVENTORY CATALOG ==================== */}
      {tab === 'catalog' && (
        <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Healthy', 'Low Stock', 'Out of Stock'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                  statusFilter === st ? 'bg-[#2563eb] text-white' : 'bg-slate-100 text-slate-600 hover:bg-blue-50'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {items.loading ? (
            <div className="h-28 rounded-2xl bg-slate-50 animate-pulse" />
          ) : filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3 bg-slate-50/50">
              <p className="text-sm font-bold text-pryce-navy">No stock items logged yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Log your warehouse SKUs with cost/selling prices, reorder thresholds, and allocate stock directly to field marketers with full movement audit trails.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyStockForm());
                  setShowItemModal(true);
                }}
                className="bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full"
              >
                Log First Stock Item
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px] text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-3">Product &amp; SKU</th>
                    <th className="py-3 px-3">Warehouse</th>
                    <th className="py-3 px-3">In Warehouse</th>
                    <th className="py-3 px-3">Allocated</th>
                    <th className="py-3 px-3">Unit Price &amp; Value</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((row) => {
                    const d = row.data;
                    const ws = num(d.warehouseStock);
                    const alloc = num(d.allocatedToMarketers);
                    const price = num(d.unitPrice);
                    const val = (ws + alloc) * price;
                    const st = String(d.status || 'Healthy');
                    return (
                      <tr key={row.id} className="hover:bg-[#eef4ff]/60 transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-bold text-pryce-navy">{d.product}</div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {d.sku} · {d.category || 'General'}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600">{d.warehouse || 'Main Warehouse'}</td>
                        <td className="py-3 px-3 font-black text-pryce-navy">{ws.toLocaleString()}</td>
                        <td className="py-3 px-3 font-bold text-[#2563eb]">{alloc.toLocaleString()}</td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-800">{formatCurrency(price)}</div>
                          <div className="text-[10px] text-emerald-700 font-semibold">Val: {formatCurrency(val)}</div>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center space-x-1 text-[11px] font-bold px-2.5 py-1 rounded-full ${
                              st === 'Out of Stock'
                                ? 'bg-rose-50 text-rose-700'
                                : st === 'Low Stock'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {st !== 'Healthy' && <AlertTriangle className="w-3 h-3" />}
                            <span>{st}</span>
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openMoveModal(row, 'restock')}
                              className="inline-flex items-center space-x-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px] px-2.5 py-1 rounded-full"
                              title="Restock incoming units"
                            >
                              <ArrowUpCircle className="w-3.5 h-3.5" />
                              <span>Restock</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openMoveModal(row, 'allocate')}
                              className="inline-flex items-center space-x-1 bg-blue-50 hover:bg-blue-100 text-[#1d4ed8] font-bold text-[11px] px-2.5 py-1 rounded-full"
                              title="Allocate stock to a field marketer or record movement"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                              <span>Move / Allocate</span>
                            </button>
                            <button type="button" onClick={() => openEditItem(row)} className="p-1.5 rounded-lg text-slate-400 hover:text-[#2563eb] hover:bg-blue-50">
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!window.confirm(`Delete SKU "${d.product}"?`)) return;
                                await tenantFetch(`/records/stock_item/${row.id}`, { method: 'DELETE' });
                                toast.success('Stock item deleted.');
                                await items.reload();
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-4 h-4" />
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
      )}

      {/* ==================== TAB 2: PRODUCT MOVEMENT AUDIT TRAIL ==================== */}
      {tab === 'movements' && (
        <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Restock (In)', 'Allocated to Marketer', 'Marketer Return', 'Field Sale (Out)', 'Branch Transfer', 'Damaged / Adjustment'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setMoveFilter(t)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                    moveFilter === t ? 'bg-[#2563eb] text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 text-xs font-bold text-slate-700"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Audit Log</span>
            </button>
          </div>

          {filteredMovements.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No product movements recorded yet. Use <strong>Restock</strong> or <strong>Move / Allocate</strong> on any SKU.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[740px] text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 px-3">Date &amp; Ref</th>
                    <th className="py-2.5 px-3">Product</th>
                    <th className="py-2.5 px-3">Movement Type</th>
                    <th className="py-2.5 px-3">From → To</th>
                    <th className="py-2.5 px-3">Qty &amp; Value</th>
                    <th className="py-2.5 px-3 text-right">Recorded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMovements.map((m) => {
                    const d = m.data;
                    return (
                      <tr key={m.id} className="hover:bg-[#eef4ff]/60">
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-mono font-bold text-[#2563eb]">{d.reference}</div>
                          <div className="text-[10px] text-slate-400">{new Date(d.movedAt || m.createdAt).toLocaleString()}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-pryce-navy">{d.product}</div>
                          <div className="font-mono text-[10px] text-slate-400">{d.sku}</div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d4ed8]">
                            {d.type}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-600">
                          {d.fromLocation} → <strong>{d.toLocation}</strong>
                          {d.note && <div className="text-[10px] text-slate-400">{d.note}</div>}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-black text-pryce-navy">{num(d.quantity).toLocaleString()} units</div>
                          <div className="text-[10px] text-emerald-700">{formatCurrency(num(d.value))}</div>
                        </td>
                        <td className="py-3 px-3 text-right text-slate-500">{d.recordedBy || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: MARKETER ALLOCATIONS ==================== */}
      {tab === 'allocations' && (
        <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-black font-display text-pryce-navy">Marketer Field Stock Allocations</h2>
            <p className="text-xs text-slate-500">Real-time custody tracking of units currently held by your field marketers and sales vans.</p>
          </div>
          {marketerAllocations.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No stock currently allocated to marketers. Click <strong>Move / Allocate</strong> on any SKU to assign field inventory.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {marketerAllocations.map((a) => (
                <div key={a.marketer} className="rounded-2xl border border-slate-200 p-4 space-y-2.5 bg-slate-50/50">
                  <div className="flex items-center space-x-2">
                    <UserCheck className="w-4 h-4 text-[#2563eb]" />
                    <span className="font-black text-sm text-pryce-navy">{a.marketer}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Units Held</div>
                      <div className="text-base font-black text-[#2563eb]">{a.units.toLocaleString()}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Stock Value</div>
                      <div className="text-base font-black text-emerald-600">{formatCurrency(a.value)}</div>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Products: <strong>{Array.from(a.skus).join(', ') || '—'}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== UPGRADED LOG / EDIT STOCK ITEM MODAL ==================== */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-white">{editingId ? 'Edit Stock Item' : 'Log Stock Item'}</h3>
                <p className="text-xs text-blue-100">Track warehouse quantity, unit valuation, reorder alert, and supplier details.</p>
              </div>
              <button type="button" onClick={() => setShowItemModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveItem} className="p-6 space-y-4 overflow-y-auto text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Product Name *</label>
                  <input required placeholder="e.g. Premium Solar Inverter 2.5kVA" value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">SKU Code (auto-generated if blank)</label>
                  <input placeholder="e.g. SKU-INV-2500" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Warehouse / Branch Location</label>
                  <select value={form.warehouse} onChange={(e) => setForm({ ...form, warehouse: e.target.value })} className={inputCls}>
                    {branchNames.map((b) => <option key={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Warehouse Stock Units *</label>
                  <input required type="number" min="0" placeholder="e.g. 250" value={form.warehouseStock} onChange={(e) => setForm({ ...form, warehouseStock: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Low-Stock Reorder Alert Level</label>
                  <input type="number" min="0" value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Unit Cost Price ({settings.defaultCurrency})</label>
                  <input type="number" min="0" step="any" placeholder="e.g. 12000" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Selling Unit Price ({settings.defaultCurrency}) *</label>
                  <input required type="number" min="0" step="any" placeholder="e.g. 18500" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Supplier Name</label>
                  <input placeholder="e.g. Dangote Distributors" value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} className={inputCls} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Batch / Lot No.</label>
                    <input placeholder="LOT-04" value={form.batchNumber} onChange={(e) => setForm({ ...form, batchNumber: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Expiry Date</label>
                    <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className={inputCls} />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1">Notes</label>
                  <textarea rows={2} placeholder="Storage instructions, packaging specs, or barcode notes..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputCls} />
                </div>
              </div>

              {previewVal > 0 && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-800">Estimated Warehouse Stock Valuation:</span>
                  <span className="font-black text-emerald-700 text-sm">
                    {formatCurrency(previewVal)} {previewMargin > 0 ? `(${previewMargin}% margin)` : ''}
                  </span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowItemModal(false)} className="px-4 py-2 text-xs text-slate-600">Cancel</button>
                <button type="submit" disabled={savingItem} className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-6 py-2.5 rounded-full disabled:opacity-50">
                  {savingItem ? 'Saving...' : editingId ? 'Save Changes' : 'Log Stock Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== STOCK MOVEMENT / ALLOCATION MODAL ==================== */}
      {moveRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-white">Record Product Movement</h3>
                <p className="text-xs text-blue-100">{moveRow.data.product} ({moveRow.data.warehouseStock} in warehouse · {moveRow.data.allocatedToMarketers || 0} allocated)</p>
              </div>
              <button type="button" onClick={() => setMoveRow(null)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleRecordMovement} className="p-6 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Movement Type *</label>
                <select value={moveForm.type} onChange={(e) => setMoveForm({ ...moveForm, type: e.target.value })} className={inputCls}>
                  {MOVEMENT_TYPES.map((m) => (
                    <option key={m.id} value={m.id}>{m.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Quantity (Units) *</label>
                <input required type="number" min="1" value={moveForm.quantity} onChange={(e) => setMoveForm({ ...moveForm, quantity: e.target.value })} className={inputCls} />
              </div>
              {['allocate', 'return', 'sale'].includes(moveForm.type) && (
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Marketer / Van Custodian</label>
                  <select value={moveForm.marketerName} onChange={(e) => setMoveForm({ ...moveForm, marketerName: e.target.value })} className={inputCls}>
                    <option value="">— Select Marketer —</option>
                    {allMarketerNames.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
              )}
              {['transfer', 'sale'].includes(moveForm.type) && (
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {moveForm.type === 'transfer' ? 'Destination Branch' : 'Customer / Destination'}
                  </label>
                  <input placeholder={moveForm.type === 'transfer' ? 'e.g. Abuja Branch' : 'e.g. Retail Customer'} value={moveForm.toLocation} onChange={(e) => setMoveForm({ ...moveForm, toLocation: e.target.value })} className={inputCls} />
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Movement Note / Waybill Ref</label>
                <input placeholder="e.g. Van #2 morning dispatch" value={moveForm.note} onChange={(e) => setMoveForm({ ...moveForm, note: e.target.value })} className={inputCls} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setMoveRow(null)} className="px-4 py-2 text-xs text-slate-600">Cancel</button>
                <button type="submit" disabled={moving} className="bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full disabled:opacity-50">
                  {moving ? 'Recording...' : 'Record Movement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
