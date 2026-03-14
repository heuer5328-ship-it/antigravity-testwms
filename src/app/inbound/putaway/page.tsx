'use client';

import { useEffect, useState, useCallback } from 'react';
import { ArrowRightToLine, CheckSquare, CalendarDays, Package, AlertTriangle, CheckCircle2 } from "lucide-react";
import { formatQty } from "@/lib/utils";

interface PutawayTask {
  id: string;
  status: string;
  quantity: number;
  lpn: { lpnCode: string; receivedDate?: string; expiryDate?: string; po?: { orderDate?: string; processingDate?: string; expectedDate?: string }; item: { sku: string; name: string; uom: string; qtyPerBox: number | null } };
  sourceLoc: { name: string };
  destLoc: { name: string };
}

export default function PutawayPage() {
  const [tasks, setTasks] = useState<PutawayTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());
  const [isProcessing, setIsProcessing] = useState(false);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchTasks = useCallback(() => {
    fetch('/api/inbound/tasks')
      .then(res => res.json())
      .then(data => { setTasks(data); setLoading(false); setSelectedTasks(new Set()); });
  }, []);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const toggleSelection = (taskId: string) => {
    const newSet = new Set(selectedTasks);
    if (newSet.has(taskId)) newSet.delete(taskId);
    else newSet.add(taskId);
    setSelectedTasks(newSet);
  };

  const handleBatchPutaway = async () => {
    if (selectedTasks.size === 0) {
      showToast('error', 'Select at least one task to put away.');
      return;
    }
    
    setIsProcessing(true);
    let successCount = 0;
    
    // Process sequentially
    for (const taskId of Array.from(selectedTasks)) {
      try {
        const res = await fetch('/api/inbound/putaway', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ taskId }),
        });
        if (res.ok) successCount++;
      } catch (err) {
        console.error('Failed to putaway task:', taskId);
      }
    }
    
    setIsProcessing(false);
    showToast('success', `${successCount} 개의 항목이 적치 완료되었습니다.`);
    fetchTasks();
  };

  const fmtDate = (d?: string | null) => {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' });
  };

  const isExpiringSoon = (d?: string | null) => {
    if (!d) return false;
    const diff = new Date(d).getTime() - Date.now();
    return diff > 0 && diff < 30 * 24 * 60 * 60 * 1000;
  };

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-8 min-h-full bg-gradient-to-br from-slate-50 via-white to-blue-50/30 overflow-y-auto pb-24">
      {/* Floating toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-2xl text-sm font-medium flex items-center gap-2 animate-[slideIn_0.3s_ease-out] ${
          toast.type === 'success'
            ? 'bg-emerald-600 text-white'
            : 'bg-red-600 text-white'
        }`}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">적치 작업</h1>
          <p className="text-slate-500 mt-1 text-sm">Putaway — RECV-DOCK의 LPN을 조회하고 다중 선택하여 적치를 실행합니다.</p>
        </div>
        <div className="text-xs text-slate-400 font-mono">
          {tasks.length} pending task{tasks.length !== 1 ? 's' : ''}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LPN at RECV-DOCK (Left) */}
        <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm hover:shadow-md transition-all duration-300 flex flex-col rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-amber-50/80 to-orange-50/50 flex items-center gap-3">
            <div className="w-9 h-9 bg-amber-100 rounded-xl flex items-center justify-center">
              <CheckSquare className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-sm">LPN at RECV-DOCK</h2>
              <p className="text-[11px] text-slate-500">대기 중인 입고 라인 (조회 전용)</p>
            </div>
          </div>
          <div className="p-4 flex-1 overflow-y-auto space-y-3 max-h-[600px]">
            {loading ? (
              <div className="flex items-center justify-center h-40">
                <span className="w-6 h-6 border-2 border-amber-200 border-t-amber-500 rounded-full animate-spin" />
              </div>
            ) : tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-40 text-slate-400 text-sm text-center gap-2">
                <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center">
                  <Package className="w-6 h-6 text-slate-300" />
                </div>
                <p className="font-medium">No pending items</p>
                <p className="text-xs text-slate-400">적치할 데이터가 없습니다.</p>
              </div>
            ) : (
              tasks.map(task => (
                <div key={task.id} className="border border-amber-100 rounded-xl p-4 bg-gradient-to-br from-amber-50/40 to-white hover:border-amber-200 transition-colors">
                  <div className="flex justify-between items-center mb-3">
                    <span className="font-mono font-bold text-sm text-slate-900">{task.lpn.lpnCode}</span>
                    <span className="text-[10px] font-bold tracking-wider uppercase bg-amber-100 text-amber-700 px-2.5 py-1 rounded-lg">
                      {task.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1.5 bg-white/80 p-3 rounded-lg border border-slate-100">
                    <div className="flex justify-between"><span className="text-slate-400">Item</span><span className="font-medium">{task.lpn.item.name} ({task.lpn.item.sku})</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Qty</span><span className="font-bold">{formatQty(task.quantity, task.lpn.item.uom, task.lpn.item.qtyPerBox)}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">From</span><span className="text-blue-600 font-medium">{task.sourceLoc.name}</span></div>
                    {task.lpn.expiryDate && (
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400 flex items-center gap-1">
                          <CalendarDays className="w-3 h-3" /> Expiry
                        </span>
                        <span className={`font-medium ${isExpiringSoon(task.lpn.expiryDate) ? 'text-red-500' : 'text-slate-700'}`}>
                          {isExpiringSoon(task.lpn.expiryDate) && <AlertTriangle className="w-3 h-3 inline mr-1" />}
                          {fmtDate(task.lpn.expiryDate)}
                        </span>
                      </div>
                    )}
                    {task.lpn.po && (task.lpn.po.orderDate || task.lpn.po.processingDate || task.lpn.po.expectedDate) && (
                      <div className="pt-2 mt-2 border-t border-slate-200 flex gap-2 text-[10px] text-slate-500 justify-between">
                        {task.lpn.po.orderDate && <span>등록: {new Date(task.lpn.po.orderDate).toLocaleDateString()}</span>}
                        {task.lpn.po.processingDate && <span>작업: {new Date(task.lpn.po.processingDate).toLocaleDateString()}</span>}
                        {task.lpn.po.expectedDate && <span className="text-emerald-600 font-medium">예정: {new Date(task.lpn.po.expectedDate).toLocaleDateString()}</span>}
                      </div>
                    )}
                    {task.lpn.po && (task.lpn.po.orderDate || task.lpn.po.processingDate || task.lpn.po.expectedDate) && (
                      <div className="pt-2 mt-2 border-t border-slate-200 flex gap-2 text-[10px] text-slate-500 justify-between">
                        {task.lpn.po.orderDate && <span>등록: {new Date(task.lpn.po.orderDate).toLocaleDateString()}</span>}
                        {task.lpn.po.processingDate && <span>작업: {new Date(task.lpn.po.processingDate).toLocaleDateString()}</span>}
                        {task.lpn.po.expectedDate && <span className="text-emerald-600 font-medium">예정: {new Date(task.lpn.po.expectedDate).toLocaleDateString()}</span>}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Put-away Tasks (Right) */}
        <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden self-start">
          <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-emerald-50/80 to-teal-50/50 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-emerald-100 rounded-xl flex items-center justify-center">
                <ArrowRightToLine className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h2 className="font-bold text-slate-800 text-sm">Put-away Tasks</h2>
                <p className="text-[11px] text-slate-500">목적지 랙에 이동 (선택 후 일괄 확정)</p>
              </div>
            </div>
            
            {/* Select All Toggle */}
            <button 
              onClick={() => {
                if (selectedTasks.size === tasks.length && tasks.length > 0) {
                  setSelectedTasks(new Set());
                } else {
                  setSelectedTasks(new Set(tasks.map(t => t.id)));
                }
              }}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 bg-emerald-100/50 hover:bg-emerald-200/50 px-3 py-1.5 rounded-lg transition-colors">
              {selectedTasks.size === tasks.length && tasks.length > 0 ? 'Deselect All' : 'Select All'}
            </button>
          </div>
          
          <div className="p-4 flex-1 overflow-y-auto space-y-3 max-h-[600px]">
            {tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-40 text-slate-400 text-sm text-center gap-2">
                <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center">
                  <ArrowRightToLine className="w-6 h-6 text-slate-300" />
                </div>
                <p className="font-medium">No put-away tasks</p>
              </div>
            ) : (
              tasks.map(task => (
                <div key={task.id} 
                     onClick={() => toggleSelection(task.id)}
                     className={`cursor-pointer border rounded-xl p-4 shadow-sm transition-all duration-200 ${
                       selectedTasks.has(task.id) 
                        ? 'border-emerald-400 bg-emerald-50/30 ring-1 ring-emerald-400' 
                        : 'border-slate-200/80 bg-white hover:border-emerald-200 hover:shadow-md'
                     }`}>
                  <div className="flex justify-between items-center mb-3">
                    <div className="flex items-center gap-3">
                      <input 
                        type="checkbox" 
                        checked={selectedTasks.has(task.id)} 
                        readOnly
                        className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 pointer-events-none" 
                      />
                      <span className="font-mono font-bold text-sm text-slate-900">{task.lpn.lpnCode}</span>
                    </div>
                    <span className="text-[10px] font-bold tracking-wider uppercase bg-amber-100 text-amber-700 px-2.5 py-1 rounded-lg">
                      {task.status}
                    </span>
                  </div>
                  <div className="text-xs space-y-2 bg-slate-50/80 p-3 rounded-lg border border-slate-100 ml-7">
                    <div className="flex justify-between"><span className="text-slate-400">From</span><span className="font-medium">{task.sourceLoc.name}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">To</span><span className="font-bold text-emerald-600">{task.destLoc.name}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Item</span><span className="font-medium text-slate-700">{task.lpn.item.sku} ({formatQty(task.quantity, task.lpn.item.uom, task.lpn.item.qtyPerBox)})</span></div>
                    {task.lpn.po && (task.lpn.po.orderDate || task.lpn.po.processingDate || task.lpn.po.expectedDate) && (
                      <div className="pt-2 mt-2 border-t border-slate-100 flex gap-1.5 text-[10px] text-slate-500 justify-between">
                        {task.lpn.po.orderDate && <span>등록: {new Date(task.lpn.po.orderDate).toLocaleDateString()}</span>}
                        {task.lpn.po.processingDate && <span>작업: {new Date(task.lpn.po.processingDate).toLocaleDateString()}</span>}
                        {task.lpn.po.expectedDate && <span className="text-emerald-600 font-medium">예정: {new Date(task.lpn.po.expectedDate).toLocaleDateString()}</span>}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
          
          {/* Batch Action Footer */}
          {tasks.length > 0 && (
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600">
                <span className="text-emerald-600 font-bold">{selectedTasks.size}</span> selected
              </span>
              <button
                onClick={handleBatchPutaway}
                disabled={selectedTasks.size === 0 || isProcessing}
                className="flex items-center gap-2 text-sm font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md shadow-emerald-500/20 py-2.5 px-6 rounded-xl transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                선택 항목 적치 확정
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
