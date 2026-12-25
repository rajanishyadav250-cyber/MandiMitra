/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppPermissionsState, PermissionStatusType, SupportedLanguage } from '../types.ts';
import {
  MapPin,
  Mic,
  Camera,
  Bell,
  ShieldCheck,
  CheckCircle2,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react';

interface AppPermissionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: SupportedLanguage;
  permissions: AppPermissionsState;
  onRequestLocation: () => Promise<PermissionStatusType> | Promise<void> | void;
  onRequestMicrophone: () => Promise<PermissionStatusType> | Promise<void> | void;
  onRequestCamera: () => Promise<PermissionStatusType> | Promise<void> | void;
  onRequestNotification: () => Promise<PermissionStatusType> | Promise<void> | void;
  reason?: 'entry' | 'login';
}

export const AppPermissionsModal: React.FC<AppPermissionsModalProps> = ({
  isOpen,
  onClose,
  lang,
  permissions,
  onRequestLocation,
  onRequestMicrophone,
  onRequestCamera,
  onRequestNotification,
  reason = 'entry',
}) => {
  const [isRequestingAll, setIsRequestingAll] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const isHi = lang === 'hi';

  if (!isOpen) return null;

  const permissionItems: {
    key: keyof AppPermissionsState;
    title: string;
    desc: string;
    status: PermissionStatusType;
    icon: React.FC<{ className?: string }>;
    iconBg: string;
    onRequest: () => Promise<any> | void;
  }[] = [
    {
      key: 'location',
      title: isHi ? 'जीपीएस स्थान (Location)' : 'GPS Location',
      desc: isHi
        ? 'नज़दीकी मंडी दूरी, किराया और लाइव मौसम देखने के लिए'
        : 'For nearby mandi distances, vehicle freight, and local weather',
      status: permissions.location,
      icon: MapPin,
      iconBg: 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300',
      onRequest: onRequestLocation,
    },
    {
      key: 'microphone',
      title: isHi ? 'माइक्रोफ़ोन (Voice AI)' : 'Microphone (Voice AI)',
      desc: isHi
        ? 'किसान एआई सहायक से अपनी भाषा में बोलकर भाव पूछने के लिए'
        : 'To speak to the Kisan AI Voice Assistant in your language',
      status: permissions.microphone,
      icon: Mic,
      iconBg: 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300',
      onRequest: onRequestMicrophone,
    },
    {
      key: 'camera',
      title: isHi ? 'कैमरा (Camera)' : 'Camera',
      desc: isHi
        ? 'फसल ग्रेड जांच, रसीद स्कैन और प्रोफ़ाइल फ़ोटो के लिए'
        : 'For crop inspection, mandi slip capture, and profile photo',
      status: permissions.camera,
      icon: Camera,
      iconBg: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300',
      onRequest: onRequestCamera,
    },
    {
      key: 'notifications',
      title: isHi ? 'भाव अलर्ट सूचनाएं (Notifications)' : 'Price Alert Notifications',
      desc: isHi
        ? 'लक्ष्य मंडी भाव मिलने पर तुरंत मोबाइल सूचना पाने के लिए'
        : 'Instant alerts when your target crop rate hits a mandi',
      status: permissions.notifications,
      icon: Bell,
      iconBg: 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300',
      onRequest: onRequestNotification,
    },
  ];

  const allGranted = permissionItems.every(
    (item) => item.status === 'granted' || item.status === 'unsupported'
  );
  const anyDenied = permissionItems.some((item) => item.status === 'denied');

  const handleSingleRequest = async (key: string, fn: () => Promise<any> | void) => {
    setBusyKey(key);
    try {
      await fn();
    } finally {
      setBusyKey(null);
    }
  };

  const handleAllowAll = async () => {
    setIsRequestingAll(true);
    try {
      for (const item of permissionItems) {
        if (item.status !== 'granted' && item.status !== 'unsupported') {
          setBusyKey(item.key);
          try {
            await item.onRequest();
          } catch {
            // Continue prompting remaining permissions even if one is declined
          }
        }
      }
    } finally {
      setBusyKey(null);
      setIsRequestingAll(false);
    }
  };

  const renderStatusBadge = (status: PermissionStatusType) => {
    if (status === 'granted') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-3 h-3" />
          <span>{isHi ? 'चालू' : 'Allowed'}</span>
        </span>
      );
    }
    if (status === 'denied') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300">
          <AlertCircle className="w-3 h-3" />
          <span>{isHi ? 'बंद है' : 'Blocked'}</span>
        </span>
      );
    }
    if (status === 'unsupported') {
      return (
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
          {isHi ? 'उपलब्ध नहीं' : 'Unsupported'}
        </span>
      );
    }
    return (
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
        {isHi ? 'अनुमति आवश्यक' : 'Needed'}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-w-lg w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto transition-colors">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                {reason === 'login'
                  ? isHi
                    ? 'लॉगिन के बाद ऐप अनुमतियाँ चालू करें'
                    : 'Enable App Permissions for Your Account'
                  : isHi
                  ? 'बेहतर सेवा के लिए ऐप अनुमतियाँ दें'
                  : 'App Permissions Required'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isHi
                  ? 'लाइव मंडी दूरी, वॉइस सहायक, कैमरा स्कैन व अलर्ट के लिए अनुमतियाँ दें'
                  : 'Allow Location, Mic, Camera & Notifications for full real-world features'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isHi ? 'बंद करें' : 'Close'}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-xl cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Permission Cards */}
        <div className="mt-4 space-y-2.5">
          {permissionItems.map((item) => {
            const Icon = item.icon;
            const isBusy = busyKey === item.key;
            const isDone = item.status === 'granted' || item.status === 'unsupported';
            return (
              <div
                key={item.key}
                className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <strong className="text-xs font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </strong>
                      {renderStatusBadge(item.status)}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {item.desc}
                    </p>
                  </div>
                </div>

                {!isDone && (
                  <button
                    type="button"
                    disabled={isRequestingAll || isBusy}
                    onClick={() => handleSingleRequest(item.key, item.onRequest)}
                    className="min-h-11 sm:min-h-9 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-emerald-500 text-emerald-800 dark:text-emerald-300 text-xs font-bold shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {isBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isHi ? (
                      'अनुमति दें'
                    ) : (
                      'Allow'
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {anyDenied && (
          <div className="mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              {isHi
                ? 'यदि कोई अनुमति पहले से बंद (Blocked) है, तो कृपया ब्राउज़र के लॉक (🔒) या साइट सेटिंग्स में जाकर Allow करें।'
                : 'If a permission shows Blocked, tap the browser address-bar Lock/Site Settings icon to allow it.'}
            </span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          {!allGranted && (
            <button
              type="button"
              disabled={isRequestingAll}
              onClick={handleAllowAll}
              className="flex-1 min-h-12 py-3 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white font-bold text-sm shadow-md transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              {isRequestingAll ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              <span>
                {isRequestingAll
                  ? isHi
                    ? 'अनुमतियाँ मांगी जा रही हैं...'
                    : 'Requesting Permissions...'
                  : isHi
                  ? 'सभी अनुमतियाँ एक साथ दें'
                  : 'Allow All Permissions'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className={`${
              allGranted
                ? 'w-full bg-emerald-800 hover:bg-emerald-900 text-white'
                : 'sm:w-auto bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
            } min-h-12 py-3 px-5 rounded-xl font-bold text-xs cursor-pointer transition-colors`}
          >
            {allGranted
              ? isHi
                ? 'ऐप शुरू करें'
                : 'Continue to App'
              : isHi
              ? 'अभी छोड़ें / आगे बढ़ें'
              : 'Skip for Now'}
          </button>
        </div>
      </div>
    </div>
  );
};
