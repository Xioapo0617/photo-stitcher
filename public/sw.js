const DB_NAME = 'photo-stitcher-share-db';
const STORE_NAME = 'shared_files';

function openShareDb() {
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

async function saveSharedFiles(files) {
  const db = await openShareDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    for (const file of files) {
      store.add(file);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === 'POST' && url.pathname === '/share-target') {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const candidates = formData.getAll('images');
          const files = [];
          for (const item of candidates) {
            if (item instanceof File && item.size > 0) {
              files.push(item);
            }
          }
          if (files.length === 0) {
            for (const value of formData.values()) {
              if (value instanceof File && value.size > 0) {
                files.push(value);
              }
            }
          }
          if (files.length > 0) {
            await saveSharedFiles(files);
          }
        } catch {
          // Ignore parse errors and still redirect to app
        }
        return Response.redirect('/?from=share', 303);
      })()
    );
  }
});
