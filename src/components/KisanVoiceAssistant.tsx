/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { SupportedLanguage, Crop, Mandi, PermissionStatusType } from '../types.ts';
import { reverseGeocodeLocation } from '../services/realWorldService.ts';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Sparkles,
  X,
  Send,
  RotateCcw,
  Bot,
  User,
  Check,
  TrendingUp,
  Target,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
  MapPin,
  Store,
  Phone,
  Navigation,
  Clock,
  Award,
  ExternalLink,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Building2,
} from 'lucide-react';

interface VoiceMessage {
  id: string;
  sender: 'farmer' | 'ai';
  text: string;
  timestamp: string;
  action?: {
    type: 'set_target_price' | 'select_crop';
    value: any;
    label: string;
  };
}

interface KisanVoiceAssistantProps {
  lang: SupportedLanguage;
  currentCrop: Crop;
  markets: Mandi[];
  farmerProfile?: any;
  currentLocation?: { label: string; lat?: number; lng?: number };
  minPriceThreshold: number;
  onSetMinPriceThreshold: (price: number) => void;
  onSelectCrop?: (cropId: string) => void;
  isOpen: boolean;
  onClose: () => void;
  micPermission?: PermissionStatusType;
  onRequestMicPermission?: () => Promise<PermissionStatusType | void>;
}

const SPEECH_LANG_MAP: Record<SupportedLanguage, string> = {
  hi: 'hi-IN',
  pa: 'pa-IN',
  mr: 'mr-IN',
  te: 'te-IN',
  gu: 'gu-IN',
  bn: 'bn-IN',
  ta: 'ta-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  or: 'hi-IN', // Odia speech recognition fallback
  en: 'en-IN',
};

const WELCOME_MESSAGES: Record<SupportedLanguage, string> = {
  hi: 'राम राम किसान भाई! मैं आपका "किसान साथी AI" हूँ। अपनी भाषा में बोलकर या नीचे दिए बटनों से ताजा भाव, न्यूनतम लक्ष्य भाव या ढुलाई खर्च पूछें।',
  pa: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਕਿਸਾਨ ਵੀਰ ਜੀ! ਮੈਂ ਤੁਹਾਡਾ "ਕਿਸਾਨ ਮਿੱਤਰ AI" ਹਾਂ। ਬੋਲ ਕੇ ਮੰਡੀ ਭਾਅ, ਟੀਚਾ ਭਾਅ ਜਾਂ ਢੁਆਈ ਬਾਰੇ ਪੁੱਛੋ।',
  mr: 'राम राम शेतकरी मित्रा! मी तुमचा "शेतकरी मित्र AI" आहे. बोलून बाजार भाव, लक्ष्य भाव किंवा वाहतूक खर्च विचारा.',
  te: 'నమస్కారం రైతు సోదరా! నేను మీ "రైతు మిత్ర AI"ని. మాట్లాడి మార్కెట్ ధరలు, లక్ష్య ధర లేదా రవాణా ఖర్చులను అడగండి.',
  gu: 'નમસ્તે ખેડૂત મિત્ર! હું આપનો "ખેડૂત મિત્ર AI" છું. બોલીને મંડી ભાવ, લક્ષ્ય ભાવ કે પરિવહન ખર્ચ વિશે પૂછો.',
  bn: 'নমস্কার কৃষক বন্ধু! আমি আপনার "কৃষক মিত্র AI"। কথা বলে বাজারের দর, টার্গেট দর বা পরিবহন খরচ জানুন।',
  ta: 'வணக்கம் விவசாய தோழரே! நான் உங்கள் "விவசாய நண்பன் AI". பேசி சந்தை விலை மற்றும் போக்குவரத்து செலவுகளை கேட்கலாம்.',
  kn: 'ನಮಸ್ಕಾರ ರೈತ ಮಿತ್ರರೇ! ನಾನು ನಿಮ್ಮ "ರೈತ ಮಿತ್ರ AI". ಮಾತನಾಡಿ ಮಾರುಕಟ್ಟೆ ದರ, ಗುರಿ ಬೆಲೆ ಅಥವಾ ಸಾರಿಗೆ ವೆಚ್ಚ ಕೇಳಿ.',
  ml: 'നമസ്കാരം കർഷക സുഹൃത്തേ! ഞാൻ നിങ്ങളുടെ "കിസാൻ മിത്ര AI" ആണ്. സംസാരിച്ച് മാർക്കറ്റ് വിലകളും വിവരങ്ങളും അറിയാം.',
  or: 'ନମସ୍କାର କୃଷକ ଭାଇ! ମୁଁ ଆପଣଙ୍କ "କୃଷକ ମିତ୍ର AI"। କହିକି ମଣ୍ଡି ଦର ଏବଂ ପରିବହନ ଖର୍ଚ୍ଚ ପଚାରନ୍ତୁ।',
  en: 'Hello Farmer Friend! I am your "Kisan Mitra AI". Speak or tap below to check mandi rates, target prices, or transport freight.',
};

