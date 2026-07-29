'use client';

import React, { ReactNode } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { MobileNav } from '@/components/layout/MobileNav';
import { TopBar } from '@/components/layout/TopBar';
import { useApp } from '@/lib/context/AppContext';
import { isFirebaseConfigured } from '@/lib/firebase/config';
import SetupScreen from '@/components/setup/SetupScreen';
import PinScreen from '@/components/setup/PinScreen';

export default function AppLayout({ children }: { children: ReactNode }) {
  const { settings, pinUnlocked } = useApp();
  const configured = isFirebaseConfigured();

  // Show Firebase setup screen if not configured
  if (!configured) {
    return <SetupScreen />;
  }

  // Show PIN screen if enabled and not unlocked
  if (settings.pinEnabled && !pinUnlocked) {
    return <PinScreen />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-950">
      {/* Sidebar — Desktop */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto pb-20 md:pb-0">
          <div className="max-w-7xl mx-auto p-4 md:p-6">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Nav */}
      <MobileNav />
    </div>
  );
}
