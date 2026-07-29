// Firebase CRUD — Tasks / Demands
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
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './config';
import { Task, TaskStatus } from '../types';
import { logActivity } from './activity';
import { getTodayISO } from '../utils';

const COLLECTION = 'tasks';

function getCollection() {
  if (!db) throw new Error('Firebase não configurado');
  return collection(db, COLLECTION);
}

// ============================================================
// CREATE
// ============================================================

export async function createTask(
  data: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>,
  memberId?: string,
  memberName?: string
): Promise<string> {
  const col = getCollection();
  const docRef = await addDoc(col, {
    ...data,
    completed: data.status === 'concluido',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    archived: false,
  });
  await logActivity({
    action: 'create',
    collection: COLLECTION,
    documentId: docRef.id,
    documentTitle: data.title,
    memberId,
    memberName,
  });
  return docRef.id;
}

// ============================================================
// READ
// ============================================================

export async function getTask(id: string): Promise<Task | null> {
  if (!db) return null;
  const docRef = doc(db, COLLECTION, id);
  const snap = await getDoc(docRef);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Task;
}

// ============================================================
// REAL-TIME LISTENERS
// ============================================================

export function subscribeToTasks(
  callback: (tasks: Task[]) => void,
  filters?: {
    clientId?: string;
    status?: TaskStatus;
    dueDate?: string;
  }
): Unsubscribe {
  if (!db) return () => {};
  const col = collection(db, COLLECTION);

  let q = query(col, orderBy('dueDate'));

  if (filters?.clientId) {
    q = query(col, where('clientId', '==', filters.clientId));
  }

  return onSnapshot(q, (snap) => {
    let tasks = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Task).filter(t => !t.archived);
    if (filters?.clientId) {
      tasks.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
    }

    if (filters?.status) {
      tasks = tasks.filter((t) => t.status === filters.status);
    }
    if (filters?.dueDate) {
      tasks = tasks.filter((t) => t.dueDate === filters.dueDate);
    }

    callback(tasks);
  });
}

export function subscribeToTodayTasks(
  callback: (tasks: Task[]) => void
): Unsubscribe {
  if (!db) return () => {};
  const col = collection(db, COLLECTION);
  const today = getTodayISO();

  const q = query(
    col,
    where('dueDate', '==', today)
  );

  return onSnapshot(q, (snap) => {
    const tasks = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as Task)
      .filter(t => !t.archived)
      .sort((a, b) => (a.priority === 'alta' ? -1 : 1));
    callback(tasks);
  });
}

export function subscribeToOverdueTasks(
  callback: (tasks: Task[]) => void
): Unsubscribe {
  if (!db) return () => {};
  const col = collection(db, COLLECTION);
  const today = getTodayISO();

  const q = query(
    col,
    where('dueDate', '<', today)
  );

  return onSnapshot(q, (snap) => {
    const tasks = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as Task)
      .filter((t) => !t.archived && t.status !== 'concluido' && t.status !== 'publicado');
    callback(tasks);
  });
}

export function subscribeToAllTasks(
  callback: (tasks: Task[]) => void
): Unsubscribe {
  if (!db) return () => {};
  const col = collection(db, COLLECTION);
  const q = query(col, orderBy('createdAt', 'desc'));

  return onSnapshot(q, (snap) => {
    const tasks = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Task).filter(t => !t.archived);
    callback(tasks);
  });
}

// ============================================================
// UPDATE
// ============================================================

export async function updateTask(
  id: string,
  data: Partial<Task>,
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
    documentTitle: data.title,
    memberId,
    memberName,
  });
}

export async function completeTask(
  id: string,
  note?: string,
  memberId?: string,
  memberName?: string
): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, COLLECTION, id);
  await updateDoc(docRef, {
    status: 'concluido',
    completed: true,
    completedAt: new Date().toISOString(),
    completedBy: memberName || null,
    completionNote: note || null,
    updatedAt: serverTimestamp(),
  });
  await logActivity({
    action: 'complete',
    collection: COLLECTION,
    documentId: id,
    memberId,
    memberName,
  });
}

export async function reopenTask(
  id: string,
  memberId?: string,
  memberName?: string
): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, COLLECTION, id);
  await updateDoc(docRef, {
    status: 'a_fazer',
    completed: false,
    completedAt: null,
    completedBy: null,
    updatedAt: serverTimestamp(),
  });
  await logActivity({
    action: 'reopen',
    collection: COLLECTION,
    documentId: id,
    memberId,
    memberName,
  });
}

export async function updateTaskStatus(
  id: string,
  status: TaskStatus,
  memberId?: string,
  memberName?: string
): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, COLLECTION, id);
  const isCompleted = status === 'concluido';
  await updateDoc(docRef, {
    status,
    completed: isCompleted,
    completedAt: isCompleted ? new Date().toISOString() : null,
    completedBy: isCompleted ? (memberName || null) : null,
    updatedAt: serverTimestamp(),
  });
}

// ============================================================
// ARCHIVE / DELETE
// ============================================================

export async function archiveTask(id: string): Promise<void> {
  if (!db) throw new Error('Firebase não configurado');
  const docRef = doc(db, COLLECTION, id);
  await updateDoc(docRef, {
    archived: true,
    updatedAt: serverTimestamp(),
  });
}
