'use client';

import { useEffect, useState } from 'react';
import { MapPin, Plus, Trash2, Warehouse } from "lucide-react";

interface Location {
  id: string;
  name: string;
  type: string;
  zone: string | null;
  status: string;
  _count: { lpns: number };
}

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('RACK');
  const [newZone, setNewZone] = useState('');
  const [filter, setFilter] = useState('ALL');

  const showToast = (type: 'success' | 'error', msg: string) => { setToast({ type, msg }); setTimeout(() => setToast(null), 4000); };

  const fetchLocations = async () => {
    const data = await fetch('/api/master/locations').then(r => r.json());
    setLocations(data);
    setLoading(false);
  };

  useEffect(() => { fetchLocations(); }, []);

  const handleCreate = async () => {
    if (!newName.trim()) { showToast('error', 'Location name is required.'); return; }
    const res = await fetch('/api/master/locations', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim(), type: newType, zone: newZone.trim() || undefined }),
    });
    const data = await res.json();
    if (res.ok) { showToast('success', `Location "${data.name}" created`); setNewName(''); setNewZone(''); setShowForm(false); fetchLocations(); }
    else { showToast('error', data.error || 'Failed'); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`"${name}" 위치를 삭제하시겠습니까?`)) return;
    const res = await fetch(`/api/master/locations?id=${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok) { showToast('success', `"${name}" deleted`); fetchLocations(); }
    else { showToast('error', data.error || 'Failed'); }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'AVAILABLE' ? 'HOLD' : 'AVAILABLE';
    const res = await fetch('/api/master/locations', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: newStatus }),
    });
    
    if (res.ok) {
      showToast('success', `Status updated to ${newStatus}`);
      fetchLocations();
    } else {
      const data = await res.json();
      showToast('error', data.error || 'Failed to update status');
    }
  };

  const typeBadge = (type: string) => {
    const m: Record<string, string> = { DOCK: 'bg-amber-100 text-amber-700', RACK: 'bg-blue-100 text-blue-700', STAGING: 'bg-purple-100 text-purple-700', EQUIPMENT: 'bg-slate-100 text-slate-600' };
    return m[type] || 'bg-slate-100 text-slate-600';
  };

  const filteredLocations = filter === 'ALL' ? locations : locations.filter(l => l.type === filter);
  const types = ['ALL', ...Array.from(new Set(locations.map(l => l.type)))];

  if (loading) return <div className="flex items-center justify-center h-full"><span className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>;

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-8 bg-gradient-to-br from-slate-50 via-white to-blue-50/30 min-h-full overflow-y-auto">
      {toast && (
        <div className={`fixed top-16 md:top-6 right-4 md:right-6 z-50 px-4 py-3 rounded-xl shadow-2xl text-sm font-medium flex items-center gap-2 ${toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}`}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.msg}
        </div>
      )}

      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">로케이션 마스터</h1>
        <p className="text-slate-500 mt-1 text-xs md:text-sm">Locations — 창고 로케이션을 등록하고 관리합니다.</p>
      </div>

      <div className="max-w-4xl space-y-4">
        {/* Summary & Filters */}
        <div className="flex flex-wrap gap-2 items-center">
          {types.map(t => (
            <button key={t} onClick={() => setFilter(t)}
              className={`text-[10px] md:text-xs px-3 py-1.5 rounded-lg font-bold transition-all ${filter === t ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
              {t} {t !== 'ALL' && `(${locations.filter(l => l.type === t).length})`}
              {t === 'ALL' && `(${locations.length})`}
            </button>
          ))}
          <div className="flex-1" />
          <button onClick={() => setShowForm(!showForm)}
            className="text-[10px] md:text-xs bg-white text-slate-700 px-3 py-1.5 rounded-lg font-bold hover:bg-slate-50 transition-colors border border-slate-200 flex items-center gap-1">
            <Plus className="w-3 h-3" /> {showForm ? '✕' : 'Add Location'}
          </button>
        </div>

        {/* Create Form */}
        {showForm && (
          <div className="border border-blue-200 bg-blue-50/30 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-blue-800">New Location</h3>
            <div className="grid grid-cols-3 gap-2">
              <input placeholder="Name (e.g. A-01-01)" value={newName} onChange={e => setNewName(e.target.value)}
                className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/40 outline-none" />
              <select value={newType} onChange={e => setNewType(e.target.value)}
                className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/40 outline-none">
                <option value="RACK">RACK</option>
                <option value="DOCK">DOCK</option>
                <option value="STAGING">STAGING</option>
                <option value="EQUIPMENT">EQUIPMENT</option>
              </select>
              <input placeholder="Zone (optional)" value={newZone} onChange={e => setNewZone(e.target.value)}
                className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500/40 outline-none" />
            </div>
            <button onClick={handleCreate}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold py-2.5 rounded-xl shadow-md active:scale-[0.98]">
              Register Location
            </button>
          </div>
        )}

        {/* Locations Table */}
        <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-violet-50/80 to-purple-50/50 flex items-center gap-2">
            <div className="w-8 h-8 bg-violet-100 rounded-xl flex items-center justify-center">
              <Warehouse className="w-4 h-4 text-violet-600" />
            </div>
            <h2 className="font-bold text-slate-800 text-sm">Locations ({filteredLocations.length})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider">
                  <th className="text-left px-4 py-3 font-semibold">Name</th>
                  <th className="text-left px-4 py-3 font-semibold">Type</th>
                  <th className="text-left px-4 py-3 font-semibold">Zone</th>
                  <th className="text-center px-4 py-3 font-semibold">Status</th>
                  <th className="text-center px-4 py-3 font-semibold">LPNs</th>
                  <th className="text-center px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLocations.map(loc => (
                  <tr key={loc.id} className="border-t border-slate-100 hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-slate-800 flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-violet-400" /> {loc.name}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${typeBadge(loc.type)}`}>{loc.type}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{loc.zone || '—'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${
                        loc.status === 'AVAILABLE' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-red-50 text-red-600 border-red-200'
                      }`}>
                        {loc.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`font-bold ${loc._count.lpns > 0 ? 'text-blue-600' : 'text-slate-400'}`}>
                        {loc._count.lpns}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2 flex-nowrap">
                        <button onClick={() => handleToggleStatus(loc.id, loc.status)}
                          title={loc.status === 'AVAILABLE' ? '보류(HOLD) 전환' : '사용가능(AVAILABLE) 전환'}
                          className={`text-[10px] font-bold px-2 py-1 rounded transition-colors whitespace-nowrap ${
                            loc.status === 'AVAILABLE' ? 'text-amber-600 bg-amber-50 hover:bg-amber-100' : 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100'
                          }`}>
                          {loc.status === 'AVAILABLE' ? 'Hold' : 'Un-hold'}
                        </button>
                        <button onClick={() => handleDelete(loc.id, loc.name)}
                          disabled={loc._count.lpns > 0}
                          title="삭제"
                          className="text-red-400 hover:text-red-600 disabled:text-slate-300 disabled:cursor-not-allowed transition-colors p-1">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredLocations.length === 0 && (
                  <tr><td colSpan={5} className="text-center py-8 text-slate-400">No locations found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
