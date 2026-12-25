/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useFarmer } from '../context/FarmerContext.tsx';
import { SupportedLanguage, PreBookingContract, Mandi, Crop } from '../types.ts';
import { CROPS, getCropName } from '../data/crops.ts';
import { INITIAL_MARKETS, getMandiName } from '../data/defaultMarkets.ts';
import { QrMatrixSvg } from './QrMatrixSvg.tsx';
import {
  Lock,
  Unlock,
  ShieldCheck,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  FileCheck,
  Printer,
  Share2,
  X,
  Plus,
  ArrowRight,
  TrendingDown,
  Building2,
  User,
  Sparkles,
  Award,
} from 'lucide-react';

interface PreBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: SupportedLanguage;
  defaultCropId?: string;
  defaultMandiId?: string;
  defaultQuantityKg?: number;
  markets?: Mandi[];
  crops?: Crop[];
}

export const PreBookingModal: React.FC<PreBookingModalProps> = ({
  isOpen,
  onClose,
  lang,
  defaultCropId = 'tomato',
  defaultMandiId = 'market2',
  defaultQuantityKg = 5000,
  markets = INITIAL_MARKETS,
  crops = CROPS,
}) => {
  const { farmer, preBookings, createPreBooking, redeemPreBooking, cancelPreBooking } = useFarmer();

  const [activeTab, setActiveTab] = useState<'create' | 'contracts'>('create');
  const [selectedCropId, setSelectedCropId] = useState<string>(defaultCropId);
  const [selectedMandiId, setSelectedMandiId] = useState<string>(defaultMandiId);
  const [quantityKg, setQuantityKg] = useState<number>(defaultQuantityKg);
  const [deliveryDate, setDeliveryDate] = useState<string>(() => {
    const tomorrow = new Date(Date.now() + 86400000);
    return tomorrow.toISOString().slice(0, 10);
  });
  const [deliveryTimeSlot, setDeliveryTimeSlot] = useState<string>('06:30 AM - 11:30 AM');
  const [selectedContractForSlip, setSelectedContractForSlip] = useState<PreBookingContract | null>(null);
  const [isSuccessNotice, setIsSuccessNotice] = useState<boolean>(false);
  const [redeemedNotice, setRedeemedNotice] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setSelectedCropId(defaultCropId);
      setSelectedMandiId(defaultMandiId);
      setQuantityKg(defaultQuantityKg);
    }
  }, [isOpen, defaultCropId, defaultMandiId, defaultQuantityKg]);

  if (!isOpen) return null;

  const crop = crops.find((c) => c.id === selectedCropId) || crops[0];
  const mandi = markets.find((m) => m.id === selectedMandiId) || markets[0];

  // Current peak benchmark price to lock (crop + mandi aware)
  const cropPriceRange = crop.priceRanges?.[mandi.id];
  const cropDefaultPrice = crop.defaultPrices?.[mandi.id];
  const lockedPricePerKg =
    cropPriceRange?.maxPrice ??
    (cropDefaultPrice
      ? Number((cropDefaultPrice * 1.08).toFixed(1))
      : mandi.maxPricePerKg || (mandi.pricePerKg ? Number((mandi.pricePerKg * 1.05).toFixed(1)) : 28.5));
  const lockedPricePerQtl = Math.round(lockedPricePerKg * 100);
  const safeQuantityKg = Math.max(10, quantityKg || 0);
  const quantityQuintals = Math.round((safeQuantityKg / 100) * 10) / 10;
  const guaranteedGrossTotal = Math.round(safeQuantityKg * lockedPricePerKg);

  // Default buyer for this mandi
  const primaryBuyer = mandi.buyers[0] || {
    name: 'Telangana Krishi Wholesale Co.',
    apmcLicenseNo: 'APMC-KHM-W101',
    procurementCounter: 'Platform 1, Shed A',
  };

  const handleCreateContract = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await createPreBooking({
      userId: farmer?.id || 'guest',
      farmerName: farmer?.name || 'Kisan Mitra',
      farmerPhone: farmer?.phone || '',
      cropId: selectedCropId,
      cropName: getCropName(crop, lang),
      mandiId: selectedMandiId,
      mandiName: getMandiName(mandi, lang),
      quantityKg: safeQuantityKg,
      quantityQuintals,
      lockedPricePerKg,
      lockedPricePerQuintal: lockedPricePerQtl,
      guaranteedGrossTotal,
      buyerName: primaryBuyer.name,
      buyerLicenseNo: primaryBuyer.apmcLicenseNo,
      buyerCounter: primaryBuyer.procurementCounter,
      deliverySlotDate: deliveryDate,
      deliverySlotTime: deliveryTimeSlot,
      status: 'active',
      downsideProtectionPercent: 100,
      expiresAt: new Date(Date.now() + 86400000 * 2).toISOString(),
    });

    setSelectedContractForSlip(created);
    setActiveTab('contracts');
    setIsSuccessNotice(true);
    setTimeout(() => setIsSuccessNotice(false), 4000);
  };

  const handleRedeem = async (contractId: string) => {
    await redeemPreBooking(contractId);
    setRedeemedNotice(
      lang === 'hi'
        ? '✓ अनुबंध सफलतापूर्वक रिडीम हुआ! मूल्य सुरक्षा द्वारा बचाई गई राशि बही-खाता डायरी में दर्ज कर दी गई है।'
        : '✓ Contract successfully redeemed at gate! Saved money has been logged into your Ledger.'
    );
    setTimeout(() => setRedeemedNotice(''), 5000);
  };

  const handlePrintSlip = () => {
    window.print();
  };

  const formatRupees = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Math.round(val));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-w-2xl w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-md shrink-0">
              <Lock className="w-5 h-5 text-emerald-200" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                  {lang === 'hi' ? 'फसल अग्रिम मूल्य लॉक (Pre-Booking)' : 'Crop Pre-Booking & Price Lock'}
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  {lang === 'hi' ? 'मूल्य सुरक्षा गारंटी' : 'Price Crash Protection'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'hi'
                  ? 'मंडी में भाव गिरने से पहले आज का उच्चतम भाव लॉक करें और गारंटीशुदा भुगतान पाएं'
                  : 'Lock high rates before market crashes due to peak arrival gluts'}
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

        {/* Tab switch */}
        <div className="mt-4 flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`flex-1 min-h-11 sm:min-h-9 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'create'
                ? 'bg-white dark:bg-slate-700 text-emerald-950 dark:text-emerald-200 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5 text-emerald-600" />
            <span>{lang === 'hi' ? 'नया मूल्य लॉक' : 'New Price Lock'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('contracts')}
            className={`flex-1 min-h-11 sm:min-h-9 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'contracts'
                ? 'bg-white dark:bg-slate-700 text-emerald-950 dark:text-emerald-200 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileCheck className="w-3.5 h-3.5 text-amber-500" />
            <span>
              {lang === 'hi' ? `सक्रिय अनुबंध (${preBookings.length})` : `My Contracts (${preBookings.length})`}
            </span>
          </button>
        </div>

        {isSuccessNotice && (
          <div className="mt-3 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              {lang === 'hi'
                ? '🎉 फसल का मूल्य सफलतापूर्वक लॉक कर दिया गया है! डिजिटल टोकन रसीद तैयार है।'
                : '🎉 Crop price successfully locked! Digital token slip generated below.'}
            </span>
          </div>
        )}

        {redeemedNotice && (
          <div className="mt-3 p-3 rounded-xl bg-blue-50 dark:bg-blue-950 border border-blue-300 dark:border-blue-800 text-blue-900 dark:text-blue-200 text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
            <span>{redeemedNotice}</span>
          </div>
        )}

        {/* TAB 1: CREATE PRICE LOCK CONTRACT */}
        {activeTab === 'create' && (
          <form onSubmit={handleCreateContract} className="mt-4 space-y-4">
            {/* Why Pre-Book Explainer Banner */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 border border-emerald-200 dark:border-emerald-800/80 text-xs">
              <div className="flex items-center gap-2 font-bold text-emerald-950 dark:text-emerald-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  {lang === 'hi'
                    ? 'कीमत घटने का जोखिम 0% (Downside Market Crash Shield)'
                    : '100% Guaranteed Downside Crash Protection'}
                </span>
              </div>
              <p className="text-[11px] text-emerald-800 dark:text-emerald-300 mt-1 leading-relaxed">
                {lang === 'hi'
                  ? 'मंडी में दोपहर के समय बंपर आवक से भाव अक्सर ₹2-4/kg गिर जाते हैं। प्री-बुकिंग करने पर लाइसेंस प्राप्त आढ़ती/व्यापारी आपके लॉक किए गए मूल्य का भुगतान करने के लिए कानूनी रूप से बाध्य रहता है।'
                  : 'APMC modal prices often fall by 10-25% during peak afternoon arrivals. With pre-booking, the licensed buyer is legally contract-bound to honor your locked price upon arrival.'}
              </p>
            </div>

            {/* Selection Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Crop Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === 'hi' ? 'फसल चुनें' : 'Select Commodity / Crop'}
                </label>
                <select
                  value={selectedCropId}
                  onChange={(e) => setSelectedCropId(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 text-base sm:text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {crops.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCropName(c, lang)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Mandi Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === 'hi' ? 'गंतव्य एपीएमसी मंडी' : 'Destination APMC Mandi'}
                </label>
                <select
                  value={selectedMandiId}
                  onChange={(e) => setSelectedMandiId(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 text-base sm:text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {markets.map((m) => (
                    <option key={m.id} value={m.id}>
                      {getMandiName(m, lang)} ({m.distanceKm} km)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quantity Input */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {lang === 'hi' ? 'सुरक्षित करने हेतु मात्रा (Quantity in kg)' : 'Consignment Quantity (kg)'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  min="10"
                  step="50"
                  value={quantityKg || ''}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setQuantityKg(isNaN(val) ? 0 : Math.max(0, val));
                  }}
                  onBlur={() => {
                    if (!quantityKg || quantityKg < 10) {
                      setQuantityKg(10);
                    }
                  }}
                  className="flex-1 min-h-11 px-3 py-2 text-base sm:text-sm font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                />
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-800 shrink-0">
                  = {quantityQuintals} {lang === 'hi' ? 'क्विंटल' : 'Quintals'}
                </span>
              </div>
            </div>

            {/* Delivery Date & Time Slot */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === 'hi' ? 'मंडी आगमन तिथि' : 'Scheduled Arrival Date'}
                </label>
                <input
                  type="date"
                  value={deliveryDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 text-base sm:text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === 'hi' ? 'गेट स्लॉट समय' : 'Gate Weighbridge Slot'}
                </label>
                <select
                  value={deliveryTimeSlot}
                  onChange={(e) => setDeliveryTimeSlot(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 text-base sm:text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="06:00 AM - 09:00 AM">06:00 AM - 09:00 AM (Early Priority)</option>
                  <option value="09:00 AM - 12:00 PM">09:00 AM - 12:00 PM (Morning Peak)</option>
                  <option value="12:00 PM - 03:00 PM">12:00 PM - 03:00 PM (Afternoon)</option>
                  <option value="03:00 PM - 06:00 PM">03:00 PM - 06:00 PM (Evening)</option>
                </select>
              </div>
            </div>

            {/* Price Lock Guarantee Summary Card */}
            <div className="p-4 rounded-2xl bg-slate-900 text-white border border-emerald-500 shadow-md space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs uppercase font-extrabold tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? 'मूल्य लॉक अनुबंध सारांश' : 'Price Lock Summary'}</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950">
                  Protected
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block">
                    {lang === 'hi' ? 'गारंटीशुदा लॉक भाव' : 'Guaranteed Price'}
                  </span>
                  <strong className="text-base text-emerald-400 font-black">
                    ₹{lockedPricePerKg}/kg
                  </strong>
                  <span className="text-[10px] text-slate-400 block">(₹{lockedPricePerQtl}/qtl)</span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block">
                    {lang === 'hi' ? 'कुल न्यूनतम भुगतान' : 'Guaranteed Gross'}
                  </span>
                  <strong className="text-base text-amber-300 font-black">
                    {formatRupees(guaranteedGrossTotal)}
                  </strong>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 block">
                    {lang === 'hi' ? 'अनुबंधित क्रेता' : 'Contracted Buyer'}
                  </span>
                  <strong className="text-xs text-white truncate block">
                    {primaryBuyer.name}
                  </strong>
                  <span className="text-[10px] text-slate-400 block">{primaryBuyer.apmcLicenseNo}</span>
                </div>
              </div>

              <p className="text-[10px] text-emerald-200/90 leading-relaxed border-t border-slate-800/80 pt-2">
                {lang === 'hi'
                  ? '🔒 यदि मंडी गेट पर पहुंचते समय हाजिर भाव गिरकर ₹20/kg भी हो जाता है, तो भी आपको पूरा ₹' +
                    lockedPricePerKg +
                    '/kg मिलेगा।'
                  : '🔒 Even if spot arrival prices crash upon entry, your ₹' +
                    lockedPricePerKg +
                    '/kg rate is 100% guaranteed under APMC fair trade rules.'}
              </p>
            </div>

            {/* Action Button */}
            <div className="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-11 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
              </button>

              <button
                type="submit"
                className="min-h-12 px-6 py-3 rounded-2xl bg-emerald-800 hover:bg-emerald-900 active:scale-[0.99] text-white font-black text-xs shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-4 h-4 text-emerald-300" />
                <span>
                  {lang === 'hi'
                    ? 'भाव लॉक करें व डिजिटल टोकन पाएं'
                    : 'Lock Price & Generate Digital Token'}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: ACTIVE PRE-BOOKING CONTRACTS & TOKENS */}
        {activeTab === 'contracts' && (
          <div className="mt-4 space-y-4">
            {preBookings.length === 0 ? (
              <div className="text-center py-8 p-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 space-y-2">
                <Lock className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700" />
                <p className="text-xs">
                  {lang === 'hi' ? 'कोई सक्रिय प्री-बुकिंग अनुबंध नहीं है।' : 'No active pre-booking contracts found.'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('create')}
                  className="min-h-11 px-4 py-2 bg-emerald-800 text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  {lang === 'hi' ? 'फसल का भाव लॉक करें' : 'Lock Crop Price Now'}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {preBookings.map((contract) => (
                  <div
                    key={contract.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      contract.status === 'active'
                        ? 'border-emerald-500 dark:border-emerald-600 bg-white dark:bg-slate-800 shadow-sm'
                        : contract.status === 'redeemed'
                        ? 'border-blue-300 dark:border-blue-900 bg-blue-50/40 dark:bg-slate-800/80'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 opacity-60'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-700">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-xs text-emerald-800 dark:text-emerald-300">
                          {contract.id}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            contract.status === 'active'
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                              : contract.status === 'redeemed'
                              ? 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {contract.status.toUpperCase()}
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {lang === 'hi' ? 'आगमन' : 'Slot'}: {contract.deliverySlotDate} ({contract.deliverySlotTime})
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 block">
                          {lang === 'hi' ? 'फसल' : 'Crop'}
                        </span>
                        <strong className="text-slate-900 dark:text-white truncate block">
                          {contract.cropName}
                        </strong>
                      </div>

                      <div>
                        <span className="text-[10px] text-slate-400 block">
                          {lang === 'hi' ? 'मात्रा' : 'Quantity'}
                        </span>
                        <strong className="text-slate-900 dark:text-white">
                          {contract.quantityQuintals} qtl ({contract.quantityKg} kg)
                        </strong>
                      </div>

                      <div>
                        <span className="text-[10px] text-slate-400 block">
                          {lang === 'hi' ? 'सुरक्षित लॉक भाव' : 'Locked Price'}
                        </span>
                        <strong className="text-emerald-700 dark:text-emerald-400 font-bold">
                          ₹{contract.lockedPricePerKg}/kg (₹{contract.lockedPricePerQuintal}/qtl)
                        </strong>
                      </div>

                      <div>
                        <span className="text-[10px] text-slate-400 block">
                          {lang === 'hi' ? 'गारंटीशुदा कुल' : 'Guaranteed Gross'}
                        </span>
                        <strong className="text-amber-600 dark:text-amber-400 font-black">
                          {formatRupees(contract.guaranteedGrossTotal)}
                        </strong>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {contract.mandiName} · {contract.buyerName} ({contract.buyerCounter})
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                        {contract.status === 'active' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRedeem(contract.id)}
                              className="min-h-11 sm:min-h-8 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{lang === 'hi' ? 'गेट पर रिडीम करें' : 'Redeem at Gate'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => cancelPreBooking(contract.id)}
                              className="min-h-11 sm:min-h-8 px-3 py-1.5 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 rounded-lg text-xs font-bold transition-all cursor-pointer"
                            >
                              {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => setSelectedContractForSlip(contract)}
                          className="min-h-11 sm:min-h-8 px-3 py-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                        >
                          <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{lang === 'hi' ? 'टोकन पर्ची' : 'View Token'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Selected Contract Digital Gate Slip Display */}
            {selectedContractForSlip && (
              <div className="mt-5 p-5 rounded-3xl bg-slate-50 dark:bg-slate-800/80 border-2 border-emerald-600/70 shadow-xl space-y-4 printable-slip">
                <div className="flex items-center justify-between pb-3 border-b border-emerald-600/30">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      MANDIMITRA e-NAM VERIFIED PRE-BOOKING SLIP
                    </span>
                    <h4 className="text-base font-black text-slate-900 dark:text-white">
                      {lang === 'hi' ? 'डिजिटल मूल्य सुरक्षा गेट टोकन' : 'Digital Price Lock Gate Token'}
                    </h4>
                  </div>
                  <div className="w-16 h-16 bg-white p-1 rounded-xl shadow-xs border border-slate-200 flex items-center justify-center shrink-0">
                    <QrMatrixSvg
                      value={selectedContractForSlip.contractTokenHash || selectedContractForSlip.id}
                      size={56}
                      className="w-full h-full"
                      ariaLabel="Gate Token QR"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Contract Token ID</span>
                    <strong className="font-mono text-emerald-800 dark:text-emerald-300">
                      {selectedContractForSlip.id}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Farmer Name</span>
                    <strong>{selectedContractForSlip.farmerName}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Commodity & Quantity</span>
                    <strong>
                      {selectedContractForSlip.cropName} ({selectedContractForSlip.quantityQuintals} qtl)
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Guaranteed Locked Rate</span>
                    <strong className="text-emerald-700 dark:text-emerald-400 font-black">
                      ₹{selectedContractForSlip.lockedPricePerKg}/kg (₹{selectedContractForSlip.lockedPricePerQuintal}/qtl)
                    </strong>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  ✓ Legal Guarantee: Licensed buyer <strong>{selectedContractForSlip.buyerName}</strong> is contractually
                  obligated to honor ₹{selectedContractForSlip.lockedPricePerKg}/kg upon delivery at gate on{' '}
                  {selectedContractForSlip.deliverySlotDate}.
                </div>

                <div className="grid grid-cols-2 sm:flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handlePrintSlip}
                    className="min-h-11 sm:min-h-9 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'प्रिंट रसीद' : 'Print Slip'}</span>
                  </button>
                  <a
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                      `🌾 MandiMitra Pre-Booking Token Slip\nContract: ${selectedContractForSlip.id}\nCrop: ${selectedContractForSlip.cropName}\nLocked Price: ₹${selectedContractForSlip.lockedPricePerKg}/kg\nGuaranteed Gross: ₹${selectedContractForSlip.guaranteedGrossTotal}\nBuyer: ${selectedContractForSlip.buyerName}\nDelivery: ${selectedContractForSlip.deliverySlotDate}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-11 sm:min-h-9 px-3.5 py-2 bg-[#25D366] hover:bg-[#20bd5a] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span>APMC & e-NAM Fair Price Assurance Protocol</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 sm:min-h-8 px-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:underline cursor-pointer"
          >
            {lang === 'hi' ? 'बंद करें' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
