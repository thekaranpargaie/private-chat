/**
 * storageService — Ephemeral (RAM) and Temporary (IndexedDB 24h TTL) storage.
 *
 * Ephemeral mode:  Messages stored in a plain Map in memory.  Lost on refresh.
 * Temporary mode: Messages stored in IndexedDB with an expiresAt field.
 *                 Expired records are purged on every open and on demand.
 */

import { Message, StorageMode } from '../types/index.ts';

const DB_NAME = 'private_chat_db';
const DB_VERSION = 1;
const STORE_MESSAGES = 'messages';
const TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// ─── Ephemeral (in-memory) ────────────────────────────────────────────────────

const ephemeralStore = new Map<string, Message[]>();

function ephemeralSave(roomId: string, msg: Message): void {
  const msgs = ephemeralStore.get(roomId) ?? [];
  msgs.push(msg);
  ephemeralStore.set(roomId, msgs);
}

function ephemeralGet(roomId: string): Message[] {
  return ephemeralStore.get(roomId) ?? [];
}

function ephemeralClear(roomId: string): void {
  ephemeralStore.delete(roomId);
}

// ─── IndexedDB helpers ────────────────────────────────────────────────────────

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_MESSAGES)) {
        const store = db.createObjectStore(STORE_MESSAGES, { keyPath: 'id' });
        store.createIndex('by_room', 'roomId', { unique: false });
        store.createIndex('by_expiry', 'expiresAt', { unique: false });
      }
    };

    request.onsuccess = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      // Purge expired messages every time the DB is opened
      purgeExpiredInternal(db).catch(() => {/* non-critical */});
      resolve(db);
    };

    request.onerror = () => reject(request.error);
  });

  return dbPromise;
}

function idbTransaction(
  db: IDBDatabase,
  mode: IDBTransactionMode,
): IDBObjectStore {
  return db.transaction(STORE_MESSAGES, mode).objectStore(STORE_MESSAGES);
}

function promisifyRequest<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function purgeExpiredInternal(db: IDBDatabase): Promise<void> {
  const store = idbTransaction(db, 'readwrite');
  const index = store.index('by_expiry');
  const range = IDBKeyRange.upperBound(Date.now());
  const cursor = index.openCursor(range);

  await new Promise<void>((resolve, reject) => {
    cursor.onsuccess = (event) => {
      const c = (event.target as IDBRequest<IDBCursorWithValue | null>).result;
      if (c) {
        c.delete();
        c.continue();
      } else {
        resolve();
      }
    };
    cursor.onerror = () => reject(cursor.error);
  });
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Persist a message according to the current storage mode.
 * Sets expiresAt = now + 24h in both modes for consistency.
 */
export async function saveMessage(
  roomId: string,
  msg: Message,
  mode: StorageMode,
): Promise<void> {
  const stamped: Message = {
    ...msg,
    expiresAt: Date.now() + TTL_MS,
  };

  if (mode === StorageMode.Ephemeral) {
    ephemeralSave(roomId, stamped);
    return;
  }

  const db = await openDB();
  const store = idbTransaction(db, 'readwrite');
  await promisifyRequest(store.put({ ...stamped, roomId }));
}

/**
 * Retrieve all non-expired messages for a room in the current mode.
 */
export async function getMessages(
  roomId: string,
  mode: StorageMode,
): Promise<Message[]> {
  if (mode === StorageMode.Ephemeral) {
    return ephemeralGet(roomId).filter((m) => m.expiresAt > Date.now());
  }

  const db = await openDB();
  const store = idbTransaction(db, 'readonly');
  const index = store.index('by_room');
  const all = await promisifyRequest<(Message & { roomId: string })[]>(
    index.getAll(roomId) as IDBRequest<(Message & { roomId: string })[]>,
  );
  const now = Date.now();
  return all.filter((m) => m.expiresAt > now);
}

/**
 * Delete all messages for a room (used when the room is destroyed).
 */
export async function clearRoom(roomId: string, mode: StorageMode): Promise<void> {
  if (mode === StorageMode.Ephemeral) {
    ephemeralClear(roomId);
    return;
  }

  const db = await openDB();
  const store = idbTransaction(db, 'readwrite');
  const index = store.index('by_room');
  const keys = await promisifyRequest<IDBValidKey[]>(index.getAllKeys(roomId));
  await Promise.all(
    keys.map((k) => promisifyRequest(idbTransaction(db, 'readwrite').delete(k))),
  );
}

/**
 * Manually trigger expired-record purge (run on app startup).
 */
export async function purgeExpired(): Promise<void> {
  const db = await openDB();
  await purgeExpiredInternal(db);
}
