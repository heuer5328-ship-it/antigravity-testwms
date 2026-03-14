'use client';

import { useEffect, useState } from 'react';
import { Truck } from "lucide-react";

interface Order {
  id: string;
  orderNumber: string;
  customer: string;
  status: string;
  orderDate?: string;
  processingDate?: string;
  requestedDate?: string;
  lines: { id: string; reqQty: number; allocQty: number; pickQty: number; item: { sku: string; name: string } }[];
}

export default function ShippingPage() {
  const [shipOrders, setShipOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchShipOrders = async () => {
    const res = await fetch('/api/outbound/ship').then(r => r.json());
    setShipOrders(res);
    setLoading(false);
  };

  useEffect(() => { fetchShipOrders(); }, []);

  const handleShip = async (orderId: string) => {
    const res = await fetch('/api/outbound/ship', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId }),
    });
    if (res.ok) { showToast('success', 'Order shipped!'); fetchShipOrders(); }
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

      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">출하</h1>
          <p className="text-slate-500 mt-1 text-xs md:text-sm">Shipping — 출하 가능한 주문을 확인하고 출하합니다.</p>
        </div>
        <span className="text-xs text-slate-400 font-mono">{shipOrders.length} ready</span>
      </div>

      {/* Ship Panel */}
      <div className="max-w-2xl border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden">
        <div className="p-4 md:p-5 border-b border-slate-100 bg-gradient-to-r from-emerald-50/80 to-teal-50/50 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-100 rounded-xl flex items-center justify-center">
              <Truck className="w-4 h-4 text-emerald-600" />
            </div>
            <h2 className="font-bold text-slate-800 text-sm">Ship</h2>
          </div>
          <span className="text-xs text-slate-500 font-medium">{shipOrders.length} ready</span>
        </div>
        <div className="p-3 md:p-4 flex-1 overflow-y-auto space-y-3 max-h-[600px]">
          {shipOrders.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-slate-400 text-sm text-center">
              No orders ready to ship.
            </div>
          ) : shipOrders.map(order => (
            <div key={order.id} className="border border-slate-200/80 rounded-xl p-3 md:p-4 bg-white shadow-sm">
              <div className="flex justify-between items-center mb-3">
                <span className="font-bold text-sm text-slate-900">{order.orderNumber}</span>
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-lg ${statusBadge(order.status)}`}>{order.status}</span>
              </div>
              <div className="text-xs space-y-1.5 mb-3 bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div className="flex justify-between"><span className="text-slate-400">Customer</span><span className="font-bold">{order.customer}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Lines</span><span>{order.lines.length} item(s)</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Qty</span><span>{order.lines.reduce((s, l) => s + l.reqQty, 0)} Units</span></div>
                {(order.orderDate || order.processingDate || order.requestedDate) && (
                  <div className="pt-2 mt-2 border-t border-slate-200 flex flex-col gap-1 text-[10px] text-slate-500 text-right">
                    {order.orderDate && <div>등록: {new Date(order.orderDate).toLocaleDateString()}</div>}
                    {order.processingDate && <div>작업: {new Date(order.processingDate).toLocaleDateString()}</div>}
                    {order.requestedDate && <div className="font-bold text-teal-600">출하: {new Date(order.requestedDate).toLocaleDateString()}</div>}
                  </div>
                )}
              </div>
              <button onClick={() => handleShip(order.id)}
                className="w-full text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-2.5 rounded-xl shadow-md active:scale-[0.98]">
                🚚 Load & Ship
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
