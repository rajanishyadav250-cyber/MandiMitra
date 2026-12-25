/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { SupportedLanguage, MarketCalculation } from '../types.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import { useFarmer } from '../context/FarmerContext.tsx';
import {
  Share2,
  Copy,
  Check,
  X,
  Smartphone,
  ExternalLink,
  MessageCircle,
  Sparkles,
  Users,
  QrCode,
} from 'lucide-react';

interface WhatsAppShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: SupportedLanguage;
  cropName?: string;
  totalWeightKg?: number;
  results?: MarketCalculation[];
}

export const WhatsAppShareModal: React.FC<WhatsAppShareModalProps> = ({
  isOpen,
  onClose,
  lang,
  cropName = 'Tomato (Tamatar)',
  totalWeightKg = 1000,
  results = [],
}) => {
  const { farmer } = useFarmer();
  const [shareType, setShareType] = useState<'app_website' | 'rates_calc' | 'kisan_pass'>('app_website');
  const [copied, setCopied] = useState<boolean>(false);
  const [customNote, setCustomNote] = useState<string>('');
  const [recipientPhone, setRecipientPhone] = useState<string>('');

  if (!isOpen) return null;

  const t = TRANSLATIONS[lang];
  const appUrl = typeof window !== 'undefined'
    ? window.location.origin
    : 'https://ais-pre-recr4an7scm4rkmkqokj62-791092131433.asia-northeast1.run.app';

  const bestMandi = results[0];

  const formatRupees = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Math.round(val));
  };

  // Pre-formatted messages for WhatsApp
  const generateMessage = () => {
    if (shareType === 'app_website') {
      return `🚜 *मंडिमित्र (MandiMitra) - भारत का किसान मंडी साथी ऐप एवं वेबसाइट*

किसान भाइयों और बहनों, अपनी फसल बेचने से पहले घर बैठे जानें:
✅ सभी प्रमुख एपीएमसी और स्थानीय मंडियों के आज के ताज़ा भाव
✅ गाड़ी भाड़ा, मंडी टैक्स और तुलाई काटकर शुद्ध इन-हैंड मुनाफ़ा
✅ नज़दीकी मंडी की लाइव जीपीएस दूरी और गेट पर नीलामी समय
✅ व्यापारियों से तुरंत यूपीआई/बैंक खाता भुगतान और बहीखाता

📲 *वेबसाइट खोलें या फोन ऐप में जोड़ें:*
${appUrl}

${farmer ? `प्रस्तुतकर्ता: किसान ${farmer.name} (${farmer.village || 'Nelakondapalli'}, ${farmer.state || 'Telangana'})` : 'मुफ्त व सुरक्षित ई-नाम किसान सेवा'}
${customNote ? `\n💬 संदेश: ${customNote}` : ''}`;
    }

    if (shareType === 'rates_calc') {
      return `*मंडिमित्र मंडी भाव तुलना रिपोर्ट*
फसल: *${cropName}* (${new Intl.NumberFormat('en-IN').format(totalWeightKg)} kg)

*सर्वोत्तम मुनाफ़ा देने वाली मंडी:* ${bestMandi ? bestMandi.mandiName : 'नेलकोंडपल्ली एएमसी मंडी (खम्मम)'}
कुल शुद्ध आमदनी: *${bestMandi ? formatRupees(bestMandi.netReturn) : '₹21,800'}*
प्रभावी भाव: ₹${bestMandi ? bestMandi.effectiveRatePerKg.toFixed(2) : '21.80'}/kg (भाड़ा काटकर)

*मंडियों की तुलना:*
${results.slice(0, 3).map((r, i) => `${i + 1}. ${r.mandiName} (${r.distanceKm}km) -> ₹${r.pricePerKg}/kg | शुद्ध मुनाफ़ा: ${formatRupees(r.netReturn)}`).join('\n')}

आप भी अपनी फसल का शुद्ध भाव जानें:
${appUrl}
${customNote ? `\n💬 नोट: ${customNote}` : ''}`;
    }

    return `*मंडिमित्र ई-केवाईसी एवं किसान डिजिटल गेट पास*
किसान का नाम: ${farmer?.name || 'किसान भाई'}
किसान आईडी: ${farmer?.kisanId || 'TS-KHM-NLK-2026'}
गाँव/जिला: ${farmer?.village || 'नेलकोंडपल्ली'}, ${farmer?.district || 'खम्मम'} (${farmer?.state || 'तेलंगाना'})
ई-केवाईसी स्थिति: ${farmer?.idVerification?.status === 'verified' ? 'सत्यापित (Verified)' : 'लंबित'}
दस्तावेज़: ${farmer?.idVerification?.idType.toUpperCase() || 'PM-KISAN'} (${farmer?.idVerification?.idNumber || 'PMK-XXXX'})

एपीएमसी मंडी समिति और ई-नाम डिजिटल प्लेटफॉर्म पर प्रमाणित।
${appUrl}`;
  };

  const shareText = generateMessage();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
    }
  };

  const cleanRecipientDigits = recipientPhone.replace(/\D/g, '').slice(-10);
  const whatsappHref =
    cleanRecipientDigits.length === 10
      ? `https://wa.me/91${cleanRecipientDigits}?text=${encodeURIComponent(shareText)}`
      : `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: 'MandiMitra — APMC Crop Rate Report',
        text: shareText,
        url: appUrl,
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 transition-colors max-h-[92dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-xs">
              <MessageCircle className="w-5 h-5 fill-white" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                {lang === 'hi' ? 'व्हाट्सएप पर शेयर करें' : 'Share to WhatsApp'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'hi' ? 'किसान साथियों, व्यापारियों और समूहों को 1-क्लिक में भेजें' : 'Share app link, live rates, or kisan pass directly with groups'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-lg cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Type Selector */}
        <div className="mt-4 grid grid-cols-3 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => setShareType('app_website')}
            className={`min-h-12 py-2 px-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
              shareType === 'app_website'
                ? 'bg-white dark:bg-slate-700 text-emerald-900 dark:text-emerald-200 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Smartphone className="w-4 h-4 text-emerald-600" />
            <span>{lang === 'hi' ? 'ऐप व वेबसाइट' : 'App & Website'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShareType('rates_calc')}
            className={`min-h-12 py-2 px-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
              shareType === 'rates_calc'
                ? 'bg-white dark:bg-slate-700 text-emerald-900 dark:text-emerald-200 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>{lang === 'hi' ? 'मंडी भाव व मुनाफा' : 'Mandi Rates'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShareType('kisan_pass')}
            className={`min-h-12 py-2 px-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
              shareType === 'kisan_pass'
                ? 'bg-white dark:bg-slate-700 text-emerald-900 dark:text-emerald-200 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-4 h-4 text-blue-500" />
            <span>{lang === 'hi' ? 'किसान पास' : 'Kisan Pass'}</span>
          </button>
        </div>

        {/* WhatsApp Preview Box */}
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{lang === 'hi' ? 'व्हाट्सएप संदेश पूर्वावलोकन:' : 'WhatsApp Message Preview:'}</span>
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Ready to send</span>
            </span>
          </div>

          <div className="p-3.5 bg-emerald-50/70 dark:bg-slate-950 border border-emerald-200/80 dark:border-emerald-900/60 rounded-xl text-xs text-slate-800 dark:text-slate-200 font-mono whitespace-pre-wrap max-h-56 overflow-y-auto leading-relaxed shadow-inner">
            {shareText}
          </div>

          {/* Optional recipient WhatsApp phone + custom note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {lang === 'hi' ? 'व्यापारी / किसान व्हाट्सएप नंबर (वैकल्पिक):' : 'Recipient WhatsApp No. (optional):'}
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="10-digit mobile"
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="w-full min-h-11 sm:min-h-9 px-3 py-2 text-base sm:text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-emerald-600 tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {lang === 'hi' ? 'संदेश में अपना नोट जोड़ें (वैकल्पिक):' : 'Add custom note (optional):'}
              </label>
              <input
                type="text"
                placeholder={lang === 'hi' ? 'उदा. कल सुबह 7 बजे मंडी चलेंगे...' : 'e.g., Heading to Mandi at 7 AM...'}
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                className="w-full min-h-11 sm:min-h-9 px-3 py-2 text-base sm:text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-emerald-600"
              />
            </div>
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className={`mt-5 grid grid-cols-1 ${canNativeShare ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800`}>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-12 sm:min-h-11 flex items-center justify-center gap-2 py-3 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 transition-all cursor-pointer shadow-2xs"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                  {lang === 'hi' ? 'कॉपी हो गया!' : 'Copied!'}
                </span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                <span>{lang === 'hi' ? 'कॉपी करें' : 'Copy Text'}</span>
              </>
            )}
          </button>

          {canNativeShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="min-h-12 sm:min-h-11 flex items-center justify-center gap-2 py-3 px-3 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-xs font-bold text-emerald-900 dark:text-emerald-200 transition-all cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>{lang === 'hi' ? 'अन्य ऐप्स' : 'Device Share'}</span>
            </button>
          )}

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-12 sm:min-h-11 flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-black transition-all cursor-pointer shadow-md hover:shadow-lg"
          >
            <MessageCircle className="w-4 h-4 fill-white" />
            <span>{lang === 'hi' ? 'व्हाट्सएप पर भेजें' : 'WhatsApp'}</span>
          </a>
        </div>

        {/* Quick share hint */}
        <p className="mt-3 text-center text-[11px] text-slate-400 dark:text-slate-500">
          {lang === 'hi'
            ? '💡 टिप: अपने किसान व्हाट्सएप ग्रुप या आढ़तिया व्यापारी को सीधा भेजें'
            : '💡 Tip: Share directly into your local Kisan WhatsApp Groups and APMC Trader chats'}
        </p>
      </div>
    </div>
  );
};
