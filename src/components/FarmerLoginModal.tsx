/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useFarmer } from '../context/FarmerContext.tsx';
import { SupportedLanguage } from '../types.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import { validateEmailAddress } from '../utils/emailValidation.ts';
import {
  User,
  X,
  ShieldCheck,
  Loader2,
  Mail,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface FarmerLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: SupportedLanguage;
  onLoginSuccess?: () => void;
}

export const FarmerLoginModal: React.FC<FarmerLoginModalProps> = ({
  isOpen,
  onClose,
  lang,
  onLoginSuccess,
}) => {
  const { loginWithGoogle, loginWithMobile } = useFarmer();
  const t = TRANSLATIONS[lang];

  const [phoneNumber, setPhoneNumber] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [farmerName, setFarmerName] = useState('');
  const [villageName, setVillageName] = useState('');
  const [districtName, setDistrictName] = useState('');
  const [stateName] = useState('Telangana');
  const [otpStep, setOtpStep] = useState(false);
  const [otpValue, setOtpValue] = useState('');
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [devSandboxOtp, setDevSandboxOtp] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const emailCheck = emailInput.trim() ? validateEmailAddress(emailInput) : null;

  // Real Firebase Google Sign-In
  const handleGoogleLogin = async () => {
    try {
      setIsSubmitting(true);
      setErrorMsg('');
      const signedIn = await loginWithGoogle();
      if (signedIn) {
        onClose();
        onLoginSuccess?.();
      }
    } catch (err: unknown) {
      console.warn('Google sign-in warning:', err);
      const errMsg = err instanceof Error ? err.message : '';
      if (errMsg.toLowerCase().includes('email')) {
        setErrorMsg(
          lang === 'hi'
            ? 'चयनित गूगल खाते में मान्य और सत्यापित ईमेल आईडी उपलब्ध नहीं है।'
            : errMsg
        );
      } else {
        setErrorMsg(
          lang === 'hi'
            ? 'गूगल लॉगिन पॉपअप अवरुद्ध हुआ या विफल रहा। कृपया नीचे मोबाइल OTP व ईमेल का उपयोग करें।'
            : 'Google Sign-in popup was blocked or failed. Use Mobile OTP + Email below.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setErrorMsg(
        lang === 'hi'
          ? 'कृपया मान्य 10-अंकीय भारतीय मोबाइल नंबर दर्ज करें।'
          : 'Please enter a valid 10-digit Indian mobile number.'
      );
      return;
    }

    const clientEmailResult = validateEmailAddress(emailInput);
    if (!clientEmailResult.valid) {
      setErrorMsg(
        (lang === 'hi' ? clientEmailResult.errorHi : clientEmailResult.errorEn) ||
          'Please enter a valid email ID.'
      );
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    setOtpNotice(null);
    setDevSandboxOtp(null);

    try {
      const emailCheckRes = await fetch('/api/auth/validate-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: clientEmailResult.normalized }),
      });
      const emailCheckData = await emailCheckRes.json();
      if (!emailCheckRes.ok || !emailCheckData?.valid) {
        setErrorMsg(
          emailCheckData?.error ||
            (lang === 'hi'
              ? 'यह ईमेल डोमेन मान्य नहीं है। कृपया सही ईमेल आईडी लिखें।'
              : 'This email domain could not be verified. Please enter a valid email ID.')
        );
        return;
      }

      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone, email: clientEmailResult.normalized }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'Could not issue OTP.');
        return;
      }

      setEmailInput(clientEmailResult.normalized);
      setOtpStep(true);
      if (data.deliveryMode === 'sms_gateway') {
        setOtpNotice(
          lang === 'hi'
            ? `आपके मोबाइल +91 ${cleanPhone} पर 6-अंकीय SMS OTP भेज दिया गया है।`
            : `6-digit SMS OTP dispatched to +91 ${cleanPhone}. Valid for 5 minutes.`
        );
      } else {
        setOtpNotice(
          lang === 'hi'
            ? `टेस्ट सैंडबॉक्स मोड: SMS गेटवे सेट न होने के कारण 6-अंकीय सुरक्षा कोड नीचे दिखाया गया है।`
            : `Dev Sandbox Mode (no SMS gateway configured): 6-digit challenge expires in 5 min.`
        );
        if (data.devOtpPreview) {
          setDevSandboxOtp(String(data.devOtpPreview));
        }
      }
    } catch {
      setErrorMsg(lang === 'hi' ? 'OTP सेवा से संपर्क नहीं हो सका।' : 'Could not reach OTP verification service.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    const clientEmailResult = validateEmailAddress(emailInput);
    if (!clientEmailResult.valid) {
      setErrorMsg(
        (lang === 'hi' ? clientEmailResult.errorHi : clientEmailResult.errorEn) ||
          'Please enter a valid email ID.'
      );
      return;
    }
    if (!otpValue || otpValue.trim().length < 6) {
      setErrorMsg(lang === 'hi' ? 'कृपया 6-अंकीय OTP कोड दर्ज करें।' : 'Please enter the 6-digit verification OTP.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg('');
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone, code: otpValue.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data?.verified) {
        setErrorMsg(data?.error || (lang === 'hi' ? 'अमान्य OTP कोड।' : 'Invalid or expired OTP code.'));
        return;
      }

      await loginWithMobile(
        cleanPhone,
        farmerName,
        villageName,
        districtName,
        stateName,
        'male',
        clientEmailResult.normalized
      );
      onClose();
      onLoginSuccess?.();
    } catch (err) {
      console.error(err);
      setErrorMsg(lang === 'hi' ? 'लॉगिन में त्रुटि हुई।' : 'Error completing mobile sign-in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-w-lg w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shadow-xs shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                {lang === 'hi' ? 'किसान खाता लॉगिन' : 'Farmer Account Sign In'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'hi'
                  ? 'गूगल क्लाउड सिंक या मोबाइल OTP से सुरक्षित लॉगिन करें'
                  : 'Sign in with Google Cloud Sync or verified Mobile OTP'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-xl cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Google Auth Button */}
        <div className="mt-4 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2">
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isSubmitting}
            className="w-full min-h-12 flex items-center justify-center gap-3 py-3 px-4 border border-slate-300 dark:border-slate-700 hover:border-slate-400 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold text-sm rounded-xl transition-all shadow-xs cursor-pointer disabled:opacity-60"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>{lang === 'hi' ? 'गूगल खाते से लॉगिन करें (Cloud Sync)' : 'Continue with Google'}</span>
          </button>
          <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
            {lang === 'hi'
              ? 'गूगल लॉगिन में आप अपना सही और सत्यापित ईमेल खाता चुन सकेंगे'
              : 'Choose and verify your active Gmail / Google account on sign-in'}
          </p>
        </div>

        {/* Divider */}
        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200 dark:border-slate-800" />
          </div>
          <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-wider">
            <span className="bg-white dark:bg-slate-900 px-3 text-slate-400">
              {lang === 'hi' ? 'या मोबाइल OTP से लॉगिन करें' : 'Or sign in with Mobile OTP'}
            </span>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs">
            {errorMsg}
          </div>
        )}

        {/* Server-Verified Mobile OTP Login */}
        <div>
            {!otpStep ? (
              <form onSubmit={handleRequestOtp} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.farmerName}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Srinivas Rao"
                    value={farmerName}
                    onChange={(e) => setFarmerName(e.target.value)}
                    className="w-full min-h-11 px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.mobileNumber}
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      required
                      maxLength={10}
                      placeholder="9876543210"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="w-full min-h-11 px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-r-xl text-base sm:text-sm font-semibold tabular-nums focus:outline-emerald-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'hi' ? 'ईमेल आईडी (Email ID — सत्यापन अनिवार्य)' : 'Email ID (Verified)'}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      required
                      placeholder="e.g. name@gmail.com"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      className={`w-full min-h-11 pl-9 pr-3.5 py-2.5 border bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600 ${
                        emailCheck
                          ? emailCheck.valid
                            ? 'border-emerald-500 dark:border-emerald-600'
                            : 'border-amber-400 dark:border-amber-600'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    />
                  </div>
                  {emailCheck && (
                    <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                      {emailCheck.valid ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{lang === 'hi' ? 'ईमेल प्रारूप सही है' : 'Email format valid'}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-semibold">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{lang === 'hi' ? emailCheck.errorHi : emailCheck.errorEn}</span>
                        </span>
                      )}
                      {emailCheck.suggestedEmail && (
                        <button
                          type="button"
                          onClick={() => {
                            setEmailInput(emailCheck.suggestedEmail!);
                            setErrorMsg('');
                          }}
                          className="font-bold text-emerald-700 dark:text-emerald-400 underline cursor-pointer shrink-0"
                        >
                          {lang === 'hi' ? 'सुधारें' : 'Fix typo'}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t.village}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Nelakondapalli"
                      value={villageName}
                      onChange={(e) => setVillageName(e.target.value)}
                      className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t.district}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Khammam"
                      value={districtName}
                      onChange={(e) => setDistrictName(e.target.value)}
                      className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-base sm:text-sm focus:outline-emerald-600"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-12 mt-2 py-3 px-4 bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white font-bold text-sm rounded-xl transition-colors shadow-xs cursor-pointer flex items-center justify-center gap-2"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{lang === 'hi' ? 'ईमेल जांचें व 6-अंकीय OTP भेजें' : 'Verify Email & Send 6-Digit OTP'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl border border-emerald-100 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap font-bold">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>+91 {phoneNumber.replace(/\D/g, '')}</span>
                    </span>
                    {emailInput && (
                      <span className="text-[11px] font-mono text-emerald-800 dark:text-emerald-300">
                        ✉️ {emailInput}
                      </span>
                    )}
                  </div>
                  {otpNotice && <p className="text-[11px] opacity-90">{otpNotice}</p>}
                  {devSandboxOtp && (
                    <div className="pt-1 flex items-center justify-between text-[11px] font-mono bg-white/80 dark:bg-slate-900/70 px-2.5 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-700">
                      <span>Sandbox Code: <strong>{devSandboxOtp}</strong></span>
                      <button
                        type="button"
                        onClick={() => setOtpValue(devSandboxOtp)}
                        className="min-h-9 px-2 text-emerald-800 dark:text-emerald-300 underline font-sans font-bold cursor-pointer"
                      >
                        Fill Code
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.enterOtp}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    autoFocus
                    placeholder="6-digit OTP"
                    value={otpValue}
                    onChange={(e) => setOtpValue(e.target.value.replace(/\D/g, ''))}
                    className="w-full min-h-12 px-4 py-2.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl text-lg font-bold tracking-widest text-center tabular-nums focus:outline-emerald-600"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep(false);
                      setOtpValue('');
                      setDevSandboxOtp(null);
                      setErrorMsg('');
                    }}
                    className="min-h-11 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {lang === 'hi' ? 'वापस जाएं' : 'Back'}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 min-h-12 py-3 px-4 bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white font-bold text-sm rounded-xl transition-colors shadow-xs cursor-pointer"
                  >
                    {isSubmitting ? 'Verifying...' : (lang === 'hi' ? 'सत्यापित कर लॉगिन करें' : 'Verify & Sign In')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
  );
};
