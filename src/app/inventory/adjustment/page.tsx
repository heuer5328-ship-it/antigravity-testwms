'use client';

import { useState } from 'react';
import { ClipboardEdit, Plus, Minus, Replace } from "lucide-react";
import { formatQty } from "@/lib/utils";

type AdjustmentType = 'INCREASE' | 'DECREASE' | 'SET';

const adjustmentTypes: { value: AdjustmentType; label: string; labelKo: string; icon: typeof Plus; color: string; bgColor: string; borderColor: string }[] = [
  { value: 'INCREASE', label: 'Increase', labelKo: '증량', icon: Plus, color: 'text-emerald-600', bgColor: 'bg-emerald-50', borderColor: 'border-emerald-200' },
  { value: 'DECREASE', label: 'Decrease', labelKo: '감량', icon: Minus, color: 'text-red-600', bgColor: 'bg-red-50', borderColor: 'border-red-200' },
  { value: 'SET', label: 'Set', labelKo: '수량 지정', icon: Replace, color: 'text-blue-600', bgColor: 'bg-blue-50', borderColor: 'border-blue-200' },
];

export default function AdjustmentPage() {
  const [lpnCode, setLpnCode] = useState('');
  const [adjustmentType, setAdjustmentType] = useState<AdjustmentType>('INCREASE');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [lastResult, setLastResult] = useState<{ lpnCode: string; previousQuantity: number; newQuantity: number; adjustmentType: string; itemUom: string; itemQtyPerBox: number | null } | null>(null);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const handleAdjust = async () => {
    if (!lpnCode.trim()) { showToast('error', 'LPN Code를 입력하세요.'); return; }
    if (!quantity || Number(quantity) < 0) { showToast('error', '수량을 입력하세요.'); return; }

    setSubmitting(true);
    try {
      const res = await fetch('/api/inventory/adjustment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lpnCode: lpnCode.trim(),
          adjustmentType,
          quantity: Number(quantity),
          reason: reason.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('success', `${data.lpnCode}: ${data.previousQuantity} → ${data.newQuantity} EA`);
        setLastResult(data);
        setLpnCode(''); setQuantity(''); setReason('');
      } else {
        showToast('error', data.error || 'Adjustment failed');
      }
    } catch {
      showToast('error', 'Network error');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedType = adjustmentTypes.find(t => t.value === adjustmentType)!;

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-8 min-h-full bg-gradient-to-br from-slate-50 via-white to-blue-50/30 overflow-y-auto">
      {/* Floating toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-2xl text-sm font-medium flex items-center gap-2 ${
          toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.msg}
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">재고 조정</h1>
        <p className="text-slate-500 mt-1 text-sm">Adjustment — LPN 수량을 증량, 감량 또는 직접 지정하여 조정합니다.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl">
        {/* Adjustment Form */}
        <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden hover:shadow-md transition-all duration-300">
          <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-violet-50/80 to-purple-50/50 flex items-center gap-3">
            <div className="w-9 h-9 bg-violet-100 rounded-xl flex items-center justify-center">
              <ClipboardEdit className="w-5 h-5 text-violet-600" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-sm">Inventory Adjustment</h2>
              <p className="text-[11px] text-slate-500">조정 유형을 선택하고 수량을 입력하세요</p>
            </div>
          </div>

          <div className="p-5 space-y-5">
            {/* LPN Code */}
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1.5 block">LPN Code <span className="text-red-400">*</span></label>
              <input
                type="text" placeholder="e.g. LPN-20260309-001"
                value={lpnCode} onChange={e => setLpnCode(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-400 transition-all placeholder:text-slate-400"
              />
            </div>

            {/* Adjustment Type Toggle */}
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-2 block">조정 유형 <span className="text-red-400">*</span></label>
              <div className="grid grid-cols-3 gap-2">
                {adjustmentTypes.map((type) => {
                  const Icon = type.icon;
                  const isSelected = adjustmentType === type.value;
                  return (
                    <button
                      key={type.value}
                      onClick={() => setAdjustmentType(type.value)}
                      className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 text-xs font-bold transition-all active:scale-[0.97] ${
                        isSelected
                          ? `${type.bgColor} ${type.color} ${type.borderColor} shadow-sm`
                          : 'bg-white text-slate-400 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{type.labelKo}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity */}
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1.5 block">
                {adjustmentType === 'SET' ? '지정 수량' : '조정 수량'} <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <input
                  type="number" min="0" placeholder="e.g. 10"
                  value={quantity} onChange={e => setQuantity(e.target.value)}
                  className={`w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 transition-all placeholder:text-slate-400 pr-12 ${
                    adjustmentType === 'INCREASE' ? 'focus:ring-emerald-500/40 focus:border-emerald-400' :
                    adjustmentType === 'DECREASE' ? 'focus:ring-red-500/40 focus:border-red-400' :
                    'focus:ring-blue-500/40 focus:border-blue-400'
                  }`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-medium">EA</span>
              </div>
            </div>

            {/* Reason */}
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1.5 block">사유 <span className="text-slate-400 font-normal">(optional)</span></label>
              <input
                type="text" placeholder="e.g. 실사 결과 반영, 파손 차감"
                value={reason} onChange={e => setReason(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-500/40 focus:border-slate-400 transition-all placeholder:text-slate-400"
              />
            </div>

            <button
              onClick={handleAdjust}
              disabled={submitting}
              className={`w-full font-bold py-3 rounded-xl text-sm transition-all shadow-md active:scale-[0.98] disabled:opacity-50 ${
                adjustmentType === 'INCREASE'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-emerald-500/20'
                  : adjustmentType === 'DECREASE'
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white shadow-red-500/20'
                  : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-blue-500/20'
              }`}
            >
              {submitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Processing...
                </span>
              ) : (
                `📋 Apply ${selectedType.label}`
              )}
            </button>
          </div>
        </div>

        {/* Result Card */}
        <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden h-fit">
          <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-slate-50/80 to-blue-50/30">
            <h2 className="font-bold text-slate-800 text-sm">최근 조정 결과</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">Last adjustment result</p>
          </div>
          <div className="p-5">
            {lastResult ? (
              <div className="space-y-3">
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">LPN</span>
                    <span className="font-mono font-bold text-slate-700">{lastResult.lpnCode}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Type</span>
                    <span className={`font-bold ${
                      lastResult.adjustmentType === 'INCREASE' ? 'text-emerald-600' :
                      lastResult.adjustmentType === 'DECREASE' ? 'text-red-600' : 'text-blue-600'
                    }`}>{lastResult.adjustmentType}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Before</span>
                    <span className="font-medium text-slate-600">{formatQty(lastResult.previousQuantity, lastResult.itemUom, lastResult.itemQtyPerBox)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">After</span>
                    <span className="font-bold text-slate-900">{formatQty(lastResult.newQuantity, lastResult.itemUom, lastResult.itemQtyPerBox)}</span>
                  </div>
                </div>
                <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">{lastResult.previousQuantity}</span>
                  <span>→</span>
                  <span className={`font-bold text-base ${
                    lastResult.newQuantity > lastResult.previousQuantity ? 'text-emerald-600' :
                    lastResult.newQuantity < lastResult.previousQuantity ? 'text-red-600' : 'text-blue-600'
                  }`}>{lastResult.newQuantity}</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-400 text-sm py-8 gap-2">
                <ClipboardEdit className="w-8 h-8 text-slate-300" />
                <p className="font-medium">조정 이력이 없습니다</p>
                <p className="text-xs text-slate-400">조정을 실행하면 결과가 여기에 표시됩니다.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
