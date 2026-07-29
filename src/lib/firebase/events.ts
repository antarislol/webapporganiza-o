// Firebase CRUD — Events (Weddings, Productions, etc.)
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  getDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './config';
import { Event } from '../types';
import { logActivity } from './activity';

const COLLECTION = 'events';

function getCollection() {
  if (!db) throw new Error('Firebase não configurado');
  return collection(db, COLLECTION);
}

export async function createEvent(
  data: Omit<Event, 'id' | 'createdAt' | 'updatedAt'>,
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
  await logActivity({ action: 'create', collection: COLLECTION, documentId: docRef.id, documentTitle: data.name, memberId, memberName });
  return docRef.id;
}

export async function getEvent(id: string): Promise<Event | null> {
  if (!db) return null;
  const docRef = doc(db, COLLECTION, id);
  const snap = await getDoc(docRef);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Event;
}

export function subscribeToEvents(
  callback: (events: Event[]) => void
): Unsubscribe {
  if (!db) return () => {};
  const col = collection(db, COLLECTION);
  const q = query(col, orderBy('date'));
  return onSnapshot(q, (snap) => {
    const events = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Event).filter(e => !e.archived);
    callback(events);
  });
}

export async function updateEvent(
  id: string,
  data: Partial<Event>,
  memberId?: string,
  memberName?: string
): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, COLLECTION, id);
  await updateDoc(docRef, { ...data, updatedAt: serverTimestamp() });
  await logActivity({ action: 'update', collection: COLLECTION, documentId: id, documentTitle: data.name, memberId, memberName });
}

export async function archiveEvent(id: string): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, COLLECTION, id);
  await updateDoc(docRef, { archived: true, updatedAt: serverTimestamp() });
}
