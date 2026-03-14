'use client';

import { useEffect, useState } from 'react';
import { MapPin, Search, CalendarDays, AlertTriangle, CheckSquare, CheckCircle2 } from "lucide-react";
import { formatQty } from "@/lib/utils";

interface InventoryRow {
  id: string;
  locationName: string;
  lpnCode: string;
  itemSku: string;
  itemName: string;
  itemUom: string;
  itemQtyPerBox: number | null;
  quantity: number;
  status: string;
  locationStatus: string | null;
  receivedDate: string | null;
  expiryDate: string | null;
}

export default function LocationsPage() {
  const [inventory, setInventory] = useState<InventoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [locStatus, setLocStatus] = useState('ALL');
  const [appliedLocStatus, setAppliedLocStatus] = useState('ALL');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchInventory = () => {
    fetch('/api/inventory/locations')
      .then(res => res.json())
      .then(data => { setInventory(data); setLoading(false); setSelectedIds(new Set()); });
  };

  useEffect(() => { fetchInventory(); }, []);

  const fmtDate = (d: string | null) => {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' });
  };

  const isExpiringSoon = (d: string | null) => {
    if (!d) return false;
    const diff = new Date(d).getTime() - Date.now();
    return diff > 0 && diff < 30 * 24 * 60 * 60 * 1000;
  };

  const isExpired = (d: string | null) => {
    if (!d) return false;
    return new Date(d).getTime() < Date.now();
  };

  const filtered = inventory.filter(row => {
    const matchSearch = appliedSearch === '' ||
      row.lpnCode.toLowerCase().includes(appliedSearch.toLowerCase()) ||
      row.itemSku.toLowerCase().includes(appliedSearch.toLowerCase()) ||
      row.itemName.toLowerCase().includes(appliedSearch.toLowerCase()) ||
      row.locationName.toLowerCase().includes(appliedSearch.toLowerCase());
    
    const matchLocStatus = appliedLocStatus === 'ALL' || row.locationStatus === appliedLocStatus;

    return matchSearch && matchLocStatus;
  });

  const handleSearchClick = () => {
    setAppliedSearch(search);
    setAppliedLocStatus(locStatus);
  };

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const handleConfirm = () => {
    if (selectedIds.size === 0) return;
    showToast('success', `${selectedIds.size}개 항목에 대한 작업이 확정되었습니다.`);
    setSelectedIds(new Set());
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <span className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-8 min-h-full bg-gradient-to-br from-slate-50 via-white to-blue-50/30 overflow-y-auto pb-24">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-2xl text-sm font-medium flex items-center gap-2 animate-[slideIn_0.3s_ease-out] ${
          toast.type === 'success' ? 'bg-emerald-600' : 'bg-red-600'
        } text-white`}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">재고 조회</h1>
          <p className="text-slate-500 mt-1 text-sm">Locations — 위치별 재고 현황을 검색하고 다중 선택하여 확정합니다.</p>
        </div>
        <div className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text" placeholder="Search LPN, SKU, Location..."
              value={search} onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearchClick()}
              className="pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 bg-white/80 backdrop-blur-sm shadow-sm w-64 transition-all"
            />
            <select
              value={locStatus} onChange={e => setLocStatus(e.target.value)}
              className="px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 bg-white/80 backdrop-blur-sm shadow-sm transition-all"
            >
              <option value="ALL">전체 상태 (Locations)</option>
              <option value="AVAILABLE">사용가능 (가용)</option>
              <option value="HOLD">보류 (Hold)</option>
            </select>
          </div>
          <button onClick={handleSearchClick} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-1 transition-colors shadow-sm h-full">
            조회
          </button>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden hover:shadow-md transition-all duration-300">
        <div className="p-4 md:p-5 border-b border-slate-100 bg-gradient-to-r from-indigo-50/80 to-blue-50/50 flex justify-between items-center flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-100 rounded-xl flex items-center justify-center">
              <MapPin className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-sm">Location View</h2>
              <p className="text-[11px] text-slate-500">{filtered.length} record(s)</p>
            </div>
          </div>

          {/* Action Bar (Visible when selected) */}
          <div className={`flex items-center gap-4 transition-all duration-300 ${selectedIds.size > 0 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'}`}>
            <span className="text-sm font-semibold text-blue-800 bg-blue-100/50 px-3 py-1.5 rounded-lg border border-blue-200">
              {selectedIds.size} Selected
            </span>
            <button 
              onClick={handleConfirm}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-md hover:from-blue-700 hover:to-indigo-700 transition-all active:scale-[0.98]">
              <CheckCircle2 className="w-4 h-4" />
              선택 항목 확정
            </button>
          </div>
        </div>

        <div className="overflow-auto flex-1 bg-white max-h-[700px]">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] text-slate-500 bg-slate-50/80 uppercase border-b border-slate-200 sticky top-0 z-10">
              <tr>
                <th className="px-5 py-3.5 w-12 text-center">
                  <input type="checkbox" 
                    checked={selectedIds.size === filtered.length && filtered.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedIds(new Set(filtered.map(f => f.id)));
                      else setSelectedIds(new Set());
                    }}
                    className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer" />
                </th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">Location</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">LPN</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">Item</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider text-right">Qty</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider text-center">UOM</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">LPN Status</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">Loc Status</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">Received</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">Expiry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(row => (
                <tr key={row.id} 
                    onClick={() => toggleSelection(row.id)}
                    className={`cursor-pointer transition-colors ${selectedIds.has(row.id) ? 'bg-blue-50/50' : 'hover:bg-blue-50/20'}`}>
                  <td className="px-5 py-3 text-center" onClick={e => e.stopPropagation()}>
                    <input type="checkbox" 
                           checked={selectedIds.has(row.id)} 
                           onChange={() => toggleSelection(row.id)}
                           className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer" />
                  </td>
                  <td className="px-5 py-3 font-bold text-blue-600">{row.locationName}</td>
                  <td className="px-5 py-3 font-mono font-medium text-slate-700">{row.lpnCode}</td>
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-900 text-sm">{row.itemName}</div>
                    <div className="text-slate-400 text-[11px] mt-0.5 font-mono">{row.itemSku}</div>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="font-bold text-slate-800 text-sm">{row.quantity}</div>
                    {row.itemUom === 'BOX' && <div className="text-[10px] text-slate-500">{formatQty(row.quantity, row.itemUom, row.itemQtyPerBox)}</div>}
                  </td>
                  <td className="px-5 py-3 text-center font-bold text-slate-500 bg-slate-50/50 border-x border-slate-100/50 text-xs">
                    {row.itemUom}
                  </td>
                  <td className="px-5 py-3">
                    {row.status === 'HOLD' ? (
                      <span className="bg-red-50 text-red-600 border border-red-200 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider">Hold</span>
                    ) : row.status === 'ALLOCATED' ? (
                      <span className="bg-amber-50 text-amber-600 border border-amber-200 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider">Alloc</span>
                    ) : row.status === '-' ? (
                      <span className="text-slate-300">-</span>
                    ) : (
                      <span className="bg-emerald-50 text-emerald-600 border border-emerald-200 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider">Avail</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    {row.locationStatus === 'HOLD' ? (
                      <span className="bg-red-50 text-red-600 border border-red-200 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider">Loc-Hold</span>
                    ) : row.locationStatus === 'AVAILABLE' ? (
                      <span className="bg-blue-50 text-blue-600 border border-blue-200 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider">Loc-Avail</span>
                    ) : (
                      <span className="text-slate-300">-</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-500">{fmtDate(row.receivedDate)}</td>
                  <td className="px-5 py-3 text-xs">
                    {row.expiryDate ? (
                      <span className={`font-medium flex items-center gap-1 ${
                        isExpired(row.expiryDate) ? 'text-red-600' :
                        isExpiringSoon(row.expiryDate) ? 'text-amber-600' :
                        'text-slate-600'
                      }`}>
                        {(isExpired(row.expiryDate) || isExpiringSoon(row.expiryDate)) && <AlertTriangle className="w-3 h-3" />}
                        {fmtDate(row.expiryDate)}
                      </span>
                    ) : (
                      <span className="text-slate-300">-</span>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="font-medium text-center text-slate-400 p-12">No inventory data found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
