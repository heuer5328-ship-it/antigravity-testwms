'use client';

import Link from 'next/link';
import { Building2, PackageSearch, MapPin } from "lucide-react";

const subMenus = [
  {
    title: '자재 마스터',
    subtitle: 'Items',
    description: '자재(품목) 정보를 등록하고 관리합니다. 단위(EA/BOX) 설정 포함.',
    href: '/master/items',
    icon: PackageSearch,
    gradient: 'from-emerald-50/80 to-teal-50/50',
    iconBg: 'bg-emerald-100',
    iconColor: 'text-emerald-600',
    borderHover: 'hover:border-emerald-300',
  },
  {
    title: '벤더 마스터',
    subtitle: 'Vendors',
    description: '벤더(공급업체) 정보를 등록하고 관리합니다.',
    href: '/master/vendors',
    icon: Building2,
    gradient: 'from-indigo-50/80 to-purple-50/50',
    iconBg: 'bg-indigo-100',
    iconColor: 'text-indigo-600',
    borderHover: 'hover:border-indigo-300',
  },
  {
    title: '로케이션 마스터',
    subtitle: 'Locations',
    description: '창고 로케이션을 등록하고 관리합니다. (DOCK, RACK, STAGING 등)',
    href: '/master/locations',
    icon: MapPin,
    gradient: 'from-violet-50/80 to-purple-50/50',
    iconBg: 'bg-violet-100',
    iconColor: 'text-violet-600',
    borderHover: 'hover:border-violet-300',
  },
];

export default function MasterDataPage() {
  return (
    <div className="p-4 md:p-8 space-y-6 md:space-y-8 min-h-full bg-gradient-to-br from-slate-50 via-white to-indigo-50/30 overflow-y-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">Master Data Management</h1>
        <p className="text-slate-500 mt-1 text-sm">마스터 데이터 관리 항목을 선택하세요.</p>
      </div>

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
