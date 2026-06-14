import { z } from 'zod';

export const maintenanceRunSchema = z.object({
  residentName: z.string().trim().min(1).max(80),
  unit: z.string().trim().min(1).max(40),
  channel: z.enum(['portal', 'sms', 'email', 'phone-note']),
  requestText: z.string().trim().min(10).max(4000),
  propertyType: z.enum(['garden', 'mid-rise', 'single-family', 'student', 'senior']),
  afterHours: z.boolean(),
  photoNotes: z.string().trim().max(1200).optional().default(''),
  vendorPreference: z.string().trim().max(80).optional().default(''),
  config: z
    .object({
      propertyName: z.string().trim().max(80).optional().default('Harbor Ridge Apartments'),
      serviceRegion: z.string().trim().max(80).optional().default('North district'),
      residentTone: z.enum(['warm', 'formal', 'brief']).optional().default('warm'),
      emergencyThreshold: z.number().int().min(50).max(95).optional().default(76),
      autoDispatch: z.boolean().optional().default(true)
    })
    .optional()
    .default({
      propertyName: 'Harbor Ridge Apartments',
      serviceRegion: 'North district',
      residentTone: 'warm',
      emergencyThreshold: 76,
      autoDispatch: true
    })
});
