'use client';

import { useEffect, useState } from 'react';
import { BarChart3, PackageOpen, Boxes, CheckCircle2 } from "lucide-react";

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard/summary')
      .then(res => res.json())
      .then(json => { setData(json); setLoading(false); });
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <span className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-4 md:p-8 space-y-6 md:space-y-8 bg-gradient-to-br from-slate-50 via-white to-blue-50/30 min-h-full">
      <div>
        <h1 className="text-xl md:text-3xl font-extrabold tracking-tight text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1 text-xs md:text-sm">Overview of warehouse daily operations.</p>
      </div>

      <div className="grid gap-3 md:gap-4 grid-cols-2 lg:grid-cols-4">
        {/* Inbound */}
        <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm p-4 md:p-6 hover:shadow-md transition-all">
          <div className="flex items-center justify-between pb-2">
            <h3 className="text-xs md:text-sm font-medium text-slate-500">Inbound</h3>
            <div className="w-8 h-8 bg-blue-50 rounded-xl flex items-center justify-center">
              <PackageOpen className="h-4 w-4 text-blue-500" />
            </div>
          </div>
          <div className="text-2xl md:text-3xl font-extrabold text-slate-900">{data.inboundLpns}</div>
          <p className="text-[10px] md:text-xs font-medium text-slate-500 mt-1">LPNs at Dock</p>
        </div>

        {/* Capacity */}
        <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm p-4 md:p-6 hover:shadow-md transition-all">
          <div className="flex items-center justify-between pb-2">
            <h3 className="text-xs md:text-sm font-medium text-slate-500">CAPA</h3>
            <div className="w-8 h-8 bg-indigo-50 rounded-xl flex items-center justify-center">
              <Boxes className="h-4 w-4 text-indigo-500" />
            </div>
          </div>
          <div className="text-2xl md:text-3xl font-extrabold text-slate-900">{data.capaPercent}%</div>
          <div className="w-full bg-slate-100 h-2 rounded-full mt-2">
            <div className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2 rounded-full transition-all duration-500" style={{ width: `${data.capaPercent}%` }}></div>
          </div>
        </div>

        {/* Tasks */}
        <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm p-4 md:p-6 hover:shadow-md transition-all">
          <div className="flex items-center justify-between pb-2">
            <h3 className="text-xs md:text-sm font-medium text-slate-500">Tasks</h3>
            <div className="w-8 h-8 bg-amber-50 rounded-xl flex items-center justify-center">
              <BarChart3 className="h-4 w-4 text-amber-500" />
            </div>
          </div>
          <div className="text-2xl md:text-3xl font-extrabold text-slate-900">{data.pendingTasks}</div>
          <p className="text-[10px] md:text-xs font-medium text-slate-500 mt-1">Pending</p>
        </div>

        {/* Shipped */}
        <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm p-4 md:p-6 hover:shadow-md transition-all">
          <div className="flex items-center justify-between pb-2">
            <h3 className="text-xs md:text-sm font-medium text-slate-500">Shipped</h3>
            <div className="w-8 h-8 bg-emerald-50 rounded-xl flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
          </div>
          <div className="text-2xl md:text-3xl font-extrabold text-slate-900">{data.shippedOrders}</div>
          <p className="text-[10px] md:text-xs font-medium text-emerald-600 mt-1">Completed</p>
        </div>
      </div>

      <div className="grid gap-4 md:gap-6 grid-cols-1 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm p-4 md:p-6 min-h-[250px]">
          <h3 className="font-bold text-sm md:text-base mb-4 text-slate-900">Recent Tasks</h3>
          <div className="space-y-3">
            {data.recentTasks && data.recentTasks.map((task: any) => (
              <div key={task.id} className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0">
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-xs md:text-sm text-slate-900">{task.taskType}</div>
                  <div className="text-[10px] md:text-xs text-slate-500 truncate">
                    {task.lpn?.lpnCode} → {task.destLoc?.name}
                  </div>
                </div>
                <span className={`text-[10px] px-2 py-1 rounded-lg font-bold shrink-0 ml-2 ${
                  task.status === 'PENDING' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {task.status}
                </span>
              </div>
            ))}
            {data.recentTasks?.length === 0 && <div className="text-sm text-slate-400">No recent tasks</div>}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm p-4 md:p-6 min-h-[250px]">
          <h3 className="font-bold text-sm md:text-base mb-4 text-slate-900">System Status</h3>
          <div className="flex h-full items-center justify-center text-slate-400 text-sm pb-10">
            ✓ System running normally.
          </div>
        </div>
      </div>
    </div>
  );
}
