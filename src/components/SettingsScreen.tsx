/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { useFarmer } from '../context/FarmerContext.tsx';
import { SupportedLanguage, AppSettings, AppPermissionsState } from '../types.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import { appDataStorage } from '../storage/appDataStorage.ts';
import {
  Settings,
  Camera,
  MapPin,
  Bell,
  Globe,
  Sun,
  Moon,
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  LogOut,
  User,
  RefreshCw,
  FileDown,
  Upload,
  Database,
  Scale,
  FileText,
  BadgeCheck,
  Award,
  MessageCircle,
  Lock,
  Sprout,
  Building2,
  Key,
  Mic,
} from 'lucide-react';

interface SettingsScreenProps {
  lang: SupportedLanguage;
  onLanguageChange: (newLang: SupportedLanguage) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  appSettings: AppSettings;
  onUpdateAppSettings: (newSettings: Partial<AppSettings>) => void;
  permissions: AppPermissionsState;
  onRequestCamera: () => void;
  onRequestMicrophone?: () => Promise<any> | void;
  onRequestLocation: () => void;
  onRequestNotification: () => void;
  onOpenLoginModal: () => void;
  onOpenIdVerification: () => void;
  onOpenTerms: () => void;
  onOpenWhatsAppShare: () => void;
  onOpenPriceAlerts?: () => void;
  onOpenPreBooking?: () => void;
  onOpenProfile?: () => void;
  onLockApp?: () => void;
  onOpenRolePasswordGateway?: (targetRole?: 'farmer' | 'buyer') => void;
  onDataRestored?: () => Promise<void> | void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  lang,
  onLanguageChange,
  isDark,
  onToggleTheme,
  appSettings,
  onUpdateAppSettings,
  permissions,
  onRequestCamera,
  onRequestMicrophone,
  onRequestLocation,
  onRequestNotification,
  onOpenLoginModal,
  onOpenIdVerification,
  onOpenTerms,
  onOpenWhatsAppShare,
  onOpenPriceAlerts,
  onOpenPreBooking,
  onOpenProfile,
  onLockApp,
  onOpenRolePasswordGateway,
  onDataRestored,
}) => {
  const t = TRANSLATIONS[lang];
  const {
    farmer,
    logout,
    updateFarmerProfile,
    dispatches,
    comparisonHistory,
    priceAlerts,
    preBookings,
    reloadAllFromStorage,
  } = useFarmer();
  const [notificationMsg, setNotificationMsg] = useState('');
  const [resetFeedback, setResetFeedback] = useState(false);
  const [backupStatus, setBackupStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isBackupBusy, setIsBackupBusy] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  const handleTestNotification = async () => {
    onRequestNotification();
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        try {
          new Notification('MandiMitra Alert', {
            body: 'Mandi rates for Nelakondapalli, Khammam & Warangal have been refreshed!',
            icon: '/pwa-192x192.svg',
          });
          setNotificationMsg('Notification sent successfully!');
          setTimeout(() => setNotificationMsg(''), 4000);
        } catch (e) {
          console.warn('Could not show notification', e);
        }
      }
    }
  };

  const handleResetCache = async () => {
    localStorage.removeItem('mandimitra_cache_time');
    await handleSyncWithServer();
    setResetFeedback(true);
    setTimeout(() => setResetFeedback(false), 3000);
  };

  const handleExportBackup = async () => {
    setIsBackupBusy(true);
    setBackupStatus(null);
    try {
      const snapshot = await appDataStorage.exportFullBackup();
      const jsonStr = JSON.stringify(snapshot, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `MandiMitra_Backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setBackupStatus({
        type: 'success',
        text:
          lang === 'hi'
            ? '✓ सभी किसान डेटा और बाज़ार रिकॉर्ड JSON फ़ाइल में डाउनलोड हो गए!'
            : '✓ All farmer & market records exported to JSON backup file!',
      });
    } catch {
      setBackupStatus({
        type: 'error',
        text: lang === 'hi' ? 'बैकअप निर्यात करने में त्रुटि हुई।' : 'Could not export backup snapshot.',
      });
    } finally {
      setIsBackupBusy(false);
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsBackupBusy(true);
    setBackupStatus(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await appDataStorage.importFullBackup(parsed);
      await reloadAllFromStorage();
      await onDataRestored?.();
      setBackupStatus({
        type: 'success',
        text:
          lang === 'hi'
            ? '✓ बैकअप फ़ाइल सफलतापूर्वक बहाल (Restore) कर दी गई!'
            : '✓ Backup file restored and synced across all storage files!',
      });
    } catch {
      setBackupStatus({
        type: 'error',
        text:
          lang === 'hi'
            ? 'अमान्य JSON बैकअप फ़ाइल। कृपया सही MandiMitra बैकअप चुनें।'
            : 'Invalid JSON backup file. Please choose a valid MandiMitra backup.',
      });
    } finally {
      setIsBackupBusy(false);
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    }
  };

  const handleSyncWithServer = async () => {
    setIsBackupBusy(true);
    setBackupStatus(null);
    try {
      await reloadAllFromStorage();
      await onDataRestored?.();
      setBackupStatus({
        type: 'success',
        text:
          lang === 'hi'
            ? '✓ सर्वर स्टोरेज फ़ाइलों से ताज़ा डेटा सिंक हो गया।'
            : '✓ Synced latest records with server JSON storage files.',
      });
    } catch {
      setBackupStatus({
        type: 'error',
        text: lang === 'hi' ? 'सिंक करने में समस्या आई।' : 'Failed to sync with server storage.',
      });
    } finally {
      setIsBackupBusy(false);
    }
  };

  const languageOptions: { code: SupportedLanguage; label: string; native: string }[] = [
    { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
    { code: 'en', label: 'English', native: 'English' },
    { code: 'pa', label: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
    { code: 'mr', label: 'Marathi', native: 'मराठी' },
    { code: 'te', label: 'Telugu', native: 'తెలుగు' },
    { code: 'gu', label: 'Gujarati', native: 'ગુજરાતી' },
    { code: 'bn', label: 'Bengali', native: 'বাংলা' },
    { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
    { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
    { code: 'ml', label: 'Malayalam', native: 'മലയാളം' },
    { code: 'or', label: 'Odia', native: 'ଓଡ଼ିଆ' },
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Title */}
      <div className="pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {t.screenSettings}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'hi' ? 'किसान प्रोफ़ाइल, डिवाइस अनुमति केंद्र, और ऐप सेटिंग्स' : 'Farmer profile, device permission center & system preferences'}
            </p>
          </div>
        </div>
      </div>

      {/* 1. Farmer Profile Card */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-2xs">
        {farmer ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src={
                  farmer.photoUrl ||
                  (farmer.gender === 'female'
                    ? '/images/farmer_avatar_sunita_1793627922843.jpg'
                    : '/images/farmer_avatar_ramesh_1793445389129.jpg')
                }
                alt={farmer.name}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-cover border-2 border-emerald-600 shadow-xs"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {farmer.name}
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                    {farmer.gender === 'female' ? (lang === 'hi' ? 'महिला किसान' : 'Female Farmer') : (lang === 'hi' ? 'किसान भाई' : 'Male Farmer')}
                  </span>
                  {farmer.idVerification?.status === 'verified' && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 flex items-center gap-1">
                      <BadgeCheck className="w-3 h-3 text-emerald-600" />
                      <span>{lang === 'hi' ? 'सत्यापित' : 'ID Verified'}</span>
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {farmer.village}, {farmer.district} ({farmer.state})
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300 mt-1">
                  <span>📱 +91 {farmer.phone}</span>
                  {farmer.email && <span>✉️ {farmer.email}</span>}
                  <span>🚜 {farmer.hasTractor ? 'Tractor Owner' : 'Rental'}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {onOpenProfile && (
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-2 text-xs font-bold text-emerald-900 dark:text-emerald-200 bg-emerald-100 dark:bg-emerald-950/80 hover:bg-emerald-200 dark:hover:bg-emerald-900/80 rounded-xl transition-colors cursor-pointer border border-emerald-300 dark:border-emerald-800"
                >
                  <Camera className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>{lang === 'hi' ? 'फ़ोटो व प्रोफ़ाइल बदलें' : 'Update Photo & Profile'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 text-xs font-bold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-xl transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{t.logout}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-400">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {lang === 'hi' ? 'अतिथि किसान (Guest Farmer)' : 'Guest Farmer Mode'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'hi' ? 'अपनी उपज का हिसाब क्लाउड में सहेजने के लिए लॉगिन करें।' : 'Sign in with Google or Mobile OTP to sync your farm bahi-khata'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenLoginModal}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
            >
              <User className="w-4 h-4" />
              <span>{t.farmerLogin}</span>
            </button>
          </div>
        )}
      </div>

      {/* 2. Role Password & Security Gateway Settings */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'hi' ? 'भूमिका पासवर्ड व ऐप सुरक्षा (Role Passwords)' : 'Role Passwords & App Security'}
            </h3>
          </div>
          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
            {lang === 'hi' ? 'पासवर्ड सुरक्षित' : 'Password Protected'}
          </span>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          {lang === 'hi'
            ? 'किसान इंटरफ़ेस और खरीदार इंटरफ़ेस अलग-अलग पासवर्ड से सुरक्षित हैं। कोई भी उपयोगकर्ता बिना सही पासवर्ड के दूसरे इंटरफ़ेस में प्रवेश नहीं कर सकता।'
            : 'Farmer and Buyer interfaces are secured with individual role passwords. Neither party can view or access the other without their designated password/PIN.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Farmer Password Control */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <Sprout className="w-4 h-4 text-emerald-600" />
                <span>{lang === 'hi' ? 'किसान पासवर्ड (Farmer)' : 'Farmer Password'}</span>
              </span>
              <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400">
                {lang === 'hi' ? 'निजी पिन' : 'Custom PIN'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'hi' ? 'मंडी भाव, उपज मूल्य व किसान खाता सुरक्षित रखता है।' : 'Protects crop prices, net returns and kisan bahi-khata.'}
            </p>
            {onOpenRolePasswordGateway && (
              <button
                type="button"
                onClick={() => onOpenRolePasswordGateway('farmer')}
                className="w-full min-h-11 py-2 px-3 rounded-lg bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-900 dark:text-emerald-200 text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Key className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'किसान पासवर्ड बदलें' : 'Change Farmer Password'}</span>
              </button>
            )}
          </div>

          {/* Buyer Password Control */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-indigo-600" />
                <span>{lang === 'hi' ? 'खरीदार पासवर्ड (Buyer)' : 'Buyer Password'}</span>
              </span>
              <span className="text-[11px] font-mono font-bold text-indigo-700 dark:text-indigo-400">
                {lang === 'hi' ? 'निजी पिन' : 'Custom PIN'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'hi' ? 'थोक मांग प्रकाशन व व्यापारी लैंडेड लागत सुरक्षित रखता है।' : 'Protects trader bids, procurement demand & lot calculator.'}
            </p>
            {onOpenRolePasswordGateway && (
              <button
                type="button"
                onClick={() => onOpenRolePasswordGateway('buyer')}
                className="w-full min-h-11 py-2 px-3 rounded-lg bg-indigo-100 hover:bg-indigo-200 dark:bg-indigo-950 dark:hover:bg-indigo-900 text-indigo-900 dark:text-indigo-200 text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Key className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'खरीदार पासवर्ड बदलें' : 'Change Buyer Password'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Lock App Now Button */}
        {onLockApp && (
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={onLockApp}
              className="w-full sm:w-auto min-h-11 justify-center px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 shadow-xs"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'अभी ऐप लॉक करें (Lock App)' : 'Lock App Immediately'}</span>
            </button>
          </div>
        )}
      </div>

      {/* 3. Male & Female Farmer Profile Preferences */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'hi' ? 'किसान प्रोफ़ाइल प्राथमिकता (पुरुष / महिला)' : 'Farmer Gender & Profile Preference'}
            </h3>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {lang === 'hi' ? 'समान कृषि अधिकार' : 'Inclusive Agri Representation'}
          </span>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          {lang === 'hi'
            ? 'अपनी प्रोफ़ाइल के लिए लिंग और अवतार प्राथमिकता चुनें। भारतीय मंडियों में महिला और पुरुष दोनों किसानों को पूर्ण अधिकार प्राप्त हैं।'
            : 'Select your preferred farmer profile orientation and representation. Female and male farmers receive equal APMC weighing, MSP rates, and e-KYC DBT benefits.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Female Farmer Preference */}
          <div
            onClick={() => {
              if (farmer) {
                updateFarmerProfile({
                  gender: 'female',
                  photoUrl: farmer.gender === 'female' ? farmer.photoUrl : '/images/farmer_avatar_sunita_1793627922843.jpg',
                });
              } else {
                onOpenLoginModal();
              }
            }}
            className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-center gap-3.5 ${
              farmer?.gender === 'female'
                ? 'border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/40 shadow-xs'
                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50/40 dark:bg-slate-900/60'
            }`}
          >
            <img
              src="/images/farmer_avatar_sunita_1793627922843.jpg"
              alt="Female Farmer"
              referrerPolicy="no-referrer"
              className="w-13 h-13 rounded-full object-cover border-2 border-emerald-500 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <strong className="text-xs font-bold text-slate-900 dark:text-white">
                  {lang === 'hi' ? 'महिला किसान (Female Farmer)' : 'Female Farmer Profile'}
                </strong>
                {farmer?.gender === 'female' && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                    {lang === 'hi' ? 'सक्रिय' : 'Active'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {farmer
                  ? (lang === 'hi' ? 'महिला किसान श्रेणी चुनें (PM-KISAN / e-KYC)' : 'Switch profile preference to Female Farmer')
                  : (lang === 'hi' ? 'चुनने के लिए लॉगिन करें' : 'Sign in to customize profile preference')}
              </p>
            </div>
          </div>

          {/* Male Farmer Preference */}
          <div
            onClick={() => {
              if (farmer) {
                updateFarmerProfile({
                  gender: 'male',
                  photoUrl: farmer.gender === 'male' ? farmer.photoUrl : '/images/farmer_avatar_ramesh_1793445389129.jpg',
                });
              } else {
                onOpenLoginModal();
              }
            }}
            className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-center gap-3.5 ${
              farmer?.gender === 'male'
                ? 'border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/40 shadow-xs'
                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50/40 dark:bg-slate-900/60'
            }`}
          >
            <img
              src="/images/farmer_avatar_ramesh_1793445389129.jpg"
              alt="Male Farmer"
              referrerPolicy="no-referrer"
              className="w-13 h-13 rounded-full object-cover border-2 border-emerald-500 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <strong className="text-xs font-bold text-slate-900 dark:text-white">
                  {lang === 'hi' ? 'पुरुष किसान (Male Farmer)' : 'Male Farmer Profile'}
                </strong>
                {farmer?.gender === 'male' && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                    {lang === 'hi' ? 'सक्रिय' : 'Active'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {farmer
                  ? (lang === 'hi' ? 'पुरुष किसान श्रेणी चुनें (PM-KISAN / e-KYC)' : 'Switch profile preference to Male Farmer')
                  : (lang === 'hi' ? 'चुनने के लिए लॉगिन करें' : 'Sign in to customize profile preference')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Mandatory Farmer ID Verification (Mandatory e-KYC) */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'hi' ? 'अनिवार्य किसान पहचान सत्यापन (Mandatory ID Verification)' : 'Mandatory Farmer ID Verification (e-KYC)'}
            </h3>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
            {lang === 'hi' ? 'अनिवार्य' : 'Mandatory'}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {farmer?.idVerification?.status === 'verified' ? (
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  <BadgeCheck className="w-4 h-4 text-emerald-600" />
                  <span>{lang === 'hi' ? 'ई-केवाईसी सत्यापित (e-KYC Verified)' : 'Mandatory e-KYC Verified'}</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>{lang === 'hi' ? 'सत्यापन लंबित (Verification Pending)' : 'Action Required: e-KYC Pending'}</span>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300">
              {farmer?.idVerification?.status === 'verified'
                ? `${lang === 'hi' ? 'दस्तावेज़' : 'Document'}: ${farmer.idVerification.idType.toUpperCase()} · ${farmer.idVerification.idNumber} (${farmer.idVerification.holderFullName})`
                : lang === 'hi'
                ? 'मंडी प्रवेश गेट पास, सीधा बैंक अंतरण और सरकारी एमएसपी भुगतान के लिए आधार कार्ड या पीएम-किसान आईडी सत्यापित करें।'
                : 'Mandatory for APMC gate priority entry, direct DBT account settlement, and MSP purchase slips.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenIdVerification}
            className={`w-full sm:w-auto min-h-11 px-4 py-2.5 rounded-xl text-xs font-bold shadow-2xs transition-all cursor-pointer shrink-0 flex items-center justify-center gap-2 ${
              farmer?.idVerification?.status === 'verified'
                ? 'bg-emerald-100 dark:bg-emerald-950/80 hover:bg-emerald-200 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700'
                : 'bg-emerald-800 hover:bg-emerald-900 text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {farmer?.idVerification?.status === 'verified'
                ? (lang === 'hi' ? 'सत्यापन विवरण देखें' : 'View Digital Certificate')
                : (lang === 'hi' ? 'आईडी सत्यापित करें (Mandatory)' : 'Verify ID Now')}
            </span>
          </button>
        </div>
      </div>

      {/* 2. Device Permissions Center (Camera, GPS, Notifications) */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t.permissionCenter}
            </h3>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {lang === 'hi' ? 'कैमरा, माइक, जीपीएस और सूचनाएं' : 'Hardware & Sensor Access'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Microphone Permission */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/60 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 flex items-center justify-center">
                    <Mic className="w-4 h-4" />
                  </div>
                  <strong className="text-xs font-bold text-slate-900 dark:text-white">
                    {lang === 'hi' ? 'माइक्रोफ़ोन अनुमति' : 'Microphone Access'}
                  </strong>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    permissions.microphone === 'granted'
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                      : permissions.microphone === 'denied'
                      ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300'
                      : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {permissions.microphone.toUpperCase()}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
                {lang === 'hi'
                  ? 'बोलकर मंडी भाव, लक्ष्य मूल्य और किसान साथी AI से बात करने के लिए माइक की अनुमति दें।'
                  : 'Required to speak to Kisan Mitra AI Voice Assistant in your language.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onRequestMicrophone?.()}
              className="w-full min-h-11 py-2 px-3 rounded-lg bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>
                {permissions.microphone === 'granted'
                  ? (lang === 'hi' ? 'माइक चालू है' : 'Mic Enabled')
                  : (lang === 'hi' ? 'माइक अनुमति दें' : 'Allow Microphone')}
              </span>
            </button>
          </div>

          {/* Camera Permission */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/60 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center">
                    <Camera className="w-4 h-4" />
                  </div>
                  <strong className="text-xs font-bold text-slate-900 dark:text-white">
                    {t.cameraAccess}
                  </strong>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    permissions.camera === 'granted'
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                      : permissions.camera === 'denied'
                      ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300'
                      : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {permissions.camera.toUpperCase()}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
                {t.cameraDesc}
              </p>
            </div>

            <button
              type="button"
              onClick={onRequestCamera}
              className="w-full min-h-11 py-2 px-3 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{t.openCamera}</span>
            </button>
          </div>

          {/* GPS Location Permission */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/60 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 flex items-center justify-center">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <strong className="text-xs font-bold text-slate-900 dark:text-white">
                    {t.locationAccess}
                  </strong>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    permissions.location === 'granted'
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                      : permissions.location === 'denied'
                      ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300'
                      : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {permissions.location.toUpperCase()}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
                {t.locationDesc}
              </p>
            </div>

            <button
              type="button"
              onClick={onRequestLocation}
              className="w-full min-h-11 py-2 px-3 rounded-lg bg-blue-800 hover:bg-blue-900 text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'जीपीएस स्थान जांचें' : 'Get Live GPS'}</span>
            </button>
          </div>

          {/* Push Notification Permission */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/60 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 flex items-center justify-center">
                    <Bell className="w-4 h-4" />
                  </div>
                  <strong className="text-xs font-bold text-slate-900 dark:text-white">
                    {t.notificationAccess}
                  </strong>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    permissions.notifications === 'granted'
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                      : permissions.notifications === 'denied'
                      ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300'
                      : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {permissions.notifications.toUpperCase()}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
                {t.notificationDesc}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleTestNotification}
                className="min-h-11 py-2 px-2 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'सूचना जांचें' : 'Test Alert'}</span>
              </button>
              {onOpenPriceAlerts && (
                <button
                  type="button"
                  onClick={onOpenPriceAlerts}
                  className="min-h-11 py-2 px-2 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Bell className="w-3.5 h-3.5 text-amber-300" />
                  <span>{lang === 'hi' ? 'भाव अलर्ट सेट करें' : 'Set Alerts'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {notificationMsg && (
          <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{notificationMsg}</span>
          </div>
        )}
      </div>

      {/* NEW: Pre-Booking & Price Lock Section in Settings */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'hi' ? 'फसल प्री-बुकिंग एवं भाव लॉक अनुबंध' : 'Crop Pre-Booking & Price Lock Contracts'}
            </h3>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800">
            {lang === 'hi' ? 'भाव सुरक्षा गारंटी' : 'Price Protection'}
          </span>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          {lang === 'hi'
            ? 'शाम की भारी आवक या अचानक मंडी में भाव गिरने से पहले अपनी फसल को आज के ऊंचे रेट पर लॉक करें। मंडी गेट पर टोकन प्रस्तुत कर शत-प्रतिशत गारंटीड भुगतान प्राप्त करें।'
            : 'Lock in guaranteed minimum APMC auction rates before market slumps or arrival gluts. Present digital contract token at gate for priority weighing & guaranteed buyer payout.'}
        </p>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/60">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                {lang === 'hi' ? 'सक्रिय प्री-बुकिंग अनुबंध:' : 'Active Price Lock Contracts:'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                {preBookings ? preBookings.filter((b) => b.status === 'active').length : 0} {lang === 'hi' ? 'अनुबंध' : 'Active'}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              {preBookings && preBookings.length > 0
                ? `${preBookings.length} total contracts logged · Instant QR gate token included`
                : (lang === 'hi' ? 'कोई सक्रिय अनुबंध नहीं है · नए भाव लॉक करें' : 'No active locks · Lock your crop rate now')}
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {onOpenPreBooking && (
              <button
                type="button"
                onClick={onOpenPreBooking}
                className="w-full sm:w-auto min-h-11 justify-center py-2 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-slate-950" />
                <span>{lang === 'hi' ? 'प्री-बुकिंग प्रबंधित करें' : 'Manage Price Locks'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. App Preferences & Regional Languages */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-5">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-700">
          {lang === 'hi' ? 'ऐप प्राथमिकताएं और क्षेत्रीय भाषाएं' : 'Preferences & Regional Languages'}
        </h3>

        {/* 11 Languages Grid */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
            <Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{t.language} (11 Regional Indian Languages)</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {languageOptions.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => onLanguageChange(item.code)}
                className={`min-h-11 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  lang === item.code
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 shadow-xs'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div
                  className={`text-xs font-bold ${
                    lang === item.code
                      ? 'text-emerald-950 dark:text-emerald-200'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {item.native}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">{item.label}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Theme & Weight Units */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {/* Theme Mode */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/60">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              {lang === 'hi' ? 'रंग थीम (Color Theme)' : 'Display Theme'}
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => isDark && onToggleTheme()}
                className={`flex-1 min-h-11 py-2 px-3 rounded-lg border flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer ${
                  !isDark
                    ? 'bg-white border-amber-500 text-amber-900 shadow-xs'
                    : 'bg-transparent border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Sun className="w-4 h-4 text-amber-500" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => !isDark && onToggleTheme()}
                className={`flex-1 min-h-11 py-2 px-3 rounded-lg border flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer ${
                  isDark
                    ? 'bg-slate-800 border-indigo-400 text-indigo-200 shadow-xs'
                    : 'bg-transparent border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Moon className="w-4 h-4 text-indigo-400" />
                <span>Dark</span>
              </button>
            </div>
          </div>

          {/* Default Weight Unit */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/60">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              <Scale className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>{lang === 'hi' ? 'मानक वज़न इकाई' : 'Default Weight Unit'}</span>
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { id: 'quintal', label: t.quintal },
                { id: 'kg', label: 'Kg' },
                { id: 'ton', label: 'Ton' },
                { id: 'bag', label: 'Bag' },
              ].map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onUpdateAppSettings({ defaultWeightUnit: u.id as any })}
                  className={`min-h-10 py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                    appSettings.defaultWeightUnit === u.id
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Simple Farmer Math Info + Sound Effects Toggle */}
        <div className="space-y-3 pt-2">
          <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/30 text-xs">
            <strong className="font-bold text-emerald-900 dark:text-emerald-200 block">
              {lang === 'hi' ? '✓ सरल किसान हिसाब चालू है' : '✓ Simple Farmer Calculation Active'}
            </strong>
            <span className="text-[11px] text-emerald-800 dark:text-emerald-300">
              {lang === 'hi'
                ? 'सीधा सूत्र: फसल कीमत (वजन × भाव) − गाड़ी किराया = हाथ में शुद्ध पैसा।'
                : 'Simple formula: Crop Value (Weight × Rate) − Transport Fare = Cash in Hand.'}
            </span>
          </div>

          <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/40 dark:bg-slate-900/60 cursor-pointer">
            <div>
              <strong className="text-xs font-bold text-slate-900 dark:text-white">
                {lang === 'hi' ? 'ऑडियो और कंपन संकेत (Sound & Haptics)' : 'Sound Effects & Haptic Cues'}
              </strong>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'hi' ? 'गणना और रसीद सुरक्षित करने पर ध्वनि संकेत' : 'Audio confirmation on payout calculations'}
              </p>
            </div>
            <input
              type="checkbox"
              checked={appSettings.soundEffects}
              onChange={(e) => onUpdateAppSettings({ soundEffects: e.target.checked })}
              className="w-5 h-5 text-emerald-800 rounded focus:ring-emerald-500 cursor-pointer shrink-0"
            />
          </label>
        </div>

        {/* Live Server Sync */}
        <div className="pt-2 flex items-center justify-between">
          <button
            type="button"
            onClick={handleResetCache}
            className="inline-flex items-center gap-1.5 min-h-11 px-2 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'लाइव मंडी डेटा रीफ्रेश करें' : 'Refresh Live Online Data'}</span>
          </button>
          {resetFeedback && (
            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold">
              ✓ Synced!
            </span>
          )}
        </div>
      </div>

      {/* Data Storage & JSON Backup Card */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'hi' ? 'किसान डेटा संग्रहण व बैकअप फ़ाइलें' : 'Data Storage Files & JSON Backup'}
            </h3>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
            {lang === 'hi' ? 'लाइव सर्वर + क्लाउड सिंक' : 'Online Server + Cloud Synced'}
          </span>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          {lang === 'hi'
            ? 'आपका प्रोफ़ाइल, बही-खाता, पिछली तुलनाएं, प्री-बुकिंग, भाव अलर्ट और बैंक रिकॉर्ड ऑनलाइन सर्वर व क्लाउड स्टोरेज में सुरक्षित हैं।'
            : 'All farmer profiles, Bahi-Khata receipts, comparison history, contracts, alerts, and market settings are synced live with the online server.'}
        </p>

        {/* Live Record Counts */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
              {lang === 'hi' ? 'बही-खाता रसीदें' : 'Saved Sales'}
            </span>
            <strong className="text-base font-black text-slate-900 dark:text-white tabular-nums">
              {dispatches.length}
            </strong>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
              {lang === 'hi' ? 'तुलना इतिहास' : 'Comparisons'}
            </span>
            <strong className="text-base font-black text-slate-900 dark:text-white tabular-nums">
              {comparisonHistory.length}
            </strong>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
              {lang === 'hi' ? 'भाव लॉक अनुबंध' : 'Price Locks'}
            </span>
            <strong className="text-base font-black text-slate-900 dark:text-white tabular-nums">
              {preBookings.length}
            </strong>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
              {lang === 'hi' ? 'भाव अलर्ट' : 'Price Alerts'}
            </span>
            <strong className="text-base font-black text-slate-900 dark:text-white tabular-nums">
              {priceAlerts.length}
            </strong>
          </div>
        </div>

        {/* Backup Actions */}
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportBackup}
            disabled={isBackupBusy}
            className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <FileDown className="w-4 h-4" />
            <span>{lang === 'hi' ? 'सभी डेटा निर्यात (.json)' : 'Export All Data (.json)'}</span>
          </button>

          <input
            ref={restoreInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportBackup}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            disabled={isBackupBusy}
            className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-800 dark:text-white border border-slate-300 dark:border-slate-600 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />
            <span>{lang === 'hi' ? 'बैकअप आयात (.json)' : 'Import Backup (.json)'}</span>
          </button>

          <button
            type="button"
            onClick={handleSyncWithServer}
            disabled={isBackupBusy}
            className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isBackupBusy ? 'animate-spin' : ''}`} />
            <span>{lang === 'hi' ? 'सर्वर से सिंक करें' : 'Sync with Server'}</span>
          </button>
        </div>

        {backupStatus && (
          <div
            className={`p-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 ${
              backupStatus.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
            }`}
          >
            <span>{backupStatus.text}</span>
            <button type="button" onClick={() => setBackupStatus(null)} className="font-bold cursor-pointer min-h-10 min-w-10 flex items-center justify-center shrink-0">
              ✕
            </button>
          </div>
        )}
      </div>

      {/* 4. Agricultural Fair Trade Terms & Conditions */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'hi' ? 'कृषि व्यापार नियम एवं शर्तें (Terms & Conditions)' : 'Agricultural Fair Trade Terms & Conditions'}
            </h3>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
            {farmer?.termsAccepted ? (lang === 'hi' ? 'स्वीकृत' : 'Accepted') : (lang === 'hi' ? 'समीक्षा करें' : 'Review')}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3.5 rounded-xl bg-slate-50/60 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700">
          <div>
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {lang === 'hi' ? 'एपीएमसी मंडी दिशानिर्देश एवं किसान भुगतान सुरक्षा' : 'APMC Mandi Guidelines & Farmer Payment Protection'}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {farmer?.termsAccepted
                ? `${lang === 'hi' ? 'शर्तें स्वीकार की गईं' : 'Accepted on'}: ${farmer.termsAcceptedDate || '2026-11-02'} · e-NAM & APMC Fair Trade Protection Active`
                : lang === 'hi'
                ? 'वजन छंटाई नियम, आढ़तिया कमीशन सीमा और भुगतान सुरक्षा नियम पढ़ें।'
                : 'Read weighment shrinkage standards, commission caps, and DBT direct payout guidelines.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenTerms}
            className="w-full sm:w-auto min-h-11 px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-emerald-800 hover:text-white dark:hover:bg-emerald-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer shrink-0 flex items-center justify-center gap-1.5"
          >
            <FileText className="w-4 h-4" />
            <span>{lang === 'hi' ? 'नियम और शर्तें देखें' : 'View Terms'}</span>
          </button>
        </div>
      </div>

      {/* 5. Share App & Website on WhatsApp */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-[#25D366] text-white flex items-center justify-center shadow-xs">
              <MessageCircle className="w-3.5 h-3.5 fill-white" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'hi' ? 'व्हाट्सएप पर ऐप एवं वेबसाइट शेयर करें' : 'Share App & Website on WhatsApp'}
            </h3>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
            WhatsApp
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3.5 rounded-xl bg-emerald-50/50 dark:bg-slate-900/60 border border-emerald-200/60 dark:border-slate-700">
          <div>
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {lang === 'hi' ? 'साथी किसान भाइयों व व्यापारी समूहों को जोड़ें' : 'Share live APMC Mandi rates with fellow farmers & traders'}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {lang === 'hi'
                ? 'सीधे 1-क्लिक में अपने व्हाट्सएप ग्रुप, किसान संघ या परिवार को मंडिमित्र लिंक और ताज़ा भाव भेजें।'
                : '1-click send web link, net in-hand profit breakdowns, and digital kisan slips directly on WhatsApp.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenWhatsAppShare}
            className="w-full sm:w-auto min-h-11 px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-black transition-all cursor-pointer shrink-0 flex items-center justify-center gap-2 shadow-xs"
          >
            <MessageCircle className="w-4 h-4 fill-white" />
            <span>{lang === 'hi' ? 'व्हाट्सएप पर भेजें' : 'Share on WhatsApp'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
