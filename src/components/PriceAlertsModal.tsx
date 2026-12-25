/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useFarmer } from '../context/FarmerContext.tsx';
import { SupportedLanguage, PriceAlert, Crop } from '../types.ts';
import { CROPS, getCropName } from '../data/crops.ts';
import {
  Bell,
  BellRing,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Plus,
  Trash2,
  Check,
  X,
  Volume2,
  Smartphone,
  Sparkles,
  ShieldCheck,
  Radio,
} from 'lucide-react';

interface PriceAlertsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: SupportedLanguage;
  defaultCropId?: string;
  defaultCropPrice?: number;
  crops?: Crop[];
}

export const PriceAlertsModal: React.FC<PriceAlertsModalProps> = ({
  isOpen,
  onClose,
  lang,
  defaultCropId = 'wheat',
  defaultCropPrice = 28,
  crops = CROPS,
}) => {
  const { priceAlerts, createPriceAlert, togglePriceAlert, deletePriceAlert, triggerPushNotification } = useFarmer();

  const [isCreating, setIsCreating] = useState(false);
  const [selectedCropId, setSelectedCropId] = useState(defaultCropId);
  const [condition, setCondition] = useState<'above' | 'below' | 'price_drop_warning'>('price_drop_warning');
  const [targetPrice, setTargetPrice] = useState<number>(defaultCropPrice);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [notes, setNotes] = useState('');
  const [testNotice, setTestNotice] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedCropId(defaultCropId);
      setTargetPrice(defaultCropPrice);
    }
  }, [isOpen, defaultCropId, defaultCropPrice]);

  if (!isOpen) return null;

  const currentCropObj = crops.find((c) => c.id === selectedCropId) || crops[0];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createPriceAlert({
      userId: 'farmer',
      cropId: selectedCropId,
      cropName: getCropName(currentCropObj, lang),
      condition,
      targetPricePerKg: Number(targetPrice),
      currentPricePerKg: defaultCropPrice,
      enabled: true,
      pushEnabled,
      notes: notes.trim() || undefined,
    });
    setIsCreating(false);
    setNotes('');
  };

  const handleTestPush = async () => {
    const success = await triggerPushNotification(
      '🔔 MandiMitra Push Test / परीक्षण सूचना',
      lang === 'hi'
        ? `भाव अलर्ट सक्रिय! ${getCropName(currentCropObj, lang)} का भाव ₹${targetPrice}/kg पहुंचने पर तुरंत सूचना भेजी जाएगी।`
        : `Price Alert Active! You will receive push notifications when ${getCropName(currentCropObj, lang)} reaches ₹${targetPrice}/kg.`
    );
    if (success) {
      setTestNotice(lang === 'hi' ? '✓ फ़ोन/ब्राउज़र पर पुश अलर्ट भेजा गया!' : '✓ Push notification sent to your device!');
    } else {
      setTestNotice(lang === 'hi' ? '⚠️ कृपया सेटिंग्स में पुश नोटिफिकेशन अनुमति दें' : '⚠️ Please grant notification permission in settings');
    }
    setTimeout(() => setTestNotice(''), 4000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-w-lg w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-md">
              <BellRing className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                  {lang === 'hi' ? 'मंडी भाव अलर्ट व पुश सूचनाएं' : 'Price Alert Push Notifications'}
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-800">
                  Live Push
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'hi'
                  ? 'भाव में गिरावट या वृद्धि होने से पहले अपने फ़ोन पर तुरंत सूचना पाएं'
                  : 'Get instant push alerts on phone before crop prices decrease or surge'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-xl cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Test Push Quick Banner */}
        <div className="mt-4 p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-950 dark:text-amber-200 font-semibold">
            <Radio className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 animate-pulse" />
            <span>{lang === 'hi' ? 'पुश नोटिफिकेशन टेस्ट करें' : 'Test Real-time Push Alert'}</span>
          </div>
          <button
            type="button"
            onClick={handleTestPush}
            className="px-3 py-2 min-h-11 sm:min-h-8 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1 shrink-0"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'टेस्ट पुश भेजें' : 'Send Test Push'}</span>
          </button>
        </div>

        {testNotice && (
          <div className="mt-2 p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-1.5 animate-in fade-in">
            <Check className="w-3.5 h-3.5 text-emerald-600" />
            <span>{testNotice}</span>
          </div>
        )}

        {/* Create Form or Active Alerts List */}
        {!isCreating ? (
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {lang === 'hi' ? `सक्रिय भाव अलर्ट (${priceAlerts.length})` : `Active Price Alerts (${priceAlerts.length})`}
              </span>
              <button
                type="button"
                onClick={() => setIsCreating(true)}
                className="px-3.5 py-2 min-h-11 sm:min-h-8 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'नया अलर्ट जोड़ें' : 'Add New Alert'}</span>
              </button>
            </div>

            {priceAlerts.length === 0 ? (
              <div className="text-center py-8 p-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 space-y-2">
                <Bell className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700" />
                <p className="text-xs">
                  {lang === 'hi' ? 'कोई भाव अलर्ट सेट नहीं है।' : 'No price alerts configured yet.'}
                </p>
                <button
                  type="button"
                  onClick={() => setIsCreating(true)}
                  className="px-4 py-2 min-h-11 sm:min-h-8 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl cursor-pointer"
                >
                  {lang === 'hi' ? 'पहला अलर्ट बनाएं' : 'Create First Alert'}
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {priceAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      alert.enabled
                        ? 'border-emerald-300 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/80 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          alert.condition === 'above'
                            ? 'bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                        }`}>
                          {alert.condition === 'above' ? (
                            <TrendingUp className="w-4 h-4" />
                          ) : (
                            <TrendingDown className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <strong className="text-xs font-bold text-slate-900 dark:text-white block">
                            {alert.cropName}
                          </strong>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {alert.condition === 'above'
                              ? lang === 'hi' ? `भाव ₹${alert.targetPricePerKg}/kg से अधिक हो` : `When price goes above ₹${alert.targetPricePerKg}/kg`
                              : alert.condition === 'price_drop_warning'
                              ? lang === 'hi' ? `गिरावट चेतावनी: ₹${alert.targetPricePerKg}/kg से नीचे जाने पर` : `Price Crash Alert: Below ₹${alert.targetPricePerKg}/kg`
                              : lang === 'hi' ? `भाव ₹${alert.targetPricePerKg}/kg से कम हो` : `When price falls below ₹${alert.targetPricePerKg}/kg`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Toggle */}
                        <button
                          type="button"
                          onClick={() => togglePriceAlert(alert.id, !alert.enabled)}
                          className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                            alert.enabled ? 'bg-emerald-600 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                          }`}
                        >
                          <span className="w-4 h-4 bg-white rounded-full shadow-xs" />
                        </button>

                        <button
                          type="button"
                          onClick={() => deletePriceAlert(alert.id)}
                          className="min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                        </button>
                      </div>
                    </div>

                    {alert.notes && (
                      <p className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 italic">
                        "{alert.notes}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Create Form */
          <form onSubmit={handleCreate} className="mt-4 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                {lang === 'hi' ? 'नया भाव अलर्ट बनाएं' : 'Configure New Price Alert'}
              </span>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="min-h-10 sm:min-h-7 px-2 text-xs text-slate-500 hover:underline cursor-pointer"
              >
                {lang === 'hi' ? 'रद्द करें' : 'Back to List'}
              </button>
            </div>

            {/* Select Crop */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {lang === 'hi' ? 'फसल चुनें' : 'Select Commodity / Crop'}
              </label>
              <select
                value={selectedCropId}
                onChange={(e) => setSelectedCropId(e.target.value)}
                className="w-full px-3 py-2.5 min-h-11 sm:min-h-9 text-base sm:text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {crops.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getCropName(c, lang)}
                  </option>
                ))}
              </select>
            </div>

            {/* Alert Condition */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {lang === 'hi' ? 'अलर्ट की शर्त' : 'Trigger Condition'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setCondition('price_drop_warning')}
                  className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer ${
                    condition === 'price_drop_warning'
                      ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 text-rose-600 mb-1" />
                  <div>{lang === 'hi' ? 'गिरावट चेतावनी' : 'Crash Warning'}</div>
                  <div className="text-[10px] font-normal opacity-80">
                    {lang === 'hi' ? 'फसल बेचने का संकेत' : 'Drop below target'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setCondition('above')}
                  className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer ${
                    condition === 'above'
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <TrendingUp className="w-4 h-4 text-emerald-600 mb-1" />
                  <div>{lang === 'hi' ? 'भाव वृद्धि' : 'Price Rise'}</div>
                  <div className="text-[10px] font-normal opacity-80">
                    {lang === 'hi' ? 'सर्वोत्तम मुनाफा' : 'Rise above target'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setCondition('below')}
                  className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer ${
                    condition === 'below'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-950 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <TrendingDown className="w-4 h-4 text-blue-600 mb-1" />
                  <div>{lang === 'hi' ? 'भाव कमी' : 'Price Dip'}</div>
                  <div className="text-[10px] font-normal opacity-80">
                    {lang === 'hi' ? 'क्रय अलर्ट' : 'Below benchmark'}
                  </div>
                </button>
              </div>
            </div>

            {/* Target Price */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                {lang === 'hi' ? 'लक्षित मूल्य (Target Price in ₹/kg)' : 'Target Price (₹/kg)'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(Number(e.target.value))}
                  className="flex-1 min-h-11 sm:min-h-9 px-3 py-2 text-base sm:text-sm font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                />
                <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  = ₹{Math.round(targetPrice * 100)} / quintal
                </span>
              </div>
            </div>

            {/* Push Notification Toggle */}
            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 cursor-pointer">
              <input
                type="checkbox"
                checked={pushEnabled}
                onChange={(e) => setPushEnabled(e.target.checked)}
                className="w-5 h-5 sm:w-4 sm:h-4 text-emerald-600 rounded"
              />
              <div>
                <strong className="text-xs font-bold text-slate-900 dark:text-white block">
                  {lang === 'hi' ? 'मोबाइल व वेब पुश नोटिफिकेशन भेजें' : 'Send Push Notification to Device'}
                </strong>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {lang === 'hi' ? 'ब्राउज़र बंद होने पर भी तुरंत सूचना' : 'Immediate alert even when browser tab is inactive'}
                </span>
              </div>
            </label>

            {/* Optional Note */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                {lang === 'hi' ? 'अलर्ट टिप्पणी (वैकल्पिक)' : 'Notes (Optional)'}
              </label>
              <input
                type="text"
                placeholder={lang === 'hi' ? 'उदा. 50 क्विंटल गेहूं बेचना है...' : 'e.g., Hold back harvest if rate drops...'}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full min-h-11 sm:min-h-9 px-3 py-2 text-base sm:text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="px-4 py-2.5 min-h-11 sm:min-h-9 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 min-h-11 sm:min-h-9 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-black rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Bell className="w-3.5 h-3.5 text-amber-300" />
                <span>{lang === 'hi' ? 'अलर्ट सक्रिय करें' : 'Activate Alert'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Footer */}
        <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span>MandiMitra Instant e-NAM Rate Watchdog</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 sm:min-h-8 px-3 text-xs font-bold text-slate-700 dark:text-slate-300 hover:underline cursor-pointer"
          >
            {lang === 'hi' ? 'बंद करें' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
