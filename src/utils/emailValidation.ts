/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface EmailValidationResult {
  valid: boolean;
  normalized: string;
  errorEn?: string;
  errorHi?: string;
  suggestedEmail?: string;
}

const COMMON_DOMAIN_TYPOS: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yahoo.co': 'yahoo.co.in',
  'yaho.co.in': 'yahoo.co.in',
  'outlok.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  'hotmal.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'redifmail.com': 'rediffmail.com',
  'rediffmal.com': 'rediffmail.com',
};

const STRICT_EMAIL_REGEX =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

export function validateEmailAddress(rawEmail: string): EmailValidationResult {
  const normalized = (rawEmail || '').trim().toLowerCase();

  if (!normalized) {
    return {
      valid: false,
      normalized,
      errorEn: 'Please enter your email ID.',
      errorHi: 'कृपया अपना ईमेल आईडी दर्ज करें।',
    };
  }

  if (normalized.length > 100) {
    return {
      valid: false,
      normalized,
      errorEn: 'Email ID must be 100 characters or fewer.',
      errorHi: 'ईमेल आईडी 100 अक्षरों से कम होनी चाहिए।',
    };
  }

  if (/\s/.test(normalized) || normalized.includes('..') || !STRICT_EMAIL_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      errorEn: 'Please enter a valid email ID (e.g., name@gmail.com).',
      errorHi: 'कृपया सही ईमेल आईडी दर्ज करें (जैसे: name@gmail.com)।',
    };
  }

  const [localPart, domain] = normalized.split('@');
  if (!localPart || localPart.startsWith('.') || localPart.endsWith('.') || localPart.length > 64) {
    return {
      valid: false,
      normalized,
      errorEn: 'The username part before @ is invalid.',
      errorHi: '@ से पहले का ईमेल नाम अमान्य है।',
    };
  }

  const tld = domain.split('.').pop() || '';
  if (tld.length < 2 || /^\d+$/.test(tld)) {
    return {
      valid: false,
      normalized,
      errorEn: 'Email domain extension is invalid.',
      errorHi: 'ईमेल डोमेन एक्सटेंशन सही नहीं है।',
    };
  }

  const suggestedDomain = COMMON_DOMAIN_TYPOS[domain];
  if (suggestedDomain) {
    const suggestedEmail = `${localPart}@${suggestedDomain}`;
    return {
      valid: false,
      normalized,
      suggestedEmail,
      errorEn: `Did you mean ${suggestedEmail}?`,
      errorHi: `क्या आपका मतलब ${suggestedEmail} था?`,
    };
  }

  return {
    valid: true,
    normalized,
  };
}
