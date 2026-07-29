// Firebase CRUD — Clients
// IEM Produções Organização

import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './config';
import { Client, ActivityLog } from '../types';
import { logActivity } from './activity';

const COLLECTION = 'clients';

function getCollection() {
  if (!db) throw new Error('Firebase não configurado');
  return collection(db, COLLECTION);
}

// ============================================================
// CREATE
// ============================================================

export async function createClient(
  data: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>,
  memberId?: string,
  memberName?: string
): Promise<string> {
  const col = getCollection();
  const docRef = await addDoc(col, {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    archived: false,
  });
  await logActivity({
    action: 'create',
    collection: COLLECTION,
    documentId: docRef.id,
    documentTitle: data.name,
    memberId,
    memberName,
  });
  return docRef.id;
}

// ============================================================
// READ
// ============================================================

export async function getClient(id: string): Promise<Client | null> {
  if (!db) return null;
  const docRef = doc(db, COLLECTION, id);
  const snap = await getDoc(docRef);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Client;
}

export async function getAllClients(): Promise<Client[]> {
  const col = getCollection();
  const q = query(col, orderBy('name'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Client).filter(c => !c.archived);
}

// ============================================================
// REAL-TIME LISTENERS
// ============================================================

export function subscribeToClients(
  callback: (clients: Client[]) => void,
  includeArchived = false,
  ids?: string[]
): Unsubscribe {
  if (!db) return () => {};
  const col = collection(db, COLLECTION);
  const q = ids
    ? query(col, where('id', 'in', ids))
    : query(col, orderBy('name'));

  return onSnapshot(q, (snap) => {
    let clients = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Client);
    if (!includeArchived) {
      clients = clients.filter(c => !c.archived);
    }
    callback(clients);
  });
}

export function subscribeToClient(
  id: string,
  callback: (client: Client | null) => void
): Unsubscribe {
  if (!db) return () => {};
  const docRef = doc(db, COLLECTION, id);
  return onSnapshot(docRef, (snap) => {
    if (!snap.exists()) {
      callback(null);
    } else {
      callback({ id: snap.id, ...snap.data() } as Client);
    }
  });
}

// ============================================================
// UPDATE
// ============================================================

export async function updateClient(
  id: string,
  data: Partial<Client>,
  memberId?: string,
  memberName?: string
): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, COLLECTION, id);
  await updateDoc(docRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
  await logActivity({
    action: 'update',
    collection: COLLECTION,
    documentId: id,
    documentTitle: data.name,
    memberId,
    memberName,
  });
}

// ============================================================
// ARCHIVE / DELETE
// ============================================================

export async function archiveClient(
  id: string,
  memberId?: string,
  memberName?: string
): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, COLLECTION, id);
  await updateDoc(docRef, {
    archived: true,
    status: 'arquivado',
    updatedAt: serverTimestamp(),
  });
  await logActivity({
    action: 'archive',
    collection: COLLECTION,
    documentId: id,
    memberId,
    memberName,
  });
}

export async function unarchiveClient(id: string): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, COLLECTION, id);
  await updateDoc(docRef, {
    archived: false,
    status: 'ativo',
    updatedAt: serverTimestamp(),
  });
}

// Soft delete — keeps data but marks as deleted
export async function deleteClient(
  id: string,
  memberId?: string,
  memberName?: string
): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, COLLECTION, id);
  await updateDoc(docRef, {
    archived: true,
    deletedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logActivity({
    action: 'delete',
    collection: COLLECTION,
    documentId: id,
    memberId,
    memberName,
  });
}
