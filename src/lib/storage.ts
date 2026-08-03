import { Tutorial } from '../types';

const DB_NAME = 'TutorFlowDB';
const STORE_NAME = 'tutorials';
const DB_VERSION = 1;

/**
 * Initializes and opens IndexedDB database
 */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * Save tutorial to IndexedDB (and Firebase if initialized)
 */
export async function saveTutorial(tutorial: Tutorial): Promise<string> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);

    const now = Date.now();
    const updatedTutorial: Tutorial = {
      ...tutorial,
      id: tutorial.id || `tut_${now}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: tutorial.createdAt || now,
      updatedAt: now,
      coverImage: tutorial.coverImage || tutorial.steps[0]?.image || '',
    };

    const request = store.put(updatedTutorial);

    request.onsuccess = () => {
      resolve(updatedTutorial.id);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * Get tutorial by ID
 */
export async function getTutorial(id: string): Promise<Tutorial | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => {
      resolve(request.result || null);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * List all saved tutorials sorted by updatedAt descending
 */
export async function listTutorials(): Promise<Tutorial[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      const list = (request.result as Tutorial[]) || [];
      list.sort((a, b) => b.updatedAt - a.updatedAt);
      resolve(list);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * Delete tutorial by ID
 */
export async function deleteTutorial(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}
