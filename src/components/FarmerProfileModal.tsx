/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { useFarmer } from '../context/FarmerContext.tsx';
import { AVATAR_OPTIONS } from '../data/demoFarmers.ts';
import { SupportedLanguage } from '../types.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import { validateEmailAddress } from '../utils/emailValidation.ts';
import {
  User,
  Camera,
  MapPin,
  Truck,
  Check,
  X,
  Trash2,
  Calendar,
  LogOut,
  Trophy,
  BookOpen,
  Upload,
  BadgeCheck,
  ShieldCheck,
  Sparkles,
  RefreshCw,
} from 'lucide-react';

interface FarmerProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: SupportedLanguage;
}

export const FarmerProfileModal: React.FC<FarmerProfileModalProps> = ({ isOpen, onClose, lang }) => {
  const { farmer, updateFarmerProfile, logout, dispatches, deleteDispatch } = useFarmer();
  const t = TRANSLATIONS[lang];

  const [activeTab, setActiveTab] = useState<'details' | 'dispatches'>('details');
  const [name, setName] = useState(farmer?.name || '');
  const [gender, setGender] = useState<'male' | 'female'>(farmer?.gender === 'female' ? 'female' : 'male');
  const [phone, setPhone] = useState(farmer?.phone || '');
  const [email, setEmail] = useState(farmer?.email || '');
  const [emailError, setEmailError] = useState('');
  const [village, setVillage] = useState(farmer?.village || '');
  const [district, setDistrict] = useState(farmer?.district || '');
  const [state, setState] = useState(farmer?.state || 'Telangana');
  const [landSizeAcres, setLandSizeAcres] = useState(farmer?.landSizeAcres || 5);
  const [kisanId, setKisanId] = useState(farmer?.kisanId || '');
  const [hasTractor, setHasTractor] = useState(farmer?.hasTractor ?? true);
  const [selectedPhoto, setSelectedPhoto] = useState(farmer?.photoUrl || AVATAR_OPTIONS[0].url);
  const [photoNotice, setPhotoNotice] = useState<string>('');
  const [photoError, setPhotoError] = useState<string>('');
  const [isSavedNotice, setIsSavedNotice] = useState(false);

  // Live Camera state
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Sync state whenever farmer changes
  useEffect(() => {
    if (farmer) {
      setName(farmer.name);
      setGender(farmer.gender === 'female' ? 'female' : 'male');
      setPhone(farmer.phone);
      setEmail(farmer.email || '');
      setEmailError('');
      setVillage(farmer.village);
      setDistrict(farmer.district);
      setState(farmer.state);
      setLandSizeAcres(farmer.landSizeAcres);
      setKisanId(farmer.kisanId);
      setHasTractor(farmer.hasTractor);
      if (farmer.photoUrl) {
        setSelectedPhoto(farmer.photoUrl);
      }
    }
  }, [farmer]);

  // Clean up camera on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  if (!isOpen || !farmer) return null;

  // Immediate photo selection & real-time app update
  const handleSelectAvatar = async (url: string) => {
    setSelectedPhoto(url);
    if (farmer) {
      await updateFarmerProfile({ photoUrl: url });
      setPhotoNotice(lang === 'hi' ? '✓ प्रोफ़ाइल फ़ोटो तुरंत अपडेट हो गई!' : '✓ Profile photo updated instantly across the app!');
      setTimeout(() => setPhotoNotice(''), 3500);
    }
  };

  const compressImage = (img: HTMLImageElement, maxDimension = 400): string => {
    const canvas = document.createElement('canvas');
    let width = img.width;
    let height = img.height;
    if (width > height) {
      if (width > maxDimension) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      }
    } else {
      if (height > maxDimension) {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }
    canvas.width = Math.max(width, 100);
    canvas.height = Math.max(height, 100);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.82);
    }
    return '';
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setPhotoNotice('');
        setPhotoError(lang === 'hi' ? 'कृपया एक वैध फ़ोटो चुनें।' : 'Please select a valid image file.');
        return;
      }
      setPhotoError('');
      const reader = new FileReader();
      reader.onload = (event) => {
        const rawSrc = event.target?.result as string;
        if (!rawSrc) return;
        const img = new Image();
        img.onload = async () => {
          const compressedPhoto = compressImage(img, 360) || rawSrc;
          setSelectedPhoto(compressedPhoto);
          if (farmer) {
            await updateFarmerProfile({ photoUrl: compressedPhoto });
            setPhotoNotice(lang === 'hi' ? '✓ कस्टम फ़ोटो तुरंत अपलोड व अपडेट हो गई!' : '✓ Custom photo uploaded & updated instantly!');
            setTimeout(() => setPhotoNotice(''), 3500);
          }
        };
        img.src = rawSrc;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStartCamera = async () => {
    try {
      setPhotoError('');
      setIsCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.warn('Camera could not be started:', err);
      setIsCameraActive(false);
      setPhotoNotice('');
      setPhotoError(lang === 'hi' ? 'कैमरा खोलने में असमर्थ। कृपया कैमरा अनुमति जांचें।' : 'Could not open camera. Please grant camera permission.');
    }
  };

  const handleStopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const handleCaptureCamera = async () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      const targetDim = 360;
      canvas.width = targetDim;
      canvas.height = targetDim;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const vidW = videoRef.current.videoWidth || 400;
        const vidH = videoRef.current.videoHeight || 400;
        const minDim = Math.min(vidW, vidH);
        const sx = (vidW - minDim) / 2;
        const sy = (vidH - minDim) / 2;
        ctx.drawImage(videoRef.current, sx, sy, minDim, minDim, 0, 0, targetDim, targetDim);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        setSelectedPhoto(dataUrl);
        handleStopCamera();
        if (farmer) {
          await updateFarmerProfile({ photoUrl: dataUrl });
          setPhotoNotice(lang === 'hi' ? '✓ कैमरे से खींची फ़ोटो तुरंत अपडेट हो गई!' : '✓ Camera photo captured & updated across the app!');
          setTimeout(() => setPhotoNotice(''), 3500);
        }
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    let normalizedEmail = '';
    if (email.trim()) {
      const check = validateEmailAddress(email);
      if (!check.valid) {
        setEmailError(
          (lang === 'hi' ? check.errorHi : check.errorEn) || 'Please enter a valid email ID.'
        );
        return;
      }
      normalizedEmail = check.normalized;
      setEmail(normalizedEmail);
    }
    setEmailError('');

    await updateFarmerProfile({
      name,
      gender,
      phone,
      email: normalizedEmail,
      village,
      district,
      state,
      landSizeAcres: Number(landSizeAcres),
      kisanId,
      hasTractor,
      photoUrl: selectedPhoto,
    });
    setIsSavedNotice(true);
    setTimeout(() => setIsSavedNotice(false), 3000);
  };

  const formatRupees = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Math.round(val));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-2xl w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="relative">
              <img
                src={selectedPhoto || AVATAR_OPTIONS[0].url}
                alt={farmer.name}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border-2 border-emerald-600 shadow-xs"
              />
              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                  {farmer.name}
                </h3>
                <span className="text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-800">
                  {farmer.gender === 'female' ? (lang === 'hi' ? 'महिला किसान' : 'Female Farmer') : (lang === 'hi' ? 'किसान भाई' : 'Male Farmer')}
                </span>
                {farmer.idVerification?.status === 'verified' && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 px-2 py-0.5 rounded border border-blue-300 dark:border-blue-800">
                    <BadgeCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>{farmer.idVerification.idType.toUpperCase()} Verified</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono">{farmer.kisanId}</span> · {farmer.village}, {farmer.district} ({farmer.state})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                await logout();
                onClose();
              }}
              className="min-h-11 sm:min-h-8 flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/40 rounded-lg transition-colors cursor-pointer"
              title={t.logout}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">{t.logout}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {photoError && (
          <div className="mt-3 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-2">
            <span>{photoError}</span>
            <button type="button" onClick={() => setPhotoError('')} className="min-h-9 min-w-9 flex items-center justify-center font-bold cursor-pointer">
              ✕
            </button>
          </div>
        )}

        {/* Tab switch: Details vs Mandi Bahi-Khata */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg mt-4 mb-5">
          <button
            type="button"
            onClick={() => setActiveTab('details')}
            className={`flex-1 min-h-11 sm:min-h-9 py-2 text-xs font-semibold rounded-md transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'details'
                ? 'bg-white dark:bg-slate-700 text-emerald-950 dark:text-emerald-200 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>{t.farmerProfile}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('dispatches')}
            className={`flex-1 min-h-11 sm:min-h-9 py-2 text-xs font-semibold rounded-md transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'dispatches'
                ? 'bg-white dark:bg-slate-700 text-emerald-950 dark:text-emerald-200 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>
              {t.kisanBook} ({dispatches.length})
            </span>
          </button>
        </div>

        {isSavedNotice && (
          <div className="p-3 mb-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{t.profileSaved}</span>
          </div>
        )}

        {/* Tab 1: Farmer Details Form */}
        {activeTab === 'details' && (
          <form onSubmit={handleSave} className="space-y-4">
            {/* Photo Selection Row */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {lang === 'hi' ? 'प्रोफ़ाइल फ़ोटो (तुरंत अपडेट करें)' : 'Profile Photo (Click to Update Instantly)'}
                </label>
                {photoNotice && (
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 animate-in fade-in flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{photoNotice}</span>
                  </span>
                )}
              </div>

              {/* Live Camera Viewfinder if active */}
              {isCameraActive && (
                <div className="mb-4 p-3 rounded-2xl bg-slate-900 border border-emerald-500 shadow-xl space-y-3">
                  <div className="relative rounded-xl overflow-hidden aspect-square max-w-[280px] mx-auto bg-black">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 border-2 border-dashed border-emerald-400/70 rounded-full m-6 pointer-events-none" />
                  </div>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleCaptureCamera}
                      className="min-h-11 sm:min-h-9 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      <span>{lang === 'hi' ? 'फ़ोटो खींचे' : 'Take Photo'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleStopCamera}
                      className="min-h-11 sm:min-h-9 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-all cursor-pointer"
                    >
                      {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {AVATAR_OPTIONS.map((opt) => (
                  <div
                    key={opt.id}
                    onClick={() => handleSelectAvatar(opt.url)}
                    className={`relative cursor-pointer rounded-xl p-1 border-2 transition-all ${
                      selectedPhoto === opt.url
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <img
                      src={opt.url}
                      alt={opt.label}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-lg object-cover"
                    />
                    {selectedPhoto === opt.url && (
                      <span className="absolute top-1 right-1 bg-emerald-600 text-white rounded-full p-0.5 shadow-xs">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                ))}

                {/* Upload Custom File */}
                <label className="w-16 h-16 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/40 flex flex-col items-center justify-center cursor-pointer transition-colors text-slate-600 dark:text-slate-300 hover:text-emerald-800 dark:hover:text-emerald-300" title="Upload from Device">
                  <Upload className="w-4 h-4 mb-0.5" />
                  <span className="text-[10px] font-semibold">{lang === 'hi' ? 'अपलोड' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                {/* In-app Camera Capture Button */}
                <button
                  type="button"
                  onClick={handleStartCamera}
                  className="w-16 h-16 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/40 flex flex-col items-center justify-center cursor-pointer transition-colors text-slate-600 dark:text-slate-300 hover:text-emerald-800 dark:hover:text-emerald-300"
                  title="Take Photo with Camera"
                >
                  <Camera className="w-4 h-4 mb-0.5" />
                  <span className="text-[10px] font-semibold">{lang === 'hi' ? 'कैमरा' : 'Camera'}</span>
                </button>
              </div>
            </div>

            {/* Gender Preference Toggle */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {lang === 'hi' ? 'किसान प्रोफ़ाइल लिंग प्राथमिकता' : 'Farmer Gender Preference'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGender('male')}
                  className={`min-h-11 sm:min-h-9 py-2 px-3 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    gender === 'male'
                      ? 'border-emerald-600 bg-emerald-100/70 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 shadow-2xs'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>👨🌾</span>
                  <span>{lang === 'hi' ? 'किसान भाई' : 'Male Farmer'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGender('female')}
                  className={`min-h-11 sm:min-h-9 py-2 px-3 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    gender === 'female'
                      ? 'border-emerald-600 bg-emerald-100/70 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 shadow-2xs'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>👩🌾</span>
                  <span>{lang === 'hi' ? 'महिला किसान' : 'Female Farmer'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.farmerName}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-11 sm:min-h-9 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm focus:outline-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.mobileNumber}
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full min-h-11 sm:min-h-9 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm tabular-nums focus:outline-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === 'hi' ? 'ईमेल आईडी (Email ID)' : 'Email ID'}
                </label>
                <input
                  type="email"
                  inputMode="email"
                  placeholder="name@gmail.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                  className={`w-full min-h-11 sm:min-h-9 px-3.5 py-2 border bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm focus:outline-emerald-600 ${
                    emailError
                      ? 'border-rose-500 dark:border-rose-600'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                />
                {emailError && (
                  <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                    {emailError}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.village}
                </label>
                <input
                  type="text"
                  required
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="w-full min-h-11 sm:min-h-9 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm focus:outline-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.district}
                </label>
                <input
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full min-h-11 sm:min-h-9 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm focus:outline-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.state}
                </label>
                <input
                  type="text"
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full min-h-11 sm:min-h-9 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm focus:outline-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.kisanIdLabel}
                </label>
                <input
                  type="text"
                  value={kisanId}
                  onChange={(e) => setKisanId(e.target.value)}
                  className="w-full min-h-11 sm:min-h-9 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm font-semibold focus:outline-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.landHolding}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0.1"
                  step="0.1"
                  value={landSizeAcres}
                  onChange={(e) => setLandSizeAcres(parseFloat(e.target.value) || 0)}
                  className="w-full min-h-11 sm:min-h-9 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm tabular-nums focus:outline-emerald-600"
                />
              </div>

              <div className="flex items-center sm:pt-5">
                <label className="flex items-center gap-2.5 cursor-pointer min-h-11">
                  <input
                    type="checkbox"
                    checked={hasTractor}
                    onChange={(e) => setHasTractor(e.target.checked)}
                    className="w-5 h-5 sm:w-4 sm:h-4 text-emerald-600 rounded border-slate-300 dark:border-slate-700 focus:ring-emerald-500"
                  />
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {t.hasTractorLabel}
                  </span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="min-h-11 sm:min-h-9 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                {t.close}
              </button>
              <button
                type="submit"
                className="min-h-11 sm:min-h-9 px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs rounded-lg transition-colors shadow-xs cursor-pointer"
              >
                {t.saveProfile}
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Mandi Bahi-Khata (Saved Dispatches) */}
        {activeTab === 'dispatches' && (
          <div className="space-y-3">
            {dispatches.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-6">
                <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
                  {t.noDispatchesYet}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {dispatches.map((disp) => (
                  <div
                    key={disp.id}
                    className="p-3.5 bg-slate-50 dark:bg-slate-800/70 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-600 transition-colors flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-sm font-bold text-slate-900 dark:text-white">
                          {disp.cropName}
                        </strong>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          ({new Intl.NumberFormat('en-IN').format(disp.quantityKg || (disp.quantityQtl ? disp.quantityQtl * 100 : 0))} kg)
                        </span>
                      </div>
                      <div className="text-xs text-emerald-800 dark:text-emerald-400 font-semibold mt-0.5 flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5 text-amber-500" />
                        <span>{disp.mandiName || disp.bestMandi}</span>
                        <span>·</span>
                        <span className="text-emerald-950 dark:text-emerald-200 font-bold tabular-nums">
                          {formatRupees(disp.netPayout || disp.bestNetReturn || 0)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>{disp.date || disp.dispatchDate || disp.createdAt.slice(0, 10)}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteDispatch(disp.id)}
                      className="min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer shrink-0"
                      title={t.deleteRecord}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
