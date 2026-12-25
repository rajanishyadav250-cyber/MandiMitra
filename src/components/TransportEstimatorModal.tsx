/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { FLEET_VEHICLES } from '../services/transportCostService.ts';
import { SupportedLanguage } from '../types.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import { Truck, X, Check } from 'lucide-react';

interface TransportEstimatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  mandiName: string;
  initialDistanceKm: number;
  initialTransportCost: number;
  totalWeightKg: number;
  lang: SupportedLanguage;
  onApplyTransport: (cost: number, distanceKm: number, vehicleId: string) => void;
}

export const TransportEstimatorModal: React.FC<TransportEstimatorModalProps> = ({
  isOpen,
  onClose,
  mandiName,
  initialDistanceKm,
  lang,
  onApplyTransport,
}) => {
  const [distance, setDistance] = useState<number>(initialDistanceKm || 25);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(FLEET_VEHICLES[0].id);
  const [ratePerKm, setRatePerKm] = useState<number>(FLEET_VEHICLES[0].ratePerKm);

  useEffect(() => {
    if (isOpen) {
      setDistance(initialDistanceKm || 25);
    }
  }, [isOpen, initialDistanceKm]);

  if (!isOpen) return null;

  const t = TRANSLATIONS[lang];
  const isHi = lang === 'hi';
  const calculatedTotal = Math.round(Math.max(0, distance) * Math.max(0, ratePerKm));

  const handleVehicleSelect = (vehicleId: string) => {
    setSelectedVehicleId(vehicleId);
    const found = FLEET_VEHICLES.find((v) => v.id === vehicleId);
    if (found) {
      setRatePerKm(found.ratePerKm);
    }
  };

  const handleApply = () => {
    const validDist = Math.max(1, distance || 1);
    const validFare = Math.round(validDist * Math.max(0, ratePerKm));
    onApplyTransport(validFare, validDist, selectedVehicleId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto transition-colors">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {isHi ? 'गाड़ी का किराया निकालें' : 'Calculate Transport Fare'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-2 rounded-xl border border-emerald-100 dark:border-emerald-800">
            {mandiName}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {isHi ? 'गाड़ी चुनें (Vehicle)' : 'Choose Vehicle'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {FLEET_VEHICLES.map((v) => {
                const active = v.id === selectedVehicleId;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleVehicleSelect(v.id)}
                    className={`min-h-12 p-2.5 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-200 font-bold'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-400'
                    }`}
                  >
                    <div className="font-bold">
                      {v.icon} {isHi ? v.nameHi : v.nameEn}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      ₹{v.ratePerKm}/km
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isHi ? 'मंडी की दूरी (km)' : 'Distance (km)'}
              </label>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                max="2000"
                value={distance || ''}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setDistance(isNaN(val) ? 0 : Math.max(0, val));
                }}
                onBlur={() => {
                  if (!distance || distance < 1) setDistance(1);
                }}
                className="w-full min-h-11 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm font-bold tabular-nums focus:outline-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isHi ? 'किराया प्रति km (₹)' : 'Rate per km (₹)'}
              </label>
              <input
                type="number"
                inputMode="decimal"
                min="1"
                max="500"
                value={ratePerKm}
                onChange={(e) => setRatePerKm(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full min-h-11 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm font-bold tabular-nums focus:outline-emerald-600"
              />
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {isHi ? 'सीधा हिसाब:' : 'Simple Math:'}
              </div>
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums mt-0.5">
                {distance} km × ₹{ratePerKm}/km
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {isHi ? 'कुल किराया' : 'Total Fare'}
              </div>
              <div className="text-xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                ₹{new Intl.NumberFormat('en-IN').format(calculatedTotal)}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg cursor-pointer"
            >
              {t.close}
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="min-h-11 flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-700 dark:bg-emerald-600 hover:bg-emerald-800 dark:hover:bg-emerald-500 rounded-xl shadow-xs cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{isHi ? 'किराया लागू करें' : 'Use This Fare'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
