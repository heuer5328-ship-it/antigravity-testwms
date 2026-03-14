'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Layers, Search, CheckCircle2 } from "lucide-react";
import { formatQty } from "@/lib/utils";

interface PickingTask {
  id: string;
  status: string;
  quantity: number;
  lpn: { lpnCode: string; item: { sku: string; name: string; uom: string; qtyPerBox: number | null } };
  sourceLoc: { name: string };
  destLoc: { name: string };
  order?: { orderDate?: string; processingDate?: string; requestedDate?: string; customer?: string };
}

function PickingContent() {
  const searchParams = useSearchParams();
  const initSearchQuery = searchParams?.get('search') || '';
  
  const today = new Date().toISOString().split('T')[0];
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [customer, setCustomer] = useState('');
  const [orderType, setOrderType] = useState('ALL');
  const [search, setSearch] = useState(initSearchQuery);

  const [pickingTasks, setPickingTasks] = useState<PickingTask[]>([]);
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [isBulkCompleting, setIsBulkCompleting] = useState(false);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchPicking = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search,
        startDate,
        endDate,
        customer,
        orderType
      });
      const res = await fetch(`/api/tasks/picking?${params}`);
      const data = await res.json();
      setPickingTasks(data || []);
      setSelectedTasks(new Set());
    } catch {
      showToast('error', '데이터를 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    fetchPicking(); 
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearchClick = () => {
    fetchPicking();
  };

  const handleConfirmPick = async (taskId: string) => {
    const res = await fetch(`/api/tasks/${taskId}/complete`, { method: 'POST' });
    if (res.ok) { showToast('success', 'Pick confirmed'); fetchPicking(); }
  };

  const handleBulkConfirm = async () => {
    if (selectedTasks.size === 0) return;
    setIsBulkCompleting(true);
    try {
      let successCount = 0;
      for (const taskId of Array.from(selectedTasks)) {
        const res = await fetch(`/api/tasks/${taskId}/complete`, { method: 'POST' });
        if (res.ok) successCount++;
      }
      showToast('success', `${successCount} tasks confirmed`);
      fetchPicking();
    } catch {
      showToast('error', 'Bulk confirm failed');
    } finally {
      setIsBulkCompleting(false);
    }
  };

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedTasks);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedTasks(newSet);
  };

  const toggleSelectAll = () => {
    if (selectedTasks.size === pickingTasks.length && pickingTasks.length > 0) {
      setSelectedTasks(new Set());
    } else {
      setSelectedTasks(new Set(pickingTasks.map(t => t.id)));
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <span className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-8 bg-gradient-to-br from-slate-50 via-white to-blue-50/30 min-h-full">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-16 md:top-6 right-4 md:right-6 z-50 px-4 py-3 rounded-xl shadow-2xl text-sm font-medium flex items-center gap-2 animate-[slideIn_0.3s_ease-out] ${
          toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">피킹</h1>
          <p className="text-slate-500 mt-1 text-xs md:text-sm">Picking — 할당된 피킹 작업을 수행합니다.</p>
        </div>
        <span className="text-xs text-slate-400 font-mono">{pickingTasks.length} task(s)</span>
      </div>

      {/* Filter Options */}
      <div className="max-w-4xl bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex flex-col md:flex-row gap-3">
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
          <div className="flex flex-wrap items-center gap-2 flex-1">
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
            <button onClick={handleSearchClick} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-bold transition-colors shadow-sm whitespace-nowrap">
              조회
            </button>
          </div>
        </div>
      </div>

      {/* Picking Tasks */}
      <div className="max-w-4xl border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden">
        <div className="p-4 md:p-5 border-b border-slate-100 bg-gradient-to-r from-amber-50/80 to-orange-50/50 flex justify-between items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-amber-100 rounded-xl flex items-center justify-center">
              <Layers className="w-4 h-4 text-amber-600" />
            </div>
            <h2 className="font-bold text-slate-800 text-sm">Picking Tasks</h2>
            <span className="text-xs text-slate-500 font-medium ml-2">{pickingTasks.length} task(s)</span>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer hover:bg-white/50 px-2 py-1 rounded transition-colors">
              <input type="checkbox" 
               checked={selectedTasks.size === pickingTasks.length && pickingTasks.length > 0} 
               onChange={toggleSelectAll}
               className="w-4 h-4 text-amber-600 border-slate-300 rounded focus:ring-amber-500 cursor-pointer" />
              전체 선택
            </label>
            <button 
              onClick={handleBulkConfirm}
              disabled={selectedTasks.size === 0 || isBulkCompleting}
              className="flex items-center gap-1.5 text-xs font-bold bg-gradient-to-r from-amber-500 to-orange-500 text-white px-4 py-2 rounded-xl shadow-sm disabled:from-slate-300 disabled:to-slate-300 active:scale-[0.98] transition-all">
              {isBulkCompleting ? <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              {isBulkCompleting ? '처리 중...' : '선택 일괄 확정'}
            </button>
          </div>
        </div>
        <div className="p-3 md:p-4 flex-1 overflow-y-auto space-y-3 max-h-[600px]">
          {pickingTasks.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-slate-400 text-sm text-center">
              No picking tasks. Wave → to generate.
            </div>
          ) : pickingTasks.map(task => (
            <div key={task.id} 
              onClick={() => toggleSelect(task.id)}
              className={`border rounded-xl p-3 md:p-4 shadow-sm cursor-pointer transition-colors ${selectedTasks.has(task.id) ? 'bg-amber-50/80 border-amber-200' : 'bg-white border-slate-200/80 hover:bg-slate-50'}`}>
              <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-3">
                  <input type="checkbox" 
                         checked={selectedTasks.has(task.id)} 
                         onChange={() => toggleSelect(task.id)}
                         onClick={e => e.stopPropagation()}
                         className="w-4 h-4 text-amber-600 border-slate-300 rounded focus:ring-amber-500 cursor-pointer" />
                  <span className="font-mono font-bold text-sm text-slate-900">{task.lpn.lpnCode}</span>
                </div>
                <span className="text-[10px] font-bold uppercase bg-amber-100 text-amber-700 px-2 py-0.5 rounded-lg">{task.status}</span>
              </div>
              <div className="text-xs space-y-1.5 mb-3 bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div className="flex justify-between"><span className="text-slate-400">From</span><span className="font-bold text-blue-600">{task.sourceLoc.name}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Item</span><span className="font-medium">{task.lpn.item.sku} ({formatQty(task.quantity, task.lpn.item.uom, task.lpn.item.qtyPerBox)})</span></div>
                <div className="flex justify-between"><span className="text-slate-400">To</span><span className="font-bold">{task.destLoc.name}</span></div>
                {task.order && (task.order.customer || task.order.orderDate || task.order.processingDate || task.order.requestedDate) && (
                  <div className="pt-2 mt-2 border-t border-slate-200">
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-500 justify-between">
                      {task.order.customer && <span className="font-bold text-slate-700">고객/벤더: {task.order.customer}</span>}
                      {task.order.orderDate && <span>등록: {new Date(task.order.orderDate).toLocaleDateString()}</span>}
                      {task.order.processingDate && <span>작업: {new Date(task.order.processingDate).toLocaleDateString()}</span>}
                      {task.order.requestedDate && <span className="text-blue-500 font-medium">출하: {new Date(task.order.requestedDate).toLocaleDateString()}</span>}
                    </div>
                  </div>
                )}
              </div>
              <button 
                onClick={(e) => { e.stopPropagation(); handleConfirmPick(task.id); }}
                className="w-full text-xs font-bold bg-white text-slate-700 border border-slate-200 py-2.5 rounded-xl shadow-sm hover:bg-slate-50 active:scale-[0.98] transition-all">
                ✓ Confirm Pick (단건)
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function PickingPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-full">
        <span className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
    }>
      <PickingContent />
    </Suspense>
  );
}
