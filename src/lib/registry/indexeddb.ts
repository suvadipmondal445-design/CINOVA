import { RegistryMetadataSchema, type RegistryMetadata, type RegistryRecord } from "../verification/schemas.js";

/**
 * Browser-local IndexedDB persistence for user-imported authorized registry datasets.
 *
 * Strictly client-side storage (no backend, no remote database). Gracefully falls
 * back to in-memory storage if IndexedDB is blocked or hits a storage quota limit.
 */

const DB_NAME = "cinova_local_registry";
const DB_VERSION = 1;
const STORE_META = "meta";
const STORE_RECORDS = "records";
const META_KEY = "active_dataset";
const WRITE_BATCH_SIZE = 2000;

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined" && indexedDB !== null;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
      if (!db.objectStoreNames.contains(STORE_RECORDS)) {
        db.createObjectStore(STORE_RECORDS, { autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open IndexedDB."));
  });
}

function clearStore(db: IDBDatabase, storeName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const req = tx.objectStore(storeName).clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error(`Failed clearing ${storeName}.`));
  });
}

export async function saveRegistryToIndexedDb(
  metadata: RegistryMetadata,
  records: RegistryRecord[],
): Promise<"indexeddb" | "memory"> {
  if (!hasIndexedDb()) return "memory";

  let db: IDBDatabase | null = null;
  try {
    db = await openDatabase();
    await clearStore(db, STORE_RECORDS);
    await clearStore(db, STORE_META);

    // Write records in chunks to avoid huge single transactions.
    for (let start = 0; start < records.length; start += WRITE_BATCH_SIZE) {
      const chunk = records.slice(start, start + WRITE_BATCH_SIZE);
      await new Promise<void>((resolve, reject) => {
        const tx = db!.transaction(STORE_RECORDS, "readwrite");
        const store = tx.objectStore(STORE_RECORDS);
        for (const rec of chunk) store.add(rec);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("IndexedDB write failed."));
        tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted."));
      });
    }

    const storedMeta: RegistryMetadata = { ...metadata, storageBackend: "indexeddb" };
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_META, "readwrite");
      tx.objectStore(STORE_META).put(storedMeta, META_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("IndexedDB metadata save failed."));
    });
    return "indexeddb";
  } catch (error) {
    console.warn("[registry] IndexedDB unavailable or quota exceeded; keeping dataset in memory only.", error);
    return "memory";
  } finally {
    db?.close();
  }
}

export async function loadRegistryFromIndexedDb(): Promise<{
  metadata: RegistryMetadata;
  records: RegistryRecord[];
} | null> {
  if (!hasIndexedDb()) return null;

  let db: IDBDatabase | null = null;
  try {
    db = await openDatabase();
    const rawMeta = await new Promise<unknown>((resolve, reject) => {
      const tx = db!.transaction(STORE_META, "readonly");
      const req = tx.objectStore(STORE_META).get(META_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("Failed reading dataset metadata."));
    });
    const parsedMeta = RegistryMetadataSchema.safeParse(rawMeta);
    if (!parsedMeta.success) return null;

    const records = await new Promise<RegistryRecord[]>((resolve, reject) => {
      const tx = db!.transaction(STORE_RECORDS, "readonly");
      const req = tx.objectStore(STORE_RECORDS).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? (req.result as RegistryRecord[]) : []);
      req.onerror = () => reject(req.error ?? new Error("Failed reading stored records."));
    });

    if (records.length === 0) return null;
    return { metadata: parsedMeta.data, records };
  } catch (error) {
    console.warn("[registry] Could not load registry dataset from IndexedDB.", error);
    return null;
  } finally {
    db?.close();
  }
}

export async function clearRegistryFromIndexedDb(): Promise<void> {
  if (!hasIndexedDb()) return;
  let db: IDBDatabase | null = null;
  try {
    db = await openDatabase();
    await clearStore(db, STORE_RECORDS);
    await clearStore(db, STORE_META);
  } catch (error) {
    console.warn("[registry] Failed clearing IndexedDB registry.", error);
  } finally {
    db?.close();
  }
}
