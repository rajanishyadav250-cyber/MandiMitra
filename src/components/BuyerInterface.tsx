/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { useFarmer } from '../context/FarmerContext.tsx';
import { SupportedLanguage, Crop, Mandi } from '../types.ts';
import { getCropName } from '../data/crops.ts';
import {
  appDataStorage,
  BuyerDemandRecord,
  SentBuyerOfferRecord,
} from '../storage/appDataStorage.ts';
import {
  Building2,
  Phone,
  CheckCircle2,
  MapPin,
  Send,
  PlusCircle,
  ShoppingBag,
  Scale,
  Trash2,
  XCircle,
  Sprout,
} from 'lucide-react';

interface BuyerInterfaceProps {
  lang: SupportedLanguage;
  cropList: Crop[];
  markets: Mandi[];
  onSwitchToFarmer: () => void;
  onOpenWhatsAppShare: () => void;
}

interface FarmerLot {
  id: string;
  farmerName: string;
  farmerPhoto: string;
  phone: string;
  village: string;
  district: string;
  distanceKm: number;
  cropId: string;
  cropNameEn: string;
  cropNameHi: string;
  quantityQuintals: number;
  quantityKg: number;
  qualityGradeEn: 'Grade A (Premium)' | 'Grade B (Standard)';
  qualityGradeHi: 'ग्रेड A (उत्कृष्ट)' | 'ग्रेड B (मध्यम)';
  askingRatePerKg: number;
  askingRatePerQuintal: number;
  transportFreightToBuyer: number;
  isVerified: boolean;
  packaging: string;
}

