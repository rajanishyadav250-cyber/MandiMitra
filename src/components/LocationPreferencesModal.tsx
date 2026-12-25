/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useFarmer } from '../context/FarmerContext.tsx';
import { LocationPreferences, SupportedLanguage } from '../types.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import {
  MapPin,
  Navigation,
  Compass,
  Check,
  X,
  Sliders,
  Shield,
  RefreshCw,
  Search,
  AlertCircle,
  Building2,
} from 'lucide-react';
import {
  reverseGeocodeLocation,
  searchIndiaLocation,
  GeocodeCandidate,
} from '../services/realWorldService.ts';

interface LocationPreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: SupportedLanguage;
  onApplyPreferences: (prefs: LocationPreferences & { lat?: number; lng?: number }) => void;
}

const REGION_PRESETS = [
  {
    name: 'Nelakondapalli & Khammam Mirchi Belt (TS)',
    village: 'Nelakondapalli',
    tehsil: 'Nelakondapalli',
    district: 'Khammam',
    state: 'Telangana',
    pincode: '507160',
    maxDistanceKm: 60,
    lat: 17.1167,
    lng: 79.9833,
  },
  {
    name: 'Khammam e-NAM Chilli & Cotton Hub (TS)',
    village: 'Khammam',
    tehsil: 'Khammam Urban',
    district: 'Khammam',
    state: 'Telangana',
    pincode: '507001',
    maxDistanceKm: 75,
    lat: 17.2473,
    lng: 80.1514,
  },
  {
    name: 'Warangal Enumamula Mega Terminal (TS)',
    village: 'Enumamula',
    tehsil: 'Hanumakonda',
    district: 'Hanumakonda',
    state: 'Telangana',
    pincode: '506002',
    maxDistanceKm: 90,
    lat: 17.9896,
    lng: 79.6194,
  },
  {
    name: 'Suryapet Paddy & Groundnut Hub (TS)',
    village: 'Suryapet',
    tehsil: 'Suryapet',
    district: 'Suryapet',
    state: 'Telangana',
    pincode: '508213',
    maxDistanceKm: 70,
    lat: 17.1415,
    lng: 79.6236,
  },
  {
    name: 'Guntur Spice & Cotton Zone (AP)',
    village: 'Tenali',
    tehsil: 'Tenali',
    district: 'Guntur',
    state: 'Andhra Pradesh',
    pincode: '522201',
    maxDistanceKm: 80,
    lat: 16.3067,
    lng: 80.4365,
  },
  {
    name: 'Nashik Onion & Grape Belt (MH)',
    village: 'Pimpalgaon Baswant',
    tehsil: 'Niphad',
    district: 'Nashik',
    state: 'Maharashtra',
    pincode: '422209',
    maxDistanceKm: 50,
    lat: 20.0059,
    lng: 73.7898,
  },
  {
    name: 'Indore Malwa Soybean Belt (MP)',
    village: 'Sanwer',
    tehsil: 'Sanwer',
    district: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452001',
    maxDistanceKm: 65,
    lat: 22.7196,
    lng: 75.8577,
  },
  {
    name: 'Ludhiana Grain Hub (Punjab)',
    village: 'Samrala',
    tehsil: 'Samrala',
    district: 'Ludhiana',
    state: 'Punjab',
    pincode: '141114',
    maxDistanceKm: 80,
    lat: 30.7046,
    lng: 76.2163,
  },
  {
    name: 'Jaipur Muhana Grain & Spice Hub (RJ)',
    village: 'Muhana Mandi',
    tehsil: 'Sanganer',
    district: 'Jaipur',
    state: 'Rajasthan',
    pincode: '302029',
    maxDistanceKm: 70,
    lat: 26.9124,
    lng: 75.7873,
  },
];

