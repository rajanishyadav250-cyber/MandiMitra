/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  APIProvider,
  Map as GoogleMapComponent,
  AdvancedMarker,
  InfoWindow,
  useMap,
} from '@vis.gl/react-google-maps';
import { Mandi, SupportedLanguage } from '../types.ts';
import { GOOGLE_MAPS_API_KEY, MAPS_ATTRIBUTION_ID } from '../lib/mapsConfig.ts';
import {
  MapPin,
  Navigation,
  ExternalLink,
  Truck,
  TrendingUp,
  Building2,
  Compass,
  CheckCircle2,
  Clock,
  RotateCcw,
  Layers,
  Sprout,
  ArrowRight,
} from 'lucide-react';

interface GoogleMandiMapProps {
  originLat: number;
  originLng: number;
  originName: string;
  mandis: (Mandi & { liveDistanceKm?: number; targetLat?: number; targetLng?: number })[];
  selectedMandiId?: string;
  onSelectMandi: (mandiId: string) => void;
  lang: SupportedLanguage;
  cropName?: string;
  className?: string;
}

// Sub-component to control map camera when selected mandi changes
const MapCameraSync: React.FC<{
  center: { lat: number; lng: number };
}> = ({ center }) => {
  const map = useMap();

  useEffect(() => {
    if (map && center.lat && center.lng) {
      map.panTo(center);
    }
  }, [map, center.lat, center.lng]);

  return null;
};