const FARMER_LOTS_CATALOG: FarmerLot[] = [
  {
    id: 'LOT-TS-8841',
    farmerName: 'Srinivas Rao (श्रीनिवास राव)',
    farmerPhoto: '/images/farmer_avatar_ramesh_1793445389129.jpg',
    phone: '98485 43210',
    village: 'Nelakondapalli',
    district: 'Khammam (TS)',
    distanceKm: 6,
    cropId: 'chilli',
    cropNameEn: 'Teja Red Chilli (Grade-A)',
    cropNameHi: 'तेजा लाल मिर्च (खम्मम)',
    quantityQuintals: 25,
    quantityKg: 2500,
    qualityGradeEn: 'Grade A (Premium)',
    qualityGradeHi: 'ग्रेड A (उत्कृष्ट)',
    askingRatePerKg: 71.0,
    askingRatePerQuintal: 7100,
    transportFreightToBuyer: 950,
    isVerified: true,
    packaging: 'New Jute Gunny Bags (40kg)',
  },
  {
    id: 'LOT-TS-8842',
    farmerName: 'Lakshmi Narasamma (लक्ष्मी नरसम्मा)',
    farmerPhoto: '/images/farmer_avatar_sunita_1793627922843.jpg',
    phone: '98482 34560',
    village: 'Nelakondapalli',
    district: 'Khammam (TS)',
    distanceKm: 4,
    cropId: 'paddy',
    cropNameEn: 'Sona Masoori Paddy',
    cropNameHi: 'सोना मसूरी धान',
    quantityQuintals: 80,
    quantityKg: 8000,
    qualityGradeEn: 'Grade A (Premium)',
    qualityGradeHi: 'ग्रेड A (उत्कृष्ट)',
    askingRatePerKg: 25.0,
    askingRatePerQuintal: 2500,
    transportFreightToBuyer: 1400,
    isVerified: true,
    packaging: 'Standard Gunny Bags (50kg)',
  },
  {
    id: 'LOT-TS-8843',
    farmerName: 'Venkatesh Reddy (वेंकटेश रेड्डी)',
    farmerPhoto: '/images/farmer_avatar_suresh_1793445410170.jpg',
    phone: '98490 12345',
    village: 'Wyra',
    district: 'Khammam (TS)',
    distanceKm: 18,
    cropId: 'cotton',
    cropNameEn: 'Long-Staple Bt Cotton (Kapas)',
    cropNameHi: 'बीटी कपास (खम्मम)',
    quantityQuintals: 45,
    quantityKg: 4500,
    qualityGradeEn: 'Grade A (Premium)',
    qualityGradeHi: 'ग्रेड A (उत्कृष्ट)',
    askingRatePerKg: 72.0,
    askingRatePerQuintal: 7200,
    transportFreightToBuyer: 1800,
    isVerified: true,
    packaging: 'Loose Bales / Boras (50kg)',
  },
  {
    id: 'LOT-TS-8844',
    farmerName: 'Padma Kumari (पद्मा कुमारी)',
    farmerPhoto: '/images/farmer_avatar_anita_1793627939941.jpg',
    phone: '98499 87654',
    village: 'Kusumanchi',
    district: 'Khammam (TS)',
    distanceKm: 11,
    cropId: 'tomato',
    cropNameEn: 'Desi & Hybrid Tomato',
    cropNameHi: 'टमाटर (कुसुमंची)',
    quantityQuintals: 35,
    quantityKg: 3500,
    qualityGradeEn: 'Grade A (Premium)',
    qualityGradeHi: 'ग्रेड A (उत्कृष्ट)',
    askingRatePerKg: 21.0,
    askingRatePerQuintal: 2100,
    transportFreightToBuyer: 1200,
    isVerified: true,
    packaging: 'Plastic Crates (25kg)',
  },
  {
    id: 'LOT-TS-8845',
    farmerName: 'Ramaiah Chowdary (रामैया चौधरी)',
    farmerPhoto: '/images/farmer_avatar_ramesh_1793445389129.jpg',
    phone: '98483 66109',
    village: 'Madhira',
    district: 'Khammam (TS)',
    distanceKm: 34,
    cropId: 'maize',
    cropNameEn: 'Yellow Maize (Dry Makka)',
    cropNameHi: 'पीला मक्का (मधिरा)',
    quantityQuintals: 70,
    quantityKg: 7000,
    qualityGradeEn: 'Grade A (Premium)',
    qualityGradeHi: 'ग्रेड A (उत्कृष्ट)',
    askingRatePerKg: 24.0,
    askingRatePerQuintal: 2400,
    transportFreightToBuyer: 2200,
    isVerified: true,
    packaging: 'PP Woven Bags (50kg)',
  },
  {
    id: 'LOT-TS-8846',
    farmerName: 'Kistaiah Goud (किस्तैया गौड़)',
    farmerPhoto: '/images/farmer_avatar_suresh_1793445410170.jpg',
    phone: '99891 45012',
    village: 'Suryapet Rural',
    district: 'Suryapet (TS)',
    distanceKm: 54,
    cropId: 'turmeric',
    cropNameEn: 'Nizamabad / Duggirala Turmeric',
    cropNameHi: 'हल्दी (सूर्यापेट)',
    quantityQuintals: 30,
    quantityKg: 3000,
    qualityGradeEn: 'Grade A (Premium)',
    qualityGradeHi: 'ग्रेड A (उत्कृष्ट)',
    askingRatePerKg: 138.0,
    askingRatePerQuintal: 13800,
    transportFreightToBuyer: 2800,
    isVerified: true,
    packaging: 'Gunny Bags (50kg)',
  },
];

