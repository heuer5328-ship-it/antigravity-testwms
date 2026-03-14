'use client';

import { useEffect, useState } from 'react';
import { PackageSearch, X, CalendarClock, Edit2 } from "lucide-react";

export default function ItemMasterPage() {
  const [vendors, setVendors] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Item form
  const [showItemForm, setShowItemForm] = useState(false);
  const [editItemId, setEditItemId] = useState<string | null>(null);
  const [iSku, setISku] = useState('');
  const [iName, setIName] = useState('');
  const [iDesc, setIDesc] = useState('');
  const [iPrice, setIPrice] = useState('');
  const [iVendor, setIVendor] = useState('');
  const [iShelfLife, setIShelfLife] = useState('');
  const [iUom, setIUom] = useState<'EA' | 'BOX'>('EA');
  const [iQtyPerBox, setIQtyPerBox] = useState('');
  const [iErr, setIErr] = useState('');

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchAll = () => {
    Promise.all([
      fetch('/api/master/vendors').then(res => res.json()),
      fetch('/api/master/items').then(res => res.json())
    ]).then(([vendorsData, itemsData]) => {
      setVendors(vendorsData);
      setItems(itemsData);
      setLoading(false);
    });
  };

  useEffect(() => { fetchAll(); }, []);

  const handleAddItem = async () => {
    setIErr('');
    if (!iSku.trim() || !iName.trim()) { setIErr('SKU and Name are required.'); return; }

    const url = editItemId ? `/api/master/items/${editItemId}` : '/api/master/items';
    const method = editItemId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sku: iSku.trim(), name: iName.trim(),
        description: iDesc.trim() || undefined,
        price: iPrice !== '' ? Number(iPrice) : undefined,
        vendorCode: iVendor.trim() || undefined,
        shelfLifeDays: iShelfLife !== '' ? Number(iShelfLife) : undefined,
        uom: iUom,
        qtyPerBox: iQtyPerBox !== '' ? Number(iQtyPerBox) : undefined,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast('success', `Item ${data.sku} ${editItemId ? 'updated' : 'created'}`);
      setISku(''); setIName(''); setIDesc(''); setIPrice(''); setIVendor(''); setIShelfLife(''); setIUom('EA'); setIQtyPerBox('');
      setEditItemId(null);
      setShowItemForm(false);
      fetchAll();
    } else { setIErr(data.error || 'Failed'); }
  };

  const handleEditClick = (item: any) => {
    setIErr('');
    setEditItemId(item.id);
    setISku(item.sku);
    setIName(item.name);
    setIDesc(item.description || '');
    setIPrice(item.price !== null && item.price !== undefined ? String(item.price) : '');
    setIVendor(item.vendor?.code || '');
    setIShelfLife(item.shelfLifeDays !== null && item.shelfLifeDays !== undefined ? String(item.shelfLifeDays) : '');
    setIUom(item.uom as 'EA' | 'BOX' || 'EA');
    setIQtyPerBox(item.qtyPerBox !== null && item.qtyPerBox !== undefined ? String(item.qtyPerBox) : '');
    setShowItemForm(true);
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <span className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-8 min-h-full bg-gradient-to-br from-slate-50 via-white to-indigo-50/30 overflow-y-auto">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-2xl text-sm font-medium flex items-center gap-2 animate-[slideIn_0.3s_ease-out] ${
          toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.msg}
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">자재 마스터</h1>
        <p className="text-slate-500 mt-1 text-sm">Item Master — 자재(품목) 정보를 관리합니다.</p>
      </div>

      {/* Item Master */}
      <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden hover:shadow-md transition-all duration-300">
        <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-emerald-50/80 to-teal-50/50 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-emerald-100 rounded-xl flex items-center justify-center">
              <PackageSearch className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-sm">Item Master</h2>
              <p className="text-[11px] text-slate-500">{items.length} item(s)</p>
            </div>
          </div>
          <button onClick={() => { 
              if (showItemForm) {
                setShowItemForm(false);
                setEditItemId(null);
                setISku(''); setIName(''); setIDesc(''); setIPrice(''); setIVendor(''); setIShelfLife(''); setIUom('EA'); setIQtyPerBox('');
              } else {
                setShowItemForm(true);
              }
              setIErr(''); 
            }}
            className="text-xs bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-lg font-bold hover:bg-emerald-100 transition-colors border border-emerald-200">
            {showItemForm ? '✕ Close' : '+ Add Item'}
          </button>
        </div>

        {/* Item Add Form */}
        {showItemForm && (
          <div className="p-4 border-b border-emerald-100 bg-gradient-to-br from-emerald-50/40 to-white space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-emerald-800">{editItemId ? 'Edit Item' : 'New Item'}</h3>
              <button onClick={() => {
                setShowItemForm(false);
                setEditItemId(null);
                setISku(''); setIName(''); setIDesc(''); setIPrice(''); setIVendor(''); setIShelfLife(''); setIUom('EA'); setIQtyPerBox('');
              }} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="SKU *" value={iSku} onChange={e => setISku(e.target.value)} disabled={!!editItemId}
                className={`px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-400 outline-none transition-all ${editItemId ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''}`} />
              <input placeholder="Item Name *" value={iName} onChange={e => setIName(e.target.value)}
                className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-400 outline-none transition-all" />
              <input placeholder="Description" value={iDesc} onChange={e => setIDesc(e.target.value)}
                className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-400 outline-none transition-all" />
              <input placeholder="Price" type="number" step="0.01" value={iPrice} onChange={e => setIPrice(e.target.value)}
                className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-400 outline-none transition-all" />
            </div>
            <select value={iVendor} onChange={e => setIVendor(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500/40 outline-none text-slate-700 font-medium transition-all">
              <option value="">Select Vendor (optional)</option>
              {vendors.map(v => <option key={v.id} value={v.code}>{v.code} - {v.name}</option>)}
            </select>
            {/* Shelf Life Days */}
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <CalendarClock className="w-3.5 h-3.5 text-amber-500" /> Shelf Life (출고허용일)
            </div>
            <div className="relative">
              <input placeholder="e.g. 30" type="number" min="0" value={iShelfLife} onChange={e => setIShelfLife(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400 outline-none transition-all pr-12" />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-medium">days</span>
            </div>
            {/* UOM */}
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              📦 단위 (Unit of Measure)
            </div>
            <div className="flex gap-2">
              <button onClick={() => setIUom('EA')}
                className={`flex-1 text-xs font-bold py-2 rounded-xl border-2 transition-all ${iUom === 'EA' ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-500'}`}>
                EA (개)
              </button>
              <button onClick={() => setIUom('BOX')}
                className={`flex-1 text-xs font-bold py-2 rounded-xl border-2 transition-all ${iUom === 'BOX' ? 'border-orange-400 bg-orange-50 text-orange-700' : 'border-slate-200 bg-white text-slate-500'}`}>
                BOX (박스)
              </button>
            </div>
            {iUom === 'BOX' && (
              <div className="relative">
                <input placeholder="BOX당 수량 (e.g. 24)" type="number" min="1" value={iQtyPerBox} onChange={e => setIQtyPerBox(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-orange-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500/40 focus:border-orange-400 outline-none transition-all pr-16" />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-orange-400 font-medium">EA/BOX</span>
              </div>
            )}
            {iErr && <p className="text-xs text-red-500 font-medium">❌ {iErr}</p>}
            <button onClick={handleAddItem}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold py-2.5 rounded-xl shadow-md shadow-emerald-500/20 hover:from-emerald-700 hover:to-teal-700 transition-all active:scale-[0.98]">
              {editItemId ? 'Update' : 'Register'} Item
            </button>
          </div>
        )}

        <div className="overflow-auto flex-1 bg-white max-h-[600px]">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] text-slate-500 bg-slate-50/80 uppercase border-b border-slate-200 sticky top-0">
              <tr>
                <th className="px-5 py-3.5 font-semibold tracking-wider">SKU</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">Description</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">UOM</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">Vendor</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">Price</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">Shelf Life</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-emerald-50/40 transition-colors group">
                  <td className="px-5 py-3 font-bold text-emerald-600 font-mono">{item.sku}</td>
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-900">{item.name}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{item.description || ''}</div>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${item.uom === 'BOX' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                      {item.uom || 'EA'}
                    </span>
                    {item.uom === 'BOX' && item.qtyPerBox && (
                      <span className="text-[9px] text-slate-400 ml-1">{item.qtyPerBox}EA/BOX</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-slate-500 font-medium text-xs">{item.vendor?.code || '-'}</td>
                  <td className="px-5 py-3 text-slate-700 text-xs font-mono">${item.price ? item.price.toFixed(2) : '0.00'}</td>
                  <td className="px-5 py-3">
                    {item.shelfLifeDays ? (
                      <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-lg text-[10px] font-bold">
                        <CalendarClock className="w-3 h-3" />
                        {item.shelfLifeDays}일
                      </span>
                    ) : (
                      <span className="text-slate-300 text-xs">-</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button onClick={() => handleEditClick(item)}
                      className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100">
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td colSpan={7} className="px-5 py-8 text-center text-slate-400">No items found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
