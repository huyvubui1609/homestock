export interface QueuedMutation {
  id: string;
  household_id: string;
  client_op_id: string;
  type:
    | 'stock_purchase'
    | 'stock_consume'
    | 'stock_open'
    | 'stock_discard'
    | 'stock_adjust'
    | 'stock_undo'
    | 'item_create'
    | 'item_update';
  payload: Record<string, unknown>;
  created_at: string;
  retry_count: number;
}

const DATABASE_NAME = 'homestock_offline_db';
const STORE_NAME = 'pending_mutations';
const DATABASE_VERSION = 1;

export function sortMutationsFIFO(
  mutations: readonly QueuedMutation[],
): QueuedMutation[] {
  return [...mutations].sort((left, right) => {
    const createdComparison = left.created_at.localeCompare(right.created_at);
    return createdComparison !== 0
      ? createdComparison
      : left.id.localeCompare(right.id);
  });
}

export function serializeMutation(mutation: QueuedMutation): string {
  return JSON.stringify(mutation);
}

export function deserializeMutation(value: string): QueuedMutation {
  const parsed = JSON.parse(value) as Partial<QueuedMutation>;
  if (
    !parsed.id ||
    !parsed.household_id ||
    !parsed.client_op_id ||
    !parsed.type ||
    !parsed.payload ||
    !parsed.created_at ||
    typeof parsed.retry_count !== 'number'
  ) {
    throw new Error('Invalid queued mutation');
  }
  return parsed as QueuedMutation;
}

export function incrementQueuedMutationRetry(
  mutation: QueuedMutation,
): QueuedMutation {
  return { ...mutation, retry_count: mutation.retry_count + 1 };
}

export function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (
      typeof window === 'undefined' ||
      !window.indexedDB
    ) {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }

    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, {
          keyPath: 'id',
        });
        store.createIndex('created_at', 'created_at', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Could not open offline database'));
  });
}

export async function enqueueMutation(
  mutation: QueuedMutation,
): Promise<void> {
  const database = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).put(
      JSON.parse(serializeMutation(mutation)) as QueuedMutation,
    );
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('Could not enqueue mutation'));
  }).finally(() => database.close());
}

export async function getPendingMutations(): Promise<QueuedMutation[]> {
  const database = await openOfflineDb();
  const mutations = await new Promise<QueuedMutation[]>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).getAll();
    request.onsuccess = () =>
      resolve(sortMutationsFIFO(request.result as QueuedMutation[]));
    request.onerror = () =>
      reject(request.error ?? new Error('Could not read pending mutations'));
  }).finally(() => database.close());
  return mutations;
}

export async function removeMutation(id: string): Promise<void> {
  const database = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('Could not remove mutation'));
  }).finally(() => database.close());
}

export async function incrementRetryCount(id: string): Promise<void> {
  const database = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);
    request.onsuccess = () => {
      const mutation = request.result as QueuedMutation | undefined;
      if (mutation) {
        store.put(incrementQueuedMutationRetry(mutation));
      }
    };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(
        transaction.error ?? new Error('Could not increment mutation retry count'),
      );
  }).finally(() => database.close());
}

export async function clearPendingMutations(): Promise<void> {
  const database = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).clear();
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(
        transaction.error ?? new Error('Could not clear pending mutations'),
      );
  }).finally(() => database.close());
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.storage?.persist !== 'function'
  ) {
    return false;
  }
  return navigator.storage.persist();
}
