/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Crop, CropPriceRange } from '../types.ts';

function expandAllMarketPrices(
  basePrices: Record<'market1' | 'market2' | 'market3', number>,
  baseRanges: Record<'market1' | 'market2' | 'market3', CropPriceRange>
): {
  defaultPrices: Record<string, number>;
  priceRanges: Record<string, CropPriceRange>;
} {
  const m1 = basePrices.market1;
  const m2 = basePrices.market2;
  const m3 = basePrices.market3;

  const roundPrice = (v: number) => Number(v.toFixed(m1 < 10 ? 2 : 1));
  const m4Modal = roundPrice(m1 * 0.98);
  const m5Modal = roundPrice(m3 * 1.01);
  const m6Modal = roundPrice(m2 * 1.04);
  const m7Modal = roundPrice(m2 * 1.11);
  const m8Modal = roundPrice(m3 * 1.03);

  const buildHistory = (
    modal: number,
    minP: number,
    maxP: number,
    trend: 'rising' | 'stable' | 'falling',
    diff: number
  ): number[] => {
    const precision = modal < 10 ? 2 : 1;
    const round = (n: number) => Number(Math.max(0.5, n).toFixed(precision));
    const step =
      trend === 'rising'
        ? Math.max(modal * 0.008, Math.abs(diff) * 0.35)
        : trend === 'falling'
        ? -Math.max(modal * 0.008, Math.abs(diff) * 0.35)
        : 0;
    const series: number[] = [];
    for (let offset = 6; offset >= 1; offset -= 1) {
      const ripple = Math.sin(offset * 1.35 + modal) * (modal * 0.018);
      series.push(round(Math.min(maxP, Math.max(minP * 0.96, modal - step * offset + ripple))));
    }
    series.push(round(modal));
    return series;
  };

  const withHistory = (range: CropPriceRange): CropPriceRange => ({
    ...range,
    priceHistory7d:
      range.priceHistory7d && range.priceHistory7d.length >= 7
        ? range.priceHistory7d
        : buildHistory(range.modalPrice, range.minPrice, range.maxPrice, range.priceTrend, range.trendDiff),
  });

  const buildRange = (
    modal: number,
    trend: 'rising' | 'stable' | 'falling',
    arrival: number,
    diffRatio: number
  ): CropPriceRange => {
    const minPrice = roundPrice(modal * 0.9);
    const maxPrice = roundPrice(modal * 1.11);
    const trendDiff = roundPrice(modal * diffRatio);
    return {
      minPrice,
      modalPrice: modal,
      maxPrice,
      priceTrend: trend,
      trendDiff,
      dailyArrivalQuintals: arrival,
      priceHistory7d: buildHistory(modal, minPrice, maxPrice, trend, trendDiff),
    };
  };

  return {
    defaultPrices: {
      market1: m1,
      market2: m2,
      market3: m3,
      market4: m4Modal,
      market5: m5Modal,
      market6: m6Modal,
      market7: m7Modal,
      market8: m8Modal,
    },
    priceRanges: {
      market1: withHistory(baseRanges.market1),
      market2: withHistory(baseRanges.market2),
      market3: withHistory(baseRanges.market3),
      market4: buildRange(m4Modal, 'stable', Math.round((baseRanges.market1.dailyArrivalQuintals || 800) * 0.78), 0.01),
      market5: buildRange(m5Modal, 'rising', Math.round((baseRanges.market3.dailyArrivalQuintals || 1000) * 0.92), 0.025),
      market6: buildRange(m6Modal, 'rising', Math.round((baseRanges.market2.dailyArrivalQuintals || 2000) * 1.35), 0.04),
      market7: buildRange(m7Modal, 'rising', Math.round((baseRanges.market2.dailyArrivalQuintals || 2500) * 2.15), 0.055),
      market8: buildRange(m8Modal, 'stable', Math.round((baseRanges.market3.dailyArrivalQuintals || 1200) * 1.15), 0.015),
    },
  };
}

function createCrop(
  config: Omit<Crop, 'defaultPrices' | 'priceRanges'> & {
    prices: Record<'market1' | 'market2' | 'market3', number>;
    ranges: Record<'market1' | 'market2' | 'market3', CropPriceRange>;
  }
): Crop {
  const { prices, ranges, ...rest } = config;
  const expanded = expandAllMarketPrices(prices, ranges);
  return {
    ...rest,
    defaultPrices: expanded.defaultPrices,
    priceRanges: expanded.priceRanges,
  };
}

