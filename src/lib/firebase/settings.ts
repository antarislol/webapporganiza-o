// Firebase — Settings & Team Members
import {
  collection,
  doc,
  setDoc,
  getDoc,
  onSnapshot,
  addDoc,
  updateDoc,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './config';
import { Settings, TeamMember } from '../types';

const SETTINGS_DOC = 'settings/global';
const TEAM_COLLECTION = 'teamMembers';

// ============================================================
// SETTINGS
// ============================================================

export const defaultSettings: Settings = {
  agencyName: 'IM Produções',
  primaryColor: '#f97316',
  accentColor: '#ea580c',
  currency: 'BRL',
  timezone: 'America/Sao_Paulo',
  dateFormat: 'DD/MM/YYYY',
  pinEnabled: false,
  pin: undefined,
  memberSelectorEnabled: true,
  taskLeadTimes: {
    arte_estatica: 2,
    carrossel: 2,
    reels: 3,
    captacao: 3,
    story: 1,
    video: 5,
  },
  updatedAt: new Date().toISOString(),
};

export async function getSettings(): Promise<Settings> {
  if (!db) return defaultSettings;
  const docRef = doc(db, 'settings', 'global');
  const snap = await getDoc(docRef);
  if (!snap.exists()) return defaultSettings;
  return { ...defaultSettings, ...snap.data() } as Settings;
}

export async function saveSettings(data: Partial<Settings>): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, 'settings', 'global');
  await setDoc(docRef, { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

export function subscribeToSettings(
  callback: (settings: Settings) => void
): Unsubscribe {
  if (!db) return () => {};
  const docRef = doc(db, 'settings', 'global');
  return onSnapshot(docRef, (snap) => {
    if (!snap.exists()) {
      callback(defaultSettings);
    } else {
      callback({ ...defaultSettings, ...snap.data() } as Settings);
    }
  });
}

// ============================================================
// TEAM MEMBERS
// ============================================================

export async function createTeamMember(
  data: Omit<TeamMember, 'id' | 'createdAt'>
): Promise<string> {
  if (!db) throw new Error('Firebase não configurado');
  const col = collection(db, TEAM_COLLECTION);
  const docRef = await addDoc(col, {
    ...data,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export function subscribeToTeamMembers(
  callback: (members: TeamMember[]) => void
): Unsubscribe {
  if (!db) return () => {};
  const col = collection(db, TEAM_COLLECTION);
  return onSnapshot(col, (snap) => {
    const members = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as TeamMember)
      .filter((m) => m.active !== false);
    callback(members);
  });
}

export async function updateTeamMember(
  id: string,
  data: Partial<TeamMember>
): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, TEAM_COLLECTION, id);
  await updateDoc(docRef, data);
}

export async function deleteTeamMember(id: string): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, TEAM_COLLECTION, id);
  await updateDoc(docRef, { active: false });
}
