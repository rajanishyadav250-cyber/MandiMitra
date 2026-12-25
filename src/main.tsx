/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { FarmerProvider } from './context/FarmerContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { captureEarlyPWAEvents } from './hooks/usePWAInstall.ts';

captureEarlyPWAEvents();

// Unregister any previously cached offline Service Workers and clear stale API/asset caches
// so MandiMitra always fetches live online data and up-to-date bundles.
if (typeof window !== 'undefined') {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        registrations.forEach((registration) => {
          registration.unregister().catch(() => {});
        });
      })
      .catch(() => {});
  }
  if ('caches' in window) {
    caches
      .keys()
      .then((keys) => {
        keys.forEach((key) => {
          caches.delete(key).catch(() => {});
        });
      })
      .catch(() => {});
  }
}

// Google Maps Platform quota defense & Vite HMR noise guard
if (typeof window !== 'undefined') {
  (window as any).gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  };
  const origError = console.error;
  console.error = (...args: unknown[]) => {
    const msg = args.map((a) => String(a)).join(' ');
    if (msg.includes('WebSocket') || msg.includes('[vite]') || msg.includes('ws://') || msg.includes('wss://')) {
      return;
    }
    origError.apply(console, args);
    if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  };
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <ThemeProvider>
      <FarmerProvider>
        <App />
      </FarmerProvider>
    </ThemeProvider>
  </ErrorBoundary>
);
