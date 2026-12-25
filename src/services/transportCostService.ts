/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface VehicleOption {
  id: string;
  nameEn: string;
  nameHi: string;
  capacityKg: number;
  ratePerKm: number;
  icon: string;
}

export const FLEET_VEHICLES: VehicleOption[] = [
  {
    id: 'tractor_trolley',
    nameEn: 'Tractor Trolley',
    nameHi: 'ट्रैक्टर-ट्रॉली',
    capacityKg: 5000,
    ratePerKm: 15,
    icon: '🚜',
  },
  {
    id: 'chhota_hathi',
    nameEn: 'Chhota Hathi / Tempo',
    nameHi: 'छोटा हाथी / टेंपो',
    capacityKg: 1500,
    ratePerKm: 18,
    icon: '🛻',
  },
  {
    id: 'pickup_bolero',
    nameEn: 'Bolero Pickup',
    nameHi: 'बोलेरो पिकअप',
    capacityKg: 2500,
    ratePerKm: 22,
    icon: '🚚',
  },
  {
    id: 'truck_6tyre',
    nameEn: 'Mini Truck (6-Tyre)',
    nameHi: 'छोटा ट्रक (6-टायर)',
    capacityKg: 9000,
    ratePerKm: 30,
    icon: '🚛',
  },
];

export interface FreightCalculationResult {
  totalFreightInr: number;
  vehicle: VehicleOption;
  perKgFreightCostInr: number;
}

/**
 * Simple farmer transport cost: Distance (km) × Rate per km
 */
export function calculateSimpleFreight(
  distanceKm: number,
  totalWeightKg: number,
  vehicleId: string = 'tractor_trolley'
): FreightCalculationResult {
  const vehicle = FLEET_VEHICLES.find((v) => v.id === vehicleId) || FLEET_VEHICLES[0];
  const totalFreight = Math.max(200, Math.round(Math.max(1, distanceKm) * vehicle.ratePerKm));
  const perKgFreightCost = totalWeightKg > 0 ? Number((totalFreight / totalWeightKg).toFixed(2)) : 0;

  return {
    totalFreightInr: totalFreight,
    vehicle,
    perKgFreightCostInr: perKgFreightCost,
  };
}
