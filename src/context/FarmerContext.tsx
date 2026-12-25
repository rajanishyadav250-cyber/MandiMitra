/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  updateProfile,
  signOut as firebaseSignOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  deleteDoc,
  query,
  where,
  onSnapshot,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, testFirestoreConnection } from '../lib/firebase.ts';
import { FarmerProfile, DispatchRecord, IdVerificationDetails, PreBookingContract, PriceAlert, MarketComparisonRecord } from '../types.ts';
import { farmerStorage } from '../storage/farmerStorage.ts';
import { validateEmailAddress } from '../utils/emailValidation.ts';

interface FarmerContextType {
  farmer: FarmerProfile | null;
  firebaseUser: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isLoadingHistory: boolean;
  dispatches: DispatchRecord[];
  comparisonHistory: MarketComparisonRecord[];
  preBookings: PreBookingContract[];
  priceAlerts: PriceAlert[];
  loginWithGoogle: () => Promise<boolean>;
  loginWithMobile: (phone: string, name: string, village: string, district: string, state: string, gender?: 'male' | 'female', email?: string) => Promise<void>;
  updateFarmerProfile: (updates: Partial<FarmerProfile>) => Promise<void>;
  verifyFarmerId: (details: IdVerificationDetails) => Promise<void>;
  acceptTerms: () => Promise<void>;
  logout: () => Promise<void>;
  saveDispatch: (record: Omit<DispatchRecord, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
  deleteDispatch: (id: string) => Promise<void>;
  saveComparisonHistory: (record: Omit<MarketComparisonRecord, 'id' | 'userId' | 'createdAt'>) => Promise<MarketComparisonRecord>;
  deleteComparisonHistory: (id: string) => Promise<void>;
  updateComparisonNote: (id: string, notes: string) => Promise<void>;
  createPreBooking: (booking: Omit<PreBookingContract, 'id' | 'createdAt' | 'contractTokenHash'>) => Promise<PreBookingContract>;
  redeemPreBooking: (id: string, spotPriceAtArrival?: number) => Promise<void>;
  cancelPreBooking: (id: string) => Promise<void>;
  createPriceAlert: (alert: Omit<PriceAlert, 'id' | 'createdAt'>) => Promise<PriceAlert>;
  togglePriceAlert: (id: string, enabled: boolean) => Promise<void>;
  deletePriceAlert: (id: string) => Promise<void>;
  triggerPushNotification: (title: string, body: string, icon?: string) => Promise<boolean>;
  reloadAllFromStorage: () => Promise<void>;
}

const FarmerContext = createContext<FarmerContextType | undefined>(undefined);

const LOCAL_STORAGE_FARMER_KEY = 'mandimitra_farmer_profile';
const LOCAL_STORAGE_DISPATCHES_KEY = 'mandimitra_farmer_dispatches';
const LOCAL_STORAGE_COMPARISONS_PREFIX = 'mandimitra_farmer_comparisons_';
const LOCAL_STORAGE_PREBOOKINGS_KEY = 'mandimitra_farmer_prebookings';
const LOCAL_STORAGE_PRICE_ALERTS_KEY = 'mandimitra_farmer_price_alerts';

const LEGACY_SEED_IDS = new Set([
  'LOCK-2026-TS842',
  'alert_chilli_peak',
  'alert_tomato_drop',
  'alert_cotton_target',
  'dispatch_seed_1',
  'dispatch_seed_2',
  'dispatch_seed_3',
  'farmer_ramesh',
  'farmer_sunita',
  'farmer_anita',
  'farmer_balwinder',
  'farmer_suresh',
]);

function isLegacySeedRecord(item: { id?: string; userId?: string; mandiName?: string } | null | undefined): boolean {
  if (!item) return true;
  if (item.id && LEGACY_SEED_IDS.has(item.id)) return true;
  if (item.userId && LEGACY_SEED_IDS.has(item.userId)) return true;
  if ((item.mandiName || '').toLowerCase().includes('bareilly')) return true;
  return false;
}

async function syncFarmerProfileToFileStore(profile: FarmerProfile | null) {
  try {
    const existing = await farmerStorage.loadFarmers();
    const prevProfiles = Array.isArray(existing?.profiles)
      ? existing!.profiles.filter((p) => !LEGACY_SEED_IDS.has(p.id))
      : [];
    if (!profile) {
      await farmerStorage.saveFarmers({ activeFarmerId: null, profiles: prevProfiles });
      return;
    }
    const idx = prevProfiles.findIndex((p) => p.id === profile.id);
    const nextProfiles =
      idx >= 0
        ? prevProfiles.map((p, i) => (i === idx ? profile : p))
        : [profile, ...prevProfiles];
    await farmerStorage.saveFarmers({
      activeFarmerId: profile.id,
      profiles: nextProfiles,
    });
  } catch {
    // non-fatal
  }
}

export const FarmerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [farmer, setFarmer] = useState<FarmerProfile | null>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_FARMER_KEY);
      if (!saved) return null;
      const parsed = JSON.parse(saved) as FarmerProfile;
      if (!parsed || LEGACY_SEED_IDS.has(parsed.id) || parsed.district?.toLowerCase() === 'bareilly') {
        localStorage.removeItem(LOCAL_STORAGE_FARMER_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  });
  const [dispatches, setDispatches] = useState<DispatchRecord[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_DISPATCHES_KEY);
      const parsed = saved ? (JSON.parse(saved) as DispatchRecord[]) : [];
      const cleaned = Array.isArray(parsed) ? parsed.filter((d) => !isLegacySeedRecord(d)) : [];
      if (cleaned.length !== parsed.length) {
        localStorage.setItem(LOCAL_STORAGE_DISPATCHES_KEY, JSON.stringify(cleaned));
      }
      return cleaned;
    } catch {
      return [];
    }
  });
  const [comparisonHistory, setComparisonHistory] = useState<MarketComparisonRecord[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);
  const [preBookings, setPreBookings] = useState<PreBookingContract[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_PREBOOKINGS_KEY);
      const parsed = saved ? (JSON.parse(saved) as PreBookingContract[]) : [];
      const cleaned = Array.isArray(parsed) ? parsed.filter((p) => !isLegacySeedRecord(p)) : [];
      if (cleaned.length !== parsed.length) {
        localStorage.setItem(LOCAL_STORAGE_PREBOOKINGS_KEY, JSON.stringify(cleaned));
      }
      return cleaned;
    } catch {
      return [];
    }
  });
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_PRICE_ALERTS_KEY);
      const parsed = saved ? (JSON.parse(saved) as PriceAlert[]) : [];
      const cleaned = Array.isArray(parsed) ? parsed.filter((a) => !isLegacySeedRecord(a)) : [];
      if (cleaned.length !== parsed.length) {
        localStorage.setItem(LOCAL_STORAGE_PRICE_ALERTS_KEY, JSON.stringify(cleaned));
      }
      return cleaned;
    } catch {
      return [];
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const reloadAllFromStorage = async () => {
    try {
      if (auth.currentUser) {
        return;
      }
      const [storedDispatches, storedPreBookings, storedAlerts, storedFarmers] = await Promise.all([
        farmerStorage.loadDispatches(),
        farmerStorage.loadPreBookings(),
        farmerStorage.loadPriceAlerts(),
        farmerStorage.loadFarmers(),
      ]);

      if (auth.currentUser) {
        return;
      }

      const cleanDispatches = storedDispatches.filter((d) => !isLegacySeedRecord(d));
      const cleanPreBookings = storedPreBookings.filter((p) => !isLegacySeedRecord(p));
      const cleanAlerts = storedAlerts.filter((a) => !isLegacySeedRecord(a));

      setDispatches(cleanDispatches);
      localStorage.setItem(LOCAL_STORAGE_DISPATCHES_KEY, JSON.stringify(cleanDispatches));

      setPreBookings(cleanPreBookings);
      localStorage.setItem(LOCAL_STORAGE_PREBOOKINGS_KEY, JSON.stringify(cleanPreBookings));

      setPriceAlerts(cleanAlerts);
      localStorage.setItem(LOCAL_STORAGE_PRICE_ALERTS_KEY, JSON.stringify(cleanAlerts));

      if (storedFarmers?.activeFarmerId && !LEGACY_SEED_IDS.has(storedFarmers.activeFarmerId) && !localStorage.getItem(LOCAL_STORAGE_FARMER_KEY)) {
        const matched = storedFarmers.profiles.find((p) => p.id === storedFarmers.activeFarmerId);
        if (matched) {
          setFarmer(matched);
          localStorage.setItem(LOCAL_STORAGE_FARMER_KEY, JSON.stringify(matched));
        }
      }
    } catch {
      // Ignore storage hydration errors
    }
  };

  // Hydrate persistent IndexedDB & /storage/*.json data on mount
  useEffect(() => {
    reloadAllFromStorage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Initialize and listen to Firebase Auth
  useEffect(() => {
    testFirestoreConnection();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        const fallbackProfile: FarmerProfile = {
          id: user.uid,
          name: (user.displayName || user.email?.split('@')[0] || 'Kisan Mitra').slice(0, 100),
          gender: 'male',
          phone: (user.phoneNumber || '').slice(0, 20),
          email: (user.email || '').slice(0, 100),
          photoUrl: user.photoURL || '/images/farmer_avatar_ramesh_1793445389129.jpg',
          village: 'Nelakondapalli',
          district: 'Khammam',
          state: 'Telangana',
          landSizeAcres: 5.5,
          kisanId: `TS-KHM-${user.uid.slice(0, 6).toUpperCase()}`,
          primaryCrops: ['Chilli (Red / Green)', 'Tomato', 'Paddy (Rice)'],
          hasTractor: true,
          preferredMandi: 'Nelakondapalli AMC Market Yard',
          idVerification: {
            idType: 'pm_kisan',
            idNumber: `PMK-${user.uid.slice(0, 8).toUpperCase()}`,
            holderFullName: (user.displayName || 'Kisan Bandhu').slice(0, 100),
            status: 'unverified',
          },
          termsAccepted: true,
          termsAcceptedDate: new Date().toISOString().slice(0, 10),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        let currentProfile = fallbackProfile;
        try {
          const cached = localStorage.getItem(`${LOCAL_STORAGE_FARMER_KEY}_${user.uid}`);
          if (cached) {
            currentProfile = { ...fallbackProfile, ...JSON.parse(cached) };
          }
        } catch (e) {
          console.warn('Could not read cached user profile', e);
        }

        setFarmer(currentProfile);
        localStorage.setItem(LOCAL_STORAGE_FARMER_KEY, JSON.stringify(currentProfile));
        syncFarmerProfileToFileStore(currentProfile);

        // Non-blocking sync with Firestore
        try {
          const userDocRef = doc(db, 'users', user.uid);
          let docSnap = null;
          try {
            docSnap = await getDoc(userDocRef);
          } catch (err) {
            handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
          }

          if (docSnap && docSnap.exists()) {
            const data = docSnap.data() as FarmerProfile;
            const fullProfile: FarmerProfile = {
              ...currentProfile,
              ...data,
              id: user.uid,
              email: user.email || data.email,
            };
            setFarmer(fullProfile);
            localStorage.setItem(LOCAL_STORAGE_FARMER_KEY, JSON.stringify(fullProfile));
            localStorage.setItem(`${LOCAL_STORAGE_FARMER_KEY}_${user.uid}`, JSON.stringify(fullProfile));
            syncFarmerProfileToFileStore(fullProfile);
          } else {
            try {
              await setDoc(userDocRef, currentProfile, { merge: true });
            } catch (err) {
              handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
            }
          }

          // Fetch cloud dispatches cleanly for signed-in user
          try {
            const dispatchesQuery = query(
              collection(db, 'users', user.uid, 'dispatches'),
              where('userId', '==', user.uid)
            );
            const snap = await getDocs(dispatchesQuery);
            const loaded = snap.docs.map((d) => ({ id: d.id, ...d.data() } as DispatchRecord));
            setDispatches(loaded);
            localStorage.setItem(LOCAL_STORAGE_DISPATCHES_KEY, JSON.stringify(loaded));
            farmerStorage.saveDispatches(loaded);
          } catch (err) {
            console.warn('Could not fetch cloud dispatches, continuing with user-scoped local storage.', err);
          }

          // Fetch cloud preBookings cleanly for signed-in user
          try {
            const pbQuery = query(
              collection(db, 'users', user.uid, 'preBookings'),
              where('userId', '==', user.uid)
            );
            const pbSnap = await getDocs(pbQuery);
            const loadedPb = pbSnap.docs.map((d) => ({ id: d.id, ...d.data() } as PreBookingContract));
            setPreBookings(loadedPb);
            localStorage.setItem(LOCAL_STORAGE_PREBOOKINGS_KEY, JSON.stringify(loadedPb));
            farmerStorage.savePreBookings(loadedPb);
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/preBookings`);
          }

          // Fetch cloud priceAlerts cleanly for signed-in user
          try {
            const paQuery = query(
              collection(db, 'users', user.uid, 'priceAlerts'),
              where('userId', '==', user.uid)
            );
            const paSnap = await getDocs(paQuery);
            const loadedPa = paSnap.docs.map((d) => ({ id: d.id, ...d.data() } as PriceAlert));
            setPriceAlerts(loadedPa);
            localStorage.setItem(LOCAL_STORAGE_PRICE_ALERTS_KEY, JSON.stringify(loadedPa));
            farmerStorage.savePriceAlerts(loadedPa);
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/priceAlerts`);
          }
        } catch (err) {
          console.warn('Firestore cloud sync warning (check online connection):', err);
        }
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Real-time Firestore + per-user localStorage + file storage sync for Past Market Comparisons
  useEffect(() => {
    const activeUid = firebaseUser?.uid || farmer?.id;
    if (!activeUid) {
      setComparisonHistory([]);
      setIsLoadingHistory(false);
      return;
    }

    const storageKey = `${LOCAL_STORAGE_COMPARISONS_PREFIX}${activeUid}`;
    let hasLocalRecords = false;
    try {
      const cached = localStorage.getItem(storageKey);
      if (cached) {
        const parsed = JSON.parse(cached) as MarketComparisonRecord[];
        parsed.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setComparisonHistory(parsed);
        hasLocalRecords = parsed.length > 0;
      } else {
        setComparisonHistory([]);
      }
    } catch {
      setComparisonHistory([]);
    }

    if (!firebaseUser) {
      if (!hasLocalRecords) {
        farmerStorage.loadComparisons().then((records) => {
          const filtered = records.filter((r) => r.userId === activeUid);
          if (filtered.length > 0) {
            filtered.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
            setComparisonHistory(filtered);
            try {
              localStorage.setItem(storageKey, JSON.stringify(filtered));
            } catch {
              // ignore
            }
          }
        });
      }
      setIsLoadingHistory(false);
      return;
    }

    setIsLoadingHistory(true);
    const comparisonsPath = `users/${firebaseUser.uid}/comparisons`;
    const q = query(
      collection(db, 'users', firebaseUser.uid, 'comparisons'),
      where('userId', '==', firebaseUser.uid)
    );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const cloudItems = snapshot.docs.map((d) => ({
          ...(d.data() as MarketComparisonRecord),
          id: d.id,
        }));
        cloudItems.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

        setComparisonHistory((prev) => {
          const cloudIds = new Set(cloudItems.map((c) => c.id));
          const localOnly = prev.filter((item) => item.userId === firebaseUser.uid && !cloudIds.has(item.id));
          const merged = [...cloudItems, ...localOnly].sort((a, b) =>
            (b.createdAt || '').localeCompare(a.createdAt || '')
          );
          try {
            localStorage.setItem(storageKey, JSON.stringify(merged));
          } catch {
            // Ignore quota errors
          }
          farmerStorage.saveComparisons(merged);
          return merged;
        });
        setIsLoadingHistory(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, comparisonsPath);
        setIsLoadingHistory(false);
      }
    );

    return () => unsub();
  }, [firebaseUser?.uid, farmer?.id]);

  const loginWithGoogle = async (): Promise<boolean> => {
    setIsLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const signedInEmail = cred.user?.email || '';
      const emailCheck = validateEmailAddress(signedInEmail);
      if (!emailCheck.valid || cred.user?.emailVerified === false) {
        await firebaseSignOut(auth).catch(() => {});
        throw new Error('Selected Google account does not have a verified valid email ID.');
      }
      return true;
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
        console.warn('Google sign-in popup was closed by user.');
        return false;
      }
      console.warn('Google Sign In warning:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithMobile = async (
    phone: string,
    name: string,
    village: string,
    district: string,
    state: string,
    gender: 'male' | 'female' = 'male',
    email?: string
  ) => {
    const customId = `farmer_${phone.replace(/\D/g, '') || Date.now()}`;
    const emailResult = email ? validateEmailAddress(email) : null;
    const verifiedEmail = emailResult?.valid ? emailResult.normalized.slice(0, 100) : '';
    const newProfile: FarmerProfile = {
      id: customId,
      name: name.trim() || 'Kisan Mitra',
      gender,
      phone: phone.trim(),
      ...(verifiedEmail ? { email: verifiedEmail } : {}),
      village: village.trim() || 'Nelakondapalli',
      district: district.trim() || 'Khammam',
      state: state.trim() || 'Telangana',
      landSizeAcres: 4.5,
      kisanId: `TS-${state.slice(0, 2).toUpperCase()}-${phone.slice(-4) || '9999'}`,
      photoUrl:
        gender === 'female'
          ? '/images/farmer_avatar_sunita_1793627922843.jpg'
          : '/images/farmer_avatar_ramesh_1793445389129.jpg',
      primaryCrops: ['Chilli (Red / Green)', 'Tomato', 'Paddy (Rice)'],
      hasTractor: true,
      preferredMandi: 'Nelakondapalli AMC Market Yard',
      idVerification: {
        idType: 'pm_kisan',
        idNumber: `PMK-${phone.slice(-6)}`,
        holderFullName: name.trim() || 'Kisan Mitra',
        status: 'unverified',
      },
      termsAccepted: true,
      termsAcceptedDate: new Date().toISOString().slice(0, 10),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setFarmer(newProfile);
    localStorage.setItem(LOCAL_STORAGE_FARMER_KEY, JSON.stringify(newProfile));
    syncFarmerProfileToFileStore(newProfile);
  };

  const updateFarmerProfile = async (updates: Partial<FarmerProfile>) => {
    if (!farmer) return;
    const sanitizedUpdates: Partial<FarmerProfile> = {
      ...updates,
      ...(updates.email !== undefined
        ? { email: String(updates.email || '').trim().toLowerCase().slice(0, 100) }
        : {}),
    };
    const updated: FarmerProfile = {
      ...farmer,
      ...sanitizedUpdates,
      updatedAt: new Date().toISOString(),
    };

    setFarmer(updated);
    localStorage.setItem(LOCAL_STORAGE_FARMER_KEY, JSON.stringify(updated));
    if (firebaseUser) {
      localStorage.setItem(`${LOCAL_STORAGE_FARMER_KEY}_${firebaseUser.uid}`, JSON.stringify(updated));
    }
    syncFarmerProfileToFileStore(updated);

    if (firebaseUser) {
      try {
        const nextDisplayName = updates.name ?? firebaseUser.displayName;
        const candidatePhoto = updates.photoUrl;
        const isValidHttpPhoto =
          typeof candidatePhoto === 'string' &&
          (candidatePhoto.startsWith('https://') || candidatePhoto.startsWith('http://')) &&
          candidatePhoto.length <= 1800;

        if (updates.name || isValidHttpPhoto) {
          updateProfile(firebaseUser, {
            displayName: nextDisplayName,
            ...(isValidHttpPhoto ? { photoURL: candidatePhoto } : {}),
          }).catch((err) => console.warn('Could not sync auth profile attributes', err));
        }
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        await setDoc(userDocRef, updated, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    }
  };

  const verifyFarmerId = async (details: IdVerificationDetails) => {
    if (!farmer) return;
    await updateFarmerProfile({
      idVerification: details,
    });
  };

  const acceptTerms = async () => {
    if (!farmer) return;
    await updateFarmerProfile({
      termsAccepted: true,
      termsAcceptedDate: new Date().toISOString().slice(0, 10),
    });
  };

  const logout = async () => {
    try {
      if (firebaseUser) {
        await firebaseSignOut(auth);
      }
    } catch (err) {
      console.warn('Firebase signout warning', err);
    }
    setFarmer(null);
    setFirebaseUser(null);
    setDispatches([]);
    setPreBookings([]);
    setPriceAlerts([]);
    setComparisonHistory([]);
    localStorage.removeItem(LOCAL_STORAGE_FARMER_KEY);
    localStorage.removeItem(LOCAL_STORAGE_DISPATCHES_KEY);
    localStorage.removeItem(LOCAL_STORAGE_PREBOOKINGS_KEY);
    localStorage.removeItem(LOCAL_STORAGE_PRICE_ALERTS_KEY);
    syncFarmerProfileToFileStore(null);
  };

  const saveDispatch = async (record: Omit<DispatchRecord, 'id' | 'userId' | 'createdAt'>) => {
    const userId = (firebaseUser?.uid || farmer?.id || 'guest').slice(0, 128);
    const dispatchId = `dispatch_${Date.now()}`;
    const resolvedQtyKg = Math.max(
      1,
      Number(record.quantityKg) || (Number(record.quantityQtl) ? Number(record.quantityQtl) * 100 : 100)
    );
    const resolvedBestMandi = String(record.bestMandi || record.mandiName || 'Mandi').slice(0, 100);
    const resolvedBestNetReturn = Number(record.bestNetReturn ?? record.netPayout ?? 0) || 0;

    const newRecord: DispatchRecord = {
      ...record,
      id: dispatchId,
      userId,
      cropName: String(record.cropName || 'Crop').slice(0, 100),
      quantityKg: resolvedQtyKg,
      bestMandi: resolvedBestMandi,
      bestNetReturn: resolvedBestNetReturn,
      createdAt: new Date().toISOString(),
    };

    const updatedList = [newRecord, ...dispatches];
    setDispatches(updatedList);
    localStorage.setItem(LOCAL_STORAGE_DISPATCHES_KEY, JSON.stringify(updatedList));
    farmerStorage.saveDispatches(updatedList);

    if (firebaseUser) {
      try {
        const docRef = doc(db, 'users', firebaseUser.uid, 'dispatches', dispatchId);
        await setDoc(docRef, newRecord);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${firebaseUser.uid}/dispatches/${dispatchId}`);
      }
    }
  };

  const deleteDispatch = async (id: string) => {
    const updatedList = dispatches.filter((d) => d.id !== id);
    setDispatches(updatedList);
    localStorage.setItem(LOCAL_STORAGE_DISPATCHES_KEY, JSON.stringify(updatedList));
    farmerStorage.saveDispatches(updatedList);

    if (firebaseUser) {
      try {
        const docRef = doc(db, 'users', firebaseUser.uid, 'dispatches', id);
        await deleteDoc(docRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${firebaseUser.uid}/dispatches/${id}`);
      }
    }
  };

  // Save a full Market Comparison snapshot (Details Entered + Results Obtained)
  const saveComparisonHistory = async (
    record: Omit<MarketComparisonRecord, 'id' | 'userId' | 'createdAt'>
  ): Promise<MarketComparisonRecord> => {
    const activeUid = firebaseUser?.uid || farmer?.id;
    if (!activeUid) {
      throw new Error('Authentication required to save market comparison history');
    }

    const comparisonId = `cmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();

    const sanitizedRecord: MarketComparisonRecord = {
      id: comparisonId,
      userId: activeUid.slice(0, 128),
      cropId: String(record.cropId || 'crop').slice(0, 50),
      cropName: String(record.cropName || 'Crop').slice(0, 100),
      quantityValue: Math.max(0.1, Number(record.quantityValue) || 1),
      weightUnit: record.weightUnit || 'kg',
      totalWeightKg: Math.max(0.1, Number(record.totalWeightKg) || 1),
      isDetailedMode: Boolean(record.isDetailedMode),
      qualityGrade: record.qualityGrade || 'grade_b',
      packagingType: record.packagingType || 'gunny_bags',
      paymentPreference: record.paymentPreference || 'upi_instant',
      lotNumber: String(record.lotNumber || 'LOT-2026').slice(0, 60),
      minPriceThreshold: Math.max(0, Number(record.minPriceThreshold) || 0),
      enteredMarkets: (record.enteredMarkets || []).slice(0, 20).map((m) => ({
        mandiId: String(m.mandiId || 'mandi').slice(0, 100),
        mandiName: String(m.mandiName || 'Mandi').slice(0, 100),
        distanceKm: Number(m.distanceKm) || 0,
        pricePerKg: Number(m.pricePerKg) || 0,
        transportCost: Number(m.transportCost) || 0,
      })),
      bestMandiId: String(record.bestMandiId || 'market1').slice(0, 100),
      bestMandiName: String(record.bestMandiName || 'Mandi').slice(0, 100),
      bestNetReturn: Number(record.bestNetReturn) || 0,
      bestGrossRevenue: Number(record.bestGrossRevenue) || 0,
      bestTransportCost: Number(record.bestTransportCost) || 0,
      bestEffectiveRatePerKg: Number(record.bestEffectiveRatePerKg) || 0,
      profitAdvantageInr: Number(record.profitAdvantageInr) || 0,
      targetPriceMetCount: Number(record.targetPriceMetCount) || 0,
      rankedResults: (record.rankedResults || []).slice(0, 20).map((r, idx) => ({
        rank: Number(r.rank) || idx + 1,
        mandiId: String(r.mandiId || 'mandi').slice(0, 100),
        mandiName: String(r.mandiName || 'Mandi').slice(0, 100),
        distanceKm: Number(r.distanceKm) || 0,
        pricePerKg: Number(r.pricePerKg) || 0,
        grossRevenue: Number(r.grossRevenue) || 0,
        transportCost: Number(r.transportCost) || 0,
        totalDeductions: Number(r.totalDeductions) || 0,
        netReturn: Number(r.netReturn) || 0,
        effectiveRatePerKg: Number(r.effectiveRatePerKg) || 0,
        profitDifferenceVsBest: Number(r.profitDifferenceVsBest) || 0,
        isBest: Boolean(r.isBest),
        reachesTargetPrice: Boolean(r.reachesTargetPrice),
      })),
      createdAt: nowIso,
      ...(record.notes?.trim() ? { notes: record.notes.trim().slice(0, 300) } : {}),
    };

    const storageKey = `${LOCAL_STORAGE_COMPARISONS_PREFIX}${activeUid}`;
    const updatedList = [sanitizedRecord, ...comparisonHistory.filter((c) => c.id !== comparisonId)];
    setComparisonHistory(updatedList);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updatedList));
    } catch {
      // Ignore quota errors
    }
    farmerStorage.saveComparisons(updatedList);

    if (firebaseUser) {
      const path = `users/${firebaseUser.uid}/comparisons/${comparisonId}`;
      try {
        await setDoc(doc(db, 'users', firebaseUser.uid, 'comparisons', comparisonId), sanitizedRecord);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    }

    return sanitizedRecord;
  };

  const deleteComparisonHistory = async (id: string) => {
    const activeUid = firebaseUser?.uid || farmer?.id;
    if (!activeUid) return;

    const storageKey = `${LOCAL_STORAGE_COMPARISONS_PREFIX}${activeUid}`;
    const updatedList = comparisonHistory.filter((c) => c.id !== id);
    setComparisonHistory(updatedList);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updatedList));
    } catch {
      // Ignore
    }
    farmerStorage.saveComparisons(updatedList);

    if (firebaseUser) {
      const path = `users/${firebaseUser.uid}/comparisons/${id}`;
      try {
        await deleteDoc(doc(db, 'users', firebaseUser.uid, 'comparisons', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    }
  };

  const updateComparisonNote = async (id: string, notes: string) => {
    const activeUid = firebaseUser?.uid || farmer?.id;
    if (!activeUid) return;

    const trimmed = notes.trim().slice(0, 300);
    const storageKey = `${LOCAL_STORAGE_COMPARISONS_PREFIX}${activeUid}`;
    const targetRecord = comparisonHistory.find((c) => c.id === id);
    const updatedList = comparisonHistory.map((c) => (c.id === id ? { ...c, notes: trimmed } : c));
    setComparisonHistory(updatedList);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updatedList));
    } catch {
      // Ignore
    }
    farmerStorage.saveComparisons(updatedList);

    if (firebaseUser) {
      const path = `users/${firebaseUser.uid}/comparisons/${id}`;
      const docRef = doc(db, 'users', firebaseUser.uid, 'comparisons', id);
      try {
        await updateDoc(docRef, { notes: trimmed });
      } catch (err: any) {
        if (err?.code === 'not-found' && targetRecord) {
          try {
            await setDoc(docRef, { ...targetRecord, userId: firebaseUser.uid, notes: trimmed });
            return;
          } catch (createErr) {
            handleFirestoreError(createErr, OperationType.CREATE, path);
            return;
          }
        }
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
  };

  // Pre-Booking / Price Lock Contract management
  const createPreBooking = async (
    booking: Omit<PreBookingContract, 'id' | 'createdAt' | 'contractTokenHash'>
  ): Promise<PreBookingContract> => {
    const id = `LOCK-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const contractTokenHash =
      '0x' + Math.random().toString(16).slice(2, 10).toUpperCase() + Math.random().toString(16).slice(2, 10).toUpperCase();
    const activeUid = (firebaseUser?.uid || booking.userId || farmer?.id || 'guest').slice(0, 128);
    const newContract: PreBookingContract = {
      ...booking,
      userId: activeUid,
      cropName: String(booking.cropName || 'Crop').slice(0, 100),
      mandiName: String(booking.mandiName || 'Mandi').slice(0, 100),
      id,
      contractTokenHash,
      createdAt: new Date().toISOString(),
    };

    const updated = [newContract, ...preBookings];
    setPreBookings(updated);
    localStorage.setItem(LOCAL_STORAGE_PREBOOKINGS_KEY, JSON.stringify(updated));
    farmerStorage.savePreBookings(updated);

    if (firebaseUser) {
      try {
        const docRef = doc(db, 'users', firebaseUser.uid, 'preBookings', id);
        await setDoc(docRef, newContract);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${firebaseUser.uid}/preBookings/${id}`);
      }
    }

    triggerPushNotification(
      '🔒 फसल अग्रिम मूल्य लॉक संपन्न! (Price Locked)',
      `${booking.cropName} के ${booking.quantityQuintals} क्विंटल का भाव ₹${booking.lockedPricePerKg}/kg पर सुरक्षित कर लिया गया है। मंडी भाव घटने पर भी यही मूल्य मिलेगा!`
    );

    return newContract;
  };

  const redeemPreBooking = async (id: string, spotPriceAtArrival?: number) => {
    const target = preBookings.find((p) => p.id === id);
    if (!target) return;

    const actualSpot = spotPriceAtArrival ?? Math.max(target.lockedPricePerKg - 3.5, 10);
    const savedAmount = Math.max(0, Math.round((target.lockedPricePerKg - actualSpot) * target.quantityKg));

    const updatedContract: PreBookingContract = {
      ...target,
      status: 'redeemed',
      redeemedAt: new Date().toISOString(),
      spotPriceAtArrival: actualSpot,
      savedMoneyInr: savedAmount,
    };

    const updatedList = preBookings.map((p) => (p.id === id ? updatedContract : p));
    setPreBookings(updatedList);
    localStorage.setItem(LOCAL_STORAGE_PREBOOKINGS_KEY, JSON.stringify(updatedList));
    farmerStorage.savePreBookings(updatedList);

    if (firebaseUser) {
      try {
        const docRef = doc(db, 'users', firebaseUser.uid, 'preBookings', id);
        await setDoc(docRef, { ...updatedContract, userId: firebaseUser.uid }, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}/preBookings/${id}`);
      }
    }

    await saveDispatch({
      mandiId: target.mandiId,
      mandiName: target.mandiName,
      cropId: target.cropId,
      cropName: `${target.cropName} (Price Locked @ ₹${target.lockedPricePerKg}/kg)`.slice(0, 100),
      quantityKg: target.quantityKg,
      quantityQtl: target.quantityQuintals,
      pricePerQtl: target.lockedPricePerQuintal,
      grossTotal: target.guaranteedGrossTotal,
      netPayout: target.guaranteedGrossTotal,
      bestMandi: target.mandiName,
      bestNetReturn: target.guaranteedGrossTotal,
      buyerName: target.buyerName,
      notes: `Pre-Booking Contract ${target.id} successfully redeemed. Downside protection saved ₹${savedAmount.toLocaleString('en-IN')}.`,
    });
  };

  const cancelPreBooking = async (id: string) => {
    const target = preBookings.find((p) => p.id === id);
    const updated = preBookings.map((p) => (p.id === id ? { ...p, status: 'cancelled' as const } : p));
    setPreBookings(updated);
    localStorage.setItem(LOCAL_STORAGE_PREBOOKINGS_KEY, JSON.stringify(updated));
    farmerStorage.savePreBookings(updated);

    if (firebaseUser && target) {
      try {
        const docRef = doc(db, 'users', firebaseUser.uid, 'preBookings', id);
        await setDoc(docRef, { ...target, userId: firebaseUser.uid, status: 'cancelled' }, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}/preBookings/${id}`);
      }
    }
  };

  // Price alert push management
  const createPriceAlert = async (alert: Omit<PriceAlert, 'id' | 'createdAt'>): Promise<PriceAlert> => {
    const id = `alert_${Date.now()}`;
    const activeUid = (firebaseUser?.uid || alert.userId || farmer?.id || 'guest').slice(0, 128);
    const newAlert: PriceAlert = {
      ...alert,
      userId: activeUid,
      cropName: String(alert.cropName || 'Crop').slice(0, 100),
      id,
      createdAt: new Date().toISOString(),
    };
    const updated = [newAlert, ...priceAlerts];
    setPriceAlerts(updated);
    localStorage.setItem(LOCAL_STORAGE_PRICE_ALERTS_KEY, JSON.stringify(updated));
    farmerStorage.savePriceAlerts(updated);

    if (firebaseUser) {
      try {
        const docRef = doc(db, 'users', firebaseUser.uid, 'priceAlerts', id);
        await setDoc(docRef, newAlert);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${firebaseUser.uid}/priceAlerts/${id}`);
      }
    }

    if (alert.pushEnabled) {
      triggerPushNotification(
        '🔔 Price Alert Created / भाव अलर्ट सेट',
        `MandiMitra will notify you when ${alert.cropName} price goes ${alert.condition === 'above' ? 'above' : 'below'} ₹${alert.targetPricePerKg}/kg.`
      );
    }
    return newAlert;
  };

  const togglePriceAlert = async (id: string, enabled: boolean) => {
    const target = priceAlerts.find((a) => a.id === id);
    const updated = priceAlerts.map((a) => (a.id === id ? { ...a, enabled } : a));
    setPriceAlerts(updated);
    localStorage.setItem(LOCAL_STORAGE_PRICE_ALERTS_KEY, JSON.stringify(updated));
    farmerStorage.savePriceAlerts(updated);

    if (firebaseUser && target) {
      try {
        const docRef = doc(db, 'users', firebaseUser.uid, 'priceAlerts', id);
        await setDoc(docRef, { ...target, userId: firebaseUser.uid, enabled }, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}/priceAlerts/${id}`);
      }
    }
  };

  const deletePriceAlert = async (id: string) => {
    const updated = priceAlerts.filter((a) => a.id !== id);
    setPriceAlerts(updated);
    localStorage.setItem(LOCAL_STORAGE_PRICE_ALERTS_KEY, JSON.stringify(updated));
    farmerStorage.savePriceAlerts(updated);

    if (firebaseUser) {
      try {
        const docRef = doc(db, 'users', firebaseUser.uid, 'priceAlerts', id);
        await deleteDoc(docRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${firebaseUser.uid}/priceAlerts/${id}`);
      }
    }
  };

  const triggerPushNotification = async (
    title: string,
    body: string,
    icon: string = '/pwa-192x192.svg'
  ): Promise<boolean> => {
    if (typeof window === 'undefined') return false;

    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        try {
          new Notification(title, {
            body,
            icon,
            badge: icon,
          });
          return true;
        } catch (e) {
          console.warn('Could not trigger notification', e);
          return false;
        }
      } else if (Notification.permission !== 'denied') {
        try {
          const perm = await Notification.requestPermission();
          if (perm === 'granted') {
            new Notification(title, { body, icon });
            return true;
          }
        } catch {
          return false;
        }
      }
    }
    return false;
  };

  const isAuthenticated = Boolean(firebaseUser || farmer);

  return (
    <FarmerContext.Provider
      value={{
        farmer,
        firebaseUser,
        isAuthenticated,
        isLoading,
        isLoadingHistory,
        dispatches,
        comparisonHistory,
        preBookings,
        priceAlerts,
        loginWithGoogle,
        loginWithMobile,
        updateFarmerProfile,
        verifyFarmerId,
        acceptTerms,
        logout,
        saveDispatch,
        deleteDispatch,
        saveComparisonHistory,
        deleteComparisonHistory,
        updateComparisonNote,
        createPreBooking,
        redeemPreBooking,
        cancelPreBooking,
        createPriceAlert,
        togglePriceAlert,
        deletePriceAlert,
        triggerPushNotification,
        reloadAllFromStorage,
      }}
    >
      {children}
    </FarmerContext.Provider>
  );
};

export const useFarmer = () => {
  const context = useContext(FarmerContext);
  if (!context) {
    throw new Error('useFarmer must be used within a FarmerProvider');
  }
  return context;
};
