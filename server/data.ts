import type { MaintenanceRunResult, VendorMatch, VendorTrade } from './types.js';

export const vendorDirectory: VendorMatch[] = [
  {
    id: 'vendor-plumb-01',
    name: 'ClearFlow Emergency Plumbing',
    trade: 'Plumbing',
    phone: '(555) 014-2280',
    responseTime: '45-90 min',
    hourlyRate: 165,
    matchScore: 94,
    matchReason: '24/7 leak response, stocked for shutoff valves and water extraction.'
  },
  {
    id: 'vendor-elec-01',
    name: 'BrightLine Electrical',
    trade: 'Electrical',
    phone: '(555) 018-2201',
    responseTime: '1-2 hours',
    hourlyRate: 155,
    matchScore: 91,
    matchReason: 'Licensed electrician with after-hours hazard coverage.'
  },
  {
    id: 'vendor-hvac-01',
    name: 'SteadyAir HVAC',
    trade: 'HVAC',
    phone: '(555) 017-9134',
    responseTime: '2-4 hours',
    hourlyRate: 145,
    matchScore: 88,
    matchReason: 'Handles no-heat/no-cool calls and keeps common filters in inventory.'
  },
  {
    id: 'vendor-lock-01',
    name: 'KeyGuard Locksmith',
    trade: 'Locksmith',
    phone: '(555) 019-7711',
    responseTime: '30-60 min',
    hourlyRate: 130,
    matchScore: 96,
    matchReason: 'Fast lockout and broken-entry dispatch with resident ID verification.'
  },
  {
    id: 'vendor-appl-01',
    name: 'Reliable Appliance Works',
    trade: 'Appliance',
    phone: '(555) 013-4044',
    responseTime: 'Next business day',
    hourlyRate: 120,
    matchScore: 86,
    matchReason: 'Covers refrigerator, dishwasher, washer, dryer, and range repairs.'
  },
  {
    id: 'vendor-pest-01',
    name: 'SafeNest Pest Control',
    trade: 'Pest Control',
    phone: '(555) 015-6388',
    responseTime: 'Same day',
    hourlyRate: 115,
    matchScore: 89,
    matchReason: 'Certified for bedbug, roach, rodent, and sanitation-sensitive response.'
  },
  {
    id: 'vendor-gen-01',
    name: 'Apex Turn & Repair',
    trade: 'General Maintenance',
    phone: '(555) 016-3002',
    responseTime: '1 business day',
    hourlyRate: 95,
    matchScore: 82,
    matchReason: 'Best fit for drywall, doors, fixtures, smoke detectors, and routine repairs.'
  }
];

export function findVendor(trade: VendorTrade, preference?: string): VendorMatch {
  const normalizedPreference = preference?.trim().toLowerCase();
  const preferred = normalizedPreference
    ? vendorDirectory.find((vendor) => vendor.name.toLowerCase().includes(normalizedPreference))
    : undefined;
  if (preferred) {
    return { ...preferred, matchScore: Math.min(99, preferred.matchScore + 2), matchReason: 'Matched manager vendor preference.' };
  }

  return vendorDirectory.find((vendor) => vendor.trade === trade) ?? vendorDirectory[vendorDirectory.length - 1];
}

export const runs: MaintenanceRunResult[] = [];

export function saveRun(run: MaintenanceRunResult): void {
  runs.unshift(run);
  if (runs.length > 30) {
    runs.pop();
  }
}

export function getRuns(): MaintenanceRunResult[] {
  return runs;
}
