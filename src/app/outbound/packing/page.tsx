'use client';

import { useEffect, useState } from 'react';
import { Box, Search, CheckCircle2 } from "lucide-react";
import { formatQty } from "@/lib/utils";

interface PickedLpn {
  id: string;
  code: string;
  order: string;
  item: string;
  uom: string;
  qtyPerBox: number | null;
  qty: number;
  orderDate?: string;
  processingDate?: string;
  requestedDate?: string;
}
export default function PackingPage() {
  const today = new Date().toISOString().split('T')[0];
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [customer, setCustomer] = useState('');
  const [orderType, setOrderType] = useState('ALL');

  const [search, setSearch] = useState('');
  const [selectedLpns, setSelectedLpns] = useState<Set<string>>(new Set());
  const [container, setContainer] = useState('Box-Medium');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [lpns, setLpns] = useState<PickedLpn[]>([]);
  const [loading, setLoading] = useState(true);
  const [packing, setPacking] = useState(false);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchLpns = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search,
        startDate,
        endDate,
        customer,
        orderType
      });
      const res = await fetch(`/api/outbound/packing?${params}`);
      const data = await res.json();
      setLpns(data || []);
      setSelectedLpns(new Set());
    } catch {
      showToast('error', '데이터를 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLpns();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearchClick = () => {
    fetchLpns();
  };

  const handlePack = async () => {
    if (selectedLpns.size === 0) {
      showToast('error', '패킹할 대상을 먼저 선택해주세요 (Select an LPN first).');
      return;
    }
    setPacking(true);
    try {
      const res = await fetch('/api/outbound/packing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lpnIds: Array.from(selectedLpns), container })
      });
      
      if (res.ok) {
        showToast('success', `${selectedLpns.size}건 패킹 완료 (${container})`);
        setSelectedLpns(new Set());
        fetchLpns();
      } else {
        const data = await res.json();
        showToast('error', data.error || '패킹 처리에 실패했습니다.');
      }
    } catch {
      showToast('error', '네트워크 오류가 발생했습니다.');
    } finally {
      setPacking(false);
    }
  };

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedLpns);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedLpns(newSet);
  };

  const toggleSelectAll = () => {
    if (selectedLpns.size === lpns.length && lpns.length > 0) {
      setSelectedLpns(new Set());
    } else {
      setSelectedLpns(new Set(lpns.map(l => l.id)));
    }
  };

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-8 bg-gradient-to-br from-slate-50 via-white to-blue-50/30 min-h-full overflow-y-auto">
      {/* Floating toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-2xl text-sm font-medium flex items-center gap-2 animate-[slideIn_0.3s_ease-out] ${
          toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">패킹 작업</h1>
          <p className="text-slate-500 mt-1 text-xs md:text-sm">Packing — 피킹된 LPN을 조회하고 선택하여 출하 컨테이너로 패킹합니다.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Inquire & Select Panel (Left 2/3) */}
        <div className="lg:col-span-2 border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden hover:shadow-md transition-all duration-300">
          <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-blue-50/80 to-slate-50 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-blue-100 rounded-xl flex items-center justify-center">
                <Search className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="font-bold text-slate-800 text-sm">피킹 완료 대기열</h2>
                <p className="text-[11px] text-slate-500">Inquire and Select LPN to pack</p>
              </div>
            </div>
            <div className="flex flex-col gap-3 w-full">
              {/* Filter Row 1 */}
              <div className="flex flex-wrap items-center gap-2">
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/40 w-[130px]" />
                <span className="text-slate-400">~</span>
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/40 w-[130px]" />
                
                <select value={orderType} onChange={e => setOrderType(e.target.value)}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/40 w-[110px]">
                  <option value="ALL">전체타입</option>
                  <option value="NORMAL">NORMAL</option>
                  <option value="URGENT">URGENT(긴급)</option>
                </select>
              </div>
              
              {/* Filter Row 2 */}
              <div className="flex flex-wrap items-center gap-2">
                <input type="text" placeholder="벤더(Customer)..."
                  value={customer} onChange={e => setCustomer(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearchClick()}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/40 w-32" />
                
                <div className="relative flex-1 min-w-[150px]">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="text" placeholder="오더/LPN 검색..."
                    value={search} onChange={e => setSearch(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSearchClick()}
                    className="pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500/40 w-full" />
                </div>
                <button onClick={handleSearchClick} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-bold transition-colors shadow-sm">
                  조회
                </button>
              </div>
            </div>
          </div>
          <div className="p-0 flex-1 max-h-[500px] overflow-y-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[11px] text-slate-500 bg-slate-50 uppercase border-b border-slate-200 sticky top-0 z-10">
                <tr>
                  <th className="px-5 py-3 w-12 text-center">
                    <input type="checkbox" 
                       checked={selectedLpns.size === lpns.length && lpns.length > 0} 
                       onChange={toggleSelectAll}
                       className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer" />
                  </th>
                  <th className="px-5 py-3">Pick LPN</th>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Item</th>
                  <th className="px-5 py-3 text-right">Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-400 text-sm">로딩 중...</td></tr>
                ) : lpns.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-400 text-sm">표시할 피킹 내역이 없습니다.</td></tr>
                ) : (
                  lpns.map(lpn => (
                    <tr key={lpn.id} 
                        onClick={() => toggleSelect(lpn.id)}
                        className={`cursor-pointer transition-colors ${selectedLpns.has(lpn.id) ? 'bg-orange-50/50' : 'hover:bg-slate-50'}`}>
                      <td className="px-5 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <input type="checkbox" 
                               checked={selectedLpns.has(lpn.id)} 
                               onChange={() => toggleSelect(lpn.id)}
                               className="w-4 h-4 text-orange-600 border-slate-300 rounded focus:ring-orange-500 cursor-pointer" />
                      </td>
                      <td className="px-5 py-3 font-mono font-bold text-slate-700">{lpn.code}</td>
                      <td className="px-5 py-3 text-slate-600 text-xs">{lpn.order}</td>
                      <td className="px-5 py-3 text-slate-800">{lpn.item}</td>
                      <td className="px-5 py-3 text-right font-medium">{formatQty(lpn.qty, lpn.uom, lpn.qtyPerBox)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Confirm Panel (Right 1/3) */}
        <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden self-start">
          <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-orange-50/80 to-red-50/30 flex items-center gap-3">
            <div className="w-9 h-9 bg-orange-100 rounded-xl flex items-center justify-center">
              <Box className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-sm">선택 항목 확정</h2>
              <p className="text-[11px] text-slate-500">Confirm Selected Packing</p>
            </div>
          </div>
          <div className="p-5 flex flex-col gap-5">
            <div className={`rounded-xl p-4 border transition-colors ${selectedLpns.size > 0 ? 'bg-orange-50/50 border-orange-200' : 'bg-slate-50 border-slate-100'}`}>
              <div className="text-xs text-slate-500 mb-1">선택된 LPN 대상</div>
              <div className="font-mono font-bold text-slate-800 text-lg">
                {selectedLpns.size > 0 ? `${selectedLpns.size}개의 LPN 선택됨` : <span className="text-slate-400 font-sans text-sm">대상을 선택해주세요</span>}
              </div>
              {selectedLpns.size === 1 && (
                <div className="mt-3 pt-3 border-t border-orange-200/50 flex flex-col gap-1 text-[10px] text-slate-500">
                  <div className="font-bold text-slate-700">{lpns.find(l => l.id === Array.from(selectedLpns)[0])?.code}</div>
                </div>
              )}
            </div>
            
            <div>
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2">컨테이너 (Container)</label>
              <select 
                value={container} onChange={e => setContainer(e.target.value)}
                className="mt-2 w-full px-4 py-3 border border-slate-200 rounded-xl text-sm bg-white font-medium focus:ring-2 focus:ring-orange-500/40 focus:border-orange-400 focus:outline-none transition-all">
                <option value="Box-Small">Box-Small</option>
                <option value="Box-Medium">Box-Medium</option>
                <option value="Box-Large">Box-Large</option>
                <option value="Pallet">Pallet</option>
              </select>
            </div>

            <button 
              onClick={handlePack}
              disabled={selectedLpns.size === 0 || packing}
              className="mt-2 w-full flex items-center justify-center gap-2 text-sm font-bold bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white disabled:from-slate-300 disabled:to-slate-300 shadow-md py-3.5 rounded-xl transition-all active:scale-[0.98]">
              {packing ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              {packing ? '패킹 처리 중...' : '패킹 일괄 확정'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
