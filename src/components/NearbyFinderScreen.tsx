/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Mandi, SupportedLanguage } from '../types.ts';
import { getMandiName } from '../data/defaultMarkets.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import { useFarmer } from '../context/FarmerContext.tsx';
import {
  fetchNearbyRealMandis,
  fetchRealWeather,
  reverseGeocodeLocation,
  searchIndiaLocation,
  WeatherForecastSummary,
} from '../services/realWorldService.ts';
import { GoogleMandiMap } from './GoogleMandiMap.tsx';
import {
  MapPin,
  Navigation,
  Compass,
  Clock,
  Truck,
  Phone,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  SlidersHorizontal,
  RefreshCw,
  Search,
  Layers,
  Map as MapIcon,
  Radio,
  Share2,
  CloudSun,
  Route,
} from 'lucide-react';

interface NearbyFinderScreenProps {
  markets: Mandi[];
  lang: SupportedLanguage;
  onSelectMandiForComparison: (mandiId: string) => void;
  onOpenBuyers: (mandiId: string) => void;
}

interface RealLocationDetails {
  lat: number;
  lng: number;
  displayName: string;
  village?: string;
  district?: string;
  state?: string;
  pincode?: string;
  isGps: boolean;
  accuracyMeters?: number;
}

// Major Agricultural Belts in India for 1-click real-world location positioning
const INDIAN_AGRI_HUBS = [
  {
    name: 'Nelakondapalli & Khammam Belt (TS)',
    village: 'Nelakondapalli',
    district: 'Khammam',
    state: 'Telangana',
    lat: 17.1167,
    lng: 79.9833,
    pincode: '507160',
  },
  {
    name: 'Khammam e-NAM Yard (Telangana)',
    village: 'Khammam',
    district: 'Khammam',
    state: 'Telangana',
    lat: 17.2473,
    lng: 80.1514,
    pincode: '507001',
  },
  {
    name: 'Warangal Enumamula Mega AMC (TS)',
    village: 'Enumamula',
    district: 'Hanumakonda',
    state: 'Telangana',
    lat: 17.9896,
    lng: 79.6194,
    pincode: '506002',
  },
  {
    name: 'Nashik Onion & Grape Belt (MH)',
    village: 'Pimpalgaon Baswant',
    district: 'Nashik',
    state: 'Maharashtra',
    lat: 20.0059,
    lng: 73.7898,
    pincode: '422209',
  },
  {
    name: 'Indore Malwa Soybean Hub (MP)',
    village: 'Sanwer',
    district: 'Indore',
    state: 'Madhya Pradesh',
    lat: 22.7196,
    lng: 75.8577,
    pincode: '452001',
  },
  {
    name: 'Khanna Grain Terminal (Punjab)',
    village: 'Samrala',
    district: 'Ludhiana',
    state: 'Punjab',
    lat: 30.7046,
    lng: 76.2163,
    pincode: '141401',
  },
  {
    name: 'Guntur Chilli & Cotton (AP)',
    village: 'Tenali',
    district: 'Guntur',
    state: 'Andhra Pradesh',
    lat: 16.3067,
    lng: 80.4365,
    pincode: '522201',
  },
  {
    name: 'Jaipur Grain & Oilseeds (Rajasthan)',
    village: 'Muhana Mandi',
    district: 'Jaipur',
    state: 'Rajasthan',
    lat: 26.9124,
    lng: 75.7873,
    pincode: '302029',
  },
];

// Haversine formula to compute road distance in km between two lat/lng points
function calculateHaversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  // Indian highway & rural road curvature factor ~1.18
  return Math.round(R * c * 1.18);
}

