'use client';

import { useEffect, useState } from 'react';
import { Search, Database, CalendarClock, MapPin, Tag } from "lucide-react";
import { formatQty } from "@/lib/utils";

interface LpnAttribute {
  id: string;
  lpnCode: string;
  item: {
    sku: string;
    name: string;
    uom: string;
    qtyPerBox: number | null;
  };
  location: {
    name: string;
  };
  quantity: number;
  status: string;
  receivedDate: string;
  expiryDate: string | null;
}

export default function InventoryAttributesPage() {
  const [lpns, setLpns] = useState<LpnAttribute[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);

  // Filters
  const [fLpn, setFLpn] = useState('');
  const [fSku, setFSku] = useState('');
  const [fLoc, setFLoc] = useState('');
  const [fStatus, setFStatus] = useState('ALL');

  const fetchAttributes = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (fLpn) params.append('lpnCode', fLpn);
      if (fSku) params.append('sku', fSku);
      if (fLoc) params.append('location', fLoc);
      if (fStatus !== 'ALL') params.append('status', fStatus);

      const res = await fetch(`/api/inventory/attributes?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch attributes');
      
      const data = await res.json();
      setLpns(data);
    } catch (error) {
      console.error(error);
      // Optional: Add toast error handling here
    } finally {
      setLoading(false);
      setInitialLoad(false);
    }
  };

  useEffect(() => {
    fetchAttributes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Basic load on mount

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAttributes();
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'AVAILABLE': return 'bg-emerald-100 text-emerald-700';
      case 'ALLOCATED': return 'bg-amber-100 text-amber-700';
      case 'HOLD': return 'bg-red-100 text-red-700';
      case 'SHIPPED': return 'bg-blue-100 text-blue-700';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-6 min-h-full bg-slate-50/50">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">재고 속성 조회</h1>
        <p className="text-slate-500 mt-1 text-sm">Inventory Attributes — 개별 LPN 단위의 상세 속성과 상태를 조회합니다.</p>
      </div>

      {/* Filter Panel */}
      <form onSubmit={handleSearch} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="flex-1 min-w-[150px]">
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">LPN Code</label>
          <div className="relative">
            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              value={fLpn} onChange={(e) => setFLpn(e.target.value)}
              placeholder="e.g. LPN-..." 
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 outline-none transition-all" />
          </div>
        </div>
        <div className="flex-1 min-w-[150px]">
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Item SKU</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              value={fSku} onChange={(e) => setFSku(e.target.value)}
              placeholder="Search by SKU" 
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 outline-none transition-all" />
          </div>
        </div>
        <div className="flex-1 min-w-[150px]">
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Location</label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              value={fLoc} onChange={(e) => setFLoc(e.target.value)}
              placeholder="e.g. A-01-01" 
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 outline-none transition-all" />
          </div>
        </div>
        <div className="flex-1 min-w-[150px]">
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Status</label>
          <select 
            value={fStatus} onChange={(e) => setFStatus(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500/20 outline-none transition-all">
            <option value="ALL">All Status</option>
            <option value="AVAILABLE">AVAILABLE (가용)</option>
            <option value="ALLOCATED">ALLOCATED (할당됨)</option>
            <option value="HOLD">HOLD (보류)</option>
            <option value="SHIPPED">SHIPPED (출하됨)</option>
          </select>
        </div>
        <div className="flex items-end min-w-[100px]">
          <button 
            type="button"
            onClick={handleSearch}
            className="w-full h-[42px] bg-slate-900 text-white font-bold rounded-xl text-sm hover:bg-slate-800 transition-colors shadow-md active:scale-[0.98] flex items-center justify-center gap-2">
            <Search className="w-4 h-4" /> 조회
          </button>
        </div>
      </form>

      {/* Data Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden flex flex-col relative">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
              <Database className="w-4 h-4 text-blue-600" />
            </div>
            <h2 className="font-bold text-slate-800">Attribute Results</h2>
          </div>
          <span className="text-xs font-bold text-slate-400 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-sm">
            {lpns.length} records found
          </span>
        </div>

        <div className="overflow-x-auto min-h-[400px]">
          {loading && !initialLoad && (
            <div className="absolute inset-0 z-10 bg-white/50 backdrop-blur-[2px] flex items-center justify-center">
              <span className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
            </div>
          )}

          <table className="w-full text-sm text-left">
            <thead className="text-[11px] text-slate-500 bg-slate-50/80 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-5 py-4 font-semibold">LPN Code</th>
                <th className="px-5 py-4 font-semibold">Item & SKU</th>
                <th className="px-5 py-4 font-semibold text-right">Qty</th>
                <th className="px-5 py-4 font-semibold text-center">UOM</th>
                <th className="px-5 py-4 font-semibold">Location</th>
                <th className="px-5 py-4 font-semibold">Date Info</th>
                <th className="px-5 py-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && initialLoad ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    <span className="w-6 h-6 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin inline-block" />
                  </td>
                </tr>
              ) : lpns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Database className="w-8 h-8 text-slate-300 mb-2" />
                      <p className="font-medium text-slate-500">No inventory variables found.</p>
                      <p className="text-xs">Try adjusting your search filters.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                lpns.map((lpn) => (
                  <tr key={lpn.id} className="hover:bg-blue-50/30 transition-colors">
                    <td className="px-5 py-4">
                      <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-md text-xs border border-slate-200">
                        {lpn.lpnCode}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-900">{lpn.item.sku}</div>
                      <div className="text-xs text-slate-500 mt-0.5 max-w-[200px] truncate">{lpn.item.name}</div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="font-bold text-slate-700">
                        {lpn.quantity}
                      </div>
                      {lpn.item.uom === 'BOX' && (
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {formatQty(lpn.quantity, lpn.item.uom, lpn.item.qtyPerBox)}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <span className="font-bold text-slate-500 bg-slate-50 border border-slate-200/50 text-xs px-2 py-1.5 rounded-md">
                        {lpn.item.uom}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 font-bold text-blue-700 text-xs bg-blue-50 px-2.5 py-1 rounded-lg">
                        <MapPin className="w-3.5 h-3.5" />
                        {lpn.location.name}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1.5 text-xs">
                        <span className="flex items-center gap-1 text-slate-600" title="Received Date">
                          <span className="w-[40px] text-slate-400 font-medium">Recv:</span>
                          <span className="font-mono">{new Date(lpn.receivedDate).toLocaleDateString()}</span>
                        </span>
                        {lpn.expiryDate && (
                          <span className="flex items-center gap-1 text-amber-700" title="Expiry Date">
                            <span className="w-[40px] text-amber-500/70 font-medium mt-[1px]">Exp:</span>
                            <span className="font-mono font-bold">{new Date(lpn.expiryDate).toLocaleDateString()}</span>
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`px-2.5 py-1 text-[10px] font-bold uppercase rounded-lg ${statusBadge(lpn.status)}`}>
                        {lpn.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
