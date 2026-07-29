// Firebase — Schedules
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './config';
import { ScheduleItem } from '../types';
import { logActivity } from './activity';

const COLLECTION = 'schedules';

function getCollection() {
  if (!db) throw new Error('Firebase não configurado');
  return collection(db, COLLECTION);
}

export async function createScheduleItem(
  data: Omit<ScheduleItem, 'id' | 'createdAt' | 'updatedAt'>,
  memberId?: string,
  memberName?: string
): Promise<string> {
  const col = getCollection();
  const docRef = await addDoc(col, {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logActivity({ action: 'create', collection: COLLECTION, documentId: docRef.id, documentTitle: data.title, memberId, memberName });
  return docRef.id;
}

export function subscribeToSchedules(
  callback: (items: ScheduleItem[]) => void,
  clientId?: string
): Unsubscribe {
  if (!db) return () => {};
  const col = collection(db, COLLECTION);
  const q = clientId
    ? query(col, where('clientId', '==', clientId))
    : query(col);

  return onSnapshot(q, (snap) => {
    let items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ScheduleItem);
    items.sort((a, b) => a.date.localeCompare(b.date));
    callback(items);
  });
}

export async function updateScheduleItem(
  id: string,
  data: Partial<ScheduleItem>
): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, COLLECTION, id);
  await updateDoc(docRef, { ...data, updatedAt: serverTimestamp() });
}

export async function deleteScheduleItem(id: string): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, COLLECTION, id);
  await updateDoc(docRef, { archived: true, updatedAt: serverTimestamp() });
}
