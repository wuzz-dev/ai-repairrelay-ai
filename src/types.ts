export type Urgency = 'emergency' | 'urgent' | 'routine' | 'monitor';

export type MaintenanceRunRequest = {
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
};

export type MaintenanceRunResult = {
  id: string;
  createdAt: string;
  provider: 'demo' | 'openai' | 'anthropic' | 'gemini';
  demoMode: boolean;
  category: string;
  urgency: Urgency;
  urgencyScore: number;
  habitabilityRisk: number;
  safetyRisk: number;
  confidence: number;
  workOrder: {
    title: string;
    description: string;
    trade: string;
    priority: string;
    etaWindow: string;
    accessInstructions: string;
    missingInfo: string[];
    troubleshooting: string[];
  };
  vendor: {
    id: string;
    name: string;
    trade: string;
    phone: string;
    responseTime: string;
    hourlyRate: number;
    matchScore: number;
    matchReason: string;
  };
  residentMessage: string;
  managerSummary: string;
  auditTrail: Array<{
    at: string;
    actor: string;
    action: string;
    detail: string;
  }>;
  cost: {
    inputTokens: number;
    outputTokens: number;
    estimatedUsd: number;
    creditsUsed: number;
  };
  timeSavedMinutes: number;
};

export type HealthResponse = {
  ok: boolean;
  service: string;
  provider: string;
  demoMode: boolean;
  timestamp: string;
};
