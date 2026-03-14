'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  Home, ArrowDownToLine, Package, ArrowUpFromLine, Database,
  ChevronDown, PackagePlus, ArrowRightToLine,
  ShoppingCart, Layers, Box, Truck,
  MapPin, ArrowRightLeft, ShieldAlert, ClipboardEdit,
  Building2, PackageSearch, ClipboardList, PackageCheck, ArchiveRestore,
  History, Menu, X
} from 'lucide-react';

interface SubItem {
  name: string;
  short: string;
  href: string;
  icon: typeof Home;
}

interface NavItem {
  name: string;
  short: string;
  href: string;
  icon: typeof Home;
  children?: SubItem[];
}

const navItems: NavItem[] = [
  { name: 'Dashboard', short: 'Home', href: '/', icon: Home },
  {
    name: 'Master Data', short: 'Master', href: '/master', icon: Database,
    children: [
      { name: '자재 마스터', short: 'Items', href: '/master/items', icon: PackageSearch },
      { name: '벤더 마스터', short: 'Vendors', href: '/master/vendors', icon: Building2 },
      { name: '로케이션', short: 'Locations', href: '/master/locations', icon: MapPin },
    ],
  },
  {
    name: 'Inbound', short: 'Inbound', href: '/inbound', icon: ArrowDownToLine,
    children: [
      { name: '오더 등록', short: 'Orders', href: '/inbound/orders', icon: ClipboardList },
      { name: '입고 확정', short: 'Receive', href: '/inbound/receive', icon: PackageCheck },
      { name: '적치 작업', short: 'Putaway', href: '/inbound/putaway', icon: ArrowRightToLine },
      { name: '입고 현황', short: 'History', href: '/inbound/history', icon: History },
    ],
  },
  {
    name: 'Inventory', short: 'Inventory', href: '/inventory', icon: Package,
    children: [
      { name: '재고 조회', short: 'Locations', href: '/inventory/locations', icon: MapPin },
      { name: '속성 조회', short: 'Attributes', href: '/inventory/attributes', icon: ArchiveRestore },
      { name: '재고 이동', short: 'Transfer', href: '/inventory/transfer', icon: ArrowRightLeft },
      { name: '상태 변경', short: 'Status', href: '/inventory/status', icon: ShieldAlert },
      { name: '재고 조정', short: 'Adjust', href: '/inventory/adjustment', icon: ClipboardEdit },
    ],
  },
  {
    name: 'Outbound', short: 'Outbound', href: '/outbound', icon: ArrowUpFromLine,
    children: [
      { name: '주문 관리', short: 'Orders', href: '/outbound/orders', icon: ShoppingCart },
      { name: '주문 진행 현황', short: 'Status', href: '/outbound/status', icon: ClipboardList },
      { name: '피킹', short: 'Picking', href: '/outbound/picking', icon: Layers },
      { name: '패킹', short: 'Packing', href: '/outbound/packing', icon: Box },
      { name: '출하', short: 'Shipping', href: '/outbound/shipping', icon: Truck },
      { name: '출하 현황', short: 'History', href: '/outbound/history', icon: History },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [expandedMenus, setExpandedMenus] = useState<string[]>(() => {
    // Auto-expand the menu that contains the current path
    return navItems
      .filter(item => item.children && pathname.startsWith(item.href) && pathname !== item.href)
      .map(item => item.name);
  });

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleExpand = (name: string) => {
    setExpandedMenus(prev =>
      prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]
    );
  };

  const isParentActive = (item: NavItem) => pathname.startsWith(item.href);

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden md:flex bg-slate-900 text-white w-64 flex-col h-screen shrink-0">
        <div className="flex h-16 shrink-0 items-center px-6 font-bold text-xl tracking-wider text-blue-400">
          WMS Lite
        </div>
        <div className="flex flex-1 flex-col overflow-y-auto">
          <nav className="flex-1 px-4 py-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              const hasChildren = item.children && item.children.length > 0;
              const isExpanded = expandedMenus.includes(item.name);
              const isChildActive = hasChildren && item.children!.some(c => pathname === c.href);
              const parentHighlight = isActive || isChildActive;

              return (
                <div key={item.name}>
                  {/* Parent item */}
                  <div className="flex items-center">
                    <Link
                      href={item.href}
                      className={`flex items-center gap-x-3 px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 flex-1 ${
                        parentHighlight
                          ? 'bg-blue-600/20 text-blue-400 shadow-sm'
                          : 'hover:bg-slate-800 hover:text-blue-400 text-slate-300'
                      }`}
                    >
                      <Icon className={`h-5 w-5 shrink-0 ${parentHighlight ? 'text-blue-400' : ''}`} />
                      {item.name}
                    </Link>
                    {hasChildren && (
                      <button
                        onClick={() => toggleExpand(item.name)}
                        className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors ml-0.5"
                      >
                        <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                      </button>
                    )}
                  </div>

                  {/* Sub items */}
                  {hasChildren && isExpanded && (
                    <div className="ml-4 mt-1 space-y-0.5 border-l border-slate-700 pl-3">
                      {item.children!.map((child) => {
                        const ChildIcon = child.icon;
                        const isSubActive = pathname === child.href;
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            className={`flex items-center gap-x-2.5 px-2.5 py-2 text-[13px] font-medium rounded-lg transition-all duration-200 ${
                              isSubActive
                                ? 'bg-blue-600/15 text-blue-400'
                                : 'hover:bg-slate-800 hover:text-blue-400 text-slate-400'
                            }`}
                          >
                            <ChildIcon className={`h-4 w-4 shrink-0 ${isSubActive ? 'text-blue-400' : ''}`} />
                            {child.name}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>
        <div className="px-4 py-4 border-t border-slate-800">
          <div className="px-3 py-2 text-xs text-slate-500">
            WMS Lite v1.0
          </div>
        </div>
      </div>

      {/* Mobile Bottom Tab Bar — show top-level items only */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-lg border-t border-slate-200 shadow-[0_-4px_20px_-5px_rgba(0,0,0,0.1)]">
        <nav className="flex items-center justify-around px-2 py-1 safe-area-bottom">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.children && pathname.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl min-w-[60px] transition-all duration-200 ${
                  isActive
                    ? 'text-blue-600'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'text-blue-600' : ''}`} />
                <span className={`text-[10px] font-medium ${isActive ? 'font-bold' : ''}`}>
                  {item.short}
                </span>
                {isActive && (
                  <div className="w-1 h-1 bg-blue-600 rounded-full mt-0.5" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Mobile Top Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-b border-slate-200 shadow-sm">
        <div className="flex items-center justify-between px-4 h-14">
          <span className="font-bold text-lg tracking-wide text-blue-600">WMS Lite</span>
          <button 
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 -mr-2 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Mobile Full Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-[100] flex">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          
          {/* Sliding Drawer */}
          <div className="relative w-4/5 max-w-[320px] h-full bg-slate-900 text-white shadow-2xl flex flex-col animate-[slideInRight_0.3s_ease-out]">
            {/* Drawer Header */}
            <div className="flex h-14 shrink-0 items-center justify-between px-6 border-b border-slate-800">
              <span className="font-bold text-lg tracking-wider text-blue-400">전체 메뉴</span>
              <button 
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 -mr-2 text-slate-400 hover:text-white rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto py-4">
              <nav className="px-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  const hasChildren = item.children && item.children.length > 0;
                  const isExpanded = expandedMenus.includes(item.name);
                  const isChildActive = hasChildren && item.children!.some(c => pathname === c.href);
                  const parentHighlight = isActive || isChildActive;

                  return (
                    <div key={`mobile-${item.name}`}>
                      <div className="flex items-center">
                        <Link
                          href={item.href}
                          onClick={(e) => {
                                if (hasChildren) {
                                    e.preventDefault();
                                    toggleExpand(item.name);
                                } else {
                                    setIsMobileMenuOpen(false);
                                }
                          }}
                          className={`flex items-center gap-x-3 px-3 py-3 text-[15px] font-medium rounded-xl transition-all duration-200 flex-1 ${
                            parentHighlight
                              ? 'bg-blue-600/20 text-blue-400 shadow-sm'
                              : 'hover:bg-slate-800 text-slate-300'
                          }`}
                        >
                          <Icon className={`h-5 w-5 shrink-0 ${parentHighlight ? 'text-blue-400' : ''}`} />
                          {item.name}
                        </Link>
                        {hasChildren && (
                          <button
                            onClick={() => toggleExpand(item.name)}
                            className="p-3 rounded-lg hover:bg-slate-800 text-slate-400 transition-colors"
                          >
                            <ChevronDown className={`h-5 w-5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                          </button>
                        )}
                      </div>

                      {hasChildren && isExpanded && (
                        <div className="ml-5 mt-1 mb-2 border-l border-slate-700 pl-4 py-1 flex flex-col gap-1">
                          {item.children!.map((child) => {
                            const ChildIcon = child.icon;
                            const isSubActive = pathname === child.href;
                            return (
                              <Link
                                key={`mobile-${child.href}`}
                                href={child.href}
                                onClick={() => setIsMobileMenuOpen(false)}
                                className={`flex items-center gap-x-3 px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 ${
                                  isSubActive
                                    ? 'bg-blue-600/15 text-blue-400'
                                    : 'hover:bg-slate-800 text-slate-400'
                                }`}
                              >
                                <ChildIcon className={`h-4 w-4 shrink-0 ${isSubActive ? 'text-blue-400' : ''}`} />
                                {child.name}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>
            </div>
            
            <div className="p-6 border-t border-slate-800">
               <div className="text-xs text-slate-500 font-medium">WMS Lite v1.0 Mobile</div>
            </div>
            
          </div>
        </div>
      )}
    </>
  );
}
