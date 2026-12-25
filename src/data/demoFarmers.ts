/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FarmerProfile } from '../types.ts';

export const AVATAR_OPTIONS = [
  {
    id: 'avatar_male_1',
    gender: 'male' as const,
    label: 'Farmer Portrait (Male 1)',
    url: '/images/farmer_avatar_ramesh_1793445389129.jpg',
  },
  {
    id: 'avatar_male_2',
    gender: 'male' as const,
    label: 'Farmer Portrait (Male 2)',
    url: '/images/farmer_avatar_suresh_1793445410170.jpg',
  },
  {
    id: 'avatar_female_1',
    gender: 'female' as const,
    label: 'Farmer Portrait (Female 1)',
    url: '/images/farmer_avatar_sunita_1793627922843.jpg',
  },
  {
    id: 'avatar_female_2',
    gender: 'female' as const,
    label: 'Farmer Portrait (Female 2)',
    url: '/images/farmer_avatar_anita_1793627939941.jpg',
  },
];

export const DEMO_FARMERS: FarmerProfile[] = [];
