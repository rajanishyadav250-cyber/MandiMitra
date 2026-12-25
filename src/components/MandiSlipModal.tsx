/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MarketCalculation, SupportedLanguage, ConsignmentDetails } from '../types.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import { useFarmer } from '../context/FarmerContext.tsx';
import { Printer, X, Sprout, MapPin } from 'lucide-react';

interface MandiSlipModalProps {
  isOpen: boolean;
  onClose: () => void;
  cropName: string;
  totalWeightKg: number;
  results: MarketCalculation[];
  consignment?: ConsignmentDetails;
  lang: SupportedLanguage;
}

export const MandiSlipModal: React.FC<MandiSlipModalProps> = ({
  isOpen,
  onClose,
  cropName,
  totalWeightKg,
  results,
  lang,
}) => {
  const { farmer } = useFarmer();
  if (!isOpen) return null;

  const t = TRANSLATIONS[lang];
  const isHi = lang === 'hi';
  const best = results[0];
  const currentDate = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const formatRupees = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Math.round(val));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-xl w-full p-5 sm:p-8 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-8 shadow-2xl border border-slate-300 dark:border-slate-800 max-h-[92dvh] overflow-y-auto transition-colors">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Sprout className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {isHi ? 'मंडी तुलना पर्ची' : 'Mandi Comparison Slip'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-lg cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Receipt Container */}
        <div className="mt-4 p-5 bg-slate-50 dark:bg-slate-800/80 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl space-y-4 print:p-0 print:border-none print:bg-white text-slate-900 dark:text-slate-100">
          <div className="text-center pb-3 border-b border-slate-200 dark:border-slate-700">
            <div className="text-xl font-black text-emerald-900 dark:text-emerald-300 tracking-wide">
              MandiMitra
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {currentDate} · {isHi ? 'किसान मंडी तुलना पर्ची' : 'Farmer Mandi Comparison Slip'}
            </div>
          </div>

          {farmer && (
            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                {farmer.photoUrl ? (
                  <img
                    src={farmer.photoUrl}
                    alt={farmer.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover border border-slate-300 dark:border-slate-700 shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-sm">
                    {farmer.name.charAt(0)}
                  </div>
                )}
                <div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm">
                    {farmer.name}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    <span>
                      {farmer.village}, {farmer.district}
                    </span>
                  </div>
                </div>
              </div>
              {farmer.phone && (
                <div className="text-right text-[11px] text-slate-500 dark:text-slate-400">
                  +91 {farmer.phone}
                </div>
              )}
            </div>
          )}

          {/* Simple Crop & Weight Info */}
          <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">{t.cropLabel}:</span>
              <strong className="text-sm font-bold text-slate-900 dark:text-white">{cropName}</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">{isHi ? 'कुल वजन' : 'Total Weight'}:</span>
              <strong className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                {new Intl.NumberFormat('en-IN').format(totalWeightKg)} kg ({(totalWeightKg / 100).toFixed(1)} qtl)
              </strong>
            </div>
          </div>

          {/* Best Mandi Box */}
          {best && (
            <div className="p-3.5 bg-emerald-100/70 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-lg text-emerald-950 dark:text-emerald-100">
              <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 block">
                {isHi ? 'सबसे फायदेमंद मंडी' : 'Best Mandi for You'}
              </span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-base font-extrabold">{best.mandiName}</span>
                <span className="text-lg font-black text-emerald-900 dark:text-emerald-200 tabular-nums">
                  {formatRupees(best.netReturn)}
                </span>
              </div>
              <div className="text-xs text-emerald-800 dark:text-emerald-300 mt-1 flex flex-wrap gap-x-3 gap-y-1">
                <span>{isHi ? 'भाव' : 'Rate'}: ₹{best.pricePerKg}/kg</span>
                <span>{isHi ? 'किराया' : 'Transport'}: −{formatRupees(best.transportCost)}</span>
                <span>{isHi ? 'शुद्ध भाव' : 'Net Rate'}: ₹{best.effectiveRatePerKg.toFixed(2)}/kg</span>
              </div>
            </div>
          )}

          {/* Simple Table Breakdown */}
          <div className="pt-2 overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[340px] text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                  <th className="py-2">{t.marketCol}</th>
                  <th className="py-2 text-right">{isHi ? 'भाव' : 'Rate'}</th>
                  <th className="py-2 text-right">{isHi ? 'किराया' : 'Transport'}</th>
                  <th className="py-2 text-right">{isHi ? 'हाथ में बचत' : 'Cash in Hand'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {results.map((r, i) => (
                  <tr
                    key={r.mandiId}
                    className={
                      i === 0
                        ? 'font-bold bg-emerald-50/50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200'
                        : 'text-slate-800 dark:text-slate-200'
                    }
                  >
                    <td className="py-2">{r.mandiName}</td>
                    <td className="py-2 text-right tabular-nums">₹{r.pricePerKg}/kg</td>
                    <td className="py-2 text-right tabular-nums text-rose-700 dark:text-rose-400">
                      −{formatRupees(r.transportCost)}
                    </td>
                    <td className="py-2 text-right tabular-nums font-bold text-emerald-800 dark:text-emerald-400">
                      {formatRupees(r.netReturn)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-5 border-t border-slate-100 dark:border-slate-800 mt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 sm:min-h-9 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            {t.close}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-11 sm:min-h-9 flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg shadow-xs cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{isHi ? 'प्रिंट / PDF सहेजें' : 'Print / Save PDF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
