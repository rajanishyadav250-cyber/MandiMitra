/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Crop, WeightUnit, SupportedLanguage } from '../types.ts';
import { CROPS, getCropName } from '../data/crops.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import { Scale, ShieldCheck, AlertTriangle } from 'lucide-react';

interface CropQuantityFormProps {
  selectedCropId: string;
  onSelectCropId: (id: string) => void;
  quantityValue: number;
  onQuantityChange: (val: number) => void;
  weightUnit: WeightUnit;
  onWeightUnitChange: (unit: WeightUnit) => void;
  totalWeightInKg: number;
  crops?: Crop[];
  lang: SupportedLanguage;
  onAddCustomCrop: (name: string, price: number) => void;
}

export const CropQuantityForm: React.FC<CropQuantityFormProps> = ({
  selectedCropId,
  onSelectCropId,
  quantityValue,
  onQuantityChange,
  weightUnit,
  onWeightUnitChange,
  totalWeightInKg,
  crops = CROPS,
  lang,
  onAddCustomCrop,
}) => {
  const t = TRANSLATIONS[lang];
  const isHi = lang === 'hi';
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customBasePrice, setCustomBasePrice] = useState<number>(20);

  const selectedCrop = crops.find((c) => c.id === selectedCropId) || crops[0];

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    onAddCustomCrop(customName.trim(), Math.max(1, customBasePrice || 1));
    setShowCustomModal(false);
    setCustomName('');
  };

  const presetKgOptions = [500, 1000, 2500, 5000, 10000];

  const applyPreset = (kg: number) => {
    if (weightUnit === 'kg') {
      onQuantityChange(kg);
    } else if (weightUnit === 'quintal') {
      onQuantityChange(kg / 100);
    } else if (weightUnit === 'ton') {
      onQuantityChange(kg / 1000);
    } else if (weightUnit === 'bag') {
      onQuantityChange(Math.round(kg / selectedCrop.standardBagWeightKg));
    }
  };

  return (
    <div className="surface-card rounded-2xl p-5 sm:p-6 mb-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Step 1 Header */}
      <div className="mb-5 pb-3.5 border-b border-slate-100 dark:border-emerald-900/40 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-emerald-950 dark:bg-emerald-800 text-amber-300 flex items-center justify-center font-display font-bold text-xs tracking-wide shrink-0 shadow-xs">
          01
        </div>
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            {isHi ? 'अपनी फसल और वजन चुनें' : 'Choose Your Crop & Quantity'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isHi
              ? 'केवल फसल चुनें और उपज का वजन लिखें'
              : 'Pick your crop and enter how much produce you want to sell'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Crop Selection */}
        <div className="md:col-span-5">
          <label htmlFor="cropSelect" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            {t.selectCrop}
          </label>
          <select
            id="cropSelect"
            value={selectedCropId}
            onChange={(e) => {
              if (e.target.value === '__add_custom__') {
                setShowCustomModal(true);
              } else {
                onSelectCropId(e.target.value);
              }
            }}
            className="w-full h-11 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-base font-semibold focus:outline-2 focus:outline-emerald-600 focus:border-emerald-600 shadow-2xs transition-colors"
          >
            {crops.map((crop) => (
              <option key={crop.id} value={crop.id} className="dark:bg-slate-800">
                {getCropName(crop, lang)}
              </option>
            ))}
            <option value="__add_custom__" className="text-emerald-700 dark:text-emerald-400 font-semibold dark:bg-slate-800">
              {t.customCropOption}
            </option>
          </select>

          {/* Quick Popular Crop Chips */}
          <div className="mt-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap">
            {['chilli', 'paddy', 'cotton', 'tomato', 'maize', 'onion', 'wheat']
              .map((id) => crops.find((c) => c.id === id))
              .filter((c): c is Crop => Boolean(c))
              .map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCropId(c.id)}
                  className={`min-h-11 sm:min-h-8 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-xl sm:rounded-md text-xs font-semibold cursor-pointer transition-colors border shrink-0 whitespace-nowrap active:scale-95 ${
                    c.id === selectedCropId
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                  }`}
                >
                  {getCropName(c, lang)}
                </button>
              ))}
          </div>

          {/* Government MSP & Perishability Inline Metadata */}
          {(selectedCrop.mspPerQuintal || selectedCrop.perishabilityRisk === 'high') && (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              {selectedCrop.mspPerQuintal && (
                <span className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-300 font-semibold tabular-nums">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isHi ? 'सरकारी MSP:' : 'Govt MSP:'} ₹{selectedCrop.mspPerQuintal.toLocaleString('en-IN')}/{isHi ? 'क्विंटल' : 'qtl'}
                  </span>
                </span>
              )}
              {selectedCrop.mspPerQuintal && selectedCrop.perishabilityRisk === 'high' && (
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
              )}
              {selectedCrop.perishabilityRisk === 'high' && (
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{isHi ? 'जल्द बिकने वाली फसल (ताजा बेचें)' : 'Perishable (sell quickly)'}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Quantity & Unit Selection */}
        <div className="md:col-span-7">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="quantityInput" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.quantity}
              </label>
              <input
                id="quantityInput"
                type="number"
                inputMode="decimal"
                min="0.1"
                max="1000000"
                step="any"
                value={quantityValue}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  onQuantityChange(isNaN(val) ? 0 : Math.max(0, val));
                }}
                className="w-full h-11 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-lg font-bold tabular-nums focus:outline-2 focus:outline-emerald-600 focus:border-emerald-600 shadow-2xs transition-colors"
                required
              />
            </div>

            <div>
              <label htmlFor="unitSelect" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.unit}
              </label>
              <select
                id="unitSelect"
                value={weightUnit}
                onChange={(e) => onWeightUnitChange(e.target.value as WeightUnit)}
                className="w-full h-11 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-base sm:text-sm font-medium focus:outline-2 focus:outline-emerald-600 focus:border-emerald-600 shadow-2xs transition-colors"
              >
                <option value="kg" className="dark:bg-slate-800">{t.unitKg}</option>
                <option value="quintal" className="dark:bg-slate-800">{t.unitQuintal}</option>
                <option value="ton" className="dark:bg-slate-800">{t.unitTon}</option>
                <option value="bag" className="dark:bg-slate-800">
                  {t.unitBag} ({selectedCrop.standardBagWeightKg} kg)
                </option>
              </select>
            </div>
          </div>

          {/* Presets and Converted Weight */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
              <Scale className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>{isHi ? 'कुल वजन:' : 'Total Weight:'}</span>
              <strong className="text-slate-900 dark:text-white tabular-nums font-bold">
                {new Intl.NumberFormat('en-IN').format(Math.round(totalWeightInKg))} kg
              </strong>
              <span className="text-slate-400">·</span>
              <span className="tabular-nums font-medium text-slate-700 dark:text-slate-300">
                {(totalWeightInKg / 100).toFixed(1)} {isHi ? 'क्विंटल' : 'Quintal'}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs overflow-x-auto no-scrollbar pb-1 sm:flex-wrap w-full sm:w-auto">
              {presetKgOptions.map((kg) => (
                <button
                  key={kg}
                  type="button"
                  onClick={() => applyPreset(kg)}
                  className="min-h-11 sm:min-h-8 px-3 sm:px-2.5 py-1.5 rounded-xl sm:rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 hover:text-emerald-800 dark:hover:text-emerald-300 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer transition-colors tabular-nums active:scale-95 shrink-0 whitespace-nowrap"
                >
                  {kg >= 1000 ? `${kg / 1000} ${isHi ? 'टन' : 'Ton'}` : `${kg} kg`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Custom Crop Modal Dialog */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-xl border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 max-h-[90dvh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3">
              {isHi ? 'नई फसल जोड़ें' : 'Add Another Crop'}
            </h3>
            <form onSubmit={handleAddCustom} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isHi ? 'फसल का नाम' : 'Crop Name'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={isHi ? 'जैसे: लहसुन' : 'e.g. Garlic'}
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isHi ? 'अनुमानित भाव (₹/kg)' : 'Approx. Rate (₹/kg)'}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="1"
                  step="0.5"
                  required
                  value={customBasePrice || ''}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setCustomBasePrice(isNaN(val) ? 0 : Math.max(0, val));
                  }}
                  onBlur={() => {
                    if (!customBasePrice || customBasePrice < 1) setCustomBasePrice(1);
                  }}
                  className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCustomModal(false)}
                  className="min-h-11 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 rounded-xl cursor-pointer"
                >
                  {t.close}
                </button>
                <button
                  type="submit"
                  className="min-h-11 px-5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-xs cursor-pointer"
                >
                  {isHi ? 'जोड़ें' : 'Save Crop'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
