'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Sun,
  Layers,
  Users,
  Calendar,
  Star,
  DollarSign,
  Settings,
} from 'lucide-react';

const mobileNavItems = [
  { href: '/meu-dia', label: 'Meu Dia', icon: <Sun className="w-5 h-5" /> },
  { href: '/demandas', label: 'Demandas', icon: <Layers className="w-5 h-5" /> },
  { href: '/clientes', label: 'Clientes', icon: <Users className="w-5 h-5" /> },
  { href: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
  { href: '/financeiro', label: 'Financeiro', icon: <DollarSign className="w-5 h-5" /> },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-gray-950 border-t border-gray-800 safe-area-pb">
      <div className="flex items-stretch">
        {mobileNavItems.map((item) => {
          const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`
                flex-1 flex flex-col items-center gap-1 py-3 px-1
                transition-all duration-150
                ${isActive ? 'text-orange-500' : 'text-gray-500 hover:text-gray-300'}
              `}
            >
              {item.icon}
              <span className="text-[10px] font-medium leading-none">{item.label}</span>
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-orange-500 rounded-full" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
