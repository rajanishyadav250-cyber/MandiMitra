/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BankAccount, MoneyTransfer } from '../types.ts';

export const INITIAL_BANK_ACCOUNTS: BankAccount[] = [];

export const INITIAL_TRANSACTIONS: MoneyTransfer[] = [];

// Helper to look up bank names from common Indian IFSC prefixes
export function lookupBankByIfsc(ifsc: string): { bankName: string; branchName: string } {
  const code = ifsc.trim().toUpperCase();
  if (code.startsWith('SBIN')) {
    return { bankName: 'State Bank of India', branchName: 'Khammam Main Branch' };
  }
  if (code.startsWith('UBIN')) {
    return { bankName: 'Union Bank of India (Andhra Bank)', branchName: 'Nelakondapalli Branch' };
  }
  if (code.startsWith('BARB')) {
    return { bankName: 'Bank of Baroda', branchName: 'Khammam Mandi Yard Branch' };
  }
  if (code.startsWith('HDFC')) {
    return { bankName: 'HDFC Bank', branchName: 'Wyra Road Agri Branch, Khammam' };
  }
  if (code.startsWith('ICIC')) {
    return { bankName: 'ICICI Bank', branchName: 'Agri Business Center, Khammam' };
  }
  if (code.startsWith('CNRB')) {
    return { bankName: 'Canara Bank', branchName: 'Kisan Seva Kendra, Khammam' };
  }
  if (code.startsWith('PUNB')) {
    return { bankName: 'Punjab National Bank', branchName: 'Agricultural Financing Hub' };
  }
  return { bankName: 'Nationalized Bank of India', branchName: 'Telangana AMC Branch' };
}