export const CROPS: Crop[] = [
  createCrop({
    id: 'tomato',
    nameEn: 'Tomato',
    nameHi: 'टमाटर (Tomato)',
    category: 'vegetable',
    standardBagWeightKg: 25, // 25kg plastic crate
    perishabilityRisk: 'high',
    prices: { market1: 18, market2: 21, market3: 19 },
    ranges: {
      market1: { minPrice: 15.5, modalPrice: 18, maxPrice: 20.5, priceTrend: 'rising', trendDiff: 1.2, dailyArrivalQuintals: 740 },
      market2: { minPrice: 18.0, modalPrice: 21, maxPrice: 24.0, priceTrend: 'rising', trendDiff: 2.0, dailyArrivalQuintals: 1650 },
      market3: { minPrice: 16.5, modalPrice: 19, maxPrice: 22.0, priceTrend: 'stable', trendDiff: 0.0, dailyArrivalQuintals: 920 },
    },
  }),
  createCrop({
    id: 'paddy',
    nameEn: 'Paddy (Rice)',
    nameHi: 'धान / चावल (Paddy Rice)',
    category: 'grain',
    standardBagWeightKg: 50,
    perishabilityRisk: 'low',
    mspPerQuintal: 2300,
    prices: { market1: 24, market2: 23, market3: 25 },
    ranges: {
      market1: { minPrice: 22.5, modalPrice: 24, maxPrice: 25.5, priceTrend: 'rising', trendDiff: 0.8, dailyArrivalQuintals: 2400 },
      market2: { minPrice: 21.0, modalPrice: 23, maxPrice: 24.2, priceTrend: 'falling', trendDiff: -0.5, dailyArrivalQuintals: 3100 },
      market3: { minPrice: 23.5, modalPrice: 25, maxPrice: 26.8, priceTrend: 'rising', trendDiff: 1.5, dailyArrivalQuintals: 1800 },
    },
  }),
  createCrop({
    id: 'chilli',
    nameEn: 'Chilli (Red / Green)',
    nameHi: 'मिर्च (Chilli)',
    category: 'spice',
    standardBagWeightKg: 40,
    perishabilityRisk: 'medium',
    prices: { market1: 65, market2: 70, market3: 67 },
    ranges: {
      market1: { minPrice: 58, modalPrice: 65, maxPrice: 72, priceTrend: 'stable', trendDiff: 0, dailyArrivalQuintals: 420 },
      market2: { minPrice: 64, modalPrice: 70, maxPrice: 78, priceTrend: 'rising', trendDiff: 3.5, dailyArrivalQuintals: 980 },
      market3: { minPrice: 60, modalPrice: 67, maxPrice: 74, priceTrend: 'rising', trendDiff: 1.8, dailyArrivalQuintals: 650 },
    },
  }),
  createCrop({
    id: 'wheat',
    nameEn: 'Wheat (Gehun)',
    nameHi: 'गेहूं (Wheat)',
    category: 'grain',
    standardBagWeightKg: 50,
    perishabilityRisk: 'low',
    mspPerQuintal: 2425,
    prices: { market1: 26, market2: 28, market3: 27.5 },
    ranges: {
      market1: { minPrice: 24.5, modalPrice: 26, maxPrice: 27.2, priceTrend: 'stable', trendDiff: 0.2, dailyArrivalQuintals: 4500 },
      market2: { minPrice: 26.0, modalPrice: 28, maxPrice: 29.5, priceTrend: 'rising', trendDiff: 1.0, dailyArrivalQuintals: 5800 },
      market3: { minPrice: 25.5, modalPrice: 27.5, maxPrice: 28.8, priceTrend: 'stable', trendDiff: 0.0, dailyArrivalQuintals: 3900 },
    },
  }),
  createCrop({
    id: 'onion',
    nameEn: 'Onion (Pyaz)',
    nameHi: 'प्याज (Onion)',
    category: 'vegetable',
    standardBagWeightKg: 50,
    perishabilityRisk: 'medium',
    prices: { market1: 22, market2: 25.5, market3: 24 },
    ranges: {
      market1: { minPrice: 19, modalPrice: 22, maxPrice: 24.5, priceTrend: 'falling', trendDiff: -1.0, dailyArrivalQuintals: 2100 },
      market2: { minPrice: 22.5, modalPrice: 25.5, maxPrice: 28.0, priceTrend: 'rising', trendDiff: 2.2, dailyArrivalQuintals: 4800 },
      market3: { minPrice: 21.0, modalPrice: 24, maxPrice: 26.5, priceTrend: 'rising', trendDiff: 0.8, dailyArrivalQuintals: 2900 },
    },
  }),
  createCrop({
    id: 'potato',
    nameEn: 'Potato (Aloo)',
    nameHi: 'आलू (Potato)',
    category: 'vegetable',
    standardBagWeightKg: 50,
    perishabilityRisk: 'low',
    prices: { market1: 16, market2: 18, market3: 17.2 },
    ranges: {
      market1: { minPrice: 14.5, modalPrice: 16, maxPrice: 17.5, priceTrend: 'stable', trendDiff: 0.0, dailyArrivalQuintals: 3400 },
      market2: { minPrice: 16.0, modalPrice: 18, maxPrice: 19.8, priceTrend: 'rising', trendDiff: 0.9, dailyArrivalQuintals: 5100 },
      market3: { minPrice: 15.2, modalPrice: 17.2, maxPrice: 18.5, priceTrend: 'falling', trendDiff: -0.4, dailyArrivalQuintals: 2800 },
    },
  }),
  createCrop({
    id: 'mustard',
    nameEn: 'Mustard (Sarson)',
    nameHi: 'सरसों (Mustard)',
    category: 'cash',
    standardBagWeightKg: 50,
    perishabilityRisk: 'low',
    mspPerQuintal: 5950,
    prices: { market1: 52, market2: 56, market3: 54.5 },
    ranges: {
      market1: { minPrice: 49, modalPrice: 52, maxPrice: 54.5, priceTrend: 'stable', trendDiff: 0.5, dailyArrivalQuintals: 1200 },
      market2: { minPrice: 53, modalPrice: 56, maxPrice: 58.5, priceTrend: 'rising', trendDiff: 1.8, dailyArrivalQuintals: 2400 },
      market3: { minPrice: 51, modalPrice: 54.5, maxPrice: 57.0, priceTrend: 'rising', trendDiff: 1.1, dailyArrivalQuintals: 1600 },
    },
  }),
  createCrop({
    id: 'cotton',
    nameEn: 'Cotton (Kapas)',
    nameHi: 'कपास (Cotton)',
    category: 'cash',
    standardBagWeightKg: 50,
    perishabilityRisk: 'low',
    mspPerQuintal: 7121,
    prices: { market1: 68, market2: 72, market3: 71 },
    ranges: {
      market1: { minPrice: 65, modalPrice: 68, maxPrice: 71, priceTrend: 'falling', trendDiff: -1.2, dailyArrivalQuintals: 1800 },
      market2: { minPrice: 69, modalPrice: 72, maxPrice: 75.5, priceTrend: 'rising', trendDiff: 2.0, dailyArrivalQuintals: 3900 },
      market3: { minPrice: 67, modalPrice: 71, maxPrice: 74, priceTrend: 'stable', trendDiff: 0.0, dailyArrivalQuintals: 2200 },
    },
  }),
  createCrop({
    id: 'soybean',
    nameEn: 'Soybean (Soyabean)',
    nameHi: 'सोयाबीन (Soybean)',
    category: 'cash',
    standardBagWeightKg: 50,
    perishabilityRisk: 'low',
    mspPerQuintal: 4892,
    prices: { market1: 46, market2: 49.5, market3: 48 },
    ranges: {
      market1: { minPrice: 43.5, modalPrice: 46, maxPrice: 48.0, priceTrend: 'stable', trendDiff: 0.2, dailyArrivalQuintals: 2600 },
      market2: { minPrice: 47.0, modalPrice: 49.5, maxPrice: 52.0, priceTrend: 'rising', trendDiff: 1.5, dailyArrivalQuintals: 4200 },
      market3: { minPrice: 45.5, modalPrice: 48, maxPrice: 50.5, priceTrend: 'rising', trendDiff: 0.8, dailyArrivalQuintals: 3100 },
    },
  }),
  createCrop({
    id: 'maize',
    nameEn: 'Maize (Makka / Corn)',
    nameHi: 'मक्का (Maize Corn)',
    category: 'grain',
    standardBagWeightKg: 50,
    perishabilityRisk: 'low',
    mspPerQuintal: 2225,
    prices: { market1: 22, market2: 24, market3: 23.2 },
    ranges: {
      market1: { minPrice: 20.5, modalPrice: 22, maxPrice: 23.5, priceTrend: 'rising', trendDiff: 0.7, dailyArrivalQuintals: 3200 },
      market2: { minPrice: 22.0, modalPrice: 24, maxPrice: 25.8, priceTrend: 'rising', trendDiff: 1.2, dailyArrivalQuintals: 4800 },
      market3: { minPrice: 21.5, modalPrice: 23.2, maxPrice: 24.5, priceTrend: 'stable', trendDiff: 0.0, dailyArrivalQuintals: 2900 },
    },
  }),
  createCrop({
    id: 'chana',
    nameEn: 'Gram / Chickpea (Chana)',
    nameHi: 'चना (Chana / Gram)',
    category: 'pulse',
    standardBagWeightKg: 50,
    perishabilityRisk: 'low',
    mspPerQuintal: 5650,
    prices: { market1: 58, market2: 62.5, market3: 60 },
    ranges: {
      market1: { minPrice: 55, modalPrice: 58, maxPrice: 60.5, priceTrend: 'stable', trendDiff: 0.0, dailyArrivalQuintals: 1900 },
      market2: { minPrice: 59, modalPrice: 62.5, maxPrice: 65.0, priceTrend: 'rising', trendDiff: 2.1, dailyArrivalQuintals: 3400 },
      market3: { minPrice: 57, modalPrice: 60, maxPrice: 63.0, priceTrend: 'rising', trendDiff: 1.0, dailyArrivalQuintals: 2200 },
    },
  }),
  createCrop({
    id: 'groundnut',
    nameEn: 'Groundnut (Mungfali)',
    nameHi: 'मूंगफली (Groundnut)',
    category: 'cash',
    standardBagWeightKg: 40,
    perishabilityRisk: 'low',
    mspPerQuintal: 6783,
    prices: { market1: 64, market2: 69, market3: 67 },
    ranges: {
      market1: { minPrice: 60, modalPrice: 64, maxPrice: 67, priceTrend: 'stable', trendDiff: 0.4, dailyArrivalQuintals: 1500 },
      market2: { minPrice: 65, modalPrice: 69, maxPrice: 72.5, priceTrend: 'rising', trendDiff: 2.0, dailyArrivalQuintals: 2800 },
      market3: { minPrice: 63, modalPrice: 67, maxPrice: 70, priceTrend: 'rising', trendDiff: 1.1, dailyArrivalQuintals: 1900 },
    },
  }),
  createCrop({
    id: 'garlic',
    nameEn: 'Garlic (Lahsun)',
    nameHi: 'लहसुन (Garlic)',
    category: 'spice',
    standardBagWeightKg: 40,
    perishabilityRisk: 'medium',
    prices: { market1: 110, market2: 125, market3: 118 },
    ranges: {
      market1: { minPrice: 95, modalPrice: 110, maxPrice: 125, priceTrend: 'rising', trendDiff: 5.0, dailyArrivalQuintals: 620 },
      market2: { minPrice: 110, modalPrice: 125, maxPrice: 140, priceTrend: 'rising', trendDiff: 8.5, dailyArrivalQuintals: 1250 },
      market3: { minPrice: 102, modalPrice: 118, maxPrice: 132, priceTrend: 'stable', trendDiff: 1.0, dailyArrivalQuintals: 840 },
    },
  }),
  createCrop({
    id: 'ginger',
    nameEn: 'Ginger (Adrak)',
    nameHi: 'अदरक (Ginger)',
    category: 'vegetable',
    standardBagWeightKg: 40,
    perishabilityRisk: 'high',
    prices: { market1: 75, market2: 85, market3: 80 },
    ranges: {
      market1: { minPrice: 68, modalPrice: 75, maxPrice: 82, priceTrend: 'stable', trendDiff: 0.5, dailyArrivalQuintals: 480 },
      market2: { minPrice: 78, modalPrice: 85, maxPrice: 94, priceTrend: 'rising', trendDiff: 4.0, dailyArrivalQuintals: 890 },
      market3: { minPrice: 73, modalPrice: 80, maxPrice: 88, priceTrend: 'rising', trendDiff: 2.0, dailyArrivalQuintals: 610 },
    },
  }),
  createCrop({
    id: 'turmeric',
    nameEn: 'Turmeric (Haldi)',
    nameHi: 'हल्दी (Turmeric)',
    category: 'spice',
    standardBagWeightKg: 50,
    perishabilityRisk: 'low',
    prices: { market1: 135, market2: 152, market3: 145 },
    ranges: {
      market1: { minPrice: 122, modalPrice: 135, maxPrice: 148, priceTrend: 'rising', trendDiff: 3.0, dailyArrivalQuintals: 710 },
      market2: { minPrice: 138, modalPrice: 152, maxPrice: 165, priceTrend: 'rising', trendDiff: 6.5, dailyArrivalQuintals: 1400 },
      market3: { minPrice: 130, modalPrice: 145, maxPrice: 158, priceTrend: 'rising', trendDiff: 4.0, dailyArrivalQuintals: 950 },
    },
  }),
  createCrop({
    id: 'sugarcane',
    nameEn: 'Sugarcane (Ganna)',
    nameHi: 'गन्ना (Sugarcane)',
    category: 'cash',
    standardBagWeightKg: 100,
    perishabilityRisk: 'medium',
    mspPerQuintal: 340,
    prices: { market1: 3.4, market2: 3.7, market3: 3.55 },
    ranges: {
      market1: { minPrice: 3.2, modalPrice: 3.4, maxPrice: 3.6, priceTrend: 'stable', trendDiff: 0.05, dailyArrivalQuintals: 9500 },
      market2: { minPrice: 3.5, modalPrice: 3.7, maxPrice: 3.9, priceTrend: 'rising', trendDiff: 0.1, dailyArrivalQuintals: 14500 },
      market3: { minPrice: 3.35, modalPrice: 3.55, maxPrice: 3.75, priceTrend: 'stable', trendDiff: 0.0, dailyArrivalQuintals: 11000 },
    },
  }),
  // Newly expanded real-world Indian agricultural commodities
  createCrop({
    id: 'arhar',
    nameEn: 'Arhar / Tur Dal (Pigeon Pea)',
    nameHi: 'अरहर / तूर दाल (Arhar Tur)',
    category: 'pulse',
    standardBagWeightKg: 50,
    perishabilityRisk: 'low',
    mspPerQuintal: 7550,
    prices: { market1: 76, market2: 81.5, market3: 79 },
    ranges: {
      market1: { minPrice: 72, modalPrice: 76, maxPrice: 79.5, priceTrend: 'rising', trendDiff: 1.5, dailyArrivalQuintals: 1100 },
      market2: { minPrice: 77, modalPrice: 81.5, maxPrice: 85.0, priceTrend: 'rising', trendDiff: 2.8, dailyArrivalQuintals: 2300 },
      market3: { minPrice: 74, modalPrice: 79, maxPrice: 82.0, priceTrend: 'stable', trendDiff: 0.4, dailyArrivalQuintals: 1550 },
    },
  }),
  createCrop({
    id: 'moong',
    nameEn: 'Green Gram (Moong)',
    nameHi: 'मूंग दाल (Green Moong)',
    category: 'pulse',
    standardBagWeightKg: 50,
    perishabilityRisk: 'low',
    mspPerQuintal: 8682,
    prices: { market1: 84, market2: 89, market3: 86.5 },
    ranges: {
      market1: { minPrice: 79, modalPrice: 84, maxPrice: 87, priceTrend: 'stable', trendDiff: 0.5, dailyArrivalQuintals: 820 },
      market2: { minPrice: 84.5, modalPrice: 89, maxPrice: 92.5, priceTrend: 'rising', trendDiff: 2.2, dailyArrivalQuintals: 1680 },
      market3: { minPrice: 82, modalPrice: 86.5, maxPrice: 90, priceTrend: 'rising', trendDiff: 1.3, dailyArrivalQuintals: 1150 },
    },
  }),
  createCrop({
    id: 'bajra',
    nameEn: 'Pearl Millet (Bajra)',
    nameHi: 'बाजरा (Bajra / Millet)',
    category: 'grain',
    standardBagWeightKg: 50,
    perishabilityRisk: 'low',
    mspPerQuintal: 2625,
    prices: { market1: 25.5, market2: 27.5, market3: 26.5 },
    ranges: {
      market1: { minPrice: 23.5, modalPrice: 25.5, maxPrice: 27.0, priceTrend: 'stable', trendDiff: 0.2, dailyArrivalQuintals: 2400 },
      market2: { minPrice: 25.5, modalPrice: 27.5, maxPrice: 29.0, priceTrend: 'rising', trendDiff: 1.0, dailyArrivalQuintals: 3600 },
      market3: { minPrice: 24.5, modalPrice: 26.5, maxPrice: 28.0, priceTrend: 'stable', trendDiff: 0.0, dailyArrivalQuintals: 2700 },
    },
  }),
  createCrop({
    id: 'cauliflower',
    nameEn: 'Cauliflower (Gobhi)',
    nameHi: 'फूलगोभी (Cauliflower)',
    category: 'vegetable',
    standardBagWeightKg: 35,
    perishabilityRisk: 'high',
    prices: { market1: 19, market2: 23, market3: 21 },
    ranges: {
      market1: { minPrice: 16, modalPrice: 19, maxPrice: 21.5, priceTrend: 'rising', trendDiff: 1.2, dailyArrivalQuintals: 950 },
      market2: { minPrice: 20, modalPrice: 23, maxPrice: 26.0, priceTrend: 'rising', trendDiff: 2.4, dailyArrivalQuintals: 1840 },
      market3: { minPrice: 18, modalPrice: 21, maxPrice: 23.5, priceTrend: 'stable', trendDiff: 0.5, dailyArrivalQuintals: 1220 },
    },
  }),
  createCrop({
    id: 'green_peas',
    nameEn: 'Green Peas (Matar)',
    nameHi: 'हरी मटर (Green Peas)',
    category: 'vegetable',
    standardBagWeightKg: 40,
    perishabilityRisk: 'high',
    prices: { market1: 38, market2: 44, market3: 41 },
    ranges: {
      market1: { minPrice: 34, modalPrice: 38, maxPrice: 41.5, priceTrend: 'rising', trendDiff: 2.0, dailyArrivalQuintals: 780 },
      market2: { minPrice: 40, modalPrice: 44, maxPrice: 48.0, priceTrend: 'rising', trendDiff: 3.5, dailyArrivalQuintals: 1620 },
      market3: { minPrice: 37, modalPrice: 41, maxPrice: 44.5, priceTrend: 'rising', trendDiff: 1.6, dailyArrivalQuintals: 1090 },
    },
  }),
  createCrop({
    id: 'mango',
    nameEn: 'Mango (Dasheri / Alphonso)',
    nameHi: 'आम (Mango Dasheri)',
    category: 'cash',
    standardBagWeightKg: 20,
    perishabilityRisk: 'high',
    prices: { market1: 48, market2: 56, market3: 52 },
    ranges: {
      market1: { minPrice: 42, modalPrice: 48, maxPrice: 53, priceTrend: 'stable', trendDiff: 0.5, dailyArrivalQuintals: 1120 },
      market2: { minPrice: 50, modalPrice: 56, maxPrice: 62, priceTrend: 'rising', trendDiff: 3.0, dailyArrivalQuintals: 2450 },
      market3: { minPrice: 46, modalPrice: 52, maxPrice: 57, priceTrend: 'rising', trendDiff: 1.5, dailyArrivalQuintals: 1580 },
    },
  }),
  createCrop({
    id: 'banana',
    nameEn: 'Banana (Grand Naine / Kela)',
    nameHi: 'केला (Banana)',
    category: 'vegetable',
    standardBagWeightKg: 25,
    perishabilityRisk: 'high',
    prices: { market1: 20, market2: 24, market3: 22 },
    ranges: {
      market1: { minPrice: 17.5, modalPrice: 20, maxPrice: 22, priceTrend: 'stable', trendDiff: 0.2, dailyArrivalQuintals: 1650 },
      market2: { minPrice: 21.0, modalPrice: 24, maxPrice: 26.5, priceTrend: 'rising', trendDiff: 1.4, dailyArrivalQuintals: 3200 },
      market3: { minPrice: 19.5, modalPrice: 22, maxPrice: 24.5, priceTrend: 'rising', trendDiff: 0.8, dailyArrivalQuintals: 2100 },
    },
  }),
  createCrop({
    id: 'coriander',
    nameEn: 'Coriander Seeds (Dhaniya)',
    nameHi: 'धनिया (Coriander)',
    category: 'spice',
    standardBagWeightKg: 40,
    perishabilityRisk: 'low',
    prices: { market1: 72, market2: 79, market3: 75.5 },
    ranges: {
      market1: { minPrice: 66, modalPrice: 72, maxPrice: 77, priceTrend: 'rising', trendDiff: 2.0, dailyArrivalQuintals: 540 },
      market2: { minPrice: 73, modalPrice: 79, maxPrice: 84, priceTrend: 'rising', trendDiff: 3.4, dailyArrivalQuintals: 1280 },
      market3: { minPrice: 70, modalPrice: 75.5, maxPrice: 80, priceTrend: 'stable', trendDiff: 0.8, dailyArrivalQuintals: 790 },
    },
  }),
];

