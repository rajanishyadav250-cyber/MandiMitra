/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  BankAccount,
  DispatchRecord,
  FarmerProfile,
  MarketComparisonRecord,
  MoneyTransfer,
  PreBookingContract,
  PriceAlert,
} from '../types.ts';
import { idbGet, idbSet } from './indexedDbStore.ts';

export interface FinanceStoragePayload {
  balance: number;
  bankAccounts: BankAccount[];
  transactions: MoneyTransfer[];
  updatedAt?: string;
}

export interface FarmersStoragePayload {
  activeFarmerId: string | null;
  profiles: FarmerProfile[];
  updatedAt?: string;
}

async function fetchServerCollection<T>(collection: string): Promise<T | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return null;
  }
  try {
    const res = await fetch(`/api/storage/${collection}`, {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch (err) {
    console.warn(`[Online Storage] Failed to fetch ${collection} from server:`, err);
    return null;
  }
}

async function pushServerCollection<T>(collection: string, payload: T): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error(`Internet connection required to sync ${collection} online.`);
  }
  const res = await fetch(`/api/storage/${collection}`, {
    method: 'PUT',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Server rejected ${collection} update (HTTP ${res.status})`);
  }
}

export const farmerStorage = {
  async loadFarmers(): Promise<FarmersStoragePayload | null> {
    const remote = await fetchServerCollection<FarmersStoragePayload>('farmers');
    if (remote && Array.isArray(remote.profiles)) {
      await idbSet('farmers', remote);
      return remote;
    }
    return await idbGet<FarmersStoragePayload>('farmers');
  },

  async saveFarmers(payload: FarmersStoragePayload): Promise<void> {
    const data = { ...payload, updatedAt: new Date().toISOString() };
    await idbSet('farmers', data);
    try {
      await pushServerCollection('farmers', data);
    } catch (err) {
      console.warn('[Online Storage] Could not sync farmers profile to server:', err);
    }
  },

  async loadDispatches(): Promise<DispatchRecord[]> {
    const remote = await fetchServerCollection<{ records: DispatchRecord[] }>('dispatches');
    if (remote && Array.isArray(remote.records)) {
      await idbSet('dispatches', remote);
      return remote.records;
    }
    const local = await idbGet<{ records: DispatchRecord[] }>('dispatches');
    return local?.records || [];
  },

  async saveDispatches(records: DispatchRecord[]): Promise<void> {
    const payload = { records, updatedAt: new Date().toISOString() };
    await idbSet('dispatches', payload);
    try {
      await pushServerCollection('dispatches', payload);
    } catch (err) {
      console.warn('[Online Storage] Could not sync dispatches to server:', err);
    }
  },

  async loadComparisons(): Promise<MarketComparisonRecord[]> {
    const remote = await fetchServerCollection<{ records: MarketComparisonRecord[] }>('comparisons');
    if (remote && Array.isArray(remote.records)) {
      await idbSet('comparisons', remote);
      return remote.records;
    }
    const local = await idbGet<{ records: MarketComparisonRecord[] }>('comparisons');
    return local?.records || [];
  },

  async saveComparisons(records: MarketComparisonRecord[]): Promise<void> {
    const payload = { records, updatedAt: new Date().toISOString() };
    await idbSet('comparisons', payload);
    try {
      await pushServerCollection('comparisons', payload);
    } catch (err) {
      console.warn('[Online Storage] Could not sync comparisons to server:', err);
    }
  },

  async loadPreBookings(): Promise<PreBookingContract[]> {
    const remote = await fetchServerCollection<{ contracts: PreBookingContract[] }>('prebookings');
    if (remote && Array.isArray(remote.contracts)) {
      await idbSet('prebookings', remote);
      return remote.contracts;
    }
    const local = await idbGet<{ contracts: PreBookingContract[] }>('prebookings');
    return local?.contracts || [];
  },

  async savePreBookings(contracts: PreBookingContract[]): Promise<void> {
    const payload = { contracts, updatedAt: new Date().toISOString() };
    await idbSet('prebookings', payload);
    try {
      await pushServerCollection('prebookings', payload);
    } catch (err) {
      console.warn('[Online Storage] Could not sync prebookings to server:', err);
    }
  },

  async loadPriceAlerts(): Promise<PriceAlert[]> {
    const remote = await fetchServerCollection<{ alerts: PriceAlert[] }>('price_alerts');
    if (remote && Array.isArray(remote.alerts)) {
      await idbSet('price_alerts', remote);
      return remote.alerts;
    }
    const local = await idbGet<{ alerts: PriceAlert[] }>('price_alerts');
    return local?.alerts || [];
  },

  async savePriceAlerts(alerts: PriceAlert[]): Promise<void> {
    const payload = { alerts, updatedAt: new Date().toISOString() };
    await idbSet('price_alerts', payload);
    try {
      await pushServerCollection('price_alerts', payload);
    } catch (err) {
      console.warn('[Online Storage] Could not sync price_alerts to server:', err);
    }
  },

  async loadFinance(): Promise<FinanceStoragePayload | null> {
    const remote = await fetchServerCollection<FinanceStoragePayload>('finance');
    if (remote && Array.isArray(remote.bankAccounts)) {
      await idbSet('finance', remote);
      return remote;
    }
    return await idbGet<FinanceStoragePayload>('finance');
  },

  async saveFinance(payload: FinanceStoragePayload): Promise<void> {
    const data = { ...payload, updatedAt: new Date().toISOString() };
    await idbSet('finance', data);
    try {
      await pushServerCollection('finance', data);
    } catch (err) {
      console.warn('[Online Storage] Could not sync finance to server:', err);
    }
  },
};
