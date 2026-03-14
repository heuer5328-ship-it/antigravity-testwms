'use client';

import { useState, useEffect } from 'react';
import { Search, CalendarDays, ClipboardList, Filter, Download, LayoutGrid, List } from "lucide-react";
import { formatQty } from "@/lib/utils";
import ResizableTableHeader from "@/components/ResizableTableHeader";

interface InboundHistoryRow {
  id: string;
  poId: string;
  poNumber: string;
  status: string;
  orderDate: string | null;
  processingDate: string | null;
  expectedDate: string | null;
  vendorId: string;
  vendorCode: string;
  vendorName: string;
  itemId: string;
  itemSku: string;
  itemName: string;
  itemUom: string;
  itemQtyPerBox: number | null;
  orderedQty: number;
  receivedQty: number;
  createdAt: string;
}

export default function InboundHistoryPage() {
  const [history, setHistory] = useState<InboundHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [dateType, setDateType] = useState('expectedDate');
  const [viewMode, setViewMode] = useState<'table' | 'tile'>('table');
  
  // Default to today
  const today = new Date().toISOString().split('T')[0];
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search,
        status,
        dateType,
        startDate,
        endDate
      });
      const res = await fetch(`/api/inbound/history?${params}`);
      const data = await res.json();
      setHistory(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only fetch on mount

  const handleSearchCommit = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      fetchHistory();
    }
  };

  const fmtDateFull = (dStr: string | null) => {
    if (!dStr) return '-';
    return new Date(dStr).toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' });
  };

  return (
    <div className="p-4 md:p-8 space-y-6 min-h-full bg-slate-50 overflow-y-auto pb-24">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">입고 (Inbound) 현황</h1>
        <p className="text-slate-500 mt-1 text-sm">일자별 입고 품목 이력을 상세하게 조회합니다.</p>
      </div>

      {/* Filter Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-4 md:p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2 mb-1 border-b border-slate-100 pb-3">
            <Filter className="w-5 h-5 text-blue-600" />
            <h2 className="font-bold text-slate-800">조회 조건</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-end">
            
            {/* Date Filters */}
            <div className="xl:col-span-2 flex flex-col sm:flex-row gap-2 sm:items-end">
                <div className="flex-1">
                    <label className="text-xs font-semibold text-slate-600 mb-1.5 block">조회 기준일</label>
                    <div className="flex items-center gap-2">
                        <select value={dateType} onChange={e => setDateType(e.target.value)}
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 w-32">
                            <option value="expectedDate">입고예정일</option>
                            <option value="processingDate">센터작업일</option>
                            <option value="orderDate">오더등록일</option>
                        </select>
                        <div className="flex items-center gap-2 flex-1">
                            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40" />
                            <span className="text-slate-400 font-medium">~</span>
                            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Status Filter */}
            <div>
                <label className="text-xs font-semibold text-slate-600 mb-1.5 block">상태 (Status)</label>
                <select value={status} onChange={e => setStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40">
                    <option value="">전체 상태 (All)</option>
                    <option value="DRAFT">DRAFT (임시)</option>
                    <option value="CONFIRMED">CONFIRMED (확정)</option>
                    <option value="RECEIVING">RECEIVING (입고중)</option>
                    <option value="CLOSED">CLOSED (완료)</option>
                </select>
            </div>

            {/* Search Elements */}
            <div className="flex flex-col sm:flex-row gap-2 items-end">
                <div className="flex-1">
                    <label className="text-xs font-semibold text-slate-600 mb-1.5 block">검색 (PO, 자재, 벤더)</label>
                    <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input type="text" placeholder="검색어 입력 후 Enter..." 
                            value={search} onChange={e => setSearch(e.target.value)} onKeyDown={handleSearchCommit}
                            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 shadow-sm" />
                    </div>
                </div>
                <button 
                  onClick={fetchHistory}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-sm transition-colors whitespace-nowrap h-[38px] flex items-center justify-center gap-2">
                  <Search className="w-4 h-4" />
                  조회
                </button>
            </div>
            
        </div>
      </div>

      {/* Main Table View */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col overflow-hidden">
        
        {/* Table Header Row */}
        <div className="p-4 bg-gradient-to-r from-slate-50 to-white flex items-center justify-between border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <ClipboardList className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <h2 className="font-bold text-slate-800 text-sm">입고 상세 이력 목록</h2>
                <p className="text-[11px] text-slate-500">총 <span className="font-bold text-blue-600">{history.length}</span> 건이 조회되었습니다.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
                {/* View Mode Toggle (Desktop only) */}
                <div className="hidden md:flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                    <button 
                        onClick={() => setViewMode('table')}
                        title="테이블 뷰"
                        className={`p-1.5 rounded-md transition-all ${viewMode === 'table' ? 'bg-white shadow-sm text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        <List className="w-4 h-4" />
                    </button>
                    <button 
                        onClick={() => setViewMode('tile')}
                        title="타일 뷰"
                        className={`p-1.5 rounded-md transition-all ${viewMode === 'tile' ? 'bg-white shadow-sm text-blue-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        <LayoutGrid className="w-4 h-4" />
                    </button>
                </div>
                
                <button className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50">
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">엑셀 다운로드</span>
                </button>
            </div>
        </div>

        {/* Data Container */}
        <div className="overflow-x-auto">
            {loading ? (
                <div className="flex justify-center py-16">
                    <span className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
                </div>
            ) : (
                <>
                {/* Desktop Table View */}
                <table className={`w-full text-sm text-left whitespace-nowrap table-fixed ${viewMode === 'table' ? 'hidden md:table' : 'hidden'}`}>
                    <thead className="text-xs text-slate-500 bg-slate-50/80 border-b border-slate-200">
                      <tr>
                        <ResizableTableHeader defaultWidth={130} className="font-semibold px-0 py-0 text-left">선택일자</ResizableTableHeader>
                        <ResizableTableHeader defaultWidth={160} className="font-semibold px-0 py-0 text-left">PO Number</ResizableTableHeader>
                        <ResizableTableHeader defaultWidth={120} className="font-semibold px-0 py-0 text-left">상태</ResizableTableHeader>
                        <ResizableTableHeader defaultWidth={180} className="font-semibold px-0 py-0 text-left">벤더 (Vendor)</ResizableTableHeader>
                        <ResizableTableHeader defaultWidth={230} className="font-semibold px-0 py-0 text-left">품목 (SKU)</ResizableTableHeader>
                        <ResizableTableHeader defaultWidth={110} className="font-semibold text-right px-0 py-0">발주수량</ResizableTableHeader>
                        <ResizableTableHeader defaultWidth={110} className="font-semibold text-right px-0 py-0">입고수량</ResizableTableHeader>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {history.map(row => {
                            // Determine which date to show prominently based on filter
                            let displayDate = row.expectedDate;
                            if (dateType === 'orderDate') displayDate = row.orderDate;
                            if (dateType === 'processingDate') displayDate = row.processingDate;

                            return (
                                <tr key={row.id} className="hover:bg-blue-50/30 transition-colors group">
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-1.5 font-medium text-slate-700">
                                            <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                                            {fmtDateFull(displayDate)}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 font-bold text-blue-600 font-mono text-xs">{row.poNumber}</td>
                                    <td className="px-4 py-3">
                                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider ${
                                            row.status === 'CLOSED' ? 'bg-slate-100 text-slate-500' :
                                            row.status === 'RECEIVING' ? 'bg-amber-100 text-amber-700' :
                                            row.status === 'CONFIRMED' ? 'bg-blue-100 text-blue-700' :
                                            'bg-slate-50 text-slate-400 border border-slate-200'
                                        }`}>
                                            {row.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="font-medium text-slate-800">{row.vendorName}</div>
                                        <div className="text-[10px] text-slate-400 font-mono">{row.vendorCode}</div>
                                    </td>
                                    <td className="px-4 py-3 truncate">
                                        <div className="font-medium text-slate-800 truncate">{row.itemName}</div>
                                        <div className="flex items-center gap-1 text-[10px] text-slate-400 truncate">
                                            <span className="font-mono">{row.itemSku}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-right truncate">
                                        <span className="font-medium text-slate-600">{formatQty(row.orderedQty, row.itemUom, row.itemQtyPerBox)}</span>
                                    </td>
                                    <td className="px-4 py-3 text-right truncate">
                                        <span className={`font-bold ${row.receivedQty >= row.orderedQty ? 'text-emerald-600' : row.receivedQty > 0 ? 'text-amber-600' : 'text-slate-400'}`}>
                                            {formatQty(row.receivedQty, row.itemUom, row.itemQtyPerBox)}
                                        </span>
                                    </td>
                                </tr>
                            )
                        })}
                        {history.length === 0 && (
                            <tr>
                                <td colSpan={7} className="py-12 text-center text-slate-400 text-sm">
                                    검색된 입고 내역이 없습니다.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

                {/* Mobile / Tile Card View */}
                <div className={`gap-4 p-4 ${viewMode === 'tile' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid grid-cols-1 md:hidden'}`}>
                    {history.map(row => {
                        let displayDate = row.expectedDate;
                        if (dateType === 'orderDate') displayDate = row.orderDate;
                        if (dateType === 'processingDate') displayDate = row.processingDate;

                        return (
                            <div key={row.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col gap-3 relative overflow-hidden">
                                {/* Status Indicator Strip */}
                                <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                                    row.status === 'CLOSED' ? 'bg-slate-300' :
                                    row.status === 'RECEIVING' ? 'bg-amber-400' :
                                    row.status === 'CONFIRMED' ? 'bg-blue-500' :
                                    'bg-slate-200'
                                }`} />
                                
                                <div className="flex justify-between items-start pl-2">
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-1.5 font-medium text-slate-500 text-xs text-left">
                                            <CalendarDays className="w-3.5 h-3.5" />
                                            {fmtDateFull(displayDate)}
                                        </div>
                                        <div className="font-bold text-blue-600 font-mono text-sm tracking-tight text-left">
                                            {row.poNumber}
                                        </div>
                                    </div>
                                    <span className={`px-2 py-1 rounded text-[10px] font-bold tracking-wider whitespace-nowrap ${
                                        row.status === 'CLOSED' ? 'bg-slate-100 text-slate-500' :
                                        row.status === 'RECEIVING' ? 'bg-amber-100 text-amber-700' :
                                        row.status === 'CONFIRMED' ? 'bg-blue-100 text-blue-700' :
                                        'bg-slate-50 text-slate-400 border border-slate-200'
                                    }`}>
                                        {row.status}
                                    </span>
                                </div>
                                
                                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 pl-4 relative">
                                    <div className="text-xs font-semibold text-slate-800 break-all text-left pr-4 mb-2">
                                        [{row.itemSku}] {row.itemName}
                                    </div>
                                    <div className="flex justify-between items-end border-t border-slate-200/60 pt-2">
                                        <div className="flex flex-col text-left">
                                            <span className="text-[10px] text-slate-500 font-medium">Vendor</span>
                                            <span className="text-xs font-bold text-slate-700 truncate max-w-[120px]">{row.vendorName}</span>
                                        </div>
                                        <div className="flex flex-col items-end text-right">
                                            <span className="text-[10px] text-slate-500 font-medium">Qty (발주/입고)</span>
                                            <div className="text-sm">
                                                <span className="text-slate-500 font-medium">{formatQty(row.orderedQty, row.itemUom, row.itemQtyPerBox)}</span>
                                                <span className="text-slate-300 mx-1">/</span>
                                                <span className={`font-bold ${row.receivedQty >= row.orderedQty ? 'text-emerald-600' : row.receivedQty > 0 ? 'text-amber-600' : 'text-slate-700'}`}>
                                                    {formatQty(row.receivedQty, row.itemUom, row.itemQtyPerBox)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    {history.length === 0 && (
                        <div className="py-10 text-center text-slate-400 text-sm">
                            검색된 입고 내역이 없습니다.
                        </div>
                    )}
                </div>
                </>
            )}
        </div>
      </div>
    </div>
  );
}