export const VEHICLE_RATES = [
  { id: 'mini_truck', nameEn: 'Chota Hathi / Tata Ace (1.0 Ton)', nameHi: 'छोटा हाथी / टाटा ऐस (1 टन)', ratePerKm: 18, baseFare: 300, maxCapacityKg: 1000 },
  { id: 'bolero_pickup', nameEn: 'Pickup Bolero (1.7 Ton)', nameHi: 'बोलेरो पिकअप (1.7 टन)', ratePerKm: 24, baseFare: 450, maxCapacityKg: 1750 },
  { id: 'tractor_trolley', nameEn: 'Tractor Trolley (3.5 Ton)', nameHi: 'ट्रैक्टर ट्रॉली (3.5 टन)', ratePerKm: 22, baseFare: 400, maxCapacityKg: 3500 },
  { id: 'medium_truck_6w', nameEn: '6-Wheeler Truck (7 Ton)', nameHi: '6 चक्का ट्रक (7 टन)', ratePerKm: 34, baseFare: 800, maxCapacityKg: 7000 },
  { id: 'heavy_truck_10w', nameEn: '10-Wheeler Truck (16 Ton)', nameHi: '10 चक्का ट्रक (16 टन)', ratePerKm: 48, baseFare: 1200, maxCapacityKg: 16000 },
];

