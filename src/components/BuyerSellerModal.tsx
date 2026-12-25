/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { BuyerProfile, SupportedLanguage, ConsignmentDetails } from '../types.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import {
  Users,
  Building2,
  Phone,
  ShieldCheck,
  CheckCircle2,
  X,
  CreditCard,
  TrendingUp,
  MapPin,
  Star,
  Package,
  Search,
} from 'lucide-react';

interface BuyerSellerModalProps {
  isOpen: boolean;
  onClose: () => void;
  mandiName: string;
  mandiTier?: string;
  buyers: BuyerProfile[];
  consignment: ConsignmentDetails;
  farmerName?: string;
  kisanId?: string;
  lang: SupportedLanguage;
}

type BuyerTypeFilter = 'all' | BuyerProfile['type'];

export const BuyerSellerModal: React.FC<BuyerSellerModalProps> = ({
  isOpen,
  onClose,
  mandiName,
  mandiTier,
  buyers,
  consignment,
  farmerName,
  kisanId,
  lang,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<BuyerTypeFilter>('all');

  const isHi = lang === 'hi';
  const t = TRANSLATIONS[lang];

  const filteredBuyers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return buyers.filter((b) => {
      if (typeFilter !== 'all' && b.type !== typeFilter) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.apmcLicenseNo.toLowerCase().includes(q) ||
        b.contactPerson.toLowerCase().includes(q) ||
        b.procurementCounter.toLowerCase().includes(q)
      );
    });
  }, [buyers, searchQuery, typeFilter]);

  const maxWeeklyTons = useMemo(
    () => Math.max(...buyers.map((b) => b.procurementDemandTonsPerWeek || 0), 100),
    [buyers]
  );

  if (!isOpen) return null;

  const filterChips: { id: BuyerTypeFilter; label: string }[] = [
    { id: 'all', label: isHi ? `सभी (${buyers.length})` : `All (${buyers.length})` },
    { id: 'wholesaler', label: isHi ? 'थोक खरीदार' : 'Wholesaler' },
    { id: 'exporter', label: isHi ? 'निर्यातक / ग्रेडिंग' : 'Exporter' },
    { id: 'commission_agent', label: isHi ? 'आढ़ती / कमीशन' : 'Commission Agent' },
    { id: 'processor', label: isHi ? 'प्रोसेसर / मिल' : 'Processor' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-2xl w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto transition-colors">
        <div className="flex items-start justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white leading-tight tracking-tight">
                {mandiName} — {t.buyerDirectoryTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {mandiTier || 'Telangana AMC Regulated Yard'} · {buyers.length}{' '}
                {isHi ? 'लाइसेंसधारी सक्रिय खरीदार' : 'Licensed AMC Buyers Procuring Today'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-lg cursor-pointer shrink-0"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Consignment & Seller Summary Bar */}
        <div className="mt-4 p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
          <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white mb-2">
            <span className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300">
              <Package className="w-3.5 h-3.5" />
              <span>{isHi ? 'विक्रेता (किसान) खेप पर्ची' : 'Seller Consignment Gate Entry'}</span>
            </span>
            <span className="font-mono text-slate-600 dark:text-slate-400 text-[11px]">{consignment.lotNumber}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-slate-600 dark:text-slate-300 pt-1">
            <div>
              <span className="text-slate-400 dark:text-slate-500 block text-[10px]">
                {isHi ? 'किसान / विक्रेता:' : 'Seller:'}
              </span>
              <strong className="text-slate-800 dark:text-slate-200">{farmerName || 'Registered Farmer'}</strong>
            </div>
            <div>
              <span className="text-slate-400 dark:text-slate-500 block text-[10px]">Kisan ID:</span>
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {kisanId || 'TS-KHM-NLK-2026'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 dark:text-slate-500 block text-[10px]">
                {isHi ? 'गुणवत्ता ग्रेड:' : 'Quality Grade:'}
              </span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400 uppercase">
                {consignment.qualityGrade.replace('_', ' ')}
              </span>
            </div>
            <div>
              <span className="text-slate-400 dark:text-slate-500 block text-[10px]">
                {isHi ? 'पैकिंग:' : 'Packing:'}
              </span>
              <span className="capitalize">{consignment.packagingType.replace('_', ' ')}</span>
            </div>
          </div>
        </div>

        {/* AMC Payment & Electronic Weighbridge Guarantee Strip */}
        <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-900/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-900 dark:text-emerald-200">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>
              {isHi
                ? 'ई-नाम एस्क्रो व डिजिटल कांटा सत्यापन (कोई छुपी कटौती नहीं)'
                : 'e-NAM & AMC Verified Weighment · Zero Unauthorized Deductions'}
            </span>
          </span>
          <span className="font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase">
            APMC Verified
          </span>
        </div>

        {/* Search & Buyer Category Filter */}
        {buyers.length > 0 && (
          <div className="mt-4 space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isHi
                    ? 'खरीदार नाम, लाइसेंस नं. या शेड खोजें...'
                    : 'Search buyer firm, APMC license, or procurement counter...'
                }
                className="w-full min-h-11 sm:min-h-9 pl-8 pr-3 py-2 text-base sm:text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-emerald-600"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {filterChips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setTypeFilter(chip.id)}
                  className={`min-h-10 sm:min-h-8 px-3 py-1.5 rounded-lg text-xs sm:text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 border ${
                    typeFilter === chip.id
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Buyer List Cards */}
        <div className="mt-4 space-y-3">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isHi ? 'पंजीकृत मंडी खरीदार व संपर्क' : 'Verified APMC Buyers & Trade Bidders'} ({filteredBuyers.length})
          </h4>

          {filteredBuyers.length === 0 ? (
            <div className="py-8 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
              {isHi
                ? 'इस श्रेणी या खोज से कोई खरीदार नहीं मिला।'
                : 'No licensed buyers match this filter in this market yard.'}
            </div>
          ) : (
            filteredBuyers.map((buyer) => {
              const capacityPct = Math.min(
                100,
                Math.max(15, Math.round(((buyer.procurementDemandTonsPerWeek || 0) / maxWeeklyTons) * 100))
              );

              return (
                <div
                  key={buyer.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/80 hover:border-emerald-400 dark:hover:border-emerald-700 transition-colors space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Building2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                        <h5 className="font-bold text-slate-900 dark:text-white text-sm">
                          {buyer.name}
                        </h5>
                        <div className="flex items-center gap-0.5 text-amber-500 text-xs font-bold tabular-nums">
                          <Star className="w-3 h-3 fill-amber-400" />
                          <span>{buyer.rating.toFixed(1)}</span>
                        </div>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-2">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {isHi ? buyer.typeLabelHi : buyer.typeLabelEn}
                        </span>
                        <span>·</span>
                        <span className="font-mono text-[11px] bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded">
                          {buyer.apmcLicenseNo}
                        </span>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 self-start sm:self-auto shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        {buyer.activeStatus === 'actively_buying'
                          ? isHi ? 'आज खरीद चालू' : 'Actively Buying'
                          : isHi ? 'उच्च मांग' : 'High Volume Demand'}
                      </span>
                    </div>
                  </div>

                  {/* Trade Details Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2.5 border-t border-slate-100 dark:border-slate-700/60 text-xs">
                    <div className="flex items-start gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 block">
                          {t.buyerPaymentTerms}
                        </span>
                        <strong className="text-slate-800 dark:text-slate-200">
                          {isHi ? buyer.paymentSpeedLabelHi : buyer.paymentSpeedLabelEn}
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-start gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                      <div className="w-full">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 block">
                          {t.weeklyDemand}
                        </span>
                        <strong className="text-slate-800 dark:text-slate-200 tabular-nums">
                          {new Intl.NumberFormat('en-IN').format(buyer.procurementDemandTonsPerWeek)} Tons / wk
                        </strong>
                        <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                          <div
                            style={{ width: `${capacityPct}%` }}
                            className="h-full bg-emerald-600 dark:bg-emerald-500 rounded-full"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 block">
                          {t.procurementBay}
                        </span>
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {buyer.procurementCounter}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Contact Desk & Call CTA */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-700/40 text-xs text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-400 dark:text-slate-500">
                        {isHi ? 'खरीद अधिकारी:' : 'Desk Officer:'}
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{buyer.contactPerson}</span>
                    </div>
                    <a
                      href={`tel:${buyer.contactPhone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 min-h-11 sm:min-h-8 px-3.5 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/70 border border-emerald-200 dark:border-emerald-800 font-bold text-emerald-800 dark:text-emerald-300 tabular-nums transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{buyer.contactPhone}</span>
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="mt-5 flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-11 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};
