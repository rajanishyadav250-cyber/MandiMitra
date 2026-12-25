/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { MarketCalculation, SupportedLanguage } from '../types.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import { ArrowUpDown, Download, Printer, Award } from 'lucide-react';

interface ComparisonTableProps {
  results: MarketCalculation[];
  cropName: string;
  totalWeightKg: number;
  lang: SupportedLanguage;
  onOpenPrintSlip: () => void;
  onOpenBuyers: (mandiId: string) => void;
}

type SortField = 'netReturn' | 'grossRevenue' | 'transportCost' | 'pricePerKg' | 'distanceKm';

export const ComparisonTable: React.FC<ComparisonTableProps> = ({
  results,
  cropName,
  lang,
  onOpenPrintSlip,
  onOpenBuyers,
}) => {
  const t = TRANSLATIONS[lang];
  const isHi = lang === 'hi';
  const [sortField, setSortField] = useState<SortField>('netReturn');
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  if (!results.length) return null;

  const formatRupees = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Math.round(val));
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const sortedResults = [...results].sort((a, b) => {
    const valA = a[sortField];
    const valB = b[sortField];
    return sortAsc ? valA - valB : valB - valA;
  });

  const exportCSV = () => {
    const headers = [
      'Mandi Name',
      'Distance (km)',
      'Weight (kg)',
      'Rate per kg (INR)',
      'Crop Value (INR)',
      'Transport Fare (INR)',
      'Cash in Hand (INR)',
      'Net Rate per kg (INR)',
    ];

    const rows = sortedResults.map((r) => [
      `"${r.mandiName}"`,
      r.distanceKm,
      r.originalQuantityKg,
      r.pricePerKg.toFixed(2),
      Math.round(r.grossRevenue),
      Math.round(r.transportCost),
      Math.round(r.netReturn),
      r.effectiveRatePerKg.toFixed(2),
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `MandiMitra_${cropName.replace(/\s+/g, '_')}_comparison.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section id="table" className="surface-card rounded-2xl p-5 sm:p-6 mb-8 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-3 border-b border-slate-100 dark:border-emerald-900/40 gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            {isHi ? 'सभी मंडियों की सीधी तुलना' : 'Simple Mandi Comparison Table'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {isHi ? 'सभी मंडियों का भाव, किराया और शुद्ध कमाई एक नजर में' : 'Rate, transport fare, and cash in hand side-by-side'}
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={exportCSV}
            className="flex-1 sm:flex-initial min-h-11 sm:min-h-9 flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl sm:rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isHi ? 'डाउनलोड' : 'Download'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenPrintSlip}
            className="flex-1 sm:flex-initial min-h-11 sm:min-h-9 flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-xl sm:rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t.printSummary}</span>
          </button>
        </div>
      </div>

      {/* Mobile Card View (<768px — eliminates horizontal table panning on phones) */}
      <div className="md:hidden space-y-3">
        <div className="flex items-center justify-between gap-2 pb-1">
          <label htmlFor="mobile-table-sort" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
            {isHi ? 'क्रम बदलें:' : 'Sort by:'}
          </label>
          <select
            id="mobile-table-sort"
            value={sortField}
            onChange={(e) => {
              const field = e.target.value as SortField;
              setSortField(field);
              setSortAsc(field === 'distanceKm' || field === 'transportCost');
            }}
            className="min-h-11 px-3 py-1.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-emerald-600"
          >
            <option value="netReturn">{isHi ? 'सबसे ज़्यादा बचत' : 'Highest Cash in Hand'}</option>
            <option value="pricePerKg">{isHi ? 'सबसे ऊंचा भाव' : 'Highest Rate'}</option>
            <option value="distanceKm">{isHi ? 'सबसे कम दूरी' : 'Shortest Distance'}</option>
            <option value="transportCost">{isHi ? 'सबसे कम किराया' : 'Lowest Transport'}</option>
          </select>
        </div>

        {sortedResults.map((result) => {
          const isBest = result.isBest;
          return (
            <div
              key={`mobile-${result.mandiId}`}
              className={`p-4 rounded-xl border transition-colors ${
                isBest
                  ? 'border-2 border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="font-bold text-slate-900 dark:text-white text-base leading-snug">
                      {result.mandiName}
                    </h3>
                    {isBest && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                        <Award className="w-3 h-3" />
                        <span>{isHi ? 'सबसे अच्छा' : 'Best'}</span>
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {result.distanceKm} km {isHi ? 'दूर' : 'away'} · ₹{result.pricePerKg.toFixed(2)}/kg (₹{result.pricePerQuintal.toLocaleString('en-IN')}/{isHi ? 'क्विंटल' : 'qtl'})
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    {isHi ? 'हाथ में बचत' : 'Cash in Hand'}
                  </span>
                  <strong className="text-lg font-black text-emerald-800 dark:text-emerald-300 tabular-nums">
                    {formatRupees(result.netReturn)}
                  </strong>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">{isHi ? 'फसल कीमत' : 'Crop Value'}</span>
                  <strong className="text-slate-900 dark:text-white tabular-nums">{formatRupees(result.grossRevenue)}</strong>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 dark:text-slate-400 block">{isHi ? 'गाड़ी किराया' : 'Transport Fare'}</span>
                  <strong className="text-rose-700 dark:text-rose-400 tabular-nums">−{formatRupees(result.transportCost)}</strong>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenBuyers(result.mandiId)}
                className="mt-3 w-full min-h-11 py-2 px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer transition-colors active:scale-95"
              >
                {result.buyers.length} {isHi ? 'लाइसेंसधारी खरीदार देखें' : 'Licensed Buyers'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Desktop Responsive Table Wrap */}
      <div className="hidden md:block overflow-x-auto -mx-5 sm:-mx-6 px-5 sm:px-6">
        <table className="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/80 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <th scope="col" className="py-3 px-3">
                <button
                  type="button"
                  onClick={() => handleSort('distanceKm')}
                  className="flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <span>{isHi ? 'मंडी (दूरी)' : 'Mandi (Distance)'}</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </button>
              </th>
              <th scope="col" className="py-3 px-3 text-right">
                <button
                  type="button"
                  onClick={() => handleSort('pricePerKg')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <span>{isHi ? 'मंडी भाव' : 'Rate'}</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </button>
              </th>
              <th scope="col" className="py-3 px-3 text-right">
                <button
                  type="button"
                  onClick={() => handleSort('grossRevenue')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <span>{isHi ? 'फसल कीमत' : 'Crop Value'}</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </button>
              </th>
              <th scope="col" className="py-3 px-3 text-right">
                <button
                  type="button"
                  onClick={() => handleSort('transportCost')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <span>{isHi ? 'गाड़ी किराया' : 'Transport'}</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </button>
              </th>
              <th scope="col" className="py-3 px-3 text-right">
                <button
                  type="button"
                  onClick={() => handleSort('netReturn')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <span>{isHi ? 'हाथ में बचत' : 'Cash in Hand'}</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </button>
              </th>
              <th scope="col" className="py-3 px-3 text-center">
                <span>{isHi ? 'खरीदार' : 'Buyers'}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {sortedResults.map((result) => {
              const isBest = result.isBest;

              return (
                <tr
                  key={result.mandiId}
                  className={`transition-colors ${
                    isBest
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/40 font-semibold text-emerald-950 dark:text-emerald-200'
                      : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">{result.mandiName}</span>
                      {isBest && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                          <Award className="w-3 h-3" />
                          <span>{isHi ? 'सबसे अच्छा' : 'Best'}</span>
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                      {result.distanceKm} km {isHi ? 'दूर' : 'away'}
                    </span>
                  </td>

                  <td className="py-3.5 px-3 text-right tabular-nums">
                    <span className="font-bold text-slate-900 dark:text-slate-100">₹{result.pricePerKg.toFixed(2)}/kg</span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                      ₹{result.pricePerQuintal.toLocaleString('en-IN')}/{isHi ? 'क्विंटल' : 'qtl'}
                    </span>
                  </td>

                  <td className="py-3.5 px-3 text-right tabular-nums text-slate-800 dark:text-slate-200 font-medium">
                    {formatRupees(result.grossRevenue)}
                  </td>

                  <td className="py-3.5 px-3 text-right tabular-nums text-rose-700 dark:text-rose-400 font-medium">
                    −{formatRupees(result.transportCost)}
                  </td>

                  <td className="py-3.5 px-3 text-right tabular-nums">
                    <span className="text-base font-extrabold text-emerald-800 dark:text-emerald-400 block">
                      {formatRupees(result.netReturn)}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                      ₹{result.effectiveRatePerKg.toFixed(2)}/kg {isHi ? 'शुद्ध' : 'net'}
                    </span>
                  </td>

                  <td className="py-3.5 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => onOpenBuyers(result.mandiId)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-slate-700 dark:text-slate-300 hover:text-emerald-900 dark:hover:text-emerald-200 text-xs font-semibold cursor-pointer transition-colors"
                    >
                      {result.buyers.length} {isHi ? 'खरीदार' : 'Buyers'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Plain 3-Line Formula */}
      <div className="mt-5 p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-slate-800 dark:text-slate-200 space-y-1">
        <strong className="text-emerald-950 dark:text-white font-bold block mb-1">
          {isHi ? 'हिसाब कैसे किया गया है (बहुत आसान नियम):' : 'How We Calculate (Simple Formula):'}
        </strong>
        <div>
          {isHi
            ? '1. कुल फसल कीमत = वजन (kg) × मंडी भाव (₹/kg)'
            : '1. Crop Value = Weight (kg) × Mandi Rate (₹/kg)'}
        </div>
        <div>
          {isHi
            ? '2. हाथ में शुद्ध कमाई = कुल फसल कीमत − गाड़ी किराया'
            : '2. Cash in Hand = Crop Value − Transport Fare'}
        </div>
      </div>
    </section>
  );
};
