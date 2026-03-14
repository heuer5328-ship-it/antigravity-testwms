'use client';

import { useEffect, useState, useRef } from 'react';
import { ShoppingCart, ArrowDownAZ, ArrowUpAZ, Upload, FileSpreadsheet, Download, Search, X, PackageSearch, CheckCircle2, Building2 } from "lucide-react";
import { formatQty } from "@/lib/utils";

function VendorSearchModal({ isOpen, onClose, onSelect, vendors }: { isOpen: boolean, onClose: () => void, onSelect: (v: any) => void, vendors: any[] }) {
  const [search, setSearch] = useState('');
  if (!isOpen) return null;
  const filtered = vendors.filter(v => v.code.toLowerCase().includes(search.toLowerCase()) || v.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh] animate-[slideIn_0.2s_ease-out]">
        <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-100 rounded-xl flex items-center justify-center">
              <Building2 className="w-4 h-4 text-indigo-600" />
            </div>
            <h2 className="font-bold text-slate-800">고객/배송처 검색 및 선택</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg transition-colors"><X className="w-5 h-5 text-slate-500" /></button>
        </div>
        <div className="p-4 border-b border-slate-100">
          <div className="relative">
             <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
             <input autoFocus placeholder="고객명 또는 코드 검색..." value={search} onChange={e => setSearch(e.target.value)} 
               className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 focus:bg-white transition-all" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">검색 결과가 없습니다.</div>
          ) : (
            <div className="space-y-1">
              {filtered.map(v => (
                <button key={v.id} onClick={() => onSelect(v)} className="w-full text-left p-3 hover:bg-indigo-50/50 rounded-xl flex items-center justify-between group transition-colors border border-transparent hover:border-indigo-100">
                  <div>
                    <div className="font-bold text-sm text-slate-800">{v.name}</div>
                    <div className="font-mono text-xs text-slate-500 mt-0.5">{v.code}</div>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </div>
          )}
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

interface Order {
  id: string;
  orderNumber: string;
  customer: string;
  orderType: string;
  status: string;
  orderDate?: string;
  processingDate?: string;
  requestedDate?: string;
  lines: { id: string; reqQty: number; allocQty: number; pickQty: number; item: { sku: string; name: string; uom: string; qtyPerBox: number | null } }[];
}

interface AllocationDetail {
  orderNumber: string;
  lpnCode: string;
  sku: string;
  uom: string;
  qtyPerBox: number | null;
  qty: number;
  receivedDate: string;
}

type Strategy = 'FIFO' | 'LIFO';

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [itemsMaster, setItemsMaster] = useState<any[]>([]);
  const [vendorsMaster, setVendorsMaster] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [strategy, setStrategy] = useState<Strategy>('FIFO');
  const [allocating, setAllocating] = useState(false);
  const [lastAllocation, setLastAllocation] = useState<AllocationDetail[] | null>(null);
  const [allocationWarnings, setAllocationWarnings] = useState<string[]>([]);

  // New order form
  const [newCustomer, setNewCustomer] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newQty, setNewQty] = useState('');
  const [newOrderType, setNewOrderType] = useState<'NORMAL' | 'URGENT'>('NORMAL');
  const [newOrderDate, setNewOrderDate] = useState('');
  const [newProcessingDate, setNewProcessingDate] = useState('');
  const [newRequestedDate, setNewRequestedDate] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [isVendorModalOpen, setIsVendorModalOpen] = useState(false);

  // Filters
  const today = new Date().toISOString().split('T')[0];
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateType, setDateType] = useState('orderDate');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  // Applied Filters
  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedStatusFilter, setAppliedStatusFilter] = useState('ALL');

  // Excel upload
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{ totalRows: number; created: number; failed: number; errors: { row: number; error: string }[] } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchOrders = async () => {
    let url = '/api/orders?';
    if (startDate) url += `startDate=${startDate}&`;
    if (endDate) url += `endDate=${endDate}&`;
    if (dateType) url += `dateType=${dateType}&`;
    const [ordersData, itemsData, vendorsData] = await Promise.all([
      fetch(url).then(r => r.json()),
      fetch('/api/master/items').then(r => r.json()),
      fetch('/api/master/vendors').then(r => r.json())
    ]);
    setOrders(ordersData);
    setItemsMaster(itemsData);
    setVendorsMaster(vendorsData);
    setLoading(false);
  };

  useEffect(() => { fetchOrders(); }, []);

  const handleSearchClick = () => {
    fetchOrders();
    setAppliedSearch(search);
    setAppliedStatusFilter(statusFilter);
  };

  const handleItemSelect = (item: any) => {
    setNewSku(item.sku);
    setIsItemModalOpen(false);
  };

  const handleVendorSelect = (vendor: any) => {
    // Save vendor name or code. Using name to be descriptive in UI.
    setNewCustomer(vendor.name);
    setIsVendorModalOpen(false);
  };

  const handleOrderDateChange = (val: string) => {
    setNewOrderDate(val);
    if (!val) {
      setNewProcessingDate('');
      setNewRequestedDate('');
      return;
    }
    const d = new Date(val);
    d.setDate(d.getDate() + 1);
    const nextDay = d.toISOString().split('T')[0];
    setNewProcessingDate(nextDay);
    setNewRequestedDate(nextDay);
  };

  const handleNewOrder = async () => {
    if (!newCustomer.trim() || !newSku.trim() || !newQty || Number(newQty) <= 0) {
      showToast('error', 'Customer, SKU, and Quantity are required.'); return;
    }
    const res = await fetch('/api/orders', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        customer: newCustomer.trim(), sku: newSku.trim(), 
        quantity: Number(newQty), orderType: newOrderType,
        orderDate: newOrderDate || null,
        processingDate: newProcessingDate || null,
        requestedDate: newRequestedDate || null
      }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast('success', `Order ${data.orderNumber} created`);
      setNewCustomer(''); setNewSku(''); setNewQty(''); setNewOrderType('NORMAL');
      setNewOrderDate(''); setNewProcessingDate(''); setNewRequestedDate(''); 
      setShowForm(false);
      fetchOrders();
    } else { showToast('error', data.error || 'Failed'); }
  };

  const handleExcelUpload = async (file: File) => {
    setUploading(true);
    setUploadResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/orders/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (res.ok) {
        setUploadResult(data);
        showToast('success', `${data.created}건 등록 완료${data.failed > 0 ? `, ${data.failed}건 실패` : ''}`);
        fetchOrders();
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
      { 'customer (고객명)': 'ABC Company', 'sku (품번)': 'SKU-1001', 'quantity (수량)': 50, 'orderType (구분)': 'NORMAL' },
      { 'customer (고객명)': 'DEF Corp', 'sku (품번)': 'SKU-1002', 'quantity (수량)': 30, 'orderType (구분)': 'URGENT' },
    ];
    const ws = XLSX.utils.json_to_sheet(data);
    ws['!cols'] = [{ wch: 22 }, { wch: 18 }, { wch: 18 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Orders');
    XLSX.writeFile(wb, 'order_upload_template.xlsx');
  };

  const toggleOrderSelection = (id: string) => {
    setSelectedOrderIds(prev => prev.includes(id) ? prev.filter(oid => oid !== id) : [...prev, id]);
  };

  const toggleSelectAllOrders = (visibleNewOrderIds: string[]) => {
    if (selectedOrderIds.length > 0 && visibleNewOrderIds.every(id => selectedOrderIds.includes(id))) {
      setSelectedOrderIds(prev => prev.filter(id => !visibleNewOrderIds.includes(id)));
    } else {
      const combined = new Set([...selectedOrderIds, ...visibleNewOrderIds]);
      setSelectedOrderIds(Array.from(combined));
    }
  };

  const filteredOrders = orders.filter(o => {
    const matchesSearch = o.orderNumber.toLowerCase().includes(appliedSearch.toLowerCase()) || 
                          o.customer.toLowerCase().includes(appliedSearch.toLowerCase());
    const matchesStatus = appliedStatusFilter === 'ALL' || o.status === appliedStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleWave = async () => {
    const ids = selectedOrderIds.length > 0
      ? selectedOrderIds
      : filteredOrders.filter(o => o.status === 'NEW').map(o => o.id);
    if (ids.length === 0) { showToast('error', 'No NEW orders to allocate.'); return; }
    setAllocating(true);
    try {
      const res = await fetch('/api/orders/allocate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIds: ids, strategy }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.createdTasks.length > 0) {
          showToast('success', `[${strategy}] ${data.createdTasks.length}개의 피킹 작업 생성 완료`);
        } else if (data.warnings && data.warnings.length > 0) {
          showToast('error', '할당 실패: 조건에 맞는 가용 재고가 없습니다.');
        } else {
          showToast('error', '할당 실패: 할당 중 오류가 발생했습니다.');
        }
        setSelectedOrderIds([]);
        setLastAllocation(data.allocationDetails || []);
        setAllocationWarnings(data.warnings || []);
        fetchOrders();
      } else { showToast('error', data.error || 'Allocation failed'); }
    } finally {
      setAllocating(false);
    }
  };

  const fmtDate = (d: string | undefined | null) => {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' });
  };

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      NEW: 'bg-slate-100 text-slate-600', ALLOCATED: 'bg-amber-100 text-amber-700',
      PICKING: 'bg-blue-100 text-blue-700', PACKED: 'bg-orange-100 text-orange-700',
      SHIPPED: 'bg-emerald-100 text-emerald-700',
    };
    return map[status] || 'bg-slate-100 text-slate-600';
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

      {/* Item Search Modal */}
      <ItemSearchModal isOpen={isItemModalOpen} onClose={() => setIsItemModalOpen(false)} onSelect={handleItemSelect} items={itemsMaster} />
      
      {/* Vendor Search Modal */}
      <VendorSearchModal isOpen={isVendorModalOpen} onClose={() => setIsVendorModalOpen(false)} onSelect={handleVendorSelect} vendors={vendorsMaster} />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">출고 주문 현황 / 등록</h1>
          <p className="text-slate-500 mt-1 text-xs md:text-sm">Orders — 주문을 조회, 등록하고 Wave를 실행합니다.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex bg-white rounded-lg border border-slate-200 p-1 text-xs items-center">
            <select value={dateType} onChange={e => setDateType(e.target.value)} className="outline-none bg-transparent font-bold text-slate-600 mr-2 ml-1 cursor-pointer">
              <option value="orderDate">오더등록일</option>
              <option value="processingDate">센터작업일</option>
              <option value="requestedDate">출하요청일</option>
            </select>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="outline-none px-2 text-slate-600 cursor-pointer" />
            <span className="text-slate-400">~</span>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="outline-none px-2 text-slate-600 cursor-pointer" />
          </div>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" placeholder="오더/고객명 검색..." value={search} onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearchClick()}
              className="pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/40 w-full sm:w-48 bg-white" />
          </div>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500/40 text-slate-700 font-medium">
            <option value="ALL">All Status</option>
            <option value="NEW">NEW</option>
            <option value="ALLOCATED">ALLOCATED</option>
            <option value="PICKING">PICKING</option>
            <option value="PICKED">PICKED</option>
            <option value="PACKED">PACKED</option>
            <option value="SHIPPED">SHIPPED</option>
          </select>
          <button onClick={handleSearchClick} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors shadow-sm">
            <Search className="w-4 h-4" /> 조회
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Orders Panel */}
        <div className="lg:col-span-2 border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden">
          <div className="p-4 md:p-5 border-b border-slate-100 bg-gradient-to-r from-indigo-50/80 to-blue-50/50 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-indigo-100 rounded-xl flex items-center justify-center">
                <ShoppingCart className="w-4 h-4 text-indigo-600" />
              </div>
              <h2 className="font-bold text-slate-800 text-sm">Orders</h2>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { setShowUpload(!showUpload); setShowForm(false); }}
                className="text-[10px] md:text-xs bg-emerald-50 text-emerald-700 px-2.5 py-1.5 rounded-lg font-bold hover:bg-emerald-100 transition-colors border border-emerald-200 flex items-center gap-1">
                <Upload className="w-3 h-3" />
                {showUpload ? '✕' : 'Excel'}
              </button>
              <button onClick={() => { 
                if (!showForm && !newOrderDate) {
                  const today = new Date().toISOString().split('T')[0];
                  handleOrderDateChange(today);
                }
                setShowForm(!showForm); 
                setShowUpload(false); 
              }}
                className="text-[10px] md:text-xs bg-white text-slate-700 px-2.5 py-1.5 rounded-lg font-bold hover:bg-slate-50 transition-colors border border-slate-200">
                {showForm ? '✕' : '+ New'}
              </button>
            </div>
          </div>

          {/* Excel Upload Form */}
          {showUpload && (
            <div className="p-4 border-b border-emerald-100 bg-emerald-50/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span className="text-sm font-bold text-emerald-800">Excel Upload</span>
                </div>
                <button onClick={handleDownloadTemplate}
                  className="text-[10px] flex items-center gap-1 text-slate-500 hover:text-blue-600 transition-colors font-medium">
                  <Download className="w-3 h-3" /> Template
                </button>
              </div>
              <div
                className="border-2 border-dashed border-emerald-200 rounded-xl p-6 text-center hover:border-emerald-400 hover:bg-emerald-50/50 transition-all cursor-pointer"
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
                  <div className="flex flex-col items-center gap-2">
                    <span className="w-6 h-6 border-2 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" />
                    <span className="text-xs text-emerald-600 font-medium">Uploading...</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <Upload className="w-6 h-6 text-emerald-400" />
                    <span className="text-xs text-slate-600 font-medium">클릭하여 파일을 선택하세요</span>
                    <span className="text-[10px] text-slate-400">.xlsx, .xls, .csv 지원</span>
                  </div>
                )}
              </div>
              <div className="bg-white/80 rounded-lg p-3 border border-slate-100 text-[11px] text-slate-500 space-y-1">
                <p className="font-semibold text-slate-600">필수 컬럼:</p>
                <p><span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">customer</span> · <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">sku</span> · <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">quantity</span></p>
                <p className="text-slate-400">한글 헤더도 지원: 고객명, 품번, 수량</p>
              </div>
              {/* Upload Result */}
              {uploadResult && (
                <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
                  <div className="flex gap-3 text-xs">
                    <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-lg font-bold">전체 {uploadResult.totalRows}건</span>
                    <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded-lg font-bold">성공 {uploadResult.created}건</span>
                    {uploadResult.failed > 0 && (
                      <span className="bg-red-100 text-red-600 px-2 py-1 rounded-lg font-bold">실패 {uploadResult.failed}건</span>
                    )}
                  </div>
                  {uploadResult.errors.length > 0 && (
                    <div className="max-h-[120px] overflow-y-auto space-y-1">
                      {uploadResult.errors.map((err, i) => (
                        <div key={i} className="text-[10px] text-red-600 bg-red-50 p-2 rounded-lg">
                          <span className="font-bold">Row {err.row}:</span> {err.error}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* New Order Form (toggle) */}
          {showForm && (
            <div className="p-4 border-b border-indigo-100 bg-indigo-50/30 space-y-2">
              <div className="relative">
                <input type="text" placeholder="Customer / 배송처 *" value={newCustomer} onChange={e => setNewCustomer(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-indigo-500/40 outline-none" />
                <button onClick={() => setIsVendorModalOpen(true)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-indigo-600 transition-colors">
                  <Search className="w-4 h-4" />
                </button>
              </div>
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <input type="text" placeholder="SKU *" value={newSku} onChange={e => setNewSku(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-indigo-500/40 outline-none font-mono" />
                  <button onClick={() => setIsItemModalOpen(true)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-indigo-600 transition-colors">
                    <Search className="w-4 h-4" />
                  </button>
                </div>
                <div className="w-24 relative">
                  <input type="number" placeholder="Qty *" value={newQty} onChange={e => setNewQty(e.target.value)}
                    className="w-full pl-3 pr-8 py-2.5 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-indigo-500/40 outline-none" />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">EA</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setNewOrderType('NORMAL')}
                  className={`flex-1 text-xs font-bold py-2 rounded-xl border-2 transition-all ${newOrderType === 'NORMAL' ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-500'}`}>
                  📦 NORMAL
                </button>
                <button onClick={() => setNewOrderType('URGENT')}
                  className={`flex-1 text-xs font-bold py-2 rounded-xl border-2 transition-all ${newOrderType === 'URGENT' ? 'border-red-400 bg-red-50 text-red-700' : 'border-slate-200 bg-white text-slate-500'}`}>
                  🚨 URGENT
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                   <label className="text-[10px] text-slate-500 font-bold ml-1">오더등록일</label>
                   <input type="date" value={newOrderDate} onChange={e => handleOrderDateChange(e.target.value)} className="w-full px-2 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-700 mt-1" />
                </div>
                <div>
                   <label className="text-[10px] text-slate-500 font-bold ml-1">센터작업일</label>
                   <input type="date" value={newProcessingDate} onChange={e => setNewProcessingDate(e.target.value)} className="w-full px-2 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-700 mt-1" />
                </div>
                <div>
                   <label className="text-[10px] text-slate-500 font-bold ml-1">출하요청일</label>
                   <input type="date" value={newRequestedDate} onChange={e => setNewRequestedDate(e.target.value)} className="w-full px-2 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-700 mt-1" />
                </div>
              </div>
              <button onClick={handleNewOrder}
                className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-xs font-bold py-2.5 rounded-xl shadow-md active:scale-[0.98]">
                Register Order
              </button>
            </div>
          )}

          <div className="p-3 md:p-4 flex-1 overflow-y-auto space-y-3 max-h-[600px]">
            {filteredOrders.length > 0 && filteredOrders.some(o => o.status === 'NEW') && (
              <div className="flex items-center gap-2 pb-2 mb-2 border-b border-slate-100">
                <input 
                  type="checkbox" 
                  checked={
                    filteredOrders.filter(o => o.status === 'NEW').length > 0 && 
                    filteredOrders.filter(o => o.status === 'NEW').every(o => selectedOrderIds.includes(o.id))
                  }
                  onChange={() => toggleSelectAllOrders(filteredOrders.filter(o => o.status === 'NEW').map(o => o.id))}
                  className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer ml-1"
                />
                <span className="text-xs font-bold text-slate-600">NEW 오더 전체 선택</span>
              </div>
            )}
            {filteredOrders.map(order => (
              <div key={order.id}
                onClick={() => order.status === 'NEW' && toggleOrderSelection(order.id)}
                className={`border rounded-xl p-3 md:p-4 transition-all bg-white shadow-sm ${order.status === 'NEW' ? 'cursor-pointer active:scale-[0.98]' : 'opacity-70'} ${selectedOrderIds.includes(order.id) ? 'border-indigo-400 ring-2 ring-indigo-200' : 'border-slate-200'}`}>
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-3">
                    {order.status === 'NEW' && (
                      <input 
                        type="checkbox" 
                        checked={selectedOrderIds.includes(order.id)}
                        onChange={() => toggleOrderSelection(order.id)}
                        onClick={e => e.stopPropagation()}
                        className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
                      />
                    )}
                    <span className="font-bold text-sm text-slate-900">{order.orderNumber}</span>
                    {order.orderType === 'URGENT' && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-600 animate-pulse">🚨 긴급</span>}
                  </div>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-lg ${statusBadge(order.status)}`}>{order.status}</span>
                </div>
                <div className="text-xs text-slate-500">{order.customer}</div>
                <div className="flex gap-2 mt-2 text-[10px] text-slate-400 font-medium">
                  {order.orderDate && <span>등록: {fmtDate(order.orderDate)}</span>}
                  {order.processingDate && <span>작업: {fmtDate(order.processingDate)}</span>}
                  {order.requestedDate && <span className="text-blue-500">출하: {fmtDate(order.requestedDate)}</span>}
                </div>
                <div className="text-xs font-medium text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-100 mt-2">
                  <div className="mb-1.5 text-[10px] text-slate-500 font-bold border-b border-slate-200 pb-1 flex justify-between">
                    <span>{order.lines.length} line(s)</span>
                    <span>Total {order.lines.reduce((s, l) => s + l.reqQty, 0)} Units</span>
                  </div>
                  <div className="space-y-1 mt-1">
                    {order.lines.map((line, idx) => (
                      <div key={line.id || idx} className="flex justify-between items-center text-[10px] sm:text-[11px]">
                        <div className="flex items-center gap-1.5 flex-1 min-w-0 pr-2">
                          <span className="font-mono font-bold text-indigo-600 bg-white border border-indigo-100 px-1.5 rounded truncate max-w-[90px]">{line.item?.sku || '-'}</span>
                          <span className="truncate text-slate-600">{line.item?.name || '-'}</span>
                        </div>
                        <div className="shrink-0 flex gap-2 items-center text-slate-700">
                          <span className="font-medium bg-slate-200/50 px-1.5 rounded">요청: {formatQty(line.reqQty, line.item?.uom || 'EA', line.item?.qtyPerBox || null)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
            {filteredOrders.length === 0 && (
              <div className="text-sm text-slate-400 text-center py-8">등록된 출고 주문이 없습니다.</div>
            )}
          </div>
        </div>

        {/* Allocation Strategy Panel */}
        <div className="lg:col-span-1 space-y-4">
          {/* Strategy Selector */}
          <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm rounded-2xl overflow-hidden hover:shadow-md transition-all duration-300">
            <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-violet-50/80 to-purple-50/50">
              <h2 className="font-bold text-slate-800 text-sm">할당 전략</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">Allocation Strategy</p>
            </div>
            <div className="p-4 space-y-3">
              {/* FIFO */}
              <button
                onClick={() => setStrategy('FIFO')}
                className={`w-full flex items-center gap-3 p-3.5 rounded-xl border-2 transition-all active:scale-[0.98] ${
                  strategy === 'FIFO'
                    ? 'border-blue-400 bg-blue-50/60 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  strategy === 'FIFO' ? 'bg-blue-100' : 'bg-slate-100'
                }`}>
                  <ArrowDownAZ className={`w-4.5 h-4.5 ${strategy === 'FIFO' ? 'text-blue-600' : 'text-slate-400'}`} />
                </div>
                <div className="text-left flex-1">
                  <div className={`text-sm font-bold ${strategy === 'FIFO' ? 'text-blue-700' : 'text-slate-700'}`}>
                    FIFO
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    First In, First Out — 오래된 재고부터 할당
                  </div>
                </div>
                {strategy === 'FIFO' && (
                  <div className="w-2.5 h-2.5 bg-blue-500 rounded-full shrink-0" />
                )}
              </button>

              {/* LIFO */}
              <button
                onClick={() => setStrategy('LIFO')}
                className={`w-full flex items-center gap-3 p-3.5 rounded-xl border-2 transition-all active:scale-[0.98] ${
                  strategy === 'LIFO'
                    ? 'border-amber-400 bg-amber-50/60 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  strategy === 'LIFO' ? 'bg-amber-100' : 'bg-slate-100'
                }`}>
                  <ArrowUpAZ className={`w-4.5 h-4.5 ${strategy === 'LIFO' ? 'text-amber-600' : 'text-slate-400'}`} />
                </div>
                <div className="text-left flex-1">
                  <div className={`text-sm font-bold ${strategy === 'LIFO' ? 'text-amber-700' : 'text-slate-700'}`}>
                    LIFO
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Last In, First Out — 최근 재고부터 할당
                  </div>
                </div>
                {strategy === 'LIFO' && (
                  <div className="w-2.5 h-2.5 bg-amber-500 rounded-full shrink-0" />
                )}
              </button>

              {/* Wave Button */}
              <button
                onClick={handleWave}
                disabled={allocating}
                className={`w-full font-bold py-3 rounded-xl text-sm transition-all shadow-md active:scale-[0.98] disabled:opacity-50 mt-2 ${
                  strategy === 'FIFO'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-blue-500/20'
                    : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-amber-500/20'
                }`}
              >
                {allocating ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Allocating...
                  </span>
                ) : (
                  `⚡ Wave (${strategy})`
                )}
              </button>

              <p className="text-[10px] text-slate-400 text-center">
                {selectedOrderIds.length > 0
                  ? `${selectedOrderIds.length}건 선택됨`
                  : 'NEW 상태 주문 전체 할당'}
              </p>
            </div>
          </div>

          {/* Allocation Result */}
          {lastAllocation && lastAllocation.length > 0 && (
            <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm rounded-2xl overflow-hidden">
              <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-emerald-50/80 to-teal-50/50">
                <h2 className="font-bold text-slate-800 text-sm">할당 결과</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">최근 Wave 할당 상세</p>
              </div>
              <div className="p-3 space-y-2 max-h-[300px] overflow-y-auto">
                {lastAllocation.map((detail, i) => (
                  <div key={i} className="bg-slate-50 rounded-lg p-3 border border-slate-100 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Order</span>
                      <span className="font-bold text-slate-700">{detail.orderNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">LPN</span>
                      <span className="font-mono font-medium text-blue-600">{detail.lpnCode}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Item</span>
                      <span className="font-medium">{detail.sku} ({formatQty(detail.qty, detail.uom, detail.qtyPerBox)})</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">입고일</span>
                      <span className="font-medium text-slate-600">{fmtDate(detail.receivedDate)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Warnings Panel */}
          {allocationWarnings.length > 0 && (
            <div className={`border border-red-200/80 bg-red-50/50 backdrop-blur-sm shadow-sm rounded-2xl overflow-hidden ${lastAllocation && lastAllocation.length > 0 ? 'mt-4' : ''}`}>
              <div className="p-4 border-b border-red-100 bg-gradient-to-r from-red-100/80 to-pink-50/50">
                <h2 className="font-bold text-red-800 text-sm">할당 실패 안내</h2>
                <p className="text-[11px] text-red-600/80 mt-0.5">가용 재고 부족 또는 로케이션/재고 보류 (HOLD) 상태</p>
              </div>
              <div className="p-3 space-y-2 max-h-[300px] overflow-y-auto">
                {allocationWarnings.map((warn, i) => (
                  <div key={i} className="bg-white rounded-lg p-3 border border-red-100 text-[11px] text-red-600 shadow-sm flex items-start gap-2">
                    <span className="shrink-0 mt-0.5 leading-tight">⚠️</span>
                    <span className="leading-tight">{warn}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
