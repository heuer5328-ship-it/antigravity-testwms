'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Filter, Layers, Database, CalendarDays, LayoutGrid, List, Navigation } from "lucide-react";
import { formatQty } from "@/lib/utils";

interface OrderLine {
  id: string;
  reqQty: number;
  pickQty: number;
  item: {
    sku: string;
    name: string;
    uom: string;
    qtyPerBox: number | null;
  };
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
  lines: OrderLine[];
}

export default function OrderStatusPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [dateType, setDateType] = useState('requestedDate');
  const [viewMode, setViewMode] = useState<'table' | 'tile'>('table');
  
  // Default to today
  const today = new Date().toISOString().split('T')[0];
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search,
        status,
        dateType,
        startDate,
        endDate
      });
      const res = await fetch(`/api/orders?${params}`);
      const data = await res.json();
      setOrders(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only fetch on mount

  const handleSearchCommit = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      fetchOrders();
    }
  };

  const handleDoubleClick = (orderNumber: string, status: string) => {
    let path = '';
    if (status === 'NEW') path = '/outbound/orders';
    else if (status === 'ALLOCATED' || status === 'PICKING') path = '/outbound/picking';
    else if (status === 'PICKED') path = '/outbound/packing';
    else if (status === 'PACKED') path = '/outbound/shipping';
    else if (status === 'SHIPPED') path = '/outbound/history';
    
    if (path) {
      router.push(`${path}?search=${orderNumber}`);
    }
  };

  const fmtDateFull = (dStr: string | null | undefined) => {
    if (!dStr) return '-';
    return new Date(dStr).toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' });
  };

  return (
    <div className="p-4 md:p-8 space-y-6 min-h-full bg-slate-50 overflow-y-auto pb-24">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">주문 진행 현황</h1>
        <p className="text-slate-500 mt-1 text-sm">출하 주문별 진행 상태와 전체 달성률(진행 바)을 조회합니다.</p>
      </div>

      {/* Filter Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-4 md:p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2 mb-1 border-b border-slate-100 pb-3">
            <Filter className="w-5 h-5 text-indigo-600" />
            <h2 className="font-bold text-slate-800">조회 조건 설정</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-end">
            
            {/* Date Filters */}
            <div className="xl:col-span-2 flex flex-col sm:flex-row gap-2 sm:items-end">
                <div className="flex-1">
                    <label className="text-xs font-semibold text-slate-600 mb-1.5 block">조회 기준일</label>
                    <div className="flex items-center gap-2">
                        <select value={dateType} onChange={e => setDateType(e.target.value)}
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 w-32 font-medium">
                            <option value="requestedDate">출하요청일</option>
                            <option value="processingDate">센터작업일</option>
                            <option value="orderDate">오더등록일</option>
                        </select>
                        <div className="flex items-center gap-2 flex-1">
                            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40" />
                            <span className="text-slate-400 font-medium">~</span>
                            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Status Filter */}
            <div>
                <label className="text-xs font-semibold text-slate-600 mb-1.5 block">진행 상태 (Status)</label>
                <select value={status} onChange={e => setStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 font-medium">
                    <option value="ALL">전체 상태 (All)</option>
                    <option value="NEW">NEW (지연/할당대기)</option>
                    <option value="ALLOCATED">ALLOCATED (피킹대기)</option>
                    <option value="PICKING">PICKING (피킹중)</option>
                    <option value="PICKED">PICKED (패킹대기)</option>
                    <option value="PACKED">PACKED (출하대기)</option>
                    <option value="SHIPPED">SHIPPED (출하완료)</option>
                </select>
            </div>

            {/* Search Elements */}
            <div className="flex flex-col sm:flex-row gap-2 items-end">
                <div className="flex-1">
                    <label className="text-xs font-semibold text-slate-600 mb-1.5 block">통합 검색</label>
                    <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input type="text" placeholder="오더 번호, 고객명..." 
                            value={search} onChange={e => setSearch(e.target.value)} onKeyDown={handleSearchCommit}
                            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 shadow-sm" />
                    </div>
                </div>
                <button 
                  onClick={fetchOrders}
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow-sm transition-colors whitespace-nowrap h-[38px] flex items-center justify-center gap-2">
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
              <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
                <Database className="w-4 h-4 text-indigo-600" />
              </div>
              <div>
                <h2 className="font-bold text-slate-800 text-sm">출고 진행 보드</h2>
                <p className="text-[11px] text-slate-500">총 <span className="font-bold text-indigo-600">{orders.length}</span> 건의 오더가 조회되었습니다.</p>
              </div>
            </div>
            {/* View Mode Toggle (Desktop only) */}
            <div className="hidden md:flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                <button 
                    onClick={() => setViewMode('table')}
                    title="테이블 뷰"
                    className={`p-1.5 rounded-md transition-all ${viewMode === 'table' ? 'bg-white shadow-sm text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    <List className="w-4 h-4" />
                </button>
                <button 
                    onClick={() => setViewMode('tile')}
                    title="타일 뷰"
                    className={`p-1.5 rounded-md transition-all ${viewMode === 'tile' ? 'bg-white shadow-sm text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    <LayoutGrid className="w-4 h-4" />
                </button>
            </div>
        </div>

        {/* Data Container */}
        <div className="overflow-x-auto min-h-[400px]">
            {loading ? (
                <div className="flex justify-center py-20">
                    <span className="w-8 h-8 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
                </div>
            ) : (
                <>
                {/* Desktop Table View */}
                <table className={`w-full text-sm text-left ${viewMode === 'table' ? 'hidden md:table' : 'hidden'}`}>
                    <thead className="text-xs text-slate-500 bg-slate-50/80 uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-4 font-semibold w-32">조회 기준일</th>
                        <th className="px-5 py-4 font-semibold w-48">Order Number</th>
                        <th className="px-5 py-4 font-semibold w-32">상태</th>
                        <th className="px-5 py-4 font-semibold">고객 (Customer)</th>
                        <th className="px-5 py-4 font-semibold text-center w-24">요구 수량</th>
                        <th className="px-5 py-4 font-semibold text-center w-24">진행 수량</th>
                        <th className="px-5 py-4 font-semibold text-center w-48">진행율 (Progress)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {orders.map(order => {
                            // Calculate metrics
                            const totalReq = order.lines.reduce((s, l) => s + l.reqQty, 0);
                            const totalPick = order.lines.reduce((s, l) => s + l.pickQty, 0);
                            const progress = totalReq > 0 ? Math.min(100, Math.round((totalPick / totalReq) * 100)) : 0;
                            
                            // Date logic based on filter
                            let displayDate = order.requestedDate;
                            if (dateType === 'orderDate') displayDate = order.orderDate;
                            if (dateType === 'processingDate') displayDate = order.processingDate;

                            return (
                                <tr key={order.id} className="hover:bg-indigo-50/30 transition-colors group">
                                    <td className="px-5 py-4">
                                        <div className="flex items-center gap-1.5 font-medium text-slate-700">
                                            <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                                            {fmtDateFull(displayDate)}
                                        </div>
                                    </td>
                                    <td className="px-5 py-4">
                                      <div 
                                        className="font-bold text-indigo-700 font-mono text-sm tracking-tight cursor-pointer hover:underline flex items-center gap-1 group/link"
                                        onDoubleClick={() => handleDoubleClick(order.orderNumber, order.status)}
                                        title="더블클릭시 다음 진행 화면으로 이동"
                                      >
                                        {order.orderNumber}
                                        <Navigation className="w-3 h-3 opacity-0 group-hover/link:opacity-100 transition-opacity" />
                                      </div>
                                      {order.orderType === 'URGENT' && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-600 animate-pulse mt-1 inline-block">🚨 긴급 (URGENT)</span>}
                                    </td>
                                    <td className="px-5 py-4">
                                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wider ${
                                            order.status === 'SHIPPED' ? 'bg-slate-100 text-slate-500' :
                                            order.status === 'PACKED' ? 'bg-indigo-100 text-indigo-700' :
                                            order.status === 'PICKED' ? 'bg-orange-100 text-orange-700' :
                                            order.status === 'PICKING' ? 'bg-blue-100 text-blue-700' :
                                            order.status === 'NEW' ? 'bg-red-50 text-red-500 border border-red-200' :
                                            'bg-amber-100 text-amber-700'
                                        }`}>
                                            {order.status}
                                        </span>
                                    </td>
                                    <td className="px-5 py-4 font-bold text-slate-800 truncate max-w-[200px]">
                                        {order.customer}
                                    </td>
                                    <td className="px-5 py-4 text-center">
                                        <span className="font-bold text-slate-600 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200/60 shadow-sm">{totalReq.toLocaleString()}</span>
                                    </td>
                                    <td className="px-5 py-4 text-center">
                                        <span className={`font-bold px-2.5 py-1 rounded-lg shadow-sm ${totalPick >= totalReq ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60' : totalPick > 0 ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/60' : 'bg-slate-50 text-slate-500 border border-slate-200/60'}`}>
                                            {totalPick.toLocaleString()}
                                        </span>
                                    </td>
                                    <td className="px-5 py-4">
                                        <div className="flex flex-col gap-1.5 w-full">
                                            <div className="flex justify-between items-center text-[10px] font-bold">
                                                <span className={progress === 100 ? 'text-emerald-600' : 'text-slate-500'}>{progress}%</span>
                                            </div>
                                            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden shadow-inner flex">
                                                <div 
                                                    className={`h-full transition-all duration-1000 ease-out ${progress === 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-indigo-500 to-blue-500'}`}
                                                    style={{ width: `${progress}%` }}
                                                />
                                            </div>
                                        </div>
                                    </td>
                                </tr>
                            )
                        })}
                        {orders.length === 0 && (
                            <tr>
                                <td colSpan={7} className="py-16 text-center">
                                    <div className="flex flex-col items-center justify-center gap-3">
                                        <Layers className="w-10 h-10 text-slate-300" />
                                        <p className="font-medium text-slate-500">조회된 오더 정보가 없습니다.</p>
                                        <p className="text-xs text-slate-400">조건을 변경하여 다시 조회해 보세요.</p>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

                {/* Mobile / Tile Card View */}
                <div className={`gap-4 p-4 ${viewMode === 'tile' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid grid-cols-1 md:hidden'}`}>
                    {orders.map(order => {
                        const totalReq = order.lines.reduce((s, l) => s + l.reqQty, 0);
                        const totalPick = order.lines.reduce((s, l) => s + l.pickQty, 0);
                        const progress = totalReq > 0 ? Math.min(100, Math.round((totalPick / totalReq) * 100)) : 0;
                        
                        let displayDate = order.requestedDate;
                        if (dateType === 'orderDate') displayDate = order.orderDate;
                        if (dateType === 'processingDate') displayDate = order.processingDate;

                        return (
                            <div key={order.id} className="bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col overflow-hidden">
                                {/* Ordered Date & Status Header */}
                                <div className="p-4 border-b border-slate-100 flex justify-between items-start bg-slate-50/50">
                                    <div className="flex flex-col gap-1.5">
                                        <div className="flex items-center gap-1.5 font-medium text-slate-500 text-xs">
                                            <CalendarDays className="w-3.5 h-3.5" />
                                            {fmtDateFull(displayDate)}
                                        </div>
                                        <div 
                                          className="font-bold text-indigo-700 font-mono text-[15px] tracking-tight flex items-center gap-2 cursor-pointer hover:underline group/link"
                                          onDoubleClick={() => handleDoubleClick(order.orderNumber, order.status)}
                                          title="더블클릭시 다음 진행 화면으로 이동"
                                        >
                                            {order.orderNumber}
                                            <Navigation className="w-3 h-3 opacity-0 group-hover/link:opacity-100 transition-opacity" />
                                            {order.orderType === 'URGENT' && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-600">🚨 긴급</span>}
                                        </div>
                                    </div>
                                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wider whitespace-nowrap ${
                                        order.status === 'SHIPPED' ? 'bg-slate-100 text-slate-500' :
                                        order.status === 'PACKED' ? 'bg-indigo-100 text-indigo-700' :
                                        order.status === 'PICKED' ? 'bg-orange-100 text-orange-700' :
                                        order.status === 'PICKING' ? 'bg-blue-100 text-blue-700' :
                                        order.status === 'NEW' ? 'bg-red-50 text-red-500 border border-red-200' :
                                        'bg-amber-100 text-amber-700'
                                    }`}>
                                        {order.status}
                                    </span>
                                </div>

                                <div className="p-4 space-y-4">
                                    {/* Customer / Detail */}
                                    <div className="flex flex-col gap-1">
                                        <span className="text-[11px] text-slate-500 font-medium">Customer</span>
                                        <span className="text-sm font-bold text-slate-800 break-words">{order.customer}</span>
                                    </div>
                                    
                                    {/* Quantities */}
                                    <div className="grid grid-cols-2 gap-3 pb-2 border-b border-slate-100">
                                        <div className="flex flex-col bg-slate-50 p-2 rounded-xl text-center border border-slate-100">
                                            <span className="text-[10px] text-slate-500 font-semibold mb-1">총 요구 수량</span>
                                            <span className="font-bold text-slate-700 text-[15px]">{totalReq.toLocaleString()}</span>
                                        </div>
                                        <div className={`flex flex-col p-2 rounded-xl text-center border ${totalPick >= totalReq ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : totalPick > 0 ? 'bg-indigo-50 border-indigo-100 text-indigo-700' : 'bg-slate-50 border-slate-100 text-slate-600'}`}>
                                            <span className="text-[10px] opacity-70 font-semibold mb-1">진행(피킹) 수량</span>
                                            <span className="font-bold text-[15px]">{totalPick.toLocaleString()}</span>
                                        </div>
                                    </div>

                                    {/* Progress Bar (Mobile style) */}
                                    <div className="flex flex-col gap-2 pt-1">
                                        <div className="flex justify-between items-end text-xs font-bold">
                                            <span className="text-slate-600">진행율 (Progress)</span>
                                            <span className={progress === 100 ? 'text-emerald-600' : 'text-indigo-600 text-sm'}>{progress}%</span>
                                        </div>
                                        <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
                                            <div 
                                                className={`h-full transition-all duration-1000 ease-out ${progress === 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-indigo-500 to-blue-500'}`}
                                                style={{ width: `${progress}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    {orders.length === 0 && (
                        <div className="py-12 flex flex-col items-center justify-center gap-3 text-center">
                            <Layers className="w-10 h-10 text-slate-300" />
                            <p className="font-medium text-slate-500">조회된 오더 정보가 없습니다.</p>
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
