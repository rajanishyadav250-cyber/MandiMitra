/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { SupportedLanguage } from '../types.ts';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall.ts';

interface PWAInstallButtonProps {
  lang: SupportedLanguage;
  variant?: 'compact' | 'pill' | 'full';
  onOpenFallbackGuide?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  variant = 'compact',
  onOpenFallbackGuide,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const isHi = lang === 'hi';

  // Suppress install CTA when already running as an installed standalone app
  if (isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop native 1-tap install flow
  if (isInstallable) {
    if (variant === 'compact') {
      return (
        <button
          type="button"
          onClick={install}
          className="flex items-center gap-1.5 min-h-9 px-2.5 py-1.5 rounded-lg bg-emerald-200 hover:bg-emerald-100 text-emerald-950 font-bold text-xs shadow-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          title={isHi ? 'फोन में ऐप इंस्टॉल करें' : 'Install App on Phone'}
        >
          <Download className="w-3.5 h-3.5 text-emerald-900" />
          <span>{isHi ? 'ऐप जोड़ें' : 'Install'}</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-sm transition-all active:scale-95 cursor-pointer ${
          variant === 'full' ? 'w-full min-h-11 px-4 py-3 text-sm' : 'min-h-10 px-3.5 py-2'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{isHi ? 'फ़ोन में ऐप इंस्टॉल करें' : 'Install App on Phone'}</span>
      </button>
    );
  }

  // iOS Safari guided flow (WebKit does not fire beforeinstallprompt)
  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'compact'
              ? 'flex items-center gap-1 min-h-9 px-2.5 py-1.5 rounded-lg border border-emerald-600 bg-emerald-800/90 hover:bg-emerald-700 text-emerald-100 text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap'
              : `flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-sm cursor-pointer ${
                  variant === 'full' ? 'w-full min-h-11 px-4 py-3 text-sm' : 'min-h-10 px-3.5 py-2'
                }`
          }
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>{isHi ? 'iPhone पर जोड़ें' : 'Add to iPhone'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-2xl border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-base font-black">
                  {isHi ? 'iPhone / iPad पर ऐप जोड़ें' : 'Install on iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="mt-3 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    {isHi ? (
                      <>
                        Safari में नीचे <Share className="inline w-4 h-4 text-blue-600 mx-0.5" /> <strong>Share</strong> बटन दबाएं।
                      </>
                    ) : (
                      <>
                        Tap the <Share className="inline w-4 h-4 text-blue-600 mx-0.5" /> <strong>Share</strong> button in Safari&apos;s toolbar.
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    {isHi ? (
                      <>
                        नीचे स्क्रॉल कर <strong>Add to Home Screen</strong> चुनें और <strong>Add</strong> दबाएं।
                      </>
                    ) : (
                      <>
                        Scroll down, tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                      </>
                    )}
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full min-h-11 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-bold cursor-pointer"
              >
                {isHi ? 'समझ गया' : 'Got it'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  // Fallback for full button inside Settings / Download Modal when prompt hasn't fired yet
  if (variant === 'full' && onOpenFallbackGuide) {
    return (
      <button
        type="button"
        onClick={onOpenFallbackGuide}
        className="w-full min-h-11 px-4 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
      >
        <Smartphone className="w-4 h-4 shrink-0" />
        <span>{isHi ? 'फ़ोन पर जोड़ने के निर्देश देखें' : 'Install on Phone Guide'}</span>
      </button>
    );
  }

  return null;
};

interface OfflineIndicatorProps {
  lang: SupportedLanguage;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ lang }) => {
  const isOnline = useOnlineStatus();
  const isHi = lang === 'hi';

  if (isOnline) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-4 left-3 sm:left-4 z-40 flex items-center gap-2.5 rounded-xl bg-rose-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-lg border border-rose-700"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>
        {isHi
          ? 'इंटरनेट बंद है — ताज़ा मंडी भाव के लिए ऑनलाइन कनेक्शन आवश्यक है'
          : 'You are offline — Internet connection required for live mandi rates'}
      </span>
    </div>
  );
};