export const LocationPreferencesModal: React.FC<LocationPreferencesModalProps> = ({
  isOpen,
  onClose,
  lang,
  onApplyPreferences,
}) => {
  const { farmer, updateFarmerProfile } = useFarmer();
  const t = TRANSLATIONS[lang];

  const currentPrefs: LocationPreferences = farmer?.locationPreferences || {
    village: farmer?.village || 'Nelakondapalli',
    tehsil: 'Nelakondapalli',
    district: farmer?.district || 'Khammam',
    state: farmer?.state || 'Telangana',
    pincode: '507160',
    maxDistanceKm: 60,
    roadType: 'all',
    preferredMandiType: 'all',
  };

  const [village, setVillage] = useState(currentPrefs.village);
  const [tehsil, setTehsil] = useState(currentPrefs.tehsil || 'Nelakondapalli');
  const [district, setDistrict] = useState(currentPrefs.district);
  const [state, setState] = useState(currentPrefs.state);
  const [pincode, setPincode] = useState(currentPrefs.pincode || '507160');
  const [maxDistanceKm, setMaxDistanceKm] = useState(currentPrefs.maxDistanceKm || 60);
  const [roadType, setRoadType] = useState(currentPrefs.roadType || 'all');
  const [preferredMandiType, setPreferredMandiType] = useState(currentPrefs.preferredMandiType || 'all');
  const [feedbackNotice, setFeedbackNotice] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [gpsMessage, setGpsMessage] = useState<string | null>(null);
  const [searchPlaceQuery, setSearchPlaceQuery] = useState('');
  const [searchCandidates, setSearchCandidates] = useState<GeocodeCandidate[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedLat, setSelectedLat] = useState<number | undefined>(undefined);
  const [selectedLng, setSelectedLng] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (!isOpen) return;
    const prefs = farmer?.locationPreferences;
    setVillage(prefs?.village || farmer?.village || 'Nelakondapalli');
    setTehsil(prefs?.tehsil || 'Nelakondapalli');
    setDistrict(prefs?.district || farmer?.district || 'Khammam');
    setState(prefs?.state || farmer?.state || 'Telangana');
    setPincode(prefs?.pincode || '507160');
    setMaxDistanceKm(prefs?.maxDistanceKm || 60);
    setRoadType(prefs?.roadType || 'all');
    setPreferredMandiType(prefs?.preferredMandiType || 'all');
    setGpsMessage(null);
  }, [isOpen, farmer]);

  if (!isOpen) return null;

  const handleApplyPreset = (preset: typeof REGION_PRESETS[0]) => {
    setVillage(preset.village);
    setTehsil(preset.tehsil);
    setDistrict(preset.district);
    setState(preset.state);
    setPincode(preset.pincode);
    setMaxDistanceKm(preset.maxDistanceKm);
    setSelectedLat(preset.lat);
    setSelectedLng(preset.lng);
    setGpsMessage(`Loaded ${preset.name}`);
    setTimeout(() => setGpsMessage(null), 3000);
  };

  // Real GPS detection with reverse geocoding
  const handleDetectLiveGps = () => {
    setIsDetectingGps(true);
    setGpsMessage(null);

    if (!navigator.geolocation) {
      setGpsMessage('Geolocation not supported by device.');
      setIsDetectingGps(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setSelectedLat(latitude);
        setSelectedLng(longitude);
        try {
          const geo = await reverseGeocodeLocation(latitude, longitude);
          if (geo) {
            const detectedVillage = geo.village || 'Farm Yard';
            const detectedTehsil = geo.tehsil || 'Tehsil';
            const detectedDistrict = geo.district || 'District';
            const detectedState = geo.state || 'India';
            const detectedPincode = geo.pincode || pincode || '507160';

            setVillage(detectedVillage);
            setTehsil(detectedTehsil);
            setDistrict(detectedDistrict);
            setState(detectedState);
            if (detectedPincode) setPincode(detectedPincode);
            setGpsMessage(`✓ Real Location Detected: ${detectedVillage}, ${detectedDistrict} (${detectedState})`);
            setIsDetectingGps(false);
            return;
          }
        } catch {
          // Fallback to coordinates notice below
        }

        setGpsMessage(`✓ Real GPS Coordinates Acquired (${latitude.toFixed(4)}°N, ${longitude.toFixed(4)}°E)`);
        setIsDetectingGps(false);
      },
      (err) => {
        setGpsMessage(`GPS Error: ${err.message}. Please select your district below.`);
        setIsDetectingGps(false);
      },
      { timeout: 7000, enableHighAccuracy: true }
    );
  };

  const applyGeocodeCandidate = (item: GeocodeCandidate) => {
    setSelectedLat(item.lat);
    setSelectedLng(item.lng);
    if (item.village) setVillage(item.village);
    if (item.district) setDistrict(item.district);
    if (item.state) setState(item.state);
    if (item.pincode) setPincode(item.pincode);
    setSearchCandidates([]);
    setSearchPlaceQuery('');
    setGpsMessage(`✓ Selected: ${item.displayName.slice(0, 60)}`);
  };

  const handleSearchIndianPlace = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchPlaceQuery.trim()) return;

    setIsSearching(true);
    setSearchCandidates([]);
    try {
      const list = await searchIndiaLocation(searchPlaceQuery);
      if (list.length > 0) {
        const top = list[0];
        setSelectedLat(top.lat);
        setSelectedLng(top.lng);
        if (top.village) setVillage(top.village);
        if (top.district) setDistrict(top.district);
        if (top.state) setState(top.state);
        if (top.pincode) setPincode(top.pincode);
        setSearchCandidates(list.slice(0, 4));
        setGpsMessage(`✓ Found: ${top.displayName.slice(0, 55)}`);
      } else {
        setGpsMessage(`Location "${searchPlaceQuery}" not found. Try a nearby town or PIN code.`);
      }
    } catch {
      setGpsMessage('Search service unavailable. Please enter details manually.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const updatedPrefs: LocationPreferences = {
      village,
      tehsil,
      district,
      state,
      pincode,
      maxDistanceKm: Number(maxDistanceKm),
      roadType,
      preferredMandiType,
    };

    onApplyPreferences({
      ...updatedPrefs,
      lat: selectedLat,
      lng: selectedLng,
    });
    if (farmer) {
      await updateFarmerProfile({
        village,
        district,
        state,
        locationPreferences: updatedPrefs,
      });
    }

    setFeedbackNotice(true);
    setTimeout(() => {
      setFeedbackNotice(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-xl w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shadow-2xs shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                {lang === 'hi' ? 'वास्तविक स्थान एवं दूरी प्राथमिकता' : 'Real-World Location & Mandi Range'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'hi' ? 'वास्तविक जीपीएस, जिला या पिनकोड द्वारा मंडी दूरी और भाड़ा तय करें' : 'Set your farm location to accurately calculate road freight and best mandis'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-lg cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {feedbackNotice && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{t.locationUpdatedNotice}</span>
          </div>
        )}

        {/* 1. Real GPS Detect & Search Tools */}
        <div className="mt-4 p-4 rounded-xl bg-emerald-50/60 dark:bg-slate-800/80 border border-emerald-200/80 dark:border-slate-700 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <strong className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Navigation className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>{lang === 'hi' ? 'लाइव डिवाइस जीपीएस' : 'Device Real GPS'}</span>
              </strong>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'hi' ? 'अपने फोन का लाइव जीपीएस सेंसर चालू करके सटीक गांव व जिला पाएं' : 'Fetch live sensor coordinates from your device'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleDetectLiveGps}
              disabled={isDetectingGps}
              className="w-full sm:w-auto min-h-11 px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isDetectingGps ? 'animate-spin' : ''}`} />
              <span>{isDetectingGps ? 'Detecting...' : (lang === 'hi' ? 'जीपीएस द्वारा खोजें' : 'Detect Real GPS')}</span>
            </button>
          </div>

          {/* Place Search Input */}
          <form onSubmit={handleSearchIndianPlace} className="pt-2 border-t border-emerald-200/60 dark:border-slate-700 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={lang === 'hi' ? 'शहर, मंडी या पिनकोड खोजें (507160)...' : 'Search City, Mandi, or PIN (507160)...'}
                value={searchPlaceQuery}
                onChange={(e) => setSearchPlaceQuery(e.target.value)}
                className="w-full min-h-11 sm:min-h-9 pl-8 pr-3 py-1.5 text-base sm:text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-emerald-600"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching || !searchPlaceQuery.trim()}
              className="min-h-11 sm:min-h-9 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            >
              {isSearching ? '...' : (lang === 'hi' ? 'खोजें' : 'Search')}
            </button>
          </form>

          {searchCandidates.length > 1 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {searchCandidates.map((cand, idx) => (
                <button
                  key={`${cand.lat}-${cand.lng}-${idx}`}
                  type="button"
                  onClick={() => applyGeocodeCandidate(cand)}
                  className="text-left min-h-10 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-700 hover:border-emerald-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer truncate max-w-full"
                >
                  {cand.village}, {cand.district}, {cand.state}
                </button>
              ))}
            </div>
          )}

          {gpsMessage && (
            <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-white/80 dark:bg-slate-900/80 p-2 rounded-lg border border-emerald-200 dark:border-slate-700">
              {gpsMessage}
            </div>
          )}
        </div>

        {/* 2. Major Agricultural Region Presets */}
        <div className="mt-4">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            {lang === 'hi' ? 'त्वरित प्रमुख कृषि क्षेत्र (Presets):' : 'Major Agricultural Belts in India:'}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {REGION_PRESETS.map((p, idx) => (
              <button
                key={`${p.name}-${idx}`}
                type="button"
                onClick={() => handleApplyPreset(p)}
                className="text-left p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-500 bg-slate-50 dark:bg-slate-800/80 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer text-xs"
              >
                <strong className="block text-slate-900 dark:text-white font-bold truncate">{p.district} ({p.state.slice(0, 2).toUpperCase()})</strong>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">{p.village} · {p.pincode}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 3. Form Inputs */}
        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.village}
              </label>
              <input
                type="text"
                required
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm focus:outline-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.tehsilLabel}
              </label>
              <input
                type="text"
                required
                value={tehsil}
                onChange={(e) => setTehsil(e.target.value)}
                className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm focus:outline-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.district}
              </label>
              <input
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm focus:outline-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.state}
              </label>
              <input
                type="text"
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm focus:outline-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.pincodeLabel}
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm tabular-nums focus:outline-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {lang === 'hi' ? 'अधिकतम परिवहन दायरा' : 'Max Transport Range'} ({maxDistanceKm} km)
              </label>
              <input
                type="range"
                min="10"
                max="250"
                step="5"
                value={maxDistanceKm}
                onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer mt-2"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              {t.close}
            </button>
            <button
              type="submit"
              className="min-h-11 px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              {lang === 'hi' ? 'सहेजें व मंडियां अपडेट करें' : 'Save & Recalculate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
