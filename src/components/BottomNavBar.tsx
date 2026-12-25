/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ActiveScreen, SupportedLanguage } from '../types.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import {
  Home,
  Sprout,
  Compass,
  ArrowRightLeft,
  BookOpen,
  Settings,
  History,
} from 'lucide-react';

interface BottomNavBarProps {
  activeScreen: ActiveScreen;
  onSelectScreen: (screen: ActiveScreen) => void;
  lang: SupportedLanguage;
  userRole?: 'farmer' | 'buyer';
  onSwitchRole?: () => void;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeScreen,
  onSelectScreen,
  lang,
  userRole = 'farmer',
  onSwitchRole,
}) => {
  const t = TRANSLATIONS[lang];

  if (userRole === 'buyer') {
    return (
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/92 dark:bg-[#0a1612]/92 backdrop-blur-lg border-t border-slate-200/80 dark:border-emerald-900/40 shadow-[0_-8px_30px_-12px_rgba(0,0,0,0.18)] md:hidden pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center justify-between px-4 h-15 max-w-md mx-auto">
          <div className="min-w-0">
            <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300 truncate">
              {lang === 'hi' ? 'खरीदार पोर्टल सक्रिय' : 'Buyer Portal Active'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {lang === 'hi' ? 'उपलब्ध किसान फसलें व मांग' : 'Farmer lots & procurement'}
            </div>
          </div>

          {onSwitchRole && (
            <button
              type="button"
              onClick={onSwitchRole}
              className="min-h-11 py-2 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all shrink-0"
            >
              <span>{lang === 'hi' ? 'किसान मोड' : 'Farmer Mode'}</span>
            </button>
          )}
        </div>
      </nav>
    );
  }

  const navItems: { id: ActiveScreen; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'markets', label: lang === 'hi' ? 'मंडी भाव' : 'Rates', icon: Sprout },
    { id: 'nearby', label: lang === 'hi' ? 'नज़दीकी' : 'Nearby', icon: Compass },
    { id: 'history', label: lang === 'hi' ? 'इतिहास' : 'History', icon: History },
    { id: 'khata', label: lang === 'hi' ? 'खाता' : 'Khata', icon: BookOpen },
    { id: 'settings', label: lang === 'hi' ? 'सेटिंग्स' : 'Settings', icon: Settings },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/92 dark:bg-[#0a1612]/92 backdrop-blur-lg border-t border-slate-200/80 dark:border-emerald-900/40 shadow-[0_-8px_30px_-12px_rgba(5,46,35,0.14)] md:hidden pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5 h-15 max-w-lg mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeScreen === item.id || (item.id === 'markets' && activeScreen === 'home');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectScreen(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative min-h-11 py-1.5 flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 cursor-pointer ${
                isActive
                  ? 'text-emerald-800 dark:text-emerald-300 font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2.5px] rounded-b-full bg-emerald-700 dark:bg-amber-400"
                />
              )}
              <Icon className={`w-5 h-5 transition-transform ${isActive ? 'stroke-[2.3] scale-105' : 'stroke-[1.9]'}`} />
              <span className="text-[11px] leading-tight truncate max-w-[64px]">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
