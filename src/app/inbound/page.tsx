'use client';

import Link from 'next/link';
import { ClipboardList, PackageCheck, ArrowRightToLine } from "lucide-react";

const subMenus = [
  {
    title: '오더 등록',
    subtitle: 'Purchase Orders',
    description: '입고 발주서(PO)를 등록하고 관리합니다. Excel 업로드도 지원합니다.',
    href: '/inbound/orders',
    icon: ClipboardList,
    gradient: 'from-indigo-50/80 to-blue-50/50',
    iconBg: 'bg-indigo-100',
    iconColor: 'text-indigo-600',
    borderHover: 'hover:border-indigo-300',
  },
  {
    title: '입고 확정',
    subtitle: 'Receive Confirmation',
    description: 'PO 기반으로 입고를 확정하고 LPN을 생성합니다.',
    href: '/inbound/receive',
    icon: PackageCheck,
    gradient: 'from-blue-50/80 to-cyan-50/50',
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-600',
    borderHover: 'hover:border-blue-300',
  },
  {
    title: '적치 작업',
    subtitle: 'Putaway',
    description: 'RECV-DOCK의 LPN을 확인하고 랙으로 적치합니다.',
    href: '/inbound/putaway',
    icon: ArrowRightToLine,
    gradient: 'from-emerald-50/80 to-teal-50/50',
    iconBg: 'bg-emerald-100',
    iconColor: 'text-emerald-600',
    borderHover: 'hover:border-emerald-300',
  },
];

export default function InboundPage() {
  return (
    <div className="p-4 md:p-8 space-y-6 md:space-y-8 min-h-full bg-gradient-to-br from-slate-50 via-white to-blue-50/30 overflow-y-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">Inbound Operations</h1>
        <p className="text-slate-500 mt-1 text-sm">입고 관련 작업을 선택하세요.</p>
      </div>

      {/* Sub Menu Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 max-w-4xl">
        {subMenus.map((menu) => {
          const Icon = menu.icon;
          return (
            <Link
              key={menu.href}
              href={menu.href}
              className={`group border border-slate-200/80 bg-white/80 backdrop-blur-sm shadow-sm rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-lg ${menu.borderHover} active:scale-[0.98]`}
            >
              <div className={`p-5 bg-gradient-to-r ${menu.gradient} flex items-center gap-3`}>
                <div className={`w-10 h-10 ${menu.iconBg} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                  <Icon className={`w-5 h-5 ${menu.iconColor}`} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-800 text-base">{menu.title}</h2>
                  <p className="text-[11px] text-slate-500">{menu.subtitle}</p>
                </div>
              </div>
              <div className="px-5 py-4">
                <p className="text-sm text-slate-600">{menu.description}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
