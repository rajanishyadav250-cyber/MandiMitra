import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const STORAGE_DIR = path.resolve(__dirname, '..', 'storage');

export type StorageCollectionName =
  | 'farmers'
  | 'dispatches'
  | 'comparisons'
  | 'prebookings'
  | 'price_alerts'
  | 'finance'
  | 'buyer_market_data';

const COLLECTION_FILES: Record<StorageCollectionName, string> = {
  farmers: 'farmers.json',
  dispatches: 'dispatches.json',
  comparisons: 'comparisons.json',
  prebookings: 'prebookings.json',
  price_alerts: 'price_alerts.json',
  finance: 'finance.json',
  buyer_market_data: 'buyer_market_data.json',
};

const DEFAULT_PAYLOADS: Record<StorageCollectionName, any> = {
  farmers: { version: '1.0.0', updatedAt: new Date().toISOString(), activeFarmerId: null, profiles: [] },
  dispatches: { version: '1.0.0', updatedAt: new Date().toISOString(), records: [] },
  comparisons: { version: '1.0.0', updatedAt: new Date().toISOString(), records: [] },
  prebookings: { version: '1.0.0', updatedAt: new Date().toISOString(), contracts: [] },
  price_alerts: { version: '1.0.0', updatedAt: new Date().toISOString(), alerts: [] },
  finance: { version: '1.0.0', updatedAt: new Date().toISOString(), balance: 0, bankAccounts: [], transactions: [] },
  buyer_market_data: {
    version: '1.0.0',
    updatedAt: new Date().toISOString(),
    customCrops: [],
    customMarkets: [],
    locationPreferences: null,
    farmLocation: { label: 'Nelakondapalli, Khammam (Telangana)', lat: 17.1167, lng: 79.9833 },
    buyerDemands: [],
    sentBuyerOffers: [],
  },
};

// Serialize writes per file to avoid partial/race writes
const writeQueues = new Map<StorageCollectionName, Promise<void>>();

async function ensureStorageDir(): Promise<void> {
  await fs.mkdir(STORAGE_DIR, { recursive: true });
}

export async function readStorageCollection<T = any>(collection: StorageCollectionName): Promise<T> {
  await ensureStorageDir();
  const filePath = path.join(STORAGE_DIR, COLLECTION_FILES[collection]);
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed as T;
  } catch (err: any) {
    if (err?.code === 'ENOENT') {
      const seed = DEFAULT_PAYLOADS[collection];
      await writeStorageCollection(collection, seed);
      return seed as T;
    }
    throw err;
  }
}

export async function writeStorageCollection<T = any>(collection: StorageCollectionName, payload: T): Promise<T> {
  await ensureStorageDir();
  const filePath = path.join(STORAGE_DIR, COLLECTION_FILES[collection]);
  const tmpPath = `${filePath}.${Date.now()}.tmp`;

  const enriched = {
    ...(typeof payload === 'object' && payload !== null ? payload : { data: payload }),
    version: '1.0.0',
    updatedAt: new Date().toISOString(),
  };

  const prevQueue = writeQueues.get(collection) || Promise.resolve();
  const nextWrite = prevQueue
    .catch(() => {})
    .then(async () => {
      await fs.writeFile(tmpPath, JSON.stringify(enriched, null, 2), 'utf-8');
      await fs.rename(tmpPath, filePath);
    });

  writeQueues.set(collection, nextWrite);
  await nextWrite;
  return enriched as T;
}

export async function readFullStorageSnapshot() {
  const [farmers, dispatches, comparisons, prebookings, priceAlerts, finance, buyerMarketData] = await Promise.all([
    readStorageCollection('farmers'),
    readStorageCollection('dispatches'),
    readStorageCollection('comparisons'),
    readStorageCollection('prebookings'),
    readStorageCollection('price_alerts'),
    readStorageCollection('finance'),
    readStorageCollection('buyer_market_data'),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    farmers,
    dispatches,
    comparisons,
    prebookings,
    priceAlerts,
    finance,
    buyerMarketData,
  };
}

export async function restoreFullStorageSnapshot(snapshot: any) {
  if (!snapshot || typeof snapshot !== 'object') {
    throw new Error('Invalid backup payload');
  }

  const ops: Promise<any>[] = [];
  if (snapshot.farmers && typeof snapshot.farmers === 'object') {
    ops.push(writeStorageCollection('farmers', snapshot.farmers));
  }
  if (snapshot.dispatches && typeof snapshot.dispatches === 'object') {
    ops.push(writeStorageCollection('dispatches', snapshot.dispatches));
  }
  if (snapshot.comparisons && typeof snapshot.comparisons === 'object') {
    ops.push(writeStorageCollection('comparisons', snapshot.comparisons));
  }
  if (snapshot.prebookings && typeof snapshot.prebookings === 'object') {
    ops.push(writeStorageCollection('prebookings', snapshot.prebookings));
  }
  if (snapshot.priceAlerts && typeof snapshot.priceAlerts === 'object') {
    ops.push(writeStorageCollection('price_alerts', snapshot.priceAlerts));
  }
  if (snapshot.finance && typeof snapshot.finance === 'object') {
    ops.push(writeStorageCollection('finance', snapshot.finance));
  }
  if (snapshot.buyerMarketData && typeof snapshot.buyerMarketData === 'object') {
    ops.push(writeStorageCollection('buyer_market_data', snapshot.buyerMarketData));
  }

  await Promise.all(ops);
  return readFullStorageSnapshot();
}
