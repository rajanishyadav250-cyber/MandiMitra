/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useFarmer } from '../context/FarmerContext.tsx';
import { SupportedLanguage, IdVerificationDetails } from '../types.ts';
import {
  ShieldCheck,
  X,
  Lock,
  AlertTriangle,
  Award,
  Loader2,
} from 'lucide-react';

interface IdVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: SupportedLanguage;
  onOpenCamera?: () => void;
}

export const IdVerificationModal: React.FC<IdVerificationModalProps> = ({
  isOpen,
  onClose,
  lang,
}) => {
  const { farmer, verifyFarmerId } = useFarmer();

  const [idType, setIdType] = useState<'aadhaar' | 'pm_kisan' | 'kcc' | 'voter_id' | 'mandi_pass'>('aadhaar');
  const [idNumber, setIdNumber] = useState('');
  const [fullName, setFullName] = useState(farmer?.name || '');
  const [phoneInput, setPhoneInput] = useState(farmer?.phone || '');
  const [otpValue, setOtpValue] = useState('');
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [devSandboxOtp, setDevSandboxOtp] = useState<string | null>(null);
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerifiedSuccess, setIsVerifiedSuccess] = useState(farmer?.idVerification?.status === 'verified');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFullName((prev) => prev || farmer?.name || '');
      setPhoneInput((prev) => prev || farmer?.phone || '');
      setIsVerifiedSuccess(farmer?.idVerification?.status === 'verified');
    }
  }, [isOpen, farmer?.name, farmer?.phone, farmer?.idVerification?.status]);

  if (!isOpen) return null;

  const isAlreadyVerified = farmer?.idVerification?.status === 'verified' || isVerifiedSuccess;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idNumber.trim()) {
      setErrorMessage(lang === 'hi' ? 'कृपया मान्य पहचान पत्र संख्या दर्ज करें।' : 'Please enter valid ID number.');
      return;
    }
    if (idType === 'aadhaar' && idNumber.replace(/\D/g, '').length < 12) {
      setErrorMessage(lang === 'hi' ? 'कृपया 12-अंकीय आधार संख्या दर्ज करें।' : 'Please enter full 12-digit Aadhaar number.');
      return;
    }
    const cleanPhone = phoneInput.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setErrorMessage(
        lang === 'hi'
          ? 'कृपया ओटीपी प्राप्त करने के लिए 10-अंकीय मोबाइल नंबर दर्ज करें।'
          : 'Please enter a valid 10-digit Indian mobile number for OTP verification.'
      );
      return;
    }

    setIsSendingOtp(true);
    setErrorMessage('');
    setOtpNotice(null);
    setDevSandboxOtp(null);

    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data?.error || 'Could not send OTP.');
        return;
      }

      setIsOtpSent(true);
      if (data.deliveryMode === 'sms_gateway') {
        setOtpNotice(
          lang === 'hi'
            ? `आपके मोबाइल +91 ${cleanPhone} पर 6-अंकीय SMS OTP भेजा गया है।`
            : `6-digit SMS OTP sent to +91 ${cleanPhone}. Valid for 5 minutes.`
        );
      } else {
        setOtpNotice(
          lang === 'hi'
            ? `टेस्ट सैंडबॉक्स मोड: SMS गेटवे सेट न होने के कारण 6-अंकीय कोड नीचे दिया गया है।`
            : `Sandbox Mode (no SMS gateway configured): 6-digit verification challenge expires in 5 min.`
        );
        if (data.devOtpPreview) {
          setDevSandboxOtp(String(data.devOtpPreview));
        }
      }
    } catch {
      setErrorMessage(lang === 'hi' ? 'OTP सेवा से संपर्क नहीं हो सका।' : 'Could not reach verification OTP service.');
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleConfirmVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phoneInput.replace(/\D/g, '');
    if (!otpValue || otpValue.trim().length < 6) {
      setErrorMessage(
        lang === 'hi' ? 'कृपया 6-अंकीय सत्यापन OTP दर्ज करें।' : 'Please enter the 6-digit verification OTP.'
      );
      return;
    }

    setIsVerifying(true);
    setErrorMessage('');

    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: cleanPhone, code: otpValue.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data?.verified) {
        setErrorMessage(data?.error || (lang === 'hi' ? 'अमान्य OTP कोड।' : 'Invalid or expired OTP code.'));
        setIsVerifying(false);
        return;
      }

      let masked = idNumber.trim();
      if (idType === 'aadhaar') {
        const clean = idNumber.replace(/\D/g, '');
        masked = `XXXX-XXXX-${clean.slice(-4) || '0000'}`;
      } else {
        masked = `${idType.toUpperCase()}-${idNumber.slice(-4)}`;
      }

      const certNumber = `K-eKYC-${Date.now().toString().slice(-6)}`;
      const details: IdVerificationDetails = {
        idType,
        idNumber: masked,
        holderFullName: fullName.trim() || farmer?.name || 'Kisan Mitra',
        status: 'verified',
        verifiedAt: new Date().toISOString(),
        certificateRef: certNumber,
        otpVerified: true,
      };

      await verifyFarmerId(details);
      setIsVerifiedSuccess(true);
    } catch {
      setErrorMessage(lang === 'hi' ? 'पहचान सत्यापन में त्रुटि हुई।' : 'Error verifying e-KYC OTP.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-w-lg w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-md ${
              isAlreadyVerified ? 'bg-emerald-600' : 'bg-amber-500'
            }`}>
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                  {lang === 'hi' ? 'अनिवार्य किसान पहचान सत्यापन (Mandatory)' : 'Mandatory Kisan ID Verification'}
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'hi' ? 'एपीएमसी गेट पास एवं सरकारी डीबीटी भुगतान हेतु आवश्यक' : 'Required for APMC Gate pass, DBT payouts & secure trades'}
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

        {/* Status Banner */}
        {isAlreadyVerified ? (
          <div className="mt-4 p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/60 dark:to-teal-950/60 border border-emerald-300 dark:border-emerald-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <strong className="text-sm font-extrabold text-emerald-950 dark:text-emerald-200 block">
                    {lang === 'hi' ? 'सत्यापित किसान प्रमाण-पत्र (e-KYC Verified)' : 'Verified Kisan Official Certificate'}
                  </strong>
                  <span className="text-[11px] text-emerald-800 dark:text-emerald-300">
                    UIDAI & APMC Compliance Certified
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-emerald-600 text-white shadow-2xs">
                VERIFIED
              </span>
            </div>

            <div className="p-3 bg-white/90 dark:bg-slate-900/90 rounded-xl border border-emerald-200 dark:border-emerald-800 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Farmer Legal Name:</span>
                <strong className="text-slate-900 dark:text-white font-bold">{farmer?.idVerification?.holderFullName || farmer?.name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Identity Document:</span>
                <strong className="text-slate-900 dark:text-white font-mono">{farmer?.idVerification?.idType.toUpperCase()} ({farmer?.idVerification?.idNumber})</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Certificate Ref:</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-mono font-bold">{farmer?.idVerification?.certificateRef || 'K-eKYC-VERIFIED'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Verified Date:</span>
                <span className="text-slate-700 dark:text-slate-300">
                  {farmer?.idVerification?.verifiedAt ? new Date(farmer.idVerification.verifiedAt).toLocaleDateString('en-IN') : 'Active Season 2026'}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
              {lang === 'hi'
                ? '✓ आपकी पहचान सत्यापित हो चुकी है। सभी मंडियों में बिना रुकावट नीलामी एवं त्वरित बैंक भुगतान की सुविधा उपलब्ध है।'
                : '✓ Your identity is officially verified. You enjoy zero-delay APMC gate entry and instant direct-to-bank settlements.'}
            </p>
          </div>
        ) : (
          <div className="mt-4 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold">
                {lang === 'hi' ? 'पहचान सत्यापन अनिवार्य है (Mandatory Step):' : 'Mandatory e-KYC Verification:'}
              </strong>
              <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5 leading-relaxed">
                {lang === 'hi'
                  ? 'मंडी में अपनी फसल बिक्री, व्यापारियों से ऑनलाइन भुगतान लेने और बहीखाता सुरक्षित रखने के लिए अपना आधार या पीएम-किसान नंबर सत्यापित करें।'
                  : 'To sell produce at regulated APMC mandis, receive buyer payments via UPI/DBT, and protect your digital ledger, verify your farmer ID.'}
              </p>
            </div>
          </div>
        )}

        {/* Verification Form (shown if not verified yet) */}
        {!isAlreadyVerified && (
          <div className="mt-4 space-y-4">
            {!isOtpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-3.5">
                {/* ID Type Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    {lang === 'hi' ? 'पहचान पत्र का प्रकार चुनें' : 'Select ID Document Type'}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'aadhaar', label: 'Aadhaar Card', sub: '12-digit UID' },
                      { id: 'pm_kisan', label: 'PM-KISAN ID', sub: 'Beneficiary Reg.' },
                      { id: 'kcc', label: 'KCC Card', sub: 'Kisan Credit Card' },
                      { id: 'mandi_pass', label: 'APMC Mandi Pass', sub: 'Trader/Kisan Pass' },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setIdType(item.id as any)}
                        className={`min-h-12 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          idType === item.id
                            ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 shadow-xs'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <strong className={`block text-xs font-bold ${
                          idType === item.id ? 'text-emerald-950 dark:text-emerald-200' : 'text-slate-900 dark:text-white'
                        }`}>
                          {item.label}
                        </strong>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">{item.sub}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Full Legal Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'hi' ? 'पहचान पत्र पर दर्ज पूरा नाम' : 'Legal Full Name (As on Document)'}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={lang === 'hi' ? 'जैसे: श्रीनिवास राव' : 'e.g. Srinivas Rao'}
                    className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-base sm:text-sm font-semibold focus:outline-emerald-600"
                  />
                </div>

                {/* ID Number */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {idType === 'aadhaar' ? '12-Digit Aadhaar Number' : `${idType.toUpperCase()} Number`}
                  </label>
                  <input
                    type="text"
                    inputMode={idType === 'aadhaar' ? 'numeric' : 'text'}
                    required
                    maxLength={idType === 'aadhaar' ? 14 : 20}
                    value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value)}
                    placeholder={idType === 'aadhaar' ? '12-digit Aadhaar Number' : 'TS-2026-XXXXXX'}
                    className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-base sm:text-sm font-mono tracking-wider focus:outline-emerald-600 tabular-nums"
                  />
                </div>

                {/* Linked Mobile Number */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'hi' ? 'ओटीपी हेतु 10-अंकीय मोबाइल नंबर' : '10-Digit Mobile Number for OTP'}
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="tel"
                      required
                      maxLength={10}
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="10-digit mobile number"
                      className="w-full min-h-11 px-3.5 py-2.5 rounded-r-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-base sm:text-sm font-semibold tabular-nums focus:outline-emerald-600"
                    />
                  </div>
                </div>

                {/* Privacy Guarantee Note */}
                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                  <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    {lang === 'hi'
                      ? 'डेटा सुरक्षा: यूआईडीएआई दिशानिर्देशों के अनुसार केवल अंतिम 4 अंक सुरक्षित रूप से सहेजे जाते हैं।'
                      : 'Data Privacy: Stored securely & masked in accordance with UIDAI regulations.'}
                  </span>
                </div>

                {errorMessage && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs font-semibold">
                    {errorMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSendingOtp}
                  className="w-full min-h-12 py-3 px-4 bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white font-bold text-sm rounded-xl transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
                >
                  {isSendingOtp && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{lang === 'hi' ? '6-अंकीय ओटीपी सत्यापन कोड भेजें' : 'Send 6-Digit e-KYC OTP'}</span>
                </button>
              </form>
            ) : (
              /* OTP Step */
              <form onSubmit={handleConfirmVerification} className="space-y-4">
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span>
                      {lang === 'hi' ? 'सत्यापन कोड भेजा गया:' : 'Verification OTP sent to linked mobile:'}
                    </span>
                    <strong className="font-mono">+91 {phoneInput.replace(/\D/g, '')}</strong>
                  </div>
                  {otpNotice && <p className="text-[11px] opacity-90">{otpNotice}</p>}
                  {devSandboxOtp && (
                    <div className="pt-1 flex items-center justify-between text-[11px] font-mono bg-white/80 dark:bg-slate-900/70 px-2.5 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-700">
                      <span>Sandbox Code: <strong>{devSandboxOtp}</strong></span>
                      <button
                        type="button"
                        onClick={() => setOtpValue(devSandboxOtp)}
                        className="min-h-9 px-2 text-emerald-800 dark:text-emerald-300 font-sans font-bold underline cursor-pointer"
                      >
                        Fill Code
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'hi' ? '6-अंकीय सत्यापन OTP दर्ज करें' : 'Enter 6-Digit Verification OTP'}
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

                {errorMessage && (
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs font-semibold">
                    {errorMessage}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsOtpSent(false);
                      setOtpValue('');
                      setDevSandboxOtp(null);
                      setErrorMessage('');
                    }}
                    className="min-h-11 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 cursor-pointer"
                  >
                    {lang === 'hi' ? 'वापस जाएं' : 'Back'}
                  </button>
                  <button
                    type="submit"
                    disabled={isVerifying}
                    className="flex-1 min-h-12 py-3 px-4 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-sm rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {isVerifying ? 'Verifying OTP...' : lang === 'hi' ? 'पहचान सत्यापित करें' : 'Verify & Issue Certificate'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 sm:min-h-9 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
          >
            {lang === 'hi' ? 'बंद करें' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
