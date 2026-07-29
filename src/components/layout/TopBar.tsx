'use client';

import React, { useState } from 'react';
import { Search, Moon, Sun, Bell, ChevronDown, User, LogOut, Menu } from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { Avatar } from '@/components/ui';

export function TopBar() {
  const { darkMode, toggleDarkMode, currentUser, setCurrentUser, teamMembers, settings } = useApp();
  const [showMemberMenu, setShowMemberMenu] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  const currentMember = teamMembers.find((m) => m.id === currentUser.memberId);

  return (
    <header className="h-16 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 flex items-center px-4 gap-3 sticky top-0 z-20 flex-shrink-0">
      {/* Search */}
      <div className="flex-1 max-w-md relative hidden sm:block">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Buscar clientes, demandas, eventos..."
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-colors"
        />
      </div>

      <div className="flex items-center gap-2 ml-auto">
        {/* Dark mode toggle */}
        <button
          onClick={toggleDarkMode}
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          title={darkMode ? 'Modo claro' : 'Modo escuro'}
        >
          {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        {/* Notifications */}
        <button className="relative p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
          <Bell className="w-5 h-5" />
        </button>

        {/* Member selector */}
        {settings.memberSelectorEnabled && (
          <div className="relative">
            <button
              onClick={() => setShowMemberMenu(!showMemberMenu)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              {currentMember ? (
                <Avatar name={currentMember.name} color={currentMember.color} size="sm" />
              ) : (
                <div className="w-7 h-7 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                  <User className="w-4 h-4 text-gray-400" />
                </div>
              )}
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 hidden sm:block">
                {currentMember?.name || 'Selecionar membro'}
              </span>
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </button>

            {showMemberMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowMemberMenu(false)} />
                <div className="absolute right-0 top-full mt-1 z-50 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-xl min-w-[200px] py-1 overflow-hidden">
                  <p className="px-3 py-2 text-xs font-medium text-gray-400 uppercase tracking-wide">Quem está usando?</p>
                  {teamMembers.map((member) => (
                    <button
                      key={member.id}
                      onClick={() => {
                        setCurrentUser({ memberId: member.id, memberName: member.name });
                        setShowMemberMenu(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left ${currentUser.memberId === member.id ? 'bg-orange-50 dark:bg-orange-900/20' : ''}`}
                    >
                      <Avatar name={member.name} color={member.color} size="sm" />
                      <div>
                        <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{member.name}</p>
                        {member.role && <p className="text-xs text-gray-400">{member.role}</p>}
                      </div>
                      {currentUser.memberId === member.id && (
                        <span className="ml-auto w-2 h-2 rounded-full bg-orange-500" />
                      )}
                    </button>
                  ))}
                  {currentUser.memberId && (
                    <>
                      <div className="border-t border-gray-100 dark:border-gray-800 my-1" />
                      <button
                        onClick={() => {
                          setCurrentUser({});
                          setShowMemberMenu(false);
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left text-gray-500"
                      >
                        <LogOut className="w-4 h-4" />
                        <span className="text-sm">Sair</span>
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
