'use client';

import React, { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Sun,
  Layers,
  Users,
  CalendarDays,
  Calendar,
  Star,
  DollarSign,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Flame,
  Film,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  badge?: number;
}

const navItems: NavItem[] = [
  { href: '/dashboard', label: 'Visão Geral', icon: <LayoutDashboard className="w-5 h-5" /> },
  { href: '/meu-dia', label: 'Meu Dia', icon: <Sun className="w-5 h-5" /> },
  { href: '/demandas', label: 'Demandas', icon: <Layers className="w-5 h-5" /> },
  { href: '/clientes', label: 'Clientes', icon: <Users className="w-5 h-5" /> },
  { href: '/cronogramas', label: 'Cronogramas', icon: <CalendarDays className="w-5 h-5" /> },
  { href: '/calendario', label: 'Calendário', icon: <Calendar className="w-5 h-5" /> },
  { href: '/eventos', label: 'Eventos', icon: <Star className="w-5 h-5" /> },
  { href: '/financeiro', label: 'Financeiro', icon: <DollarSign className="w-5 h-5" /> },
  { href: '/relatorios', label: 'Relatórios', icon: <BarChart3 className="w-5 h-5" /> },
  { href: '/configuracoes', label: 'Configurações', icon: <Settings className="w-5 h-5" /> },
];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarCollapsed, setSidebarCollapsed, settings } = useApp();

  return (
    <aside
      className={`
        hidden md:flex flex-col
        bg-gray-950 border-r border-gray-800
        transition-all duration-300 ease-in-out
        ${sidebarCollapsed ? 'w-16' : 'w-60'}
        h-screen sticky top-0 flex-shrink-0 z-30
      `}
    >
      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 py-5 border-b border-gray-800 ${sidebarCollapsed ? 'justify-center' : ''}`}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-gray-900/50">
          <img src="/logo.png" alt="Logo" className="w-6 h-6 object-contain" />
        </div>
        {!sidebarCollapsed && (
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate">{settings.agencyName}</p>
            <p className="text-xs text-gray-500">Organização</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              title={sidebarCollapsed ? item.label : undefined}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-lg
                transition-all duration-150 group relative
                ${isActive
                  ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                }
                ${sidebarCollapsed ? 'justify-center' : ''}
              `}
            >
              <span className="flex-shrink-0">{item.icon}</span>
              {!sidebarCollapsed && (
                <span className="text-sm font-medium truncate">{item.label}</span>
              )}
              {item.badge && item.badge > 0 && !sidebarCollapsed && (
                <span className="ml-auto bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0">
                  {item.badge > 9 ? '9+' : item.badge}
                </span>
              )}
              {/* Tooltip on collapsed */}
              {sidebarCollapsed && (
                <div className="absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-xs rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
                  {item.label}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Collapse Toggle */}
      <div className="border-t border-gray-800 p-2">
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="w-full flex items-center justify-center gap-2 p-2 rounded-lg text-gray-400 hover:bg-gray-800 hover:text-white transition-all"
        >
          {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          {!sidebarCollapsed && <span className="text-xs">Recolher</span>}
        </button>
      </div>
    </aside>
  );
}
