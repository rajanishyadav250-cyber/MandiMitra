/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { MarketCalculation, SupportedLanguage } from '../types.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import { Copy, Check, X, Share2 } from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  cropName: string;
  totalWeightKg: number;
  results: MarketCalculation[];
  lang: SupportedLanguage;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  cropName,
  totalWeightKg,
  results,
  lang,
}) => {
  const [copied, setCopied] = useState(false);
  if (!isOpen) return null;

  const t = TRANSLATIONS[lang];
  const best = results[0];

  const formatRupees = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Math.round(val));
  };

  const summaryText = `🌾 *MandiMitra Market Comparison*
Crop: ${cropName}
Quantity: ${new Intl.NumberFormat('en-IN').format(totalWeightKg)} kg (${(totalWeightKg / 100).toFixed(1)} Quintals)

🏆 *Recommended Market:* ${best?.mandiName || ''}
Net In-Hand Return: ${formatRupees(best?.netReturn || 0)} (Effective ₹${best?.effectiveRatePerKg.toFixed(2)}/kg)

📊 *Market Comparison:*
${results
  .map(
    (r, i) =>
      `${i + 1}. ${r.mandiName} (${r.distanceKm}km)
   • Rate: ₹${r.pricePerKg}/kg
   • Gross: ${formatRupees(r.grossRevenue)}
   • Transport: -${formatRupees(r.transportCost)}
   • Net Return: ${formatRupees(r.netReturn)}`
  )
  .join('\n\n')}

Calculated via MandiMitra | Smart Market Comparison`;

  const handleCopy = () => {
    navigator.clipboard.writeText(summaryText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(summaryText)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto transition-colors">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {lang === 'hi' ? 'तुलना साझा करें' : 'Share Comparison Summary'}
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

        <div className="mt-4 space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {lang === 'hi'
              ? 'इस सारांश को कॉपी करके व्हाट्सएप, एसएमएस या व्यापारी/ट्रांसपोर्टर के साथ साझा करें:'
              : 'Copy this breakdown to share on WhatsApp or SMS with fellow farmers or your transporter:'}
          </p>

          <pre className="p-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 font-mono whitespace-pre-wrap max-h-60 overflow-y-auto">
            {summaryText}
          </pre>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-12 sm:min-h-10 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 transition-colors shadow-2xs cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-700 dark:text-emerald-400">{t.copySuccess}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                  <span>{t.copyButton}</span>
                </>
              )}
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-12 sm:min-h-10 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white transition-colors shadow-xs cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
