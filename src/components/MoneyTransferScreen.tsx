/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { useFarmer } from '../context/FarmerContext.tsx';
import { BankAccount, MoneyTransfer, SupportedLanguage } from '../types.ts';
import { lookupBankByIfsc } from '../data/demoFinance.ts';
import { farmerStorage } from '../storage/farmerStorage.ts';
import { lookupIfscReal, RealIfscDetails } from '../services/realWorldService.ts';
import { QrMatrixSvg } from './QrMatrixSvg.tsx';
import {
  Wallet,
  ArrowRightLeft,
  ArrowDownLeft,
  Building2,
  QrCode,
  Plus,
  CheckCircle2,
  Printer,
  X,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  Loader2,
  Cloud,
} from 'lucide-react';

interface MoneyTransferScreenProps {
  lang: SupportedLanguage;
  farmerName?: string;
  kisanId?: string;
  phone?: string;
}

export const MoneyTransferScreen: React.FC<MoneyTransferScreenProps> = ({
  lang,
  farmerName = 'Kisan Mitra',
  kisanId = 'TS-KHM-2026',
  phone = '',
}) => {
  const { firebaseUser } = useFarmer();
  const [balance, setBalance] = useState<number>(0);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [transactions, setTransactions] = useState<MoneyTransfer[]>([]);
  const [isCloudSynced, setIsCloudSynced] = useState<boolean>(false);

  // Modals state
  const [isTransferModalOpen, setIsTransferModalOpen] = useState<boolean>(false);
  const [isAddAccountModalOpen, setIsAddAccountModalOpen] = useState<boolean>(false);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState<boolean>(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState<boolean>(false);
  const [selectedReceiptTx, setSelectedReceiptTx] = useState<MoneyTransfer | null>(null);

  // Transfer Form State
  const [transferMode, setTransferMode] = useState<'bank' | 'upi'>('upi');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [transferUpiId, setTransferUpiId] = useState<string>('');
  const [customQrUpiId, setCustomQrUpiId] = useState<string>('');
  const [transferAmount, setTransferAmount] = useState<number>(0);
  const [transferRemarks, setTransferRemarks] = useState<string>('Mandi Produce Sale Payout');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [transferSuccessTx, setTransferSuccessTx] = useState<MoneyTransfer | null>(null);

  // Record Buyer Payment Form State
  const [depositBuyerName, setDepositBuyerName] = useState<string>('');
  const [depositCropRef, setDepositCropRef] = useState<string>('');
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [depositMode, setDepositMode] = useState<'upi' | 'imps' | 'rtgs' | 'dbt'>('upi');
  const [depositUtr, setDepositUtr] = useState<string>('');
  const [depositError, setDepositError] = useState<string | null>(null);

  // Add Account Form State + Live RBI IFSC Lookup
  const [newHolderName, setNewHolderName] = useState<string>(farmerName);
  const [newAccountNumber, setNewAccountNumber] = useState<string>('');
  const [newConfirmAccountNumber, setNewConfirmAccountNumber] = useState<string>('');
  const [newIfsc, setNewIfsc] = useState<string>('');
  const [newBankName, setNewBankName] = useState<string>('');
  const [newBranchName, setNewBranchName] = useState<string>('');
  const [ifscDetails, setIfscDetails] = useState<RealIfscDetails | null>(null);
  const [isVerifyingIfsc, setIsVerifyingIfsc] = useState<boolean>(false);
  const [ifscLookupError, setIfscLookupError] = useState<string | null>(null);
  const [newAccountType, setNewAccountType] = useState<'savings' | 'current' | 'kcc'>('savings');
  const [newUpiId, setNewUpiId] = useState<string>('');
  const [accountFormError, setAccountFormError] = useState<string | null>(null);
  const [bankActionError, setBankActionError] = useState<string | null>(null);
  const [transferError, setTransferError] = useState<string | null>(null);

  const ifscRequestRef = useRef<number>(0);
  const hasLoadedLocalRef = useRef<boolean>(false);

  // Hydrate finance ledger from persistent storage (/storage/finance.json + IndexedDB)
  useEffect(() => {
    let active = true;
    farmerStorage.loadFinance().then((stored) => {
      if (!active) return;
      hasLoadedLocalRef.current = true;
      if (stored && !firebaseUser) {
        if (typeof stored.balance === 'number' && Number.isFinite(stored.balance)) {
          setBalance(Math.max(0, stored.balance));
        }
        if (Array.isArray(stored.bankAccounts)) {
          setBankAccounts(stored.bankAccounts);
          const primaryAcc = stored.bankAccounts.find((a) => a.isPrimary) || stored.bankAccounts[0];
          setSelectedAccountId(primaryAcc?.id || '');
        }
        if (Array.isArray(stored.transactions)) {
          setTransactions(stored.transactions);
        }
      }
    });
    return () => {
      active = false;
    };
  }, [firebaseUser]);

  // Real-time Firestore finance ledger sync when signed in with Firebase Auth
  useEffect(() => {
    if (!firebaseUser) {
      setIsCloudSynced(false);
      return;
    }

    const ledgerPath = `users/${firebaseUser.uid}/finance/ledger`;
    const ledgerRef = doc(db, 'users', firebaseUser.uid, 'finance', 'ledger');

    const unsub = onSnapshot(
      ledgerRef,
      async (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const parsedBal = Number(data.balance);
          const nextBalance = Number.isFinite(parsedBal) ? Math.max(0, parsedBal) : 0;
          const nextAccounts = Array.isArray(data.bankAccounts) ? (data.bankAccounts as BankAccount[]) : [];
          const nextTxs = Array.isArray(data.transactions) ? (data.transactions as MoneyTransfer[]) : [];
          setBalance(nextBalance);
          setBankAccounts(nextAccounts);
          const primaryAcc = nextAccounts.find((a) => a.isPrimary) || nextAccounts[0];
          setSelectedAccountId(primaryAcc?.id || '');
          setTransactions(nextTxs);
          farmerStorage.saveFinance({
            balance: nextBalance,
            bankAccounts: nextAccounts,
            transactions: nextTxs,
          });
          setIsCloudSynced(true);
        } else {
          // Ensure local persistence is loaded before initializing a brand-new cloud ledger
          let seedBalance = Number.isFinite(balance) ? Math.max(0, balance) : 0;
          let seedAccounts = bankAccounts;
          let seedTxs = transactions;
          if (!hasLoadedLocalRef.current) {
            const stored = await farmerStorage.loadFinance().catch(() => null);
            hasLoadedLocalRef.current = true;
            if (stored) {
              const sb = Number(stored.balance);
              if (Number.isFinite(sb)) seedBalance = Math.max(0, sb);
              if (Array.isArray(stored.bankAccounts)) seedAccounts = stored.bankAccounts;
              if (Array.isArray(stored.transactions)) seedTxs = stored.transactions;
            }
          }
          setDoc(
            ledgerRef,
            {
              userId: firebaseUser.uid,
              balance: seedBalance,
              bankAccounts: seedAccounts.slice(0, 20),
              transactions: seedTxs.slice(0, 200),
              updatedAt: new Date().toISOString(),
            },
            { merge: true }
          ).catch((err) => handleFirestoreError(err, OperationType.WRITE, ledgerPath));
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, ledgerPath);
      }
    );

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser?.uid]);

  // Keep holder name & default UPI synced when farmer profile or linked bank updates
  useEffect(() => {
    setNewHolderName(farmerName);
    const digits = phone.replace(/\D/g, '');
    const linkedUpi = bankAccounts.find((a) => a.isPrimary)?.upiId || bankAccounts[0]?.upiId || '';
    const fallbackUpi = linkedUpi || (digits.length >= 10 ? `${digits}@upi` : '');
    setTransferUpiId((prev) => (prev && prev.includes('@') ? prev : fallbackUpi));
  }, [farmerName, phone, bankAccounts]);

  // Auto-verify initial IFSC when Add Bank Account modal opens
  useEffect(() => {
    if (isAddAccountModalOpen && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(newIfsc)) {
      verifyIfscOnServer(newIfsc);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAddAccountModalOpen]);

  const persistFinanceState = async (
    nextBalance: number,
    nextAccounts: BankAccount[],
    nextTxs: MoneyTransfer[]
  ) => {
    const parsedBalance = Number(nextBalance);
    const safeBalance = Number.isFinite(parsedBalance) ? Math.max(0, parsedBalance) : 0;
    const trimmedAccounts = nextAccounts.slice(0, 20);
    const trimmedTxs = nextTxs.slice(0, 200);

    farmerStorage.saveFinance({
      balance: safeBalance,
      bankAccounts: trimmedAccounts,
      transactions: trimmedTxs,
    });

    if (firebaseUser) {
      const ledgerPath = `users/${firebaseUser.uid}/finance/ledger`;
      try {
        await setDoc(doc(db, 'users', firebaseUser.uid, 'finance', 'ledger'), {
          userId: firebaseUser.uid,
          balance: safeBalance,
          bankAccounts: trimmedAccounts,
          transactions: trimmedTxs,
          updatedAt: new Date().toISOString(),
        });
        setIsCloudSynced(true);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, ledgerPath);
      }
    }
  };

  const formatRupees = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Math.round(val));
  };

  const verifyIfscOnServer = async (code: string) => {
    const reqId = ++ifscRequestRef.current;
    setIsVerifyingIfsc(true);
    setIfscLookupError(null);
    try {
      const details = await lookupIfscReal(code);
      if (reqId !== ifscRequestRef.current) return;
      setIfscDetails(details);
      setNewBankName(details.bankName);
      setNewBranchName(details.branchName);
    } catch (err: any) {
      if (reqId !== ifscRequestRef.current) return;
      setIfscDetails(null);
      setIfscLookupError(err?.message || 'IFSC verification failed');
    } finally {
      if (reqId === ifscRequestRef.current) {
        setIsVerifyingIfsc(false);
      }
    }
  };

  const handleIfscChange = (rawIfsc: string) => {
    const clean = rawIfsc.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11);
    setNewIfsc(clean);
    setIfscLookupError(null);
    if (clean.length >= 4 && clean.length < 11) {
      setIfscDetails(null);
      const detected = lookupBankByIfsc(clean);
      setNewBankName(detected.bankName);
      setNewBranchName(detected.branchName);
    }
    if (/^[A-Z]{4}0[A-Z0-9]{6}$/.test(clean)) {
      verifyIfscOnServer(clean);
    } else if (clean.length === 11) {
      setIfscDetails(null);
      setIfscLookupError(
        lang === 'hi'
          ? 'अमान्य IFSC प्रारूप। 5वां अक्षर शून्य (0) होना चाहिए, जैसे SBIN0020412।'
          : 'Invalid IFSC format. 5th character must be 0 (e.g., SBIN0020412).'
      );
    }
  };

  const handleAddAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccountNumber || newAccountNumber !== newConfirmAccountNumber) {
      setAccountFormError(lang === 'hi' ? 'खाता संख्या मेल नहीं खाती।' : 'Account numbers do not match.');
      return;
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(newIfsc)) {
      setAccountFormError(
        lang === 'hi' ? 'कृपया मान्य 11-अक्षरों का IFSC कोड दर्ज करें।' : 'Please enter a valid 11-character IFSC code.'
      );
      return;
    }
    if (ifscLookupError) {
      setAccountFormError(ifscLookupError);
      return;
    }

    const newAcc: BankAccount = {
      id: `bank_${Date.now()}`,
      accountHolderName: newHolderName.trim() || farmerName,
      bankName: newBankName,
      accountNumber: newAccountNumber.trim(),
      ifscCode: newIfsc,
      branchName: ifscDetails?.city ? `${newBranchName}, ${ifscDetails.city}` : newBranchName,
      accountType: newAccountType,
      isPrimary: bankAccounts.length === 0,
      upiId: newUpiId.trim() || undefined,
    };

    setBankAccounts((prev) => {
      const next = [...prev, newAcc];
      if (!selectedAccountId) setSelectedAccountId(newAcc.id);
      persistFinanceState(balance, next, transactions);
      return next;
    });
    setIsAddAccountModalOpen(false);
    setNewAccountNumber('');
    setNewConfirmAccountNumber('');
    setNewIfsc('');
    setNewBankName('');
    setNewBranchName('');
    setIfscDetails(null);
    setNewUpiId('');
    setAccountFormError(null);
  };

  const handleSetPrimaryAccount = (id: string) => {
    setBankActionError(null);
    setSelectedAccountId(id);
    setBankAccounts((prev) => {
      const next = prev.map((acc) => ({
        ...acc,
        isPrimary: acc.id === id,
      }));
      persistFinanceState(balance, next, transactions);
      return next;
    });
  };

  const handleDeleteAccount = (id: string) => {
    setBankActionError(null);
    setBankAccounts((prev) => {
      const next = prev.filter((a) => a.id !== id);
      if (next.length > 0 && !next.some((a) => a.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      setSelectedAccountId(next.find((a) => a.isPrimary)?.id || next[0]?.id || '');
      persistFinanceState(balance, next, transactions);
      return next;
    });
  };

  const handleExecuteTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (transferAmount <= 0) {
      setTransferError(lang === 'hi' ? 'कृपया ₹100 या उससे अधिक राशि दर्ज करें।' : 'Please enter a valid transfer amount.');
      return;
    }
    if (transferAmount > balance) {
      setTransferError(
        lang === 'hi'
          ? 'निकासी राशि आपके उपलब्ध शेष (Balance) से अधिक है।'
          : 'Transfer amount exceeds your available balance.'
      );
      return;
    }

    const selectedAcc = bankAccounts.find((a) => a.id === selectedAccountId) || bankAccounts[0];
    if (transferMode === 'bank' && !selectedAcc) {
      setTransferError(
        lang === 'hi'
          ? 'बैंक ट्रांसफर के लिए कृपया पहले एक बैंक खाता जोड़ें या UPI का उपयोग करें।'
          : 'Please link a bank account first or switch to UPI transfer.'
      );
      return;
    }
    if (transferMode === 'upi' && !transferUpiId.trim().includes('@')) {
      setTransferError(
        lang === 'hi'
          ? 'कृपया सही UPI ID दर्ज करें (जैसे mobile@sbi)।'
          : 'Please enter a valid UPI ID (e.g. mobile@sbi).'
      );
      return;
    }

    setTransferError(null);
    setIsProcessing(true);

    setTimeout(() => {
      const targetBeneficiary =
        transferMode === 'upi'
          ? transferUpiId.trim()
          : `${selectedAcc.accountNumber.slice(-4).padStart(selectedAcc.accountNumber.length, '•')} (${selectedAcc.bankName})`;

      const utr = `UTR-${new Date().getFullYear()}${String(Date.now()).slice(-8)}`;

      const newTx: MoneyTransfer = {
        id: `tx_${Date.now()}`,
        date: new Date().toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        amount: transferAmount,
        type: transferMode === 'upi' ? 'upi_transfer' : 'payout',
        status: 'completed',
        utrNumber: utr,
        beneficiaryAccount: targetBeneficiary,
        beneficiaryName: farmerName,
        paymentMode: transferMode === 'upi' ? 'upi' : 'imps',
        remarks: transferRemarks,
      };

      const nextBalance = Math.max(0, balance - transferAmount);
      const nextTxs = [newTx, ...transactions];
      setBalance(nextBalance);
      setTransactions(nextTxs);
      persistFinanceState(nextBalance, bankAccounts, nextTxs);
      setIsProcessing(false);
      setTransferSuccessTx(newTx);
    }, 600);
  };

  const handleRecordDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositBuyerName.trim()) {
      setDepositError(lang === 'hi' ? 'कृपया खरीदार या मंडी का नाम दर्ज करें।' : 'Please enter the buyer or mandi name.');
      return;
    }
    if (depositAmount <= 0) {
      setDepositError(lang === 'hi' ? 'कृपया सही भुगतान राशि दर्ज करें।' : 'Please enter a valid received amount.');
      return;
    }

    const utr =
      depositUtr.trim() || `APMC-${new Date().getFullYear()}${String(Date.now()).slice(-8)}`;
    const newTx: MoneyTransfer = {
      id: `tx_${Date.now()}`,
      date: new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      amount: depositAmount,
      type: 'buyer_deposit',
      status: 'completed',
      utrNumber: utr,
      beneficiaryAccount: depositBuyerName.trim(),
      beneficiaryName: farmerName,
      cropLotRef: depositCropRef.trim() || undefined,
      paymentMode: depositMode,
      remarks: depositCropRef.trim() || 'Mandi Crop Sale Credit',
    };

    const nextBalance = balance + depositAmount;
    const nextTxs = [newTx, ...transactions];
    setBalance(nextBalance);
    setTransactions(nextTxs);
    persistFinanceState(nextBalance, bankAccounts, nextTxs);
    setIsDepositModalOpen(false);
    setDepositBuyerName('');
    setDepositCropRef('');
    setDepositAmount(0);
    setDepositUtr('');
    setDepositError(null);
  };

  const linkedPrimaryUpi =
    bankAccounts.find((a) => a.isPrimary)?.upiId || bankAccounts[0]?.upiId || '';
  const phoneDigits = phone.replace(/\D/g, '');
  const cleanUpiVpa =
    customQrUpiId.trim() ||
    linkedPrimaryUpi ||
    (phoneDigits.length >= 10 ? `${phoneDigits}@upi` : '');
  const receiveUpiUri = cleanUpiVpa
    ? `upi://pay?pa=${encodeURIComponent(cleanUpiVpa)}&pn=${encodeURIComponent(
        farmerName
      )}&cu=INR&tn=${encodeURIComponent('MandiMitra Produce Payout')}`
    : '';

  return (
    <div className="space-y-6">
      {/* Balance & Quick Actions Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>{lang === 'hi' ? 'कुल उपलब्ध मंडी शेष (Balance)' : 'Available Mandi Escrow Balance'}</span>
            </span>
            <div className="flex items-baseline flex-wrap gap-3">
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
                {formatRupees(balance)}
              </h2>
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-800 px-2 py-0.5 rounded-full">
                Active APMC Account
              </span>
              {isCloudSynced && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 px-2 py-0.5 rounded-full">
                  <Cloud className="w-3 h-3" />
                  <span>{lang === 'hi' ? 'क्लाउड सिंक' : 'Cloud Synced'}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'hi'
                ? 'यह राशि आपकी हालिया फसल बिक्री, अग्रिम टोकन और ई-नाम भुगतान से जुड़ी है।'
                : 'Direct payout balance from certified buyer consignments & e-NAM trade escrows.'}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 w-full md:w-auto">
            <button
              type="button"
              onClick={() => {
                setDepositError(null);
                setIsDepositModalOpen(true);
              }}
              className="col-span-2 sm:col-span-1 flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-md shadow-emerald-900/10 cursor-pointer transition-colors"
            >
              <ArrowDownLeft className="w-4 h-4" />
              <span>{lang === 'hi' ? '+ भुगतान प्राप्त दर्ज करें' : '+ Record Buyer Payment'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTransferSuccessTx(null);
                setTransferError(null);
                setIsTransferModalOpen(true);
              }}
              className="flex items-center justify-center gap-2 min-h-11 px-3.5 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 font-bold text-xs cursor-pointer transition-colors"
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>{lang === 'hi' ? 'पैसे निकालें / ट्रांसफर' : 'Transfer to Bank / UPI'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsQrModalOpen(true)}
              className="flex items-center justify-center gap-2 min-h-11 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs cursor-pointer transition-colors"
            >
              <QrCode className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{lang === 'hi' ? 'भुगतान क्यूआर कोड' : 'Receive via QR'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddAccountModalOpen(true)}
              className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'hi' ? 'नया खाता जोड़ें' : '+ Link Account'}</span>
            </button>
          </div>
        </div>

        {/* Security Assurance Badge */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>RBI IFSC Verified Banking · Direct NPCI IMPS / UPI Deep-Link Settlement</span>
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            Kisan ID: <strong className="text-slate-700 dark:text-slate-300">{kisanId}</strong>
          </span>
        </div>
      </div>

      {/* Linked Bank Accounts Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>{lang === 'hi' ? 'जुड़े हुए बैंक खाते व यूपीआई' : 'Verified Farmer Bank Accounts'}</span>
          </h3>
          <span className="text-xs text-slate-500">{bankAccounts.length} Linked Accounts</span>
        </div>

        {bankActionError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{bankActionError}</span>
            </span>
            <button type="button" onClick={() => setBankActionError(null)} className="text-rose-600 font-bold cursor-pointer min-h-10 min-w-10 flex items-center justify-center shrink-0">
              ✕
            </button>
          </div>
        )}

        {bankAccounts.length === 0 ? (
          <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 text-center space-y-3">
            <Building2 className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {lang === 'hi' ? 'अभी कोई बैंक खाता जुड़ा नहीं है' : 'No Bank Account Linked Yet'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {lang === 'hi'
                  ? 'सीधे मंडी भुगतान और IMPS ट्रांसफर के लिए अपना RBI-सत्यापित बैंक खाता जोड़ें।'
                  : 'Link your bank account using your 11-character IFSC code for direct APMC settlements.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsAddAccountModalOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'hi' ? 'बैंक खाता जोड़ें' : 'Link Bank Account'}</span>
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bankAccounts.map((acc) => (
            <div
              key={acc.id}
              className={`p-5 rounded-2xl border transition-all ${
                acc.isPrimary
                  ? 'bg-gradient-to-br from-emerald-50/70 to-white dark:from-emerald-950/40 dark:to-slate-900 border-emerald-300 dark:border-emerald-700 shadow-xs'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                      {acc.bankName}
                    </h4>
                    {acc.isPrimary && (
                      <span className="text-[10px] font-bold bg-emerald-700 text-white px-2 py-0.2 rounded-full">
                        Primary Account
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{acc.branchName}</p>
                </div>
                <span className="text-xs font-mono font-semibold uppercase bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded">
                  {acc.accountType}
                </span>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Account Number</span>
                  <strong className="font-mono text-slate-800 dark:text-slate-200 text-sm">
                    •••• •••• {acc.accountNumber.slice(-4)}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">IFSC Code</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">{acc.ifscCode}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Account Holder</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{acc.accountHolderName}</span>
                </div>
                {acc.upiId && (
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase">Linked UPI ID</span>
                    <span className="font-mono text-emerald-700 dark:text-emerald-400 font-semibold">{acc.upiId}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 text-xs pt-2 border-t border-slate-50 dark:border-slate-800">
                {!acc.isPrimary ? (
                  <button
                    type="button"
                    onClick={() => handleSetPrimaryAccount(acc.id)}
                    className="min-h-11 sm:min-h-8 inline-flex items-center text-emerald-700 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
                  >
                    Make Primary Account
                  </button>
                ) : (
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Default for Direct Mandi Payouts</span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleDeleteAccount(acc.id)}
                  className="min-h-11 sm:min-h-8 px-2 inline-flex items-center text-slate-500 hover:text-rose-600 font-semibold cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>

      {/* Transaction History Ledger */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {lang === 'hi' ? 'लेन-देन बहीखाता (Transfer History)' : 'Money Transfer & Settlement Ledger'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {lang === 'hi' ? 'सभी भुगतान और बैंक निकासी की डिजिटल रसीदें' : 'Audit log of all credits, UPI withdrawals, and bank payouts'}
            </p>
          </div>
        </div>

        {transactions.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <Wallet className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {lang === 'hi' ? 'अभी कोई लेन-देन दर्ज नहीं है' : 'No Transactions Recorded Yet'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {lang === 'hi'
                  ? 'जब आप किसी खरीदार से फसल बिक्री का भुगतान दर्ज करेंगे या बैंक ट्रांसफर करेंगे, तो रसीद यहाँ दिखेगी।'
                  : 'Record a buyer payment when you sell produce, and digital receipts will appear here.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDepositError(null);
                setIsDepositModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
            >
              <ArrowDownLeft className="w-4 h-4" />
              <span>{lang === 'hi' ? '+ भुगतान प्राप्त दर्ज करें' : '+ Record Buyer Payment'}</span>
            </button>
          </div>
        ) : (
        <>
        {/* Mobile Card View (<768px) */}
        <div className="md:hidden mt-4 space-y-3">
          {transactions.map((tx) => (
            <div
              key={tx.id}
              className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                    {tx.beneficiaryAccount}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {tx.remarks || 'APMC Settlement'}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-black tabular-nums text-base">
                    {tx.type === 'buyer_deposit' ? (
                      <span className="text-emerald-700 dark:text-emerald-400">+{formatRupees(tx.amount)}</span>
                    ) : (
                      <span className="text-slate-900 dark:text-white">−{formatRupees(tx.amount)}</span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>Success</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">{tx.utrNumber}</span>
                <div className="flex items-center gap-1.5">
                  <span className="uppercase text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                    {tx.paymentMode}
                  </span>
                  <span>{tx.date}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedReceiptTx(tx)}
                className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-emerald-600" />
                <span>{lang === 'hi' ? 'भुगतान रसीद देखें / प्रिंट करें' : 'View & Print Receipt'}</span>
              </button>
            </div>
          ))}
        </div>

        {/* Desktop Table View (>=768px) */}
        <div className="hidden md:block mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider font-semibold">
                <th className="py-3 px-3">Date & Time</th>
                <th className="py-3 px-3">UTR Reference No.</th>
                <th className="py-3 px-3">Beneficiary / Account</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3 text-right">Amount</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">{tx.date}</td>
                  <td className="py-3 px-3 font-mono font-bold text-slate-800 dark:text-slate-200">{tx.utrNumber}</td>
                  <td className="py-3 px-3">
                    <span className="font-semibold text-slate-900 dark:text-white block">{tx.beneficiaryAccount}</span>
                    <span className="text-[10px] text-slate-400">{tx.remarks || 'APMC Settlement'}</span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="uppercase text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {tx.paymentMode}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-black tabular-nums text-sm">
                    {tx.type === 'buyer_deposit' ? (
                      <span className="text-emerald-700 dark:text-emerald-400">+{formatRupees(tx.amount)}</span>
                    ) : (
                      <span className="text-slate-900 dark:text-white">−{formatRupees(tx.amount)}</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Success</span>
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedReceiptTx(tx)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      title="View & Print Payment Receipt"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
        )}
      </div>

      {/* MODAL 1: Transfer Money Modal */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {lang === 'hi' ? 'राशि ट्रांसफर / निकासी' : 'Transfer & Withdraw Money'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsTransferModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {transferSuccessTx ? (
              /* Success Screen */
              <div className="py-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-md">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="text-xl font-black text-slate-900 dark:text-white">
                    {formatRupees(transferSuccessTx.amount)} Settlement Recorded!
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Assigned to {transferSuccessTx.beneficiaryAccount}
                  </p>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 text-left text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400">UTR Reference:</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{transferSuccessTx.utrNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Timestamp:</span>
                    <span className="text-slate-700 dark:text-slate-300">{transferSuccessTx.date}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Channel:</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {transferSuccessTx.paymentMode.toUpperCase()} Payout Ledger
                    </span>
                  </div>
                </div>

                {transferSuccessTx.paymentMode === 'upi' && (
                  <a
                    href={`upi://pay?pa=${encodeURIComponent(
                      transferSuccessTx.beneficiaryAccount
                    )}&pn=${encodeURIComponent(farmerName)}&am=${transferSuccessTx.amount}&cu=INR&tn=${encodeURIComponent(
                      transferSuccessTx.remarks || 'MandiMitra Payout'
                    )}`}
                    className="w-full min-h-11 py-2.5 px-3 bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'फोन के UPI ऐप में खोलें (GPay/PhonePe)' : 'Launch Installed UPI App'}</span>
                  </a>
                )}

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedReceiptTx(transferSuccessTx);
                      setIsTransferModalOpen(false);
                    }}
                    className="flex-1 min-h-11 py-2.5 px-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    View & Print Voucher
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsTransferModalOpen(false)}
                    className="flex-1 min-h-11 py-2.5 px-3 bg-emerald-700 text-white font-bold text-xs rounded-xl hover:bg-emerald-800 transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              /* Transfer Form */
              <form onSubmit={handleExecuteTransfer} className="mt-4 space-y-4">
                {transferError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{transferError}</span>
                  </div>
                )}

                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-100 dark:border-emerald-800 text-xs flex justify-between items-center">
                  <span className="text-emerald-900 dark:text-emerald-200">Current Available Balance:</span>
                  <strong className="text-emerald-900 dark:text-emerald-100 font-black text-sm tabular-nums">
                    {formatRupees(balance)}
                  </strong>
                </div>

                {/* Transfer Mode Tabs */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Select Payout Channel
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTransferMode('upi')}
                      className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                        transferMode === 'upi'
                          ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-100 ring-2 ring-emerald-500/30'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <span>Instant UPI (0 Charges)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTransferMode('bank')}
                      className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                        transferMode === 'bank'
                          ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-100 ring-2 ring-emerald-500/30'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <span>IMPS / Bank Transfer</span>
                    </button>
                  </div>
                </div>

                {/* Destination Selector */}
                {transferMode === 'upi' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Enter UPI ID (VPA)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. mobile@sbi"
                      value={transferUpiId}
                      onChange={(e) => setTransferUpiId(e.target.value)}
                      className="w-full min-h-11 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm font-mono focus:outline-emerald-600"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Select Linked Bank Account
                    </label>
                    {bankAccounts.length === 0 ? (
                      <div className="p-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
                        <span>{lang === 'hi' ? 'कोई बैंक खाता जुड़ा नहीं है।' : 'No bank account linked yet.'}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setIsTransferModalOpen(false);
                            setIsAddAccountModalOpen(true);
                          }}
                          className="font-bold text-emerald-700 dark:text-emerald-400 underline cursor-pointer shrink-0"
                        >
                          {lang === 'hi' ? 'खाता जोड़ें' : 'Link Account'}
                        </button>
                      </div>
                    ) : (
                      <select
                        value={selectedAccountId}
                        onChange={(e) => setSelectedAccountId(e.target.value)}
                        className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-xs font-medium focus:outline-emerald-600"
                      >
                        {bankAccounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.bankName} — A/C •••• {a.accountNumber.slice(-4)} ({a.accountType.toUpperCase()})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                {/* Amount input & quick chips */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Transfer Amount (₹)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="100"
                    max={balance}
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full min-h-12 px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-lg font-bold tabular-nums focus:outline-emerald-600"
                  />
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    {[5000, 10000, 25000, 50000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setTransferAmount(Math.min(balance, amt))}
                        className="min-h-10 sm:min-h-7 px-3 py-1.5 text-xs sm:text-[11px] font-bold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-100 dark:hover:bg-emerald-950 cursor-pointer"
                      >
                        ₹{amt / 1000}k
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setTransferAmount(balance)}
                      className="min-h-10 sm:min-h-7 px-3 py-1.5 text-xs sm:text-[11px] font-bold rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 cursor-pointer ml-auto"
                    >
                      Full Balance
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'hi' ? 'टिप्पणी / फसल लॉट विवरण' : 'Remarks / Crop Lot Ref'}
                  </label>
                  <input
                    type="text"
                    value={transferRemarks}
                    onChange={(e) => setTransferRemarks(e.target.value)}
                    className="w-full min-h-11 px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-xs focus:outline-emerald-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isProcessing || transferAmount <= 0 || balance <= 0 || (transferMode === 'bank' && bankAccounts.length === 0)}
                  className="w-full min-h-12 mt-3 py-3 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                  <span>{isProcessing ? 'Recording Settlement...' : `Confirm Transfer of ${formatRupees(transferAmount)}`}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL 2: Add Bank Account Modal (with Live RBI IFSC Verification) */}
      {isAddAccountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {lang === 'hi' ? 'नया बैंक खाता जोड़ें' : 'Link Farmer Bank Account'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddAccountModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {accountFormError && (
              <div className="p-3 my-3 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{accountFormError}</span>
              </div>
            )}

            <form onSubmit={handleAddAccountSubmit} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Account Holder Name (as per Bank Passbook)
                </label>
                <input
                  type="text"
                  required
                  value={newHolderName}
                  onChange={(e) => setNewHolderName(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg focus:outline-emerald-600 text-base sm:text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Bank IFSC Code (11 characters — Live RBI Directory Check)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    maxLength={11}
                    placeholder="e.g. SBIN0020412"
                    value={newIfsc}
                    onChange={(e) => handleIfscChange(e.target.value)}
                    className="w-full min-h-11 px-3 py-2 pr-9 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-mono focus:outline-emerald-600 text-base sm:text-sm"
                  />
                  {isVerifyingIfsc && (
                    <Loader2 className="w-4 h-4 text-emerald-600 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                  )}
                </div>

                {ifscLookupError ? (
                  <div className="mt-1.5 text-[11px] text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{ifscLookupError}</span>
                  </div>
                ) : newBankName ? (
                  <div className="mt-1.5 p-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/70 space-y-1">
                    <div className="text-[11px] text-emerald-800 dark:text-emerald-300 font-bold flex items-center justify-between gap-2">
                      <span>
                        {newBankName}{newBranchName ? ` (${newBranchName})` : ''}
                      </span>
                      {ifscDetails?.verifiedLive && (
                        <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-700 text-white px-1.5 py-0.5 rounded">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          RBI Verified
                        </span>
                      )}
                    </div>
                    {ifscDetails && (
                      <div className="text-[10px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        {ifscDetails.city && (
                          <span>
                            {ifscDetails.city}, {ifscDetails.state}
                          </span>
                        )}
                        {ifscDetails.upiSupported && <span className="font-bold text-emerald-700 dark:text-emerald-400">· UPI</span>}
                        {ifscDetails.impsSupported && <span className="font-bold text-emerald-700 dark:text-emerald-400">· IMPS</span>}
                        {ifscDetails.rtgsSupported && <span className="font-bold text-emerald-700 dark:text-emerald-400">· RTGS</span>}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {lang === 'hi'
                      ? 'बैंक और शाखा का लाइव RBI सत्यापन करने के लिए 11-अक्षरों का IFSC कोड दर्ज करें।'
                      : 'Enter your 11-character bank IFSC code for live RBI branch verification.'}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Bank Account Number
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    required
                    placeholder="Account Number"
                    value={newAccountNumber}
                    onChange={(e) => setNewAccountNumber(e.target.value)}
                    className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-mono focus:outline-emerald-600 text-base sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Re-enter Account Number
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    placeholder="Confirm Number"
                    value={newConfirmAccountNumber}
                    onChange={(e) => setNewConfirmAccountNumber(e.target.value)}
                    className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-mono focus:outline-emerald-600 text-base sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Account Type
                  </label>
                  <select
                    value={newAccountType}
                    onChange={(e) => setNewAccountType(e.target.value as any)}
                    className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm"
                  >
                    <option value="savings">Savings Account</option>
                    <option value="kcc">Kisan Credit Card (KCC)</option>
                    <option value="current">Current Account</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Linked UPI ID (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. mobile@upi"
                    value={newUpiId}
                    onChange={(e) => setNewUpiId(e.target.value)}
                    className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-mono text-base sm:text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddAccountModalOpen(false)}
                  className="min-h-11 px-4 py-2 text-slate-600 dark:text-slate-400 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isVerifyingIfsc || Boolean(ifscLookupError)}
                  className="min-h-11 px-5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  Save & Link Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Receive via UPI QR Code + Real NPCI Deep-Link */}
      {isQrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-sm w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 text-center space-y-4 max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Direct Farmer Payment QR
              </span>
              <button
                type="button"
                onClick={() => setIsQrModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-left space-y-1.5">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {lang === 'hi' ? 'अपनी UPI ID (VPA) लिखें या जांचें' : 'Your UPI ID (VPA)'}
              </label>
              <input
                type="text"
                placeholder="e.g. yournumber@ybl"
                value={customQrUpiId || cleanUpiVpa}
                onChange={(e) => setCustomQrUpiId(e.target.value)}
                className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-mono text-sm focus:outline-emerald-600"
              />
            </div>

            {receiveUpiUri ? (
              <>
                <div className="w-52 h-52 mx-auto bg-white p-3 rounded-2xl shadow-lg border border-slate-200 flex items-center justify-center">
                  <QrMatrixSvg
                    value={receiveUpiUri}
                    size={184}
                    className="w-full h-full"
                    ariaLabel="Farmer UPI QR Code"
                  />
                </div>

                <div>
                  <strong className="text-base font-bold text-slate-900 dark:text-white block">{farmerName}</strong>
                  <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400 font-semibold">{cleanUpiVpa}</span>
                  <span className="text-[11px] text-slate-500 block mt-1">Scan using any UPI App (GPay, PhonePe, Paytm, BHIM)</span>
                </div>

                <a
                  href={receiveUpiUri}
                  className="w-full min-h-11 py-2.5 px-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? 'UPI ऐप में भुगतान खोलें' : 'Pay / Request via UPI App'}</span>
                </a>
              </>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                {lang === 'hi'
                  ? 'क्यूआर कोड बनाने के लिए ऊपर अपनी UPI ID दर्ज करें।'
                  : 'Enter your UPI ID above to generate a live payment QR code.'}
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsQrModalOpen(false)}
              className="w-full min-h-11 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 rounded-xl font-bold text-xs cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* MODAL 5: Record Buyer Payment / Deposit */}
      {isDepositModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ArrowDownLeft className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {lang === 'hi' ? 'खरीदार भुगतान दर्ज करें' : 'Record Buyer Payment Received'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsDepositModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordDeposit} className="mt-4 space-y-3.5 text-xs">
              {depositError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{depositError}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === 'hi' ? 'खरीदार / मंडी व्यापारी का नाम' : 'Buyer / Mandi Trader Name'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={lang === 'hi' ? 'जैसे: श्री साईं ट्रेडर्स, खम्मम' : 'e.g. Sri Sai Traders, Khammam AMC'}
                  value={depositBuyerName}
                  onChange={(e) => setDepositBuyerName(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm focus:outline-emerald-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'hi' ? 'प्राप्त राशि (₹)' : 'Amount Received (₹)'}
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    required
                    placeholder="0"
                    value={depositAmount || ''}
                    onChange={(e) => setDepositAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-bold tabular-nums text-base sm:text-sm focus:outline-emerald-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'hi' ? 'भुगतान माध्यम' : 'Payment Mode'}
                  </label>
                  <select
                    value={depositMode}
                    onChange={(e) => setDepositMode(e.target.value as 'upi' | 'imps' | 'rtgs' | 'dbt')}
                    className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm"
                  >
                    <option value="upi">UPI</option>
                    <option value="imps">IMPS</option>
                    <option value="rtgs">RTGS / NEFT</option>
                    <option value="dbt">e-NAM / DBT</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'hi' ? 'फसल व लॉट विवरण (वैकल्पिक)' : 'Crop & Lot Ref (Optional)'}
                  </label>
                  <input
                    type="text"
                    placeholder={lang === 'hi' ? 'जैसे: तेजा मिर्च 15 क्विंटल' : 'e.g. Teja Chilli · 15 Qtl'}
                    value={depositCropRef}
                    onChange={(e) => setDepositCropRef(e.target.value)}
                    className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg text-base sm:text-sm focus:outline-emerald-600"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {lang === 'hi' ? 'UTR / रसीद संख्या (वैकल्पिक)' : 'UTR / Slip Ref (Optional)'}
                  </label>
                  <input
                    type="text"
                    placeholder="Auto-generated if blank"
                    value={depositUtr}
                    onChange={(e) => setDepositUtr(e.target.value)}
                    className="w-full min-h-11 px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-mono text-base sm:text-sm focus:outline-emerald-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsDepositModalOpen(false)}
                  className="min-h-11 px-4 py-2 text-slate-600 dark:text-slate-400 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-11 px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  {lang === 'hi' ? 'बहीखाते में जोड़ें' : 'Credit to Ledger'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Printable Transaction Receipt Voucher */}
      {selectedReceiptTx && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold uppercase text-slate-500">MandiMitra Official Payout Voucher</span>
              <button
                type="button"
                onClick={() => setSelectedReceiptTx(null)}
                className="text-slate-400 hover:text-slate-600 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3 text-xs">
              <div className="text-center pb-2 border-b border-slate-200 dark:border-slate-700">
                <h4 className="font-black text-emerald-800 dark:text-emerald-300 text-base">APMC DIGITAL SETTLEMENT VOUCHER</h4>
                <span className="text-[10px] text-slate-400 font-mono">NPCI Reference Ledger</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Date:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedReceiptTx.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">UTR Reference:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{selectedReceiptTx.utrNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Beneficiary:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedReceiptTx.beneficiaryName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Credited To:</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">{selectedReceiptTx.beneficiaryAccount}</span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-slate-200 dark:border-slate-700">
                <span className="font-bold text-slate-700 dark:text-slate-300">Amount Settled:</span>
                <span className="text-lg font-black text-emerald-800 dark:text-emerald-300 tabular-nums">
                  {formatRupees(selectedReceiptTx.amount)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full sm:w-auto flex items-center justify-center gap-1.5 min-h-11 px-4 py-2 bg-emerald-700 text-white font-bold text-xs rounded-xl hover:bg-emerald-800 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Voucher</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
