'use client';

import Link from 'next/link';
import { MapPin, ArrowRightLeft, ShieldAlert, ClipboardEdit } from "lucide-react";

const subMenus = [
  {
    title: '재고 조회',
    subtitle: 'Locations',
    description: '위치별 재고 현황을 검색하고 확인합니다.',
    href: '/inventory/locations',
    icon: MapPin,
    gradient: 'from-indigo-50/80 to-blue-50/50',
    iconBg: 'bg-indigo-100',
    iconColor: 'text-indigo-600',
    borderHover: 'hover:border-indigo-300',
  },
  {
    title: '재고 이동',
    subtitle: 'Transfer',
    description: 'LPN을 다른 로케이션으로 이동합니다.',
    href: '/inventory/transfer',
    icon: ArrowRightLeft,
    gradient: 'from-blue-50/80 to-cyan-50/50',
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-600',
    borderHover: 'hover:border-blue-300',
  },
  {
    title: '상태 변경',
    subtitle: 'Status',
    description: 'LPN의 재고 상태를 변경합니다 (Available / Hold).',
    href: '/inventory/status',
    icon: ShieldAlert,
    gradient: 'from-amber-50/80 to-orange-50/50',
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-600',
    borderHover: 'hover:border-amber-300',
  },
  {
    title: '재고 조정',
    subtitle: 'Adjustment',
    description: 'LPN 수량을 증량, 감량 또는 직접 지정하여 조정합니다.',
    href: '/inventory/adjustment',
    icon: ClipboardEdit,
    gradient: 'from-violet-50/80 to-purple-50/50',
    iconBg: 'bg-violet-100',
    iconColor: 'text-violet-600',
    borderHover: 'hover:border-violet-300',
  },
];

export default function InventoryPage() {
  return (
    <div className="p-4 md:p-8 space-y-6 md:space-y-8 min-h-full bg-gradient-to-br from-slate-50 via-white to-blue-50/30 overflow-y-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">Inventory Management</h1>
        <p className="text-slate-500 mt-1 text-sm">재고 관리 작업을 선택하세요.</p>
      </div>

      {/* Sub Menu Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 max-w-4xl">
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
