export type ProviderName = 'demo' | 'openai' | 'anthropic' | 'gemini';

export type Urgency = 'emergency' | 'urgent' | 'routine' | 'monitor';

export type MaintenanceCategory =
  | 'plumbing'
  | 'electrical'
  | 'hvac'
  | 'access-security'
  | 'appliance'
  | 'pest'
  | 'structure'
  | 'general';

export type VendorTrade =
  | 'Plumbing'
  | 'Electrical'
  | 'HVAC'
  | 'Locksmith'
  | 'Appliance'
  | 'Pest Control'
  | 'General Maintenance';

export interface MaintenanceRunRequest {
  residentName: string;
  unit: string;
  channel: 'portal' | 'sms' | 'email' | 'phone-note';
  requestText: string;
  propertyType: 'garden' | 'mid-rise' | 'single-family' | 'student' | 'senior';
  afterHours: boolean;
  photoNotes?: string;
  vendorPreference?: string;
  config?: {
    propertyName?: string;
    serviceRegion?: string;
    residentTone?: 'warm' | 'formal' | 'brief';
    emergencyThreshold?: number;
    autoDispatch?: boolean;
  };
}

export interface VendorMatch {
  id: string;
  name: string;
  trade: VendorTrade;
  phone: string;
  responseTime: string;
  hourlyRate: number;
  matchScore: number;
  matchReason: string;
}

export interface AuditEvent {
  at: string;
  actor: string;
  action: string;
  detail: string;
}

export interface MaintenanceRunResult {
  id: string;
  createdAt: string;
  provider: ProviderName;
  demoMode: boolean;
  category: MaintenanceCategory;
  urgency: Urgency;
  urgencyScore: number;
  habitabilityRisk: number;
  safetyRisk: number;
  confidence: number;
  workOrder: {
    title: string;
    description: string;
    trade: VendorTrade;
    priority: string;
    etaWindow: string;
    accessInstructions: string;
    missingInfo: string[];
    troubleshooting: string[];
  };
  vendor: VendorMatch;
  residentMessage: string;
  managerSummary: string;
  auditTrail: AuditEvent[];
  cost: {
    inputTokens: number;
    outputTokens: number;
    estimatedUsd: number;
    creditsUsed: number;
  };
  timeSavedMinutes: number;
}

export interface AiDraft {
  category: MaintenanceCategory;
  urgency: Urgency;
  urgencyScore: number;
  habitabilityRisk: number;
  safetyRisk: number;
  confidence: number;
  trade: VendorTrade;
  title: string;
  managerSummary: string;
  residentMessage: string;
  missingInfo: string[];
  troubleshooting: string[];
}
