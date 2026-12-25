/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SupportedLanguage } from '../types.ts';
import { TRANSLATIONS } from '../data/translations.ts';

interface FooterProps {
  lang: SupportedLanguage;
}

export const Footer: React.FC<FooterProps> = ({ lang }) => {
  const t = TRANSLATIONS[lang];

  return (
    <footer className="mt-16 border-t border-slate-200/80 dark:border-emerald-900/40 bg-white/70 dark:bg-[#091410] py-10 text-slate-500 dark:text-slate-400 text-xs transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
        <div className="space-y-1">
          <div className="font-display text-sm font-bold text-emerald-950 dark:text-emerald-100 tracking-tight">
            {t.brandName}
          </div>
          <p className="text-slate-500 dark:text-slate-400 max-w-xl text-[12px]">
            {lang === 'hi'
              ? 'वास्तविक परिवहन लागत और लाइव मंडी भाव के आधार पर किसानों के लिए सर्वोत्तम बिक्री निर्णय।'
              : 'Helping farmers identify the highest net-profit market after transport and handling costs.'}
          </p>
        </div>
        <p className="font-medium text-slate-600 dark:text-slate-300 text-[12px] shrink-0">
          {t.footerAttribution}
        </p>
      </div>
    </footer>
  );
};
