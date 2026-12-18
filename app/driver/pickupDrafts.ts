const storeName = "pickupFields";
let connection: Promise<IDBDatabase> | undefined;

function database() {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("bottle-world-driver-drafts", 1);
      open.onupgradeneeded = () => open.result.createObjectStore(storeName);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        db.onversionchange = () => { db.close(); connection = undefined; };
        db.onclose = () => { connection = undefined; };
        resolve(db);
      };
    }).catch((error) => { connection = undefined; throw error; });
  }
  return connection;
}

export type DraftKey = [truck: string, pickup: string];

async function transaction(mode: IDBTransactionMode, run: (store: IDBObjectStore) => void) {
  const db = await database();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error("Draft transaction aborted"));
    run(tx.objectStore(storeName));
  });
}

export async function readDraft(key: DraftKey) {
  let actual = "";
  let photo: File | undefined;
  await transaction("readonly", store => {
    const countRequest = store.get([...key, "actual"]);
    const photoRequest = store.get([...key, "photo"]);
    countRequest.onsuccess = () => { actual = countRequest.result ?? ""; };
    photoRequest.onsuccess = () => { photo = photoRequest.result; };
  });
  return { actual, photo };
}

export function writeCount(key: DraftKey, value: string) {
  return transaction("readwrite", store => { store.put(value, [...key, "actual"]); });
}

export function writePhoto(key: DraftKey, file: File) {
  return transaction("readwrite", store => { store.put(file, [...key, "photo"]); });
}

export function clearDraft(key: DraftKey) {
  return transaction("readwrite", store => {
    store.delete([...key, "actual"]);
    store.delete([...key, "photo"]);
  });
}
