// Firebase CRUD — Activity Logs
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './config';
import { ActivityLog } from '../types';

const COLLECTION = 'activityLogs';

export async function logActivity(
  data: Omit<ActivityLog, 'id' | 'timestamp'>
): Promise<void> {
  if (!db) return;
  try {
    const col = collection(db, COLLECTION);
    await addDoc(col, {
      ...data,
      timestamp: serverTimestamp(),
    });
  } catch {
    // Silently fail — logs are not critical
  }
}

export function subscribeToActivityLogs(
  callback: (logs: ActivityLog[]) => void,
  limitCount = 50
): Unsubscribe {
  if (!db) return () => {};
  const col = collection(db, COLLECTION);
  const q = query(col, orderBy('timestamp', 'desc'), limit(limitCount));
  return onSnapshot(q, (snap) => {
    const logs = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ActivityLog);
    callback(logs);
  });
}