const MULTILINGUAL_QUICK_CHIPS: Record<SupportedLanguage, { label: string; query: string }[]> = {
  hi: [
    { label: '🏪 नजदीकी दुकान व लोकेशन', query: 'मेरी वर्तमान लोकेशन से सबसे नजदीकी दुकान का नाम, काउंटर, फोन नंबर और पता बताएं?' },
    { label: '📞 दुकान का समय व संपर्क', query: 'मंडी की प्रमाणित दुकान का खुलने का समय, लाइसेंस और भुगतान की जानकारी दें' },
    { label: '🌾 सबसे ऊंचा भाव कहाँ है?', query: 'आज मेरी फसल का सबसे ऊंचा भाव किस मंडी में है?' },
    { label: '🎯 न्यूनतम लक्ष्य सेट करें', query: 'मेरी फसल का न्यूनतम लक्ष्य भाव ₹28 सेट करें' },
    { label: '🚚 सबसे कम ढुलाई भाड़ा', query: 'सबसे कम वाहन ढुलाई खर्च किस मंडी का है?' },
    { label: '🔒 भाव लॉक कैसे करें?', query: 'मंडी में आज का भाव कैसे लॉक करें?' },
  ],
  pa: [
    { label: '🏪 ਨੇੜਲੀ ਦੁਕਾਨ ਤੇ ਲੋਕੇਸ਼ਨ', query: 'ਮੇਰੀ ਮੌਜੂਦਾ ਲੋਕੇਸ਼ਨ ਤੋਂ ਸਭ ਤੋਂ ਨੇੜਲੀ ਦੁਕਾਨ ਦਾ ਪਤਾ, ਕਾਊਂਟਰ ਅਤੇ ਫ਼ੋਨ ਨੰਬਰ ਦੱਸੋ?' },
    { label: '🌾 ਸਭ ਤੋਂ ਉੱਚਾ ਭਾਅ ਕਿੱਥੇ ਹੈ?', query: 'ਅੱਜ ਮੇਰੀ ਫਸਲ ਦਾ ਸਭ ਤੋਂ ਉੱਚਾ ਭਾਅ ਕਿਹੜੀ ਮੰਡੀ ਵਿੱਚ ਹੈ?' },
    { label: '🎯 ਟੀਚਾ ਭਾਅ ਸੈੱਟ ਕਰੋ', query: 'ਫਸਲ ਦਾ ਨਿਊਨਤਮ ਟੀਚਾ ਭਾਅ ₹28 ਸੈੱਟ ਕਰੋ' },
    { label: '🚚 ਸਭ ਤੋਂ ਘੱਟ ਢੁਆਈ ਖਰਚਾ', query: 'ਸਭ ਤੋਂ ਘੱਟ ਢੁਆਈ ਖਰਚਾ ਕਿਹੜੀ ਮੰਡੀ ਦਾ ਹੈ?' },
  ],
  mr: [
    { label: '🏪 जवळचे दुकान व पत्ता', query: 'माझ्या सध्याच्या लोकेशनपासून सर्वात जवळचे दुकान, काउंटर आणि फोन नंबर सांगा?' },
    { label: '🌾 सर्वात जास्त भाव कुठे आहे?', query: 'आज माझ्या पिकाचा सर्वात जास्त भाव कोणत्या बाजारात आहे?' },
    { label: '🎯 किमान लक्ष्य सेट करा', query: 'पिकाचा किमान लक्ष्य भाव ₹28 सेट करा' },
    { label: '🚚 कमी वाहतूक खर्च', query: 'सर्वात कमी वाहतूक खर्च कोणत्या बाजारपेठेत आहे?' },
  ],
  te: [
    { label: '🏪 దగ్గరి దుకాణం & లొకేషన్', query: 'నా ప్రస్తుత లొకేషన్ నుండి దగ్గరలోని దుకాణం, కౌంటర్ మరియు ఫోన్ నంబర్ చెప్పండి?' },
    { label: '🌾 అత్యధిక ధర ఎక్కడ ఉంది?', query: 'నేడు నా పంటకు ఏ మార్కెట్లో అత్యధిక ధర లభిస్తుంది?' },
    { label: '🎯 కనీస ధర లక్ష్యం సెట్ చేయండి', query: 'పంట కనీస ధర లక్ష్యం ₹28 సెట్ చేయండి' },
    { label: '🚚 తక్కువ రవాణా ఛార్జీ', query: 'అతి తక్కువ రవాణా ఖర్చు ఏ మార్కెట్లో ఉంది?' },
  ],
  gu: [
    { label: '🏪 નજીકની દુકાન અને લોકેશન', query: 'મારા હાલના લોકેશનથી સૌથી નજીકની દુકાન, કાઉન્ટર અને ફોન નંબર જણાવો?' },
    { label: '🌾 સૌથી ઊંચો ભાવ ક્યાં છે?', query: 'આજે પાકનો સૌથી ઊંચો ભાવ કઈ મંડીમાં છે?' },
    { label: '🎯 લક્ષ્ય ભાવ સેટ કરો', query: 'પાક માટે ન્યૂનતમ લક્ષ્ય ભાવ ₹28 સેટ કરો' },
    { label: '🚚 ઓછો પરિવહન ખર્ચ', query: 'સૌથી ઓછો પરિવહન ખર્ચ કઈ મંડીનો છે?' },
  ],
  bn: [
    { label: '🏪 কাছের দোকান ও লোকেশন', query: 'আমার বর্তমান লোকেশন থেকে সবচেয়ে কাছের দোকান, কাউন্টার এবং ফোন নম্বর বলুন?' },
    { label: '🌾 সর্বোচ্চ দাম কোথায়?', query: 'আজ আমার ফসলের সর্বোচ্চ দাম কোন বাজারে?' },
    { label: '🎯 টার্গেট দর সেট করুন', query: 'ফসলের ন্যূনতম টার্গেট দর ₹28 সেট করুন' },
    { label: '🚚 কম পরিবহন খরচ', query: 'কোন বাজারে সবচেয়ে কম পরিবহন খরচ?' },
  ],
  ta: [
    { label: '🏪 அருகிலுள்ள கடை & இடம்', query: 'எனது தற்போதைய இடத்திற்கு அருகிலுள்ள கடை, கவுண்டர் மற்றும் தொலைபேசி எண் சொல்லுங்கள்?' },
    { label: '🌾 அதிக விலை எங்கே?', query: 'இன்று என் பயிருக்கு அதிக விலை எந்த சந்தையில் கிடைக்கிறது?' },
    { label: '🎯 இலக்கு விலை அமைக்கவும்', query: 'குறைந்தபட்ச இலக்கு விலை ₹28 அமைக்கவும்' },
    { label: '🚚 குறைந்த போக்குவரத்து செலவு', query: 'குறைந்த போக்குவரத்து செலவு எந்த சந்தையில்?' },
  ],
  kn: [
    { label: '🏪 ಹತ್ತಿರದ ಅಂಗಡಿ ಮತ್ತು ಸ್ಥಳ', query: 'ನನ್ನ ಪ್ರಸ್ತುತ ಸ್ಥಳದಿಂದ ಹತ್ತಿರದ ಅಂಗಡಿ, ಕೌಂಟರ್ ಮತ್ತು ಫೋನ್ ಸಂಖ್ಯೆ ತಿಳಿಸಿ?' },
    { label: '🌾 ಗರಿಷ್ಠ ಬೆಲೆ ಎಲ್ಲಿ?', query: 'ಇಂದು ನನ್ನ ಬೆಳೆಗೆ ಯಾವ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಗರಿಷ್ಠ ಬೆಲೆ ಸಿಗುತ್ತದೆ?' },
    { label: '🎯 ಗುರಿ ಬೆಲೆ ನಿಗದಿಪಡಿಸಿ', query: 'ಕನಿಷ್ಠ ಗುರಿ ಬೆಲೆ ₹28 ನಿಗದಿಪಡಿಸಿ' },
    { label: '🚚 ಕಡಿಮೆ ಸಾರಿಗೆ ವೆಚ್ಚ', query: 'ಯಾವ ಮಾರುಕಟ್ಟೆಗೆ ಸಾರಿಗೆ ವೆಚ್ಚ ಕಡಿಮೆ?' },
  ],
  ml: [
    { label: '🏪 അടുത്തുള്ള കട & ലൊക്കേഷൻ', query: 'എന്റെ ഇപ്പോഴത്തെ ലൊക്കേഷനിൽ നിന്ന് അടുത്തുള്ള കട, കൗണ്ടർ, ഫോൺ നമ്പർ എന്നിവ പറയൂ?' },
    { label: '🌾 ഏറ്റവും ഉയർന്ന വില എവിടെ?', query: 'ഇന്ന് എന്റെ വിളയ്ക്ക് ഏറ്റവും ഉയർന്ന വില എവിടെയാണ്?' },
    { label: '🎯 ലക്ഷ്യവില നിശ്ചയിക്കുക', query: 'കുറഞ്ഞ ലക്ഷ്യവില ₹28 നിശ്ചയിക്കുക' },
    { label: '🚚 കുറഞ്ഞ യാത്രാക്കൂലി', query: 'ഏറ്റവും കുറഞ്ഞ ഗതാഗതച്ചെലവ് എവിടെയാണ്?' },
  ],
  or: [
    { label: '🏪 ନିକଟସ୍ଥ ଦୋକାନ ଓ ଠିକଣା', query: 'ମୋର ବର୍ତ୍ତମାନର ଲୋକେସନରୁ ନିକଟସ୍ଥ ଦୋକାନ, କାଉଣ୍ଟର ଏବଂ ଫୋନ୍ ନମ୍ବର କୁହନ୍ତୁ?' },
    { label: '🌾 ସବୁଠୁ ଅଧିକ ଦର କେଉଁଠି?', query: 'ଆଜି ମୋ ଫସଲର ସବୁଠୁ ଅଧିକ ଦର କେଉଁ ମଣ୍ଡିରେ?' },
    { label: '🎯 ଟାର୍ଗେଟ ଦର ସେଟ କରନ୍ତୁ', query: 'ଫସଲର ସର୍ବନିମ୍ନ ଟାର୍ଗେଟ ଦର ₹28 ସେଟ କରନ୍ତୁ' },
    { label: '🚚 କମ ପରିବହନ ଖର୍ଚ୍ଚ', query: 'କେଉଁ ମଣ୍ଡିରେ ସବୁଠୁ କମ ପରିବହନ ଖର୍ଚ୍ଚ?' },
  ],
  en: [
    { label: '🏪 Nearest Shop & Location', query: 'Show my current location and nearest verified shop details, counter, phone, and address' },
    { label: '📞 Shop Hours & License', query: 'What are the opening hours, APMC license, and contact details of the mandi shop?' },
    { label: '🌾 Highest price mandi?', query: 'Which mandi offers the highest price today?' },
    { label: '🎯 Set target ₹28/kg', query: 'Set my minimum target price to ₹28 per kg' },
    { label: '🚚 Lowest transport cost?', query: 'Which market has the lowest transport freight?' },
  ],
};