export const getCropName = (crop: Crop, lang: string): string => {
  const customMap: Record<string, Record<string, string>> = {
    tomato: {
      en: 'Tomato',
      hi: 'टमाटर (Tomato)',
      pa: 'ਟਮਾਟਰ (Tomato)',
      mr: 'टोमॅटो (Tomato)',
      te: 'టమోటా (Tomato)',
      gu: 'ટામેટા (Tomato)',
      bn: 'টমেটো (Tomato)',
      ta: 'தக்காளி (Tomato)',
      kn: 'ಟೊಮೆಟೊ (Tomato)',
      ml: 'തക്കാളി (Tomato)',
      or: 'ବିଲାତି ବାଇଗଣ (Tomato)',
    },
    paddy: {
      en: 'Paddy (Rice)',
      hi: 'धान / चावल (Paddy)',
      pa: 'ਝੋਨਾ / ਚਾਵਲ (Paddy)',
      mr: 'भात / तांदूळ (Paddy)',
      te: 'వరి / బియ్యం (Paddy)',
      gu: 'ડાંગર / ચોખા (Paddy)',
      bn: 'ধান / চাল (Paddy)',
      ta: 'நெல் / அரிசி (Paddy)',
      kn: 'ಭತ್ತ / ಅಕ್ಕಿ (Paddy)',
      ml: 'നെല്ല് / അരി (Paddy)',
      or: 'ଧାନ / ଚାଉଳ (Paddy)',
    },
    chilli: {
      en: 'Chilli (Red / Green)',
      hi: 'मिर्च (Chilli)',
      pa: 'ਮਿਰਚ (Chilli)',
      mr: 'मिरची (Chilli)',
      te: 'మిరపకాయ (Chilli)',
      gu: 'મરચાં (Chilli)',
      bn: 'মরিচ (Chilli)',
      ta: 'மிளகாய் (Chilli)',
      kn: 'ಮೆಣಸಿನಕಾಯಿ (Chilli)',
      ml: 'മുളക് (Chilli)',
      or: 'ଲଙ୍କା (Chilli)',
    },
    onion: {
      en: 'Onion (Nashik Red)',
      hi: 'प्याज (Onion)',
      pa: 'ਪਿਆਜ਼ (Onion)',
      mr: 'कांदा (नाशिक लाल)',
      te: 'ఉల్లిపాయ (Onion)',
      gu: 'ડુંગળી (Onion)',
      bn: 'পেঁয়াজ (Onion)',
      ta: 'வெங்காயம் (Onion)',
      kn: 'ಈರುಳ್ಳಿ (Onion)',
      ml: 'സവാള (Onion)',
      or: 'ପିଆଜ (Onion)',
    },
    potato: {
      en: 'Potato (Agra Jyoti)',
      hi: 'आलू (Potato)',
      pa: 'ਆਲੂ (Potato)',
      mr: 'बटाटा (Potato)',
      te: 'బంగాళాదుంప (Potato)',
      gu: 'બટાકા (Potato)',
      bn: 'আলু (Potato)',
      ta: 'உருளைக்கிழங்கு (Potato)',
      kn: 'ಆಲೂಗಡ್ಡೆ (Potato)',
      ml: 'ഉരുളക്കിഴങ്ങ് (Potato)',
      or: 'ଆଳୁ (Potato)',
    },
    wheat: {
      en: 'Wheat (Sharbati)',
      hi: 'गेहूं (Wheat)',
      pa: 'ਕਣਕ (Wheat)',
      mr: 'गहू (Wheat)',
      te: 'గోధుమలు (Wheat)',
      gu: 'ઘઉં (Wheat)',
      bn: 'গম (Wheat)',
      ta: 'கோதுமை (Wheat)',
      kn: 'ಗೋಧಿ (Wheat)',
      ml: 'ഗോതമ്പ് (Wheat)',
      or: 'ଗହମ (Wheat)',
    },
    mustard: {
      en: 'Mustard / Rapeseed',
      hi: 'सरसों / राई (Mustard)',
      pa: 'ਸਰ੍ਹੋਂ / ਰਾਈ (Mustard)',
      mr: 'मोहरी (Mustard)',
      te: 'ఆవాలు (Mustard)',
      gu: 'રાઈ / સરસવ (Mustard)',
      bn: 'সরিষা (Mustard)',
      ta: 'கடுகு (Mustard)',
      kn: 'ಸಾಸಿವೆ (Mustard)',
      ml: 'കടുക് (Mustard)',
      or: 'ସୋରିଷ (Mustard)',
    },
    cotton: {
      en: 'Cotton (Kapas)',
      hi: 'कपास (Cotton)',
      pa: 'ਕਪਾਹ / ਨਰਮਾ (Cotton)',
      mr: 'कापूस (Cotton)',
      te: 'పత్తి (Cotton)',
      gu: 'કપાસ (Cotton)',
      bn: 'তুলা (Cotton)',
      ta: 'பருத்தி (Cotton)',
      kn: 'ಹತ್ತಿ (Cotton)',
      ml: 'പരുത്തി (Cotton)',
      or: 'କପା (Cotton)',
    },
    soybean: {
      en: 'Soybean (Soyabean)',
      hi: 'सोयाबीन (Soybean)',
      pa: 'ਸੋਇਆਬੀਨ (Soybean)',
      mr: 'सोयाबीन (Soybean)',
      te: 'సోయాబీన్ (Soybean)',
      gu: 'સોયાબીન (Soybean)',
      bn: 'সয়াবিন (Soybean)',
      ta: 'சோயாபீன் (Soybean)',
      kn: 'ಸೋಯಾಬೀನ್ (Soybean)',
      ml: 'സോയാബീൻ (Soybean)',
      or: 'ସୋୟାବିନ୍ (Soybean)',
    },
    maize: {
      en: 'Maize (Makka / Corn)',
      hi: 'मक्का (Maize Corn)',
      pa: 'ਮੱਕੀ (Maize)',
      mr: 'मका (Maize)',
      te: 'మొక్కజొన్న (Maize)',
      gu: 'મકાઈ (Maize)',
      bn: 'ভুট্টা (Maize)',
      ta: 'மக்காச்சோளம் (Maize)',
      kn: 'ಮೆಕ್ಕೆಜೋಳ (Maize)',
      ml: 'ചോളം (Maize)',
      or: 'ମକା (Maize)',
    },
    chana: {
      en: 'Gram / Chickpea (Chana)',
      hi: 'चना (Chana / Gram)',
      pa: 'ਛੋਲੇ / ਚਣਾ (Chana)',
      mr: 'हरभरा / चणा (Chana)',
      te: 'శనగలు (Chana)',
      gu: 'ચણા (Chana)',
      bn: 'ছোলা (Chana)',
      ta: 'கொண்டைக்கடலை (Chana)',
      kn: 'ಕಡಲೆ (Chana)',
      ml: 'കടല (Chana)',
      or: 'ବୁଟ / ଚଣା (Chana)',
    },
    groundnut: {
      en: 'Groundnut (Mungfali)',
      hi: 'मूंगफली (Groundnut)',
      pa: 'ਮੂੰਗਫਲੀ (Groundnut)',
      mr: 'भुईमूग (Groundnut)',
      te: 'వేరుశనగ (Groundnut)',
      gu: 'મગફળી (Groundnut)',
      bn: 'চীনাবাদাম (Groundnut)',
      ta: 'வேர்க்கடலை (Groundnut)',
      kn: 'ಕಡಲೆಕಾಯಿ (Groundnut)',
      ml: 'നിലക്കടല (Groundnut)',
      or: 'ଚିନାବାଦାମ (Groundnut)',
    },
    garlic: {
      en: 'Garlic (Lahsun)',
      hi: 'लहसुन (Garlic)',
      pa: 'ਲਸਣ (Garlic)',
      mr: 'लसूण (Garlic)',
      te: 'వెల్లుల్లి (Garlic)',
      gu: 'લસણ (Garlic)',
      bn: 'রসুন (Garlic)',
      ta: 'பூண்டு (Garlic)',
      kn: 'ಬೆಳ್ಳುಳ್ಳಿ (Garlic)',
      ml: 'വെളുത്തുള്ളി (Garlic)',
      or: 'ରସୁଣ (Garlic)',
    },
    ginger: {
      en: 'Ginger (Adrak)',
      hi: 'अदरक (Ginger)',
      pa: 'ਅਦਰਕ (Ginger)',
      mr: 'आले (Ginger)',
      te: 'అల్లం (Ginger)',
      gu: 'આદુ (Ginger)',
      bn: 'আদা (Ginger)',
      ta: 'இஞ்சி (Ginger)',
      kn: 'ಶುಂಠಿ (Ginger)',
      ml: 'ഇഞ്ചി (Ginger)',
      or: 'ଅଦା (Ginger)',
    },
    turmeric: {
      en: 'Turmeric (Haldi)',
      hi: 'हल्दी (Turmeric)',
      pa: 'ਹਲਦੀ (Turmeric)',
      mr: 'हळद (Turmeric)',
      te: 'పసుపు (Turmeric)',
      gu: 'હળદર (Turmeric)',
      bn: 'হলুদ (Turmeric)',
      ta: 'மஞ்சள் (Turmeric)',
      kn: 'ಅರಿಶಿನ (Turmeric)',
      ml: 'മഞ്ഞൾ (Turmeric)',
      or: 'ହଳଦୀ (Turmeric)',
    },
    sugarcane: {
      en: 'Sugarcane (Ganna)',
      hi: 'गन्ना (Sugarcane)',
      pa: 'ਗੰਨਾ (Sugarcane)',
      mr: 'ऊस (Sugarcane)',
      te: 'చెరకు (Sugarcane)',
      gu: 'શેરડી (Sugarcane)',
      bn: 'আখ (Sugarcane)',
      ta: 'கரும்பு (Sugarcane)',
      kn: 'ಕಬ್ಬು (Sugarcane)',
      ml: 'കരിമ്പ് (Sugarcane)',
      or: 'ଆଖୁ (Sugarcane)',
    },
    arhar: {
      en: 'Arhar / Tur Dal',
      hi: 'अरहर / तूर दाल (Arhar)',
      pa: 'ਅਰਹਰ / ਤੂਰ ਦਾਲ',
      mr: 'तूर डाळ (Arhar)',
      te: 'కందులు (Arhar)',
      gu: 'તુવેર દાળ (Arhar)',
      bn: 'অড়হর ডাল (Arhar)',
      ta: 'துவரம் பருப்பு (Arhar)',
      kn: 'ತೊಗರಿ ಬೇಳೆ (Arhar)',
      ml: 'തുവരപ്പരിപ്പ് (Arhar)',
      or: 'ହରଡ଼ ଡାଲି (Arhar)',
    },
    moong: {
      en: 'Green Gram (Moong)',
      hi: 'मूंग दाल (Moong)',
      pa: 'ਮੂੰਗੀ ਦੀ ਦਾਲ (Moong)',
      mr: 'मूग डाळ (Moong)',
      te: 'పెసలు (Moong)',
      gu: 'મગ (Moong)',
      bn: 'মুগ ডাল (Moong)',
      ta: 'பாசிப்பருப்பு (Moong)',
      kn: 'ಹೆಸರುಕಾಳು (Moong)',
      ml: 'ചെറുപയർ (Moong)',
      or: 'ମୁଗ (Moong)',
    },
    bajra: {
      en: 'Pearl Millet (Bajra)',
      hi: 'बाजरा (Bajra)',
      pa: 'ਬਾਜਰਾ (Bajra)',
      mr: 'बाजरी (Bajra)',
      te: 'సజ్జలు (Bajra)',
      gu: 'બાજરી (Bajra)',
      bn: 'বাজরা (Bajra)',
      ta: 'கம்பு (Bajra)',
      kn: 'ಸಜ್ಜೆ (Bajra)',
      ml: 'കമ്പ് (Bajra)',
      or: 'ବାଜରା (Bajra)',
    },
    cauliflower: {
      en: 'Cauliflower (Gobhi)',
      hi: 'फूलगोभी (Cauliflower)',
      pa: 'ਫੁੱਲ ਗੋਭੀ (Gobhi)',
      mr: 'फ्लॉवर / फुलकोबी',
      te: 'కాలిఫ్లవర్ (Gobhi)',
      gu: 'ફ્લાવર (Gobhi)',
      bn: 'ফুলকপি (Gobhi)',
      ta: 'காலிஃபிளவர்',
      kn: 'ಹೂಕೋಸು',
      ml: 'കോളിഫ്ലവർ',
      or: 'ଫୁଲକୋବି',
    },
    green_peas: {
      en: 'Green Peas (Matar)',
      hi: 'हरी मटर (Green Peas)',
      pa: 'ਹਰੇ ਮਟਰ (Peas)',
      mr: 'हिरवे मटार (Peas)',
      te: 'పచ్చి బఠానీ (Peas)',
      gu: 'લીલા વટાણા (Peas)',
      bn: 'মটরশুঁটি (Peas)',
      ta: 'பச்சை பட்டாணி',
      kn: 'ಹಸಿ ಬಟಾಣಿ',
      ml: 'ഗ്രീൻ പീസ്',
      or: 'ମଟର ଛୁଇଁ',
    },
    mango: {
      en: 'Mango (Dasheri)',
      hi: 'आम (Mango)',
      pa: 'ਅੰਬ (Mango)',
      mr: 'आंबा (Mango)',
      te: 'మామిడి (Mango)',
      gu: 'કેરી (Mango)',
      bn: 'আম (Mango)',
      ta: 'மாம்பழம் (Mango)',
      kn: 'ಮಾವಿನ ಹಣ್ಣು (Mango)',
      ml: 'മാമ്പഴം (Mango)',
      or: 'ଆମ୍ବ (Mango)',
    },
    banana: {
      en: 'Banana (Kela)',
      hi: 'केला (Banana)',
      pa: 'ਕੇਲਾ (Banana)',
      mr: 'केळी (Banana)',
      te: 'అరటిపండు (Banana)',
      gu: 'કેળા (Banana)',
      bn: 'কলা (Banana)',
      ta: 'வாழைப்பழம் (Banana)',
      kn: 'ಬಾಳೆಹಣ್ಣು (Banana)',
      ml: 'വാഴപ്പഴം (Banana)',
      or: 'କଦଳୀ (Banana)',
    },
    coriander: {
      en: 'Coriander (Dhaniya)',
      hi: 'धनिया (Coriander)',
      pa: 'ਧਨੀਆ (Coriander)',
      mr: 'धणे (Coriander)',
      te: 'ధనియాలు (Coriander)',
      gu: 'ધાણા (Coriander)',
      bn: 'ধনে (Coriander)',
      ta: 'கொத்தமல்லி (Coriander)',
      kn: 'ಕೊತ್ತಂಬರಿ (Coriander)',
      ml: 'മല്ലി (Coriander)',
      or: 'ଧନିଆ (Coriander)',
    },
  };

  if (customMap[crop.id] && customMap[crop.id][lang]) {
    return customMap[crop.id][lang];
  }
  return lang === 'en' ? crop.nameEn : (crop.nameHi || crop.nameEn);
};
