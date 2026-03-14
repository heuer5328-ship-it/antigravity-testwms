'use client';

import { useState, useEffect, useRef } from 'react';
import { ArrowRightLeft, Package, Search, Upload, FileSpreadsheet, Download, X, PackageSearch, CheckCircle2 } from "lucide-react";
import { formatQty } from "@/lib/utils";

// --- Sub Component: Search Modal for SKU Transfer ---
function ItemSearchModal({ isOpen, onClose, onSelect, items }: { isOpen: boolean, onClose: () => void, onSelect: (i: any) => void, items: any[] }) {
  const [search, setSearch] = useState('');
  if (!isOpen) return null;
  const filtered = items.filter(i => i.sku.toLowerCase().includes(search.toLowerCase()) || i.name.toLowerCase().includes(search.toLowerCase()));
  
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh] animate-[slideIn_0.2s_ease-out]">
        <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-100 rounded-xl flex items-center justify-center">
              <PackageSearch className="w-4 h-4 text-indigo-600" />
            </div>
            <h2 className="font-bold text-slate-800">자재(품목) 검색 및 선택</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg transition-colors"><X className="w-5 h-5 text-slate-500" /></button>
        </div>
        <div className="p-4 border-b border-slate-100">
          <div className="relative">
             <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
             <input autoFocus placeholder="SKU/품목명 검색..." value={search} onChange={e => setSearch(e.target.value)} 
               className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 focus:bg-white transition-all" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">검색 결과가 없습니다.</div>
          ) : (
            <div className="space-y-1">
              {filtered.map(item => (
                <button key={item.id} onClick={() => onSelect(item)} className="w-full text-left p-3 hover:bg-indigo-50/50 rounded-xl flex items-center justify-between group transition-colors border border-transparent hover:border-indigo-100">
                  <div className="flex-1 flex items-center gap-4">
                    <div className="w-16"><span className="font-mono text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded">{item.sku}</span></div>
                    <div><div className="font-bold text-sm text-slate-800">{item.name}</div><div className="text-xs text-slate-500 mt-0.5">{item.description || '-'}</div></div>
                  </div>
                  <div className="text-right flex items-center gap-4">
                    <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-1 rounded">{item.uom || 'EA'}</span>
                    <CheckCircle2 className="w-5 h-5 text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Main Page Component ---
export default function TransferPage() {
  const [activeTab, setActiveTab] = useState<'LPN' | 'SKU' | 'BULK'>('LPN');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Common Masters
  const [itemsMaster, setItemsMaster] = useState<any[]>([]);

  // LPN Form State
  const [transferLpn, setTransferLpn] = useState('');
  const [transferLoc, setTransferLoc] = useState('');
  const [lpnDetails, setLpnDetails] = useState<{ sku: string, qty: number, uom: string, qtyPerBox: number | null, locationName: string } | null>(null);
  
  // SKU Form State
  const [skuTarget, setSkuTarget] = useState('');
  const [skuFromLoc, setSkuFromLoc] = useState('');
  const [skuToLoc, setSkuToLoc] = useState('');
  const [skuQty, setSkuQty] = useState('');
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);

  // Bulk Form State
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{ totalRows: number; created: number; failed: number; errors: { row: number; error: string }[] } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetch('/api/master/items').then(r => r.json()).then(data => setItemsMaster(data));
  }, []);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  // 1. LPN Detail Fetch Logic
  useEffect(() => {
    if (activeTab !== 'LPN') return;
    if (transferLpn.length >= 4) {
      const timer = setTimeout(() => {
        fetch(`/api/inventory/locations`)
          .then(res => res.json())
          .then(data => {
            const found = data.find((d: any) => d.lpnCode === transferLpn);
            if (found) {
              setLpnDetails({
                sku: found.itemSku,
                qty: found.quantity,
                uom: found.itemUom,
                qtyPerBox: found.itemQtyPerBox,
                locationName: found.locationName
              });
            } else {
              setLpnDetails(null);
            }
          });
      }, 500);
      return () => clearTimeout(timer);
    } else {
      setLpnDetails(null);
    }
  }, [transferLpn, activeTab]);

  // Actions
  const handleLpnTransfer = async () => {
    if (!transferLpn.trim() || !transferLoc.trim()) { showToast('error', 'LPN code and location are required.'); return; }
    setIsLoading(true);
    const res = await fetch('/api/inventory/transfer', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lpnCode: transferLpn.trim(), toLocationName: transferLoc.trim() }),
    });
    const data = await res.json();
    if (res.ok) { showToast('success', `${transferLpn} → ${transferLoc}`); setTransferLpn(''); setTransferLoc(''); }
    else { showToast('error', data.error || 'Transfer failed'); }
    setIsLoading(false);
  };

  const handleSkuTransfer = async () => {
    if (!skuTarget.trim() || !skuFromLoc.trim() || !skuToLoc.trim() || !skuQty || Number(skuQty) <= 0) { 
        showToast('error', '모든 필드를 정확히 입력해주세요.'); return; 
    }
    setIsLoading(true);
    const res = await fetch('/api/inventory/transfer/sku', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku: skuTarget.trim(), fromLocationName: skuFromLoc.trim(), toLocationName: skuToLoc.trim(), quantity: Number(skuQty) }),
    });
    const data = await res.json();
    if (res.ok) { showToast('success', `${skuTarget} (${skuQty}개) 이동 완료`); setSkuTarget(''); setSkuFromLoc(''); setSkuToLoc(''); setSkuQty(''); }
    else { showToast('error', data.error || 'Transfer failed'); }
    setIsLoading(false);
  };

  const handleExcelUpload = async (file: File) => {
    setUploading(true);
    setUploadResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/inventory/transfer/bulk', { method: 'POST', body: formData });
      const data = await res.json();
      if (res.ok) {
        setUploadResult(data);
        showToast('success', `${data.created}건 일괄 이동 완료${data.failed > 0 ? `, ${data.failed}건 실패` : ''}`);
      } else {
        showToast('error', data.error || 'Upload failed');
      }
    } catch {
      showToast('error', 'Network error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDownloadTemplate = async () => {
    const XLSX = await import('xlsx');
    const data = [
      { 'SKU (품번)': 'SKU-1001', 'FromLocation (출발지)': 'A-01-01', 'ToLocation (도착지)': 'B-01-01', 'Quantity (수량)': 50 },
      { 'SKU (품번)': 'SKU-1002', 'FromLocation (출발지)': 'RECV-DOCK', 'ToLocation (도착지)': 'C-02-05', 'Quantity (수량)': 100 },
    ];
    const ws = XLSX.utils.json_to_sheet(data);
    ws['!cols'] = [{ wch: 18 }, { wch: 22 }, { wch: 22 }, { wch: 18 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Bulk_Transfer_Template');
    XLSX.writeFile(wb, 'inventory_transfer_template.xlsx');
  };

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-6 min-h-full bg-gradient-to-br from-slate-50 via-white to-blue-50/30 overflow-y-auto pb-24">
      {toast && (
        <div className={`fixed top-6 right-6 z-[100] px-5 py-3 rounded-xl shadow-2xl text-sm font-medium flex items-center gap-2 animate-[slideIn_0.3s_ease-out] ${
          toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.msg}
        </div>
      )}

      <ItemSearchModal isOpen={isItemModalOpen} onClose={() => setIsItemModalOpen(false)} items={itemsMaster} onSelect={(i) => { setSkuTarget(i.sku); setIsItemModalOpen(false); }} />

      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">재고 이동</h1>
        <p className="text-slate-500 mt-1 text-sm">Transfer — LPN, SKU 지정, 혹은 엑셀 업로드를 통해 재고를 신속하게 이동합니다.</p>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-200/50 p-1.5 rounded-2xl w-full max-w-2xl border border-slate-200">
          <button onClick={() => setActiveTab('LPN')} className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${activeTab === 'LPN' ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}>LPN 이동</button>
          <button onClick={() => setActiveTab('SKU')} className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${activeTab === 'SKU' ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}>SKU 수량 이동</button>
          <button onClick={() => setActiveTab('BULK')} className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${activeTab === 'BULK' ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}>엑셀 일괄 이동</button>
      </div>

      <div className="max-w-2xl">
        {/* 1. LPN Transfer */}
        {activeTab === 'LPN' && (
           <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden hover:shadow-md transition-all duration-300 animate-[fadeIn_0.3s_ease-out]">
             <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-blue-50/80 to-indigo-50/50 flex items-center gap-3">
               <div className="w-9 h-9 bg-blue-100 rounded-xl flex items-center justify-center">
                 <ArrowRightLeft className="w-5 h-5 text-blue-600" />
               </div>
               <div>
                 <h2 className="font-bold text-slate-800 text-sm">LPN 기반 장소 이동</h2>
                 <p className="text-[11px] text-slate-500">지정된 LPN 전체를 대상 Location으로 즉시 이동합니다.</p>
               </div>
             </div>
             <div className="p-5 space-y-4">
               <div>
                 <label className="text-xs font-semibold text-slate-600 mb-1.5 block">LPN Code <span className="text-red-400">*</span></label>
                 <input type="text" placeholder="LPN Code (e.g. LPN-20260309-001)"
                   value={transferLpn} onChange={e => setTransferLpn(e.target.value)}
                   className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 transition-all placeholder:text-slate-400"
                 />
                 {lpnDetails && (
                   <div className="mt-2 bg-blue-50 border border-blue-100 rounded-xl p-3 flex flex-col gap-1 text-xs">
                     <div className="flex justify-between"><span className="text-slate-500">현재 위치:</span><span className="font-bold text-slate-700">{lpnDetails.locationName}</span></div>
                     <div className="flex justify-between"><span className="text-slate-500">품목 (SKU):</span><span className="font-medium text-slate-700">{lpnDetails.sku}</span></div>
                     <div className="flex justify-between"><span className="text-slate-500">현재 재고:</span><span className="font-bold text-blue-700">{formatQty(lpnDetails.qty, lpnDetails.uom, lpnDetails.qtyPerBox)}</span></div>
                   </div>
                 )}
               </div>
               <div>
                 <label className="text-xs font-semibold text-slate-600 mb-1.5 block">To Location <span className="text-red-400">*</span></label>
                 <input type="text" placeholder="도착 로케이션 명 (e.g. STAGING-01)"
                   value={transferLoc} onChange={e => setTransferLoc(e.target.value)}
                   className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 transition-all placeholder:text-slate-400"
                 />
               </div>
               <button onClick={handleLpnTransfer} disabled={isLoading}
                 className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-sm transition-all shadow-md shadow-blue-500/20 active:scale-[0.98]">
                 {isLoading ? 'Moving...' : 'Move LPN'}
               </button>
             </div>
           </div>
        )}

        {/* 2. SKU Transfer */}
        {activeTab === 'SKU' && (
             <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden hover:shadow-md transition-all duration-300 animate-[fadeIn_0.3s_ease-out]">
             <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-emerald-50/80 to-teal-50/50 flex items-center gap-3">
               <div className="w-9 h-9 bg-emerald-100 rounded-xl flex items-center justify-center">
                 <Package className="w-5 h-5 text-emerald-600" />
               </div>
               <div>
                 <h2 className="font-bold text-slate-800 text-sm">SKU 수량 기반 이동</h2>
                 <p className="text-[11px] text-slate-500">특정 위치의 SKU 재고를 지정한 수량만큼 차감/통폐합하여 이동합니다.</p>
               </div>
             </div>
             <div className="p-5 space-y-4">
                <div className="relative">
                 <label className="text-xs font-semibold text-slate-600 mb-1.5 block">Target Item (SKU) <span className="text-red-400">*</span></label>
                 <input type="text" placeholder="SKU 검색..."
                   value={skuTarget} onChange={e => setSkuTarget(e.target.value)}
                   className="w-full pl-4 pr-10 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-400 transition-all placeholder:text-slate-400 font-mono"
                 />
                 <button onClick={() => setIsItemModalOpen(true)} className="absolute right-2 top-[28px] p-2 text-slate-400 hover:text-emerald-600 transition-colors">
                    <Search className="w-4 h-4" />
                 </button>
               </div>
               <div className="grid grid-cols-2 gap-4">
                   <div>
                     <label className="text-xs font-semibold text-slate-600 mb-1.5 block">From Location <span className="text-red-400">*</span></label>
                     <input type="text" placeholder="출발지" value={skuFromLoc} onChange={e => setSkuFromLoc(e.target.value)}
                       className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-400 transition-all placeholder:text-slate-400" />
                   </div>
                   <div>
                     <label className="text-xs font-semibold text-slate-600 mb-1.5 block">To Location <span className="text-red-400">*</span></label>
                     <input type="text" placeholder="도착지" value={skuToLoc} onChange={e => setSkuToLoc(e.target.value)}
                       className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-400 transition-all placeholder:text-slate-400" />
                   </div>
               </div>
               <div>
                 <label className="text-xs font-semibold text-slate-600 mb-1.5 block">Quantity <span className="text-red-400">*</span></label>
                 <div className="relative w-1/2">
                    <input type="number" placeholder="이동 수량" value={skuQty} onChange={e => setSkuQty(e.target.value)}
                        className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-400 transition-all placeholder:text-slate-400 pr-10" />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">EA</span>
                 </div>
               </div>
               <button onClick={handleSkuTransfer} disabled={isLoading}
                 className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-sm transition-all shadow-md shadow-emerald-500/20 active:scale-[0.98]">
                 {isLoading ? 'Processing Transfer...' : 'Execute Partial Transfer'}
               </button>
             </div>
           </div>
        )}

        {/* 3. Bulk Excel Transfer */}
        {activeTab === 'BULK' && (
             <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden hover:shadow-md transition-all duration-300 animate-[fadeIn_0.3s_ease-out]">
             <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-orange-50/80 to-amber-50/50 flex items-center justify-between">
               <div className="flex items-center gap-3">
                   <div className="w-9 h-9 bg-orange-100 rounded-xl flex items-center justify-center">
                     <FileSpreadsheet className="w-5 h-5 text-orange-600" />
                   </div>
                   <div>
                     <h2 className="font-bold text-slate-800 text-sm">엑셀 일괄 이동</h2>
                     <p className="text-[11px] text-slate-500">Excel 파일을 업로드하여 대규모 재고 이동을 처리합니다.</p>
                   </div>
               </div>
               <button onClick={handleDownloadTemplate}
                  className="text-xs bg-white text-orange-700 px-3 py-2 rounded-lg font-bold hover:bg-orange-50 transition-colors border border-orange-200 flex items-center gap-1.5 shadow-sm">
                  <Download className="w-3.5 h-3.5" /> Template
                </button>
             </div>
             
             <div className="p-5 space-y-4">
                <div
                    className="border-2 border-dashed border-slate-300 rounded-2xl p-10 text-center hover:border-orange-400 hover:bg-orange-50/30 transition-all cursor-pointer group"
                    onClick={() => fileInputRef.current?.click()}
                >
                    <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={e => {
                        const file = e.target.files?.[0];
                        if (file) handleExcelUpload(file);
                    }}
                    />
                    {uploading ? (
                        <div className="flex flex-col items-center gap-3">
                            <span className="w-8 h-8 border-3 border-orange-200 border-t-orange-600 rounded-full animate-spin" />
                            <span className="text-sm font-bold text-orange-600">Uploading and Processing...</span>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center gap-3">
                            <div className="p-3 bg-slate-100 rounded-full group-hover:bg-orange-100 transition-colors">
                                <Upload className="w-8 h-8 text-slate-400 group-hover:text-orange-500" />
                            </div>
                            <div>
                                <span className="text-sm font-bold text-slate-700 block">클릭하여 파일을 선택하거나 이 곳으로 드래그 하세요</span>
                                <span className="text-xs text-slate-400 font-medium">.xlsx, .xls, .csv 지원</span>
                            </div>
                        </div>
                    )}
                </div>

                <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-200 text-xs text-slate-600 space-y-2">
                    <p className="font-bold text-slate-700 flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500"/> 필수 엑셀 컬럼 형식</p>
                    <div className="flex flex-wrap gap-2">
                        <span className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg font-mono text-indigo-600 shadow-sm">SKU</span>
                        <span className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg font-mono text-indigo-600 shadow-sm">FromLocation</span>
                        <span className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg font-mono text-indigo-600 shadow-sm">ToLocation</span>
                        <span className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg font-mono text-indigo-600 shadow-sm">Quantity</span>
                    </div>
                </div>

                {/* Bulk Result Area */}
                {uploadResult && (
                    <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 animate-[slideIn_0.2s_ease-out]">
                        <h3 className="font-bold text-slate-800 text-sm">업로드 결과 명세</h3>
                        <div className="flex gap-3 text-xs w-full">
                            <span className="flex-1 bg-slate-50 border border-slate-200 text-slate-700 p-3 rounded-xl flex flex-col justify-center items-center gap-1">전체 처리 <span className="text-lg font-black">{uploadResult.totalRows}</span></span>
                            <span className="flex-1 bg-emerald-50 border border-emerald-200 text-emerald-700 p-3 rounded-xl flex flex-col justify-center items-center gap-1">성공 <span className="text-lg font-black">{uploadResult.created}</span></span>
                            <span className="flex-1 bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl flex flex-col justify-center items-center gap-1">실패 <span className="text-lg font-black">{uploadResult.failed}</span></span>
                        </div>
                        {uploadResult.errors.length > 0 && (
                            <div className="max-h-[160px] overflow-y-auto space-y-1.5 p-2 bg-slate-50 rounded-lg border border-slate-100">
                                {uploadResult.errors.map((err, i) => (
                                    <div key={i} className="text-xs text-slate-600 bg-white p-2.5 rounded-lg border border-red-100 flex gap-3 shadow-sm">
                                        <span className="font-bold text-red-500 shrink-0 w-12">Row {err.row}</span>
                                        <span className="break-all">{err.error}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
             </div>
           </div>
        )}

      </div>
    </div>
  );
}