function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export const KisanVoiceAssistant: React.FC<KisanVoiceAssistantProps> = ({
  lang,
  currentCrop,
  markets,
  farmerProfile,
  currentLocation: propLocation,
  minPriceThreshold,
  onSetMinPriceThreshold,
  onSelectCrop,
  isOpen,
  onClose,
  micPermission = 'prompt',
  onRequestMicPermission,
}) => {
  const [activeLang, setActiveLang] = useState<SupportedLanguage>(lang);
  const [micStatus, setMicStatus] = useState<PermissionStatusType>(micPermission);
  const [micError, setMicError] = useState<string | null>(null);
  const [isRequestingMic, setIsRequestingMic] = useState(false);

  const defaultLocationLabel =
    propLocation?.label ||
    [farmerProfile?.village, farmerProfile?.district, farmerProfile?.state].filter(Boolean).join(', ') ||
    'नेलाकोंडपल्ली, खम्मम (तेलंगाना)';

  const [currentLocation, setCurrentLocation] = useState<{
    label: string;
    lat: number;
    lng: number;
    source: 'gps' | 'profile';
  }>({
    label: defaultLocationLabel,
    lat: propLocation?.lat ?? 17.1167,
    lng: propLocation?.lng ?? 79.9833,
    source: 'profile',
  });
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [showLocationShopPanel, setShowLocationShopPanel] = useState(true);
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);

  useEffect(() => {
    setMicStatus(micPermission);
  }, [micPermission]);

  // Sync activeLang if external lang changes
  useEffect(() => {
    setActiveLang(lang);
  }, [lang]);

  // Update profile/prop fallback location if GPS isn't overriding it
  useEffect(() => {
    if (currentLocation.source === 'profile') {
      const label =
        propLocation?.label ||
        [farmerProfile?.village, farmerProfile?.district, farmerProfile?.state].filter(Boolean).join(', ') ||
        'नेलाकोंडपल्ली, खम्मम (तेलंगाना)';
      setCurrentLocation((prev) => ({
        ...prev,
        label,
        lat: propLocation?.lat ?? prev.lat,
        lng: propLocation?.lng ?? prev.lng,
      }));
    }
  }, [propLocation?.label, propLocation?.lat, propLocation?.lng, farmerProfile?.village, farmerProfile?.district, farmerProfile?.state]);

  const detectCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError(
        activeLang === 'hi'
          ? 'इस डिवाइस में GPS उपलब्ध नहीं है — प्रोफ़ाइल स्थान उपयोग हो रहा है।'
          : 'GPS unavailable on this device — using profile location.'
      );
      return;
    }

    setIsDetectingLocation(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let resolvedLabel = `${lat.toFixed(3)}°N, ${lng.toFixed(3)}°E`;

        try {
          const geo = await reverseGeocodeLocation(lat, lng);
          if (geo) {
            const formatted = [geo.village, geo.district, geo.state].filter(Boolean).join(', ');
            if (formatted) resolvedLabel = formatted;
          }
        } catch {
          // Keep coordinate label fallback
        }

        setCurrentLocation({
          label: resolvedLabel,
          lat,
          lng,
          source: 'gps',
        });
        setIsDetectingLocation(false);
      },
      () => {
        setLocationError(
          activeLang === 'hi'
            ? 'GPS लोकेशन नहीं मिल सकी। प्रोफ़ाइल स्थान दिख रहा है।'
            : 'Could not read GPS location. Showing saved area.'
        );
        setIsDetectingLocation(false);
      },
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 60000 }
    );
  };

  // Auto-detect GPS silently if browser geolocation permission is already granted
  useEffect(() => {
    if (!isOpen || typeof navigator === 'undefined') return;
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((perm) => {
          if (perm.state === 'granted') {
            detectCurrentLocation();
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  // Flatten all verified mandi shops sorted by distance from current location
  const shopEntries = React.useMemo(() => {
    const list: {
      shop: NonNullable<Mandi['buyers']>[number];
      mandi: Mandi;
      distanceKm: number;
      directionsUrl: string;
    }[] = [];

    for (const mandi of markets || []) {
      const dist =
        currentLocation.source === 'gps' && typeof mandi.lat === 'number' && typeof mandi.lng === 'number'
          ? calculateDistanceKm(currentLocation.lat, currentLocation.lng, mandi.lat, mandi.lng)
          : mandi.distanceKm;

      const directionsUrl = `https://www.google.com/maps/dir/?api=1&origin=${currentLocation.lat},${currentLocation.lng}&destination=${mandi.lat},${mandi.lng}`;

      for (const shop of mandi.buyers || []) {
        list.push({
          shop,
          mandi,
          distanceKm: dist,
          directionsUrl,
        });
      }
    }

    return list.sort((a, b) => a.distanceKm - b.distanceKm);
  }, [markets, currentLocation]);

  const activeShopEntry =
    shopEntries.find((entry) => entry.shop.id === selectedShopId) || shopEntries[0] || null;

  const [messages, setMessages] = useState<VoiceMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'ai',
      text: WELCOME_MESSAGES[lang] || WELCOME_MESSAGES.hi,
      timestamp: 'Just now',
    },
  ]);

  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const msgCounterRef = useRef<number>(0);
  const isSendingRef = useRef<boolean>(false);
  const handleSendMessageRef = useRef<(queryText: string) => Promise<void>>(async () => {});

  const createUniqueId = (prefix: string) => {
    msgCounterRef.current += 1;
    return `${prefix}-${Date.now()}-${msgCounterRef.current}-${Math.random().toString(36).slice(2, 6)}`;
  };

  // Update welcome message when user changes assistant language
  const handleAssistantLangChange = (newLang: SupportedLanguage) => {
    setActiveLang(newLang);
    setMessages((prev) => [
      ...prev,
      {
        id: createUniqueId('lang-switch'),
        sender: 'ai',
        text: WELCOME_MESSAGES[newLang] || WELCOME_MESSAGES.hi,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);

  // Initialize Web Speech Recognition with activeLang
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = SPEECH_LANG_MAP[activeLang] || 'hi-IN';

        recognition.onstart = () => {
          setIsListening(true);
        };

        recognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          if (transcript) {
            handleSendMessageRef.current(transcript);
          }
        };

        recognition.onerror = (event: any) => {
          console.warn('Speech recognition error:', event.error);
          setIsListening(false);
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setMicStatus('denied');
            setMicError(
              activeLang === 'hi'
                ? 'माइक्रोफ़ोन की अनुमति अस्वीकार की गई है। कृपया ब्राउज़र सेटिंग या पॉप-अप में माइक की अनुमति दें।'
                : 'Microphone permission was denied. Please allow mic access in your browser bar to speak.'
            );
          } else if (event.error === 'audio-capture') {
            setMicError(
              activeLang === 'hi'
                ? 'कोई माइक्रोफ़ोन नहीं मिला। कृपया अपना माइक जांचें।'
                : 'No microphone detected on this device.'
            );
          }
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
      } else {
        setSpeechSupported(false);
      }
    }
  }, [activeLang]);

  // Scroll to bottom on message update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Stop speaking when modal closes
  useEffect(() => {
    if (!isOpen && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [isOpen]);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      return;
    }
    try {
      window.speechSynthesis.cancel(); // Stop any previous speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = SPEECH_LANG_MAP[activeLang] || 'hi-IN';
      utterance.rate = 0.95; // slightly slower for better farmer comprehension
      utterance.pitch = 1.0;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('Speech synthesis unavailable:', err);
      setIsSpeaking(false);
    }
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const requestMicrophoneAccess = async (): Promise<boolean> => {
    setIsRequestingMic(true);
    setMicError(null);
    try {
      if (onRequestMicPermission) {
        const res = await onRequestMicPermission();
        if (res === 'granted') {
          setMicStatus('granted');
          return true;
        }
        if (res === 'denied' || res === 'unsupported') {
          setMicStatus(res);
          setMicError(
            activeLang === 'hi'
              ? 'माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया ब्राउज़र में "Allow Microphone" चुनें।'
              : 'Microphone access blocked. Please allow microphone in browser settings.'
          );
          return false;
        }
      }
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        setMicStatus('granted');
        return true;
      }
      setMicStatus('unsupported');
      return false;
    } catch {
      setMicStatus('denied');
      setMicError(
        activeLang === 'hi'
          ? 'माइक्रोफ़ोन अनुमति रद्द की गई। बोलने के लिए ब्राउज़र के ताले (🔒) आइकन से माइक Allow करें।'
          : 'Microphone permission denied. Click the lock icon in your address bar to allow Microphone.'
      );
      return false;
    } finally {
      setIsRequestingMic(false);
    }
  };

  const toggleListening = async () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      stopSpeaking();
      if (micStatus !== 'granted') {
        const granted = await requestMicrophoneAccess();
        if (!granted) return;
      }
      try {
        if (recognitionRef.current) {
          recognitionRef.current.lang = SPEECH_LANG_MAP[activeLang] || 'hi-IN';
          recognitionRef.current.start();
        } else {
          // If speech recognition not available, prompt user
          setInputText(activeLang === 'hi' ? 'आज गेहूं का सबसे अच्छा भाव क्या है?' : 'What is the best wheat price today?');
        }
      } catch (e) {
        console.warn('Failed to start speech recognition', e);
        setIsListening(false);
      }
    }
  };

  const handleSendMessage = async (queryText: string) => {
    const textToSend = queryText.trim();
    if (!textToSend || isLoading || isSendingRef.current) return;
    isSendingRef.current = true;

    const userMsg: VoiceMessage = {
      id: createUniqueId('user'),
      sender: 'farmer',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    let replyText = '';
    let suggestedAction: VoiceMessage['action'] | undefined = undefined;

    try {
      // Sanitize payload to keep it ultra-lightweight and prevent payload bloat
      const safeFarmerInfo = farmerProfile ? {
        name: farmerProfile.name,
        village: farmerProfile.village,
        district: farmerProfile.district,
        state: farmerProfile.state,
      } : null;

      const safeCropInfo = currentCrop ? {
        id: currentCrop.id,
        nameHi: currentCrop.nameHi,
        nameEn: currentCrop.nameEn,
        mspPerQuintal: currentCrop.mspPerQuintal,
      } : null;

      const safeMarkets = (markets || []).slice(0, 15).map((m) => ({
        id: m.id,
        name: m.name,
        pricePerKg: m.pricePerKg,
        distanceKm:
          currentLocation.source === 'gps' && typeof m.lat === 'number' && typeof m.lng === 'number'
            ? calculateDistanceKm(currentLocation.lat, currentLocation.lng, m.lat, m.lng)
            : m.distanceKm,
        transportCost: m.transportCost,
        lat: m.lat,
        lng: m.lng,
        operatingHours: m.operatingHours,
        auctionTime: m.auctionTime,
        gateQueueMins: m.gateQueueMins,
        currentStatus: m.currentStatus,
        contactOfficerPhone: m.contactOfficerPhone,
        buyers: (m.buyers || []).slice(0, 4).map((b) => ({
          id: b.id,
          name: b.name,
          type: b.type,
          typeLabelEn: b.typeLabelEn,
          typeLabelHi: b.typeLabelHi,
          apmcLicenseNo: b.apmcLicenseNo,
          rating: b.rating,
          paymentSpeedLabelEn: b.paymentSpeedLabelEn,
          paymentSpeedLabelHi: b.paymentSpeedLabelHi,
          contactPerson: b.contactPerson,
          contactPhone: b.contactPhone,
          procurementCounter: b.procurementCounter,
        })),
      }));

      const res = await fetch('/api/voice-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          lang: activeLang,
          currentCrop: safeCropInfo,
          markets: safeMarkets,
          farmerProfile: safeFarmerInfo,
          currentLocation: {
            label: currentLocation.label,
            lat: currentLocation.lat,
            lng: currentLocation.lng,
            source: currentLocation.source,
          },
          minPriceThreshold,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        replyText = data.reply || '';
      } else {
        throw new Error('Server returned error');
      }

      // Check if message implies setting target price
      const numberMatch = textToSend.match(/(\d{2,4})/);
      if (
        (textToSend.includes('लक्ष्य') || textToSend.includes('target') || textToSend.includes('सेट') || textToSend.includes('ਟੀਚਾ') || textToSend.includes('లక్ష్యం')) &&
        numberMatch
      ) {
        const parsed = parseInt(numberMatch[1], 10);
        const pricePerKg = parsed > 100 ? Math.round(parsed / 100) : parsed;
        suggestedAction = {
          type: 'set_target_price',
          value: pricePerKg,
          label: `🎯 Set Target Price ₹${pricePerKg}/kg`,
        };
      }
    } catch (e) {
      console.warn('Voice assistant fallback triggered:', e);
      // Client-side fallback with shop & current location awareness
      const qLower = textToSend.toLowerCase();
      const asksShopOrLoc =
        qLower.includes('shop') ||
        qLower.includes('dukan') ||
        qLower.includes('location') ||
        qLower.includes('address') ||
        qLower.includes('contact') ||
        qLower.includes('phone') ||
        qLower.includes('counter') ||
        qLower.includes('license') ||
        qLower.includes('दुकान') ||
        qLower.includes('लोकेशन') ||
        qLower.includes('पता') ||
        qLower.includes('संपर्क') ||
        qLower.includes('नंबर') ||
        qLower.includes('रास्ता') ||
        qLower.includes('समय');

      if (asksShopOrLoc && activeShopEntry) {
        const { shop, mandi, distanceKm } = activeShopEntry;
        replyText =
          activeLang === 'hi'
            ? `आपकी वर्तमान लोकेशन "${currentLocation.label}" है। सबसे नजदीकी प्रमाणित दुकान "${shop.name}" (${mandi.name}, ${distanceKm} किमी दूर) में ${shop.procurementCounter} पर है। संपर्क: ${shop.contactPerson} (${shop.contactPhone}), लाइसेंस: ${shop.apmcLicenseNo}, समय: ${mandi.operatingHours}।`
            : `Your current location is "${currentLocation.label}". Nearest verified shop is "${shop.name}" at ${shop.procurementCounter} in ${mandi.name} (${distanceKm} km away). Contact ${shop.contactPerson} at ${shop.contactPhone}, License ${shop.apmcLicenseNo}, Hours: ${mandi.operatingHours}.`;
      } else {
        const best = [...markets].sort((a, b) => b.pricePerKg - a.pricePerKg)[0];
        replyText =
          activeLang === 'hi'
            ? `किसान भाई, आज ${currentCrop.nameHi || currentCrop.nameEn} का सबसे ऊंचा भाव ${best?.name || 'मंडी'} में ₹${best?.pricePerKg || 25}/kg मिल रहा है। आपका न्यूनतम लक्ष्य भाव ₹${minPriceThreshold}/kg तय है।`
            : `Kisan friend, today's highest rate for ${currentCrop.nameEn} is ₹${best?.pricePerKg || 25}/kg at ${best?.name || 'APMC'}. Your target price is ₹${minPriceThreshold}/kg.`;
      }
    } finally {
      isSendingRef.current = false;
      setIsLoading(false);
    }

    if (replyText) {
      const aiMsg: VoiceMessage = {
        id: createUniqueId('ai'),
        sender: 'ai',
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        action: suggestedAction,
      };
      setMessages((prev) => [...prev, aiMsg]);
      speakText(replyText);
    }
  };

  handleSendMessageRef.current = handleSendMessage;

  const availableLanguages: { code: SupportedLanguage; label: string }[] = [
    { code: 'hi', label: 'हिन्दी' },
    { code: 'pa', label: 'ਪੰਜਾਬੀ' },
    { code: 'mr', label: 'मराठी' },
    { code: 'te', label: 'తెలుగు' },
    { code: 'gu', label: 'ગુજરાતી' },
    { code: 'bn', label: 'বাংলা' },
    { code: 'ta', label: 'தமிழ்' },
    { code: 'kn', label: 'ಕನ್ನಡ' },
    { code: 'ml', label: 'മലയാളം' },
    { code: 'or', label: 'ଓଡ଼ିଆ' },
    { code: 'en', label: 'English' },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl max-w-lg w-full h-[92dvh] sm:h-[90vh] max-h-[92dvh] sm:max-h-[760px] shadow-2xl border border-emerald-300 dark:border-emerald-800 flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 text-white flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-black shadow-md">
                <Bot className="w-6 h-6" />
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 border-2 border-emerald-900 rounded-full" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-white">
                  {activeLang === 'hi' ? 'किसान साथी AI (Voice Assistant)' : 'Kisan Mitra AI Voice'}
                </h3>
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/30 text-emerald-100 border border-emerald-400/30">
                  Multilingual AI
                </span>
              </div>
              <p className="text-[11px] text-emerald-100/90">
                {activeLang === 'hi'
                  ? 'अपनी भाषा में बोलकर पूछें · भाव, लक्ष्य व मुनाफा'
                  : 'Speak in your language · Rates, target & net returns'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isSpeaking && (
              <button
                type="button"
                onClick={stopSpeaking}
                className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 flex items-center justify-center rounded-xl bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
                title="Stop Speaking / आवाज रोकें"
              >
                <VolumeX className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 11 Indian Languages Voice Selector Bar */}
        <div className="px-3 py-2 bg-emerald-900/90 text-white border-b border-emerald-700/60 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
            <span>🗣️</span>
            <span>भाषा:</span>
          </span>
          {availableLanguages.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => handleAssistantLangChange(l.code)}
              className={`min-h-9 sm:min-h-7 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0 ${
                activeLang === l.code
                  ? 'bg-amber-400 text-slate-950 shadow-xs ring-1 ring-amber-300'
                  : 'bg-emerald-800/80 text-emerald-100 hover:bg-emerald-700'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        {/* Live Context Banner */}
        <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/60 border-b border-emerald-100 dark:border-emerald-900/60 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200">
            <span className="font-bold">{activeLang === 'hi' ? 'सक्रिय फसल:' : 'Crop:'}</span>
            <span className="font-extrabold text-emerald-950 dark:text-white bg-white dark:bg-slate-800 px-2 py-0.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
              {currentCrop.nameHi || currentCrop.nameEn}
            </span>
          </div>
          <div className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
            <span>{activeLang === 'hi' ? 'न्यूनतम लक्ष्य:' : 'Target:'}</span>
            <strong className="text-emerald-700 dark:text-emerald-300">₹{minPriceThreshold}/kg</strong>
          </div>
        </div>

        {/* Microphone Permission Prompt Banner */}
        {micStatus !== 'granted' && (
          <div
            className={`px-4 py-2 border-b flex items-center justify-between gap-2 text-xs ${
              micStatus === 'denied'
                ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                : 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {micStatus === 'denied' ? (
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
              ) : (
                <Mic className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 animate-bounce" />
              )}
              <span className="font-semibold leading-snug">
                {micError
                  ? micError
                  : activeLang === 'hi'
                  ? 'बोलकर सवाल पूछने के लिए माइक्रोफ़ोन की अनुमति दें'
                  : 'Allow microphone access to speak to Kisan Mitra AI'}
              </span>
            </div>
            <button
              type="button"
              disabled={isRequestingMic}
              onClick={requestMicrophoneAccess}
              className="min-h-11 sm:min-h-8 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold text-xs whitespace-nowrap cursor-pointer shadow-xs shrink-0"
            >
              {isRequestingMic
                ? '...'
                : activeLang === 'hi'
                ? 'माइक अनुमति दें'
                : 'Allow Mic'}
            </button>
          </div>
        )}

        {/* Current Location & Verified Shop Details Panel */}
        <div className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
          {/* Location Header Bar */}
          <div className="px-3.5 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {activeLang === 'hi' ? 'मेरी वर्तमान लोकेशन' : 'Current Location'}
                  </span>
                  {currentLocation.source === 'gps' && (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-900/70 text-emerald-800 dark:text-emerald-300">
                      GPS Live
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {currentLocation.label}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={detectCurrentLocation}
                disabled={isDetectingLocation}
                className="min-h-10 sm:min-h-7 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs sm:text-[11px] font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1 cursor-pointer shadow-2xs"
                title={activeLang === 'hi' ? 'GPS लोकेशन अपडेट करें' : 'Refresh GPS location'}
              >
                <RefreshCw className={`w-3 h-3 ${isDetectingLocation ? 'animate-spin' : ''}`} />
                <span>{isDetectingLocation ? '...' : 'GPS'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowLocationShopPanel((v) => !v)}
                className="min-h-10 sm:min-h-7 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-[11px] font-bold flex items-center gap-1 cursor-pointer shadow-2xs"
              >
                <Store className="w-3 h-3" />
                <span>{activeLang === 'hi' ? 'दुकान विवरण' : 'Shops'}</span>
                {showLocationShopPanel ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            </div>
          </div>

          {locationError && (
            <p className="px-3.5 pb-1.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
              {locationError}
            </p>
          )}

          {/* Expandable Shop Selector & Shop Details Card */}
          {showLocationShopPanel && activeShopEntry && (
            <div className="px-3.5 pb-2.5 space-y-2">
              {/* Shop Selector Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {shopEntries.map((entry) => {
                  const isSelected = entry.shop.id === activeShopEntry.shop.id;
                  return (
                    <button
                      key={`${entry.mandi.id}-${entry.shop.id}`}
                      type="button"
                      onClick={() => setSelectedShopId(entry.shop.id)}
                      className={`min-h-10 sm:min-h-7 px-3 py-1 rounded-lg text-xs sm:text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0 border transition-all ${
                        isSelected
                          ? 'bg-emerald-800 text-white border-emerald-800 shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                      }`}
                    >
                      🏪 {entry.shop.name} · {entry.distanceKm} km
                    </button>
                  );
                })}
              </div>

              {/* Active Shop Details Card */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-2.5 border border-emerald-200 dark:border-emerald-800/80 shadow-2xs space-y-1.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-black text-slate-900 dark:text-white text-xs sm:text-sm truncate">
                        {activeShopEntry.shop.name}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-300">
                        ⭐ {activeShopEntry.shop.rating}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium truncate">
                      {activeLang === 'hi'
                        ? activeShopEntry.shop.typeLabelHi
                        : activeShopEntry.shop.typeLabelEn}{' '}
                      · {activeShopEntry.mandi.name} ({activeShopEntry.distanceKm} km)
                    </p>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0">
                    ₹{activeShopEntry.mandi.pricePerKg}/kg
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-slate-700 dark:text-slate-300 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1 truncate">
                    <Building2 className="w-3 h-3 text-emerald-600 shrink-0" />
                    <span className="truncate">{activeShopEntry.shop.procurementCounter}</span>
                  </div>
                  <div className="flex items-center gap-1 truncate">
                    <Clock className="w-3 h-3 text-amber-600 shrink-0" />
                    <span className="truncate">{activeShopEntry.mandi.operatingHours}</span>
                  </div>
                  <div className="flex items-center gap-1 truncate">
                    <Award className="w-3 h-3 text-indigo-600 shrink-0" />
                    <span className="truncate">Lic: {activeShopEntry.shop.apmcLicenseNo}</span>
                  </div>
                  <div className="flex items-center gap-1 truncate">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                    <span className="truncate">
                      {activeLang === 'hi'
                        ? activeShopEntry.shop.paymentSpeedLabelHi
                        : activeShopEntry.shop.paymentSpeedLabelEn}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <a
                    href={`tel:${activeShopEntry.shop.contactPhone}`}
                    className="inline-flex items-center gap-1 min-h-10 sm:min-h-7 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-200 font-bold text-[11px] border border-emerald-200 dark:border-emerald-800 truncate"
                  >
                    <Phone className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      {activeShopEntry.shop.contactPerson} ({activeShopEntry.shop.contactPhone})
                    </span>
                  </a>

                  <div className="flex items-center gap-1 shrink-0">
                    <a
                      href={activeShopEntry.directionsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 min-h-10 sm:min-h-7 px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/70 hover:bg-sky-100 text-sky-800 dark:text-sky-200 font-bold text-[11px] border border-sky-200 dark:border-sky-800"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>{activeLang === 'hi' ? 'रास्ता' : 'Map'}</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        handleSendMessage(
                          activeLang === 'hi'
                            ? `मेरी वर्तमान लोकेशन (${currentLocation.label}) से "${activeShopEntry.shop.name}" दुकान (${activeShopEntry.mandi.name}) की पूरी जानकारी, संपर्क नंबर, काउंटर और रास्ता बताएं।`
                            : `Give me complete shop details, contact phone, counter, hours, and route from my current location (${currentLocation.label}) to "${activeShopEntry.shop.name}" at ${activeShopEntry.mandi.name}.`
                        )
                      }
                      className="inline-flex items-center gap-1 min-h-10 sm:min-h-7 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] cursor-pointer shadow-2xs"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>{activeLang === 'hi' ? 'पूछें' : 'Ask'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Message Thread */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50/50 dark:bg-slate-900/50">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${
                msg.sender === 'farmer' ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold shadow-xs ${
                  msg.sender === 'farmer'
                    ? 'bg-emerald-800 text-white'
                    : 'bg-amber-400 text-slate-950'
                }`}
              >
                {msg.sender === 'farmer' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`max-w-[80%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed shadow-xs ${
                  msg.sender === 'farmer'
                    ? 'bg-emerald-800 text-white rounded-tr-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700/80 rounded-tl-xs'
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>

                {/* Optional Action Button */}
                {msg.action && (
                  <button
                    type="button"
                    onClick={() => {
                      if (msg.action?.type === 'set_target_price') {
                        onSetMinPriceThreshold(msg.action.value);
                      }
                    }}
                    className="mt-2.5 w-full py-1.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                  >
                    <Target className="w-3.5 h-3.5 text-slate-950" />
                    <span>{msg.action.label}</span>
                  </button>
                )}

                <div
                  className={`mt-1 text-[10px] flex items-center justify-between ${
                    msg.sender === 'farmer'
                      ? 'text-emerald-200'
                      : 'text-slate-400 dark:text-slate-400'
                  }`}
                >
                  <span>{msg.timestamp}</span>
                  {msg.sender === 'ai' && (
                    <button
                      type="button"
                      onClick={() => speakText(msg.text)}
                      className="inline-flex items-center gap-1 hover:text-emerald-700 dark:hover:text-emerald-300 font-semibold cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>{activeLang === 'hi' ? 'दोबारा सुनें' : 'Listen'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300 p-2">
              <div className="w-2 h-2 rounded-full bg-emerald-600 animate-ping" />
              <span>{activeLang === 'hi' ? 'किसान साथी सोच रहा है...' : 'Kisan Mitra AI is thinking...'}</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Multilingual Voice Chips for Farmers */}
        <div className="p-2.5 bg-white dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-800 overflow-x-auto flex items-center gap-1.5 no-scrollbar">
          {(MULTILINGUAL_QUICK_CHIPS[activeLang] || MULTILINGUAL_QUICK_CHIPS.hi).map((chip, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(chip.query)}
              className="min-h-10 sm:min-h-8 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors shadow-2xs shrink-0"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Input & Microphone Bar */}
        <div className="p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputText);
            }}
            className="flex items-center gap-2"
          >
            {/* Big Farmer Voice Microphone */}
            <button
              type="button"
              onClick={toggleListening}
              className={`relative flex items-center justify-center w-12 h-12 rounded-2xl font-bold transition-all shadow-md cursor-pointer shrink-0 ${
                isListening
                  ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse ring-4 ring-rose-400/40'
                  : 'bg-emerald-800 hover:bg-emerald-900 text-white'
              }`}
              title={isListening ? 'Listening... Tap to stop' : 'Tap and speak in Hindi or English'}
            >
              {isListening ? (
                <>
                  <MicOff className="w-5 h-5 text-white" />
                  <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-400 animate-ping" />
                </>
              ) : (
                <Mic className="w-5 h-5 text-amber-300" />
              )}
            </button>

            {/* Text Input */}
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                isListening
                  ? (lang === 'hi' ? 'सुन रहा हूँ... बोलिए' : 'Listening... please speak')
                  : (lang === 'hi' ? 'यहाँ बोलें या लिखें (उदा. सबसे अच्छा भाव कहाँ है?)' : 'Speak or type your crop question...')
              }
              className="flex-1 min-h-11 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-base sm:text-sm focus:outline-emerald-600 shadow-2xs"
            />

            {/* Send Button */}
            <button
              type="submit"
              disabled={!inputText.trim() || isLoading}
              className="flex items-center justify-center w-11 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold transition-colors cursor-pointer shadow-xs shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {isListening && (
            <p className="text-center text-[11px] text-rose-600 font-bold mt-2 animate-pulse">
              🔴 {lang === 'hi' ? 'माइक्रोफ़ोन चालू है... बोलिए' : 'Microphone is listening... Speak now'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
