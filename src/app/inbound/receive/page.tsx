'use client';

import { useEffect, useState } from 'react';
import { PackageCheck, CalendarDays } from "lucide-react";
import { formatQty } from '@/lib/utils';

interface POLine { id: string; orderedQty: number; receivedQty: number; item: { sku: string; name: string; uom: string; qtyPerBox: number | null } }
interface PO { id: string; poNumber: string; status: string; expectedDate: string | null; orderDate: string | null; processingDate: string | null; vendor: { code: string; name: string }; lines: POLine[] }

export default function ReceivePage() {
  const [pos, setPos] = useState<PO[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPO, setSelectedPO] = useState<PO | null>(null);
  const [receiveQtys, setReceiveQtys] = useState<Record<string, string>>({});
  const [expiryDate, setExpiryDate] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [lastResult, setLastResult] = useState<{ poNumber: string; status: string; createdLpns: { lpnCode: string; sku: string; quantity: number }[] } | null>(null);

  const showToast = (type: 'success' | 'error', msg: string) => { setToast({ type, msg }); setTimeout(() => setToast(null), 4000); };

  const fetchPOs = async () => {
    const data = await fetch('/api/inbound/po').then(r => r.json());
    setPos(data);
    setLoading(false);
  };

  useEffect(() => { fetchPOs(); }, []);

  const selectPO = (po: PO) => {
    setSelectedPO(po);
    setLastResult(null);
    const qtys: Record<string, string> = {};
    po.lines.forEach(l => {
      const remaining = l.orderedQty - l.receivedQty;
      qtys[l.id] = remaining > 0 ? String(remaining) : '0';
    });
    setReceiveQtys(qtys);
  };

  const handleConfirm = async () => {
    if (!selectedPO) return;
    const lines = selectedPO.lines
      .map(l => ({ lineId: l.id, receiveQty: Number(receiveQtys[l.id] || 0) }))
      .filter(l => l.receiveQty > 0);

    if (lines.length === 0) { showToast('error', '입고 수량을 입력하세요.'); return; }

    setConfirming(true);
    try {
      const res = await fetch('/api/inbound/confirm', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ poId: selectedPO.id, lines, expiryDate: expiryDate || undefined }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('success', `${data.createdLpns.length}개 LPN 생성, PO status: ${data.status}`);
        setLastResult(data);
        setSelectedPO(null);
        fetchPOs();
      } else { showToast('error', data.error || 'Failed'); }
    } catch { showToast('error', 'Network error'); }
    finally { setConfirming(false); }
  };

  const statusBadge = (s: string) => {
    const m: Record<string, string> = { DRAFT: 'bg-slate-100 text-slate-600', CONFIRMED: 'bg-blue-100 text-blue-700', RECEIVING: 'bg-amber-100 text-amber-700', CLOSED: 'bg-emerald-100 text-emerald-700' };
    return m[s] || 'bg-slate-100 text-slate-600';
  };

  // Only show POs that can still be received
  const receivablePOs = pos.filter(p => p.status === 'CONFIRMED' || p.status === 'RECEIVING');

  if (loading) return <div className="flex items-center justify-center h-full"><span className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>;

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-8 bg-gradient-to-br from-slate-50 via-white to-blue-50/30 min-h-full overflow-y-auto">
      {toast && (
        <div className={`fixed top-16 md:top-6 right-4 md:right-6 z-50 px-4 py-3 rounded-xl shadow-2xl text-sm font-medium flex items-center gap-2 ${toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}`}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.msg}
        </div>
      )}

      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">입고 확정</h1>
        <p className="text-slate-500 mt-1 text-xs md:text-sm">Receive Confirmation — PO 기반으로 입고를 확정하고 LPN을 생성합니다.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl">
        {/* PO Selection */}
        <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden">
          <div className="p-4 md:p-5 border-b border-slate-100 bg-gradient-to-r from-blue-50/80 to-indigo-50/50 flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center">
              <PackageCheck className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-sm">입고 대상 PO</h2>
              <p className="text-[10px] text-slate-500">{receivablePOs.length}건 대기중</p>
            </div>
          </div>

          <div className="p-3 md:p-4 flex-1 overflow-y-auto space-y-3 max-h-[550px]">
            {receivablePOs.map(po => (
              <div key={po.id}
                onClick={() => selectPO(po)}
                className={`border rounded-xl p-3 md:p-4 transition-all bg-white shadow-sm cursor-pointer active:scale-[0.98] ${
                  selectedPO?.id === po.id ? 'border-blue-400 ring-2 ring-blue-200' : 'border-slate-200 hover:border-slate-300'
                }`}>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-sm text-slate-900">{po.poNumber}</span>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-lg ${statusBadge(po.status)}`}>{po.status}</span>
                </div>
                <div className="text-xs text-slate-500">{po.vendor.code} — {po.vendor.name}</div>
                <div className="flex gap-2 text-[10px] text-slate-400 mt-1 font-medium">
                  {po.orderDate && <span>등록: {new Date(po.orderDate).toLocaleDateString()}</span>}
                  {po.processingDate && <span>작업: {new Date(po.processingDate).toLocaleDateString()}</span>}
                  {po.expectedDate && <span className="text-teal-600">예정/요청: {new Date(po.expectedDate).toLocaleDateString()}</span>}
                </div>
                <div className="mt-2 space-y-1">
                  {po.lines.map(line => {
                    const remaining = line.orderedQty - line.receivedQty;
                    return (
                      <div key={line.id} className="flex justify-between text-xs bg-slate-50 p-2 rounded-lg border border-slate-100">
                        <span className="font-mono font-medium text-slate-700">{line.item.sku}</span>
                        <span className={remaining > 0 ? 'text-amber-600 font-medium' : 'text-emerald-600 font-medium'}>
                          {formatQty(line.receivedQty, line.item.uom, line.item.qtyPerBox)} / {formatQty(line.orderedQty, line.item.uom, line.item.qtyPerBox)} {remaining <= 0 && '✓'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            {receivablePOs.length === 0 && <div className="text-sm text-slate-400 text-center py-8">입고 대상 PO가 없습니다.</div>}
          </div>
        </div>

        {/* Confirm Receipt Form */}
        <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden">
          <div className="p-4 md:p-5 border-b border-slate-100 bg-gradient-to-r from-emerald-50/80 to-teal-50/50">
            <h2 className="font-bold text-slate-800 text-sm">입고 수량 입력</h2>
            <p className="text-[10px] text-slate-500">각 품목별 실제 입고 수량을 입력하세요</p>
          </div>

          <div className="p-4 md:p-5 flex-1 space-y-4">
            {selectedPO ? (
              <>
                <div className="space-y-3">
                  {selectedPO.lines.map(line => {
                    const remaining = line.orderedQty - line.receivedQty;
                    if (remaining <= 0) return (
                      <div key={line.id} className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-xs text-emerald-700">
                        <span className="font-mono font-bold">{line.item.sku}</span> — 입고 완료 ✓
                      </div>
                    );
                    return (
                      <div key={line.id} className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-mono font-bold text-slate-700">{line.item.sku}</span>
                          <span className="text-[10px] text-slate-400">잔여: {formatQty(remaining, line.item.uom, line.item.qtyPerBox)}</span>
                        </div>
                        <div className="text-[10px] text-slate-500">{line.item.name}</div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number" min="0" max={remaining}
                            value={receiveQtys[line.id] || ''}
                            onChange={e => setReceiveQtys({ ...receiveQtys, [line.id]: e.target.value })}
                            className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-400 outline-none"
                            placeholder="입고 수량"
                          />
                          <span className="text-[10px] text-slate-400 shrink-0">/ {formatQty(remaining, line.item.uom, line.item.qtyPerBox)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Expiry Date */}
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                    <CalendarDays className="w-3.5 h-3.5 text-amber-500" />
                    유통기한 <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <input type="date" value={expiryDate} onChange={e => setExpiryDate(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500/40 outline-none" />
                </div>

                <button
                  onClick={handleConfirm}
                  disabled={confirming}
                  className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-sm transition-all shadow-md shadow-emerald-500/20 active:scale-[0.98]"
                >
                  {confirming ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Processing...
                    </span>
                  ) : '✅ 입고 확정'}
                </button>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-400 text-sm py-12 gap-2">
                <PackageCheck className="w-10 h-10 text-slate-300" />
                <p className="font-medium">좌측에서 PO를 선택하세요</p>
                <p className="text-xs text-slate-400">선택한 PO의 품목별 입고 수량을 입력할 수 있습니다.</p>
              </div>
            )}

            {/* Last Result */}
            {lastResult && lastResult.createdLpns.length > 0 && (
              <div className="bg-emerald-50 rounded-xl border border-emerald-100 p-3 space-y-2 mt-2">
                <div className="text-xs font-bold text-emerald-700">입고 완료 — {lastResult.poNumber} ({lastResult.status})</div>
                <div className="space-y-1">
                  {lastResult.createdLpns.map((lpn, i) => (
                    <div key={i} className="flex justify-between text-[10px] bg-white/80 p-2 rounded-lg">
                      <span className="font-mono font-bold text-emerald-700">{lpn.lpnCode}</span>
                      <span className="text-slate-600">{lpn.sku} · {lpn.quantity}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