export const GoogleMandiMap: React.FC<GoogleMandiMapProps> = ({
  originLat,
  originLng,
  originName,
  mandis,
  selectedMandiId,
  onSelectMandi,
  lang,
  cropName = 'फसल',
  className,
}) => {
  const [activeMandi, setActiveMandi] = useState<(Mandi & { liveDistanceKm?: number; targetLat?: number; targetLng?: number }) | null>(null);
  const [mapType, setMapType] = useState<'roadmap' | 'satellite' | 'hybrid'>('roadmap');
  const [isMapUnavailable, setIsMapUnavailable] = useState<boolean>(!GOOGLE_MAPS_API_KEY);

  useEffect(() => {
    if (!GOOGLE_MAPS_API_KEY) {
      setIsMapUnavailable(true);
      return;
    }
    const handleQuota = () => setIsMapUnavailable(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    const prevAuthFailure = (window as unknown as { gm_authFailure?: () => void }).gm_authFailure;
    (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
      setIsMapUnavailable(true);
      if (typeof prevAuthFailure === 'function') prevAuthFailure();
    };
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuota);
      (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = prevAuthFailure;
    };
  }, []);

  // Sync activeMandi when selectedMandiId prop changes
  useEffect(() => {
    if (selectedMandiId) {
      const found = mandis.find((m) => m.id === selectedMandiId);
      if (found) {
        setActiveMandi(found);
      }
    }
  }, [selectedMandiId, mandis]);

  const defaultCenter = {
    lat: originLat || 17.1167,
    lng: originLng || 79.9833,
  };

  const handleResetToFarm = useCallback(() => {
    setActiveMandi(null);
  }, []);

  if (isMapUnavailable) {
    const focusMandi = activeMandi || mandis[0];
    const centerLat = (focusMandi?.targetLat ?? focusMandi?.lat) || defaultCenter.lat;
    const centerLng = (focusMandi?.targetLng ?? focusMandi?.lng) || defaultCenter.lng;

    return (
      <div className={`relative w-full ${className || 'h-[450px] sm:h-[500px]'} rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg bg-slate-100 dark:bg-slate-900 flex flex-col`}>
        <iframe
          title="OpenStreetMap Live Mandi Locator"
          className="w-full flex-1 border-0"
          loading="lazy"
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${centerLng - 0.35}%2C${centerLat - 0.25}%2C${centerLng + 0.35}%2C${centerLat + 0.25}&layer=mapnik&marker=${centerLat}%2C${centerLng}`}
        />

        <div className="p-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-slate-700 dark:text-slate-200">
              {lang === 'hi' ? '📍 ओपनस्ट्रीटमैप लाइव व्यू — मंडी चुनें:' : '📍 OpenStreetMap Live View — Select Mandi:'}
            </span>
            {focusMandi && (
              <a
                href={`https://www.google.com/maps/dir/?api=1&origin=${originLat},${originLng}&destination=${centerLat},${centerLng}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400 hover:underline shrink-0"
              >
                <span>{lang === 'hi' ? 'रास्ता खोलें' : 'Directions'}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {mandis.slice(0, 8).map((m) => {
              const isSelected = m.id === (focusMandi?.id || selectedMandiId);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setActiveMandi(m);
                    onSelectMandi(m.id);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap border cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {m.name} · ₹{m.pricePerKg}/kg ({m.liveDistanceKm || m.distanceKm} km)
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${className || 'h-[450px] sm:h-[500px]'} rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg bg-slate-100 dark:bg-slate-900`}>
      <APIProvider apiKey={GOOGLE_MAPS_API_KEY} language={lang === 'hi' ? 'hi' : 'en'}>
        <GoogleMapComponent
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={[MAPS_ATTRIBUTION_ID]}
          defaultCenter={defaultCenter}
          defaultZoom={10}
          mapTypeId={mapType}
          gestureHandling="greedy"
          disableDefaultUI={false}
          style={{ width: '100%', height: '100%' }}
        >
          {/* Synchronize camera movement */}
          <MapCameraSync
            center={
              activeMandi && (activeMandi.targetLat ?? activeMandi.lat) && (activeMandi.targetLng ?? activeMandi.lng)
                ? {
                    lat: (activeMandi.targetLat ?? activeMandi.lat)!,
                    lng: (activeMandi.targetLng ?? activeMandi.lng)!,
                  }
                : defaultCenter
            }
          />

          {/* 1. Farmer Farm Origin Pin */}
          <AdvancedMarker
            position={defaultCenter}
            title={originName}
          >
            <div className="flex flex-col items-center cursor-pointer group">
              <div className="bg-emerald-700 text-white px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-md border border-emerald-400/60 whitespace-nowrap flex items-center gap-1">
                <Sprout className="w-3 h-3 text-amber-300" />
                <span>{lang === 'hi' ? 'मेरा खेत' : 'My Farm'}</span>
              </div>
              <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center ring-4 ring-emerald-500/40 shadow-lg mt-0.5">
                <Navigation className="w-3 h-3 fill-white" />
              </div>
            </div>
          </AdvancedMarker>

          {/* 2. All Nearby Mandi Pins */}
          {mandis.map((m) => {
            const lat = m.targetLat || m.lat || originLat + 0.1;
            const lng = m.targetLng || m.lng || originLng + 0.1;
            const isSelected = selectedMandiId === m.id || activeMandi?.id === m.id;

            return (
              <AdvancedMarker
                key={m.id}
                position={{ lat, lng }}
                title={`${m.name}: ₹${m.pricePerKg}/kg`}
                onClick={() => {
                  setActiveMandi(m);
                  onSelectMandi(m.id);
                }}
              >
                <div
                  className={`flex flex-col items-center cursor-pointer transition-transform ${
                    isSelected ? 'scale-115 z-30' : 'hover:scale-110 z-20'
                  }`}
                >
                  <div
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-black whitespace-nowrap shadow-md border flex items-center gap-1 ${
                      isSelected
                        ? 'bg-amber-400 text-slate-950 border-amber-300 ring-2 ring-amber-400/50'
                        : 'bg-emerald-900 text-emerald-100 border-emerald-600/80 hover:bg-emerald-800'
                    }`}
                  >
                    <span>₹{m.pricePerKg}/kg</span>
                    <span className="opacity-75 text-[10px]">· {m.liveDistanceKm || m.distanceKm}km</span>
                  </div>
                  <div
                    className={`w-3.5 h-3.5 rounded-full mt-0.5 border border-white shadow-xs ${
                      isSelected ? 'bg-amber-500 ring-4 ring-amber-400/40' : 'bg-emerald-600'
                    }`}
                  />
                </div>
              </AdvancedMarker>
            );
          })}

          {/* 3. Interactive InfoWindow on Active Mandi */}
          {activeMandi && (activeMandi.targetLat ?? activeMandi.lat) && (activeMandi.targetLng ?? activeMandi.lng) && (
            <InfoWindow
              position={{
                lat: (activeMandi.targetLat ?? activeMandi.lat)!,
                lng: (activeMandi.targetLng ?? activeMandi.lng)!,
              }}
              onCloseClick={() => setActiveMandi(null)}
            >
              <div className="p-1 max-w-[240px] text-slate-900 font-sans">
                <div className="flex items-center gap-1.5 mb-1">
                  <div className="w-5 h-5 rounded-md bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                    <Building2 className="w-3.5 h-3.5" />
                  </div>
                  <strong className="text-xs font-black leading-tight text-slate-900">
                    {activeMandi.name}
                  </strong>
                </div>

                <div className="space-y-1 my-2 text-xs bg-slate-50 p-2 rounded-lg border border-slate-200">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">{lang === 'hi' ? 'लाइव भाव:' : 'Crop Rate:'}</span>
                    <strong className="text-emerald-800 font-extrabold text-sm">
                      ₹{activeMandi.pricePerKg}/kg
                    </strong>
                  </div>
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-slate-500">{lang === 'hi' ? 'खेत से सड़क दूरी:' : 'Road Distance:'}</span>
                    <span className="font-bold text-slate-800">
                      {activeMandi.liveDistanceKm || activeMandi.distanceKm} km
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-slate-500">{lang === 'hi' ? 'अनुमानित भाड़ा:' : 'Est. Freight:'}</span>
                    <span className="font-semibold text-slate-700">
                      ₹{activeMandi.transportCost}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[10px] pt-0.5 border-t border-slate-200 text-slate-500">
                    <span>{lang === 'hi' ? 'मंडी स्थिति:' : 'Status:'}</span>
                    <span className="text-emerald-700 font-bold">
                      {activeMandi.currentStatus === 'open' ? 'खुली है (Open)' : 'भीड़ मध्यम'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-1">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&origin=${originLat},${originLng}&destination=${activeMandi.targetLat ?? activeMandi.lat},${activeMandi.targetLng ?? activeMandi.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-1.5 px-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[10px] font-bold text-center flex items-center justify-center gap-1 shadow-xs transition-colors"
                  >
                    <span>{lang === 'hi' ? 'दिशा-निर्देश' : 'Directions'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectMandi(activeMandi.id);
                    }}
                    className="py-1.5 px-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-[10px] font-bold text-center cursor-pointer shadow-xs transition-colors"
                  >
                    {lang === 'hi' ? 'चुनें' : 'Select'}
                  </button>
                </div>
              </div>
            </InfoWindow>
          )}
        </GoogleMapComponent>
      </APIProvider>

      {/* Floating Map Controls Toolbar */}
      <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5">
        {/* Toggle Map / Satellite */}
        <button
          type="button"
          onClick={() => setMapType((prev) => (prev === 'roadmap' ? 'satellite' : 'roadmap'))}
          className="p-2 rounded-xl bg-white/95 dark:bg-slate-900/95 text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 shadow-md border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer backdrop-blur-xs transition-colors"
          title={mapType === 'roadmap' ? 'Switch to Satellite View' : 'Switch to Roadmap View'}
        >
          <Layers className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">
            {mapType === 'roadmap' ? (lang === 'hi' ? 'उपग्रह (Satellite)' : 'Satellite') : (lang === 'hi' ? 'नक्शा (Roadmap)' : 'Roadmap')}
          </span>
        </button>

        {/* Reset View to Farm */}
        <button
          type="button"
          onClick={handleResetToFarm}
          className="p-2 rounded-xl bg-white/95 dark:bg-slate-900/95 text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 shadow-md border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer backdrop-blur-xs transition-colors"
          title="Reset to My Farm"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{lang === 'hi' ? 'खेत पर लौटें' : 'Center Farm'}</span>
        </button>
      </div>

      {/* Bottom Floating Legend Bar */}
      <div className="absolute bottom-3 left-3 right-3 z-10 pointer-events-none">
        <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 shadow-md flex items-center justify-between text-xs pointer-events-auto">
          <div className="flex items-center gap-3 overflow-x-auto">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 ring-2 ring-emerald-400/40" />
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                {lang === 'hi' ? 'आपका खेत' : 'Your Farm'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-amber-300/40" />
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                {lang === 'hi' ? 'मंडी भाव व स्थान' : 'Mandi Locations'}
              </span>
            </div>
          </div>

          <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded-md border border-emerald-300 dark:border-emerald-800 shrink-0 ml-2">
            Google Maps Platform
          </span>
        </div>
      </div>
    </div>
  );
};
