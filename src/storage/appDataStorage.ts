/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Crop, LocationPreferences, Mandi } from '../types.ts';
import { idbGet, idbSet } from './indexedDbStore.ts';

export interface BuyerDemandRecord {
  id: string;
  createdBy?: string;
  cropId: string;
  cropName: string;
  quantityQtl: number;
  maxPricePerKg: number;
  warehouse: string;
  paymentTerm: 'instant_upi' | 'within_24h' | 'enam_escrow';
  status: 'active' | 'closed';
  createdAt: string;
}

export interface SentBuyerOfferRecord {
  lotId: string;
  offeredPricePerKg: number;
  cropName: string;
  farmerName: string;
  sentAt: string;
}

export interface FarmLocationRecord {
  label: string;
  lat: number;
  lng: number;
}

export interface BuyerMarketStoragePayload {
  customCrops: Crop[];
  customMarkets: Mandi[];
  locationPreferences: LocationPreferences | null;
  farmLocation: FarmLocationRecord;
  buyerDemands: BuyerDemandRecord[];
  sentBuyerOffers: SentBuyerOfferRecord[];
  updatedAt?: string;
}

const DEFAULT_BUYER_MARKET_DATA: BuyerMarketStoragePayload = {
  customCrops: [],
  customMarkets: [],
  locationPreferences: null,
  farmLocation: {
    label: 'Nelakondapalli, Khammam (Telangana)',
    lat: 17.1167,
    lng: 79.9833,
  },
  buyerDemands: [],
  sentBuyerOffers: [],
};

const isLegacyBareillySeed = (data: BuyerMarketStoragePayload | undefined): boolean => {
  if (!data) return false;
  const label = (data.farmLocation?.label || '').toLowerCase();
  const district = (data.locationPreferences?.district || '').toLowerCase();
  return label.includes('bareilly') || label.includes('fatehganj') || district === 'bareilly';
};

export const appDataStorage = {
  async loadBuyerMarketData(): Promise<BuyerMarketStoragePayload> {
    if (typeof navigator === 'undefined' || navigator.onLine) {
      try {
        const res = await fetch('/api/storage/buyer_market_data', {
          method: 'GET',
          cache: 'no-store',
          headers: { Accept: 'application/json' },
        });
        if (res.ok) {
          const remote = (await res.json()) as BuyerMarketStoragePayload;
          const merged = isLegacyBareillySeed(remote)
            ? DEFAULT_BUYER_MARKET_DATA
            : { ...DEFAULT_BUYER_MARKET_DATA, ...remote };
          await idbSet('buyer_market_data', merged);
          return merged;
        }
      } catch (err) {
        console.warn('[Online Storage] Could not reach buyer_market_data endpoint:', err);
      }
    }

    const local = await idbGet<BuyerMarketStoragePayload>('buyer_market_data');
    if (local && !isLegacyBareillySeed(local)) {
      return { ...DEFAULT_BUYER_MARKET_DATA, ...local };
    }
    return DEFAULT_BUYER_MARKET_DATA;
  },

  async saveBuyerMarketData(patch: Partial<BuyerMarketStoragePayload>): Promise<BuyerMarketStoragePayload> {
    const current = await this.loadBuyerMarketData();
    const next: BuyerMarketStoragePayload = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    await idbSet('buyer_market_data', next);
    if (typeof navigator === 'undefined' || navigator.onLine) {
      try {
        const res = await fetch('/api/storage/buyer_market_data', {
          method: 'PUT',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(next),
        });
        if (!res.ok) {
          console.warn(`[Online Storage] buyer_market_data save returned HTTP ${res.status}`);
        }
      } catch (err) {
        console.warn('[Online Storage] Failed to sync buyer_market_data to server:', err);
      }
    }
    return next;
  },

  async exportFullBackup(): Promise<any> {
    const res = await fetch('/api/storage/snapshot', { method: 'GET', cache: 'no-store' });
    if (!res.ok) {
      throw new Error('Failed to export storage snapshot');
    }
    return res.json();
  },

  async importFullBackup(snapshot: any): Promise<any> {
    const res = await fetch('/api/storage/restore', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(snapshot),
    });
    if (!res.ok) {
      throw new Error('Failed to restore backup file');
    }
    const restored = await res.json();
    if (restored.farmers) await idbSet('farmers', restored.farmers);
    if (restored.dispatches) await idbSet('dispatches', restored.dispatches);
    if (restored.comparisons) await idbSet('comparisons', restored.comparisons);
    if (restored.prebookings) await idbSet('prebookings', restored.prebookings);
    if (restored.priceAlerts) await idbSet('price_alerts', restored.priceAlerts);
    if (restored.finance) await idbSet('finance', restored.finance);
    if (restored.buyerMarketData) await idbSet('buyer_market_data', restored.buyerMarketData);
    return restored;
  },
};
