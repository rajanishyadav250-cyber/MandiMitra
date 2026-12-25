/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Mandi } from '../types.ts';

export interface WeatherForecastSummary {
  lat: number;
  lng: number;
  temperatureC: number;
  feelsLikeC: number;
  humidityPercent: number;
  windKmh: number;
  precipitationMm: number;
  rainProbabilityToday: number;
  rainProbabilityTomorrow: number;
  conditionEn: string;
  conditionHi: string;
  spoilageRiskLevel: 'low' | 'moderate' | 'high';
  farmerAdvisoryEn: string;
  farmerAdvisoryHi: string;
  syncedAt: string;
  source: 'Open-Meteo Live' | 'Regional Weather Estimate';
}

export interface RealIfscDetails {
  ifsc: string;
  bankName: string;
  branchName: string;
  address: string;
  city: string;
  district: string;
  state: string;
  upiSupported: boolean;
  impsSupported: boolean;
  rtgsSupported: boolean;
  neftSupported: boolean;
  verifiedLive: boolean;
}

export interface NearbyMandisResult {
  origin: { lat: number; lng: number; district?: string; state?: string };
  routingSource: 'OSRM Road Network' | 'Estimated Highway Distance';
  discoverySource: 'OpenStreetMap APMC + National Registry' | 'National APMC Registry';
  mandis: Mandi[];
  syncedAt: string;
}

export interface GeocodeCandidate {
  lat: number;
  lng: number;
  displayName: string;
  village: string;
  district: string;
  state: string;
  pincode: string;
}

export async function fetchRealWeather(lat: number, lng: number): Promise<WeatherForecastSummary | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(
      `/api/realworld/weather?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
      { signal: controller.signal, cache: 'no-store', headers: { Accept: 'application/json' } }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as WeatherForecastSummary;
  } catch {
    return null;
  }
}

export async function fetchNearbyRealMandis(params: {
  lat: number;
  lng: number;
  district?: string;
  state?: string;
  maxDistanceKm?: number;
  basePrice?: number;
}): Promise<NearbyMandisResult | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const search = new URLSearchParams({
      lat: String(params.lat),
      lng: String(params.lng),
      ...(params.district ? { district: params.district } : {}),
      ...(params.state ? { state: params.state } : {}),
      ...(params.maxDistanceKm ? { maxDistanceKm: String(params.maxDistanceKm) } : {}),
      ...(params.basePrice ? { basePrice: String(params.basePrice) } : {}),
    });
    const res = await fetch(`/api/realworld/nearby-mandis?${search.toString()}`, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as NearbyMandisResult;
  } catch {
    return null;
  }
}

export async function lookupIfscReal(ifscCode: string): Promise<RealIfscDetails> {
  const cleaned = ifscCode.trim().toUpperCase();
  const res = await fetch(`/api/ifsc/${encodeURIComponent(cleaned)}`, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Could not verify IFSC code');
  }
  return data as RealIfscDetails;
}

export async function searchIndiaLocation(queryText: string): Promise<GeocodeCandidate[]> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`/api/realworld/geocode?q=${encodeURIComponent(queryText.trim())}`, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.results) ? (data.results as GeocodeCandidate[]) : [];
  } catch {
    return [];
  }
}

export async function reverseGeocodeLocation(
  lat: number,
  lng: number
): Promise<(GeocodeCandidate & { tehsil?: string }) | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(
      `/api/realworld/reverse-geocode?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
      { signal: controller.signal, cache: 'no-store', headers: { Accept: 'application/json' } }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as GeocodeCandidate & { tehsil?: string };
  } catch {
    return null;
  }
}
