/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useFarmer } from '../context/FarmerContext.tsx';
import { MarketComparisonRecord, SupportedLanguage } from '../types.ts';
import { CROPS, getCropName } from '../data/crops.ts';
import {
  History,
  Lock,
  LogIn,
  LogOut,
  Search,
  Filter,
  Trophy,
  TrendingUp,
  Calendar,
  Scale,
  Package,
  Truck,
  IndianRupee,
  ChevronDown,
  ChevronUp,
  Trash2,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  UserCheck,
  Mail,
  ArrowRight,
  SlidersHorizontal,
  Target,
  FileText,
  Edit3,
  Check,
  Cloud,
  HardDrive,
  X,
} from 'lucide-react';

type CropCategory = 'vegetable' | 'grain' | 'spice' | 'pulse' | 'cash';

const CROP_CATEGORY_LABELS: Record<CropCategory, { en: string; hi: string }> = {
  vegetable: { en: 'Vegetables', hi: 'सब्ज़ियां (Vegetables)' },
  grain: { en: 'Grains & Cereals', hi: 'अनाज (Grains)' },
  spice: { en: 'Spices', hi: 'मसाले (Spices)' },
  pulse: { en: 'Pulses & Legumes', hi: 'दालें (Pulses)' },
  cash: { en: 'Cash & Oilseed Crops', hi: 'नकदी व तिलहन (Cash Crops)' },
};

const CROP_CATEGORIES: CropCategory[] = ['vegetable', 'grain', 'spice', 'pulse', 'cash'];

interface ComparisonHistoryScreenProps {
  lang: SupportedLanguage;
  onOpenLogin: () => void;
  onNewComparison: () => void;
  onLoadComparison: (record: MarketComparisonRecord) => void;
}