export const BuyerInterface: React.FC<BuyerInterfaceProps> = ({
  lang,
  cropList,
  markets,
  onSwitchToFarmer,
}) => {
  const { firebaseUser } = useFarmer();
  const isHi = lang === 'hi';
  const [selectedCropFilter, setSelectedCropFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'lots' | 'post' | 'calc'>('lots');

  // Persisted buyer demands & sent offers
  const [buyerDemands, setBuyerDemands] = useState<BuyerDemandRecord[]>([]);
  const [sentOffers, setSentOffers] = useState<SentBuyerOfferRecord[]>([]);
  const [isCloudSynced, setIsCloudSynced] = useState<boolean>(false);

  // New buyer requirement form state
  const [reqCrop, setReqCrop] = useState<string>('chilli');
  const [reqQuantityQtl, setReqQuantityQtl] = useState<number>(100);
  const [reqMaxPricePerKg, setReqMaxPricePerKg] = useState<number>(72);
  const [reqWarehouse, setReqWarehouse] = useState<string>(
    markets[0]?.name || 'Nelakondapalli AMC Market Yard, Shed 1'
  );
  const [reqPaymentTerm, setReqPaymentTerm] = useState<'instant_upi' | 'within_24h' | 'enam_escrow'>('instant_upi');
  const [isRequirementPosted, setIsRequirementPosted] = useState<boolean>(false);

  // Landed Cost Calculator state for Buyers
  const [calcFarmerRate, setCalcFarmerRate] = useState<number>(27);
  const [calcFreightTotal, setCalcFreightTotal] = useState<number>(3000);
  const [calcWeightQtl, setCalcWeightQtl] = useState<number>(50);

  useEffect(() => {
    let active = true;
    appDataStorage.loadBuyerMarketData().then((data) => {
      if (!active) return;
      if (Array.isArray(data.buyerDemands)) {
        setBuyerDemands(data.buyerDemands);
      }
      if (Array.isArray(data.sentBuyerOffers)) {
        setSentOffers(data.sentBuyerOffers);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Real-time shared Firestore marketplace sync when Firebase authenticated
  useEffect(() => {
    if (!firebaseUser) {
      setIsCloudSynced(false);
      return;
    }

    const demandsCol = collection(db, 'buyerDemands');
    const unsub = onSnapshot(
      demandsCol,
      (snap) => {
        const cloudList: BuyerDemandRecord[] = snap.docs.map((d) => {
          const data = d.data() as BuyerDemandRecord;
          return {
            id: d.id,
            createdBy: data.createdBy,
            cropId: data.cropId,
            cropName: data.cropName,
            quantityQtl: data.quantityQtl,
            maxPricePerKg: data.maxPricePerKg,
            warehouse: data.warehouse,
            paymentTerm: data.paymentTerm,
            status: data.status,
            createdAt: data.createdAt,
          };
        });
        cloudList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setIsCloudSynced(true);
        setBuyerDemands(cloudList);
        appDataStorage.saveBuyerMarketData({ buyerDemands: cloudList });
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'buyerDemands');
      }
    );

    return () => unsub();
  }, [firebaseUser]);

  const filteredLots =
    selectedCropFilter === 'all'
      ? FARMER_LOTS_CATALOG
      : FARMER_LOTS_CATALOG.filter((lot) => lot.cropId === selectedCropFilter);

  const totalAvailableQuintals = filteredLots.reduce((acc, curr) => acc + curr.quantityQuintals, 0);

  const handleAcceptLot = async (lot: FarmerLot) => {
    const existing = sentOffers.some((o) => o.lotId === lot.id);
    if (existing) return;

    const record: SentBuyerOfferRecord = {
      lotId: lot.id,
      offeredPricePerKg: lot.askingRatePerKg,
      cropName: isHi ? lot.cropNameHi : lot.cropNameEn,
      farmerName: lot.farmerName,
      sentAt: new Date().toISOString(),
    };
    const nextOffers = [record, ...sentOffers];
    setSentOffers(nextOffers);
    await appDataStorage.saveBuyerMarketData({ sentBuyerOffers: nextOffers });
  };

  const handlePostRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCrop = cropList.find((c) => c.id === reqCrop);
    const cropLabel = (targetCrop ? getCropName(targetCrop, lang) : reqCrop).slice(0, 100);
    const demandId = `DEM-${Date.now().toString().slice(-8)}`;
    const ownerUid = firebaseUser?.uid || 'local_buyer';

    const newDemand: BuyerDemandRecord = {
      id: demandId,
      createdBy: ownerUid,
      cropId: reqCrop.slice(0, 50),
      cropName: cropLabel,
      quantityQtl: Math.min(100000, Math.max(1, Number(reqQuantityQtl) || 1)),
      maxPricePerKg: Math.min(10000, Math.max(1, Number(reqMaxPricePerKg) || 1)),
      warehouse: (reqWarehouse.trim() || 'APMC Platform 1').slice(0, 140),
      paymentTerm: reqPaymentTerm,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    const nextDemands = [newDemand, ...buyerDemands];
    setBuyerDemands(nextDemands);
    await appDataStorage.saveBuyerMarketData({ buyerDemands: nextDemands });

    if (firebaseUser) {
      try {
        await setDoc(doc(db, 'buyerDemands', demandId), newDemand);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `buyerDemands/${demandId}`);
      }
    }

    setIsRequirementPosted(true);
    setTimeout(() => {
      setIsRequirementPosted(false);
    }, 4000);
  };

  const handleToggleDemandStatus = async (demandId: string) => {
    const target = buyerDemands.find((d) => d.id === demandId);
    if (!target) return;
    const nextStatus = target.status === 'active' ? 'closed' : 'active';
    const nextDemands: BuyerDemandRecord[] = buyerDemands.map((d) =>
      d.id === demandId ? { ...d, status: nextStatus } : d
    );
    setBuyerDemands(nextDemands);
    await appDataStorage.saveBuyerMarketData({ buyerDemands: nextDemands });

    if (firebaseUser && target.createdBy === firebaseUser.uid) {
      try {
        await updateDoc(doc(db, 'buyerDemands', demandId), { status: nextStatus });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `buyerDemands/${demandId}`);
      }
    }
  };

  const handleDeleteDemand = async (demandId: string) => {
    const target = buyerDemands.find((d) => d.id === demandId);
    const nextDemands = buyerDemands.filter((d) => d.id !== demandId);
    setBuyerDemands(nextDemands);
    await appDataStorage.saveBuyerMarketData({ buyerDemands: nextDemands });

    if (firebaseUser && target?.createdBy === firebaseUser.uid) {
      try {
        await deleteDoc(doc(db, 'buyerDemands', demandId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `buyerDemands/${demandId}`);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Buyer Header & Mode Switcher */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shadow-xl border border-indigo-800/50">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600/60 border border-indigo-400/40 text-amber-300 flex items-center justify-center font-black shadow-md shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300 bg-indigo-900/80 px-2.5 py-0.5 rounded-full border border-indigo-700/60">
                  {isHi ? 'व्यापारी व खरीदार पोर्टल' : 'Trader & Buyer Desk'}
                </span>
                <span className="text-xs text-emerald-300 font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span>{isHi ? 'सक्रिय खरीद सत्र' : 'Live Procurement'}</span>
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white mt-1 tracking-tight">
                {isHi ? 'कृषि उपज खरीद व आपूर्ति केंद्र — तेलंगाना' : 'Telangana Agri Commodity Buyer Desk'}
              </h2>
              <p className="text-xs text-indigo-200 mt-0.5">
                {isHi
                  ? 'नेलाकोंडपल्ली व खम्मम किसानों से सीधे खरीदें · पारदर्शी भाव · सीधा ढुलाई खर्च'
                  : 'Procure directly from Nelakondapalli & Khammam farmers · Verified AMC grades · Transparent landed rates'}
              </p>
            </div>
          </div>

          {/* Role Switching Button */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <button
              type="button"
              onClick={onSwitchToFarmer}
              className="w-full md:w-auto justify-center min-h-11 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition-all cursor-pointer flex items-center gap-2"
            >
              <Sprout className="w-4 h-4 text-emerald-900" />
              <span>{isHi ? 'किसान मोड पर जाएं' : 'Switch to Farmer Mode'}</span>
            </button>
          </div>
        </div>

        {/* Quick Highlights Strip */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-indigo-800/60 text-xs">
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
            <div className="text-indigo-200 font-semibold text-[11px]">
              {isHi ? 'उपलब्ध किसान लॉट' : 'Available Lots'}
            </div>
            <div className="text-lg font-black text-white mt-0.5">
              {filteredLots.length} {isHi ? 'लॉट' : 'Lots'}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
            <div className="text-indigo-200 font-semibold text-[11px]">
              {isHi ? 'कुल उपलब्ध मात्रा' : 'Total Quantity'}
            </div>
            <div className="text-lg font-black text-amber-300 mt-0.5">
              {totalAvailableQuintals} {isHi ? 'क्विंटल' : 'Quintals'}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
            <div className="text-indigo-200 font-semibold text-[11px]">
              {isHi ? 'सक्रिय मांग व प्रस्ताव' : 'Posted Demands / Offers'}
            </div>
            <div className="text-lg font-black text-emerald-400 mt-0.5">
              {buyerDemands.filter((d) => d.status === 'active').length} / {sentOffers.length}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
            <div className="text-indigo-200 font-semibold text-[11px]">
              {isHi ? 'भुगतान व्यवस्था' : 'Payment Terms'}
            </div>
            <div className="text-lg font-black text-white mt-0.5">Instant UPI / NEFT</div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs for Buyer */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('lots')}
          className={`min-h-11 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'lots'
              ? 'bg-indigo-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>{isHi ? '१. उपलब्ध किसान फसलें' : '1. Available Farmer Lots'}</span>
          <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-[10px]">{filteredLots.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('post')}
          className={`min-h-11 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'post'
              ? 'bg-indigo-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <PlusCircle className="w-4 h-4" />
          <span>{isHi ? '२. खरीद मांग पोस्ट करें' : '2. Post Buying Demand'}</span>
          {buyerDemands.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-[10px]">{buyerDemands.length}</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('calc')}
          className={`min-h-11 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'calc'
              ? 'bg-indigo-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>{isHi ? '३. सीधा लैंडेड खर्च कैलकुलेटर' : '3. Simple Landed Cost Calc'}</span>
        </button>
      </div>

      {/* Tab 1: Available Farmer Lots */}
      {activeTab === 'lots' && (
        <div className="space-y-4">
          {/* Crop Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <span className="text-xs font-bold text-slate-500 shrink-0">
              {isHi ? 'फसल चुनें:' : 'Filter Crop:'}
            </span>
            <button
              type="button"
              onClick={() => setSelectedCropFilter('all')}
              className={`min-h-10 sm:min-h-8 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0 ${
                selectedCropFilter === 'all'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {isHi ? 'सभी फसलें' : 'All Crops'}
            </button>
            {['chilli', 'paddy', 'cotton', 'tomato', 'maize', 'turmeric', 'wheat', 'onion']
              .map((id) => cropList.find((c) => c.id === id))
              .filter((c): c is Crop => Boolean(c))
              .map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCropFilter(c.id)}
                  className={`min-h-10 sm:min-h-8 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0 ${
                    selectedCropFilter === c.id
                      ? 'bg-indigo-700 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {getCropName(c, lang)}
                </button>
              ))}
          </div>

          {/* Lots Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredLots.map((lot) => {
              const landedCostPerKg = Number(
                (lot.askingRatePerKg + lot.transportFreightToBuyer / lot.quantityKg).toFixed(2)
              );
              const isAccepted = sentOffers.some((o) => o.lotId === lot.id);

              return (
                <div
                  key={lot.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                >
                  <div>
                    {/* Header: Farmer Info */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={lot.farmerPhoto}
                          alt={lot.farmerName}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-full object-cover border-2 border-indigo-500 shadow-xs shrink-0"
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                              {lot.farmerName}
                            </h4>
                            {lot.isVerified && (
                              <span title="e-KYC Verified">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>
                              {lot.village}, {lot.district}
                            </span>
                            <span>•</span>
                            <span className="font-semibold">{lot.distanceKm} km</span>
                          </div>
                        </div>
                      </div>

                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[10px] font-bold shrink-0">
                        {isHi ? lot.qualityGradeHi : lot.qualityGradeEn}
                      </span>
                    </div>

                    {/* Crop & Quantity Row */}
                    <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block text-[11px]">
                          {isHi ? 'उपलब्ध फसल:' : 'Available Crop:'}
                        </span>
                        <strong className="text-sm font-bold text-slate-900 dark:text-white">
                          {isHi ? lot.cropNameHi : lot.cropNameEn}
                        </strong>
                        <div className="text-[11px] text-slate-500">{lot.packaging}</div>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-500 dark:text-slate-400 block text-[11px]">
                          {isHi ? 'मात्रा:' : 'Quantity:'}
                        </span>
                        <strong className="text-base font-extrabold text-indigo-700 dark:text-indigo-300">
                          {lot.quantityQuintals} {isHi ? 'क्विंटल' : 'Qtl'}
                        </strong>
                        <div className="text-[11px] text-slate-500">({lot.quantityKg.toLocaleString('en-IN')} kg)</div>
                      </div>
                    </div>

                    {/* Price Breakdown */}
                    <div className="mt-3 p-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/60 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600 dark:text-slate-300">
                          {isHi ? 'किसान का मांग भाव:' : 'Farmer Asking Rate:'}
                        </span>
                        <strong className="text-sm text-slate-900 dark:text-white font-extrabold">
                          ₹{lot.askingRatePerKg}/kg (₹{lot.askingRatePerQuintal}/{isHi ? 'क्विंटल' : 'qtl'})
                        </strong>
                      </div>
                      <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                        <span>{isHi ? 'सीधा ढुलाई भाड़ा (वेयरहाउस तक):' : 'Direct Transport Fare:'}</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          ₹{lot.transportFreightToBuyer.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="pt-1.5 border-t border-indigo-200/60 dark:border-indigo-800/60 flex items-center justify-between">
                        <span className="font-bold text-indigo-950 dark:text-indigo-200">
                          {isHi ? 'कुल लैंडेड खरीद लागत:' : 'Landed Cost at Warehouse:'}
                        </span>
                        <strong className="text-sm font-black text-indigo-700 dark:text-indigo-300">
                          ₹{landedCostPerKg}/kg
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                    <a
                      href={`tel:${lot.phone.replace(/\s+/g, '')}`}
                      className="flex-1 min-h-11 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{isHi ? 'फोन करें' : 'Call'}</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => handleAcceptLot(lot)}
                      disabled={isAccepted}
                      className={`flex-1 min-h-11 py-2.5 px-3 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 ${
                        isAccepted
                          ? 'bg-emerald-600 text-white cursor-default'
                          : 'bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer'
                      }`}
                    >
                      {isAccepted ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isHi ? 'प्रस्ताव भेजा गया' : 'Offer Sent'}</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>{isHi ? 'खरीद प्रस्ताव भेजें' : 'Send Buy Offer'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Post Buying Demand & Active Demands */}
      {activeTab === 'post' && (
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold">
                <PlusCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {isHi ? 'नई फसल खरीद मांग प्रकाशित करें' : 'Post New Procurement Requirement'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isHi
                    ? 'आपकी मांग तुरंत आसपास के सभी पंजीकृत किसानों को दिखाई देगी।'
                    : 'Your demand is stored permanently and visible to nearby registered farmers.'}
                </p>
              </div>
            </div>

            {isRequirementPosted && (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>
                  {isHi
                    ? 'सफलतापूर्वक प्रकाशित व सुरक्षित! आसपास के किसानों को सूचना भेजी गई है।'
                    : 'Requirement published & saved! Nearby registered farmers have been notified.'}
                </span>
              </div>
            )}

            <form onSubmit={handlePostRequirement} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {isHi ? 'आवश्यक फसल:' : 'Crop Required:'}
                  </label>
                  <select
                    value={reqCrop}
                    onChange={(e) => setReqCrop(e.target.value)}
                    className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-base sm:text-xs"
                  >
                    {cropList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {getCropName(c, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {isHi ? 'कुल खरीद मात्रा (क्विंटल):' : 'Quantity Required (Quintals):'}
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    value={reqQuantityQtl || ''}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setReqQuantityQtl(isNaN(val) ? 0 : Math.max(0, val));
                    }}
                    onBlur={() => {
                      if (!reqQuantityQtl || reqQuantityQtl < 1) setReqQuantityQtl(1);
                    }}
                    className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-base sm:text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {isHi ? 'अधिकतम खरीद भाव (₹/kg):' : 'Max Offer Rate (₹/kg):'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      inputMode="decimal"
                      min="1"
                      step="0.5"
                      value={reqMaxPricePerKg || ''}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setReqMaxPricePerKg(isNaN(val) ? 0 : Math.max(0, val));
                      }}
                      onBlur={() => {
                        if (!reqMaxPricePerKg || reqMaxPricePerKg < 1) setReqMaxPricePerKg(1);
                      }}
                      className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-base sm:text-xs"
                    />
                    <span className="text-slate-500 font-bold shrink-0">
                      = ₹{Math.round((reqMaxPricePerKg || 0) * 100)}/{isHi ? 'क्विंटल' : 'Qtl'}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {isHi ? 'भुगतान की शर्त:' : 'Payment Terms:'}
                  </label>
                  <select
                    value={reqPaymentTerm}
                    onChange={(e) => setReqPaymentTerm(e.target.value as any)}
                    className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-base sm:text-xs"
                  >
                    <option value="instant_upi">
                      {isHi ? 'तुरंत UPI / नकद (वजन होते ही)' : 'Instant UPI / Cash at Weighment'}
                    </option>
                    <option value="within_24h">
                      {isHi ? '24 घंटे में बैंक ट्रांसफर (NEFT)' : 'Bank NEFT within 24 Hours'}
                    </option>
                    <option value="enam_escrow">
                      {isHi ? 'APMC / e-NAM एस्क्रो भुगतान' : 'APMC / e-NAM Escrow Settlement'}
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {isHi ? 'डिलीवरी गोदाम / मंडी प्लेटफार्म:' : 'Warehouse / Delivery Platform:'}
                </label>
                <input
                  type="text"
                  value={reqWarehouse}
                  onChange={(e) => setReqWarehouse(e.target.value)}
                  className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-base sm:text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-12 py-3 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-black text-sm shadow-md transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>{isHi ? 'खरीद मांग प्रकाशित करें' : 'Publish Buying Demand'}</span>
              </button>
            </form>
          </div>

          {/* Persisted Active / Closed Demands */}
          {buyerDemands.length > 0 && (
            <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {isHi ? `प्रकाशित खरीद मांगें (${buyerDemands.length})` : `Published Buying Demands (${buyerDemands.length})`}
                </h4>
                {isCloudSynced && (
                  <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                    {isHi ? 'लाइव क्लाउड सिंक' : 'Live Cloud Marketplace'}
                  </span>
                )}
              </div>
              <div className="space-y-2.5">
                {buyerDemands.map((d) => {
                  const canManageDemand = !firebaseUser || !d.createdBy || d.createdBy === firebaseUser.uid;
                  return (
                    <div
                      key={d.id}
                      className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                        d.status === 'active'
                          ? 'border-indigo-200 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/20'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 opacity-70'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-sm text-slate-900 dark:text-white">{d.cropName}</strong>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              d.status === 'active'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {d.status === 'active' ? (isHi ? 'सक्रिय' : 'ACTIVE') : isHi ? 'बंद' : 'CLOSED'}
                          </span>
                          {!canManageDemand && (
                            <span className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-950 px-1.5 py-0.5 rounded">
                              {isHi ? 'अन्य खरीदार' : 'Verified Buyer'}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                          {d.quantityQtl} {isHi ? 'क्विंटल' : 'Qtl'} @ ₹{d.maxPricePerKg}/kg · {d.warehouse}
                        </p>
                      </div>

                      {canManageDemand && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleDemandStatus(d.id)}
                            className="min-h-11 sm:min-h-8 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-100 cursor-pointer flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>
                              {d.status === 'active' ? (isHi ? 'बंद करें' : 'Close') : isHi ? 'फिर खोलें' : 'Reopen'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDemand(d.id)}
                            className="min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer"
                            title={isHi ? 'हटाएं' : 'Delete'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Simple Landed Cost Calculator */}
      {activeTab === 'calc' && (
        <div className="max-w-xl mx-auto p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {isHi ? 'सरल लैंडेड खरीद लागत कैलकुलेटर' : 'Direct Landed Cost Calculator'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isHi
                  ? 'बिना किसी जटिल कटौती के: किसान भाव + सीधा गाड़ी भाड़ा = कुल मिल लागत'
                  : 'Zero complex formulas: Farmer Rate + Direct Transport = Total Landed Cost'}
              </p>
            </div>
          </div>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {isHi ? 'किसान से तय भाव (₹/kg):' : 'Agreed Farmer Rate (₹/kg):'}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="1"
                  step="0.5"
                  value={calcFarmerRate || ''}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setCalcFarmerRate(isNaN(val) ? 0 : Math.max(0, val));
                  }}
                  className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-extrabold text-base sm:text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {isHi ? 'मात्रा (क्विंटल):' : 'Quantity (Quintals):'}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  value={calcWeightQtl || ''}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setCalcWeightQtl(isNaN(val) ? 0 : Math.max(0, val));
                  }}
                  onBlur={() => {
                    if (!calcWeightQtl || calcWeightQtl < 1) setCalcWeightQtl(1);
                  }}
                  className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-extrabold text-base sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {isHi ? 'सीधा गाड़ी ढुलाई भाड़ा (कुल ₹):' : 'Direct Transport Fare (Total ₹):'}
              </label>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                value={calcFreightTotal}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setCalcFreightTotal(isNaN(val) ? 0 : Math.max(0, val));
                }}
                className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-extrabold text-base sm:text-sm"
              />
            </div>

            {/* Clean Result Card */}
            {(() => {
              const totalKg = Math.max(100, (calcWeightQtl || 1) * 100);
              const farmerPayment = totalKg * (calcFarmerRate || 0);
              const totalLandedCost = farmerPayment + (calcFreightTotal || 0);
              const effectiveLandedRatePerKg = Number((totalLandedCost / totalKg).toFixed(2));

              return (
                <div className="mt-4 p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 space-y-2">
                  <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                    <span>{isHi ? 'किसान को भुगतान:' : 'Payment to Farmer:'}</span>
                    <strong className="text-slate-900 dark:text-white font-bold">
                      ₹{farmerPayment.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                    <span>{isHi ? 'गाड़ी भाड़ा:' : 'Transport Fare:'}</span>
                    <strong className="text-slate-900 dark:text-white font-bold">
                      ₹{calcFreightTotal.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div className="pt-2 border-t border-indigo-200 dark:border-indigo-800 flex items-center justify-between">
                    <span className="font-extrabold text-indigo-950 dark:text-indigo-200">
                      {isHi ? 'कुल डिलीवरी लागत:' : 'Total Landed Cost:'}
                    </span>
                    <strong className="text-base font-black text-indigo-700 dark:text-indigo-300">
                      ₹{totalLandedCost.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div className="p-2 rounded-xl bg-white dark:bg-slate-800 text-center text-xs font-black text-indigo-800 dark:text-indigo-200 border border-indigo-200/60 dark:border-indigo-700/60">
                    {isHi ? 'सीधा लैंडेड भाव:' : 'Landed Rate:'} ₹{effectiveLandedRatePerKg}/kg (₹
                    {Math.round(effectiveLandedRatePerKg * 100)}/{isHi ? 'क्विंटल' : 'qtl'})
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
