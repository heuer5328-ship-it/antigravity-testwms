'use client';

import { useEffect, useState, useRef } from 'react';
import { ClipboardList, Upload, FileSpreadsheet, Download, X, Search } from "lucide-react";
import { formatQty } from "@/lib/utils";

interface POLine { id: string; orderedQty: number; receivedQty: number; item: { sku: string; name: string; uom: string; qtyPerBox: number | null } }
interface PO { id: string; poNumber: string; orderType: string; status: string; expectedDate: string | null; orderDate: string | null; processingDate: string | null; remark: string | null; vendor: { code: string; name: string }; lines: POLine[] }

export default function InboundOrdersPage() {
  const [pos, setPos] = useState<PO[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Form
  const [showForm, setShowForm] = useState(false);
  const [vendorCode, setVendorCode] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [orderDate, setOrderDate] = useState('');
  const [processingDate, setProcessingDate] = useState('');
  const [remark, setRemark] = useState('');
  const [poOrderType, setPoOrderType] = useState<'NORMAL' | 'URGENT'>('NORMAL');

  // Filters
  const today = new Date().toISOString().split('T')[0];
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  // Applied Filters
  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedStatusFilter, setAppliedStatusFilter] = useState('ALL');
// --- Modal Components ---

function VendorSearchModal({ isOpen, onClose, onSelect, vendors }: { isOpen: boolean, onClose: () => void, onSelect: (v: any) => void, vendors: any[] }) {
  const [search, setSearch] = useState('');
  if (!isOpen) return null;
  const filtered = vendors.filter(v => v.code.toLowerCase().includes(search.toLowerCase()) || v.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh] animate-[slideIn_0.2s_ease-out]">
        <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-white flex items-center justify-between">
          <h2 className="font-bold text-slate-800">벤더 검색 및 선택</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5 text-slate-500" /></button>
        </div>
        <div className="p-4 border-b border-slate-100"><input autoFocus placeholder="검색..." value={search} onChange={e => setSearch(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border rounded-xl" /></div>
        <div className="flex-1 overflow-y-auto p-2">
          {filtered.map(v => (
            <button key={v.id} onClick={() => onSelect(v)} className="w-full text-left p-3 hover:bg-indigo-50/50 rounded-xl transition-colors">
              <div className="font-bold text-sm">{v.name}</div><div className="text-xs text-slate-500">{v.code}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ItemSearchModal({ isOpen, onClose, onSelect, items }: { isOpen: boolean, onClose: () => void, onSelect: (i: any) => void, items: any[] }) {
  const [search, setSearch] = useState('');
  if (!isOpen) return null;
  const filtered = items.filter(i => i.sku.toLowerCase().includes(search.toLowerCase()) || i.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh] animate-[slideIn_0.2s_ease-out]">
        <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white flex items-center justify-between">
          <h2 className="font-bold text-slate-800">자재(품목) 검색 및 선택</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5 text-slate-500" /></button>
        </div>
        <div className="p-4 border-b border-slate-100"><input autoFocus placeholder="SKU/품목명 검색..." value={search} onChange={e => setSearch(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border rounded-xl" /></div>
        <div className="flex-1 overflow-y-auto p-2">
          {filtered.map(item => (
            <button key={item.id} onClick={() => onSelect(item)} className="w-full text-left p-3 hover:bg-emerald-50/50 rounded-xl flex items-center gap-4 transition-colors">
              <span className="font-mono text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded">{item.sku}</span>
              <div><div className="font-bold text-sm">{item.name}</div><div className="text-xs text-slate-500">{item.description}</div></div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

  const [lines, setLines] = useState<{ sku: string; quantity: string }[]>([{ sku: '', quantity: '' }]);

  // Modals state
  const [isVendorModalOpen, setIsVendorModalOpen] = useState(false);
  const [vendorName, setVendorName] = useState('');
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [activeLineIndex, setActiveLineIndex] = useState<number | null>(null);
  const [itemsMaster, setItemsMaster] = useState<any[]>([]);

  // Excel
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (type: 'success' | 'error', msg: string) => { setToast({ type, msg }); setTimeout(() => setToast(null), 4000); };

  const fetchData = async () => {
    let url = '/api/inbound/po?';
    if (startDate) url += `startDate=${startDate}&`;
    if (endDate) url += `endDate=${endDate}&`;
    const [posData, vendorsData, itemsData] = await Promise.all([
      fetch(url).then(r => r.json()),
      fetch('/api/master/vendors').then(r => r.json()),
      fetch('/api/master/items').then(r => r.json()),
    ]);
    setPos(posData);
    setVendors(vendorsData);
    setItemsMaster(itemsData);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSearchClick = () => {
    fetchData();
    setAppliedSearch(search);
    setAppliedStatusFilter(statusFilter);
  };

  const addLine = () => setLines([...lines, { sku: '', quantity: '' }]);
  const removeLine = (i: number) => setLines(lines.filter((_, idx) => idx !== i));
  const updateLine = (i: number, field: 'sku' | 'quantity', value: string) => {
    const copy = [...lines]; copy[i][field] = value; setLines(copy);
  };

  const handleVendorSelect = (v: any) => {
    setVendorCode(v.code); setVendorName(v.name); setIsVendorModalOpen(false);
  };
  const openItemSearch = (index: number) => { setActiveLineIndex(index); setIsItemModalOpen(true); };
  const handleItemSelect = (item: any) => {
    if (activeLineIndex !== null) updateLine(activeLineIndex, 'sku', item.sku);
    setIsItemModalOpen(false); setActiveLineIndex(null);
  };

  const handleOrderDateChange = (val: string) => {
    setOrderDate(val);
    if (!val) {
      setProcessingDate('');
      setExpectedDate('');
      return;
    }
    const d = new Date(val);
    let added = 0;
    while (added < 1) {
      d.setDate(d.getDate() + 1);
      const day = d.getDay();
      if (day !== 0 && day !== 6) added++;
    }
    const nextWorkingDay = d.toISOString().split('T')[0];
    setProcessingDate(nextWorkingDay);
    setExpectedDate(nextWorkingDay);
  };

  const handleCreatePO = async () => {
    if (!vendorCode) { showToast('error', '벤더를 선택하세요.'); return; }
    const validLines = lines.filter(l => l.sku.trim() && Number(l.quantity) > 0).map(l => ({ sku: l.sku.trim(), quantity: Number(l.quantity) }));
    if (validLines.length === 0) { showToast('error', '최소 1개 품목을 입력하세요.'); return; }

    const res = await fetch('/api/inbound/po', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vendorCode, expectedDate: expectedDate || undefined, orderDate: orderDate || undefined, processingDate: processingDate || undefined, remark: remark.trim() || undefined, orderType: poOrderType, lines: validLines }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast('success', `PO ${data.poNumber} created`);
      setVendorCode(''); setExpectedDate(''); setOrderDate(''); setProcessingDate(''); setRemark(''); setPoOrderType('NORMAL'); setLines([{ sku: '', quantity: '' }]); setShowForm(false);
      fetchData();
    } else { showToast('error', data.error || 'Failed'); }
  };

  const handleExcelUpload = async (file: File) => {
    setUploading(true); setUploadResult(null);
    try {
      const formData = new FormData(); formData.append('file', file);
      const res = await fetch('/api/inbound/po/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (res.ok) { setUploadResult(data); showToast('success', `${data.created}건 PO 생성 완료`); fetchData(); }
      else { showToast('error', data.error || 'Upload failed'); }
    } catch { showToast('error', 'Network error'); }
    finally { setUploading(false); if (fileInputRef.current) fileInputRef.current.value = ''; }
  };

  const handleDownloadTemplate = async () => {
    const XLSX = await import('xlsx');
    const data = [
      { 'vendorCode (벤더코드)': 'V001', 'sku (품번)': 'SKU-1001', 'quantity (발주수량)': 100, 'orderType (구분)': 'NORMAL', 'expectedDate (입고예정일)': '2026-04-01', 'remark (비고)': '' },
      { 'vendorCode (벤더코드)': 'V001', 'sku (품번)': 'SKU-1002', 'quantity (발주수량)': 50, 'orderType (구분)': 'URGENT', 'expectedDate (입고예정일)': '2026-04-01', 'remark (비고)': '긴급' },
    ];
    const ws = XLSX.utils.json_to_sheet(data);
    ws['!cols'] = [{ wch: 22 }, { wch: 18 }, { wch: 22 }, { wch: 24 }, { wch: 16 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'PO');
    XLSX.writeFile(wb, 'po_upload_template.xlsx');
  };

  const statusBadge = (s: string) => {
    const m: Record<string, string> = { DRAFT: 'bg-slate-100 text-slate-600', CONFIRMED: 'bg-blue-100 text-blue-700', RECEIVING: 'bg-amber-100 text-amber-700', CLOSED: 'bg-emerald-100 text-emerald-700' };
    return m[s] || 'bg-slate-100 text-slate-600';
  };

  if (loading) return <div className="flex items-center justify-center h-full"><span className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>;

  const filteredPos = pos.filter(po => {
    const matchesSearch = po.poNumber.toLowerCase().includes(appliedSearch.toLowerCase()) || 
                          po.vendor.code.toLowerCase().includes(appliedSearch.toLowerCase()) || 
                          po.vendor.name.toLowerCase().includes(appliedSearch.toLowerCase());
    const matchesStatus = appliedStatusFilter === 'ALL' || po.status === appliedStatusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-8 bg-gradient-to-br from-slate-50 via-white to-blue-50/30 min-h-full overflow-y-auto">
      {toast && (
        <div className={`fixed top-16 md:top-6 right-4 md:right-6 z-50 px-4 py-3 rounded-xl shadow-2xl text-sm font-medium flex items-center gap-2 ${toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}`}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.msg}
        </div>
      )}

      <VendorSearchModal isOpen={isVendorModalOpen} onClose={() => setIsVendorModalOpen(false)} onSelect={handleVendorSelect} vendors={vendors} />
      <ItemSearchModal isOpen={isItemModalOpen} onClose={() => setIsItemModalOpen(false)} onSelect={handleItemSelect} items={itemsMaster} />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">입고 오더 등록 / 현황</h1>
          <p className="text-slate-500 mt-1 text-xs md:text-sm">Purchase Orders — 입고 발주서를 등록하고 현황을 조회합니다.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex bg-white rounded-lg border border-slate-200 p-1 text-xs items-center">
            <span className="text-[10px] text-slate-500 font-bold ml-2 mr-1">오더등록일 검색</span>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="outline-none px-2 text-slate-600" />
            <span className="text-slate-400">~</span>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="outline-none px-2 text-slate-600" />
          </div>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" placeholder="오더/벤더 검색..." value={search} onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearchClick()}
              className="pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/40 w-full sm:w-48 bg-white" />
          </div>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500/40 text-slate-700 font-medium">
            <option value="ALL">All Status</option>
            <option value="DRAFT">DRAFT</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="RECEIVING">RECEIVING</option>
            <option value="CLOSED">CLOSED</option>
          </select>
          <button onClick={handleSearchClick} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors shadow-sm">
            <Search className="w-4 h-4" /> 조회
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* PO List */}
        <div className="lg:col-span-2 border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden">
          <div className="p-4 md:p-5 border-b border-slate-100 bg-gradient-to-r from-blue-50/80 to-indigo-50/50 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center">
                <ClipboardList className="w-4 h-4 text-blue-600" />
              </div>
              <h2 className="font-bold text-slate-800 text-sm">Purchase Orders</h2>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { setShowUpload(!showUpload); setShowForm(false); }}
                className="text-[10px] md:text-xs bg-emerald-50 text-emerald-700 px-2.5 py-1.5 rounded-lg font-bold hover:bg-emerald-100 transition-colors border border-emerald-200 flex items-center gap-1">
                <Upload className="w-3 h-3" /> {showUpload ? '✕' : 'Excel'}
              </button>
              <button onClick={() => { 
                if (!showForm && !orderDate) {
                  const today = new Date().toISOString().split('T')[0];
                  handleOrderDateChange(today);
                }
                setShowForm(!showForm); 
                setShowUpload(false); 
              }}
                className="text-[10px] md:text-xs bg-white text-slate-700 px-2.5 py-1.5 rounded-lg font-bold hover:bg-slate-50 transition-colors border border-slate-200">
                {showForm ? '✕' : '+ New PO'}
              </button>
            </div>
          </div>

          {/* Excel Upload */}
          {showUpload && (
            <div className="p-4 border-b border-emerald-100 bg-emerald-50/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><FileSpreadsheet className="w-4 h-4 text-emerald-600" /><span className="text-sm font-bold text-emerald-800">Excel Upload</span></div>
                <button onClick={handleDownloadTemplate} className="text-[10px] flex items-center gap-1 text-slate-500 hover:text-blue-600 transition-colors font-medium"><Download className="w-3 h-3" /> Template</button>
              </div>
              <div className="border-2 border-dashed border-emerald-200 rounded-xl p-6 text-center hover:border-emerald-400 hover:bg-emerald-50/50 transition-all cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleExcelUpload(f); }} />
                {uploading ? <div className="flex flex-col items-center gap-2"><span className="w-6 h-6 border-2 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" /><span className="text-xs text-emerald-600 font-medium">Uploading...</span></div>
                : <div className="flex flex-col items-center gap-2"><Upload className="w-6 h-6 text-emerald-400" /><span className="text-xs text-slate-600 font-medium">클릭하여 파일을 선택하세요</span><span className="text-[10px] text-slate-400">.xlsx, .xls, .csv</span></div>}
              </div>
              <div className="bg-white/80 rounded-lg p-3 border border-slate-100 text-[11px] text-slate-500 space-y-1">
                <p className="font-semibold text-slate-600">필수 컬럼:</p>
                <p><span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">vendorCode</span> · <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">sku</span> · <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">quantity</span></p>
                <p className="text-slate-400">같은 벤더코드 행은 하나의 PO로 묶입니다</p>
              </div>
              {uploadResult && (
                <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
                  <div className="flex gap-3 text-xs">
                    <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-lg font-bold">전체 {uploadResult.totalRows}건</span>
                    <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded-lg font-bold">PO {uploadResult.created}건</span>
                    {uploadResult.failed > 0 && <span className="bg-red-100 text-red-600 px-2 py-1 rounded-lg font-bold">실패 {uploadResult.failed}건</span>}
                  </div>
                  {uploadResult.errors?.length > 0 && (
                    <div className="max-h-[100px] overflow-y-auto space-y-1">{uploadResult.errors.map((err: any, i: number) => (
                      <div key={i} className="text-[10px] text-red-600 bg-red-50 p-2 rounded-lg"><span className="font-bold">Row {err.row}:</span> {err.error}</div>
                    ))}</div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* New PO Form */}
          {showForm && (
            <div className="p-4 border-b border-blue-100 bg-blue-50/30 space-y-3">
              <h3 className="text-sm font-bold text-blue-800">New Purchase Order</h3>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col justify-end">
                  <button onClick={() => setIsVendorModalOpen(true)} className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-left focus:ring-2 focus:ring-blue-500/40 mt-1">
                    {vendorCode ? <span className="font-bold text-indigo-700">{vendorName} ({vendorCode})</span> : <span className="text-slate-400">🔍 벤더 검색 및 선택 *</span>}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold ml-1">오더등록일</label>
                    <input type="date" title="오더등록일" value={orderDate} onChange={e => handleOrderDateChange(e.target.value)} className="w-full px-2 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-blue-500/40 outline-none mt-1" />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold ml-1">센터작업일</label>
                    <input type="date" title="센터작업일" value={processingDate} onChange={e => setProcessingDate(e.target.value)} className="w-full px-2 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-blue-500/40 outline-none mt-1" />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <div className="flex flex-col justify-end">
                  <input placeholder="비고 (optional)" value={remark} onChange={e => setRemark(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/40 outline-none mt-1" />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 font-bold ml-1">입고예정일</label>
                  <input type="date" title="입고예정일/요청일" value={expectedDate} onChange={e => setExpectedDate(e.target.value)} className="w-full px-2 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-blue-500/40 outline-none text-slate-600 font-medium mt-1" />
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setPoOrderType('NORMAL')}
                  className={`flex-1 text-xs font-bold py-2 rounded-xl border-2 transition-all ${poOrderType === 'NORMAL' ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-500'}`}>
                  📦 NORMAL
                </button>
                <button onClick={() => setPoOrderType('URGENT')}
                  className={`flex-1 text-xs font-bold py-2 rounded-xl border-2 transition-all ${poOrderType === 'URGENT' ? 'border-red-400 bg-red-50 text-red-700' : 'border-slate-200 bg-white text-slate-500'}`}>
                  🚨 URGENT
                </button>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-600">품목 라인:</p>
                {lines.map((line, i) => (
                  <div key={i} className="flex gap-2 relative">
                    <div className="flex-1 relative">
                       <input placeholder="SKU" value={line.sku} onChange={e => updateLine(i, 'sku', e.target.value)}
                         className="w-full pl-3 pr-8 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/40 outline-none font-mono" />
                       <button onClick={() => openItemSearch(i)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-blue-600"><Search className="w-4 h-4" /></button>
                    </div>
                    <input type="number" placeholder="Qty" value={line.quantity} onChange={e => updateLine(i, 'quantity', e.target.value)}
                      className="w-24 px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/40 outline-none" />
                    {lines.length > 1 && <button onClick={() => removeLine(i)} className="text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>}
                  </div>
                ))}
                <button onClick={addLine} className="text-[10px] text-blue-600 font-bold hover:text-blue-700">+ Add Line</button>
              </div>
              <button onClick={handleCreatePO}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold py-2.5 rounded-xl shadow-md active:scale-[0.98]">
                Register PO
              </button>
            </div>
          )}

          {/* PO List */}
          <div className="p-3 md:p-4 flex-1 overflow-y-auto space-y-3 max-h-[600px]">
            {filteredPos.map(po => (
              <div key={po.id} className="border border-slate-200 rounded-xl p-3 md:p-4 bg-white shadow-sm hover:shadow-md transition-all">
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{po.poNumber}</span>
                    {po.orderType === 'URGENT' && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-600 animate-pulse">🚨 긴급</span>}
                  </div>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-lg ${statusBadge(po.status)}`}>{po.status}</span>
                </div>
                <div className="text-xs text-slate-500 mb-2">{po.vendor.code} — {po.vendor.name}</div>
                <div className="flex gap-2 text-[10px] text-slate-400 mb-1 font-medium">
                  {po.orderDate && <span>등록: {new Date(po.orderDate).toLocaleDateString()}</span>}
                  {po.processingDate && <span>작업: {new Date(po.processingDate).toLocaleDateString()}</span>}
                  {po.expectedDate && <span className="text-teal-600">예정/요청: {new Date(po.expectedDate).toLocaleDateString()}</span>}
                </div>
                <div className="space-y-1 mt-2">
                  {po.lines.map(line => (
                    <div key={line.id} className="flex justify-between text-xs bg-slate-50 p-2 rounded-lg border border-slate-100">
                      <span className="font-mono font-medium text-slate-700">{line.item.sku}</span>
                      <span className="text-slate-500">
                        {formatQty(line.receivedQty, line.item.uom, line.item.qtyPerBox)} / {formatQty(line.orderedQty, line.item.uom, line.item.qtyPerBox)}
                        {line.receivedQty >= line.orderedQty && <span className="ml-1 text-emerald-600">✓</span>}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {filteredPos.length === 0 && <div className="text-sm text-slate-400 text-center py-8">등록된 입고 발주가 없습니다.</div>}
          </div>
        </div>

        {/* Info Panel */}
        <div className="lg:col-span-1">
          <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-slate-50/80 to-blue-50/30">
              <h2 className="font-bold text-slate-800 text-sm">입고 오더 현황</h2>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex justify-between text-xs bg-blue-50 p-3 rounded-lg">
                <span className="text-blue-700 font-medium">CONFIRMED</span>
                <span className="font-bold text-blue-800">{pos.filter(p => p.status === 'CONFIRMED').length}건</span>
              </div>
              <div className="flex justify-between text-xs bg-amber-50 p-3 rounded-lg">
                <span className="text-amber-700 font-medium">RECEIVING</span>
                <span className="font-bold text-amber-800">{pos.filter(p => p.status === 'RECEIVING').length}건</span>
              </div>
              <div className="flex justify-between text-xs bg-emerald-50 p-3 rounded-lg">
                <span className="text-emerald-700 font-medium">CLOSED</span>
                <span className="font-bold text-emerald-800">{pos.filter(p => p.status === 'CLOSED').length}건</span>
              </div>
              <p className="text-[10px] text-slate-400 text-center mt-2">입고확정은 별도 메뉴에서 진행하세요</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