export const ComparisonHistoryScreen: React.FC<ComparisonHistoryScreenProps> = ({
  lang,
  onOpenLogin,
  onNewComparison,
  onLoadComparison,
}) => {
  const {
    farmer,
    firebaseUser,
    isAuthenticated,
    isLoadingHistory,
    comparisonHistory,
    deleteComparisonHistory,
    updateComparisonNote,
    loginWithGoogle,
    logout,
  } = useFarmer();

  const [searchQuery, setSearchQuery] = useState('');
  const [cropFilter, setCropFilter] = useState('ALL');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  // Inline Auth Gate state when logged out
  const [authError, setAuthError] = useState('');
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);

  const isHi = lang === 'hi';

  const formatRupees = (val: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Math.round(val || 0));

  const formatDateTime = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleString(isHi ? 'en-IN' : 'en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const toggleExpand = (id: string, defaultExpanded: boolean) => {
    setExpandedIds((prev) => {
      const current = prev[id] !== undefined ? prev[id] : defaultExpanded;
      return { ...prev, [id]: !current };
    });
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setIsSubmittingAuth(true);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setAuthError(
        isHi
          ? 'गूगल साइन-इन पॉपअप ब्लॉक हुआ या विफल रहा। कृपया नीचे मोबाइल OTP लॉगिन आज़माएँ।'
          : err?.message || 'Google sign-in popup was blocked or failed. Use Mobile OTP login below.'
      );
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  // Map cropId -> category & count comparisons by crop and category
  const cropCategoryMap = useMemo(() => {
    const map: Record<string, CropCategory> = {};
    for (const crop of CROPS) {
      map[crop.id] = crop.category;
    }
    return map;
  }, []);

  const { categoryCounts, cropCounts, customCropsFromHistory } = useMemo(() => {
    const catCounts: Record<string, number> = {};
    const itemCounts: Record<string, number> = {};
    const customMap = new Map<string, string>();

    for (const item of comparisonHistory) {
      itemCounts[item.cropId] = (itemCounts[item.cropId] || 0) + 1;
      const cat = cropCategoryMap[item.cropId];
      if (cat) {
        catCounts[cat] = (catCounts[cat] || 0) + 1;
      } else {
        catCounts.custom = (catCounts.custom || 0) + 1;
        if (!customMap.has(item.cropId)) {
          customMap.set(item.cropId, item.cropName);
        }
      }
    }

    return {
      categoryCounts: catCounts,
      cropCounts: itemCounts,
      customCropsFromHistory: Array.from(customMap.entries()).map(([id, name]) => ({ id, name })),
    };
  }, [comparisonHistory, cropCategoryMap]);

  const hasActiveFilters = cropFilter !== 'ALL' || searchQuery.trim().length > 0;

  const resetFilters = () => {
    setCropFilter('ALL');
    setSearchQuery('');
  };

  // Filtered history records
  const filteredHistory = useMemo(() => {
    return comparisonHistory.filter((item) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.cropName.toLowerCase().includes(q) ||
        item.bestMandiName.toLowerCase().includes(q) ||
        item.lotNumber.toLowerCase().includes(q) ||
        item.enteredMarkets.some((m) => m.mandiName.toLowerCase().includes(q));

      let matchesCrop = true;
      if (cropFilter === 'cat:custom') {
        matchesCrop = !cropCategoryMap[item.cropId];
      } else if (cropFilter.startsWith('cat:')) {
        const targetCategory = cropFilter.slice(4);
        matchesCrop = cropCategoryMap[item.cropId] === targetCategory;
      } else if (cropFilter !== 'ALL') {
        matchesCrop = item.cropId === cropFilter;
      }

      return matchesSearch && matchesCrop;
    });
  }, [comparisonHistory, searchQuery, cropFilter, cropCategoryMap]);

  // Summary KPIs
  const kpis = useMemo(() => {
    const totalCount = comparisonHistory.length;
    const totalKg = comparisonHistory.reduce((acc, c) => acc + (c.totalWeightKg || 0), 0);
    const highestNet = comparisonHistory.reduce((max, c) => Math.max(max, c.bestNetReturn || 0), 0);
    const totalAdvantage = comparisonHistory.reduce((acc, c) => acc + (c.profitAdvantageInr || 0), 0);
    return { totalCount, totalKg, highestNet, totalAdvantage };
  }, [comparisonHistory]);

  // AUTHENTICATION GATE WHEN LOGGED OUT
  if (!isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto py-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden">
          <div className="p-6 sm:p-8 bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white">
            <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-md mb-4">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              {isHi ? 'तुलना इतिहास देखने के लिए लॉगिन करें' : 'Sign In to View Comparison History'}
            </h2>
            <p className="text-sm text-emerald-100 mt-1.5 max-w-xl">
              {isHi
                ? 'लॉगिन करने के बाद आपकी हर मंडी तुलना — दर्ज किए गए विवरण और प्राप्त शुद्ध लाभ परिणाम — आपके खाते में सुरक्षित रहते हैं।'
                : 'Log in to securely store and review every past market comparison, including all details entered and the ranked net-profit results obtained.'}
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            {/* 1-Click Google Sign-In */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSubmittingAuth}
              className="w-full min-h-12 flex items-center justify-center gap-3 py-3.5 px-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold text-sm shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>{isHi ? 'Google खाते से तुरंत लॉगिन करें' : 'Continue with Google'}</span>
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200 dark:border-slate-800" />
              </div>
              <div className="relative flex justify-center text-xs uppercase font-bold">
                <span className="bg-white dark:bg-slate-900 px-3 text-slate-400">
                  {isHi ? 'या मोबाइल OTP से लॉगिन करें' : 'Or sign in with Mobile OTP'}
                </span>
              </div>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium">
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={onOpenLogin}
              className="w-full min-h-12 py-3.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              <span>{isHi ? 'मोबाइल OTP या प्रोफ़ाइल से लॉगिन करें' : 'Sign In with Mobile OTP or Profile'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Authenticated User Header & Actions */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src={farmer?.photoUrl || '/images/farmer_avatar_ramesh_1793445389129.jpg'}
              alt={farmer?.name || 'User'}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-2xl object-cover border-2 border-emerald-500 shadow-xs shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {isHi ? 'पिछली मंडी तुलना इतिहास' : 'Past Market Comparison History'}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                    firebaseUser
                      ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                      : 'bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                  }`}
                >
                  {firebaseUser ? <Cloud className="w-3 h-3" /> : <HardDrive className="w-3 h-3" />}
                  <span>
                    {firebaseUser
                      ? isHi ? 'क्लाउड सिंक सक्रिय' : 'Cloud Synced'
                      : isHi ? 'स्थानीय सत्र' : 'Local Profile Session'}
                  </span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                  {farmer?.name || firebaseUser?.displayName || 'Authenticated User'}
                </span>
                {(firebaseUser?.email || farmer?.email) && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      {firebaseUser?.email || farmer?.email}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full md:w-auto">
            <button
              type="button"
              onClick={onNewComparison}
              className="inline-flex items-center justify-center gap-1.5 min-h-11 sm:min-h-9 px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">{isHi ? 'नई तुलना करें' : 'New Comparison'}</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center justify-center gap-1.5 min-h-11 sm:min-h-9 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-700 dark:text-slate-200 hover:text-rose-700 dark:hover:text-rose-300 text-xs font-bold transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>{isHi ? 'साइन आउट' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <History className="w-4 h-4 text-emerald-600" />
            <span>{isHi ? 'कुल सहेजी गई तुलनाएँ' : 'Saved Comparisons'}</span>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            {kpis.totalCount}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {isHi ? 'इनपुट व परिणाम सहित' : 'With full inputs & outcomes'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Scale className="w-4 h-4 text-sky-600" />
            <span>{isHi ? 'कुल तुलित वजन' : 'Total Weight Compared'}</span>
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            {new Intl.NumberFormat('en-IN').format(Math.round(kpis.totalKg))} <span className="text-sm font-semibold text-slate-500">kg</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {(kpis.totalKg / 100).toFixed(1)} {isHi ? 'क्विंटल' : 'Quintals'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>{isHi ? 'सर्वोच्च शुद्ध आय' : 'Peak Net Return Found'}</span>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-800 dark:text-emerald-300 tabular-nums">
            {formatRupees(kpis.highestNet)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {isHi ? 'एकल तुलना में अधिकतम' : 'Highest single comparison'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/50 dark:to-teal-950/40 border border-emerald-200 dark:border-emerald-800 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <span>{isHi ? 'अतिरिक्त लाभ पहचान' : 'Extra Profit Identified'}</span>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-950 dark:text-emerald-100 tabular-nums">
            +{formatRupees(kpis.totalAdvantage)}
          </div>
          <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5 font-medium">
            {isHi ? 'बेसलाइन मंडी की तुलना में' : 'Vs baseline mandis across runs'}
          </div>
        </div>
      </div>

      {/* Search & Crop Type Filter */}
      <div className="p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isHi
                  ? 'फसल, मंडी का नाम या लॉट नंबर से खोजें...'
                  : 'Search by crop, mandi name, or lot number...'
              }
              className="w-full min-h-11 sm:min-h-9 pl-9 pr-3.5 py-2 text-base sm:text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:outline-emerald-600"
            />
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <label
              htmlFor="history-crop-filter"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0"
            >
              <Filter className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">{isHi ? 'फसल प्रकार:' : 'Crop Type:'}</span>
            </label>
            <select
              id="history-crop-filter"
              aria-label={isHi ? 'फसल प्रकार के अनुसार फ़िल्टर करें' : 'Filter comparisons by crop type'}
              value={cropFilter}
              onChange={(e) => setCropFilter(e.target.value)}
              className="flex-1 sm:flex-initial min-w-0 sm:min-w-[210px] min-h-11 sm:min-h-9 px-3 py-2 text-base sm:text-xs font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl focus:outline-emerald-600 cursor-pointer"
            >
              <option value="ALL">
                {isHi
                  ? `सभी फसल प्रकार (${comparisonHistory.length})`
                  : `All Crop Types (${comparisonHistory.length})`}
              </option>

              <optgroup label={isHi ? 'फसल श्रेणी (Crop Category)' : 'By Crop Category'}>
                {CROP_CATEGORIES.map((cat) => {
                  const count = categoryCounts[cat] || 0;
                  const label = isHi ? CROP_CATEGORY_LABELS[cat].hi : CROP_CATEGORY_LABELS[cat].en;
                  return (
                    <option key={`cat:${cat}`} value={`cat:${cat}`}>
                      {label} ({count})
                    </option>
                  );
                })}
                {(categoryCounts.custom || 0) > 0 && (
                  <option value="cat:custom">
                    {isHi ? 'कस्टम फसलें (Custom)' : 'Custom Crops'} ({categoryCounts.custom})
                  </option>
                )}
              </optgroup>

              <optgroup label={isHi ? 'विशेष फसल (Specific Crop)' : 'By Specific Crop'}>
                {CROPS.map((c) => {
                  const count = cropCounts[c.id] || 0;
                  return (
                    <option key={c.id} value={c.id}>
                      {getCropName(c, lang)}{count > 0 ? ` (${count})` : ''}
                    </option>
                  );
                })}
              </optgroup>

              {customCropsFromHistory.length > 0 && (
                <optgroup label={isHi ? 'अन्य सहेजी गई फसलें' : 'Saved Custom Crops'}>
                  {customCropsFromHistory.map((customCrop) => (
                    <option key={customCrop.id} value={customCrop.id}>
                      {customCrop.name} ({cropCounts[customCrop.id] || 0})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                title={isHi ? 'फ़िल्टर रीसेट करें' : 'Clear filters'}
                className="inline-flex items-center justify-center gap-1 min-h-11 sm:min-h-9 min-w-11 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-600 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-300 text-xs font-bold transition-colors cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{isHi ? 'हटाएं' : 'Clear'}</span>
              </button>
            )}
          </div>
        </div>

        {comparisonHistory.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span>
              {isHi
                ? `कुल ${comparisonHistory.length} में से ${filteredHistory.length} तुलनाएँ दिख रही हैं`
                : `Showing ${filteredHistory.length} of ${comparisonHistory.length} saved comparison${comparisonHistory.length === 1 ? '' : 's'}`}
            </span>
            {cropFilter !== 'ALL' && (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                <Filter className="w-3 h-3" />
                <span>
                  {cropFilter === 'cat:custom'
                    ? (isHi ? 'फ़िल्टर: कस्टम फसलें' : 'Filter: Custom Crops')
                    : cropFilter.startsWith('cat:')
                    ? `${isHi ? 'श्रेणी' : 'Category'}: ${
                        isHi
                          ? CROP_CATEGORY_LABELS[cropFilter.slice(4) as CropCategory]?.hi
                          : CROP_CATEGORY_LABELS[cropFilter.slice(4) as CropCategory]?.en
                      }`
                    : `${isHi ? 'फसल' : 'Crop'}: ${
                        CROPS.find((c) => c.id === cropFilter)
                          ? getCropName(CROPS.find((c) => c.id === cropFilter)!, lang)
                          : customCropsFromHistory.find((c) => c.id === cropFilter)?.name || cropFilter
                      }`}
                </span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Comparison List */}
      {isLoadingHistory && comparisonHistory.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
          {isHi ? 'आपका तुलना इतिहास लोड हो रहा है...' : 'Loading your comparison history...'}
        </div>
      ) : filteredHistory.length === 0 && comparisonHistory.length > 0 ? (
        <div className="text-center py-12 px-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/50">
          <Filter className="w-10 h-10 mx-auto text-slate-400 dark:text-slate-600 mb-2.5" />
          <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">
            {isHi ? 'चयनित फ़िल्टर के लिए कोई तुलना नहीं मिली' : 'No comparisons match your selected filter'}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1 mb-4">
            {isHi
              ? 'इस फसल प्रकार या खोज शब्द के लिए कोई सहेजा गया रिकॉर्ड नहीं मिला। सभी तुलनाएँ देखने के लिए फ़िल्टर हटाएँ।'
              : 'Try choosing a different crop type from the dropdown or clearing your search query to see all saved comparisons.'}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 py-2.5 text-xs font-bold rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white shadow-xs cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isHi ? 'सभी तुलनाएँ दिखाएं' : 'Reset Filters & Show All'}</span>
          </button>
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="text-center py-12 px-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/50">
          <History className="w-11 h-11 mx-auto text-slate-400 dark:text-slate-600 mb-2.5" />
          <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">
            {isHi ? 'अभी कोई मंडी तुलना सहेजी नहीं गई है' : 'No saved market comparisons yet'}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1 mb-4">
            {isHi
              ? 'मंडी भाव स्क्रीन पर अपनी फसल और मात्रा चुनकर "तुलना सहेजें (Save Comparison)" पर क्लिक करें — दर्ज किए गए विवरण और प्राप्त परिणाम यहाँ दिखेंगे।'
              : 'Run a comparison on the Mandi Rates calculator and click "Save Comparison to History" to see all entered parameters and obtained results here.'}
          </p>
          <button
            type="button"
            onClick={onNewComparison}
            className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 py-2.5 text-xs font-bold rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white shadow-xs cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>{isHi ? 'मंडी तुलना कैलकुलेटर खोलें' : 'Go to Market Comparison Calculator'}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredHistory.map((item, idx) => {
            const isExpanded =
              expandedIds[item.id] !== undefined ? expandedIds[item.id] : idx === 0;

            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden transition-all"
              >
                {/* Card Summary Header */}
                <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <Trophy className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                          {item.cropName}
                        </h3>
                        <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          {cropCategoryMap[item.cropId]
                            ? isHi
                              ? CROP_CATEGORY_LABELS[cropCategoryMap[item.cropId]].hi
                              : CROP_CATEGORY_LABELS[cropCategoryMap[item.cropId]].en
                            : isHi
                            ? 'कस्टम'
                            : 'Custom'}
                        </span>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          {item.quantityValue} {item.weightUnit.toUpperCase()} ({new Intl.NumberFormat('en-IN').format(Math.round(item.totalWeightKg))} kg)
                        </span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {item.lotNumber}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDateTime(item.createdAt)}
                        </span>
                        <span>•</span>
                        <span>
                          {item.enteredMarkets.length} {isHi ? 'मंडियों की तुलना' : 'mandis compared'}
                        </span>
                        <span>•</span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                          {isHi ? 'सर्वश्रेष्ठ:' : 'Best:'} {item.bestMandiName}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-3 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
                    <div className="text-left md:text-right">
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {isHi ? 'प्राप्त शुद्ध लाभ (Net)' : 'Best Net Return'}
                      </div>
                      <div className="text-xl font-black text-emerald-800 dark:text-emerald-300 tabular-nums">
                        {formatRupees(item.bestNetReturn)}
                      </div>
                      <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                        ₹{item.bestEffectiveRatePerKg.toFixed(2)}/kg net
                        {item.profitAdvantageInr > 0 && (
                          <span className="text-emerald-600 dark:text-emerald-400 ml-1.5">
                            (+{formatRupees(item.profitAdvantageInr)})
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExpand(item.id, idx === 0)}
                      className="inline-flex items-center justify-center gap-1 min-h-11 sm:min-h-9 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
                    >
                      <span>{isExpanded ? (isHi ? 'कम देखें' : 'Hide') : (isHi ? 'पूरा विवरण' : 'Details')}</span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Expanded: Details Entered + Results Obtained */}
                {isExpanded && (
                  <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-4 sm:p-5 space-y-5">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      {/* PANEL 1: DETAILS ENTERED */}
                      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3.5">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                          <div className="flex items-center gap-2">
                            <SlidersHorizontal className="w-4 h-4 text-sky-600" />
                            <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                              {isHi ? '1. दर्ज किए गए विवरण' : '1. Details Entered'}
                            </h4>
                          </div>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {item.enteredMarkets.length} {isHi ? 'मंडियां' : 'mandis'}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 text-xs">
                          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                            <span className="text-[10px] text-slate-500 block">{isHi ? 'फसल व मात्रा' : 'Crop & Quantity'}</span>
                            <strong className="text-slate-900 dark:text-white">
                              {item.cropName} · {item.quantityValue} {item.weightUnit}
                            </strong>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                            <span className="text-[10px] text-slate-500 block">{isHi ? 'कुल वजन' : 'Total Weight'}</span>
                            <strong className="text-slate-900 dark:text-white tabular-nums">
                              {new Intl.NumberFormat('en-IN').format(Math.round(item.totalWeightKg))} kg ({(item.totalWeightKg / 100).toFixed(1)} qtl)
                            </strong>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                            <span className="text-[10px] text-slate-500 block">{isHi ? 'लक्ष्य भाव' : 'Minimum Target Rate'}</span>
                            <strong className="text-slate-900 dark:text-white tabular-nums">
                              ₹{item.minPriceThreshold}/kg
                            </strong>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                            <span className="text-[10px] text-slate-500 block">{isHi ? 'तुलना की तारीख' : 'Comparison Date'}</span>
                            <strong className="text-slate-900 dark:text-white">
                              {formatDateTime(item.createdAt)}
                            </strong>
                          </div>
                        </div>

                        {/* Markets Entered Table */}
                        <div>
                          <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                            {isHi ? 'तुलना के लिए दर्ज मंडियां और भाव:' : 'Markets & Rates Entered:'}
                          </div>
                          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase text-slate-500 dark:text-slate-400">
                                <tr>
                                  <th className="px-2.5 py-1.5">{isHi ? 'मंडी' : 'Mandi'}</th>
                                  <th className="px-2.5 py-1.5 text-right">{isHi ? 'दूरी' : 'Dist'}</th>
                                  <th className="px-2.5 py-1.5 text-right">{isHi ? 'भाव' : 'Rate'}</th>
                                  <th className="px-2.5 py-1.5 text-right">{isHi ? 'किराया' : 'Freight'}</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {item.enteredMarkets.map((m, idx) => (
                                  <tr key={`${m.mandiId}-${idx}`}>
                                    <td className="px-2.5 py-1.5 font-semibold text-slate-800 dark:text-slate-200">
                                      {m.mandiName}
                                    </td>
                                    <td className="px-2.5 py-1.5 text-right tabular-nums text-slate-600 dark:text-slate-400">
                                      {m.distanceKm} km
                                    </td>
                                    <td className="px-2.5 py-1.5 text-right tabular-nums font-bold text-slate-900 dark:text-white">
                                      ₹{m.pricePerKg}/kg
                                    </td>
                                    <td className="px-2.5 py-1.5 text-right tabular-nums text-rose-700 dark:text-rose-400">
                                      ₹{Math.round(m.transportCost).toLocaleString('en-IN')}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>

                      {/* PANEL 2: RESULTS OBTAINED */}
                      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-800/70 p-4 space-y-3.5">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                          <div className="flex items-center gap-2">
                            <Trophy className="w-4 h-4 text-emerald-600" />
                            <h4 className="text-xs sm:text-sm font-black uppercase tracking-wide text-emerald-900 dark:text-emerald-200">
                              {isHi ? '2. प्राप्त परिणाम (Results Obtained)' : '2. Results Obtained (Outcomes)'}
                            </h4>
                          </div>
                          {item.targetPriceMetCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" />
                              {item.targetPriceMetCount} {isHi ? 'लक्ष्य पूर्ण' : 'Target Met'}
                            </span>
                          )}
                        </div>

                        {/* Top Outcome Box */}
                        <div className="p-3 rounded-xl bg-gradient-to-r from-emerald-800 to-teal-900 text-white flex items-center justify-between gap-3">
                          <div>
                            <div className="text-[10px] uppercase font-bold text-emerald-200">
                              {isHi ? 'सर्वश्रेष्ठ अनुशंसित मंडी' : 'Top Recommended Mandi'}
                            </div>
                            <div className="text-base font-black">{item.bestMandiName}</div>
                            <div className="text-[11px] text-emerald-100 mt-0.5 tabular-nums">
                              Gross {formatRupees(item.bestGrossRevenue)} − Freight {formatRupees(item.bestTransportCost)}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-lg font-black text-amber-300 tabular-nums">
                              {formatRupees(item.bestNetReturn)}
                            </div>
                            <div className="text-[11px] text-emerald-100 font-semibold tabular-nums">
                              ₹{item.bestEffectiveRatePerKg.toFixed(2)}/kg net
                            </div>
                          </div>
                        </div>

                        {/* Ranked Results Table */}
                        <div>
                          <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                            {isHi ? 'सभी मंडियों की रैंकिंग व शुद्ध आय:' : 'Ranked Breakdown Across Mandis:'}
                          </div>
                          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase text-slate-500 dark:text-slate-400">
                                <tr>
                                  <th className="px-2.5 py-1.5">#</th>
                                  <th className="px-2.5 py-1.5">{isHi ? 'मंडी' : 'Mandi'}</th>
                                  <th className="px-2.5 py-1.5 text-right">{isHi ? 'शुद्ध आय' : 'Net Return'}</th>
                                  <th className="px-2.5 py-1.5 text-right">{isHi ? 'प्रभावी भाव' : 'Net/kg'}</th>
                                  <th className="px-2.5 py-1.5 text-right">{isHi ? 'अंतर' : 'Diff'}</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {item.rankedResults.map((res, idx) => (
                                  <tr
                                    key={`${res.mandiId}-${idx}`}
                                    className={res.isBest ? 'bg-emerald-50/70 dark:bg-emerald-950/30 font-bold' : ''}
                                  >
                                    <td className="px-2.5 py-1.5 tabular-nums">
                                      {res.isBest ? '🏆' : `#${res.rank}`}
                                    </td>
                                    <td className="px-2.5 py-1.5 text-slate-900 dark:text-white">
                                      {res.mandiName}
                                    </td>
                                    <td className="px-2.5 py-1.5 text-right tabular-nums text-emerald-800 dark:text-emerald-300 font-extrabold">
                                      {formatRupees(res.netReturn)}
                                    </td>
                                    <td className="px-2.5 py-1.5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                                      ₹{res.effectiveRatePerKg.toFixed(2)}
                                    </td>
                                    <td className="px-2.5 py-1.5 text-right tabular-nums text-rose-600 dark:text-rose-400">
                                      {res.profitDifferenceVsBest === 0
                                        ? 'Best'
                                        : formatRupees(res.profitDifferenceVsBest)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Note & Action Bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                      {/* Inline Note Editor */}
                      <div className="flex-1 flex items-center gap-2">
                        {editingNoteId === item.id ? (
                          <div className="flex items-center gap-1.5 w-full max-w-md">
                            <input
                              type="text"
                              maxLength={300}
                              value={noteDraft}
                              onChange={(e) => setNoteDraft(e.target.value)}
                              placeholder={isHi ? 'नोट लिखें...' : 'Add comparison note...'}
                              className="flex-1 min-h-11 sm:min-h-9 px-3 py-1.5 rounded-lg border border-emerald-400 bg-white dark:bg-slate-900 text-base sm:text-xs focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                await updateComparisonNote(item.id, noteDraft);
                                setEditingNoteId(null);
                              }}
                              className="min-h-11 sm:min-h-9 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1 shrink-0"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{isHi ? 'सहेजें' : 'Save'}</span>
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoteId(item.id);
                              setNoteDraft(item.notes || '');
                            }}
                            className="inline-flex items-center gap-1.5 min-h-11 sm:min-h-9 text-xs text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-300 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5 shrink-0" />
                            <span className="text-left">
                              {item.notes
                                ? item.notes
                                : isHi ? 'नोट जोड़ें (उदा. व्यापारी से बात हुई)' : 'Add note (e.g. spoken to trader)'}
                            </span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => onLoadComparison(item)}
                          className="inline-flex items-center justify-center gap-1.5 min-h-11 sm:min-h-9 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-2xs transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{isHi ? 'कैलकुलेटर में लोड' : 'Load into Calc'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteComparisonHistory(item.id)}
                          className="inline-flex items-center justify-center gap-1 min-h-11 sm:min-h-9 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 font-bold text-xs transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{isHi ? 'हटाएं' : 'Delete'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
