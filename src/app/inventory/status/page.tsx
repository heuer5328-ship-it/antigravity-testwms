'use client';

import { useState, useEffect } from 'react';
import { ShieldAlert, Search, CheckSquare, CheckCircle2 } from "lucide-react";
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
}

export default function StatusPage() {
  const [inventory, setInventory] = useState<InventoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [locStatus, setLocStatus] = useState('ALL');
  const [appliedLocStatus, setAppliedLocStatus] = useState('ALL');
  const [selectedLpns, setSelectedLpns] = useState<Set<string>>(new Set());
  const [statusVal, setStatusVal] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchInventory = () => {
    setLoading(true);
    fetch('/api/inventory/locations')
      .then(res => res.json())
      .then(data => { setInventory(data); setLoading(false); setSelectedLpns(new Set()); });
  };

  useEffect(() => { fetchInventory(); }, []);

  const filtered = inventory.filter(row => {
    const matchSearch = appliedSearch === '' ||
      row.lpnCode.toLowerCase().includes(appliedSearch.toLowerCase()) ||
      row.itemSku.toLowerCase().includes(appliedSearch.toLowerCase()) ||
      row.itemName.toLowerCase().includes(appliedSearch.toLowerCase());
    
    const matchLocStatus = appliedLocStatus === 'ALL' || row.locationStatus === appliedLocStatus;

    return matchSearch && matchLocStatus;
  });

  const handleSearchClick = () => {
    setAppliedSearch(search);
    setAppliedLocStatus(locStatus);
  };

  const toggleSelection = (lpnCode: string) => {
    const newSet = new Set(selectedLpns);
    if (newSet.has(lpnCode)) newSet.delete(lpnCode);
    else newSet.add(lpnCode);
    setSelectedLpns(newSet);
  };

  const handleStatusChange = async () => {
    if (selectedLpns.size === 0) { showToast('error', '대상을 1개 이상 선택해주세요.'); return; }
    if (!statusVal) { showToast('error', '변경할 상태를 선택해주세요.'); return; }
    
    setStatusLoading(true);
    let successCount = 0;

    for (const lpnCode of Array.from(selectedLpns)) {
      try {
        const res = await fetch('/api/inventory/status', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lpnCode, status: statusVal }),
        });
        if (res.ok) successCount++;
      } catch(err) {
        console.error(err);
      }
    }
    
    setStatusLoading(false);
    showToast('success', `${successCount}개 LPN의 상태가 ${statusVal}(으)로 변경되었습니다.`);
    fetchInventory();
  };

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
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">상태 변경</h1>
          <p className="text-slate-500 mt-1 text-sm">Status — LPN을 조회하고 다중 선택하여 상태를 일괄 변경합니다 (Available / Hold).</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Inventory List Panel (Left 3/4) */}
        <div className="lg:col-span-3 border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden hover:shadow-md transition-all duration-300">
          <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-amber-50/80 to-slate-50 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-amber-100 rounded-xl flex items-center justify-center">
                <Search className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h2 className="font-bold text-slate-800 text-sm">재고 조회</h2>
                <p className="text-[11px] text-slate-500">{filtered.length} record(s)</p>
              </div>
            </div>
            <div className="relative flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="text" placeholder="Search LPN, SKU, Item..."
                  value={search} onChange={e => setSearch(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearchClick()}
                  className="pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400 w-full sm:w-56 transition-all bg-white" />
              </div>
              <select
                value={locStatus} onChange={e => setLocStatus(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400 bg-white transition-all max-w-[140px]"
              >
                <option value="ALL">Loc: 전체</option>
                <option value="AVAILABLE">Loc: 가용</option>
                <option value="HOLD">Loc: 보류</option>
              </select>
              <button onClick={handleSearchClick} className="bg-amber-500 hover:bg-amber-600 text-white px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors shadow-sm">
                조회
              </button>
            </div>
          </div>
          
          <div className="p-0 flex-1 max-h-[600px] overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-12">
                <span className="w-8 h-8 border-3 border-amber-200 border-t-amber-600 rounded-full animate-spin" />
              </div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="text-[11px] text-slate-500 bg-slate-50 uppercase border-b border-slate-200 sticky top-0 z-10">
                  <tr>
                    <th className="px-5 py-3 w-12 text-center">
                      <input type="checkbox" 
                        checked={selectedLpns.size === filtered.length && filtered.length > 0}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedLpns(new Set(filtered.map(f => f.lpnCode)));
                          else setSelectedLpns(new Set());
                        }}
                        className="w-4 h-4 text-amber-600 border-slate-300 rounded focus:ring-amber-500 cursor-pointer" />
                    </th>
                    <th className="px-5 py-3">LPN</th>
                    <th className="px-5 py-3">Item / SKU</th>
                    <th className="px-5 py-3">Location</th>
                    <th className="px-5 py-3 text-right">Qty</th>
                    <th className="px-5 py-3 text-center">UOM</th>
                    <th className="px-5 py-3">LPN Status</th>
                    <th className="px-5 py-3">Loc Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map(row => (
                    <tr key={row.id} 
                        onClick={() => toggleSelection(row.lpnCode)}
                        className={`cursor-pointer transition-colors ${selectedLpns.has(row.lpnCode) ? 'bg-amber-50/50' : 'hover:bg-slate-50'}`}>
                      <td className="px-5 py-3 text-center" onClick={e => e.stopPropagation()}>
                        <input type="checkbox" 
                               checked={selectedLpns.has(row.lpnCode)} 
                               onChange={() => toggleSelection(row.lpnCode)}
                               className="w-4 h-4 text-amber-600 border-slate-300 rounded focus:ring-amber-500 cursor-pointer" />
                      </td>
                      <td className="px-5 py-3 font-mono font-bold text-slate-700">{row.lpnCode}</td>
                      <td className="px-5 py-3">
                        <div className="font-medium text-slate-900 text-sm">{row.itemName}</div>
                        <div className="text-slate-400 text-[11px] mt-0.5 font-mono">{row.itemSku}</div>
                      </td>
                      <td className="px-5 py-3 font-medium text-slate-600">{row.locationName}</td>
                      <td className="px-5 py-3 text-right">
                        <div className="font-bold text-slate-800 text-sm">{row.quantity}</div>
                        {row.itemUom === 'BOX' && <div className="text-[10px] text-slate-500">{formatQty(row.quantity, row.itemUom, row.itemQtyPerBox)}</div>}
                      </td>
                      <td className="px-5 py-3 text-center font-bold text-slate-500 bg-slate-50 border-x border-slate-100/50 text-xs">
                        {row.itemUom}
                      </td>
                      <td className="px-5 py-3">
                        {row.status === 'HOLD' ? (
                          <span className="bg-red-50 text-red-600 border border-red-200 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider">Hold</span>
                        ) : row.status === 'ALLOCATED' ? (
                          <span className="bg-blue-50 text-blue-600 border border-blue-200 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider">Alloc</span>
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
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr><td colSpan={5} className="py-12 text-center text-slate-400">데이터가 없습니다.</td></tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Status Action Panel (Right 1/4) */}
        <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden self-start">
          <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-red-50/80 to-amber-50/30 flex items-center gap-3">
            <div className="w-9 h-9 bg-red-100 rounded-xl flex items-center justify-center">
              <ShieldAlert className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-sm">상태 일괄 확정</h2>
              <p className="text-[11px] text-slate-500">Apply Status Update</p>
            </div>
          </div>
          
          <div className="p-5 flex flex-col gap-5">
            <div className={`rounded-xl p-4 border transition-colors ${selectedLpns.size > 0 ? 'bg-amber-50/50 border-amber-200' : 'bg-slate-50 border-slate-100'}`}>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-500">선택된 LPN 수</span>
                <span className="font-bold text-lg text-slate-800">{selectedLpns.size}</span>
              </div>
            </div>
            
            <div>
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2">변경할 상태</label>
              <select 
                value={statusVal} onChange={e => setStatusVal(e.target.value)}
                className="mt-2 w-full px-4 py-3 border border-slate-200 rounded-xl text-sm bg-white font-medium focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400 focus:outline-none transition-all">
                <option value="">Select Status...</option>
                <option value="AVAILABLE">Available (Release)</option>
                <option value="HOLD">Hold (Q/C, Damage)</option>
              </select>
            </div>

            <button 
              onClick={handleStatusChange}
              disabled={selectedLpns.size === 0 || !statusVal || statusLoading}
              className="mt-2 w-full flex items-center justify-center gap-2 text-sm font-bold bg-gradient-to-r from-red-500 to-amber-500 hover:from-red-600 hover:to-amber-600 text-white disabled:from-slate-300 disabled:to-slate-300 shadow-md py-3.5 rounded-xl transition-all active:scale-[0.98]">
              {statusLoading ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              상태 변경 확정
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
