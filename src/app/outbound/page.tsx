'use client';

import Link from 'next/link';
import { ShoppingCart, Layers, Box, Truck } from "lucide-react";

const subMenus = [
  {
    title: '주문 관리',
    subtitle: 'Orders',
    description: '주문을 등록하고 Wave를 실행합니다.',
    href: '/outbound/orders',
    icon: ShoppingCart,
    gradient: 'from-indigo-50/80 to-blue-50/50',
    iconBg: 'bg-indigo-100',
    iconColor: 'text-indigo-600',
    borderHover: 'hover:border-indigo-300',
  },
  {
    title: '피킹',
    subtitle: 'Picking',
    description: '할당된 피킹 작업을 확인하고 수행합니다.',
    href: '/outbound/picking',
    icon: Layers,
    gradient: 'from-amber-50/80 to-orange-50/50',
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-600',
    borderHover: 'hover:border-amber-300',
  },
  {
    title: '패킹',
    subtitle: 'Packing',
    description: '피킹된 LPN을 스캔하고 출하 컨테이너를 생성합니다.',
    href: '/outbound/packing',
    icon: Box,
    gradient: 'from-orange-50/80 to-red-50/30',
    iconBg: 'bg-orange-100',
    iconColor: 'text-orange-600',
    borderHover: 'hover:border-orange-300',
  },
  {
    title: '출하',
    subtitle: 'Shipping',
    description: '출하 가능한 주문을 확인하고 출하합니다.',
    href: '/outbound/shipping',
    icon: Truck,
    gradient: 'from-emerald-50/80 to-teal-50/50',
    iconBg: 'bg-emerald-100',
    iconColor: 'text-emerald-600',
    borderHover: 'hover:border-emerald-300',
  },
];

export default function OutboundPage() {
  return (
    <div className="p-4 md:p-8 space-y-6 md:space-y-8 min-h-full bg-gradient-to-br from-slate-50 via-white to-blue-50/30 overflow-y-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">Outbound</h1>
        <p className="text-slate-500 mt-1 text-sm">출하 관련 작업을 선택하세요. Orders → Wave → Pick → Ship</p>
      </div>

      {/* Sub Menu Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6 max-w-4xl">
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
