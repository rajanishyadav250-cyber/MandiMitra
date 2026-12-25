/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useFarmer } from '../context/FarmerContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { ActiveScreen, SupportedLanguage, FarmerGender } from '../types.ts';
import { TRANSLATIONS, LANGUAGE_OPTIONS } from '../data/translations.ts';
import { AVATAR_OPTIONS } from '../data/demoFarmers.ts';
import {
  Home,
  Sprout,
  Compass,
  ArrowRightLeft,
  BookOpen,
  Settings,
  ShieldCheck,
  ShieldAlert,
  FileText,
  Globe,
  Sun,
  Moon,
  LogOut,
  User,
  X,
  ChevronRight,
  Award,
  CheckCircle2,
  MessageCircle,
  Bell,
  Lock,
  Camera,
  History,
} from 'lucide-react';

interface SideSettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeScreen: ActiveScreen;
  onSelectScreen: (screen: ActiveScreen) => void;
  lang: SupportedLanguage;
  onChangeLang: (newLang: SupportedLanguage) => void;
  onOpenIdVerification: () => void;
  onOpenTerms: () => void;
  onOpenLogin: () => void;
  onOpenWhatsAppShare: () => void;
  onOpenPriceAlerts?: () => void;
  onOpenPreBooking?: () => void;
  onOpenProfile?: () => void;
  onOpenVoiceAssistant?: () => void;
  userRole?: 'farmer' | 'buyer';
  onToggleUserRole?: () => void;
}

