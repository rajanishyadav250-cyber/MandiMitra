/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  WeightUnit,
  Mandi,
  Crop,
  MarketCalculation,
  SupportedLanguage,
  LocationPreferences,
  ConsignmentDetails,
  ActiveScreen,
  AppPermissionsState,
  AppSettings,
  MarketComparisonRecord,
} from './types.ts';
import { CROPS, getCropName } from './data/crops.ts';
import { INITIAL_MARKETS, getMandiName } from './data/defaultMarkets.ts';
import { TRANSLATIONS } from './data/translations.ts';
import { useFarmer } from './context/FarmerContext.tsx';
import { useTheme } from './context/ThemeContext.tsx';
import { appDataStorage } from './storage/appDataStorage.ts';
import telanganaHeroImg from './assets/images/telangana_harvest_hero_1797940218166.jpg';
import {
  fetchLiveMandiPrices,
  LiveMarketSyncStatus,
  AgmarknetBulletinRecord,
} from './services/mandiPriceService.ts';
import {
  fetchNearbyRealMandis,
  fetchRealWeather,
  WeatherForecastSummary,
} from './services/realWorldService.ts';
import { Header } from './components/Header.tsx';
import { BottomNavBar } from './components/BottomNavBar.tsx';
import { CropQuantityForm } from './components/CropQuantityForm.tsx';
import { MandiCardList } from './components/MandiCardList.tsx';
import { ResultsSummary } from './components/ResultsSummary.tsx';
import { ComparisonTable } from './components/ComparisonTable.tsx';
import { ProfitChart } from './components/ProfitChart.tsx';
import { MandiSlipModal } from './components/MandiSlipModal.tsx';
import { ShareModal } from './components/ShareModal.tsx';
import { FarmerLoginModal } from './components/FarmerLoginModal.tsx';
import { FarmerProfileModal } from './components/FarmerProfileModal.tsx';
import { LocationPreferencesModal } from './components/LocationPreferencesModal.tsx';
import { BuyerSellerModal } from './components/BuyerSellerModal.tsx';
import { NearbyFinderScreen } from './components/NearbyFinderScreen.tsx';
import { BahiKhataScreen } from './components/BahiKhataScreen.tsx';
import { SettingsScreen } from './components/SettingsScreen.tsx';
import { CameraViewfinderModal } from './components/CameraViewfinderModal.tsx';
import { SideSettingsDrawer } from './components/SideSettingsDrawer.tsx';
import { IdVerificationModal } from './components/IdVerificationModal.tsx';
import { TermsAndConditionsModal } from './components/TermsAndConditionsModal.tsx';
import { WhatsAppShareModal } from './components/WhatsAppShareModal.tsx';
import { PriceAlertsModal } from './components/PriceAlertsModal.tsx';
import { PreBookingModal } from './components/PreBookingModal.tsx';
import { KisanVoiceAssistant } from './components/KisanVoiceAssistant.tsx';
import { KisanKhataScreen } from './components/KisanKhataScreen.tsx';
import { BuyerInterface } from './components/BuyerInterface.tsx';
import { ComparisonHistoryScreen } from './components/ComparisonHistoryScreen.tsx';
import { RolePasswordGatewayModal } from './components/RolePasswordGatewayModal.tsx';
import { AppPermissionsModal } from './components/AppPermissionsModal.tsx';
import { Footer } from './components/Footer.tsx';
import { OfflineIndicator } from './components/PWAInstallButton.tsx';
import {
  Sprout,
  TrendingUp,
  ShieldCheck,
  Truck,
  MapPin,
  User,
  SlidersHorizontal,
  BookOpen,
  Smartphone,
  Globe,
  RefreshCw,
  Wifi,
  WifiOff,
  Radio,
  Mic,
  Target,
  Bot,
  CheckCircle2,
  Building2,
  Lock,
  CloudSun,
  Droplets,
  AlertTriangle,
} from 'lucide-react';

