/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useId } from 'react';
import { Mandi, SupportedLanguage } from '../types.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import { INITIAL_MARKETS, getMandiName } from '../data/defaultMarkets.ts';
import { LiveMarketSyncStatus, AgmarknetBulletinRecord } from '../services/mandiPriceService.ts';
import {
  MapPin,
  Trash2,
  Plus,
  RotateCcw,
  Calculator,
  ArrowRight,
  Users,
  Lock,
  CheckCircle2,
  SlidersHorizontal,
  Search,
  Clock,
  Sparkles,
  ArrowUpDown,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Layers,
  Check,
  X,
  RefreshCw,
  Radio,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { TransportEstimatorModal } from './TransportEstimatorModal.tsx';
import { GoogleMandiMap } from './GoogleMandiMap.tsx';

type MandiSortOption =
  | 'default'
  | 'highest_profit'
  | 'shortest_distance'
  | 'highest_modal_price'
  | 'lowest_transit_time'
  | 'highest_arrivals';

const DEFAULT_MANDI_IDS = new Set(INITIAL_MARKETS.map((m) => m.id));

const hashString = (input: string): number => {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
};

// Generates a realistic deterministic 7-day price series ending at today's rate
// whenever real historical series (market.priceHistory7d) is unavailable.
const getSevenDayPriceHistory = (market: Mandi): number[] => {
  const currentRate = Math.max(0.5, market.pricePerKg || 0);
  if (Array.isArray(market.priceHistory7d) && market.priceHistory7d.length >= 7) {
    const tail = market.priceHistory7d.slice(-7);
    return [...tail.slice(0, 6), currentRate];
  }

  const seed = hashString(market.id + '_' + market.name);
  const precision = currentRate < 10 ? 2 : 1;
  const roundRate = (val: number) => Number(Math.max(0.5, val).toFixed(precision));

  const trend = market.priceTrend || 'stable';
  const maxAmplitude = Math.max(0.4, currentRate * 0.085);
  const driftPerDay =
    trend === 'rising'
      ? Math.min(maxAmplitude * 0.45, Math.max(0.25, (market.trendDiff || currentRate * 0.03) * 0.45))
      : trend === 'falling'
      ? -Math.min(maxAmplitude * 0.45, Math.max(0.25, (Math.abs(market.trendDiff || 0) || currentRate * 0.03) * 0.45))
      : 0;

  const series: number[] = [];
  for (let dayOffset = 6; dayOffset >= 1; dayOffset -= 1) {
    const wave = Math.sin((seed % 97) * 0.37 + dayOffset * 1.45) * (currentRate * 0.032);
    const micro = (((seed >> dayOffset) % 7) - 3) * (currentRate * 0.008);
    const val = currentRate - driftPerDay * dayOffset + wave + micro;
    const minBound = market.minPricePerKg ? Math.min(market.minPricePerKg * 0.96, currentRate * 0.85) : currentRate * 0.82;
    const maxBound = market.maxPricePerKg ? Math.max(market.maxPricePerKg * 1.03, currentRate * 1.12) : currentRate * 1.18;
    series.push(roundRate(Math.min(maxBound, Math.max(minBound, val))));
  }
  series.push(roundRate(currentRate));
  return series;
};

interface PriceSparkline7dProps {
  market: Mandi;
  isHi: boolean;
}

const PriceSparkline7d: React.FC<PriceSparkline7dProps> = ({ market, isHi }) => {
  const gradientId = useId().replace(/:/g, '_');
  const series = React.useMemo(() => getSevenDayPriceHistory(market), [market]);
  const hasRealHistory = Array.isArray(market.priceHistory7d) && market.priceHistory7d.length >= 7;

  const width = 132;
  const height = 34;
  const padX = 4;
  const padY = 5;

  const minVal = Math.min(...series);
  const maxVal = Math.max(...series);
  const span = Math.max(0.2, maxVal - minVal);

  const coords = series.map((val, idx) => {
    const x = padX + (idx / (series.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (val - minVal) / span) * (height - padY * 2);
    return { x, y, val };
  });

  const polylinePoints = coords.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');
  const areaPath = [
    `M ${coords[0].x.toFixed(1)},${height}`,
    ...coords.map((pt) => `L ${pt.x.toFixed(1)},${pt.y.toFixed(1)}`),
    `L ${coords[coords.length - 1].x.toFixed(1)},${height}`,
    'Z',
  ].join(' ');

  const delta = Number((series[series.length - 1] - series[0]).toFixed(1));
  const isRising = delta > 0.05;
  const isFalling = delta < -0.05;

  const strokeColor = isRising ? '#059669' : isFalling ? '#e11d48' : '#475569';
  const fillTopColor = isRising ? '#10b981' : isFalling ? '#f43f5e' : '#64748b';
  const lastPt = coords[coords.length - 1];

  return (
    <div className="mb-3 px-2.5 py-2 rounded-lg bg-white/90 dark:bg-slate-900/75 border border-slate-200/90 dark:border-slate-700/80 flex items-center justify-between gap-2.5">
      <div className="min-w-0">
        <div className="flex items-center gap-1 text-[10px] font-bold text-slate-600 dark:text-slate-300">
          {isRising ? (
            <TrendingUp className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : isFalling ? (
            <TrendingDown className="w-3 h-3 text-rose-600 dark:text-rose-400 shrink-0" />
          ) : (
            <TrendingUp className="w-3 h-3 text-slate-400 shrink-0" />
          )}
          <span className="truncate">{isHi ? '7 दिन का भाव रुझान' : '7-Day Price Trend'}</span>
        </div>

        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] tabular-nums">
          <span
            className={`font-extrabold ${
              isRising
                ? 'text-emerald-700 dark:text-emerald-400'
                : isFalling
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {isRising ? `+₹${delta}` : isFalling ? `−₹${Math.abs(delta)}` : isHi ? 'स्थिर' : 'Stable'}
          </span>
          <span className="text-[10px] text-slate-400">
            · ₹{minVal}–₹{maxVal}
          </span>
        </div>
        <div className="text-[9px] text-slate-400 dark:text-slate-500">
          {hasRealHistory
            ? isHi
              ? '7-दिन APMC भाव डेटा'
              : '7d APMC price history'
            : isHi
            ? '7-दिन अनुमानित रुझान'
            : '7d estimated trend'}
        </div>
      </div>

      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="shrink-0 overflow-visible"
        role="img"
        aria-label={isHi ? 'पिछले 7 दिनों के भाव का ग्राफ' : 'Last 7 days price trend sparkline'}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={fillTopColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={fillTopColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${gradientId})`} />
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polylinePoints}
        />
        <circle
          cx={lastPt.x}
          cy={lastPt.y}
          r="2.8"
          fill={strokeColor}
          stroke="#ffffff"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
};

const getEstimatedTransitMinutes = (mandi: Mandi): number => {
  const minsPerKm =
    mandi.roadQuality === 'national_highway'
      ? 1.25
      : mandi.roadQuality === 'rural_pakka'
      ? 2.14
      : 1.58;
  return Math.max(5, Math.round((mandi.distanceKm || 0) * minsPerKm));
};

const formatTransitDuration = (mins: number, isHi: boolean): string => {
  if (mins < 60) {
    return isHi ? `~${mins} मि` : `~${mins}m`;
  }
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (isHi) {
    return m > 0 ? `~${h} घं ${m} मि` : `~${h} घं`;
  }
  return m > 0 ? `~${h}h ${m}m` : `~${h}h`;
};

const getModalPrice = (mandi: Mandi): number => {
  return mandi.modalPricePerKg ?? mandi.pricePerKg ?? 0;
};

const getEstimatedNetProfit = (mandi: Mandi, totalWeightKg: number): number => {
  return totalWeightKg * (mandi.pricePerKg || 0) - (mandi.transportCost || 0);
};

const getBreakEvenKg = (transportCost: number, pricePerKg: number): number | null => {
  if (!pricePerKg || pricePerKg <= 0) return null;
  if (!transportCost || transportCost <= 0) return 0;
  return transportCost / pricePerKg;
};

const formatBreakEvenQty = (qtyKg: number, isHi: boolean): string => {
  if (qtyKg <= 0) return '0 kg';
  const rounded = qtyKg < 10 ? Number(qtyKg.toFixed(1)) : Math.ceil(qtyKg);
  if (rounded >= 100) {
    const qtl = (rounded / 100).toFixed(1);
    return `${rounded.toLocaleString('en-IN')} kg (${qtl} ${isHi ? 'क्विंटल' : 'qtl'})`;
  }
  return `${rounded.toLocaleString('en-IN')} kg`;
};

interface MandiCardListProps {
  markets: Mandi[];
  onUpdateMarket: (id: string, updates: Partial<Mandi>) => void;
  onBulkUpdateMarkets?: (updatesById: Record<string, Partial<Mandi>>) => void;
  onAddMarket: (name: string, distanceKm: number, pricePerKg: number, transport: number) => void;
  onRemoveMarket: (id: string) => void;
  onResetDefaults: () => void;
  totalWeightKg: number;
  lang: SupportedLanguage;
  onCompareClick: () => void;
  onOpenBuyers: (mandi: Mandi) => void;
  onPreBookMarket?: (mandi: Mandi) => void;
  minPriceThreshold?: number;
  onSetMinPriceThreshold?: (price: number) => void;
  cropName?: string;
  originLat?: number;
  originLng?: number;
  originName?: string;
  liveSyncStatus?: LiveMarketSyncStatus | null;
  isSyncingRates?: boolean;
  onRefreshLiveRates?: () => void;
  agmarknetRecords?: AgmarknetBulletinRecord[];
}

export const MandiCardList: React.FC<MandiCardListProps> = ({
  markets,
  onUpdateMarket,
  onBulkUpdateMarkets,
  onAddMarket,
  onRemoveMarket,
  onResetDefaults,
  totalWeightKg,
  lang,
  onCompareClick,
  onOpenBuyers,
  onPreBookMarket,
  minPriceThreshold = 25,
  onSetMinPriceThreshold,
  cropName = 'Crop',
  originLat = 17.1167,
  originLng = 79.9833,
  originName,
  liveSyncStatus,
  isSyncingRates = false,
  onRefreshLiveRates,
  agmarknetRecords = [],
}) => {
  const t = TRANSLATIONS[lang];
  const isHi = lang === 'hi';
  const [activeEstimatorMarket, setActiveEstimatorMarket] = useState<Mandi | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMarketName, setNewMarketName] = useState('');
  const [newDistance, setNewDistance] = useState(30);
  const [newPrice, setNewPrice] = useState(markets[0]?.pricePerKg || 25);
  const [newTransport, setNewTransport] = useState(500);

  const [displayMode, setDisplayMode] = useState<'cards' | 'map'>('cards');
  const [focusedMandiId, setFocusedMandiId] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'target_met' | 'open_now'>('all');
  const [sortBy, setSortBy] = useState<MandiSortOption>('default');

  // Bulk Edit Mode state
  const [isBulkEditOpen, setIsBulkEditOpen] = useState(false);
  const [bulkScope, setBulkScope] = useState<'custom' | 'all'>('custom');
  const [transportChangeMode, setTransportChangeMode] = useState<'percent' | 'fixed'>('percent');
  const [bulkTransportPercent, setBulkTransportPercent] = useState<number>(0);
  const [bulkTransportFlatDelta, setBulkTransportFlatDelta] = useState<number>(0);
  const [bulkDistanceDeltaKm, setBulkDistanceDeltaKm] = useState<number>(0);
  const [bulkNotice, setBulkNotice] = useState<string>('');
  const [showBulletin, setShowBulletin] = useState<boolean>(false);

  const customMarkets = React.useMemo(
    () => markets.filter((m) => !DEFAULT_MANDI_IDS.has(m.id)),
    [markets]
  );

  const bulkTargetMarkets = bulkScope === 'custom' ? customMarkets : markets;

  const computeBulkMarketValues = (m: Mandi) => {
    const nextTransport =
      transportChangeMode === 'percent'
        ? Math.max(0, Math.round((m.transportCost || 0) * (1 + bulkTransportPercent / 100)))
        : Math.max(0, Math.round((m.transportCost || 0) + bulkTransportFlatDelta));

    const nextDistance = Math.max(1, Math.round((m.distanceKm || 1) + bulkDistanceDeltaKm));

    return { nextTransport, nextDistance };
  };

  const hasPendingBulkChanges =
    (transportChangeMode === 'percent' ? bulkTransportPercent !== 0 : bulkTransportFlatDelta !== 0) ||
    bulkDistanceDeltaKm !== 0;

  const handleResetBulkSliders = () => {
    setBulkTransportPercent(0);
    setBulkTransportFlatDelta(0);
    setBulkDistanceDeltaKm(0);
  };

  const handleApplyBulkEdit = () => {
    if (bulkTargetMarkets.length === 0 || !hasPendingBulkChanges) return;

    const updatesById: Record<string, Partial<Mandi>> = {};
    bulkTargetMarkets.forEach((m) => {
      const { nextTransport, nextDistance } = computeBulkMarketValues(m);
      updatesById[m.id] = {
        transportCost: nextTransport,
        distanceKm: nextDistance,
        isAutoCalculatedTransport: false,
      };
    });

    if (onBulkUpdateMarkets) {
      onBulkUpdateMarkets(updatesById);
    } else {
      Object.entries(updatesById).forEach(([id, updates]) => {
        onUpdateMarket(id, updates);
      });
    }

    const updatedCount = bulkTargetMarkets.length;
    handleResetBulkSliders();
    setBulkNotice(
      isHi
        ? `✓ ${updatedCount} मंडी के किराया/दूरी में बैच बदलाव लागू हो गए!`
        : `✓ Batch changes applied to ${updatedCount} mandi${updatedCount > 1 ? 's' : ''}!`
    );
    setTimeout(() => setBulkNotice(''), 3500);
  };

  const visibleMarkets = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = markets.filter((m) => {
      if (q) {
        const nameMatch =
          m.name.toLowerCase().includes(q) ||
          getMandiName(m, lang).toLowerCase().includes(q);
        if (!nameMatch) return false;
      }
      if (filterMode === 'target_met' && minPriceThreshold > 0 && m.pricePerKg < minPriceThreshold) {
        return false;
      }
      if (filterMode === 'open_now' && m.currentStatus && m.currentStatus !== 'open') {
        return false;
      }
      return true;
    });

    if (sortBy === 'highest_profit') {
      return [...filtered].sort(
        (a, b) => getEstimatedNetProfit(b, totalWeightKg) - getEstimatedNetProfit(a, totalWeightKg)
      );
    }
    if (sortBy === 'shortest_distance') {
      return [...filtered].sort((a, b) => a.distanceKm - b.distanceKm);
    }
    if (sortBy === 'highest_modal_price') {
      return [...filtered].sort((a, b) => getModalPrice(b) - getModalPrice(a));
    }
    if (sortBy === 'lowest_transit_time') {
      return [...filtered].sort(
        (a, b) => getEstimatedTransitMinutes(a) - getEstimatedTransitMinutes(b)
      );
    }
    if (sortBy === 'highest_arrivals') {
      return [...filtered].sort(
        (a, b) => (b.todayArrivalQuintals || 0) - (a.todayArrivalQuintals || 0)
      );
    }
    return filtered;
  }, [markets, searchQuery, filterMode, sortBy, minPriceThreshold, lang, totalWeightKg]);

  const sortOptions: { id: MandiSortOption; label: string }[] = [
    { id: 'default', label: isHi ? 'डिफ़ॉल्ट' : 'Default' },
    { id: 'highest_profit', label: isHi ? 'सबसे ज़्यादा मुनाफ़ा' : 'Highest Profit' },
    { id: 'shortest_distance', label: isHi ? 'सबसे कम दूरी' : 'Shortest Distance' },
    { id: 'highest_modal_price', label: isHi ? 'सबसे ऊंचा मॉडल भाव' : 'Highest Modal Price' },
    { id: 'lowest_transit_time', label: isHi ? 'सबसे कम यात्रा समय' : 'Lowest Transit Time' },
    { id: 'highest_arrivals', label: isHi ? 'सर्वाधिक आवक' : 'Highest Arrivals' },
  ];

  const handleOpenAddModal = () => {
    setNewPrice(markets[0]?.pricePerKg || 25);
    setShowAddModal(true);
  };

  const handleAddNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMarketName.trim()) return;
    onAddMarket(
      newMarketName.trim(),
      Math.max(1, newDistance || 1),
      Math.max(0.1, newPrice || 1),
      Math.max(0, newTransport || 0)
    );
    setShowAddModal(false);
    setNewMarketName('');
  };

  return (
    <div className="surface-card rounded-2xl p-5 sm:p-6 mb-8 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Header of Section 2 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-emerald-900/40 gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-950 dark:bg-emerald-800 text-amber-300 flex items-center justify-center font-display font-bold text-xs tracking-wide shrink-0 shadow-xs">
            02
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              {isHi ? 'मंडी का भाव और गाड़ी किराया लिखें' : 'Enter Mandi Rates & Transport Fare'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isHi
                ? 'आप हर मंडी का भाव और किराया अपने हिसाब से बदल सकते हैं'
                : 'Edit today’s rate and transport fare for each mandi'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Cards vs Map Toggle */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setDisplayMode('cards')}
              className={`min-h-10 sm:min-h-8 flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                displayMode === 'cards'
                  ? 'bg-white dark:bg-slate-700 text-emerald-950 dark:text-emerald-200 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{isHi ? 'कार्ड सूची' : 'Cards'}</span>
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('map')}
              className={`min-h-10 sm:min-h-8 flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                displayMode === 'map'
                  ? 'bg-emerald-700 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 text-amber-300" />
              <span>{isHi ? 'मैप देखें' : 'Map'}</span>
            </button>
          </div>

          {displayMode === 'cards' && (
            <button
              type="button"
              onClick={() => setIsBulkEditOpen((prev) => !prev)}
              className={`min-h-11 sm:min-h-9 flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl sm:rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                isBulkEditOpen
                  ? 'bg-amber-400 text-slate-950 border-amber-400 shadow-2xs'
                  : 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/50'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{isHi ? 'एक साथ बदलें' : 'Bulk Edit'}</span>
              {customMarkets.length > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-white/70 dark:bg-slate-900/70 text-[10px] font-black">
                  {customMarkets.length}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="min-h-11 sm:min-h-9 flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-xl sm:rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 border border-emerald-200 dark:border-emerald-800/80"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.addMarket}</span>
          </button>

          <button
            type="button"
            onClick={onResetDefaults}
            className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-0 flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 rounded-xl sm:rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title={t.resetMarkets}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.resetMarkets}</span>
          </button>
        </div>
      </div>

      {/* Today's Real APMC / Agmarknet Feed Strip */}
      {(liveSyncStatus || onRefreshLiveRates) && (
        <div
          className={`mb-4 rounded-xl px-3.5 py-2.5 border ${
            liveSyncStatus && !liveSyncStatus.isLive
              ? 'bg-rose-50/90 dark:bg-rose-950/35 border-rose-200 dark:border-rose-900/70'
              : 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-200/80 dark:border-emerald-900/70'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div
              className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 ${
                liveSyncStatus && !liveSyncStatus.isLive
                  ? 'text-rose-950 dark:text-rose-100'
                  : 'text-emerald-950 dark:text-emerald-100'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 font-bold">
                <Radio
                  className={`w-3.5 h-3.5 shrink-0 ${
                    liveSyncStatus && !liveSyncStatus.isLive
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                />
                <span>
                  {liveSyncStatus?.source || (isHi ? 'लाइव APMC मंडी भाव' : 'Verified APMC Market Feed')}
                </span>
              </span>
              {liveSyncStatus?.error && (
                <span className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                  · {liveSyncStatus.error}
                </span>
              )}
              {liveSyncStatus?.lastSyncTime && !liveSyncStatus?.error && (
                <span className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
                  · {isHi ? 'अपडेट:' : 'Updated:'} {liveSyncStatus.lastSyncTime}
                </span>
              )}
              {liveSyncStatus?.dieselPricePerLiter && (!liveSyncStatus || liveSyncStatus.isLive) && (
                <span className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 tabular-nums">
                  · {isHi ? 'डीजल:' : 'Diesel:'} ₹{liveSyncStatus.dieselPricePerLiter.toFixed(2)}/L
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {agmarknetRecords.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowBulletin((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <span>{isHi ? `मंडी बुलेटिन (${agmarknetRecords.length})` : `APMC Bulletin (${agmarknetRecords.length})`}</span>
                  {showBulletin ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
              )}

              {onRefreshLiveRates && (
                <button
                  type="button"
                  onClick={onRefreshLiveRates}
                  disabled={isSyncingRates}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-[11px] font-bold transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${isSyncingRates ? 'animate-spin' : ''}`} />
                  <span>
                    {isSyncingRates
                      ? isHi
                        ? 'अपडेट हो रहा...'
                        : 'Syncing...'
                      : isHi
                      ? 'ताज़ा भाव लाएं'
                      : 'Sync Rates'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {showBulletin && agmarknetRecords.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-emerald-200/80 dark:border-emerald-800/60 overflow-x-auto">
              <table className="w-full text-left text-[11px] border-collapse">
                <thead>
                  <tr className="text-emerald-900 dark:text-emerald-200 border-b border-emerald-200/70 dark:border-emerald-800/60">
                    <th className="py-1 pr-3 font-bold">{isHi ? 'मंडी / जिला' : 'APMC Yard / District'}</th>
                    <th className="py-1 pr-3 font-bold">{isHi ? 'किस्म' : 'Variety'}</th>
                    <th className="py-1 pr-3 font-bold text-right">{isHi ? 'न्यूनतम' : 'Min'}</th>
                    <th className="py-1 pr-3 font-bold text-right">{isHi ? 'मॉडल भाव' : 'Modal'}</th>
                    <th className="py-1 pr-3 font-bold text-right">{isHi ? 'अधिकतम' : 'Max'}</th>
                    <th className="py-1 font-bold text-right">{isHi ? 'तिथि' : 'Date'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-100 dark:divide-emerald-900/50 text-slate-700 dark:text-slate-200">
                  {agmarknetRecords.map((rec, idx) => (
                    <tr key={`${rec.market}-${idx}`}>
                      <td className="py-1.5 pr-3 font-semibold">
                        {rec.market} <span className="text-slate-500 dark:text-slate-400">({rec.district})</span>
                      </td>
                      <td className="py-1.5 pr-3 text-slate-500 dark:text-slate-400">{rec.variety}</td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">₹{rec.minPricePerKg}/kg</td>
                      <td className="py-1.5 pr-3 text-right tabular-nums font-bold text-emerald-800 dark:text-emerald-300">
                        ₹{rec.modalPricePerKg}/kg
                      </td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">₹{rec.maxPricePerKg}/kg</td>
                      <td className="py-1.5 text-right text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {rec.arrivalDate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {liveSyncStatus?.groundingSources && liveSyncStatus.groundingSources.length > 0 && (
            <div className="mt-2 pt-2 border-t border-emerald-200/70 dark:border-emerald-800/60 flex flex-wrap items-center gap-1.5 text-[10px] text-emerald-900 dark:text-emerald-200">
              <span className="font-bold opacity-80">
                {isHi ? 'वेब स्रोत:' : 'Sources:'}
              </span>
              {liveSyncStatus.groundingSources.slice(0, 4).map((src, idx) => (
                <a
                  key={`${src.uri}-${idx}`}
                  href={src.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 py-0.5 rounded bg-white/90 dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 hover:border-emerald-500 underline truncate max-w-[200px]"
                >
                  {src.title}
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bulk Edit Batch Adjustment Panel */}
      {displayMode === 'cards' && isBulkEditOpen && (
        <div className="mb-5 p-4 sm:p-5 rounded-2xl bg-amber-50/70 dark:bg-slate-800/90 border border-amber-300 dark:border-amber-800/70 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-200/80 dark:border-slate-700">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {isHi ? 'बैच संपादन मोड (Bulk Edit)' : 'Bulk Edit Mode — Batch Transport & Distance'}
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  {isHi
                    ? 'स्लाइडर से सभी कस्टम मंडियों (या सभी मंडियों) का किराया और दूरी एक साथ बदलें'
                    : 'Use batch sliders to adjust transport fare and distance across all custom mandis at once'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Target Scope Toggle */}
              <div className="flex items-center gap-1 p-1 bg-white dark:bg-slate-900 rounded-lg border border-amber-200 dark:border-slate-700 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setBulkScope('custom')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    bulkScope === 'custom'
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  {isHi ? `कस्टम मंडियां (${customMarkets.length})` : `Custom Mandis (${customMarkets.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => setBulkScope('all')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    bulkScope === 'all'
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  {isHi ? `सभी मंडियां (${markets.length})` : `All Mandis (${markets.length})`}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsBulkEditOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                aria-label={t.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {bulkNotice && (
            <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{bulkNotice}</span>
            </div>
          )}

          {bulkScope === 'custom' && customMarkets.length === 0 ? (
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-amber-300 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="text-slate-600 dark:text-slate-300">
                <strong className="text-slate-900 dark:text-white block">
                  {isHi ? 'अभी कोई कस्टम मंडी नहीं जोड़ी गई है।' : 'No custom mandis added yet.'}
                </strong>
                <span>
                  {isHi
                    ? 'कस्टम मंडी जोड़ें या ऊपर "सभी मंडियां" चुनकर सभी पर बदलाव लागू करें।'
                    : 'Add a custom mandi first, or switch the scope above to "All Mandis".'}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenAddModal}
                  className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.addMarket}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBulkScope('all')}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold cursor-pointer"
                >
                  {isHi ? 'सभी मंडियां चुनें' : 'Switch to All'}
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Batch Sliders Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Transport Fare Slider */}
                <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-slate-700 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {isHi ? 'गाड़ी किराया बदलाव' : 'Transport Cost Change'}
                    </span>
                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-md text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => setTransportChangeMode('percent')}
                        className={`px-2 py-0.5 rounded cursor-pointer ${
                          transportChangeMode === 'percent'
                            ? 'bg-emerald-700 text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        %
                      </button>
                      <button
                        type="button"
                        onClick={() => setTransportChangeMode('fixed')}
                        className={`px-2 py-0.5 rounded cursor-pointer ${
                          transportChangeMode === 'fixed'
                            ? 'bg-emerald-700 text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        ± ₹
                      </button>
                    </div>
                  </div>

                  {transportChangeMode === 'percent' ? (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-500 dark:text-slate-400">-50% to +100%</span>
                        <strong className="font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {bulkTransportPercent > 0 ? `+${bulkTransportPercent}%` : `${bulkTransportPercent}%`}
                        </strong>
                      </div>
                      <input
                        type="range"
                        min="-50"
                        max="100"
                        step="5"
                        value={bulkTransportPercent}
                        onChange={(e) => setBulkTransportPercent(Number(e.target.value))}
                        aria-label={isHi ? 'किराया प्रतिशत बदलाव' : 'Transport cost percentage adjustment'}
                        className="w-full accent-emerald-700 cursor-pointer"
                      />
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-500 dark:text-slate-400">-₹1,000 to +₹2,000</span>
                        <strong className="font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {bulkTransportFlatDelta > 0
                            ? `+₹${bulkTransportFlatDelta.toLocaleString('en-IN')}`
                            : bulkTransportFlatDelta < 0
                            ? `−₹${Math.abs(bulkTransportFlatDelta).toLocaleString('en-IN')}`
                            : '₹0'}
                        </strong>
                      </div>
                      <input
                        type="range"
                        min="-1000"
                        max="2000"
                        step="50"
                        value={bulkTransportFlatDelta}
                        onChange={(e) => setBulkTransportFlatDelta(Number(e.target.value))}
                        aria-label={isHi ? 'किराया रुपये बदलाव' : 'Transport cost flat adjustment'}
                        className="w-full accent-emerald-700 cursor-pointer"
                      />
                    </div>
                  )}
                </div>

                {/* Distance Adjustment Slider */}
                <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-slate-700 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {isHi ? 'दूरी समायोजन (km)' : 'Distance Adjustment (km)'}
                    </span>
                    <strong className="text-xs font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {bulkDistanceDeltaKm > 0 ? `+${bulkDistanceDeltaKm} km` : `${bulkDistanceDeltaKm} km`}
                    </strong>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1 text-slate-500 dark:text-slate-400">
                      <span>-30 km</span>
                      <span>0 km</span>
                      <span>+50 km</span>
                    </div>
                    <input
                      type="range"
                      min="-30"
                      max="50"
                      step="1"
                      value={bulkDistanceDeltaKm}
                      onChange={(e) => setBulkDistanceDeltaKm(Number(e.target.value))}
                      aria-label={isHi ? 'दूरी बदलाव (km)' : 'Distance batch adjustment'}
                      className="w-full accent-emerald-700 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Live Preview + Batch Apply Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="text-xs text-slate-700 dark:text-slate-300">
                  {bulkTargetMarkets[0] && (
                    <span>
                      <strong>{isHi ? 'प्रीव्यू:' : 'Preview:'}</strong>{' '}
                      {getMandiName(bulkTargetMarkets[0], lang)} —{' '}
                      <span className="tabular-nums font-semibold">
                        ₹{bulkTargetMarkets[0].transportCost} → ₹
                        {computeBulkMarketValues(bulkTargetMarkets[0]).nextTransport}
                      </span>{' '}
                      ·{' '}
                      <span className="tabular-nums font-semibold">
                        {bulkTargetMarkets[0].distanceKm} km →{' '}
                        {computeBulkMarketValues(bulkTargetMarkets[0]).nextDistance} km
                      </span>
                      {bulkTargetMarkets.length > 1 && (
                        <span className="text-slate-500 dark:text-slate-400">
                          {' '}
                          (+{bulkTargetMarkets.length - 1} {isHi ? 'और' : 'more'})
                        </span>
                      )}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleResetBulkSliders}
                    disabled={!hasPendingBulkChanges}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    {isHi ? 'रीसेट' : 'Reset'}
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyBulkEdit}
                    disabled={!hasPendingBulkChanges || bulkTargetMarkets.length === 0}
                    className="px-4 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {isHi
                        ? `${bulkTargetMarkets.length} मंडी पर लागू करें`
                        : `Apply to ${bulkTargetMarkets.length} Mandi${bulkTargetMarkets.length > 1 ? 's' : ''}`}
                    </span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Simple 1-line Optional Target Rate Input */}
      {onSetMinPriceThreshold && (
        <div className="mb-5 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-700 dark:text-slate-300">
            <strong className="font-bold text-slate-900 dark:text-white">
              {isHi ? 'मेरा कम से कम भाव:' : 'Minimum Rate I Want:'}
            </strong>{' '}
            <span className="text-slate-500 dark:text-slate-400">
              {isHi
                ? 'इस भाव या इससे ज्यादा देने वाली मंडी हरे रंग में दिखेगी'
                : 'Mandis offering this rate or higher are highlighted in green'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1 min-h-11">
            <span className="text-xs font-bold text-slate-400">₹</span>
            <input
              type="number"
              inputMode="decimal"
              min="1"
              max="500"
              step="0.5"
              value={minPriceThreshold || ''}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                onSetMinPriceThreshold(isNaN(val) ? 0 : Math.max(0, val));
              }}
              onBlur={() => {
                if (!minPriceThreshold || minPriceThreshold < 1) {
                  onSetMinPriceThreshold(1);
                }
              }}
              className="w-16 text-center font-bold text-slate-900 dark:text-white text-base sm:text-sm bg-transparent focus:outline-none tabular-nums"
            />
            <span className="text-xs text-slate-500 dark:text-slate-400">/kg</span>
          </div>
        </div>
      )}

      {/* Filter & Advanced Sort Controls */}
      {displayMode === 'cards' && (
        <div className="mb-5 space-y-2.5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isHi ? 'मंडी का नाम खोजें...' : 'Search mandi name...'}
                className="w-full min-h-11 sm:min-h-9 pl-9 sm:pl-8 pr-3 py-2 sm:py-1.5 text-base sm:text-xs rounded-xl sm:rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-emerald-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl sm:rounded-lg w-full sm:w-auto overflow-x-auto no-scrollbar">
                {[
                  { id: 'all', label: isHi ? `सभी (${markets.length})` : `All (${markets.length})` },
                  { id: 'target_met', label: isHi ? 'लक्ष्य पूरा' : 'Target Met' },
                  { id: 'open_now', label: isHi ? 'अभी खुली' : 'Open Now' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFilterMode(opt.id as 'all' | 'target_met' | 'open_now')}
                    className={`flex-1 sm:flex-initial min-h-10 sm:min-h-7 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-lg sm:rounded-md text-xs sm:text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
                      filterMode === opt.id
                        ? 'bg-emerald-700 text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 w-full sm:w-auto">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as MandiSortOption)}
                  aria-label={isHi ? 'मंडी क्रमबद्ध करें' : 'Sort mandis'}
                  className="w-full sm:w-auto min-h-11 sm:min-h-8 px-3 sm:px-2.5 py-1.5 text-sm sm:text-xs font-semibold rounded-xl sm:rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer focus:outline-emerald-600"
                >
                  {sortOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {isHi ? `क्रम: ${opt.label}` : `Sort: ${opt.label}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 1-Tap Quick Sort Bar */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-0.5">
              {isHi ? 'त्वरित क्रम:' : 'Quick Sort:'}
            </span>
            {sortOptions.slice(0, 5).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`min-h-10 sm:min-h-7 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-xl sm:rounded-lg text-xs sm:text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 border active:scale-95 ${
                  sortBy === opt.id
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                    : 'bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Markets Grid / Google Map view */}
      {displayMode === 'map' ? (
        <GoogleMandiMap
          mandis={markets}
          originLat={originLat}
          originLng={originLng}
          originName={originName || (isHi ? 'मेरा खेत' : 'My Farm')}
          selectedMandiId={focusedMandiId}
          onSelectMandi={(id) => setFocusedMandiId(id)}
          lang={lang}
          cropName={cropName}
        />
      ) : visibleMarkets.length === 0 ? (
        <div className="py-8 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
          <p>{isHi ? 'कोई मंडी इस फ़िल्टर से मेल नहीं खाती।' : 'No mandis match your current filter.'}</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setFilterMode('all');
            }}
            className="mt-2 px-3 py-1 rounded-lg bg-emerald-700 text-white font-bold cursor-pointer"
          >
            {isHi ? 'फ़िल्टर साफ़ करें' : 'Reset Filters'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {visibleMarkets.map((market) => {
            const isCustomMarket = !DEFAULT_MANDI_IDS.has(market.id);
            const isTargetMet = minPriceThreshold > 0 && market.pricePerKg >= minPriceThreshold;
            const transitMins = getEstimatedTransitMinutes(market);
            const modalPrice = getModalPrice(market);
            const netProfit = getEstimatedNetProfit(market, totalWeightKg);
            const breakEvenKg = getBreakEvenKg(market.transportCost || 0, market.pricePerKg || 0);
            const isBreakEvenCovered =
              breakEvenKg !== null && totalWeightKg > 0 && totalWeightKg >= breakEvenKg;
            const shortfallKg =
              breakEvenKg !== null && totalWeightKg < breakEvenKg
                ? Math.ceil(breakEvenKg - totalWeightKg)
                : 0;

            return (
              <div
                key={market.id}
                className={`rounded-xl p-4 sm:p-5 flex flex-col justify-between transition-colors ${
                  isTargetMet
                    ? 'border-2 border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/30'
                    : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 hover:border-emerald-300 dark:hover:border-emerald-700'
                }`}
              >
                <div>
                  {/* Mandi Name & Distance */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="font-bold text-slate-900 dark:text-white text-base leading-tight">
                          {getMandiName(market, lang)}
                        </h3>
                        {isCustomMarket && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300/70 dark:border-amber-800">
                            {isHi ? 'कस्टम' : 'Custom'}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          <span>{market.distanceKm} km {isHi ? 'दूर' : 'away'}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px]">
                          · <Clock className="w-3 h-3" /> {formatTransitDuration(transitMins, isHi)}
                        </span>
                        {isTargetMet && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-semibold">
                            · <CheckCircle2 className="w-3.5 h-3.5" /> {isHi ? 'अच्छा भाव' : 'Good Rate'}
                          </span>
                        )}
                      </div>
                    </div>

                    {markets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveMarket(market.id)}
                        className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-md transition-colors cursor-pointer"
                        title={t.deleteMarket}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Rate per kg */}
                  <div className="mb-2.5">
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor={`price-${market.id}`}
                        className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        {isHi ? 'आज का भाव (₹/kg)' : 'Today’s Rate (₹/kg)'}
                      </label>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        ₹{Math.round(market.pricePerKg * 100).toLocaleString('en-IN')}/{isHi ? 'क्विंटल' : 'qtl'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const nextVal = Math.max(0.5, Number(((market.pricePerKg || 0) - 1).toFixed(1)));
                          onUpdateMarket(market.id, {
                            pricePerKg: nextVal,
                            modalPricePerKg: nextVal,
                          });
                        }}
                        aria-label={isHi ? 'भाव ₹1 घटाएं' : 'Decrease rate by ₹1'}
                        className="w-11 h-11 sm:w-9 sm:h-9 shrink-0 rounded-xl sm:rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-black text-base flex items-center justify-center cursor-pointer active:scale-95 transition-colors"
                      >
                        −
                      </button>
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">₹</span>
                        <input
                          id={`price-${market.id}`}
                          type="number"
                          inputMode="decimal"
                          min="0.1"
                          step="0.1"
                          value={market.pricePerKg}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            const nextVal = isNaN(val) ? 0 : Math.max(0, val);
                            onUpdateMarket(market.id, {
                              pricePerKg: nextVal,
                              modalPricePerKg: nextVal,
                            });
                          }}
                          className="w-full h-11 sm:h-9 pl-7 pr-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl sm:rounded-lg text-base sm:text-sm font-bold tabular-nums text-slate-900 dark:text-white focus:outline-emerald-600 focus:border-emerald-600 transition-colors"
                          required
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const nextVal = Number(((market.pricePerKg || 0) + 1).toFixed(1));
                          onUpdateMarket(market.id, {
                            pricePerKg: nextVal,
                            modalPricePerKg: nextVal,
                          });
                        }}
                        aria-label={isHi ? 'भाव ₹1 बढ़ाएं' : 'Increase rate by ₹1'}
                        className="w-11 h-11 sm:w-9 sm:h-9 shrink-0 rounded-xl sm:rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-300 font-black text-base flex items-center justify-center cursor-pointer active:scale-95 transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* 7-Day Price Trend Sparkline */}
                  <PriceSparkline7d market={market} isHi={isHi} />

                  {/* Transport Fare */}
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor={`transport-${market.id}`}
                        className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        {isHi ? 'गाड़ी का किराया (₹)' : 'Transport Fare (₹)'}
                      </label>
                      <button
                        type="button"
                        onClick={() => setActiveEstimatorMarket(market)}
                        className="inline-flex items-center gap-1 py-1 px-2 -mr-2 rounded-lg text-xs sm:text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 cursor-pointer"
                      >
                        <Calculator className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                        <span>{isHi ? 'किराया निकालें' : 'Estimate Fare'}</span>
                      </button>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">₹</span>
                      <input
                        id={`transport-${market.id}`}
                        type="number"
                        inputMode="numeric"
                        min="0"
                        step="1"
                        value={market.transportCost}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          onUpdateMarket(market.id, {
                            transportCost: isNaN(val) ? 0 : Math.max(0, val),
                            isAutoCalculatedTransport: false,
                          });
                        }}
                        className="w-full h-11 sm:h-9 pl-7 pr-3 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl sm:rounded-lg text-base sm:text-sm font-bold tabular-nums text-slate-900 dark:text-white focus:outline-emerald-600 focus:border-emerald-600 transition-colors"
                        required
                      />
                    </div>
                  </div>

                  {/* Quick Insights Bubble: Break-even Quantity & Card Decision Metrics */}
                  <div
                    className={`mb-3 rounded-xl p-3 border text-xs transition-colors ${
                      breakEvenKg === null || (totalWeightKg > 0 && !isBreakEvenCovered)
                        ? 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/80'
                        : 'bg-white dark:bg-slate-900/90 border-emerald-200 dark:border-emerald-800/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span>{isHi ? 'त्वरित जानकारी' : 'Quick Insights'}</span>
                      </span>

                      {breakEvenKg === null ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200/80 dark:bg-amber-900 text-amber-950 dark:text-amber-200">
                          {isHi ? 'भाव लिखें' : 'Enter rate'}
                        </span>
                      ) : totalWeightKg <= 0 ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                          {isHi ? 'वजन लिखें' : 'Enter load'}
                        </span>
                      ) : isBreakEvenCovered ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{isHi ? 'किराया वसूल' : 'Fare Covered'}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200/90 dark:bg-amber-900 text-amber-950 dark:text-amber-200">
                          <AlertTriangle className="w-3 h-3" />
                          <span>
                            {isHi ? `${shortfallKg} kg कम` : `Need ${shortfallKg} kg more`}
                          </span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        {isHi ? 'ब्रेक-ईवन वजन:' : 'Break-even Qty:'}
                      </span>
                      <strong className="text-sm font-black text-slate-900 dark:text-white tabular-nums">
                        {breakEvenKg === null ? '—' : formatBreakEvenQty(breakEvenKg, isHi)}
                      </strong>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {breakEvenKg === null
                        ? isHi
                          ? 'ब्रेक-ईवन वजन निकालने के लिए ₹0 से अधिक भाव दर्ज करें'
                          : 'Enter a rate above ₹0/kg to see minimum load needed'
                        : isHi
                        ? `₹${(market.transportCost || 0).toLocaleString('en-IN')} गाड़ी किराया निकालने हेतु न्यूनतम वजन`
                        : `Min weight to cover ₹${(market.transportCost || 0).toLocaleString('en-IN')} fixed travel fare`}
                    </p>

                    <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">
                          {isHi ? 'अनुमानित कमाई: ' : 'Est. Profit: '}
                        </span>
                        <strong
                          className={`font-extrabold tabular-nums ${
                            netProfit >= 0
                              ? 'text-emerald-800 dark:text-emerald-300'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {netProfit < 0 ? '−' : ''}₹
                          {Math.abs(Math.round(netProfit)).toLocaleString('en-IN')}
                        </strong>
                      </div>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        {isHi ? 'मॉडल:' : 'Modal'} ₹{modalPrice}/kg
                      </span>
                    </div>
                  </div>
                </div>

                {/* Simple Footer Actions */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFocusedMandiId(market.id);
                      setDisplayMode('map');
                    }}
                    className="flex-1 min-h-11 sm:min-h-9 flex items-center justify-center gap-1.5 py-2 sm:py-1.5 px-2.5 rounded-xl sm:rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer active:scale-95"
                  >
                    <MapPin className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{isHi ? 'रास्ता' : 'Map'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenBuyers(market)}
                    className="flex-1 min-h-11 sm:min-h-9 flex items-center justify-center gap-1.5 py-2 sm:py-1.5 px-2.5 rounded-xl sm:rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer active:scale-95"
                  >
                    <Users className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{isHi ? 'खरीदार' : 'Buyers'}</span>
                  </button>

                  {onPreBookMarket && (
                    <button
                      type="button"
                      onClick={() => onPreBookMarket(market)}
                      className="flex-1 min-h-11 sm:min-h-9 flex items-center justify-center gap-1.5 py-2 sm:py-1.5 px-2.5 rounded-xl sm:rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-colors cursor-pointer active:scale-95"
                      title={isHi ? 'भाव लॉक करें' : 'Lock this rate'}
                    >
                      <Lock className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      <span>{isHi ? 'लॉक करें' : 'Lock'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Primary Compare CTA Button */}
      <div className="mt-6">
        <button
          type="button"
          onClick={onCompareClick}
          className="w-full min-h-12 flex items-center justify-center gap-2 bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white font-bold text-base py-3.5 px-6 rounded-xl shadow-sm transition-all cursor-pointer active:scale-[0.99]"
        >
          <span>{isHi ? 'सबसे फायदेमंद मंडी देखें' : 'See Best Mandi & Cash in Hand'}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      {/* Add New Market Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-xl border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 max-h-[90dvh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
              {isHi ? 'नई मंडी जोड़ें' : 'Add Another Mandi'}
            </h3>
            <form onSubmit={handleAddNew} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isHi ? 'मंडी का नाम' : 'Mandi Name'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={isHi ? 'जैसे: सूर्यापेट मंडी' : 'e.g. Suryapet AMC'}
                  value={newMarketName}
                  onChange={(e) => setNewMarketName(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isHi ? 'दूरी (km)' : 'Distance (km)'}
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="1000"
                    required
                    value={newDistance}
                    onChange={(e) => setNewDistance(parseFloat(e.target.value) || 0)}
                    className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {isHi ? 'भाव (₹/kg)' : 'Rate (₹/kg)'}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0.1"
                    step="0.1"
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(parseFloat(e.target.value) || 0)}
                    className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isHi ? 'गाड़ी का किराया (₹)' : 'Transport Fare (₹)'}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="10"
                  required
                  value={newTransport}
                  onChange={(e) => setNewTransport(parseFloat(e.target.value) || 0)}
                  className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-11 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 rounded-xl cursor-pointer"
                >
                  {t.close}
                </button>
                <button
                  type="submit"
                  className="min-h-11 px-5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-xs cursor-pointer"
                >
                  {isHi ? 'मंडी जोड़ें' : 'Add Mandi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Simple Fare Estimator Modal */}
      {activeEstimatorMarket && (
        <TransportEstimatorModal
          isOpen={!!activeEstimatorMarket}
          onClose={() => setActiveEstimatorMarket(null)}
          mandiName={activeEstimatorMarket.name}
          initialDistanceKm={activeEstimatorMarket.distanceKm}
          initialTransportCost={activeEstimatorMarket.transportCost}
          totalWeightKg={totalWeightKg}
          lang={lang}
          onApplyTransport={(cost, dist, vehicleId) => {
            onUpdateMarket(activeEstimatorMarket.id, {
              transportCost: cost,
              distanceKm: dist,
              vehicleType: vehicleId,
              isAutoCalculatedTransport: true,
            });
          }}
        />
      )}
    </div>
  );
};
