import type { OrderCreate } from '../api/posApi';

const DB_NAME = 'restopos_offline_pos';
const STORE_NAME = 'queued_orders';

export interface QueuedOrder {
    id: string;
    payload: OrderCreate;
    createdAt: number;
}

const openDb = (): Promise<IDBDatabase> =>
    new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
            if (!req.result.objectStoreNames.contains(STORE_NAME)) {
                req.result.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });

export const enqueueOrder = async (payload: OrderCreate): Promise<QueuedOrder> => {
    const entry: QueuedOrder = {
        id: payload.idempotency_key || `offline-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        payload,
        createdAt: Date.now(),
    };
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({ ...entry, payload: { ...payload, idempotency_key: entry.id } });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
    db.close();
    return entry;
};

export const listQueuedOrders = async (): Promise<QueuedOrder[]> => {
    const db = await openDb();
    const rows = await new Promise<QueuedOrder[]>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
    });
    db.close();
    return rows.sort((a, b) => a.createdAt - b.createdAt);
};

export const removeQueuedOrder = async (id: string): Promise<void> => {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
    db.close();
};

export const flushQueuedOrders = async (
    send: (payload: OrderCreate) => Promise<unknown>,
): Promise<number> => {
    const queued = await listQueuedOrders();
    let synced = 0;
    for (const entry of queued) {
        try {
            await send(entry.payload);
            await removeQueuedOrder(entry.id);
            synced += 1;
        } catch (err: unknown) {
            // Stop on network outage (including Axios errors where response is undefined)
            const hasResponse = typeof err === 'object' && err !== null && !!(err as { response?: unknown }).response;
            if (!hasResponse) {
                break;
            }
            // Keep permanently rejected client errors queued for manual review
        }
    }
    return synced;
};
