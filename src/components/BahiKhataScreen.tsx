/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useFarmer } from '../context/FarmerContext.tsx';
import { SupportedLanguage } from '../types.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import { CROPS, getCropName } from '../data/crops.ts';
import { INITIAL_MARKETS, getMandiName } from '../data/defaultMarkets.ts';
import {
  BookOpen,
  Plus,
  Download,
  Trash2,
  Calendar,
  Building2,
  IndianRupee,
  Weight,
  TrendingUp,
  FileSpreadsheet,
  X,
  Search,
  Filter,
  CheckCircle,
} from 'lucide-react';

interface BahiKhataScreenProps {
  lang: SupportedLanguage;
  onOpenLogin: () => void;
}

export const BahiKhataScreen: React.FC<BahiKhataScreenProps> = ({ lang, onOpenLogin }) => {
  const t = TRANSLATIONS[lang];
  const { farmer, dispatches, saveDispatch, deleteDispatch } = useFarmer();

  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cropFilter, setCropFilter] = useState('ALL');

  // Manual record form states (simple farmer math: Crop Value - Transport Fare = Net Payout)
  const [cropId, setCropId] = useState(CROPS[0].id);
  const [mandiName, setMandiName] = useState('Nelakondapalli AMC Market Yard');
  const [quantityQtl, setQuantityQtl] = useState('40');
  const [pricePerQtl, setPricePerQtl] = useState('2400');
  const [transportCost, setTransportCost] = useState('1200');
  const [recordDate, setRecordDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Filtered dispatches
  const filteredDispatches = useMemo(() => {
    return dispatches.filter((d) => {
      const matchSearch =
        d.mandiName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.cropName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (d.buyerName && d.buyerName.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchCrop = cropFilter === 'ALL' || d.cropId === cropFilter;
      return matchSearch && matchCrop;
    });
  }, [dispatches, searchQuery, cropFilter]);

  // Aggregated Season Metrics
  const metrics = useMemo(() => {
    let totalQty = 0;
    let totalGross = 0;
    let totalNet = 0;
    let totalExpenses = 0;

    dispatches.forEach((d) => {
      totalQty += d.quantityQtl ?? ((d.quantityKg || 0) / 100);
      totalGross += d.grossTotal || 0;
      totalNet += d.netPayout || 0;
      totalExpenses += (d.totalDeductions ?? (d.grossTotal - d.netPayout)) || 0;
    });

    return { totalQty, totalGross, totalNet, totalExpenses };
  }, [dispatches]);

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseFloat(quantityQtl) || 0;
    const rate = parseFloat(pricePerQtl) || 0;
    const trans = parseFloat(transportCost) || 0;

    const gross = Math.round(qty * rate);
    const net = Math.round(gross - trans);

    const selectedCrop = CROPS.find((c) => c.id === cropId);
    const cropNameDisplay = selectedCrop ? getCropName(selectedCrop, lang) : cropId;

    await saveDispatch({
      mandiId: 'manual',
      mandiName,
      cropId,
      cropName: cropNameDisplay,
      quantityKg: Math.max(1, Math.round(qty * 100)),
      quantityQtl: qty,
      pricePerQtl: rate,
      grossTotal: gross,
      totalDeductions: trans,
      netPayout: net,
      bestMandi: mandiName,
      bestNetReturn: net,
      transportCost: trans,
      dispatchDate: recordDate,
      buyerName: 'APMC Registered Trader',
      notes: 'Manually logged bahi-khata entry',
    });

    setIsManualModalOpen(false);
  };

  const handleExportCSV = () => {
    if (dispatches.length === 0) return;

    const headers = ['Date', 'Mandi', 'Crop', 'Quantity (Qtl)', 'Rate (Rs/Qtl)', 'Crop Value (Rs)', 'Transport Fare (Rs)', 'Cash in Hand (Rs)', 'Buyer'];
    const rows = dispatches.map((d) => [
      d.dispatchDate || d.createdAt.slice(0, 10),
      `"${d.mandiName}"`,
      `"${d.cropName}"`,
      d.quantityQtl ?? ((d.quantityKg || 0) / 100),
      d.pricePerQtl ?? ((d.bestRatePerKg || 20) * 100),
      d.grossTotal,
      d.totalDeductions ?? d.transportCost ?? 0,
      d.netPayout,
      `"${d.buyerName || 'APMC Trader'}"`,
    ]);

    const csvText = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Kisan_BahiKhata_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {t.screenLedger}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'hi' ? 'अपनी उपज बिक्री, मंडी रसीदें और डिजिटल हिसाब-किताब' : 'Your permanent digital farm ledger & APMC dispatch records'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={dispatches.length === 0}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-11 sm:min-h-9 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 shadow-2xs transition-all disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setIsManualModalOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-11 sm:min-h-9 text-xs font-bold rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.recordSale}</span>
          </button>
        </div>
      </div>

      {/* Season Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{t.totalDispatches}</span>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            {dispatches.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {lang === 'hi' ? 'दर्ज रसीदें' : 'Verified APMC receipts'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <Weight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>{t.totalSoldQty}</span>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            {metrics.totalQty.toLocaleString('en-IN')}{' '}
            <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">{t.quintal}</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            ≈ {(metrics.totalQty * 100).toLocaleString('en-IN')} kg
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <IndianRupee className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>{t.grossTotalRevenue}</span>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            ₹{metrics.totalGross.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5 tabular-nums">
            -₹{metrics.totalExpenses.toLocaleString('en-IN')} expenses
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 border border-emerald-200 dark:border-emerald-800 shadow-2xs">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{t.netTakeHome}</span>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-950 dark:text-emerald-100 tabular-nums">
            ₹{metrics.totalNet.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5 font-medium">
            {lang === 'hi' ? 'शुद्ध किसान आमदनी' : 'Realized bank payouts'}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={lang === 'hi' ? 'मंडी, फसल या खरीदार खोजें...' : 'Search by Mandi, Crop or Buyer...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full min-h-11 sm:min-h-9 pl-9 pr-3.5 py-2 text-base sm:text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white rounded-xl focus:outline-emerald-600"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={cropFilter}
            onChange={(e) => setCropFilter(e.target.value)}
            className="flex-1 sm:flex-initial min-h-11 sm:min-h-9 px-3 py-2 text-base sm:text-xs font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 rounded-xl focus:outline-emerald-600"
          >
            <option value="ALL">All Crops (सभी फसलें)</option>
            {CROPS.map((c) => (
              <option key={c.id} value={c.id}>
                {getCropName(c, lang)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Dispatches List */}
      <div className="space-y-3">
        {filteredDispatches.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-800/40">
            <FileSpreadsheet className="w-10 h-10 mx-auto text-slate-400 dark:text-slate-600 mb-2" />
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {lang === 'hi' ? 'कोई बिक्री रसीद नहीं मिली' : 'No Bahi-Khata records yet'}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1 mb-4">
              {lang === 'hi'
                ? 'मंडी भाव तुलना स्क्रीन पर "मंडी रसीद सुरक्षित करें" पर क्लिक करें या यहां पिछली बिक्री मैन्युअल रूप से जोड़ें।'
                : 'Save calculations from the Mandi Comparison screen or click "Record Past Sale" to build your dispatch diary.'}
            </p>
            <button
              type="button"
              onClick={() => setIsManualModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-11 text-xs font-bold rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.recordSale}</span>
            </button>
          </div>
        ) : (
          filteredDispatches.map((dispatch) => (
            <div
              key={dispatch.id}
              className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-2xs"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-sm font-bold text-slate-900 dark:text-white">
                        {dispatch.mandiName}
                      </strong>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        {dispatch.cropName}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {dispatch.dispatchDate || dispatch.createdAt.slice(0, 10)}
                      </span>
                      <span>•</span>
                      <span>
                        {(dispatch.quantityQtl ?? ((dispatch.quantityKg || 0) / 100)).toFixed(1)} {t.quintal} @ ₹{(dispatch.pricePerQtl || ((dispatch.bestRatePerKg || 20) * 100)).toLocaleString('en-IN')}/{t.quintal}
                      </span>
                      {dispatch.buyerName && (
                        <>
                          <span>•</span>
                          <span className="text-slate-600 dark:text-slate-300">Trader: {dispatch.buyerName}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-700/60">
                  <div className="text-left sm:text-right">
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      Gross: ₹{dispatch.grossTotal.toLocaleString('en-IN')}
                    </div>
                    <div className="text-base font-black text-emerald-950 dark:text-emerald-300 tabular-nums">
                      ₹{dispatch.netPayout.toLocaleString('en-IN')}
                      <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400 ml-1">
                        (Net)
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteDispatch(dispatch.id)}
                    title="Delete record"
                    className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 flex items-center justify-center p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Manual Dispatch Recording Modal */}
      {isManualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-xs p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {t.recordSale}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'hi' ? 'अपनी पिछली मंडी बिक्री का विवरण दर्ज करें' : 'Log a past sale manually into your ledger'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsManualModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveManual} className="space-y-3.5 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.selectCrop}
                </label>
                <select
                  value={cropId}
                  onChange={(e) => setCropId(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600"
                >
                  {CROPS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCropName(c, lang)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === 'hi' ? 'मंडी का नाम' : 'Mandi / APMC Name'}
                </label>
                <input
                  type="text"
                  list="mandi-suggestions"
                  required
                  value={mandiName}
                  onChange={(e) => setMandiName(e.target.value)}
                  placeholder="e.g. Nelakondapalli AMC, Khammam e-NAM"
                  className="w-full min-h-11 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600"
                />
                <datalist id="mandi-suggestions">
                  {INITIAL_MARKETS.map((m) => (
                    <option key={m.id} value={getMandiName(m, lang)} />
                  ))}
                  <option value="Nelakondapalli AMC Market Yard" />
                  <option value="Khammam Agricultural Market (e-NAM)" />
                  <option value="Suryapet Agricultural Market (e-NAM Hub)" />
                  <option value="Warangal (Enumamula) Mega AMC Terminal" />
                </datalist>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.quantity} ({t.quintal})
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    required
                    min="0.5"
                    step="0.5"
                    value={quantityQtl}
                    onChange={(e) => setQuantityQtl(e.target.value)}
                    className="w-full min-h-11 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.pricePerQtl} (₹)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    required
                    min="1"
                    value={pricePerQtl}
                    onChange={(e) => setPricePerQtl(e.target.value)}
                    className="w-full min-h-11 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600 tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'hi' ? 'गाड़ी किराया (₹)' : 'Transport Fare (₹)'}
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={transportCost}
                    onChange={(e) => setTransportCost(e.target.value)}
                    className="w-full min-h-11 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'hi' ? 'बिक्री तिथि' : 'Sale Date'}
                  </label>
                  <input
                    type="date"
                    required
                    value={recordDate}
                    onChange={(e) => setRecordDate(e.target.value)}
                    className="w-full min-h-11 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600"
                  />
                </div>
              </div>

              {/* Simple Cash in Hand Live Preview */}
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-900 dark:text-emerald-200">
                  {lang === 'hi' ? 'हाथ में शुद्ध बचत (फसल कीमत − किराया):' : 'Cash in Hand (Crop Value − Fare):'}
                </span>
                <strong className="text-sm font-black text-emerald-800 dark:text-emerald-300 tabular-nums">
                  ₹{Math.max(0, Math.round((parseFloat(quantityQtl) || 0) * (parseFloat(pricePerQtl) || 0) - (parseFloat(transportCost) || 0))).toLocaleString('en-IN')}
                </strong>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full min-h-12 py-3 px-4 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-sm rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  {t.saveDispatchSlip}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
