'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { Settings, TeamMember, CurrentUser } from '@/lib/types';
import { subscribeToSettings, subscribeToTeamMembers, defaultSettings } from '@/lib/firebase/settings';
import { isFirebaseConfigured } from '@/lib/firebase/config';

// ============================================================
// APP CONTEXT
// ============================================================

interface AppContextValue {
  // Firebase
  isConfigured: boolean;

  // Settings
  settings: Settings;
  settingsLoading: boolean;

  // Team
  teamMembers: TeamMember[];
  teamLoading: boolean;

  // Current user (no auth — just member selector)
  currentUser: CurrentUser;
  setCurrentUser: (user: CurrentUser) => void;

  // Dark mode
  darkMode: boolean;
  toggleDarkMode: () => void;

  // PIN access
  pinUnlocked: boolean;
  setPinUnlocked: (v: boolean) => void;

  // Mobile nav
  mobileNavOpen: boolean;
  setMobileNavOpen: (v: boolean) => void;

  // Sidebar collapsed
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [isConfigured] = useState(isFirebaseConfigured());
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [teamLoading, setTeamLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<CurrentUser>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('iem_current_user');
      if (saved) return JSON.parse(saved);
    }
    return {};
  });
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('iem_dark_mode') === 'true';
    }
    return false;
  });
  const [pinUnlocked, setPinUnlocked] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('iem_pin_unlocked') === 'true';
    }
    return false;
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Subscribe to settings
  useEffect(() => {
    if (!isConfigured) {
      setSettingsLoading(false);
      return;
    }
    const unsub = subscribeToSettings((s) => {
      setSettings(s);
      setSettingsLoading(false);
    });
    return unsub;
  }, [isConfigured]);

  // Subscribe to team members
  useEffect(() => {
    if (!isConfigured) {
      setTeamLoading(false);
      return;
    }
    const unsub = subscribeToTeamMembers((members) => {
      setTeamMembers(members);
      setTeamLoading(false);
    });
    return unsub;
  }, [isConfigured]);

  // Persist dark mode
  useEffect(() => {
    localStorage.setItem('iem_dark_mode', String(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Persist current user
  useEffect(() => {
    localStorage.setItem('iem_current_user', JSON.stringify(currentUser));
  }, [currentUser]);

  // Persist PIN state
  useEffect(() => {
    localStorage.setItem('iem_pin_unlocked', String(pinUnlocked));
  }, [pinUnlocked]);

  const toggleDarkMode = useCallback(() => setDarkMode((d) => !d), []);

  const handleSetCurrentUser = useCallback((user: CurrentUser) => {
    setCurrentUser(user);
  }, []);

  const handleSetPinUnlocked = useCallback((v: boolean) => {
    setPinUnlocked(v);
  }, []);

  return (
    <AppContext.Provider
      value={{
        isConfigured,
        settings,
        settingsLoading,
        teamMembers,
        teamLoading,
        currentUser,
        setCurrentUser: handleSetCurrentUser,
        darkMode,
        toggleDarkMode,
        pinUnlocked,
        setPinUnlocked: handleSetPinUnlocked,
        mobileNavOpen,
        setMobileNavOpen,
        sidebarCollapsed,
        setSidebarCollapsed,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
