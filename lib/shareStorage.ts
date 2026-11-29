const DB_NAME = 'photo-stitcher-share-db';
const STORE_NAME = 'shared_files';

function openShareDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function consumeSharedFiles(): Promise<File[]> {
  if (typeof indexedDB === 'undefined') return [];
  const db = await openShareDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getAllReq = store.getAll();
    getAllReq.onsuccess = () => {
      const result = Array.isArray(getAllReq.result)
        ? (getAllReq.result.filter((f): f is File => f instanceof File))
        : [];
      store.clear();
      resolve(result);
    };
    getAllReq.onerror = () => reject(getAllReq.error);
  });
}
