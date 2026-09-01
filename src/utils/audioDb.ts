/**
 * IndexedDB Persistence Layer for Parent Voice Recordings
 * Allows Blobs and AudioRecordings to persist indefinitely across page refreshes,
 * browser closes, and future days without hitting localStorage size quotas.
 */

const DB_NAME = 'BabbleBuddyAudioDB';
const DB_VERSION = 1;
const STORE_NAME = 'parent_recordings';

export interface StoredAudioEntry {
  key: string;
  blob: Blob;
  mimeType: string;
  timestamp: number;
}

class AudioDatabase {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private getDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      if (typeof window === 'undefined' || !window.indexedDB) {
        reject(new Error('IndexedDB is not supported in this browser environment.'));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = (err) => {
        console.error('Failed to open IndexedDB:', err);
        reject(request.error);
      };
    });

    return this.dbPromise;
  }

  /**
   * Save or update an audio recording in IndexedDB
   */
  public async saveAudio(
    key: string,
    blob: Blob,
    mimeType: string,
    timestamp: number = Date.now()
  ): Promise<void> {
    try {
      const db = await this.getDB();
      return new Promise<void>((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);

        const entry: StoredAudioEntry = {
          key,
          blob,
          mimeType,
          timestamp,
        };

        const request = store.put(entry);
        request.onsuccess = () => resolve();
        request.onerror = () => {
          console.error(`Failed to save audio for ${key} in IndexedDB:`, request.error);
          reject(request.error);
        };
      });
    } catch (err) {
      console.warn('AudioDatabase saveAudio error:', err);
    }
  }

  /**
   * Load all saved audio recordings from IndexedDB
   */
  public async loadAllAudio(): Promise<StoredAudioEntry[]> {
    try {
      const db = await this.getDB();
      return new Promise<StoredAudioEntry[]>((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
          resolve(request.result || []);
        };

        request.onerror = () => {
          console.error('Failed to retrieve audio from IndexedDB:', request.error);
          reject(request.error);
        };
      });
    } catch (err) {
      console.warn('AudioDatabase loadAllAudio error:', err);
      return [];
    }
  }

  /**
   * Delete an audio recording by key from IndexedDB
   */
  public async deleteAudio(key: string): Promise<void> {
    try {
      const db = await this.getDB();
      return new Promise<void>((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(key);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (err) {
      console.warn('AudioDatabase deleteAudio error:', err);
    }
  }

  /**
   * Clear all audio recordings from IndexedDB
   */
  public async clearAllAudio(): Promise<void> {
    try {
      const db = await this.getDB();
      return new Promise<void>((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.clear();

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (err) {
      console.warn('AudioDatabase clearAllAudio error:', err);
    }
  }
}

export const audioDb = new AudioDatabase();
