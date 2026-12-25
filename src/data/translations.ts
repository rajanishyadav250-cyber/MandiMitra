/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SupportedLanguage } from '../types.ts';

export const LANGUAGE_OPTIONS: { code: SupportedLanguage; label: string; nativeName: string; region: string }[] = [
  { code: 'en', label: 'English', nativeName: 'English', region: 'All India' },
  { code: 'hi', label: 'Hindi', nativeName: 'हिन्दी', region: 'UP, MP, Bihar, Raj, Del' },
  { code: 'pa', label: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', region: 'Punjab, Haryana' },
  { code: 'mr', label: 'Marathi', nativeName: 'मराठी', region: 'Maharashtra' },
  { code: 'te', label: 'Telugu', nativeName: 'తెలుగు', region: 'Andhra Pradesh, Telangana' },
  { code: 'gu', label: 'Gujarati', nativeName: 'ગુજરાતી', region: 'Gujarat' },
  { code: 'bn', label: 'Bengali', nativeName: 'বাংলা', region: 'West Bengal, Assam' },
  { code: 'ta', label: 'Tamil', nativeName: 'தமிழ்', region: 'Tamil Nadu' },
  { code: 'kn', label: 'Kannada', nativeName: 'ಕನ್ನಡ', region: 'Karnataka' },
  { code: 'ml', label: 'Malayalam', nativeName: 'മലയാളം', region: 'Kerala' },
  { code: 'or', label: 'Odia', nativeName: 'ଓଡ଼ିଆ', region: 'Odisha' },
];

export interface TranslationSchema {
  brandName: string;
  brandTagline: string;
  demoNoticeTitle: string;
  demoNoticeBody: string;
  step1Title: string;
  selectCrop: string;
  customCropOption: string;
  customCropPrompt: string;
  quantity: string;
  unit: string;
  unitKg: string;
  unitQuintal: string;
  unitTon: string;
  unitBag: string;
  convertedWeight: string;
  step2Title: string;
  step2Hint: string;
  addMarket: string;
  resetMarkets: string;
  compareMarkets: string;
  estimatedNetReturn: string;
  highestReturn: string;
  bestChoiceBadge: string;
  marketComparison: string;
  tableHint: string;
  marketCol: string;
  priceKgCol: string;
  priceQuintalCol: string;
  grossRevenueCol: string;
  transportCol: string;
  otherFeesCol: string;
  netReturnCol: string;
  effectiveRateCol: string;
  diffCol: string;
  calcFormulaTitle: string;
  formula1: string;
  formula2: string;
  formula3: string;
  transportCalculatorTitle: string;
  distanceKm: string;
  vehicleType: string;
  calcTransportBtn: string;
  directCost: string;
  applyTransport: string;
  shareSummary: string;
  printSummary: string;
  copyButton: string;
  copySuccess: string;
  close: string;
  footerAttribution: string;
  farmerLogin: string;
  loginSubtitle: string;
  mobileNumber: string;
  sendOtp: string;
  enterOtp: string;
  verifyLogin: string;
  signInWithGoogle: string;
  logout: string;
  farmerProfile: string;
  kisanBook: string;
  cropLabel: string;
  recommendedMarket: string;
  profileSaved: string;
  farmerName: string;
  village: string;
  district: string;
  state: string;
  landHolding: string;
  kisanIdLabel: string;
  hasTractorLabel: string;
  saveProfile: string;
  savedSuccess: string;
  noDispatchesYet: string;
  deleteRecord: string;
  registeredFarmerBadge: string;
  locationPreferences: string;
  farmOrigin: string;
  tehsilLabel: string;
  pincodeLabel: string;
  maxTravelRadius: string;
  kmRadius: string;
  roadTypeLabel: string;
  roadAll: string;
  roadHighway: string;
  roadRural: string;
  mandiTypeLabel: string;
  mandiTypeAll: string;
  mandiTypeApmc: string;
  mandiTypeHaat: string;
  saveLocationPrefs: string;
  locationUpdatedNotice: string;
  realCalcBannerTitle: string;
  realCalcBannerDesc: string;
  sellerSectionTitle: string;
  qualityGradeLabel: string;
  gradeAPremium: string;
  gradeBStandard: string;
  gradeCFair: string;
  packagingLabel: string;
  cratesPacking: string;
  gunnyBagsPacking: string;
  loosePacking: string;
  transitLossLabel: string;
  deliverableWeight: string;
  buyerDirectoryTitle: string;
  buyerDirectoryHint: string;
  buyerPaymentTerms: string;
  weeklyDemand: string;
  procurementBay: string;
  buyerCostBreakdown: string;
  buyerLandedRate: string;
  sellerNetTakeHome: string;
  priceSpreadTitle: string;
  minPriceShort: string;
  modalPriceShort: string;
  maxPriceShort: string;
  todayArrivals: string;
  mspBenchmark: string;
  aboveMsp: string;
  belowMsp: string;
  costSharingTitle: string;
  sellerPaysTitle: string;
  buyerPaysTitle: string;
  loadingFarm: string;
  mandiHamali: string;
  apmcCess: string;
  viewBuyersBtn: string;
  farmLoadedWeight: string;
  lotNumber: string;
  qualityGrade: string;
  packagingType: string;
  darkMode: string;
  lightMode: string;
  // 5 Screens & new tools
  navMarkets: string;
  navNearby: string;
  navTransfer: string;
  navLedger: string;
  navSettings: string;
  screenMarkets: string;
  screenNearby: string;
  screenTransfer: string;
  screenLedger: string;
  screenSettings: string;
  downloadApp: string;
  downloadForPhone: string;
  scanWithPhone: string;
  installApp: string;
  permissionsTitle: string;
  permissionCenter: string;
  camera: string;
  cameraAccess: string;
  cameraDesc: string;
  openCamera: string;
  location: string;
  locationAccess: string;
  locationDesc: string;
  notifications: string;
  notificationAccess: string;
  notificationDesc: string;
  language: string;
  simpleModeLabel: string;
  detailedModeLabel: string;
  deleteMarket: string;
  useEstimator: string;
  saveToBahiKhata: string;
  shareWhatsApp: string;
  recordSale: string;
  totalDispatches: string;
  totalSoldQty: string;
  grossTotalRevenue: string;
  netTakeHome: string;
  quintal: string;
  pricePerQtl: string;
  transportCost: string;
  commission: string;
  saveDispatchSlip: string;
}

const EN_BASE: TranslationSchema = {
  brandName: 'MandiMitra',
  brandTagline: 'Compare agricultural markets. Estimate your net return.',
  demoNoticeTitle: 'DEMO DATA',
  demoNoticeBody: 'All market names, crop prices, and transport costs on this website are fictional demonstration values. They are not live mandi prices. Replace them with verified rates from your local APMC / e-NAM portal before selling produce.',
  step1Title: '1. Enter your crop details',
  selectCrop: 'Select crop',
  customCropOption: '+ Add custom crop...',
  customCropPrompt: 'Enter crop name',
  quantity: 'Quantity',
  unit: 'Unit',
  unitKg: 'Kilograms (kg)',
  unitQuintal: 'Quintal (100 kg)',
  unitTon: 'Metric Ton (1,000 kg)',
  unitBag: 'Bags / Crates',
  convertedWeight: 'Total Weight',
  step2Title: '2. Market prices & transport costs',
  step2Hint: 'Enter the estimated total transport cost for your entire quantity to each market in rupees, or use the auto-estimator.',
  addMarket: '+ Add Another Market',
  resetMarkets: 'Reset to Default',
  compareMarkets: 'Compare Markets',
  estimatedNetReturn: 'Estimated Net Take-Home Return',
  highestReturn: 'Highest Net Profit Mandi',
  bestChoiceBadge: '★ Most Profitable Market',
  marketComparison: 'APMC Market Comparison',
  tableHint: 'Prices are simulated benchmarks. Click headers to sort.',
  marketCol: 'Market (Mandi)',
  priceKgCol: 'Price / kg',
  priceQuintalCol: 'Price / Quintal',
  grossRevenueCol: 'Gross Sales',
  transportCol: 'Transport Cost',
  otherFeesCol: 'Handling & Cess',
  netReturnCol: 'Farmer Net Take-Home',
  effectiveRateCol: 'Net Rate / kg',
  diffCol: 'Profit Advantage',
  calcFormulaTitle: 'Standard Economic Formula',
  formula1: 'Gross Sales = Deliverable Gate Weight × Market Modal Price per kg',
  formula2: 'Total Seller Overhead = Freight Transport + Farm Loading Labor + Mandi Hamali / Weighment',
  formula3: 'Farmer Net In-Hand Payout = Gross Sales − Total Overhead Expenses',
  transportCalculatorTitle: 'Freight Cost Auto-Estimator',
  distanceKm: 'One-Way Distance (km)',
  vehicleType: 'Select Vehicle Type',
  calcTransportBtn: 'Calculate Freight',
  directCost: 'Enter transport cost directly',
  applyTransport: 'Apply Freight',
  shareSummary: 'Share Comparison',
  printSummary: 'Print Slip',
  copyButton: 'Copy Breakdown',
  copySuccess: 'Copied to Clipboard!',
  close: 'Close',
  footerAttribution: 'MandiMitra · Smart Agricultural Logistics & Mandi Decision Engine for Indian Farmers',
  farmerLogin: 'Farmer Sign In / Account',
  loginSubtitle: 'Save your dispatch history, track profits, and customize preferred mandis',
  mobileNumber: 'Mobile Phone Number',
  sendOtp: 'Verify & Sign In',
  enterOtp: 'Enter 4-digit OTP',
  verifyLogin: 'Sign In',
  signInWithGoogle: 'Continue with Google',
  logout: 'Sign Out',
  farmerProfile: 'Kisan Profile',
  kisanBook: 'Mandi Bahi-Khata',
  cropLabel: 'Crop',
  recommendedMarket: 'Recommended Market Yard',
  profileSaved: 'Farmer Profile saved successfully!',
  farmerName: 'Farmer Name',
  village: 'Village / Gram',
  district: 'District',
  state: 'State',
  landHolding: 'Agricultural Land (Acres)',
  kisanIdLabel: 'Kisan Registration / Credit ID',
  hasTractorLabel: 'Owns Farm Tractor / Transport',
  saveProfile: 'Save Profile Changes',
  savedSuccess: 'Record saved successfully!',
  noDispatchesYet: 'No previous dispatch slips recorded. Your saved mandi sales will appear here.',
  deleteRecord: 'Delete Record',
  registeredFarmerBadge: 'Verified APMC Kisan',
  locationPreferences: 'Farm Location & Radius',
  farmOrigin: 'Dispatch Origin Farm',
  tehsilLabel: 'Tehsil / Taluka',
  pincodeLabel: 'Postal Pincode',
  maxTravelRadius: 'Maximum Travel Radius',
  kmRadius: 'km radius',
  roadTypeLabel: 'Preferred Route Condition',
  roadAll: 'All Route Types',
  roadHighway: 'National & State Highways Only',
  roadRural: 'Include Rural Pakka Link Roads',
  mandiTypeLabel: 'Target Market Type',
  mandiTypeAll: 'All APMC & Local Yards',
  mandiTypeApmc: 'Major APMC Regulated Yards Only',
  mandiTypeHaat: 'Local Gramin Haats & Sub-Yards',
  saveLocationPrefs: 'Save Location Preferences',
  locationUpdatedNotice: 'Dispatch route preferences updated!',
  realCalcBannerTitle: 'Real APMC & Logistics Economics Mode',
  realCalcBannerDesc: 'Calculating transit moisture loss, quality price spreads, statutory APMC cess, and buyer procurement landed costs.',
  sellerSectionTitle: 'Produce Quality & Packing Specifications',
  qualityGradeLabel: 'Crop Quality Grade',
  gradeAPremium: 'Grade A (FAQ Premium Bidding)',
  gradeBStandard: 'Grade B (Modal Standard Market)',
  gradeCFair: 'Grade C (Secondary / Mixed Lot)',
  packagingLabel: 'Packaging / Crates Type',
  cratesPacking: 'Standard Plastic Crates',
  gunnyBagsPacking: 'Standard Gunny / Jute Bags (50kg)',
  loosePacking: 'Open Bulk Trolley',
  transitLossLabel: 'Distance Transit Moisture Loss',
  deliverableWeight: 'Deliverable Gate Weight',
  buyerDirectoryTitle: 'Verified Commercial Buyers',
  buyerDirectoryHint: 'Licensed APMC commission agents, food processors, and supermarket aggregators procuring today.',
  buyerPaymentTerms: 'Payment Settlement',
  weeklyDemand: 'Weekly Demand',
  procurementBay: 'Procurement Counter',
  buyerCostBreakdown: 'Buyer Total Landed Procurement',
  buyerLandedRate: 'Buyer Effective Landed Rate',
  sellerNetTakeHome: 'Farmer Net In-Hand Payout',
  priceSpreadTitle: 'Daily Agmarknet Price Spread',
  minPriceShort: 'Min',
  modalPriceShort: 'Modal (Avg)',
  maxPriceShort: 'Max (Grade A)',
  todayArrivals: 'Today Arrivals',
  mspBenchmark: 'Govt MSP Benchmark',
  aboveMsp: 'Above MSP',
  belowMsp: 'Below MSP',
  costSharingTitle: 'Statutory APMC Cost-Sharing Split',
  sellerPaysTitle: 'Seller (Farmer) Deductions',
  buyerPaysTitle: 'Buyer Procurement Overhead',
  loadingFarm: 'Farm Loading Labor',
  mandiHamali: 'Mandi Hamali & Weighment',
  apmcCess: 'Market Cess & Development Fee',
  viewBuyersBtn: 'View Buyers',
  farmLoadedWeight: 'Farm Loaded Weight',
  lotNumber: 'Consignment Lot No.',
  qualityGrade: 'Quality Grade',
  packagingType: 'Packaging Type',
  darkMode: 'Dark Mode',
  lightMode: 'Light Mode',
  navMarkets: 'Mandi Comparison',
  navNearby: 'Nearby Finder',
  navTransfer: 'Money Transfer',
  navLedger: 'Bahi-Khata',
  navSettings: 'Settings & Profile',
  screenMarkets: 'Mandi Comparison',
  screenNearby: 'Nearby Finder',
  screenTransfer: 'Money Transfer',
  screenLedger: 'Bahi-Khata',
  screenSettings: 'Settings & Profile',
  downloadApp: 'Download App',
  downloadForPhone: 'Download MandiMitra for Phone',
  scanWithPhone: 'Scan the QR code with your mobile camera to install directly on your phone.',
  installApp: 'Install on Phone',
  permissionsTitle: 'Device Permissions',
  permissionCenter: 'Device Permissions Center',
  camera: 'Camera Access',
  cameraAccess: 'Camera Access',
  cameraDesc: 'Used to photograph produce lots, scan Mandi slips, and assess crop defects.',
  openCamera: 'Open Camera Scanner',
  location: 'GPS Location',
  locationAccess: 'GPS Geolocation',
  locationDesc: 'Used to calculate road travel mileage and find nearest APMC yards.',
  notifications: 'Price Alerts',
  notificationAccess: 'Push Notifications',
  notificationDesc: 'Instant alerts for rising mandi prices and arrival updates.',
  language: 'Select Language',
  simpleModeLabel: 'Simple Mode',
  detailedModeLabel: 'Detailed Mode',
  deleteMarket: 'Remove Mandi',
  useEstimator: 'Use Auto-Estimator',
  saveToBahiKhata: 'Save to Bahi-Khata',
  shareWhatsApp: 'Share on WhatsApp',
  recordSale: 'Record Past Sale',
  totalDispatches: 'Total Dispatches',
  totalSoldQty: 'Total Sold Volume',
  grossTotalRevenue: 'Gross Revenue',
  netTakeHome: 'Net Take-Home',
  quintal: 'Quintal',
  pricePerQtl: 'Price per Quintal',
  transportCost: 'Transport Cost',
  commission: 'APMC Charges',
  saveDispatchSlip: 'Save Dispatch Slip',
};

export const TRANSLATIONS: Record<SupportedLanguage, TranslationSchema> = {
  en: EN_BASE,
  hi: {
    ...EN_BASE,
    brandName: 'मंडिमित्र (MandiMitra)',
    brandTagline: 'कृषि बाजार तुलना करें। अपना वास्तविक शुद्ध मुनाफा जानें।',
    demoNoticeTitle: 'डेमो डेटा सूचना',
    demoNoticeBody: 'इस वेबसाइट पर सभी मंडियों के नाम, फसल भाव और परिवहन लागत काल्पनिक हैं। फसल बेचने से पहले अपने स्थानीय ई-नाम या एपीएमसी से सत्यापित भाव अवश्य देखें।',
    step1Title: '1. अपनी फसल का विवरण दर्ज करें',
    selectCrop: 'फसल चुनें',
    customCropOption: '+ अन्य फसल जोड़ें...',
    customCropPrompt: 'फसल का नाम लिखें',
    quantity: 'मात्रा',
    unit: 'इकाई',
    unitKg: 'किलोग्राम (kg)',
    unitQuintal: 'क्विंटल (100 kg)',
    unitTon: 'मीट्रिक टन (1,000 kg)',
    unitBag: 'बोरी / क्रेट्स',
    convertedWeight: 'कुल उपज भार',
    step2Title: '2. मंडी भाव व ढुलाई खर्च',
    step2Hint: 'प्रत्येक मंडी के लिए अपनी कुल उपज का अनुमानित परिवहन खर्च दर्ज करें, या ऑटो-कैलकुलेटर का उपयोग करें।',
    addMarket: '+ नई मंडी जोड़ें',
    resetMarkets: 'डिफ़ॉल्ट रीसेट करें',
    compareMarkets: 'मंडियों की तुलना करें',
    estimatedNetReturn: 'अनुमानित शुद्ध इन-हैंड मुनाफा',
    highestReturn: 'सर्वाधिक लाभकारी मंडी',
    bestChoiceBadge: '★ सबसे अधिक मुनाफा देने वाली मंडी',
    marketComparison: 'मंडी तुलना तालिका',
    tableHint: 'भाव अनुमानित हैं। क्रमबद्ध करने के लिए कॉलम हेडर पर क्लिक करें।',
    marketCol: 'मंडी का नाम',
    priceKgCol: 'भाव / किग्रा',
    priceQuintalCol: 'भाव / क्विंटल',
    grossRevenueCol: 'सकल बिक्री (Gross)',
    transportCol: 'परिवहन भाड़ा',
    otherFeesCol: 'हमाली व सेस',
    netReturnCol: 'किसान का शुद्ध मुनाफा',
    effectiveRateCol: 'शुद्ध भाव / किग्रा',
    diffCol: 'मुनाफे का अंतर',
    calcFormulaTitle: 'गणना का मानक सूत्र',
    formula1: 'सकल बिक्री = मंडी गेट पर तौला गया वास्तविक भार × औसत मंडी भाव',
    formula2: 'कुल खर्च = वाहन भाड़ा + लोडिंग मजदूरी + मंडी हमाली व तुलाई',
    formula3: 'किसान शुद्ध इन-हैंड राशि = सकल बिक्री − कुल खर्च',
    transportCalculatorTitle: 'परिवहन भाड़ा ऑटो-कैलकुलेटर',
    distanceKm: 'एक तरफ की दूरी (किमी)',
    vehicleType: 'वाहन का प्रकार चुनें',
    calcTransportBtn: 'भाड़ा निकालें',
    directCost: 'सीधे भाड़ा दर्ज करें',
    applyTransport: 'भाड़ा लागू करें',
    shareSummary: 'तुलना साझा करें',
    printSummary: 'मंडी पर्ची प्रिंट करें',
    copyButton: 'सारांश कॉपी करें',
    copySuccess: 'सफलतापूर्वक कॉपी हो गया!',
    close: 'बंद करें',
    footerAttribution: 'मंडिमित्र · भारतीय किसानों के लिए स्मार्ट कृषि लॉजिस्टिक्स एवं बाजार निर्णय उपकरण',
    farmerLogin: 'किसान लॉगिन / खाता',
    loginSubtitle: 'अपनी बहीखाता पर्चियां सहेजें और पसंदीदा मंडियों को ट्रैक करें',
    mobileNumber: 'मोबाइल नंबर',
    sendOtp: 'सत्यापित करें व लॉगिन करें',
    enterOtp: '4-अंकीय ओटीपी दर्ज करें',
    verifyLogin: 'लॉगिन करें',
    signInWithGoogle: 'गूगल खाते से लॉगिन करें',
    logout: 'लॉगआउट',
    farmerProfile: 'किसान प्रोफ़ाइल',
    kisanBook: 'मंडी बही-खाता',
    cropLabel: 'उपज (फसल)',
    recommendedMarket: 'अनुशंसित श्रेष्ठ मंडी',
    profileSaved: 'किसान प्रोफाइल सफलतापूर्वक सहेजा गया!',
    farmerName: 'किसान का नाम',
    village: 'गांव / ग्राम',
    district: 'जिला',
    state: 'राज्य',
    landHolding: 'कृषि भूमि (एकड़)',
    kisanIdLabel: 'किसान क्रेडिट / पंजीकरण संख्या',
    hasTractorLabel: 'स्वयं का ट्रैक्टर / परिवहन उपलब्ध है',
    saveProfile: 'प्रोफ़ाइल अपडेट करें',
    savedSuccess: 'रिकॉर्ड सफलतापूर्वक दर्ज हो गया!',
    noDispatchesYet: 'अभी तक कोई मंडी प्रेषण रिकॉर्ड नहीं है।',
    deleteRecord: 'रिकॉर्ड हटाएं',
    registeredFarmerBadge: 'प्रमाणित किसान',
    locationPreferences: 'स्थान व दूरी प्राथमिकताएं',
    farmOrigin: 'फसल उठान का स्थान (खेत)',
    tehsilLabel: 'तहसील / ब्लॉक',
    pincodeLabel: 'पिनकोड',
    maxTravelRadius: 'अधिकतम यात्रा दायरा',
    kmRadius: 'किमी दायरा',
    roadTypeLabel: 'मार्ग प्राथमिकता',
    roadAll: 'सभी प्रकार के मार्ग',
    roadHighway: 'केवल राष्ट्रीय व राज्य राजमार्ग',
    roadRural: 'पक्की ग्रामीण लिंक रोड सहित',
    mandiTypeLabel: 'मंडी का प्रकार',
    mandiTypeAll: 'सभी एपीएमसी व स्थानीय मंडियां',
    mandiTypeApmc: 'केवल प्रमुख एपीएमसी मुख्य यार्ड',
    mandiTypeHaat: 'ग्रामीण हाट व उप-मंडियां',
    saveLocationPrefs: 'प्राथमिकताएं सहेजें',
    locationUpdatedNotice: 'स्थान व रूट प्राथमिकताएं अपडेट हो गईं!',
    realCalcBannerTitle: 'वास्तविक एपीएमसी एवं लॉजिस्टिक्स गणना मोड',
    realCalcBannerDesc: 'ट्रांजिट नमी ह्रास, गुणवत्ता ग्रेड विस्तार, कानूनी मंडी शुल्क व खरीदार लागत का सटीक विश्लेषण।',
    sellerSectionTitle: 'उपज की गुणवत्ता एवं पैकेजिंग विनिर्देश',
    qualityGradeLabel: 'उपज की गुणवत्ता ग्रेड',
    gradeAPremium: 'ग्रेड A (प्रीमियम गुणवत्ता - उच्चतम बोली)',
    gradeBStandard: 'ग्रेड B (मानक औसत - सामान्य मंडी भाव)',
    gradeCFair: 'ग्रेड C (कटिंग / द्वितीय श्रेणी)',
    packagingLabel: 'पैकिंग का प्रकार',
    cratesPacking: 'प्लास्टिक क्रेट्स',
    gunnyBagsPacking: 'जूट / बारदाना बोरी (50 किग्रा)',
    loosePacking: 'खुला / बल्क ट्राली',
    transitLossLabel: 'दूरी के अनुसार नमी / ट्रांजिट ह्रास',
    deliverableWeight: 'मंडी गेट पर वास्तविक देय भार',
    buyerDirectoryTitle: 'मंडी के पंजीकृत थोक खरीदार',
    buyerDirectoryHint: 'आज इस मंडी में सक्रिय लाइसेंसधारी आढ़ती और प्रोसेसर।',
    buyerPaymentTerms: 'भुगतान की गति',
    weeklyDemand: 'साप्ताहिक खरीद मांग',
    procurementBay: 'खरीद शेड / प्लेटफॉर्म',
    buyerCostBreakdown: 'खरीदार की कुल लैंडेड खरीद लागत',
    buyerLandedRate: 'खरीदार को प्रति किलो अंतिम लागत',
    sellerNetTakeHome: 'किसान को हाथ में मिलने वाली शुद्ध राशि',
    priceSpreadTitle: 'दैनिक एगमार्कनेट भाव विस्तार',
    minPriceShort: 'न्यूनतम',
    modalPriceShort: 'मॉडल (औसत)',
    maxPriceShort: 'अधिकतम (ग्रेड A)',
    todayArrivals: 'आज की कुल आवक',
    mspBenchmark: 'सरकारी एमएसपी (MSP)',
    aboveMsp: 'एमएसपी से अधिक',
    belowMsp: 'एमएसपी से कम',
    costSharingTitle: 'कानूनी एपीएमसी लागत विभाजन',
    sellerPaysTitle: 'किसान द्वारा देय खर्च',
    buyerPaysTitle: 'खरीदार द्वारा देय मंडी शुल्क',
    loadingFarm: 'खेत पर लोडिंग मजदूरी',
    mandiHamali: 'मंडी में तुलाई व हमाली',
    apmcCess: 'मंडी सेस व विकास शुल्क',
    viewBuyersBtn: 'खरीदार देखें',
    farmLoadedWeight: 'खेत पर लोड किया गया वजन',
    lotNumber: 'लॉट नंबर',
    qualityGrade: 'गुणवत्ता ग्रेड',
    packagingType: 'पैकेजिंग प्रकार',
    darkMode: 'डार्क मोड',
    lightMode: 'लाइट मोड',
    navMarkets: 'मंडी तुलना',
    navNearby: 'आस-पास मंडी',
    navTransfer: 'पैसे ट्रांसफर',
    navLedger: 'बही-खाता',
    navSettings: 'सेटिंग्स व प्रोफ़ाइल',
    downloadApp: 'ऐप डाउनलोड करें',
    permissionsTitle: 'डिवाइस अनुमतियां',
    camera: 'कैमरा एक्सेस',
    location: 'जीपीएस लोकेशन',
    notifications: 'मूल्य सूचनाएं',
  },
  pa: {
    ...EN_BASE,
    brandName: 'ਮੰਡੀਮਿੱਤਰ (MandiMitra)',
    brandTagline: 'ਖੇਤੀਬਾੜੀ ਮੰਡੀਆਂ ਦੀ ਤੁਲਨਾ ਕਰੋ। ਆਪਣਾ ਅਸਲ ਸ਼ੁੱਧ ਮੁਨਾਫ਼ਾ ਜਾਣੋ।',
    step1Title: '1. ਆਪਣੀ ਫਸਲ ਦਾ ਵੇਰਵਾ ਦਰਜ ਕਰੋ',
    selectCrop: 'ਫਸਲ ਚੁਣੋ',
    quantity: 'ਮਾਤਰਾ',
    unit: 'ਇਕਾਈ',
    unitKg: 'ਕਿਲੋਗ੍ਰਾਮ (kg)',
    unitQuintal: 'ਕੁਇੰਟਲ (100 kg)',
    unitTon: 'ਮੀਟ੍ਰਿਕ ਟਨ (1,000 kg)',
    step2Title: '2. ਮੰਡੀ ਭਾਅ ਅਤੇ ਢੁਆਈ ਖਰਚਾ',
    compareMarkets: 'ਮੰਡੀਆਂ ਦੀ ਤੁਲਨਾ ਕਰੋ',
    estimatedNetReturn: 'ਅੰਦਾਜ਼ਨ ਸ਼ੁੱਧ ਮੁਨਾਫ਼ਾ',
    marketComparison: 'ਮੰਡੀ ਤੁਲਨਾ ਸਾਰਣੀ',
    marketCol: 'ਮੰਡੀ ਦਾ ਨਾਂ',
    priceKgCol: 'ਭਾਅ / ਕਿੱਲੋ',
    grossRevenueCol: 'ਕੁੱਲ ਵਿਕਰੀ',
    transportCol: 'ਢੁਆਈ ਖਰਚਾ',
    netReturnCol: 'ਕਿਸਾਨ ਦਾ ਸ਼ੁੱਧ ਮੁਨਾਫ਼ਾ',
    effectiveRateCol: 'ਸ਼ੁੱਧ ਭਾਅ / ਕਿੱਲੋ',
    navMarkets: 'ਮੰਡੀ ਤੁਲਨਾ',
    navNearby: 'ਨੇੜਲੀਆਂ ਮੰਡੀਆਂ',
    navTransfer: 'ਪੈਸੇ ਟ੍ਰਾਂਸਫਰ',
    navLedger: 'ਬਹੀ-ਖਾਤਾ',
    navSettings: 'ਸੈਟਿੰਗਾਂ',
    downloadApp: 'ਐਪ ਡਾਊਨਲੋਡ ਕਰੋ',
    permissionsTitle: 'ਡਿਵਾਈਸ ਅਧਿਕਾਰ',
    camera: 'ਕੈਮਰਾ',
    location: 'ਜੀਪੀਐਸ ਲੋਕੇਸ਼ਨ',
    notifications: 'ਸੂਚਨਾਵਾਂ',
  },
  mr: {
    ...EN_BASE,
    brandName: 'मंडीमित्र (MandiMitra)',
    brandTagline: 'कृषी बाजारांची तुलना करा. आपला खरा निव्वळ नफा जाणून घ्या.',
    step1Title: '१. पीक तपशील प्रविष्ट करा',
    selectCrop: 'पीक निवडा',
    quantity: 'प्रमाण',
    unit: 'एकक',
    unitKg: 'किलोग्रॅम (kg)',
    unitQuintal: 'क्विंटल (100 kg)',
    unitTon: 'मेट्रिक टन (1,000 kg)',
    step2Title: '२. बाजार भाव व वाहतूक खर्च',
    compareMarkets: 'बाजार समित्यांची तुलना करा',
    estimatedNetReturn: 'अंदाजे निव्वळ नफा',
    marketComparison: 'बाजार समिती तुलना तक्ता',
    marketCol: 'बाजार समिती (मंडी)',
    priceKgCol: 'दर / किलो',
    grossRevenueCol: 'एकूण विक्री',
    transportCol: 'वाहतूक खर्च',
    netReturnCol: 'शेतकऱ्याचा निव्वळ नफा',
    effectiveRateCol: 'निव्वळ दर / किलो',
    navMarkets: 'बाजार तुलना',
    navNearby: 'जवळची मंडी',
    navTransfer: 'पैसे ट्रान्सफर',
    navLedger: 'वही-खाते',
    navSettings: 'सेटिंग्ज',
    downloadApp: 'ॲप डाउनलोड करा',
    permissionsTitle: 'परवानग्या',
    camera: 'कॅमेरा',
    location: 'जीपीएस लोकेशन',
    notifications: 'सूचना',
  },
  te: {
    ...EN_BASE,
    brandName: 'మండిమిత్ర (MandiMitra)',
    brandTagline: 'వ్యవసాయ మార్కెట్లను సరిపోల్చండి. మీ నికర లాభాన్ని తెలుసుకోండి.',
    step1Title: '1. మీ పంట వివరాలను నమోదు చేయండి',
    selectCrop: 'పంటను ఎంచుకోండి',
    quantity: 'పరిమాణం',
    unit: 'ప్రమాణం',
    unitKg: 'కిలోగ్రాములు (kg)',
    unitQuintal: 'క్వింటాల్ (100 kg)',
    unitTon: 'మెట్రిక్ టన్ (1,000 kg)',
    step2Title: '2. మార్కెట్ ధరలు & రవాణా ఖర్చులు',
    compareMarkets: 'మార్కెట్లను సరిపోల్చండి',
    estimatedNetReturn: 'అంచనా వేసిన నికర లాభం',
    marketComparison: 'మార్కెట్ పోలిక పట్టిక',
    marketCol: 'మార్కెట్ యార్డ్',
    priceKgCol: 'ధర / కేజీ',
    grossRevenueCol: 'స్థూల అమ్మకాలు',
    transportCol: 'రవాణా ఖర్చు',
    netReturnCol: 'రైతు నికర ఆదాయం',
    effectiveRateCol: 'నికర ధర / కేజీ',
    navMarkets: 'మార్కెట్ పోలిక',
    navNearby: 'సమీప మండీలు',
    navTransfer: 'డబ్బు బదిలీ',
    navLedger: 'రైతు ఖాతా',
    navSettings: 'సెట్టింగ్‌లు',
    downloadApp: 'యాప్ డౌన్‌లోడ్',
    permissionsTitle: 'అనుమతులు',
    camera: 'కెమెరా',
    location: 'జీపీఎస్ లొకేషన్',
    notifications: 'నోటిఫికేషన్‌లు',
  },
  gu: {
    ...EN_BASE,
    brandName: 'મંડિમિત્ર (MandiMitra)',
    brandTagline: 'કૃષિ બજારોની સરખામણી કરો. તમારો સાચો ચોખ્ખો નફો જાણો.',
    step1Title: '૧. પાકની વિગત દાખલ કરો',
    selectCrop: 'પાક પસંદ કરો',
    quantity: 'જથ્થો',
    unit: 'એકમ',
    unitKg: 'કિલોગ્રામ (kg)',
    unitQuintal: 'ક્વિન્ટલ (100 kg)',
    unitTon: 'મેટ્રિક ટન (1,000 kg)',
    step2Title: '૨. માર્કેટ યાર્ડ ભાવ અને પરિવહન ખર્ચ',
    compareMarkets: 'બજારોની સરખામણી કરો',
    estimatedNetReturn: 'અંદાજિત ચોખ્ખો નફો',
    marketComparison: 'માર્કેટ યાર્ડ સરખામણી પત્રક',
    marketCol: 'માર્કેટ યાર્ડ',
    priceKgCol: 'ભાવ / કિલો',
    grossRevenueCol: 'કુલ વેચાણ',
    transportCol: 'પરિવહન ખર્ચ',
    netReturnCol: 'ખેડૂતનો ચોખ્ખો નફો',
    effectiveRateCol: 'ચોખ્ખો ભાવ / કિલો',
    navMarkets: 'યાર્ડ સરખામણી',
    navNearby: 'નજીકના યાર્ડ',
    navTransfer: 'પૈસા ટ્રાન્સફર',
    navLedger: 'ખાતાવહી',
    navSettings: 'સેટિંગ્સ',
    downloadApp: 'એપ ડાઉનલોડ કરો',
    permissionsTitle: 'પરવાનગીઓ',
    camera: 'કેમેરા',
    location: 'જીપીએસ સ્થાન',
    notifications: 'સૂચનાઓ',
  },
  bn: {
    ...EN_BASE,
    brandName: 'মান্ডিমিত্র (MandiMitra)',
    brandTagline: 'কৃষি বাজারের তুলনা করুন। আপনার প্রকৃত লাভ জানুন।',
    step1Title: '১. ফসলের বিবরণ দিন',
    selectCrop: 'ফসল নির্বাচন করুন',
    quantity: 'পরিমাণ',
    unit: 'একক',
    unitKg: 'কিলোগ্রাম (kg)',
    unitQuintal: 'কুইন্টাল (100 kg)',
    unitTon: 'মেট্রিক টন (1,000 kg)',
    step2Title: '২. বাজার দর ও পরিবহন খরচ',
    compareMarkets: 'বাজারের তুলনা করুন',
    estimatedNetReturn: 'আনুমানিক নেট মুনাফা',
    marketComparison: 'বাজার তুলনা তালিকা',
    marketCol: 'মান্ডি / বাজার',
    priceKgCol: 'দর / কেজি',
    grossRevenueCol: 'মোট বিক্রি',
    transportCol: 'পরিবহন খরচ',
    netReturnCol: 'কৃষকের নেট লাভ',
    effectiveRateCol: 'নেট দর / কেজি',
    navMarkets: 'মান্ডি তুলনা',
    navNearby: 'কাছের মান্ডি',
    navTransfer: 'টাকা স্থানান্তর',
    navLedger: 'খতিয়ান / খাতা',
    navSettings: 'সেটিংস',
    downloadApp: 'অ্যাপ ডাউনলোড করুন',
    permissionsTitle: 'ডিভাইস অনুমতি',
    camera: 'ক্যামেরা',
    location: 'জিপিএস অবস্থান',
    notifications: 'বিজ্ঞপ্তি',
  },
  ta: {
    ...EN_BASE,
    brandName: 'மண்டிமித்ரா (MandiMitra)',
    brandTagline: 'விவசாய சந்தைகளை ஒப்பிடுங்கள். உங்கள் நிகர லாபத்தை கணக்கிடுங்கள்.',
    step1Title: '1. பயிர் விவரங்களை உள்ளிடவும்',
    selectCrop: 'பயிரைத் தேர்ந்தெடுக்கவும்',
    quantity: 'அளவு',
    unit: 'அலகு',
    unitKg: 'கிலோகிராம் (kg)',
    unitQuintal: 'குவிண்டால் (100 kg)',
    unitTon: 'மெட்ரிக் டன் (1,000 kg)',
    step2Title: '2. சந்தை விலை & போக்குவரத்து செலவு',
    compareMarkets: 'சந்தைகளை ஒப்பிடுக',
    estimatedNetReturn: 'மதிப்பிடப்பட்ட நிகர லாபம்',
    marketComparison: 'சந்தை ஒப்பீட்டு அட்டவணை',
    marketCol: 'சந்தை (மண்டி)',
    priceKgCol: 'விலை / கிலோ',
    grossRevenueCol: 'மொத்த விற்பனை',
    transportCol: 'போக்குவரத்து செலவு',
    netReturnCol: 'விவசாயியின் நிகர லாபம்',
    effectiveRateCol: 'நிகர விலை / கிலோ',
    navMarkets: 'மண்டி ஒப்பீடு',
    navNearby: 'அருகிலுள்ள சந்தைகள்',
    navTransfer: 'பணம் பரிமாற்றம்',
    navLedger: 'விவசாயி கணக்கு',
    navSettings: 'அமைப்புகள்',
    downloadApp: 'செயலியை பதிவிறக்குக',
    permissionsTitle: 'அனுமதிகள்',
    camera: 'கேமரா',
    location: 'ஜிபிஎஸ் இருப்பிடம்',
    notifications: 'அறிவிப்புகள்',
  },
  kn: {
    ...EN_BASE,
    brandName: 'ಮಂಡಿಮಿತ್ರ (MandiMitra)',
    brandTagline: 'ಕೃಷಿ ಮಾರುಕಟ್ಟೆಗಳನ್ನು ಹೋಲಿಕೆ ಮಾಡಿ. ನಿಮ್ಮ ನಿಜವಾದ ನಿವ್ವಳ ಲಾಭವನ್ನು ತಿಳಿಯಿರಿ.',
    step1Title: '1. ನಿಮ್ಮ ಬೆಳೆ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ',
    selectCrop: 'ಬೆಳೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    quantity: 'ಪ್ರಮಾಣ',
    unit: 'ಘಟಕ',
    unitKg: 'ಕಿಲೋಗ್ರಾಂ (kg)',
    unitQuintal: 'ಕ್ವಿಂಟಾಲ್ (100 kg)',
    unitTon: 'ಮೆಟ್ರಿಕ್ ಟನ್ (1,000 kg)',
    step2Title: '2. ಮಂಡಿ ದರಗಳು ಮತ್ತು ಸಾರಿಗೆ ವೆಚ್ಚ',
    compareMarkets: 'ಮಂಡಿಗಳನ್ನು ಹೋಲಿಕೆ ಮಾಡಿ',
    estimatedNetReturn: 'ಅಂದಾಜು ನಿವ್ವಳ ಲಾಭ',
    marketComparison: 'ಮಾರುಕಟ್ಟೆ ಹೋಲಿಕೆ ಪಟ್ಟಿ',
    marketCol: 'ಮಾರುಕಟ್ಟೆ (ಮಂಡಿ)',
    priceKgCol: 'ದರ / ಕೆಜಿ',
    grossRevenueCol: 'ಒಟ್ಟು ಮಾರಾಟ',
    transportCol: 'ಸಾರಿಗೆ ವೆಚ್ಚ',
    netReturnCol: 'ರೈತರ ನಿವ್ವಳ ಲಾಭ',
    effectiveRateCol: 'ನಿವ್ವಳ ದರ / ಕೆಜಿ',
    navMarkets: 'ಮಂಡಿ ಹೋಲಿಕೆ',
    navNearby: 'ಹತ್ತಿರದ ಮಂಡಿಗಳು',
    navTransfer: 'ಹಣ ವರ್ಗಾವಣೆ',
    navLedger: 'ರೈತರ ಖಾತೆ',
    navSettings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    downloadApp: 'ಆ್ಯಪ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
    permissionsTitle: 'ಅನುಮತಿಗಳು',
    camera: 'ಕ್ಯಾಮೆರಾ',
    location: 'ಜಿಪಿಎಸ್ ಸ್ಥಳ',
    notifications: 'ಅಧಿಸೂಚನೆಗಳು',
  },
  ml: {
    ...EN_BASE,
    brandName: 'മണ്ടിമിത്ര (MandiMitra)',
    brandTagline: 'കാർഷിക വിപണികൾ താരതമ്യം ചെയ്യുക. നിങ്ങളുടെ യഥാർത്ഥ ലാഭം അറിയുക.',
    step1Title: '1. വിളയുടെ വിവരങ്ങൾ നൽകുക',
    selectCrop: 'വിള തിരഞ്ഞെടുക്കുക',
    quantity: 'അളവ്',
    unit: 'യൂണിറ്റ്',
    unitKg: 'കിലോഗ്രാം (kg)',
    unitQuintal: 'ക്വിന്റൽ (100 kg)',
    unitTon: 'മെട്രിക് ടൺ (1,000 kg)',
    step2Title: '2. വിപണി വിലയും ഗതാഗത ചെലവും',
    compareMarkets: 'മാർക്കറ്റുകൾ താരതമ്യം ചെയ്യുക',
    estimatedNetReturn: 'പ്രതീക്ഷിക്കുന്ന അറ്റാദായം',
    marketComparison: 'വിപണി താരതമ്യ പട്ടിക',
    marketCol: 'മാർക്കറ്റ് യാർഡ്',
    priceKgCol: 'വില / കിലോ',
    grossRevenueCol: 'ആകെ വിൽപന',
    transportCol: 'ഗതാഗത ചെലവ്',
    netReturnCol: 'കർഷകന്റെ അറ്റാദായം',
    effectiveRateCol: 'അറ്റവില / കിലോ',
    navMarkets: 'വിപണി താരതമ്യം',
    navNearby: 'സമീപ വിപണികൾ',
    navTransfer: 'പണം കൈമാറ്റം',
    navLedger: 'കർഷക കണക്ക്',
    navSettings: 'ക്രമീകരണങ്ങൾ',
    downloadApp: 'ആപ്പ് ഡൗൺലോഡ് ചെയ്യുക',
    permissionsTitle: 'അനുമതികൾ',
    camera: 'ക്യാമറ',
    location: 'ജിപിഎസ് സ്ഥാനം',
    notifications: 'അറിയിപ്പുകൾ',
  },
  or: {
    ...EN_BASE,
    brandName: 'ମଣ୍ଡିମିତ୍ର (MandiMitra)',
    brandTagline: 'କୃଷି ବଜାର ତୁଳନା କରନ୍ତୁ। ନିଜର ପ୍ରକୃତ ଲାଭ ଜାଣନ୍ତୁ।',
    step1Title: '୧. ଫସଲ ବିବରଣୀ ପ୍ରବେଶ କରନ୍ତୁ',
    selectCrop: 'ଫସଲ ଚୟନ କରନ୍ତୁ',
    quantity: 'ପରିମାଣ',
    unit: 'ଏକକ',
    unitKg: 'କିଲୋଗ୍ରାମ (kg)',
    unitQuintal: 'କ୍ୱିଣ୍ଟାଲ (100 kg)',
    unitTon: 'ମେଟ୍ରିକ ଟନ (1,000 kg)',
    step2Title: '୨. ବଜାର ଦର ଏବଂ ପରିବହନ ଖର୍ଚ୍ଚ',
    compareMarkets: 'ମଣ୍ଡି ତୁଳନା କରନ୍ତୁ',
    estimatedNetReturn: 'ଆନୁମାନିକ ନିଟ ଲାଭ',
    marketComparison: 'ମଣ୍ଡି ତୁଳନା ସାରଣୀ',
    marketCol: 'ମଣ୍ଡି ନାମ',
    priceKgCol: 'ଦର / କିଲୋ',
    grossRevenueCol: 'ମୋଟ ବିକ୍ରି',
    transportCol: 'ପରିବହନ ଖର୍ଚ୍ଚ',
    netReturnCol: 'ଚାଷୀଙ୍କ ନିଟ ଲାଭ',
    effectiveRateCol: 'ନିଟ ଦର / କିଲୋ',
    navMarkets: 'ମଣ୍ଡି ତୁଳନା',
    navNearby: 'ନିକଟସ୍ଥ ମଣ୍ଡି',
    navTransfer: 'ଟଙ୍କା ଟ୍ରାନ୍ସଫର',
    navLedger: 'ବହି-ଖାତା',
    navSettings: 'ସେଟିଙ୍ଗ୍ସ',
    downloadApp: 'ଆପ ଡାଉନଲୋଡ କରନ୍ତୁ',
    permissionsTitle: 'ଅନୁମତି',
    camera: 'କ୍ୟାମେରା',
    location: 'ଜିପିଏସ ଅବସ୍ଥିତି',
    notifications: 'ବିଜ୍ଞପ୍ତି',
  },
};
