/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MarketCalculation, SupportedLanguage } from '../types.ts';
import { BarChart3 } from 'lucide-react';

interface ProfitChartProps {
  results: MarketCalculation[];
  lang: SupportedLanguage;
}

export const ProfitChart: React.FC<ProfitChartProps> = ({ results, lang }) => {
  if (!results.length) return null;

  const isHi = lang === 'hi';
  const maxGross = Math.max(...results.map((r) => r.grossRevenue), 1);

  const formatRupees = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Math.round(val));
  };

  return (
    <div className="surface-card rounded-2xl p-5 sm:p-6 mb-8 transition-colors">
      <div className="flex flex-wrap items-center justify-between pb-3.5 mb-5 border-b border-slate-100 dark:border-emerald-900/40 gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <BarChart3 className="w-4.5 h-4.5" />
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            {isHi ? 'कमाई बनाम गाड़ी किराया' : 'Cash You Keep vs Transport Fare'}
          </h2>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-gradient-to-r from-emerald-700 to-teal-500 inline-block" />
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              {isHi ? 'आपकी कमाई' : 'Cash in Hand'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-gradient-to-r from-rose-500 to-amber-500 inline-block" />
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              {isHi ? 'गाड़ी किराया' : 'Transport Fare'}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {results.map((result) => {
          const netPercent = Math.max(0, Math.min(100, (result.netReturn / maxGross) * 100));
          const transportPercent = Math.max(0, Math.min(100, (result.transportCost / maxGross) * 100));

          return (
            <div key={result.mandiId} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-2 min-w-0">
                  <span className="truncate">{result.mandiName}</span>
                  {result.isBest && (
                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                      · {isHi ? 'सबसे ज़्यादा' : 'Highest'}
                    </span>
                  )}
                </span>
                <span className="tabular-nums font-medium text-slate-600 dark:text-slate-300 shrink-0">
                  {isHi ? 'फसल कीमत' : 'Crop Value'}: <strong className="text-slate-900 dark:text-white">{formatRupees(result.grossRevenue)}</strong>
                </span>
              </div>

              <div className="h-7 w-full bg-slate-100/90 dark:bg-white/5 rounded-xl overflow-hidden flex p-0.5 gap-0.5">
                <div
                  style={{ width: `${netPercent}%` }}
                  className="bg-gradient-to-r from-emerald-700 to-teal-500 rounded-l-[10px] rounded-r-sm transition-all duration-300 flex items-center justify-start px-2.5 text-[11px] font-bold text-white tabular-nums whitespace-nowrap overflow-hidden"
                  title={`Cash in Hand: ${formatRupees(result.netReturn)}`}
                >
                  {netPercent > 18 && formatRupees(result.netReturn)}
                </div>
                {transportPercent > 0.5 && (
                  <div
                    style={{ width: `${transportPercent}%` }}
                    className="bg-gradient-to-r from-rose-500 to-amber-500 rounded-r-[10px] rounded-l-sm transition-all duration-300 flex items-center justify-end px-2 text-[11px] font-semibold text-white tabular-nums whitespace-nowrap overflow-hidden"
                    title={`Transport Fare: ${formatRupees(result.transportCost)}`}
                  >
                    {transportPercent > 12 && `-${formatRupees(result.transportCost)}`}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
