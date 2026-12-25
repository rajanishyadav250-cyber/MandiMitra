/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import firebaseConfig from '../../firebase-applet-config.json';

// Google Maps Platform API key resolution
export const GOOGLE_MAPS_API_KEY: string =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) ||
  firebaseConfig.apiKey ||
  '';

export const MAPS_ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';
