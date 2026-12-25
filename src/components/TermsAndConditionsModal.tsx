/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useFarmer } from '../context/FarmerContext.tsx';
import { SupportedLanguage } from '../types.ts';
import {
  FileText,
  ShieldCheck,
  Check,
  X,
  Scale,
  CreditCard,
  Lock,
  Building2,
  CheckCircle2,
} from 'lucide-react';

interface TermsAndConditionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: SupportedLanguage;
}

export const TermsAndConditionsModal: React.FC<TermsAndConditionsModalProps> = ({
  isOpen,
  onClose,
  lang,
}) => {
  const { farmer, acceptTerms } = useFarmer();
  const [hasAgreed, setHasAgreed] = useState(farmer?.termsAccepted || false);
  const [isSaved, setIsSaved] = useState(false);

  if (!isOpen) return null;

  const handleAccept = async () => {
    await acceptTerms();
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-w-xl w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shadow-xs">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                {lang === 'hi' ? 'मंडी व्यापार नियम एवं शर्तें' : 'Terms & Fair Trade Conditions'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'hi' ? 'एपीएमसी वैधानिक दिशानिर्देश व किसान सुरक्षा नीतियां' : 'APMC statutory guidelines & farmer rights charter'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-xl cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Badge */}
        {farmer?.termsAccepted && (
          <div className="mt-3 p-2.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {lang === 'hi' ? 'शर्तें पहले से स्वीकृत हैं' : 'Terms Officially Accepted'}
            </span>
            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-mono">
              {farmer.termsAcceptedDate || 'Active'}
            </span>
          </div>
        )}

        {/* Terms Articles Container */}
        <div className="mt-4 space-y-3.5 text-xs text-slate-700 dark:text-slate-300">
          {/* Article 1 */}
          <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/80 space-y-1">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-xs">
              <Scale className="w-4 h-4 text-emerald-600" />
              <span>1. {lang === 'hi' ? 'पारदर्शी नीलामी व मंडी भाव नीति' : 'APMC Transparent Bidding & Modal Pricing'}</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {lang === 'hi'
                ? 'मंडिमित्र में प्रदर्शित भाव एपीएमसी एवं ई-नाम नीलामी के मोडल बेंचमार्क हैं। वास्तविक भाव उपज की गुणवत्ता (ग्रेड-ए/बी/सी) और नमी स्तर के अनुसार गेट पर अंतिम रूप से तय होते हैं।'
                : 'Prices displayed are modal benchmarks from APMC yards and e-NAM auctions. Realized final rates depend upon gate quality grading (Grade A/B/C) and moisture standards.'}
            </p>
          </div>

          {/* Article 2 */}
          <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/80 space-y-1">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-xs">
              <Building2 className="w-4 h-4 text-blue-600" />
              <span>2. {lang === 'hi' ? 'परिवहन क्षय एवं तुलाई नियम' : 'Transit Moisture Allowance & Standard Weighment'}</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {lang === 'hi'
                ? 'लंबी दूरी के परिवहन में पेरीशेबल (टमाटर, मिर्च आदि) फसलों में 1.5% तक नमी का स्वाभाविक क्षय मान्य है। तुलाई केवल एपीएमसी इलेक्ट्रॉनिक धर्मकांटा पर की जाएगी।'
                : 'A standard allowance up to 1.5% moisture shrinkage is factored for perishable haulage. Weighment is strictly performed on certified APMC electronic weighbridges.'}
            </p>
          </div>

          {/* Article 3 */}
          <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/80 space-y-1">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-xs">
              <CreditCard className="w-4 h-4 text-amber-600" />
              <span>3. {lang === 'hi' ? 'सीधा बैंक भुगतान एवं आढ़तिया शुल्क सीमा' : 'Direct DBT / Instant UPI Settlement & Fee Caps'}</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {lang === 'hi'
                ? 'व्यापारियों और आढ़तियों को उपज खरीद का भुगतान 24 घंटे के भीतर किसान के बैंक खाते या यूपीआई पर करना अनिवार्य है। किसान से अवैध कटौती दंडनीय है।'
                : 'Buyers are statutorily required to settle payments within 24 hours via UPI or direct bank transfer. Unauthorized deductions from farmers are strictly prohibited.'}
            </p>
          </div>

          {/* Article 4 */}
          <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/80 space-y-1">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-xs">
              <Lock className="w-4 h-4 text-emerald-600" />
              <span>4. {lang === 'hi' ? 'किसान डेटा गोपनीयता एवं सुरक्षा' : 'Farmer Data Privacy & Aadhaar Protection'}</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {lang === 'hi'
                ? 'किसान का फोन नंबर और पहचान पत्र यूआईडीएआई मानकों के अनुसार सुरक्षित रखे जाते हैं। आपका डेटा किसी भी तीसरे पक्ष या विज्ञापनदाता को नहीं बेचा जाता।'
                : 'Farmer contact details and identity numbers are masked and securely stored. MandiMitra never sells farmer records or farm bahi-khata data to advertisers.'}
            </p>
          </div>
        </div>

        {/* Agreement Checkbox */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
          <label className="flex items-start gap-2.5 cursor-pointer py-1">
            <input
              type="checkbox"
              checked={hasAgreed}
              onChange={(e) => setHasAgreed(e.target.checked)}
              className="w-5 h-5 sm:w-4 sm:h-4 text-emerald-700 rounded focus:ring-emerald-500 mt-0.5 cursor-pointer shrink-0"
            />
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {lang === 'hi'
                ? 'मैंने सभी मंडी नियम व शर्तें पढ़ ली हैं और इनसे सहमत हूँ।'
                : 'I have read and agree to the MandiMitra agricultural fair trade conditions.'}
            </span>
          </label>
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 sm:min-h-9 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 cursor-pointer"
          >
            {lang === 'hi' ? 'बंद करें' : 'Close'}
          </button>

          <button
            type="button"
            disabled={!hasAgreed || isSaved}
            onClick={handleAccept}
            className="min-h-11 sm:min-h-10 px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 disabled:opacity-40 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
          >
            {isSaved ? <Check className="w-4 h-4 text-emerald-300" /> : <ShieldCheck className="w-4 h-4" />}
            <span>{isSaved ? 'Accepted & Saved!' : lang === 'hi' ? 'शर्तें स्वीकार करें' : 'Accept Terms & Conditions'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
