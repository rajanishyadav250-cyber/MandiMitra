/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { SupportedLanguage } from '../types.ts';
import {
  Lock,
  Unlock,
  Eye,
  EyeOff,
  ShieldCheck,
  Check,
  AlertCircle,
  Sprout,
  Building2,
  Key,
  ArrowRight,
  X,
  Loader2,
} from 'lucide-react';

interface RolePasswordGatewayModalProps {
  isOpen: boolean;
  onClose?: () => void;
  lang: SupportedLanguage;
  targetRole?: 'farmer' | 'buyer';
  onAuthenticate: (role: 'farmer' | 'buyer', token?: string) => void;
  isDismissible?: boolean;
}

export const RolePasswordGatewayModal: React.FC<RolePasswordGatewayModalProps> = ({
  isOpen,
  onClose,
  lang,
  targetRole,
  onAuthenticate,
  isDismissible = false,
}) => {
  const [selectedRole, setSelectedRole] = useState<'farmer' | 'buyer'>(targetRole || 'farmer');
  const [roleStatus, setRoleStatus] = useState<{ farmerConfigured: boolean; buyerConfigured: boolean }>({
    farmerConfigured: false,
    buyerConfigured: false,
  });
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);

  const [passwordInput, setPasswordInput] = useState('');
  const [confirmClaimInput, setConfirmClaimInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successNotice, setSuccessNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Change PIN mode state
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPwdInput, setCurrentPwdInput] = useState('');
  const [newPwdInput, setNewPwdInput] = useState('');
  const [confirmPwdInput, setConfirmPwdInput] = useState('');
  const [changeNotice, setChangeNotice] = useState('');

  useEffect(() => {
    if (targetRole) {
      setSelectedRole(targetRole);
    }
  }, [targetRole]);

  const fetchStatus = async () => {
    setIsLoadingStatus(true);
    try {
      const res = await fetch('/api/role-lock/status', { headers: { Accept: 'application/json' } });
      if (res.ok) {
        const data = await res.json();
        setRoleStatus({
          farmerConfigured: Boolean(data.farmerConfigured),
          buyerConfigured: Boolean(data.buyerConfigured),
        });
      }
    } catch {
      // ignore offline
    } finally {
      setIsLoadingStatus(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStatus();
    }
  }, [isOpen]);

  useEffect(() => {
    setPasswordInput('');
    setConfirmClaimInput('');
    setErrorMessage('');
    setSuccessNotice('');
    setIsChangingPassword(false);
  }, [isOpen, selectedRole]);

  if (!isOpen) return null;

  const isConfiguredForRole =
    selectedRole === 'farmer' ? roleStatus.farmerConfigured : roleStatus.buyerConfigured;

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage('');

    const trimmed = passwordInput.trim();
    if (trimmed.length < 4) {
      setErrorMessage(
        lang === 'hi'
          ? 'कृपया कम से कम 4 अक्षर या अंकों का पिन दर्ज करें।'
          : 'Please enter a passcode/PIN of at least 4 characters.'
      );
      return;
    }

    if (!isConfiguredForRole && trimmed !== confirmClaimInput.trim()) {
      setErrorMessage(
        lang === 'hi' ? 'पिन और पुष्टि पिन मेल नहीं खा रहे हैं।' : 'Passcode and confirmation do not match.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint = isConfiguredForRole ? '/api/role-lock/verify' : '/api/role-lock/claim';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: selectedRole, passcode: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data?.error || (lang === 'hi' ? 'सत्यापन विफल रहा।' : 'Authentication failed.'));
        await fetchStatus();
        return;
      }

      setSuccessNotice(
        lang === 'hi'
          ? `✓ सत्यापित! ${selectedRole === 'farmer' ? 'किसान' : 'खरीदार'} इंटरफ़ेस खुल रहा है...`
          : `✓ Verified! Opening ${selectedRole === 'farmer' ? 'Farmer' : 'Buyer'} interface...`
      );
      setTimeout(() => {
        onAuthenticate(selectedRole, data.token);
      }, 350);
    } catch {
      setErrorMessage(lang === 'hi' ? 'सर्वर से संपर्क नहीं हो सका।' : 'Could not connect to security server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeypadPress = (val: string) => {
    setErrorMessage('');
    if (val === 'DEL') {
      setPasswordInput((prev) => prev.slice(0, -1));
    } else if (val === 'CLR') {
      setPasswordInput('');
    } else if (passwordInput.length < 16) {
      setPasswordInput((prev) => prev + val);
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setChangeNotice('');

    if (newPwdInput.trim().length < 4) {
      setErrorMessage(
        lang === 'hi' ? 'नया पिन कम से कम 4 अक्षरों का होना चाहिए।' : 'New PIN must be at least 4 characters.'
      );
      return;
    }

    if (newPwdInput.trim() !== confirmPwdInput.trim()) {
      setErrorMessage(
        lang === 'hi' ? 'नया पिन और पुष्टि पिन मेल नहीं खा रहे।' : 'New PIN and confirmation do not match.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/role-lock/change', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: selectedRole,
          currentPasscode: currentPwdInput.trim(),
          newPasscode: newPwdInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data?.error || 'Failed to update PIN.');
        return;
      }

      setChangeNotice(lang === 'hi' ? '✓ नया पिन सुरक्षित रूप से अपडेट हो गया!' : '✓ PIN updated on server!');
      setTimeout(() => {
        setIsChangingPassword(false);
        setCurrentPwdInput('');
        setNewPwdInput('');
        setConfirmPwdInput('');
        setChangeNotice('');
      }, 1200);
    } catch {
      setErrorMessage('Could not reach security server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 dark:bg-black/85 backdrop-blur-md p-0 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-w-lg w-full p-5 sm:p-7 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-7 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto transition-colors sm:my-auto relative">
        {isDismissible && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 sm:top-4 sm:right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 min-h-11 min-w-11 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {/* Modal Header */}
        <div className="text-center mb-5">
          <div className="w-13 h-13 mx-auto rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-lg mb-3">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {lang === 'hi' ? 'डिवाइस भूमिका सुरक्षा लॉक' : 'Role Access Lock'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            {isConfiguredForRole
              ? lang === 'hi'
                ? 'प्रवेश करने के लिए अपना सुरक्षित पिन दर्ज करें'
                : 'Enter your configured passcode to unlock this interface'
              : lang === 'hi'
              ? 'पहली बार उपयोग: इस भूमिका के लिए अपना निजी पिन सेट करें'
              : 'First-time setup: create a private PIN for this role'}
          </p>
        </div>

        {/* Dual Role Selector Cards */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <button
            type="button"
            onClick={() => {
              setSelectedRole('farmer');
              setErrorMessage('');
            }}
            className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer relative ${
              selectedRole === 'farmer'
                ? 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/60 shadow-md ring-2 ring-emerald-500/20'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 opacity-75 hover:opacity-100'
            }`}
          >
            {selectedRole === 'farmer' && (
              <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                <Check className="w-3 h-3 stroke-[3]" />
              </span>
            )}
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs mb-2">
              <Sprout className="w-5 h-5" />
            </div>
            <strong className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white block">
              {lang === 'hi' ? '🌾 किसान भाई' : '🌾 Farmer'}
            </strong>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
              {lang === 'hi' ? 'मंडी भाव व शुद्ध बचत' : 'Mandi Rates & Cash'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedRole('buyer');
              setErrorMessage('');
            }}
            className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer relative ${
              selectedRole === 'buyer'
                ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/60 shadow-md ring-2 ring-indigo-500/20'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 opacity-75 hover:opacity-100'
            }`}
          >
            {selectedRole === 'buyer' && (
              <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                <Check className="w-3 h-3 stroke-[3]" />
              </span>
            )}
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs mb-2">
              <Building2 className="w-5 h-5" />
            </div>
            <strong className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white block">
              {lang === 'hi' ? '🏢 व्यापारी / खरीदार' : '🏢 Buyer / Trader'}
            </strong>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
              {lang === 'hi' ? 'थोक खरीद व मांग' : 'Bulk Lots & Demand'}
            </span>
          </button>
        </div>

        {isLoadingStatus ? (
          <div className="py-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            <span>{lang === 'hi' ? 'सुरक्षा स्थिति जांची जा रही है...' : 'Checking security lock status...'}</span>
          </div>
        ) : isChangingPassword && isConfiguredForRole ? (
          <form onSubmit={handleChangePasswordSubmit} className="space-y-3.5 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 mb-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  {lang === 'hi'
                    ? `${selectedRole === 'farmer' ? 'किसान' : 'खरीदार'} पिन बदलें`
                    : `Change ${selectedRole === 'farmer' ? 'Farmer' : 'Buyer'} PIN`}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setIsChangingPassword(false)}
                className="min-h-10 sm:min-h-7 px-2 text-xs sm:text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                {lang === 'hi' ? 'वापस' : 'Back'}
              </button>
            </div>

            {changeNotice && (
              <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>{changeNotice}</span>
              </div>
            )}

            {errorMessage && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                {lang === 'hi' ? 'वर्तमान पिन' : 'Current PIN'}
              </label>
              <input
                type="password"
                required
                value={currentPwdInput}
                onChange={(e) => setCurrentPwdInput(e.target.value)}
                placeholder={lang === 'hi' ? 'वर्तमान पिन दर्ज करें' : 'Enter current PIN'}
                className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-base sm:text-sm focus:outline-emerald-600 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                {lang === 'hi' ? 'नया पिन (न्यूनतम 4 अक्षर)' : 'New PIN (Min 4 chars)'}
              </label>
              <input
                type="password"
                required
                minLength={4}
                value={newPwdInput}
                onChange={(e) => setNewPwdInput(e.target.value)}
                placeholder={lang === 'hi' ? 'नया पिन' : 'New PIN'}
                className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-base sm:text-sm focus:outline-emerald-600 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                {lang === 'hi' ? 'नया पिन दोबारा दर्ज करें' : 'Confirm New PIN'}
              </label>
              <input
                type="password"
                required
                minLength={4}
                value={confirmPwdInput}
                onChange={(e) => setConfirmPwdInput(e.target.value)}
                placeholder={lang === 'hi' ? 'नया पिन दोबारा लिखें' : 'Confirm new PIN'}
                className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-base sm:text-sm focus:outline-emerald-600 text-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-11 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? '...' : lang === 'hi' ? 'नया पिन सुरक्षित करें' : 'Update PIN'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    {!isConfiguredForRole
                      ? lang === 'hi'
                        ? 'नया पिन सेट करें (कम से कम 4 अंक)'
                        : 'Set New Role PIN (min 4 chars)'
                      : selectedRole === 'farmer'
                      ? lang === 'hi'
                        ? 'किसान पिन दर्ज करें'
                        : 'Enter Farmer PIN'
                      : lang === 'hi'
                      ? 'खरीदार पिन दर्ज करें'
                      : 'Enter Buyer PIN'}
                  </span>
                </label>
              </div>

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder={lang === 'hi' ? 'कम से कम 4 अक्षर / अंक' : 'Enter 4+ digit/char PIN'}
                  autoFocus
                  className={`w-full pl-3.5 pr-11 py-3 text-base sm:text-lg font-mono font-bold rounded-2xl border bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white transition-all outline-none ${
                    errorMessage
                      ? 'border-rose-500 ring-2 ring-rose-500/20'
                      : 'border-slate-300 dark:border-slate-700 focus:border-emerald-600 dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-900'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 min-h-10 min-w-10 flex items-center justify-center cursor-pointer"
                  title={showPassword ? 'Hide PIN' : 'Show PIN'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {!isConfiguredForRole && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {lang === 'hi' ? 'पिन दोबारा दर्ज करें' : 'Confirm New PIN'}
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmClaimInput}
                  onChange={(e) => setConfirmClaimInput(e.target.value)}
                  placeholder={lang === 'hi' ? 'पुष्टि के लिए पिन दोबारा लिखें' : 'Re-enter PIN to confirm'}
                  className="w-full min-h-11 px-3.5 py-2.5 text-base font-mono font-bold rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-emerald-600"
                />
              </div>
            )}

            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successNotice && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{successNotice}</span>
              </div>
            )}

            {/* Touch-Friendly Numeric Keypad */}
            {isConfiguredForRole && (
              <div className="bg-slate-100/70 dark:bg-slate-800/50 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-700/60">
                <div className="grid grid-cols-3 gap-2">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleKeypadPress(digit)}
                      className="min-h-12 py-2.5 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-extrabold text-base shadow-2xs hover:bg-slate-50 dark:hover:bg-slate-600 active:scale-95 transition-all cursor-pointer"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleKeypadPress('CLR')}
                    className="min-h-12 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold text-xs hover:bg-slate-300 dark:hover:bg-slate-500 active:scale-95 transition-all cursor-pointer"
                  >
                    {lang === 'hi' ? 'साफ़' : 'Clear'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleKeypadPress('0')}
                    className="min-h-12 py-2.5 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-extrabold text-base shadow-2xs hover:bg-slate-50 dark:hover:bg-slate-600 active:scale-95 transition-all cursor-pointer"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={() => handleKeypadPress('DEL')}
                    className="min-h-12 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold text-xs hover:bg-slate-300 dark:hover:bg-slate-500 active:scale-95 transition-all cursor-pointer"
                  >
                    {lang === 'hi' ? 'हटाएं' : 'Delete'}
                  </button>
                </div>
              </div>
            )}

            {isConfiguredForRole && (
              <div className="flex items-center justify-end text-xs">
                <button
                  type="button"
                  onClick={() => setIsChangingPassword(true)}
                  className="min-h-10 sm:min-h-8 px-2 text-emerald-700 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
                >
                  {lang === 'hi' ? 'पिन बदलें' : 'Change PIN'}
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full py-3.5 px-4 rounded-2xl font-black text-sm text-white shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                selectedRole === 'farmer'
                  ? 'bg-emerald-700 hover:bg-emerald-800 shadow-emerald-700/25'
                  : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/25'
              }`}
            >
              <Unlock className="w-4 h-4" />
              <span>
                {!isConfiguredForRole
                  ? lang === 'hi'
                    ? 'पिन सेट करें और खोलें'
                    : 'Save PIN & Unlock'
                  : selectedRole === 'farmer'
                  ? lang === 'hi'
                    ? 'किसान इंटरफ़ेस खोलें'
                    : 'Unlock Farmer Interface'
                  : lang === 'hi'
                  ? 'खरीदार इंटरफ़ेस खोलें'
                  : 'Unlock Buyer Interface'}
              </span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          </form>
        )}

        {/* Footer Security Strip */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {lang === 'hi' ? 'सर्वर-सत्यापित एन्क्रिप्टेड पिन सुरक्षा' : 'Server-verified salted PIN protection'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
