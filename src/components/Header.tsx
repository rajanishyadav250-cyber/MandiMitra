/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { SupportedLanguage, ActiveScreen } from '../types.ts';
import { TRANSLATIONS, LANGUAGE_OPTIONS } from '../data/translations.ts';
import { useFarmer } from '../context/FarmerContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import {
  Home,
  Sprout,
  Compass,
  ArrowRightLeft,
  BookOpen,
  Settings,
  Printer,
  Globe,
  User,
  MapPin,
  Sun,
  Moon,
  ChevronDown,
  Check,
  MoreVertical,
  ShieldCheck,
  ShieldAlert,
  MessageCircle,
  Bell,
  Lock,
  Mic,
  Bot,
  History,
} from 'lucide-react';

interface HeaderProps {
  lang: SupportedLanguage;
  onChangeLang: (newLang: SupportedLanguage) => void;
  activeScreen: ActiveScreen;
  onSelectScreen: (screen: ActiveScreen) => void;
  onOpenPrintSlip: () => void;
  onOpenLogin: () => void;
  onOpenProfile: () => void;
  onOpenLocationPrefs: () => void;
  onOpenSideDrawer: () => void;
  onOpenWhatsAppShare: () => void;
  onOpenPriceAlerts?: () => void;
  onOpenPreBooking?: () => void;
  onOpenVoiceAssistant?: () => void;
  userRole?: 'farmer' | 'buyer';
  onToggleUserRole?: () => void;
  onLockApp?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  onChangeLang,
  activeScreen,
  onSelectScreen,
  onOpenPrintSlip,
  onOpenLogin,
  onOpenProfile,
  onOpenLocationPrefs,
  onOpenSideDrawer,
  onOpenWhatsAppShare,
  onOpenPriceAlerts,
  onOpenPreBooking,
  onOpenVoiceAssistant,
  userRole = 'farmer',
  onToggleUserRole,
  onLockApp,
}) => {
  const t = TRANSLATIONS[lang];
  const { farmer, comparisonHistory, isAuthenticated, priceAlerts, preBookings } = useFarmer();
  const { theme, toggleTheme } = useTheme();
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const langDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(event.target as Node)) {
        setIsLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentLangObj = LANGUAGE_OPTIONS.find((l) => l.code === lang) || LANGUAGE_OPTIONS[0];

  const screens: { id: ActiveScreen; label: string; icon: React.FC<{ className?: string }>; badge?: number }[] = [
    { id: 'markets', label: lang === 'hi' ? 'मंडी भाव' : 'Mandi Rates', icon: Sprout },
    { id: 'nearby', label: lang === 'hi' ? 'नज़दीकी मंडी' : 'Nearby', icon: Compass },
    {
      id: 'history',
      label: lang === 'hi' ? 'तुलना इतिहास' : 'History',
      icon: History,
      badge: isAuthenticated && comparisonHistory.length > 0 ? comparisonHistory.length : undefined,
    },
    { id: 'khata', label: lang === 'hi' ? 'किसान खाता' : 'Kisan Khata', icon: BookOpen },
    { id: 'settings', label: lang === 'hi' ? 'सेटिंग्स' : 'Settings', icon: Settings },
  ];

  const isVerified = farmer?.idVerification?.status === 'verified';

  return (
    <header className="sticky top-0 z-40 bg-[#052e23]/95 dark:bg-[#06110d]/95 backdrop-blur-md text-white border-b border-emerald-900/60 dark:border-emerald-950/80 shadow-[0_4px_24px_-12px_rgba(0,0,0,0.45)] transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectScreen('markets')}
          className="flex items-center gap-2.5 text-base sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity cursor-pointer min-h-11 active:scale-95"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white shadow-sm ring-1 ring-white/20 shrink-0">
            <Sprout className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-emerald-50" />
          </div>
          <span className="font-display font-bold tracking-tight">{t.brandName}</span>
        </button>

        {/* Zone 2: Navigation Links for Desktop (Clean Typography + Underline Active State) */}
        <nav className="hidden lg:flex items-center gap-1 text-[13px] font-medium">
          {screens.map((item) => {
            const Icon = item.icon;
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectScreen(item.id)}
                className={`relative flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-white font-semibold bg-white/10'
                    : 'text-emerald-100/80 dark:text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-amber-300' : 'opacity-80'}`} />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="ml-0.5 text-[11px] font-semibold text-amber-300 tabular-nums">
                    ({item.badge})
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-3 right-3 -bottom-[9px] h-[2px] rounded-full bg-amber-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Essential Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* AI Voice Assistant Button */}
          {onOpenVoiceAssistant && (
            <button
              type="button"
              onClick={onOpenVoiceAssistant}
              className="flex items-center justify-center gap-1.5 min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 px-2.5 sm:px-3.5 py-1.5 rounded-xl sm:rounded-lg bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-slate-950 font-semibold text-xs shadow-sm transition-all cursor-pointer shrink-0 whitespace-nowrap active:scale-95"
              title={lang === 'hi' ? 'बोलकर पूछें' : 'Ask by Voice'}
              aria-label={lang === 'hi' ? 'बोलकर पूछें' : 'Ask by Voice'}
            >
              <Mic className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-slate-950" />
              <span className="hidden sm:inline">{lang === 'hi' ? 'बोलकर पूछें' : 'Voice Ask'}</span>
            </button>
          )}

          {/* Farmer / Buyer Mode Switch */}
          {onToggleUserRole && (
            <button
              type="button"
              onClick={onToggleUserRole}
              className={`hidden sm:flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border whitespace-nowrap ${
                userRole === 'buyer'
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-400/50'
                  : 'bg-white/8 hover:bg-white/14 text-emerald-50 border-white/15'
              }`}
              title={lang === 'hi' ? 'किसान / खरीदार मोड बदलें' : 'Switch Farmer / Buyer View'}
            >
              <span>{userRole === 'buyer' ? (lang === 'hi' ? 'खरीदार मोड' : 'Buyer') : (lang === 'hi' ? 'किसान मोड' : 'Farmer')}</span>
            </button>
          )}

          {/* Bright / Dark Mode Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            className="hidden sm:flex items-center justify-center w-9 h-9 rounded-lg border border-white/12 bg-white/6 hover:bg-white/12 text-emerald-100 transition-colors cursor-pointer shrink-0"
            title={theme === 'dark' ? t.lightMode : t.darkMode}
            aria-label={theme === 'dark' ? 'Switch to Bright Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-300" />
            ) : (
              <Moon className="w-4 h-4 text-emerald-100" />
            )}
          </button>

          {/* Multi-Language Selector Dropdown (11 Languages) */}
          <div className="relative" ref={langDropdownRef}>
            <button
              type="button"
              onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
              className="flex items-center justify-center gap-1.5 min-h-11 sm:min-h-9 px-2.5 py-1.5 text-xs font-medium rounded-xl sm:rounded-lg border border-white/12 bg-white/6 hover:bg-white/12 text-emerald-50 transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
              title="Select Language / भाषा चुनें"
            >
              <Globe className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-300" />
              <span className="font-medium hidden sm:inline">{currentLangObj.nativeName}</span>
              <span className="font-semibold sm:hidden">{lang.toUpperCase()}</span>
              <ChevronDown className="w-3 h-3 text-emerald-200/80" />
            </button>

            {isLangMenuOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-[#0f1d17] border border-slate-200/90 dark:border-emerald-900/50 shadow-2xl py-1.5 z-50 text-slate-800 dark:text-slate-100 max-h-[75dvh] overflow-y-auto">
                <div className="px-3.5 py-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-emerald-900/40">
                  {lang === 'hi' ? 'अपनी भाषा चुनें' : 'Select Language'}
                </div>
                <div className="py-1">
                  {LANGUAGE_OPTIONS.map((item) => {
                    const isSelected = item.code === lang;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => {
                          onChangeLang(item.code);
                          setIsLangMenuOpen(false);
                        }}
                        className={`w-full min-h-11 flex items-center justify-between px-3.5 py-2.5 text-sm sm:text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 font-semibold'
                            : 'hover:bg-slate-50 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <div className="text-left">
                          <div className="font-semibold">{item.nativeName}</div>
                          <div className="text-[11px] sm:text-[10px] text-slate-400">
                            {item.label} · {item.region}
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Farmer Auth Button */}
          {farmer ? (
            <button
              type="button"
              onClick={onOpenProfile}
              className="flex items-center justify-center gap-2 min-h-11 min-w-11 sm:min-h-9 sm:min-w-0 px-2 sm:px-2.5 py-1 text-xs font-semibold rounded-xl sm:rounded-lg bg-white/8 hover:bg-white/14 text-white border border-white/15 transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
              title={`${farmer.name}${isVerified ? ' · Verified' : ''}`}
            >
              <img
                src={
                  farmer.photoUrl ||
                  (farmer.gender === 'female'
                    ? '/images/farmer_avatar_sunita_1793627922843.jpg'
                    : '/images/farmer_avatar_ramesh_1793445389129.jpg')
                }
                alt={farmer.name}
                referrerPolicy="no-referrer"
                className={`w-6 h-6 sm:w-5.5 sm:h-5.5 rounded-full object-cover ${
                  isVerified ? 'ring-2 ring-emerald-400' : 'ring-1 ring-white/40'
                }`}
              />
              <span className="hidden sm:inline max-w-[88px] truncate">{farmer.name}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="flex items-center justify-center gap-1.5 min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold text-emerald-950 bg-emerald-100 hover:bg-white rounded-xl sm:rounded-lg transition-colors shadow-xs cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
              aria-label={t.farmerLogin}
            >
              <User className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-emerald-900" />
              <span className="hidden sm:inline">{t.farmerLogin}</span>
            </button>
          )}

          {/* 3-Dot Settings Menu */}
          <button
            type="button"
            onClick={onOpenSideDrawer}
            className="flex items-center justify-center w-11 h-11 sm:w-9 sm:h-9 rounded-xl sm:rounded-lg border border-white/12 bg-white/6 hover:bg-white/12 text-amber-300 hover:text-white transition-all cursor-pointer shrink-0 active:scale-95"
            title="Settings & Menu"
            aria-label="Settings Menu"
          >
            <MoreVertical className="w-5 h-5 sm:w-4 sm:h-4 stroke-[2.25]" />
          </button>
        </div>
      </div>
    </header>
  );
};