export const SideSettingsDrawer: React.FC<SideSettingsDrawerProps> = ({
  isOpen,
  onClose,
  activeScreen,
  onSelectScreen,
  lang,
  onChangeLang,
  onOpenIdVerification,
  onOpenTerms,
  onOpenLogin,
  onOpenWhatsAppShare,
  onOpenPriceAlerts,
  onOpenPreBooking,
  onOpenProfile,
  onOpenVoiceAssistant,
  userRole = 'farmer',
  onToggleUserRole,
}) => {
  const { farmer, logout, updateFarmerProfile, priceAlerts, preBookings } = useFarmer();
  const { theme, toggleTheme } = useTheme();
  const t = TRANSLATIONS[lang];

  if (!isOpen) return null;

  const isVerified = farmer?.idVerification?.status === 'verified';

  const navItems: { id: ActiveScreen; label: string; sub: string; icon: React.FC<{ className?: string }> }[] = [
    {
      id: 'markets',
      label: lang === 'hi' ? '१. मंडी भाव व शुद्ध लाभ' : '1. Mandi Rates & Profit',
      sub: lang === 'hi' ? 'भाव तुलना, न्यूनतम लक्ष्य व भाड़ा' : 'Rates comparison & dynamic freight',
      icon: Sprout,
    },
    {
      id: 'nearby',
      label: lang === 'hi' ? '२. नज़दीकी एपीएमसी मंडी' : '2. Nearby APMC Mandis',
      sub: lang === 'hi' ? 'जीपीएस से पास की मंडी व मार्ग देखें' : 'Find closest mandis via GPS & maps',
      icon: Compass,
    },
    {
      id: 'history',
      label: lang === 'hi' ? '३. पिछली तुलना इतिहास' : '3. Comparison History',
      sub: lang === 'hi' ? 'दर्ज विवरण व प्राप्त परिणाम देखें' : 'Saved inputs & comparison results',
      icon: History,
    },
    {
      id: 'khata',
      label: lang === 'hi' ? '४. किसान खाता व भुगतान' : '4. Kisan Khata & Payments',
      sub: lang === 'hi' ? 'बिक्री बही-खाता, पर्ची व UPI' : 'Sales ledger, slips & UPI QR',
      icon: BookOpen,
    },
    {
      id: 'settings',
      label: lang === 'hi' ? '५. सेटिंग्स व प्रोफ़ाइल' : '5. Settings & Profile',
      sub: lang === 'hi' ? '11 भाषाएं, KYC व प्राथमिकता' : '11 Languages, KYC & preferences',
      icon: Settings,
    },
  ];

  const handleGenderChange = async (gender: FarmerGender) => {
    if (!farmer) return;
    const defaultAvatar =
      gender === 'female'
        ? '/images/farmer_avatar_sunita_1793627922843.jpg'
        : '/images/farmer_avatar_ramesh_1793445389129.jpg';
    await updateFarmerProfile({
      gender,
      photoUrl: defaultAvatar,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs transition-opacity duration-300">
      <div
        className="w-full max-w-sm sm:max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-250 transition-colors"
      >
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white leading-tight">
                {lang === 'hi' ? 'साइड मेनू व सेटिंग्स' : 'Menu & Settings'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                MandiMitra Smart Farmer Console
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 space-y-5 flex-1">
          {/* Farmer Profile Card & Male/Female Toggle */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 border border-emerald-200 dark:border-emerald-800/70">
            {farmer ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src={farmer.photoUrl || (farmer.gender === 'female' ? '/images/farmer_avatar_sunita_1793627922843.jpg' : '/images/farmer_avatar_ramesh_1793445389129.jpg')}
                    alt={farmer.name}
                    referrerPolicy="no-referrer"
                    className="w-13 h-13 rounded-full object-cover border-2 border-emerald-600 shadow-sm"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <strong className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                        {farmer.name}
                      </strong>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-200 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-200 shrink-0">
                        {farmer.gender === 'female' ? 'महिला किसान' : 'किसान'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {farmer.village}, {farmer.district}
                    </div>

                    {/* Verification Status Pill */}
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenIdVerification();
                      }}
                      className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md cursor-pointer transition-all shadow-2xs bg-white dark:bg-slate-800 border"
                    >
                      {isVerified ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-800 dark:text-emerald-300">Verified ID (सत्यापित)</span>
                        </>
                      ) : (
                        <>
                          <ShieldAlert className="w-3 h-3 text-amber-600 animate-pulse" />
                          <span className="text-amber-800 dark:text-amber-300">Verify ID (अनिवार्य) &gt;</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Male / Female Profile Preference Selector */}
                <div className="pt-2 border-t border-emerald-200/60 dark:border-emerald-800/60">
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 block mb-1.5 uppercase tracking-wider">
                    {lang === 'hi' ? 'किसान प्रोफ़ाइल प्राथमिकता (Gender):' : 'Farmer Profile Preference:'}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleGenderChange('male')}
                      className={`min-h-11 sm:min-h-9 py-1.5 px-2 text-xs font-bold rounded-xl border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        farmer.gender !== 'female'
                          ? 'bg-emerald-800 text-white border-emerald-800 shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <span>👨</span>
                      <span>{lang === 'hi' ? 'किसान भाई' : 'Male Farmer'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGenderChange('female')}
                      className={`min-h-11 sm:min-h-9 py-1.5 px-2 text-xs font-bold rounded-xl border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        farmer.gender === 'female'
                          ? 'bg-emerald-800 text-white border-emerald-800 shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <span>👩</span>
                      <span>{lang === 'hi' ? 'किसान बहन' : 'Female Farmer'}</span>
                    </button>
                  </div>

                  {/* Immediate Photo & Details Edit Button */}
                  {onOpenProfile && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenProfile();
                      }}
                      className="mt-2.5 w-full min-h-11 sm:min-h-9 py-1.5 px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700/80 text-emerald-900 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shadow-2xs"
                    >
                      <Camera className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      <span>{lang === 'hi' ? 'फ़ोटो व विवरण बदलें' : 'Update Photo & Profile'}</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-2 space-y-2">
                <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 mx-auto flex items-center justify-center">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">Guest Farmer</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Sign in to customize Male/Female profile & save dispatches
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenLogin();
                  }}
                  className="w-full py-2 px-3 bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                >
                  {t.farmerLogin}
                </button>
              </div>
            )}
          </div>

          {/* Two Interfaces Switcher Card */}
          {onToggleUserRole && (
            <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">{userRole === 'buyer' ? '🏢' : '🌾'}</span>
                <div>
                  <div className="text-xs font-black text-slate-900 dark:text-white">
                    {userRole === 'buyer'
                      ? (lang === 'hi' ? 'खरीदार पोर्टल सक्रिय' : 'Buyer Portal Active')
                      : (lang === 'hi' ? 'किसान मोड सक्रिय' : 'Farmer Mode Active')}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {userRole === 'buyer'
                      ? (lang === 'hi' ? 'व्यापारी खरीद व मांग' : 'Trader procurement & demand')
                      : (lang === 'hi' ? 'फसल बिक्री व मंडी भाव' : 'Crop sales & mandi rates')}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onToggleUserRole();
                  onClose();
                }}
                className={`min-h-11 sm:min-h-9 py-1.5 px-3 rounded-xl text-xs font-black shadow-xs cursor-pointer transition-all shrink-0 ${
                  userRole === 'buyer'
                    ? 'bg-emerald-800 hover:bg-emerald-700 text-white'
                    : 'bg-indigo-700 hover:bg-indigo-600 text-white'
                }`}
              >
                {userRole === 'buyer'
                  ? (lang === 'hi' ? '🌾 किसान मोड' : '🌾 Farmer Mode')
                  : (lang === 'hi' ? '🏢 खरीदार मोड' : '🏢 Buyer Mode')}
              </button>
            </div>
          )}

          {/* AI Voice Assistant Highlight Card */}
          {onOpenVoiceAssistant && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenVoiceAssistant();
              }}
              className="w-full p-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-md hover:from-emerald-700 hover:to-teal-800 transition-all cursor-pointer flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-white shrink-0">
                  <span className="text-xl">🎙️</span>
                </div>
                <div className="text-left">
                  <div className="text-xs font-black flex items-center gap-1.5">
                    <span>{lang === 'hi' ? 'एआई किसान सहायक (बोलकर पूछें)' : 'AI Kisan Assistant (Voice)'}</span>
                    <span className="bg-amber-400 text-slate-950 text-[9px] px-1.5 py-0.2 rounded-full font-extrabold uppercase">
                      Gemini
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-100">
                    {lang === 'hi' ? 'मंडी भाव, लक्ष्य व भाड़ा बोलकर पूछें' : 'Speak to check rates, set targets & freight'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-emerald-200" />
            </button>
          )}

          {/* Screen Navigation Links (Only 3 Screens) */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block px-2">
              {lang === 'hi' ? '३ मुख्य स्क्रीन (सरल व तेज)' : '3 Main Screens (Farmer-Simple)'}
            </span>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeScreen === item.id || (item.id === 'markets' && activeScreen === 'home') || (item.id === 'khata' && (activeScreen === 'ledger' || activeScreen === 'transfer' || activeScreen === 'nearby'));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectScreen(item.id);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-xl transition-all cursor-pointer text-left ${
                    isActive
                      ? 'bg-emerald-800 text-white shadow-md ring-2 ring-emerald-600/50'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isActive ? 'bg-emerald-700 text-amber-300' : 'bg-slate-100 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400'
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-black">{item.label}</div>
                      <div className={`text-[10px] ${isActive ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'}`}>
                        {item.sub}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                </button>
              );
            })}
          </div>

          {/* Compliance & Tools Section */}
          <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block px-2">
              {lang === 'hi' ? 'विशेष सेवाएं व नीतियां' : 'Special Services & Policies'}
            </span>

            {/* Pre-Booking Price Lock Trigger */}
            {onOpenPreBooking && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPreBooking();
                }}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Lock className="w-4 h-4 text-amber-500" />
                  <span>{lang === 'hi' ? 'फसल प्री-बुकिंग एवं भाव लॉक' : 'Crop Pre-Booking & Price Lock'}</span>
                </div>
                {preBookings && preBookings.filter((b) => b.status === 'active').length > 0 ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                    {preBookings.filter((b) => b.status === 'active').length} Active
                  </span>
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                )}
              </button>
            )}

            {/* Price Alert Push Trigger */}
            {onOpenPriceAlerts && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPriceAlerts();
                }}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Bell className="w-4 h-4 text-emerald-600" />
                  <span>{lang === 'hi' ? 'फसल भाव अलर्ट पुश (Price Alerts)' : 'Price Alerts Push Notifications'}</span>
                </div>
                {priceAlerts && priceAlerts.filter((a) => a.enabled).length > 0 ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                    {priceAlerts.filter((a) => a.enabled).length} Set
                  </span>
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                )}
              </button>
            )}

            {/* Mandatory ID Verification Trigger */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenIdVerification();
              }}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>{lang === 'hi' ? 'किसान पहचान सत्यापन (Mandatory)' : 'Mandatory Kisan ID (e-KYC)'}</span>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                isVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {isVerified ? 'Verified' : 'Required'}
              </span>
            </button>

            {/* Terms and Conditions */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTerms();
              }}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-blue-600" />
                <span>{lang === 'hi' ? 'मंडी व्यापार नियम व शर्तें (Terms)' : 'Terms & Fair Trade Conditions'}</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </button>

            {/* Share to WhatsApp in Drawer */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenWhatsAppShare();
              }}
              className="w-full p-3 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-[#25D366]/10 hover:bg-[#25D366]/20 text-emerald-950 dark:text-emerald-200 transition-colors flex items-center justify-between text-xs font-bold cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-[#25D366] text-white flex items-center justify-center shadow-2xs">
                  <MessageCircle className="w-3.5 h-3.5 fill-white" />
                </div>
                <span>{lang === 'hi' ? 'व्हाट्सएप पर शेयर करें' : 'Share on WhatsApp'}</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#25D366] text-white">
                Share
              </span>
            </button>
          </div>

          {/* Quick Settings: Theme & Language */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-11 p-2 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-400" />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectScreen('settings');
                onClose();
              }}
              className="min-h-11 p-2 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Globe className="w-4 h-4 text-emerald-600" />
              <span>11 Languages</span>
            </button>
          </div>
        </div>

        {/* Drawer Footer with Logout or Login */}
        <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/80">
          {farmer ? (
            <button
              type="button"
              onClick={async () => {
                await logout();
                onClose();
              }}
              className="w-full min-h-11 py-2.5 px-4 rounded-xl text-xs font-bold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.logout}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLogin();
              }}
              className="w-full min-h-11 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <User className="w-4 h-4" />
              <span>{t.farmerLogin}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