export default function App() {
  // Authentication & Role State (verified in-memory per session against server scrypt PIN)
  const [authenticatedRole, setAuthenticatedRole] = useState<'farmer' | 'buyer' | null>(null);
  const [roleSessionToken, setRoleSessionToken] = useState<string | null>(null);

  // Two Primary Interfaces: 'farmer' and 'buyer'
  const [userRole, setUserRole] = useState<'farmer' | 'buyer'>('farmer');

  // Role Gateway Modal state: opens when user locks app or unlocks Role PIN
  const [isPasswordGatewayOpen, setIsPasswordGatewayOpen] = useState<boolean>(false);

  const [gatewayTargetRole, setGatewayTargetRole] = useState<'farmer' | 'buyer'>('farmer');

  const handleOpenRoleGateway = (targetRole?: 'farmer' | 'buyer') => {
    setGatewayTargetRole(targetRole || (userRole === 'farmer' ? 'buyer' : 'farmer'));
    setIsPasswordGatewayOpen(true);
  };

  const handleRoleAuthenticated = (role: 'farmer' | 'buyer', token?: string) => {
    setAuthenticatedRole(role);
    setRoleSessionToken(token || null);
    setUserRole(role);
    setIsPasswordGatewayOpen(false);
    const hasUnresolved = Object.values(permissions).some((s) => s !== 'granted' && s !== 'unsupported');
    if (hasUnresolved) {
      setPermissionsPromptReason('entry');
      setIsPermissionsModalOpen(true);
    }
  };

  const handleToggleUserRole = () => {
    const nextRole = userRole === 'farmer' ? 'buyer' : 'farmer';
    setUserRole(nextRole);
  };

  const handleLockApp = () => {
    setAuthenticatedRole(null);
    setRoleSessionToken(null);
    setGatewayTargetRole(userRole);
    setIsPasswordGatewayOpen(true);
  };

  // 3 Primary Farmer Screens: 'markets' (Mandi Rates & Net Returns), 'khata' (Bahi-Khata & Payments), 'settings' (Preferences)
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('markets');

  // Multi-Language state (11 Regional Indian Languages)
  const [lang, setLang] = useState<SupportedLanguage>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('mandimitra_lang') as SupportedLanguage;
        if (
          saved &&
          ['en', 'hi', 'pa', 'mr', 'te', 'gu', 'bn', 'ta', 'kn', 'ml', 'or'].includes(saved)
        ) {
          return saved;
        }
      } catch (e) {
        // Fallback
      }
    }
    return 'en';
  });

  const handleLanguageChange = (newLang: SupportedLanguage) => {
    setLang(newLang);
    try {
      localStorage.setItem('mandimitra_lang', newLang);
    } catch (e) {
      // Ignore
    }
  };

  const { farmer, isAuthenticated, saveComparisonHistory, reloadAllFromStorage } = useFarmer();
  const { theme, toggleTheme } = useTheme();

  // App Settings state
  const [appSettings, setAppSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('mandimitra_app_settings');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      // Ignore
    }
    return {
      theme: 'system',
      defaultWeightUnit: 'kg',
      includeTransitLoss: true,
      includeApmcCess: true,
      soundEffects: true,
      autoDetectLocation: false,
    };
  });

  const handleUpdateAppSettings = (updates: Partial<AppSettings>) => {
    setAppSettings((prev) => {
      const next = { ...prev, ...updates };
      try {
        localStorage.setItem('mandimitra_app_settings', JSON.stringify(next));
      } catch (e) {
        // Ignore
      }
      return next;
    });
  };

  // Hardware Permissions state (Camera, Microphone, GPS Location, Notifications)
  const normalizeBrowserPermission = (val: string | undefined): 'granted' | 'denied' | 'prompt' | 'unsupported' => {
    if (val === 'granted' || val === 'denied') return val;
    if (val === 'default' || val === 'prompt') return 'prompt';
    return 'prompt';
  };

  const [permissions, setPermissions] = useState<AppPermissionsState>({
    camera:
      typeof navigator !== 'undefined' && navigator.mediaDevices && 'getUserMedia' in navigator.mediaDevices
        ? 'prompt'
        : 'unsupported',
    microphone:
      typeof navigator !== 'undefined' && navigator.mediaDevices && 'getUserMedia' in navigator.mediaDevices
        ? 'prompt'
        : 'unsupported',
    location:
      typeof navigator !== 'undefined' && 'geolocation' in navigator
        ? 'prompt'
        : 'unsupported',
    notifications: typeof window !== 'undefined' && 'Notification' in window
      ? normalizeBrowserPermission(Notification.permission)
      : 'unsupported',
  });
  const [permissionsChecked, setPermissionsChecked] = useState<boolean>(false);
  const [isPermissionsModalOpen, setIsPermissionsModalOpen] = useState<boolean>(false);
  const [permissionsPromptReason, setPermissionsPromptReason] = useState<'entry' | 'login'>('entry');

  // Query actual permissions on load if available
  useEffect(() => {
    let active = true;
    const checkAll = async () => {
      if (typeof window !== 'undefined' && 'Notification' in window) {
        setPermissions((prev) => ({
          ...prev,
          notifications: normalizeBrowserPermission(Notification.permission),
        }));
      }
      if (typeof navigator !== 'undefined' && navigator.permissions) {
        const queries: Promise<void>[] = [];
        queries.push(
          navigator.permissions
            .query({ name: 'geolocation' as PermissionName })
            .then((res) => {
              if (!active) return;
              setPermissions((prev) => ({ ...prev, location: normalizeBrowserPermission(res.state) }));
              res.onchange = () => {
                setPermissions((prev) => ({ ...prev, location: normalizeBrowserPermission(res.state) }));
              };
            })
            .catch(() => {})
        );
        queries.push(
          navigator.permissions
            .query({ name: 'microphone' as PermissionName })
            .then((res) => {
              if (!active) return;
              setPermissions((prev) => ({ ...prev, microphone: normalizeBrowserPermission(res.state) }));
              res.onchange = () => {
                setPermissions((prev) => ({ ...prev, microphone: normalizeBrowserPermission(res.state) }));
              };
            })
            .catch(() => {})
        );
        queries.push(
          navigator.permissions
            .query({ name: 'camera' as PermissionName })
            .then((res) => {
              if (!active) return;
              setPermissions((prev) => ({ ...prev, camera: normalizeBrowserPermission(res.state) }));
              res.onchange = () => {
                setPermissions((prev) => ({ ...prev, camera: normalizeBrowserPermission(res.state) }));
              };
            })
            .catch(() => {})
        );
        await Promise.allSettled(queries);
      }
      if (active) setPermissionsChecked(true);
    };
    checkAll();
    return () => {
      active = false;
    };
  }, []);

  // Automatically ask for device permissions when entering the app
  useEffect(() => {
    if (!permissionsChecked || isPasswordGatewayOpen) return;
    const alreadyAskedOnEntry =
      typeof window !== 'undefined' && sessionStorage.getItem('mandimitra_entry_permissions_asked') === '1';
    if (alreadyAskedOnEntry) return;

    const hasPending =
      permissions.location === 'prompt' ||
      permissions.microphone === 'prompt' ||
      permissions.camera === 'prompt' ||
      permissions.notifications === 'prompt';

    if (hasPending) {
      try {
        sessionStorage.setItem('mandimitra_entry_permissions_asked', '1');
      } catch {
        // Ignore
      }
      setPermissionsPromptReason('entry');
      setIsPermissionsModalOpen(true);
    }
  }, [permissionsChecked, isPasswordGatewayOpen, permissions]);

  // Modals state
  const [isSlipOpen, setIsSlipOpen] = useState<boolean>(false);
  const [isShareOpen, setIsShareOpen] = useState<boolean>(false);
  const [isLoginOpen, setIsLoginOpen] = useState<boolean>(false);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [isLocationPrefsOpen, setIsLocationPrefsOpen] = useState<boolean>(false);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState<boolean>(false);
  const [selectedMandiForBuyers, setSelectedMandiForBuyers] = useState<Mandi | null>(null);
  const [isBuyersModalOpen, setIsBuyersModalOpen] = useState<boolean>(false);
  const [isSideDrawerOpen, setIsSideDrawerOpen] = useState<boolean>(false);
  const [isIdVerificationOpen, setIsIdVerificationOpen] = useState<boolean>(false);
  const [isTermsOpen, setIsTermsOpen] = useState<boolean>(false);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState<boolean>(false);
  const [isPriceAlertsOpen, setIsPriceAlertsOpen] = useState<boolean>(false);
  const [isPreBookingOpen, setIsPreBookingOpen] = useState<boolean>(false);
  const [isVoiceAssistantOpen, setIsVoiceAssistantOpen] = useState<boolean>(false);
  const [preBookingDefaults, setPreBookingDefaults] = useState<{
    cropId?: string;
    mandiId?: string;
    quantityKg?: number;
  } | undefined>(undefined);

  // Per-crop Minimum Price Threshold state (target price for green card highlight & alert)
  const [minPriceThresholds, setMinPriceThresholds] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('mandimitra_min_price_thresholds');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      wheat: 28,
      tomato: 22,
      paddy: 25,
      mustard: 55,
      potato: 18,
      onion: 20,
      soybean: 48,
      cotton: 70,
    };
  });

  const handleSetMinPriceThreshold = (cropId: string, price: number) => {
    setMinPriceThresholds((prev) => {
      const updated = { ...prev, [cropId]: price };
      try {
        localStorage.setItem('mandimitra_min_price_thresholds', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
  };

  // Google Maps Platform Quota Monitoring State
  const [isGmpQuotaExceeded, setIsGmpQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    const handleQuotaExceeded = () => {
      setIsGmpQuotaExceeded(true);
    };
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  // Active internet connectivity tracking (online-first)
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const wasOfflineRef = useRef<boolean>(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
      wasOfflineRef.current = true;
      setIsOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Permission actions
  const requestCameraPermissionOnly = async (): Promise<'granted' | 'denied' | 'unsupported'> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setPermissions((prev) => ({ ...prev, camera: 'unsupported' }));
      return 'unsupported';
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((track) => track.stop());
      setPermissions((prev) => ({ ...prev, camera: 'granted' }));
      return 'granted';
    } catch (err) {
      console.warn('Camera permission denied or unavailable:', err);
      setPermissions((prev) => ({ ...prev, camera: 'denied' }));
      return 'denied';
    }
  };

  const handleRequestCamera = () => {
    setIsCameraModalOpen(true);
    requestCameraPermissionOnly();
  };

  const handleRequestLocation = (navigateToNearby = false): Promise<'granted' | 'denied' | 'unsupported'> => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setPermissions((prev) => ({ ...prev, location: 'unsupported' }));
      return Promise.resolve('unsupported');
    }
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => {
          setPermissions((prev) => ({ ...prev, location: 'granted' }));
          if (navigateToNearby) setActiveScreen('nearby');
          resolve('granted');
        },
        (err) => {
          console.warn('Geolocation denied', err);
          setPermissions((prev) => ({ ...prev, location: 'denied' }));
          resolve('denied');
        },
        { timeout: 8000 }
      );
    });
  };

  const handleRequestNotification = async (): Promise<'granted' | 'denied' | 'prompt' | 'unsupported'> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermissions((prev) => ({ ...prev, notifications: 'unsupported' }));
      return 'unsupported';
    }
    try {
      const res = await Notification.requestPermission();
      const normalized = normalizeBrowserPermission(res);
      setPermissions((prev) => ({ ...prev, notifications: normalized }));
      return normalized;
    } catch {
      return 'denied';
    }
  };

  const handleRequestMicrophone = async (): Promise<'granted' | 'denied' | 'unsupported'> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setPermissions((prev) => ({ ...prev, microphone: 'unsupported' }));
      return 'unsupported';
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Stop tracks immediately once permission is granted so hardware mic is freed for SpeechRecognition
      stream.getTracks().forEach((track) => track.stop());
      setPermissions((prev) => ({ ...prev, microphone: 'granted' }));
      return 'granted';
    } catch (err) {
      console.warn('Microphone permission denied or unavailable:', err);
      setPermissions((prev) => ({ ...prev, microphone: 'denied' }));
      return 'denied';
    }
  };

  const handleLoginPermissionsCheck = () => {
    const hasMissingPermission =
      (permissions.location !== 'granted' && permissions.location !== 'unsupported') ||
      (permissions.microphone !== 'granted' && permissions.microphone !== 'unsupported') ||
      (permissions.camera !== 'granted' && permissions.camera !== 'unsupported') ||
      (permissions.notifications !== 'granted' && permissions.notifications !== 'unsupported');

    if (hasMissingPermission) {
      setPermissionsPromptReason('login');
      setIsPermissionsModalOpen(true);
    }
  };

  // Farm Origin GPS coordinates for distance calculation & Voice AI / Map
  const [farmLocation, setFarmLocation] = useState<{ label: string; lat: number; lng: number }>({
    label: 'Nelakondapalli, Khammam (Telangana)',
    lat: 17.1167,
    lng: 79.9833,
  });
  const [farmRegion, setFarmRegion] = useState<{ district: string; state: string }>({
    district: farmer?.district || 'Khammam',
    state: farmer?.state || 'Telangana',
  });
  const farmRegionRef = useRef(farmRegion);
  farmRegionRef.current = farmRegion;
  const [liveWeather, setLiveWeather] = useState<WeatherForecastSummary | null>(null);

  // Crop & Quantity state
  const [selectedCropId, setSelectedCropId] = useState<string>('tomato');
  const [cropList, setCropList] = useState<Crop[]>(CROPS);
  const [quantityValue, setQuantityValue] = useState<number>(1000);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [isDetailedMode, setIsDetailedMode] = useState<boolean>(false);

  // Consignment & Quality Grade state
  const [consignment, setConsignment] = useState<ConsignmentDetails>({
    lotNumber: 'LOT-2026-TS-884',
    qualityGrade: 'grade_b',
    packagingType: 'gunny_bags',
    paymentPreference: 'upi_instant',
  });

  const dedupeMandisById = (list: Mandi[]): Mandi[] => {
    const map = new Map<string, Mandi>();
    list.forEach((m) => {
      if (m?.id && !map.has(m.id)) {
        map.set(m.id, m);
      }
    });
    return Array.from(map.values());
  };

  // Sync a list of mandis to a given crop's rates and arrival dynamics
  const syncMarketsWithCrop = (sourceMarkets: Mandi[], targetCrop: Crop): Mandi[] => {
    const priceValues = Object.values(targetCrop.defaultPrices || {});
    const avgBase =
      priceValues.length > 0 ? priceValues.reduce((s, v) => s + v, 0) / priceValues.length : 25;

    return dedupeMandisById(sourceMarkets).map((m, idx) => {
      const directPrice = targetCrop.defaultPrices?.[m.id];
      const range = targetCrop.priceRanges?.[m.id];
      const nextPrice =
        directPrice ??
        Number((avgBase * (0.95 + (idx % 4) * 0.03)).toFixed(avgBase < 10 ? 2 : 1));

      return {
        ...m,
        pricePerKg: nextPrice,
        minPricePerKg: range?.minPrice ?? Math.round(nextPrice * 0.9 * 10) / 10,
        modalPricePerKg: range?.modalPrice ?? nextPrice,
        maxPricePerKg: range?.maxPrice ?? Math.round(nextPrice * 1.1 * 10) / 10,
        todayArrivalQuintals: range?.dailyArrivalQuintals ?? m.todayArrivalQuintals ?? 650,
        priceTrend: range?.priceTrend ?? 'stable',
        trendDiff: range?.trendDiff ?? 0,
        priceHistory7d: range?.priceHistory7d ?? m.priceHistory7d,
      };
    });
  };

  // Mandi state (initialized with 8 real-world markets synced to default crop 'tomato')
  const [markets, setMarkets] = useState<Mandi[]>(() => {
    const initialCrop = CROPS.find((c) => c.id === 'tomato') || CROPS[0];
    return syncMarketsWithCrop(INITIAL_MARKETS, initialCrop);
  });

  // Live APMC / Agmarknet price sync state
  const [liveSyncStatus, setLiveSyncStatus] = useState<LiveMarketSyncStatus | null>(null);
  const [isSyncingRates, setIsSyncingRates] = useState<boolean>(false);
  const [agmarknetRecords, setAgmarknetRecords] = useState<AgmarknetBulletinRecord[]>([]);
  const latestSyncRequestRef = useRef<number>(0);
  const skipNextAutoSyncRef = useRef<boolean>(false);
  const marketsRef = useRef<Mandi[]>(markets);
  marketsRef.current = markets;

  const syncLiveRatesForCrop = useCallback(
    async (
      cropId: string,
      regionOverride?: { district?: string; state?: string },
      forceRefresh = false
    ) => {
      if (!cropId || cropId.startsWith('custom_')) return;
      const requestId = ++latestSyncRequestRef.current;
      setIsSyncingRates(true);
      try {
        const region = regionOverride || farmRegionRef.current;
        const { pricesByMandiId, status, agmarknetRecords: nextRecords } = await fetchLiveMandiPrices(
          cropId,
          marketsRef.current,
          { ...region, forceRefresh }
        );
        if (requestId !== latestSyncRequestRef.current) return;

        setLiveSyncStatus(status);
        if (Array.isArray(nextRecords)) {
          setAgmarknetRecords(nextRecords);
        }

        if (Object.keys(pricesByMandiId).length > 0) {
          setMarkets((prev) =>
            prev.map((m) => {
              const entry = pricesByMandiId[m.id];
              if (!entry) return m;
              return {
                ...m,
                pricePerKg: entry.modal,
                minPricePerKg: entry.min,
                modalPricePerKg: entry.modal,
                maxPricePerKg: entry.max,
                todayArrivalQuintals: entry.arrival,
                priceTrend: entry.trend,
                trendDiff: entry.diff,
                priceHistory7d: entry.priceHistory7d || m.priceHistory7d,
              };
            })
          );
        }
      } finally {
        if (requestId === latestSyncRequestRef.current) {
          setIsSyncingRates(false);
        }
      }
    },
    []
  );

  // Hydrate persisted custom crops, custom mandis & farm location from storage
  const hydrateMarketStorage = async () => {
    try {
      const stored = await appDataStorage.loadBuyerMarketData();
      if (stored.farmLocation) {
        setFarmLocation(stored.farmLocation);
      }
      if (stored.locationPreferences?.district || stored.locationPreferences?.state) {
        setFarmRegion({
          district: stored.locationPreferences.district || 'Khammam',
          state: stored.locationPreferences.state || 'Telangana',
        });
      }
      let nextCrops = CROPS;
      if (Array.isArray(stored.customCrops) && stored.customCrops.length > 0) {
        const baseIds = new Set(CROPS.map((c) => c.id));
        const extra = stored.customCrops.filter((c) => !baseIds.has(c.id));
        nextCrops = [...CROPS, ...extra];
        setCropList(nextCrops);
      }
      if (Array.isArray(stored.customMarkets) && stored.customMarkets.length > 0) {
        const baseIds = new Set(INITIAL_MARKETS.map((m) => m.id));
        const extra = stored.customMarkets.filter((m) => m?.id && !baseIds.has(m.id));
        const activeCrop = nextCrops.find((c) => c.id === selectedCropId) || nextCrops[0];
        const syncedDefaults = syncMarketsWithCrop(INITIAL_MARKETS, activeCrop);
        setMarkets(dedupeMandisById([...syncedDefaults, ...extra]));
      }
    } catch {
      // Ignore storage read errors
    }
  };

  useEffect(() => {
    hydrateMarketStorage();
  }, []);

  useEffect(() => {
    let active = true;
    fetchRealWeather(farmLocation.lat, farmLocation.lng).then((w) => {
      if (active && w) setLiveWeather(w);
    });
    return () => {
      active = false;
    };
  }, [farmLocation.lat, farmLocation.lng]);

  useEffect(() => {
    if (skipNextAutoSyncRef.current) {
      skipNextAutoSyncRef.current = false;
      return;
    }
    syncLiveRatesForCrop(selectedCropId);
  }, [selectedCropId, syncLiveRatesForCrop]);

  // Automatically resync live market rates, weather, and server storage when internet reconnects
  useEffect(() => {
    if (isOnline && wasOfflineRef.current) {
      wasOfflineRef.current = false;
      hydrateMarketStorage();
      reloadAllFromStorage();
      syncLiveRatesForCrop(selectedCropId, undefined, true);
      fetchRealWeather(farmLocation.lat, farmLocation.lng).then((w) => {
        if (w) setLiveWeather(w);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  const t = TRANSLATIONS[lang];

  // Current active crop
  const currentCrop = useMemo(() => {
    return cropList.find((c) => c.id === selectedCropId) || cropList[0];
  }, [cropList, selectedCropId]);

  // Current crop's minimum price threshold
  const currentMinThreshold = useMemo(() => {
    return minPriceThresholds[selectedCropId] ?? (currentCrop.defaultPrices?.market1 || 24);
  }, [minPriceThresholds, selectedCropId, currentCrop]);

  // Browser Push Notification when market reaches minimum target threshold
  useEffect(() => {
    const matchingMandis = markets.filter((m) => m.pricePerKg >= currentMinThreshold);
    if (matchingMandis.length > 0 && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        const alertKey = `mandi_alert_${selectedCropId}_${currentMinThreshold}`;
        const hasAlerted = sessionStorage.getItem(alertKey);
        if (!hasAlerted) {
          sessionStorage.setItem(alertKey, 'true');
          try {
            new Notification('🎉 न्यूनतम मंडी भाव लक्ष्य प्राप्त!', {
              body: `${getCropName(currentCrop, lang)}: ${matchingMandis[0].name} में भाव ₹${matchingMandis[0].pricePerKg}/kg आपके लक्ष्य ₹${currentMinThreshold}/kg पर पहुंच गया है!`,
              icon: '/pwa-192x192.svg',
            });
          } catch (e) {
            console.warn('Push alert error:', e);
          }
        }
      }
    }
  }, [markets, currentMinThreshold, selectedCropId, currentCrop, lang]);

  // Total weight in kilograms
  const totalWeightInKg = useMemo(() => {
    if (weightUnit === 'kg') return quantityValue;
    if (weightUnit === 'quintal') return quantityValue * 100;
    if (weightUnit === 'ton') return quantityValue * 1000;
    if (weightUnit === 'bag') return quantityValue * currentCrop.standardBagWeightKg;
    return quantityValue;
  }, [quantityValue, weightUnit, currentCrop]);

  // Handle crop change cleanly across ALL markets (market1-market8 + custom mandis)
  const handleSelectCropId = (newCropId: string, overrideCrops?: Crop[]) => {
    setSelectedCropId(newCropId);
    const sourceList = overrideCrops || cropList;
    const targetCrop = sourceList.find((c) => c.id === newCropId);
    if (!targetCrop) return;

    setMarkets((prev) => syncMarketsWithCrop(prev, targetCrop));
  };

  // Add custom crop and persist to storage
  const handleAddCustomCrop = (name: string, basePrice: number) => {
    const newId = `custom_${Date.now()}`;
    const defaultPrices: Record<string, number> = {};
    markets.forEach((m, idx) => {
      const factor = idx === 0 ? 0.96 : idx === 1 ? 1.07 : 1 + ((idx % 4) - 1) * 0.03;
      defaultPrices[m.id] = Number((basePrice * factor).toFixed(basePrice < 10 ? 2 : 1));
    });

    const newCropObj: Crop = {
      id: newId,
      nameEn: name,
      nameHi: name,
      category: 'vegetable',
      standardBagWeightKg: 50,
      perishabilityRisk: 'medium',
      defaultPrices,
    };

    const nextCropList = [...cropList, newCropObj];
    setCropList(nextCropList);
    handleSelectCropId(newId, nextCropList);

    const baseIds = new Set(CROPS.map((c) => c.id));
    appDataStorage.saveBuyerMarketData({
      customCrops: nextCropList.filter((c) => !baseIds.has(c.id)),
    });
  };

  // Update market attributes
  const handleUpdateMarket = (id: string, updates: Partial<Mandi>) => {
    setMarkets((prev) => {
      const next = prev.map((m) => (m.id === id ? { ...m, ...updates } : m));
      const baseIds = new Set(INITIAL_MARKETS.map((m) => m.id));
      appDataStorage.saveBuyerMarketData({
        customMarkets: next.filter((m) => !baseIds.has(m.id)),
      });
      return next;
    });
  };

  // Batch update multiple markets atomically (Bulk Edit mode)
  const handleBulkUpdateMarkets = (updatesById: Record<string, Partial<Mandi>>) => {
    setMarkets((prev) => {
      const next = prev.map((m) => (updatesById[m.id] ? { ...m, ...updatesById[m.id] } : m));
      const baseIds = new Set(INITIAL_MARKETS.map((m) => m.id));
      appDataStorage.saveBuyerMarketData({
        customMarkets: next.filter((m) => !baseIds.has(m.id)),
      });
      return next;
    });
  };

  // Add new market and persist to storage
  const handleAddMarket = (
    name: string,
    distanceKm: number,
    pricePerKg: number,
    transport: number
  ) => {
    const newMandi: Mandi = {
      id: `mandi_${Date.now()}`,
      name,
      distanceKm,
      pricePerKg,
      transportCost: transport,
      isAutoCalculatedTransport: false,
      hamaliPerKg: 0.14,
      apmcCessPercent: 1.5,
      mandiTier: 'District APMC Yard',
      minPricePerKg: Math.round(pricePerKg * 0.88 * 10) / 10,
      modalPricePerKg: pricePerKg,
      maxPricePerKg: Math.round(pricePerKg * 1.12 * 10) / 10,
      todayArrivalQuintals: 420,
      priceTrend: 'stable',
      buyers: [],
      lat: farmLocation.lat + 0.04,
      lng: farmLocation.lng + 0.04,
      currentStatus: 'open',
      gateQueueMins: 20,
      roadQuality: 'state_highway',
    };
    setMarkets((prev) => {
      const next = [...prev, newMandi];
      const baseIds = new Set(INITIAL_MARKETS.map((m) => m.id));
      appDataStorage.saveBuyerMarketData({
        customMarkets: next.filter((m) => !baseIds.has(m.id)),
      });
      return next;
    });
  };

  // Remove market
  const handleRemoveMarket = (id: string) => {
    if (markets.length <= 1) return;
    setMarkets((prev) => {
      const next = prev.filter((m) => m.id !== id);
      const baseIds = new Set(INITIAL_MARKETS.map((m) => m.id));
      appDataStorage.saveBuyerMarketData({
        customMarkets: next.filter((m) => !baseIds.has(m.id)),
      });
      return next;
    });
  };

  // Reset to default markets
  const handleResetDefaults = () => {
    setMarkets(syncMarketsWithCrop(INITIAL_MARKETS, currentCrop));
    appDataStorage.saveBuyerMarketData({ customMarkets: [] });
  };

  // Calibrate markets & persist Farm Location from LocationPreferencesModal with OSRM APMC discovery
  const handleApplyLocationPreferences = async (
    prefs: LocationPreferences & { lat?: number; lng?: number }
  ) => {
    const nextLat = typeof prefs.lat === 'number' ? prefs.lat : farmLocation.lat;
    const nextLng = typeof prefs.lng === 'number' ? prefs.lng : farmLocation.lng;
    const nextLocation = {
      label: [prefs.village, prefs.district, prefs.state].filter(Boolean).join(', ') || farmLocation.label,
      lat: nextLat,
      lng: nextLng,
    };
    const nextRegion = {
      district: prefs.district || farmRegion.district,
      state: prefs.state || farmRegion.state,
    };
    setFarmLocation(nextLocation);
    setFarmRegion(nextRegion);

    appDataStorage.saveBuyerMarketData({
      locationPreferences: {
        village: prefs.village,
        tehsil: prefs.tehsil,
        district: prefs.district,
        state: prefs.state,
        pincode: prefs.pincode,
        maxDistanceKm: prefs.maxDistanceKm,
        roadType: prefs.roadType,
        preferredMandiType: prefs.preferredMandiType,
      },
      farmLocation: nextLocation,
    });

    const basePrice = currentCrop.defaultPrices?.market1 || 25;
    const [nearbyRes, weatherRes] = await Promise.all([
      fetchNearbyRealMandis({
        lat: nextLat,
        lng: nextLng,
        district: nextRegion.district,
        state: nextRegion.state,
        maxDistanceKm: prefs.maxDistanceKm,
        basePrice,
      }),
      fetchRealWeather(nextLat, nextLng),
    ]);

    if (weatherRes) {
      setLiveWeather(weatherRes);
    }

    if (nearbyRes && Array.isArray(nearbyRes.mandis) && nearbyRes.mandis.length > 0) {
      const baseIds = new Set(INITIAL_MARKETS.map((m) => m.id));
      const userAddedCustom = marketsRef.current.filter((m) => !baseIds.has(m.id));
      const mergedMap = new Map<string, Mandi>();
      nearbyRes.mandis.forEach((m) => mergedMap.set(m.id, m));
      userAddedCustom.forEach((m) => {
        if (!mergedMap.has(m.id)) mergedMap.set(m.id, m);
      });
      const nextList = Array.from(mergedMap.values());
      marketsRef.current = nextList;
      setMarkets(nextList);
    } else {
      const calcHaversineKm = (lat1: number, lng1: number, lat2: number, lng2: number) => {
        const R = 6371;
        const dLat = ((lat2 - lat1) * Math.PI) / 180;
        const dLng = ((lng2 - lng1) * Math.PI) / 180;
        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLng / 2) *
            Math.sin(dLng / 2);
        return Math.max(4, Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))));
      };

      setMarkets((prev) =>
        prev.map((m, index) => {
          let newDist: number;
          if (typeof prefs.lat === 'number' && typeof prefs.lng === 'number' && m.lat && m.lng) {
            const rawDist = calcHaversineKm(nextLat, nextLng, m.lat, m.lng);
            newDist = Math.min(Math.max(5, rawDist), Math.max(prefs.maxDistanceKm * 2, 260));
          } else {
            const factors = [0.22, 0.55, 0.4, 0.32, 0.48, 0.85, 1.0, 0.72];
            const factor = factors[index % factors.length];
            newDist = Math.max(5, Math.round(prefs.maxDistanceKm * factor));
          }
          return {
            ...m,
            distanceKm: newDist,
            transportCost: Math.round(newDist * 20),
            isAutoCalculatedTransport: true,
          };
        })
      );
    }

    syncLiveRatesForCrop(selectedCropId, nextRegion);
  };

  const handleOpenBuyers = (mandiIdOrMandi: string | Mandi) => {
    if (typeof mandiIdOrMandi === 'string') {
      const found = markets.find((m) => m.id === mandiIdOrMandi);
      if (found) {
        setSelectedMandiForBuyers(found);
        setIsBuyersModalOpen(true);
      }
    } else {
      setSelectedMandiForBuyers(mandiIdOrMandi);
      setIsBuyersModalOpen(true);
    }
  };

  // Simple, Honest Farmer Math: Gross Crop Value - Direct Transport = Net In-Hand Cash
  const calculations: MarketCalculation[] = useMemo(() => {
    if (totalWeightInKg <= 0) return [];

    const rawCalcs = markets.map((m) => {
      // 1. Direct Selling Price (₹/kg)
      const effectiveSellingPricePerKg = m.pricePerKg;

      // 2. Direct Gross realization (Weight × Rate)
      const grossRevenue = totalWeightInKg * effectiveSellingPricePerKg;

      // 3. Direct Simple Vehicle Transport Freight
      const transportCost = m.transportCost || 0;

      // 4. In-Hand Net Cash Return (Gross - Transport)
      const totalCost = transportCost;
      const netReturn = Math.max(0, grossRevenue - totalCost);
      const effectiveRatePerKg = Number((netReturn / totalWeightInKg).toFixed(2));

      return {
        mandiId: m.id,
        mandiName: getMandiName(m, lang),
        distanceKm: m.distanceKm,
        originalQuantityKg: totalWeightInKg,
        transitLossKg: 0,
        deliverableQuantityKg: totalWeightInKg,
        pricePerKg: m.pricePerKg,
        effectiveSellingPricePerKg,
        pricePerQuintal: Math.round(effectiveSellingPricePerKg * 100),
        minPricePerKg: m.minPricePerKg ?? Math.round(m.pricePerKg * 0.9),
        modalPricePerKg: m.pricePerKg,
        maxPricePerKg: m.maxPricePerKg ?? Math.round(m.pricePerKg * 1.1),
        grossRevenue,
        transportCost,
        loadingFarmCost: 0,
        mandiHamaliCost: 0,
        otherDeductions: 0,
        totalSellerCost: totalCost,
        totalCost,
        netReturn,
        effectiveRatePerKg,
        profitDifferenceVsBest: 0,
        isBest: false,
        reachesTargetPrice: m.pricePerKg >= currentMinThreshold,
        targetPriceDiff: m.pricePerKg - currentMinThreshold,
        buyerApmcCessCost: 0,
        buyerCommissionCost: 0,
        buyerTotalLandedCost: grossRevenue + transportCost,
        buyerLandedRatePerKg: Number(((grossRevenue + transportCost) / totalWeightInKg).toFixed(2)),
        todayArrivalQuintals: m.todayArrivalQuintals ?? 350,
        priceTrend: m.priceTrend ?? 'stable',
        trendDiff: m.trendDiff ?? 0,
        buyers: m.buyers || [],
      };
    });

    rawCalcs.sort((a, b) => b.netReturn - a.netReturn);

    if (rawCalcs.length > 0) {
      rawCalcs[0].isBest = true;
      const bestNet = rawCalcs[0].netReturn;
      rawCalcs.forEach((item) => {
        item.profitDifferenceVsBest = item.netReturn - bestNet;
      });
    }

    return rawCalcs;
  }, [markets, totalWeightInKg, lang, currentMinThreshold]);

  // Save current entered details + calculated results into authenticated user's Comparison History
  const handleSaveCurrentComparison = async () => {
    if (!isAuthenticated) {
      setIsLoginOpen(true);
      return;
    }
    if (!calculations.length) return;

    const bestResult = calculations[0];
    const baselineResult =
      calculations.find((r) => r.mandiId === 'market1') || calculations[calculations.length - 1];
    const profitAdvantage = Math.max(0, Math.round(bestResult.netReturn - (baselineResult?.netReturn || 0)));

    await saveComparisonHistory({
      cropId: currentCrop.id,
      cropName: getCropName(currentCrop, lang),
      quantityValue,
      weightUnit,
      totalWeightKg: totalWeightInKg,
      isDetailedMode,
      qualityGrade: consignment.qualityGrade,
      packagingType: consignment.packagingType,
      paymentPreference: consignment.paymentPreference,
      lotNumber: consignment.lotNumber,
      minPriceThreshold: currentMinThreshold,
      enteredMarkets: markets.map((m) => ({
        mandiId: m.id,
        mandiName: getMandiName(m, lang),
        distanceKm: m.distanceKm,
        pricePerKg: m.pricePerKg,
        transportCost: m.transportCost,
      })),
      bestMandiId: bestResult.mandiId,
      bestMandiName: bestResult.mandiName,
      bestNetReturn: Math.round(bestResult.netReturn),
      bestGrossRevenue: Math.round(bestResult.grossRevenue),
      bestTransportCost: Math.round(bestResult.transportCost),
      bestEffectiveRatePerKg: Number(bestResult.effectiveRatePerKg.toFixed(2)),
      profitAdvantageInr: profitAdvantage,
      targetPriceMetCount: calculations.filter((r) => r.reachesTargetPrice).length,
      rankedResults: calculations.map((r, index) => ({
        rank: index + 1,
        mandiId: r.mandiId,
        mandiName: r.mandiName,
        distanceKm: r.distanceKm,
        pricePerKg: r.pricePerKg,
        grossRevenue: Math.round(r.grossRevenue),
        transportCost: Math.round(r.transportCost),
        totalDeductions: Math.round(r.totalSellerCost),
        netReturn: Math.round(r.netReturn),
        effectiveRatePerKg: Number(r.effectiveRatePerKg.toFixed(2)),
        profitDifferenceVsBest: Math.round(r.profitDifferenceVsBest),
        isBest: r.isBest,
        reachesTargetPrice: Boolean(r.reachesTargetPrice),
      })),
    });
  };

  // Load a past comparison's entered details back into the active calculator
  const handleLoadComparisonFromHistory = (record: MarketComparisonRecord) => {
    skipNextAutoSyncRef.current = true;
    const matchedCrop = cropList.find((c) => c.id === record.cropId);
    if (matchedCrop) {
      setSelectedCropId(matchedCrop.id);
    } else {
      const defaultPrices: Record<string, number> = {};
      record.enteredMarkets.forEach((em) => {
        defaultPrices[em.mandiId] = em.pricePerKg;
      });
      const fallbackCrop: Crop = {
        id: record.cropId,
        nameEn: record.cropName,
        nameHi: record.cropName,
        category: 'vegetable',
        standardBagWeightKg: 50,
        perishabilityRisk: 'medium',
        defaultPrices,
      };
      setCropList((prev) =>
        prev.some((c) => c.id === record.cropId) ? prev : [...prev, fallbackCrop]
      );
      setSelectedCropId(record.cropId);
    }
    setQuantityValue(record.quantityValue);
    setWeightUnit(record.weightUnit);
    setIsDetailedMode(record.isDetailedMode);
    setConsignment((prev) => ({
      ...prev,
      lotNumber: record.lotNumber,
      qualityGrade: record.qualityGrade,
      packagingType: record.packagingType,
      paymentPreference: record.paymentPreference,
    }));
    handleSetMinPriceThreshold(record.cropId, record.minPriceThreshold);

    setMarkets((prev) => {
      const updated = prev.map((existing) => {
        const saved = record.enteredMarkets.find((em) => em.mandiId === existing.id);
        if (!saved) return existing;
        return {
          ...existing,
          distanceKm: saved.distanceKm,
          pricePerKg: saved.pricePerKg,
          modalPricePerKg: saved.pricePerKg,
          transportCost: saved.transportCost,
        };
      });
      const existingIds = new Set(updated.map((m) => m.id));
      const missingCustomMandis = record.enteredMarkets
        .filter((em) => !existingIds.has(em.mandiId))
        .map((em) => ({
          id: em.mandiId,
          name: em.mandiName,
          distanceKm: em.distanceKm,
          pricePerKg: em.pricePerKg,
          transportCost: em.transportCost,
          isAutoCalculatedTransport: false,
          hamaliPerKg: 0.14,
          apmcCessPercent: 1.5,
          mandiTier: 'Saved Mandi',
          minPricePerKg: Math.round(em.pricePerKg * 0.9 * 10) / 10,
          modalPricePerKg: em.pricePerKg,
          maxPricePerKg: Math.round(em.pricePerKg * 1.1 * 10) / 10,
          todayArrivalQuintals: 350,
          priceTrend: 'stable' as const,
          buyers: [],
        }));
      return dedupeMandisById([...updated, ...missingCustomMandis]);
    });

    setActiveScreen('markets');
    setTimeout(() => {
      document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  return (
    <div className="min-h-screen app-canvas overflow-x-clip pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-8 text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-emerald-200 selection:text-emerald-950 transition-colors duration-200">
      {/* Top Header adheres to Top Bar Contract */}
      <Header
        lang={lang}
        onChangeLang={handleLanguageChange}
        activeScreen={activeScreen}
        onSelectScreen={(screen) => {
          setActiveScreen(screen);
          if (userRole === 'buyer') setUserRole('farmer');
        }}
        onOpenPrintSlip={() => setIsSlipOpen(true)}
        onOpenLogin={() => setIsLoginOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenLocationPrefs={() => setIsLocationPrefsOpen(true)}
        onOpenSideDrawer={() => setIsSideDrawerOpen(true)}
        onOpenWhatsAppShare={() => setIsWhatsAppModalOpen(true)}
        onOpenPriceAlerts={() => setIsPriceAlertsOpen(true)}
        onOpenVoiceAssistant={() => setIsVoiceAssistantOpen(true)}
        onOpenPreBooking={() => {
          setPreBookingDefaults({
            cropId: selectedCropId,
            mandiId: markets[0]?.id,
            quantityKg: totalWeightInKg,
          });
          setIsPreBookingOpen(true);
        }}
        userRole={userRole}
        onToggleUserRole={handleToggleUserRole}
        onLockApp={handleLockApp}
      />

      {/* Active Internet Required Alert Banner */}
      {!isOnline && (
        <div className="bg-rose-600 text-white px-4 py-2.5 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2 border-b border-rose-700">
          <div className="max-w-7xl mx-auto flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-white shrink-0" />
            <span>
              {lang === 'hi'
                ? 'इंटरनेट कनेक्शन उपलब्ध नहीं है। लाइव मंडी भाव, मौसम और खाता सिंक के लिए कृपया ऑनलाइन कनेक्ट करें।'
                : 'No internet connection detected. Please connect to the internet to fetch live mandi rates, weather, and cloud sync.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              if (navigator.onLine) {
                setIsOnline(true);
                hydrateMarketStorage();
                reloadAllFromStorage();
                syncLiveRatesForCrop(selectedCropId, undefined, true);
              }
            }}
            className="inline-flex items-center gap-1.5 bg-white text-rose-700 hover:bg-rose-50 font-bold text-xs px-3 py-1 rounded-lg cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'पुनः प्रयास करें' : 'Retry Sync'}</span>
          </button>
        </div>
      )}

      {/* Google Maps Quota Defense Alert Banner */}
      {isGmpQuotaExceeded && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between border-b border-amber-600">
          <div className="max-w-7xl mx-auto flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-slate-950 shrink-0" />
            <span>
              {lang === 'hi'
                ? 'गूगल मैप कोटा अस्थायी रूप से समाप्त हो गया है। मंडियों के भाव, पते और सीधे दिशा-निर्देश सुचारू रूप से कार्य कर रहे हैं।'
                : 'Interactive Google Map is temporarily unavailable due to API quota limits. Mandi prices, distances, and direct directions links continue to work smoothly.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsGmpQuotaExceeded(false)}
            className="text-slate-900 hover:text-black font-black text-xs px-2 py-0.5 rounded cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* BUYER / TRADER INTERFACE */}
      {userRole === 'buyer' && (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 flex-1 w-full space-y-6">
          <BuyerInterface
            lang={lang}
            cropList={cropList}
            markets={markets}
            onSwitchToFarmer={handleToggleUserRole}
            onOpenWhatsAppShare={() => setIsWhatsAppModalOpen(true)}
          />
        </main>
      )}

      {/* FARMER INTERFACE (3 SCREENS) */}
      {userRole === 'farmer' && (
        <>
          {/* Screen 1: Mandi Rates, Target Price Alert & Net Profit Comparison */}
          {(activeScreen === 'markets' || activeScreen === 'home') && (
            <>
              {/* Cinematic Farmer Hero Banner */}
              <section className="relative bg-[#052e23] text-white overflow-hidden border-b border-emerald-900/60">
                <div className="absolute inset-0 z-0">
                  <img
                    src={telanganaHeroImg}
                    alt="Telangana red chilli harvest at golden hour"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center opacity-55 scale-[1.01]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#041f18]/95 via-[#052e23]/82 to-[#041f18]/55" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#041f18]/80 via-transparent to-[#041f18]/30" />
                </div>

                <div className="relative z-10 max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-11">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-8">
                    <div className="max-w-2xl animate-fade-up">
                      <p className="text-[12px] sm:text-[13px] font-medium text-amber-300/95 tracking-wide mb-2">
                        {lang === 'hi'
                          ? 'लाइव मंडी भाव · परिवहन गणना · शुद्ध मुनाफा'
                          : 'Live mandi rates · Transport cost · Real net profit'}
                      </p>
                      <h1 className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight text-white leading-[1.12]">
                        {lang === 'hi'
                          ? 'किस मंडी में ज्यादा मुनाफा होगा? 3 आसान कदमों में जानें'
                          : 'Find Which Mandi Pays You More in 3 Simple Steps'}
                      </h1>
                      <p className="mt-2.5 sm:mt-3 text-xs sm:text-[15px] text-emerald-100/90 leading-relaxed max-w-xl">
                        {lang === 'hi'
                          ? '01. फसल और वजन चुनें · 02. भाव और किराया देखें · 03. हाथ में आने वाला शुद्ध पैसा जानें'
                          : '01. Choose crop & weight · 02. Compare rate & transport · 03. Keep more cash in hand'}
                      </p>
                    </div>

                    {/* Sleek Frosted Farmer Profile & Location Card */}
                    <div className="p-4 rounded-2xl bg-[#07261e]/75 backdrop-blur-md border border-white/15 shadow-xl flex flex-col sm:flex-row lg:flex-col xl:flex-row sm:items-center lg:items-stretch xl:items-center justify-between gap-3.5 shrink-0 lg:min-w-[300px]">
                      {farmer ? (
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={farmer.photoUrl || '/images/farmer_avatar_ramesh_1793445389129.jpg'}
                            alt={farmer.name}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-full object-cover ring-2 ring-amber-300/80 shadow-sm shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-display text-white font-bold text-sm sm:text-[15px] truncate">{farmer.name}</div>
                            <div className="flex items-center gap-1.5 text-xs text-emerald-200/90 mt-0.5 truncate">
                              <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                              <span className="truncate">
                                {farmer.village}, {farmer.district}
                              </span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-white/10 text-amber-300 flex items-center justify-center shrink-0 ring-1 ring-white/15">
                            <User className="w-4.5 h-4.5" />
                          </div>
                          <div>
                            <div className="font-display text-sm font-bold text-white">
                              {lang === 'hi' ? 'अपना इतिहास सहेजें' : 'Save Your History'}
                            </div>
                            <div className="text-xs text-emerald-100/80">
                              {lang === 'hi' ? 'लॉगिन कर तुलनाएं सुरक्षित रखें' : 'Sign in to track comparisons'}
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => setIsLocationPrefsOpen(true)}
                          className="flex items-center justify-center gap-1.5 min-h-11 sm:min-h-10 px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-amber-300 hover:bg-amber-200 rounded-xl sm:rounded-lg transition-all cursor-pointer whitespace-nowrap shadow-xs active:scale-95"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>{lang === 'hi' ? 'मेरा गाँव' : 'My Location'}</span>
                        </button>

                        {farmer ? (
                          <button
                            type="button"
                            onClick={() => setIsProfileOpen(true)}
                            className="flex items-center justify-center gap-1.5 min-h-11 sm:min-h-10 px-3.5 py-1.5 text-xs font-semibold text-white bg-white/12 hover:bg-white/20 rounded-xl sm:rounded-lg border border-white/20 transition-all cursor-pointer whitespace-nowrap active:scale-95"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-emerald-200" />
                            <span>{lang === 'hi' ? 'प्रोफ़ाइल' : 'My Profile'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setIsLoginOpen(true)}
                            className="flex items-center justify-center gap-1.5 min-h-11 sm:min-h-10 px-3.5 py-1.5 text-xs font-semibold text-emerald-950 bg-white hover:bg-emerald-50 rounded-xl sm:rounded-lg transition-all cursor-pointer whitespace-nowrap active:scale-95"
                          >
                            <User className="w-3.5 h-3.5" />
                            <span>{t.farmerLogin}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Main Content Area */}
              <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 flex-1 w-full space-y-5 sm:space-y-6">
                {/* Live Weather & Transit Spoilage Advisory */}
                {liveWeather && (
                  <div className="surface-card rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0 ring-1 ring-amber-200/70 dark:ring-amber-800/60">
                        <CloudSun className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white flex flex-wrap items-center gap-x-2">
                          <span>{farmLocation.label}</span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                          <span className="tabular-nums text-emerald-700 dark:text-emerald-400 font-bold">
                            {liveWeather.temperatureC}°C · {lang === 'hi' ? liveWeather.conditionHi : liveWeather.conditionEn}
                          </span>
                        </div>
                        <p className="text-[12px] text-slate-600 dark:text-slate-300 mt-0.5">
                          {lang === 'hi' ? liveWeather.farmerAdvisoryHi : liveWeather.farmerAdvisoryEn}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-[12px] text-slate-600 dark:text-slate-300 shrink-0 pl-12 sm:pl-0">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Droplets className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                        <span>{lang === 'hi' ? 'बारिश:' : 'Rain:'} {liveWeather.rainProbabilityToday}%</span>
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                      <span
                        className={`font-semibold ${
                          liveWeather.spoilageRiskLevel === 'high'
                            ? 'text-rose-700 dark:text-rose-400'
                            : liveWeather.spoilageRiskLevel === 'moderate'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {liveWeather.source}
                      </span>
                    </div>
                  </div>
                )}

                <CropQuantityForm
                  selectedCropId={selectedCropId}
                  onSelectCropId={handleSelectCropId}
                  quantityValue={quantityValue}
                  onQuantityChange={setQuantityValue}
                  weightUnit={weightUnit}
                  onWeightUnitChange={setWeightUnit}
                  totalWeightInKg={totalWeightInKg}
                  crops={cropList}
                  lang={lang}
                  onAddCustomCrop={handleAddCustomCrop}
                />

                <MandiCardList
                  markets={markets}
                  onUpdateMarket={handleUpdateMarket}
                  onBulkUpdateMarkets={handleBulkUpdateMarkets}
                  onAddMarket={handleAddMarket}
                  onRemoveMarket={handleRemoveMarket}
                  onResetDefaults={handleResetDefaults}
                  totalWeightKg={totalWeightInKg}
                  lang={lang}
                  onCompareClick={() => {
                    document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
                    if (isAuthenticated) {
                      handleSaveCurrentComparison();
                    }
                  }}
                  onOpenBuyers={handleOpenBuyers}
                  minPriceThreshold={currentMinThreshold}
                  onSetMinPriceThreshold={(price) => handleSetMinPriceThreshold(selectedCropId, price)}
                  cropName={getCropName(currentCrop, lang)}
                  originLat={farmLocation.lat}
                  originLng={farmLocation.lng}
                  originName={farmLocation.label}
                  liveSyncStatus={liveSyncStatus}
                  isSyncingRates={isSyncingRates}
                  onRefreshLiveRates={() => syncLiveRatesForCrop(selectedCropId, undefined, true)}
                  agmarknetRecords={agmarknetRecords}
                  onPreBookMarket={(mandi) => {
                    setPreBookingDefaults({
                      cropId: selectedCropId,
                      mandiId: mandi.id,
                      quantityKg: totalWeightInKg,
                    });
                    setIsPreBookingOpen(true);
                  }}
                />

                {totalWeightInKg <= 0 && (
                  <div
                    id="results"
                    className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-5 text-center text-sm font-semibold text-amber-900 dark:text-amber-200"
                  >
                    {lang === 'hi'
                      ? 'मंडी लाभ की तुलना देखने के लिए कृपया ऊपर 0 kg से अधिक फसल वजन दर्ज करें।'
                      : 'Please enter a crop quantity above 0 kg to compare mandi profits.'}
                  </div>
                )}

                <ResultsSummary
                  results={calculations}
                  cropId={currentCrop.id}
                  cropName={getCropName(currentCrop, lang)}
                  totalWeightKg={totalWeightInKg}
                  consignment={consignment}
                  lang={lang}
                  onOpenShareModal={() => setIsShareOpen(true)}
                  onOpenLogin={() => setIsLoginOpen(true)}
                  onOpenBuyers={handleOpenBuyers}
                  onSaveComparison={handleSaveCurrentComparison}
                  onViewHistory={() => setActiveScreen('history')}
                />

                <ProfitChart results={calculations} lang={lang} />

                <ComparisonTable
                  results={calculations}
                  cropName={getCropName(currentCrop, lang)}
                  totalWeightKg={totalWeightInKg}
                  lang={lang}
                  onOpenPrintSlip={() => setIsSlipOpen(true)}
                  onOpenBuyers={handleOpenBuyers}
                />
              </main>
        </>
      )}

      {/* Screen 2: Past Market Comparison History (Requires Auth) */}
      {activeScreen === 'history' && (
        <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-7 flex-1 w-full">
          <ComparisonHistoryScreen
            lang={lang}
            onOpenLogin={() => setIsLoginOpen(true)}
            onNewComparison={() => setActiveScreen('markets')}
            onLoadComparison={handleLoadComparisonFromHistory}
          />
        </main>
      )}

      {/* Screen 2b: Nearby Mandi Locator & GPS Yard Directory */}
      {activeScreen === 'nearby' && (
        <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-7 flex-1 w-full">
          <NearbyFinderScreen
            markets={markets}
            lang={lang}
            onSelectMandiForComparison={() => setActiveScreen('markets')}
            onOpenBuyers={handleOpenBuyers}
          />
        </main>
      )}

      {/* Screen 3: Kisan Khata & Payments (Sales Ledger, Dispatches, Slips, Bank Accounts & UPI Payments) */}
      {(activeScreen === 'khata' || activeScreen === 'ledger' || activeScreen === 'transfer') && (
        <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-7 flex-1 w-full">
          <KisanKhataScreen
            lang={lang}
            onOpenLogin={() => setIsLoginOpen(true)}
          />
        </main>
      )}

      {/* Screen 4: Settings & Farmer Profile (11 Languages, KYC, Photo Update, Storage Backup, Price Alerts) */}
      {activeScreen === 'settings' && (
        <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-7 flex-1 w-full">
          <SettingsScreen
            lang={lang}
            onLanguageChange={handleLanguageChange}
            isDark={theme === 'dark'}
            onToggleTheme={toggleTheme}
            appSettings={appSettings}
            onUpdateAppSettings={handleUpdateAppSettings}
            permissions={permissions}
            onRequestCamera={handleRequestCamera}
            onRequestMicrophone={handleRequestMicrophone}
            onRequestLocation={() => handleRequestLocation(true)}
            onRequestNotification={handleRequestNotification}
            onOpenLoginModal={() => setIsLoginOpen(true)}
            onOpenIdVerification={() => setIsIdVerificationOpen(true)}
            onOpenTerms={() => setIsTermsOpen(true)}
            onOpenWhatsAppShare={() => setIsWhatsAppModalOpen(true)}
            onOpenPriceAlerts={() => setIsPriceAlertsOpen(true)}
            onOpenPreBooking={() => {
              setPreBookingDefaults({
                cropId: selectedCropId,
                mandiId: markets[0]?.id,
                quantityKg: totalWeightInKg,
              });
              setIsPreBookingOpen(true);
            }}
            onOpenProfile={() => setIsProfileOpen(true)}
            onLockApp={handleLockApp}
            onOpenRolePasswordGateway={handleOpenRoleGateway}
            onDataRestored={hydrateMarketStorage}
          />
        </main>
      )}
        </>
      )}

      {/* Sticky Bottom Navigation Bar for Mobile (Farmer Screens or Buyer Mode) */}
      <BottomNavBar
        activeScreen={activeScreen}
        onSelectScreen={setActiveScreen}
        lang={lang}
        userRole={userRole}
        onSwitchRole={handleToggleUserRole}
      />

      {/* Camera Viewfinder Modal */}
      <CameraViewfinderModal
        isOpen={isCameraModalOpen}
        onClose={() => setIsCameraModalOpen(false)}
      />

      {/* Printable Mandi Slip Modal */}
      <MandiSlipModal
        isOpen={isSlipOpen}
        onClose={() => setIsSlipOpen(false)}
        cropName={getCropName(currentCrop, lang)}
        totalWeightKg={totalWeightInKg}
        results={calculations}
        consignment={consignment}
        lang={lang}
      />

      {/* Buyer & Seller APMC Directory Modal */}
      <BuyerSellerModal
        isOpen={isBuyersModalOpen}
        onClose={() => setIsBuyersModalOpen(false)}
        mandiName={
          selectedMandiForBuyers
            ? getMandiName(selectedMandiForBuyers, lang)
            : ''
        }
        mandiTier={selectedMandiForBuyers?.mandiTier}
        buyers={selectedMandiForBuyers?.buyers || []}
        consignment={consignment}
        farmerName={farmer?.name}
        kisanId={farmer?.kisanId}
        lang={lang}
      />

      {/* WhatsApp & Text Share Modal */}
      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        cropName={getCropName(currentCrop, lang)}
        totalWeightKg={totalWeightInKg}
        results={calculations}
        lang={lang}
      />

      {/* Farmer Login Modal */}
      <FarmerLoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        lang={lang}
        onLoginSuccess={handleLoginPermissionsCheck}
      />

      {/* Device Permissions Prompt Modal (on Entry & Login) */}
      <AppPermissionsModal
        isOpen={isPermissionsModalOpen}
        onClose={() => setIsPermissionsModalOpen(false)}
        lang={lang}
        permissions={permissions}
        onRequestLocation={() => handleRequestLocation(false)}
        onRequestMicrophone={handleRequestMicrophone}
        onRequestCamera={requestCameraPermissionOnly}
        onRequestNotification={handleRequestNotification}
        reason={permissionsPromptReason}
      />

      {/* Farmer Profile Modal */}
      <FarmerProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        lang={lang}
      />

      {/* Location Preferences Modal */}
      <LocationPreferencesModal
        isOpen={isLocationPrefsOpen}
        onClose={() => setIsLocationPrefsOpen(false)}
        lang={lang}
        onApplyPreferences={handleApplyLocationPreferences}
      />

      {/* Side Sliding Settings Drawer */}
      <SideSettingsDrawer
        isOpen={isSideDrawerOpen}
        onClose={() => setIsSideDrawerOpen(false)}
        activeScreen={activeScreen}
        onSelectScreen={setActiveScreen}
        lang={lang}
        onChangeLang={handleLanguageChange}
        onOpenIdVerification={() => setIsIdVerificationOpen(true)}
        onOpenTerms={() => setIsTermsOpen(true)}
        onOpenLogin={() => setIsLoginOpen(true)}
        onOpenWhatsAppShare={() => setIsWhatsAppModalOpen(true)}
        onOpenPriceAlerts={() => setIsPriceAlertsOpen(true)}
        onOpenPreBooking={() => {
          setPreBookingDefaults({
            cropId: selectedCropId,
            mandiId: markets[0]?.id,
            quantityKg: totalWeightInKg,
          });
          setIsPreBookingOpen(true);
        }}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenVoiceAssistant={() => setIsVoiceAssistantOpen(true)}
        userRole={userRole}
        onToggleUserRole={handleToggleUserRole}
      />

      {/* Mandatory Farmer ID Verification Modal */}
      <IdVerificationModal
        isOpen={isIdVerificationOpen}
        onClose={() => setIsIdVerificationOpen(false)}
        lang={lang}
      />

      {/* Terms and Conditions & Fair Trade Modal */}
      <TermsAndConditionsModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
        lang={lang}
      />

      {/* WhatsApp Share Modal for App, Website, and Mandi Rates */}
      <WhatsAppShareModal
        isOpen={isWhatsAppModalOpen}
        onClose={() => setIsWhatsAppModalOpen(false)}
        lang={lang}
        cropName={getCropName(currentCrop, lang)}
        totalWeightKg={totalWeightInKg}
        results={calculations}
      />

      {/* Crop Price Alert Push Modal */}
      <PriceAlertsModal
        isOpen={isPriceAlertsOpen}
        onClose={() => setIsPriceAlertsOpen(false)}
        lang={lang}
        defaultCropId={selectedCropId}
        defaultCropPrice={markets[0]?.pricePerKg || 25}
        crops={cropList}
      />

      {/* Crop Pre-Booking & Price Lock Modal */}
      <PreBookingModal
        isOpen={isPreBookingOpen}
        onClose={() => {
          setIsPreBookingOpen(false);
          setPreBookingDefaults(undefined);
        }}
        lang={lang}
        defaultCropId={preBookingDefaults?.cropId || selectedCropId}
        defaultMandiId={preBookingDefaults?.mandiId || markets[0]?.id}
        defaultQuantityKg={preBookingDefaults?.quantityKg || totalWeightInKg}
        markets={markets}
        crops={cropList}
      />

      {/* AI Kisan Voice Assistant (Gemini powered with Speech-to-Speech) */}
      <KisanVoiceAssistant
        isOpen={isVoiceAssistantOpen}
        onClose={() => setIsVoiceAssistantOpen(false)}
        lang={lang}
        currentCrop={currentCrop}
        markets={markets}
        farmerProfile={farmer}
        currentLocation={farmLocation}
        minPriceThreshold={currentMinThreshold}
        onSetMinPriceThreshold={(price) => handleSetMinPriceThreshold(selectedCropId, price)}
        onSelectCrop={handleSelectCropId}
        micPermission={permissions.microphone}
        onRequestMicPermission={handleRequestMicrophone}
      />

      {/* Offline Status Toast (Non-intrusive, clears mobile BottomNavBar & FAB) */}
      <OfflineIndicator lang={lang} />

      {/* Floating Farmer Voice Assistant Button (Compact 48x48 circular button on mobile to keep screen unobstructed) */}
      <div className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-3 sm:bottom-6 sm:right-6 z-40">
        <button
          type="button"
          onClick={() => setIsVoiceAssistantOpen(true)}
          className="group relative flex items-center justify-center gap-2 w-12 h-12 sm:w-auto sm:h-auto sm:px-4 sm:py-2.5 bg-emerald-800 hover:bg-emerald-700 text-white rounded-full shadow-lg border-2 border-amber-300/90 transition-all active:scale-95 cursor-pointer"
          title={lang === 'hi' ? 'बोलकर पूछें - एआई सहायक' : 'Ask by Voice - AI Kisan Assistant'}
          aria-label={lang === 'hi' ? 'बोलकर पूछें' : 'Ask by Voice'}
        >
          <span className="hidden sm:inline-flex rounded-full h-2.5 w-2.5 bg-amber-400 shrink-0" />
          <Mic className="w-5 h-5 sm:w-4.5 sm:h-4.5 text-white" />
          <span className="hidden sm:inline font-bold text-sm text-white">
            {lang === 'hi' ? 'बोलकर पूछें' : 'Ask by Voice'}
          </span>
          <span className="hidden md:inline-block text-[10px] font-bold bg-amber-300 text-slate-950 px-2 py-0.5 rounded-full">
            AI Voice
          </span>
        </button>
      </div>

      {/* Role Password Authentication Gateway (Farmer & Buyer Passwords) */}
      <RolePasswordGatewayModal
        isOpen={isPasswordGatewayOpen}
        onClose={() => {
          if (authenticatedRole) {
            setIsPasswordGatewayOpen(false);
          }
        }}
        isDismissible={!!authenticatedRole}
        lang={lang}
        targetRole={gatewayTargetRole}
        onAuthenticate={handleRoleAuthenticated}
      />

      {/* Footer */}
      <Footer lang={lang} />
    </div>
  );
}
