/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { SupportedLanguage } from '../types.ts';
import { BahiKhataScreen } from './BahiKhataScreen.tsx';
import { MoneyTransferScreen } from './MoneyTransferScreen.tsx';
import { useFarmer } from '../context/FarmerContext.tsx';
import { BookOpen, Wallet, ArrowRightLeft, FileSpreadsheet, QrCode } from 'lucide-react';

interface KisanKhataScreenProps {
  lang: SupportedLanguage;
  onOpenLogin: () => void;
}

export const KisanKhataScreen: React.FC<KisanKhataScreenProps> = ({ lang, onOpenLogin }) => {
  const [activeTab, setActiveTab] = useState<'bahi_khata' | 'payments'>('bahi_khata');
  const { farmer, dispatches } = useFarmer();

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Screen Title & Tab Switcher */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 flex items-center justify-center font-bold">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {lang === 'hi' ? 'किसान खाता व भुगतान' : 'Kisan Khata & Payments'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'hi'
                    ? 'उपज बिक्री रसीदें, डिजिटल पर्ची, बैंक खाते और व्यापारियों से यूपीआई भुगतान'
                    : 'Track crop sales, download mandi slips, manage bank accounts & accept UPI payments'}
                </p>
              </div>
            </div>
          </div>

          {/* Simple 2-Tab Switcher for Farmer */}
          <div className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab('bahi_khata')}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-11 sm:min-h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'bahi_khata'
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              <span className="truncate">
                <span className="sm:hidden">{lang === 'hi' ? 'बिक्री बहीखाता' : 'Sales Ledger'}</span>
                <span className="hidden sm:inline">{lang === 'hi' ? 'बिक्री बहीखाता (Sales Ledger)' : 'Sales Ledger'}</span>
              </span>
              {dispatches.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-emerald-700 text-white text-[10px] shrink-0">
                  {dispatches.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('payments')}
              className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-11 sm:min-h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'payments'
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span className="truncate">
                <span className="sm:hidden">{lang === 'hi' ? 'बैंक व QR' : 'Bank & Pay'}</span>
                <span className="hidden sm:inline">{lang === 'hi' ? 'बैंक खाता व क्यूआर (Bank & Pay)' : 'Bank & Pay'}</span>
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'bahi_khata' ? (
        <BahiKhataScreen lang={lang} onOpenLogin={onOpenLogin} />
      ) : (
        <MoneyTransferScreen
          lang={lang}
          farmerName={farmer?.name}
          kisanId={farmer?.kisanId}
          phone={farmer?.phone}
        />
      )}
    </div>
  );
};
