'use client';

import { useEffect, useState } from 'react';
import { Building2, X, MapPin, Edit2 } from "lucide-react";

export default function VendorMasterPage() {
  const [vendors, setVendors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Vendor form
  const [showVendorForm, setShowVendorForm] = useState(false);
  const [editVendorId, setEditVendorId] = useState<string | null>(null);
  const [vCode, setVCode] = useState('');
  const [vName, setVName] = useState('');
  const [vContact, setVContact] = useState('');
  const [vPhone, setVPhone] = useState('');
  const [vAddress, setVAddress] = useState('');
  const [vErr, setVErr] = useState('');

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchVendors = () => {
    fetch('/api/master/vendors').then(res => res.json()).then(data => {
      setVendors(data);
      setLoading(false);
    });
  };

  useEffect(() => { fetchVendors(); }, []);

  const handleAddVendor = async () => {
    setVErr('');
    if (!vCode.trim() || !vName.trim()) { setVErr('Code and Name are required.'); return; }
    
    const url = editVendorId ? `/api/master/vendors/${editVendorId}` : '/api/master/vendors';
    const method = editVendorId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: vCode.trim(), name: vName.trim(), contact: vContact.trim(), phone: vPhone.trim(), address: vAddress.trim() }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast('success', `Vendor ${data.code} ${editVendorId ? 'updated' : 'created'}`);
      setVCode(''); setVName(''); setVContact(''); setVPhone(''); setVAddress('');
      setEditVendorId(null);
      setShowVendorForm(false);
      fetchVendors();
    } else { setVErr(data.error || 'Failed'); }
  };

  const handleEditClick = (vendor: any) => {
    setVErr('');
    setEditVendorId(vendor.id);
    setVCode(vendor.code);
    setVName(vendor.name);
    setVContact(vendor.contact || '');
    setVPhone(vendor.phone || '');
    setVAddress(vendor.address || '');
    setShowVendorForm(true);
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <span className="w-8 h-8 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-8 min-h-full bg-gradient-to-br from-slate-50 via-white to-indigo-50/30 overflow-y-auto">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-2xl text-sm font-medium flex items-center gap-2 animate-[slideIn_0.3s_ease-out] ${
          toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.msg}
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">벤더 마스터</h1>
        <p className="text-slate-500 mt-1 text-sm">Vendor Master — 벤더(공급업체) 정보를 관리합니다.</p>
      </div>

      {/* Vendor Master */}
      <div className="border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm flex flex-col rounded-2xl overflow-hidden hover:shadow-md transition-all duration-300">
        <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-indigo-50/80 to-purple-50/50 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-100 rounded-xl flex items-center justify-center">
              <Building2 className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-sm">Vendor Master</h2>
              <p className="text-[11px] text-slate-500">{vendors.length} vendor(s)</p>
            </div>
          </div>
          <button onClick={() => { 
              if (showVendorForm) {
                setShowVendorForm(false);
                setEditVendorId(null);
                setVCode(''); setVName(''); setVContact(''); setVPhone(''); setVAddress('');
              } else {
                setShowVendorForm(true);
              }
              setVErr(''); 
            }}
            className="text-xs bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-lg font-bold hover:bg-indigo-100 transition-colors border border-indigo-200">
            {showVendorForm ? '✕ Close' : '+ Add Vendor'}
          </button>
        </div>

        {/* Vendor Add Form */}
        {showVendorForm && (
          <div className="p-4 border-b border-indigo-100 bg-gradient-to-br from-indigo-50/40 to-white space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-indigo-800">{editVendorId ? 'Edit Vendor' : 'New Vendor'}</h3>
              <button onClick={() => {
                setShowVendorForm(false);
                setEditVendorId(null);
                setVCode(''); setVName(''); setVContact(''); setVPhone(''); setVAddress('');
              }} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Vendor Code *" value={vCode} onChange={e => setVCode(e.target.value)} disabled={!!editVendorId}
                className={`px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 outline-none transition-all ${editVendorId ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''}`} />
              <input placeholder="Company Name *" value={vName} onChange={e => setVName(e.target.value)}
                className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 outline-none transition-all" />
              <input placeholder="Contact Person" value={vContact} onChange={e => setVContact(e.target.value)}
                className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 outline-none transition-all" />
              <input placeholder="Phone" value={vPhone} onChange={e => setVPhone(e.target.value)}
                className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 outline-none transition-all" />
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <MapPin className="w-3.5 h-3.5 text-indigo-400" /> Address
            </div>
            <input placeholder="e.g. 서울시 강남구 테헤란로 123" value={vAddress} onChange={e => setVAddress(e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 outline-none transition-all" />
            {vErr && <p className="text-xs text-red-500 font-medium">❌ {vErr}</p>}
            <button onClick={handleAddVendor}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-bold py-2.5 rounded-xl shadow-md shadow-indigo-500/20 hover:from-indigo-700 hover:to-purple-700 transition-all active:scale-[0.98]">
              {editVendorId ? 'Update' : 'Register'} Vendor
            </button>
          </div>
        )}

        <div className="overflow-auto flex-1 bg-white max-h-[600px]">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] text-slate-500 bg-slate-50/80 uppercase border-b border-slate-200 sticky top-0">
              <tr>
                <th className="px-5 py-3.5 font-semibold tracking-wider">Code</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">Name</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">Contact</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">Phone</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider">Address</th>
                <th className="px-5 py-3.5 font-semibold tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vendors.map((vendor) => (
                <tr key={vendor.id} className="hover:bg-indigo-50/40 transition-colors group">
                  <td className="px-5 py-3 font-bold text-indigo-600 font-mono">{vendor.code}</td>
                  <td className="px-5 py-3 font-medium text-slate-700">{vendor.name}</td>
                  <td className="px-5 py-3 text-slate-500 text-xs">{vendor.contact || '-'}</td>
                  <td className="px-5 py-3 text-slate-500 text-xs">{vendor.phone || '-'}</td>
                  <td className="px-5 py-3 text-slate-500 text-xs max-w-[150px] truncate" title={vendor.address || ''}>
                    {vendor.address ? (
                      <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />{vendor.address}</span>
                    ) : '-'}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button onClick={() => handleEditClick(vendor)}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100">
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {vendors.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-slate-400">No vendors found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
