// Firebase CRUD — Financial Entries
// IEM Produções Organização

import {
  collection,
  doc,
  addDoc,
  updateDoc,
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
import { FinancialEntry, PaymentStatus } from '../types';
import { logActivity } from './activity';
import { format, addMonths, parseISO } from 'date-fns';

const COLLECTION = 'financialEntries';

function getCollection() {
  if (!db) throw new Error('Firebase não configurado');
  return collection(db, COLLECTION);
}

// ============================================================
// CREATE
// ============================================================

export async function createFinancialEntry(
  data: Omit<FinancialEntry, 'id' | 'createdAt' | 'updatedAt'>,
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
    documentTitle: data.description,
    memberId,
    memberName,
  });
  return docRef.id;
}

// Generate recurring entries for N months
export async function createRecurringEntries(
  base: Omit<FinancialEntry, 'id' | 'createdAt' | 'updatedAt'>,
  months: number
): Promise<void> {
  const col = getCollection();
  const parentRef = await addDoc(col, {
    ...base,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    archived: false,
  });

  const dueDate = parseISO(base.dueDate);
  for (let i = 1; i <= months; i++) {
    const nextDue = addMonths(dueDate, i);
    await addDoc(col, {
      ...base,
      dueDate: format(nextDue, 'yyyy-MM-dd'),
      status: 'previsto',
      paymentDate: null,
      parentId: parentRef.id,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      archived: false,
    });
  }
}

// ============================================================
// REAL-TIME LISTENERS
// ============================================================

export function subscribeToFinancialEntries(
  callback: (entries: FinancialEntry[]) => void,
  filters?: {
    type?: 'receita' | 'despesa';
    month?: string; // 'yyyy-MM'
    status?: PaymentStatus;
    clientId?: string;
  }
): Unsubscribe {
  if (!db) return () => {};
  const col = collection(db, COLLECTION);
  const q = query(col, orderBy('dueDate'));

  return onSnapshot(q, (snap) => {
    let entries = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FinancialEntry).filter(e => !e.archived);

    if (filters?.type) entries = entries.filter((e) => e.type === filters.type);
    if (filters?.status) entries = entries.filter((e) => e.status === filters.status);
    if (filters?.clientId) entries = entries.filter((e) => e.clientId === filters.clientId);
    if (filters?.month) {
      entries = entries.filter((e) => e.dueDate?.startsWith(filters.month!));
    }

    callback(entries);
  });
}

export function subscribeToTodayPayments(
  callback: (entries: FinancialEntry[]) => void
): Unsubscribe {
  if (!db) return () => {};
  const col = collection(db, COLLECTION);
  const today = format(new Date(), 'yyyy-MM-dd');

  const q = query(
    col,
    where('dueDate', '==', today)
  );

  return onSnapshot(q, (snap) => {
    const entries = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FinancialEntry).filter(e => !e.archived);
    callback(entries);
  });
}

// ============================================================
// UPDATE
// ============================================================

export async function updateFinancialEntry(
  id: string,
  data: Partial<FinancialEntry>,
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
    documentTitle: data.description,
    memberId,
    memberName,
  });
}

export async function markAsPaid(
  id: string,
  paymentDate?: string,
  memberId?: string,
  memberName?: string
): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, COLLECTION, id);
  await updateDoc(docRef, {
    status: 'pago',
    paymentDate: paymentDate || format(new Date(), 'yyyy-MM-dd'),
    updatedAt: serverTimestamp(),
  });
  await logActivity({
    action: 'update',
    collection: COLLECTION,
    documentId: id,
    documentTitle: 'Marcado como pago',
    memberId,
    memberName,
  });
}

// ============================================================
// ARCHIVE / DELETE
// ============================================================

export async function archiveFinancialEntry(id: string): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, COLLECTION, id);
  await updateDoc(docRef, {
    archived: true,
    updatedAt: serverTimestamp(),
  });
}