export const NearbyFinderScreen: React.FC<NearbyFinderScreenProps> = ({
  markets,
  lang,
  onSelectMandiForComparison,
  onOpenBuyers,
}) => {
  const { farmer } = useFarmer();
  const t = TRANSLATIONS[lang];

  // Default fallback farm coordinates (Nelakondapalli, Khammam, Telangana)
  const DEFAULT_FARM_LAT = 17.1167;
  const DEFAULT_FARM_LNG = 79.9833;

  const [locationDetails, setLocationDetails] = useState<RealLocationDetails>(() => ({
    lat: DEFAULT_FARM_LAT,
    lng: DEFAULT_FARM_LNG,
    displayName: farmer?.locationPreferences
      ? `${farmer.locationPreferences.village}, ${farmer.locationPreferences.district}, ${farmer.locationPreferences.state}`
      : 'Nelakondapalli, Khammam, Telangana (PIN: 507160)',
    village: farmer?.locationPreferences?.village || farmer?.village || 'Nelakondapalli',
    district: farmer?.locationPreferences?.district || farmer?.district || 'Khammam',
    state: farmer?.locationPreferences?.state || farmer?.state || 'Telangana',
    pincode: farmer?.locationPreferences?.pincode || '507160',
    isGps: false,
  }));

  const [locationError, setLocationError] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'google_map' | 'radar' | 'osm_map'>('google_map');
  const [selectedRadiusKm, setSelectedRadiusKm] = useState<number>(100);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'highway'>('all');
  const [selectedMandiId, setSelectedMandiId] = useState<string>(markets[0]?.id || 'market1');
  const [customSearchLocation, setCustomSearchLocation] = useState<string>('');
  const [isGeocodingSearch, setIsGeocodingSearch] = useState<boolean>(false);

  // Live backend discovery + OSRM routing + weather state
  const [discoveredMandis, setDiscoveredMandis] = useState<Mandi[]>([]);
  const [routingSource, setRoutingSource] = useState<string>('OSRM Road Network');
  const [discoverySource, setDiscoverySource] = useState<string>('National APMC Registry');
  const [isSyncingNearby, setIsSyncingNearby] = useState<boolean>(false);
  const [weatherSummary, setWeatherSummary] = useState<WeatherForecastSummary | null>(null);

  // Reverse geocoding via server proxy (/api/realworld/reverse-geocode)
  const reverseGeocode = async (lat: number, lng: number, accuracy?: number) => {
    try {
      const geo = await reverseGeocodeLocation(lat, lng);
      if (geo) {
        const village = geo.village || 'Farm Yard';
        const district = geo.district || 'Agri District';
        const state = geo.state || 'India';
        const pincode = geo.pincode || '';

        setLocationDetails({
          lat,
          lng,
          displayName: `${village}, ${district}, ${state} ${pincode ? `(PIN: ${pincode})` : ''}`,
          village,
          district,
          state,
          pincode,
          isGps: true,
          accuracyMeters: accuracy ? Math.round(accuracy) : 12,
        });
        return;
      }
    } catch {
      // Fallback without reverse geocode
    }

    setLocationDetails((prev) => ({
      ...prev,
      lat,
      lng,
      displayName: `Live GPS: ${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`,
      isGps: true,
      accuracyMeters: accuracy ? Math.round(accuracy) : 15,
    }));
  };

  // Trigger real-world GPS detection
  const requestGpsLocation = () => {
    setIsLocating(true);
    setLocationError(null);

    if (!navigator.geolocation) {
      setLocationError(lang === 'hi' ? 'ब्राउज़र में जीपीएस समर्थित नहीं है।' : 'Geolocation not supported by device.');
      setIsLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        await reverseGeocode(latitude, longitude, accuracy);
        setIsLocating(false);
      },
      (err) => {
        console.warn('Geolocation warning:', err.message);
        setLocationError(
          lang === 'hi'
            ? 'जीपीएस अनुमति उपलब्ध नहीं है। पंजीकृत फार्म केंद्र का उपयोग किया जा रहा है।'
            : 'GPS location unavailable. Active farm district coordinates loaded.'
        );
        setIsLocating(false);
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  useEffect(() => {
    let active = true;
    const syncRealWorldData = async () => {
      setIsSyncingNearby(true);
      const [nearbyRes, weatherRes] = await Promise.all([
        fetchNearbyRealMandis({
          lat: locationDetails.lat,
          lng: locationDetails.lng,
          district: locationDetails.district,
          state: locationDetails.state,
          maxDistanceKm: Math.max(selectedRadiusKm, 120),
          basePrice: markets[0]?.pricePerKg || 25,
        }),
        fetchRealWeather(locationDetails.lat, locationDetails.lng),
      ]);
      if (!active) return;
      if (nearbyRes) {
        setDiscoveredMandis(nearbyRes.mandis || []);
        setRoutingSource(nearbyRes.routingSource);
        setDiscoverySource(nearbyRes.discoverySource);
      }
      if (weatherRes) {
        setWeatherSummary(weatherRes);
      }
      setIsSyncingNearby(false);
    };

    syncRealWorldData();
    return () => {
      active = false;
    };
  }, [locationDetails.lat, locationDetails.lng, locationDetails.district, locationDetails.state, selectedRadiusKm]);

  // Search real-world place in India via backend Nominatim proxy
  const handleSearchPlace = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!customSearchLocation.trim()) return;

    setIsGeocodingSearch(true);
    setLocationError(null);

    try {
      // Check preset hubs first
      const foundPreset = INDIAN_AGRI_HUBS.find(
        (h) =>
          h.district.toLowerCase().includes(customSearchLocation.toLowerCase()) ||
          h.name.toLowerCase().includes(customSearchLocation.toLowerCase()) ||
          h.pincode === customSearchLocation.trim()
      );

      if (foundPreset) {
        setLocationDetails({
          lat: foundPreset.lat,
          lng: foundPreset.lng,
          displayName: `${foundPreset.village}, ${foundPreset.district}, ${foundPreset.state} (PIN: ${foundPreset.pincode})`,
          village: foundPreset.village,
          district: foundPreset.district,
          state: foundPreset.state,
          pincode: foundPreset.pincode,
          isGps: false,
        });
        setIsGeocodingSearch(false);
        setCustomSearchLocation('');
        return;
      }

      const list = await searchIndiaLocation(customSearchLocation);
      if (list.length > 0) {
        const top = list[0];
        setLocationDetails({
          lat: top.lat,
          lng: top.lng,
          displayName: top.displayName,
          village: top.village,
          district: top.district,
          state: top.state,
          pincode: top.pincode,
          isGps: false,
        });
        setCustomSearchLocation('');
        setIsGeocodingSearch(false);
        return;
      }

      setLocationError(`Location "${customSearchLocation}" not found. Try entering city name or 6-digit PIN.`);
    } catch {
      setLocationError('Could not connect to geocoding service. Please check network.');
    } finally {
      setIsGeocodingSearch(false);
    }
  };

  // Merge user custom/calculator markets with server-discovered pan-India + OpenStreetMap APMCs & OSRM road distances
  const mandisWithLiveDistance = useMemo(() => {
    const originLat = locationDetails.lat;
    const originLng = locationDetails.lng;

    const mergedById = new Map<string, Mandi>();
    const normalizeName = (s: string) =>
      s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

    discoveredMandis.forEach((m) => {
      if (!m?.id) return;
      mergedById.set(m.id, m);
    });

    markets.forEach((m) => {
      if (!m?.id) return;
      const existingById = mergedById.get(m.id);
      if (existingById) {
        mergedById.set(m.id, {
          ...m,
          distanceKm: existingById.distanceKm,
          lat: existingById.lat ?? m.lat,
          lng: existingById.lng ?? m.lng,
        });
        return;
      }

      const normName = normalizeName(m.name);
      const matchingEntry = Array.from(mergedById.values()).find(
        (existing) => normalizeName(existing.name) === normName
      );
      if (matchingEntry) {
        mergedById.set(matchingEntry.id, {
          ...m,
          id: matchingEntry.id,
          distanceKm: matchingEntry.distanceKm,
          lat: matchingEntry.lat ?? m.lat,
          lng: matchingEntry.lng ?? m.lng,
        });
      } else {
        mergedById.set(m.id, m);
      }
    });

    return Array.from(mergedById.values()).map((m) => {
      const targetLat = m.lat || originLat + (m.distanceKm / 111) * 0.7;
      const targetLng = m.lng || originLng + (m.distanceKm / 111) * 0.7;
      const isDiscovered = discoveredMandis.some((d) => d.id === m.id || d.name.toLowerCase().trim() === m.name.toLowerCase().trim());
      const liveKm = isDiscovered && m.distanceKm > 0
        ? m.distanceKm
        : calculateHaversineDistanceKm(originLat, originLng, targetLat, targetLng);

      return {
        ...m,
        liveDistanceKm: Math.max(1, liveKm),
        targetLat,
        targetLng,
      };
    });
  }, [markets, discoveredMandis, locationDetails]);

  // Filtered and sorted mandis (closest first)
  const filteredMandis = useMemo(() => {
    return mandisWithLiveDistance
      .filter((m) => {
        if (m.liveDistanceKm > selectedRadiusKm) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = m.name.toLowerCase().includes(q) || (m.nameHi && m.nameHi.toLowerCase().includes(q));
          if (!matchName) return false;
        }
        if (statusFilter === 'open' && m.currentStatus !== 'open') return false;
        if (statusFilter === 'highway' && m.roadQuality !== 'national_highway') return false;
        return true;
      })
      .sort((a, b) => a.liveDistanceKm - b.liveDistanceKm);
  }, [mandisWithLiveDistance, selectedRadiusKm, searchQuery, statusFilter]);

  const activeSelectedMandi = useMemo(() => {
    return mandisWithLiveDistance.find((m) => m.id === selectedMandiId) || mandisWithLiveDistance[0];
  }, [mandisWithLiveDistance, selectedMandiId]);

  return (
    <div className="space-y-6">
      {/* 1. Real-World GPS Location Banner & City Picker */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-400 font-bold text-xs uppercase tracking-wider">
              <Compass className="w-4 h-4" />
              <span>{lang === 'hi' ? 'वास्तविक जीपीएस स्थान एवं नजदीकी एपीएमसी मंडी' : 'Real-World GPS & Live Mandi Locator'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
              {lang === 'hi' ? 'आस-पास की पंजीकृत एपीएमसी मंडियां' : 'Nearby APMC Mandi Finder'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
              {lang === 'hi'
                ? 'अपने वास्तविक स्थान या जिले से सभी मंडियों की सटीक दूरी, सड़क मार्ग, गेट कतार और लाइव भाव देखें।'
                : 'Get accurate road distance from your real GPS position or district, live gate wait times, and direct Google Maps directions.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full lg:w-auto">
            <button
              type="button"
              onClick={requestGpsLocation}
              disabled={isLocating}
              className="w-full lg:w-auto min-h-11 sm:min-h-10 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
              <span>
                {isLocating
                  ? lang === 'hi' ? 'जीपीएस स्थान जांच रहा है...' : 'Detecting Real GPS...'
                  : lang === 'hi' ? 'मेरा वास्तविक जीपीएस स्थान लें' : 'Detect My Real GPS'}
              </span>
            </button>
          </div>
        </div>

        {/* Real-World Address Bar */}
        <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start sm:items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
              <MapPin className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 dark:text-white">
                  {lang === 'hi' ? 'वर्तमान वास्तविक स्थान:' : 'Active Real-World Origin:'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  {locationDetails.isGps ? (lang === 'hi' ? 'जीपीएस सक्रिय' : 'Live GPS') : 'District Center'}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 font-medium text-xs mt-0.5">
                {locationDetails.displayName}
                {locationDetails.accuracyMeters && (
                  <span className="text-slate-400 text-[11px] ml-1">
                    (±{locationDetails.accuracyMeters}m accuracy)
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Quick Search Indian City or PIN */}
          <form onSubmit={handleSearchPlace} className="flex items-center gap-1.5 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={lang === 'hi' ? 'शहर, जिला या पिनकोड खोजें...' : 'Search City, District or PIN...'}
                value={customSearchLocation}
                onChange={(e) => setCustomSearchLocation(e.target.value)}
                className="w-full min-h-11 sm:min-h-9 pl-8 pr-3 py-1.5 text-base sm:text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-emerald-600"
              />
            </div>
            <button
              type="submit"
              disabled={isGeocodingSearch || !customSearchLocation.trim()}
              className="min-h-11 sm:min-h-9 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            >
              {isGeocodingSearch ? '...' : (lang === 'hi' ? 'सेट करें' : 'Set')}
            </button>
          </form>
        </div>

        {/* Major Indian Agricultural Hub Presets */}
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 text-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1">
            {lang === 'hi' ? 'प्रमुख मंडी क्षेत्र:' : 'Agri Belts:'}
          </span>
          {INDIAN_AGRI_HUBS.map((hub, idx) => (
            <button
              key={`${hub.name}-${idx}`}
              type="button"
              onClick={() => {
                setLocationDetails({
                  lat: hub.lat,
                  lng: hub.lng,
                  displayName: `${hub.village}, ${hub.district}, ${hub.state} (PIN: ${hub.pincode})`,
                  village: hub.village,
                  district: hub.district,
                  state: hub.state,
                  pincode: hub.pincode,
                  isGps: false,
                });
              }}
              className="min-h-10 sm:min-h-8 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-emerald-500 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-emerald-800 dark:hover:text-emerald-300 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
            >
              {hub.district} ({hub.state.slice(0, 2).toUpperCase()})
            </button>
          ))}
        </div>

        {/* Weather & Routing Intelligence Strip */}
        {(weatherSummary || discoveredMandis.length > 0) && (
          <div className="mt-3 p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/70 flex flex-wrap items-center justify-between gap-2 text-xs">
            {weatherSummary && (
              <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <CloudSun className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="font-bold tabular-nums">{weatherSummary.temperatureC}°C</span>
                <span className="text-slate-600 dark:text-slate-300">
                  {lang === 'hi' ? weatherSummary.conditionHi : weatherSummary.conditionEn} ·{' '}
                  {lang === 'hi' ? weatherSummary.farmerAdvisoryHi : weatherSummary.farmerAdvisoryEn}
                </span>
              </div>
            )}
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 shrink-0">
              <Route className="w-3.5 h-3.5" />
              <span>{isSyncingNearby ? (lang === 'hi' ? 'खोज रहा है...' : 'Updating...') : `${routingSource} · ${discoverySource}`}</span>
            </div>
          </div>
        )}

        {locationError && (
          <div className="mt-2.5 p-2 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{locationError}</span>
          </div>
        )}
      </div>

      {/* 2. Map & Radar View Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Visual Map / Radar Canvas */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setViewMode('google_map')}
                className={`flex items-center gap-1 min-h-10 sm:min-h-8 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  viewMode === 'google_map'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'गूगल मैप' : 'Google Map'}</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('radar')}
                className={`flex items-center gap-1 min-h-10 sm:min-h-8 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  viewMode === 'radar'
                    ? 'bg-white dark:bg-slate-700 text-emerald-900 dark:text-emerald-200 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'रडार' : 'Radar'}</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('osm_map')}
                className={`flex items-center gap-1 min-h-10 sm:min-h-8 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  viewMode === 'osm_map'
                    ? 'bg-white dark:bg-slate-700 text-emerald-900 dark:text-emerald-200 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>OSM</span>
              </button>
            </div>

            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
              {filteredMandis.length} {lang === 'hi' ? 'मंडियां' : 'in range'}
            </span>
          </div>

          {/* View Mode A: Real-World Google Maps Integration */}
          {viewMode === 'google_map' ? (
            <div className="my-3">
              <GoogleMandiMap
                mandis={filteredMandis}
                originLat={locationDetails.lat}
                originLng={locationDetails.lng}
                originName={locationDetails.village || locationDetails.district || 'My Farm'}
                selectedMandiId={selectedMandiId}
                onSelectMandi={(id) => setSelectedMandiId(id)}
                lang={lang}
                className="h-[380px]"
              />
            </div>
          ) : viewMode === 'osm_map' ? (
            <div className="relative w-full aspect-square max-w-sm mx-auto my-4 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-inner bg-slate-100 dark:bg-slate-800">
              <iframe
                title="Real-World OpenStreetMap View"
                width="100%"
                height="100%"
                className="w-full h-full border-0"
                loading="lazy"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${locationDetails.lng - 0.45}%2C${locationDetails.lat - 0.35}%2C${locationDetails.lng + 0.45}%2C${locationDetails.lat + 0.35}&layer=mapnik&marker=${locationDetails.lat}%2C${locationDetails.lng}`}
              />
              <div className="absolute bottom-2 left-2 right-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs p-2 rounded-xl text-[11px] font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between border border-slate-200 dark:border-slate-700 shadow-xs">
                <span>📍 Your Farm Center</span>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&origin=${locationDetails.lat},${locationDetails.lng}&destination=${activeSelectedMandi?.targetLat || DEFAULT_FARM_LAT},${activeSelectedMandi?.targetLng || DEFAULT_FARM_LNG}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
                >
                  <span>Open Directions</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ) : (
            /* View Mode B: Interactive Radar View */
            <div className="relative w-full aspect-square max-w-sm mx-auto my-4 bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden flex items-center justify-center shadow-inner">
              {/* Concentric radar rings */}
              <div className="absolute inset-4 rounded-full border border-emerald-500/20" />
              <div className="absolute inset-12 rounded-full border border-emerald-500/30" />
              <div className="absolute inset-20 rounded-full border border-dashed border-emerald-500/40" />
              <div className="absolute inset-28 rounded-full border border-emerald-500/20" />

              {/* Radar Crosshairs */}
              <div className="absolute inset-x-0 top-1/2 h-px bg-emerald-500/20" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-emerald-500/20" />

              {/* Rotating radar sweep */}
              <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg_at_50%_50%,rgba(16,185,129,0.15)_0deg,transparent_60deg)] animate-spin [animation-duration:6s] pointer-events-none" />

              {/* Center: Farmer's Farm */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-lg shadow-emerald-500/50 ring-4 ring-emerald-500/30">
                  <Navigation className="w-3 h-3 fill-slate-950" />
                </div>
                <span className="mt-1 text-[10px] font-black uppercase tracking-wider text-emerald-300 bg-black/80 px-1.5 py-0.2 rounded border border-emerald-600/60">
                  Your Farm
                </span>
              </div>

              {/* Mandi Pins scattered based on distance */}
              {mandisWithLiveDistance.map((m, idx) => {
                const angles = [45, 135, 220, 310, 85, 175];
                const angleDeg = angles[idx % angles.length];
                const angleRad = (angleDeg * Math.PI) / 180;
                const radiusPx = Math.min(130, Math.max(35, (m.liveDistanceKm / 80) * 120));
                const x = Math.cos(angleRad) * radiusPx;
                const y = Math.sin(angleRad) * radiusPx;

                const isSelected = m.id === selectedMandiId;

                return (
                  <div
                    key={m.id}
                    onClick={() => setSelectedMandiId(m.id)}
                    style={{ transform: `translate(${x}px, ${y}px)` }}
                    className={`absolute z-20 flex flex-col items-center cursor-pointer group transition-transform ${
                      isSelected ? 'scale-115 z-30' : 'hover:scale-110'
                    }`}
                    title={`${m.name}: ${m.liveDistanceKm} km`}
                  >
                    <div
                      className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold whitespace-nowrap shadow-md border ${
                        isSelected
                          ? 'bg-amber-400 text-slate-950 border-amber-300 ring-2 ring-amber-400/50'
                          : 'bg-emerald-950 text-emerald-200 border-emerald-700/80 group-hover:bg-emerald-900'
                      }`}
                    >
                      ₹{m.pricePerKg}/kg · {m.liveDistanceKm}km
                    </div>
                    <div
                      className={`w-3 h-3 rounded-full mt-0.5 ${
                        isSelected ? 'bg-amber-400 ring-4 ring-amber-400/40' : 'bg-emerald-400'
                      }`}
                    />
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>Range: 15 km to 100 km</span>
            <span className="font-medium text-emerald-700 dark:text-emerald-400">Tap pin to view yard details</span>
          </div>
        </div>

        {/* Right Column: Search, Distance Filters & Mandi Cards */}
        <div className="lg:col-span-7 space-y-4">
          {/* Controls: Radius Chips & Search */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Search Bar */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={lang === 'hi' ? 'मंडी का नाम या जिला खोजें...' : 'Search mandi name or district...'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-h-11 sm:min-h-9 pl-9 pr-3 py-2 text-base sm:text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-emerald-600"
                />
              </div>

              {/* Status Filter */}
              <div className="grid grid-cols-3 sm:flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className={`min-h-11 sm:min-h-9 px-2.5 py-1.5 rounded-xl sm:rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    statusFilter === 'all'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('open')}
                  className={`min-h-11 sm:min-h-9 px-2.5 py-1.5 rounded-xl sm:rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    statusFilter === 'open'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Open Now
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('highway')}
                  className={`min-h-11 sm:min-h-9 px-2.5 py-1.5 rounded-xl sm:rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    statusFilter === 'highway'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  NH Route Only
                </button>
              </div>
            </div>

            {/* Radial Distance Filter Pills */}
            <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 overflow-x-auto no-scrollbar pb-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider shrink-0">
                {lang === 'hi' ? 'दूरी दायरा:' : 'Radius:'}
              </span>
              {[25, 50, 75, 100].map((radius) => (
                <button
                  key={radius}
                  type="button"
                  onClick={() => setSelectedRadiusKm(radius)}
                  className={`min-h-10 sm:min-h-8 px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                    selectedRadiusKm === radius
                      ? 'bg-emerald-700 text-white shadow-2xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  &lt; {radius} km
                </button>
              ))}
            </div>
          </div>

          {/* Mandi Cards List */}
          <div className="space-y-3">
            {filteredMandis.length === 0 ? (
              <div className="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center text-xs text-slate-500 dark:text-slate-400">
                <p>
                  {lang === 'hi'
                    ? 'इस दूरी या फ़िल्टर के भीतर कोई मंडी नहीं मिली।'
                    : 'No mandis found within this radius or filter.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('all');
                    setSelectedRadiusKm(100);
                  }}
                  className="mt-2.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  {lang === 'hi' ? 'फ़िल्टर रीसेट करें' : 'Reset Filters'}
                </button>
              </div>
            ) : (
              filteredMandis.map((mandi) => {
                const isSelected = mandi.id === selectedMandiId;
                const mandiDisplayName = getMandiName(mandi, lang);
                const minsPerKm =
                  mandi.roadQuality === 'national_highway'
                    ? 1.25
                    : mandi.roadQuality === 'rural_pakka'
                    ? 2.14
                    : 1.58;
                const estDrivingMins = Math.max(5, Math.round(mandi.liveDistanceKm * minsPerKm));

              return (
                <div
                  key={mandi.id}
                  onClick={() => setSelectedMandiId(mandi.id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-500 dark:border-emerald-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-base font-bold text-slate-900 dark:text-white">
                          {mandiDisplayName}
                        </h4>
                        <span className="text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded">
                          {mandi.mandiTier || 'APMC Yard'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold">
                          <Navigation className="w-3.5 h-3.5" />
                          <span>{mandi.liveDistanceKm} km away</span>
                        </span>
                        <span>·</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>~{estDrivingMins} mins freight drive</span>
                        </span>
                        <span>·</span>
                        <span className="flex items-center gap-1">
                          <Truck className="w-3.5 h-3.5 text-slate-400" />
                          <span className="capitalize">{mandi.roadQuality?.replace('_', ' ') || 'State Highway'}</span>
                        </span>
                      </div>
                    </div>

                    {/* Today Modal Price Badge */}
                    <div className="text-left sm:text-right shrink-0">
                      <span className="text-[10px] text-slate-400 block uppercase font-bold">
                        {lang === 'hi' ? 'आज का मॉडल भाव' : 'Active Modal Rate'}
                      </span>
                      <div className="flex items-center sm:justify-end gap-1.5 mt-0.5">
                        <span className="text-lg font-black text-emerald-800 dark:text-emerald-400 tabular-nums">
                          ₹{mandi.pricePerKg}/kg
                        </span>
                        {mandi.priceTrend === 'rising' && (
                          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-1 py-0.2 rounded flex items-center">
                            +{mandi.trendDiff}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">
                        ₹{Math.round(mandi.pricePerKg * 100).toLocaleString('en-IN')} / quintal
                      </span>
                    </div>
                  </div>

                  {/* Operational Yard Status Pills */}
                  <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950 px-2 py-0.5 rounded-md">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Open (Auction: {mandi.auctionTime || '06:30 AM - 01:00 PM'})</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-md border border-amber-200/80 dark:border-amber-800">
                        <span>Gate Wait: ~{mandi.gateQueueMins || 20} mins</span>
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="grid grid-cols-3 sm:flex items-center gap-2 w-full sm:w-auto">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&origin=${locationDetails.lat},${locationDetails.lng}&destination=${mandi.targetLat || DEFAULT_FARM_LAT},${mandi.targetLng || DEFAULT_FARM_LNG}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-1 min-h-11 sm:min-h-8 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950 hover:bg-emerald-200 dark:hover:bg-emerald-900 rounded-xl sm:rounded-lg transition-colors cursor-pointer border border-emerald-300/60 dark:border-emerald-800"
                        title="Get Turn-by-Turn GPS Directions on Google Maps"
                      >
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate">{lang === 'hi' ? 'रास्ता' : 'Maps'}</span>
                      </a>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenBuyers(mandi.id);
                        }}
                        className="min-h-11 sm:min-h-8 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl sm:rounded-lg transition-colors cursor-pointer"
                      >
                        {mandi.buyers.length} Buyers
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectMandiForComparison(mandi.id);
                        }}
                        className="min-h-11 sm:min-h-8 px-3 py-1.5 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 rounded-xl sm:rounded-lg transition-colors cursor-pointer shadow-2xs"
                      >
                        {lang === 'hi' ? 'चुनें' : 'Select'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
