/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { MarketCalculation, SupportedLanguage, ConsignmentDetails } from '../types.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import { useFarmer } from '../context/FarmerContext.tsx';
import winnerBackdropImg from '../assets/images/mandi_winner_backdrop_1797940217055.jpg';
import {
  Trophy,
  TrendingUp,
  CheckCircle,
  Share2,
  Users,
  History,
  BookOpen,
  Award,
} from 'lucide-react';

interface ResultsSummaryProps {
  results: MarketCalculation[];
  cropId?: string;
  cropName: string;
  totalWeightKg: number;
  consignment?: ConsignmentDetails;
  lang: SupportedLanguage;
  onOpenShareModal: () => void;
  onOpenLogin: () => void;
  onOpenBuyers: (mandiId: string) => void;
  onSaveComparison?: () => Promise<void>;
  onViewHistory?: () => void;
}

export const ResultsSummary: React.FC<ResultsSummaryProps> = ({
  results,
  cropId,
  cropName,
  totalWeightKg,
  lang,
  onOpenShareModal,
  onOpenLogin,
  onOpenBuyers,
  onSaveComparison,
  onViewHistory,
}) => {
  const t = TRANSLATIONS[lang];
  const isHi = lang === 'hi';
  const { farmer, isAuthenticated, saveDispatch } = useFarmer();
  const [isSaved, setIsSaved] = useState(false);
  const [isComparisonSaved, setIsComparisonSaved] = useState(false);
  const [isSavingComparison, setIsSavingComparison] = useState(false);

  if (!results.length) return null;

  const bestResult = results[0];
  const baselineResult = results.find((r) => r.mandiId === 'market1') || results[results.length - 1];
  const advantageOverBaseline = bestResult.netReturn - (baselineResult?.netReturn || 0);

  const handleSaveToBahiKhata = async () => {
    if (!farmer) {
      onOpenLogin();
      return;
    }
    await saveDispatch({
      mandiId: bestResult.mandiId,
      mandiName: bestResult.mandiName,
      cropId: cropId || cropName.toLowerCase(),
      cropName,
      quantityKg: totalWeightKg,
      quantityQtl: totalWeightKg / 100,
      pricePerQtl: bestResult.pricePerQuintal,
      grossTotal: Math.round(bestResult.grossRevenue),
      totalDeductions: Math.round(bestResult.transportCost),
      netPayout: Math.round(bestResult.netReturn),
      bestMandi: bestResult.mandiName,
      bestNetReturn: Math.round(bestResult.netReturn),
      bestRatePerKg: Number(bestResult.effectiveRatePerKg.toFixed(2)),
      transportCost: Math.round(bestResult.transportCost),
      distanceKm: bestResult.distanceKm,
      date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      dispatchDate: new Date().toISOString().slice(0, 10),
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  const handleSaveComparisonClick = async () => {
    if (!isAuthenticated) {
      onOpenLogin();
      return;
    }
    if (!onSaveComparison || isSavingComparison) return;
    setIsSavingComparison(true);
    try {
      await onSaveComparison();
      setIsComparisonSaved(true);
      setTimeout(() => setIsComparisonSaved(false), 3500);
    } finally {
      setIsSavingComparison(false);
    }
  };

  const formatRupees = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Math.round(val));
  };

  return (
    <section id="results" className="mb-8">
      {/* Step 3 Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 mb-5 gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-950 dark:bg-emerald-800 text-amber-300 flex items-center justify-center font-display font-bold text-xs tracking-wide shrink-0 shadow-xs">
            03
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              {isHi ? 'आपके हाथ में आने वाला पैसा' : 'Your Cash in Hand'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {cropName} · {new Intl.NumberFormat('en-IN').format(totalWeightKg)} kg ({(totalWeightKg / 100).toFixed(1)} {isHi ? 'क्विंटल' : 'Quintal'})
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          {onSaveComparison && (
            <button
              type="button"
              onClick={handleSaveComparisonClick}
              disabled={isSavingComparison}
              className="min-h-11 sm:min-h-9 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 rounded-xl sm:rounded-lg transition-colors cursor-pointer shadow-2xs disabled:opacity-60 active:scale-95"
            >
              {isComparisonSaved ? (
                <>
                  <CheckCircle className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isHi ? 'सहेजा गया!' : 'Saved!'}</span>
                </>
              ) : (
                <>
                  <History className="w-3.5 h-3.5 text-amber-300" />
                  <span>
                    {isAuthenticated
                      ? (isHi ? 'तुलना सहेजें' : 'Save Comparison')
                      : (isHi ? 'लॉगिन कर सहेजें' : 'Sign In to Save')}
                  </span>
                </>
              )}
            </button>
          )}

          {onViewHistory && (
            <button
              type="button"
              onClick={onViewHistory}
              className="min-h-11 sm:min-h-9 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl sm:rounded-lg transition-colors cursor-pointer border border-slate-200 dark:border-slate-700 active:scale-95"
            >
              <History className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>{isHi ? 'पिछली तुलना' : 'History'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveToBahiKhata}
            className="min-h-11 sm:min-h-9 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-semibold text-emerald-950 bg-amber-300 hover:bg-amber-200 rounded-xl sm:rounded-lg transition-colors cursor-pointer shadow-2xs active:scale-95"
          >
            {isSaved ? (
              <>
                <CheckCircle className="w-3.5 h-3.5 text-emerald-900" />
                <span>{t.savedSuccess}</span>
              </>
            ) : (
              <>
                <BookOpen className="w-3.5 h-3.5 text-amber-950" />
                <span>{isHi ? 'खाते में लिखें' : 'Save Sale'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenShareModal}
            className="min-h-11 sm:min-h-9 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 hover:bg-emerald-200 dark:hover:bg-emerald-900/60 rounded-xl sm:rounded-lg transition-colors cursor-pointer border border-emerald-200 dark:border-emerald-800 active:scale-95"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{isHi ? 'व्हाट्सऐप भेजें' : 'WhatsApp'}</span>
          </button>
        </div>
      </div>

      {/* Showpiece Hero Recommendation Banner */}
      {bestResult && (
        <div className="relative overflow-hidden bg-[#052e23] text-white rounded-2xl p-6 sm:p-7 mb-6 shadow-[0_16px_40px_-20px_rgba(5,46,35,0.65)] ring-1 ring-emerald-700/50">
          <img
            src={winnerBackdropImg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-right opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#041f18]/96 via-[#052e23]/88 to-[#052e23]/55" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950 flex items-center justify-center font-black shrink-0 mt-0.5 shadow-md ring-1 ring-amber-200/60">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <div className="text-amber-300 text-xs font-semibold tracking-wide">
                  {isHi ? 'सबसे ज़्यादा मुनाफे वाली मंडी' : 'Best Mandi for You'} · {bestResult.distanceKm} km · ₹{bestResult.pricePerKg}/kg
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-1">
                  {bestResult.mandiName}
                </h3>
                <p className="text-emerald-100/90 text-xs sm:text-sm mt-1.5 max-w-xl leading-relaxed">
                  {isHi
                    ? `फसल कीमत ${formatRupees(bestResult.grossRevenue)} में से गाड़ी किराया ${formatRupees(bestResult.transportCost)} घटाने के बाद आपके हाथ में ${formatRupees(bestResult.netReturn)} बचेंगे।`
                    : `After paying ${formatRupees(bestResult.transportCost)} for transport from ${formatRupees(bestResult.grossRevenue)} crop value, you keep ${formatRupees(bestResult.netReturn)}.`}
                </p>
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => onOpenBuyers(bestResult.mandiId)}
                    className="w-full sm:w-auto min-h-11 sm:min-h-10 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl sm:rounded-lg text-xs font-semibold bg-white text-emerald-950 hover:bg-emerald-50 transition-all cursor-pointer shadow-sm active:scale-95"
                  >
                    <Users className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-emerald-800" />
                    <span>{bestResult.buyers.length} {isHi ? 'खरीदार देखें' : 'View Buyers'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-[#041d16]/75 backdrop-blur-md rounded-2xl p-5 border border-white/15 text-left md:text-right shrink-0 min-w-[210px]">
              <span className="text-xs text-emerald-200/90 block font-medium">
                {isHi ? 'हाथ में शुद्ध बचत' : 'Cash in Hand'}
              </span>
              <span className="font-display text-3xl sm:text-4xl font-extrabold text-amber-300 tabular-nums tracking-tight block mt-1">
                {formatRupees(bestResult.netReturn)}
              </span>
              {advantageOverBaseline > 0 && bestResult.mandiId !== baselineResult.mandiId && (
                <div className="text-xs text-emerald-300 font-semibold mt-1 flex items-center md:justify-end gap-1 tabular-nums">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
                  <span>
                    +{formatRupees(advantageOverBaseline)} {isHi ? 'अधिक कमाई' : 'more profit'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Grid of Results Summary Cards (Clean Single-Elevation Layout) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {results.map((result, index) => {
          const isBest = index === 0;

          return (
            <div
              key={result.mandiId}
              className={`p-5 rounded-2xl transition-all flex flex-col justify-between ${
                isBest
                  ? 'bg-white dark:bg-[#0d1f18] ring-2 ring-emerald-600/80 dark:ring-emerald-500/80 shadow-[0_10px_30px_-16px_rgba(5,150,105,0.35)]'
                  : 'surface-card hover:-translate-y-0.5'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-snug">
                      {result.mandiName}
                    </h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {result.distanceKm} km · ₹{result.pricePerKg}/kg
                      {isBest && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                            <Award className="w-3 h-3" />
                            <span>{isHi ? 'सबसे अच्छा' : 'Best'}</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 mb-0.5">
                  {isHi ? 'हाथ में मिलने वाला पैसा' : 'Cash in Hand'}
                </p>

                <div className="text-2xl font-extrabold text-emerald-800 dark:text-emerald-300 tabular-nums tracking-tight">
                  {formatRupees(result.netReturn)}
                </div>

                {/* Simple 3-line Breakdown */}
                <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span>{isHi ? 'फसल कीमत' : 'Crop Value'} ({result.originalQuantityKg} kg × ₹{result.pricePerKg}):</span>
                    <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {formatRupees(result.grossRevenue)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-rose-700 dark:text-rose-400">
                    <span>{isHi ? 'गाड़ी किराया (घटाएं)' : 'Transport Fare'}:</span>
                    <span className="tabular-nums font-semibold">
                      −{formatRupees(result.transportCost)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold">
                    <span>{isHi ? 'शुद्ध भाव प्रति kg:' : 'Net Rate per kg:'}</span>
                    <span className="tabular-nums text-emerald-800 dark:text-emerald-300 font-extrabold text-sm">
                      ₹{result.effectiveRatePerKg.toFixed(2)} / kg
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 mt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onOpenBuyers(result.mandiId)}
                  className="w-full min-h-11 sm:min-h-9 py-2 px-3 rounded-xl sm:rounded-lg border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-emerald-900 dark:hover:text-emerald-200 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Users className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>
                    {result.buyers.length} {isHi ? 'खरीदार देखें' : 'View Buyers'}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
