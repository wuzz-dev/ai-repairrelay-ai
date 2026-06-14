import { findVendor } from './data.js';
import { draftWithProvider, getProviderSettings } from './ai/providers.js';
import type { AiDraft, MaintenanceCategory, MaintenanceRunRequest, MaintenanceRunResult, Urgency, VendorTrade } from './types.js';

const keywordMap: Array<{ category: MaintenanceCategory; trade: VendorTrade; keywords: string[] }> = [
  { category: 'plumbing', trade: 'Plumbing', keywords: ['leak', 'water', 'toilet', 'sink', 'pipe', 'flood', 'drain', 'sewage', 'shower'] },
  { category: 'electrical', trade: 'Electrical', keywords: ['spark', 'outlet', 'breaker', 'power', 'electrical', 'lights', 'smoke', 'burning smell'] },
  { category: 'hvac', trade: 'HVAC', keywords: ['heat', 'ac', 'air conditioner', 'hvac', 'cold', 'hot', 'thermostat', 'furnace'] },
  { category: 'access-security', trade: 'Locksmith', keywords: ['lock', 'locked out', 'key', 'door won', 'break in', 'window broken', 'security'] },
  { category: 'appliance', trade: 'Appliance', keywords: ['fridge', 'refrigerator', 'dishwasher', 'oven', 'stove', 'washer', 'dryer', 'appliance'] },
  { category: 'pest', trade: 'Pest Control', keywords: ['roach', 'bedbug', 'mice', 'mouse', 'rat', 'pest', 'ants', 'bugs'] },
  { category: 'structure', trade: 'General Maintenance', keywords: ['ceiling', 'drywall', 'wall', 'floor', 'roof', 'mold', 'stair', 'railing'] }
];

const highRiskTerms = ['flood', 'active leak', 'sparking', 'smoke', 'gas', 'sewage', 'no heat', 'no ac', 'lockout', 'locked out', 'break in', 'mold'];

export async function runMaintenanceTriage(input: MaintenanceRunRequest): Promise<MaintenanceRunResult> {
  const providerSettings = getProviderSettings();
  const aiDraft = await draftWithProvider(input);
  const draft = aiDraft ?? buildDeterministicDraft(input);
  const emergencyThreshold = input.config?.emergencyThreshold ?? 76;
  const urgency = normalizeUrgency(draft.urgencyScore, draft.urgency, emergencyThreshold);
  const vendor = findVendor(draft.trade, input.vendorPreference);
  const now = new Date().toISOString();
  const id = `rr-${Date.now().toString(36)}-${hashText(input.requestText).toString(36)}`;

  const auditTrail = [
    {
      at: now,
      actor: 'intake',
      action: 'request_received',
      detail: `${input.channel} request from ${input.residentName} in unit ${input.unit}.`
    },
    {
      at: now,
      actor: aiDraft ? providerSettings.provider : 'demo-rules',
      action: 'issue_classified',
      detail: `${draft.category} routed to ${draft.trade} with ${draft.confidence}% confidence.`
    },
    {
      at: now,
      actor: 'risk-engine',
      action: 'risk_scored',
      detail: `Urgency ${draft.urgencyScore}/100, habitability ${draft.habitabilityRisk}/100, safety ${draft.safetyRisk}/100.`
    },
    {
      at: now,
      actor: 'dispatch-router',
      action: input.config?.autoDispatch === false ? 'dispatch_staged' : 'vendor_matched',
      detail: `${vendor.name} selected for ${vendor.responseTime} response.`
    }
  ];

  return {
    id,
    createdAt: now,
    provider: providerSettings.provider,
    demoMode: !aiDraft,
    category: draft.category,
    urgency,
    urgencyScore: clamp(draft.urgencyScore, 0, 100),
    habitabilityRisk: clamp(draft.habitabilityRisk, 0, 100),
    safetyRisk: clamp(draft.safetyRisk, 0, 100),
    confidence: clamp(draft.confidence, 50, 99),
    workOrder: {
      title: draft.title,
      description: input.requestText,
      trade: draft.trade,
      priority: urgencyLabel(urgency),
      etaWindow: etaForUrgency(urgency, input.afterHours),
      accessInstructions: input.afterHours ? 'After-hours access protocol required; confirm resident availability before arrival.' : 'Confirm preferred entry window with resident.',
      missingInfo: draft.missingInfo,
      troubleshooting: draft.troubleshooting
    },
    vendor,
    residentMessage: draft.residentMessage,
    managerSummary: draft.managerSummary,
    auditTrail,
    cost: estimateCost(input, draft, Boolean(aiDraft)),
    timeSavedMinutes: urgency === 'emergency' ? 42 : urgency === 'urgent' ? 32 : 21
  };
}

function buildDeterministicDraft(input: MaintenanceRunRequest): AiDraft {
  const text = `${input.requestText} ${input.photoNotes ?? ''}`.toLowerCase();
  const match =
    keywordMap.find((entry) => entry.keywords.some((keyword) => text.includes(keyword))) ??
    ({ category: 'general', trade: 'General Maintenance', keywords: [] } as const);
  const riskHits = highRiskTerms.filter((term) => text.includes(term));
  const hasActiveLeak = text.includes('active leak') || text.includes('flood') || (text.includes('water') && text.includes('ceiling'));
  const hasElectricalHazard = text.includes('spark') || text.includes('smoke') || text.includes('burning smell');
  const hasHabitability = text.includes('no heat') || text.includes('no ac') || text.includes('sewage') || hasActiveLeak || text.includes('mold');
  const safetyRisk = hasElectricalHazard || text.includes('gas') || text.includes('break in') ? 88 : riskHits.length ? 68 : 24;
  const habitabilityRisk = hasHabitability ? 84 : match.category === 'pest' ? 56 : match.category === 'appliance' && text.includes('refrigerator') ? 62 : 28;
  const baseUrgency = Math.max(safetyRisk, habitabilityRisk, riskHits.length * 18 + (input.afterHours ? 16 : 8));
  const urgencyScore = clamp(baseUrgency + (input.propertyType === 'senior' ? 8 : 0), 15, 96);
  const urgency = urgencyScore >= 76 ? 'emergency' : urgencyScore >= 55 ? 'urgent' : urgencyScore >= 30 ? 'routine' : 'monitor';
  const title = titleFor(match.category, input.unit, urgency);
  const missingInfo = missingInfoFor(match.category, text);
  const troubleshooting = troubleshootingFor(match.category, urgency);

  return {
    category: match.category,
    urgency,
    urgencyScore,
    habitabilityRisk,
    safetyRisk,
    confidence: riskHits.length ? 92 : 84,
    trade: match.trade,
    title,
    managerSummary: `${input.residentName} reported ${match.category.replace('-', '/')} trouble in unit ${input.unit}. ${riskHits.length ? `Escalation triggers detected: ${riskHits.join(', ')}.` : 'No immediate life-safety trigger detected.'}`,
    residentMessage: residentMessage(input, title, urgency, match.trade),
    missingInfo,
    troubleshooting
  };
}

function residentMessage(input: MaintenanceRunRequest, title: string, urgency: Urgency, trade: VendorTrade): string {
  const propertyName = input.config?.propertyName ?? 'your property team';
  const greeting = input.config?.residentTone === 'formal' ? `Hello ${input.residentName},` : `Hi ${input.residentName},`;
  const eta = etaForUrgency(urgency, input.afterHours);
  return `${greeting} thanks for reporting this. We classified it as ${title.toLowerCase()} and are routing it to ${trade}. Expected response: ${eta}. If conditions worsen, there is standing water, smoke, sparks, or you feel unsafe, call emergency services first and then notify ${propertyName}.`;
}

function missingInfoFor(category: MaintenanceCategory, text: string): string[] {
  const prompts = ['Best entry window and whether maintenance may enter if nobody is home'];
  if (!text.includes('photo')) prompts.push('Clear photo or short video of the issue area');
  if (category === 'plumbing') prompts.push('Whether water is actively flowing and location of nearest shutoff');
  if (category === 'hvac') prompts.push('Thermostat reading and whether filters were recently changed');
  if (category === 'appliance') prompts.push('Appliance brand/model and any error code shown');
  if (category === 'pest') prompts.push('Room locations and when activity was first noticed');
  return prompts;
}

function troubleshootingFor(category: MaintenanceCategory, urgency: Urgency): string[] {
  if (urgency === 'emergency') {
    return ['Avoid the affected area if unsafe', 'Do not attempt repairs beyond simple shutoff steps', 'Keep phone available for vendor coordination'];
  }
  const scripts: Record<MaintenanceCategory, string[]> = {
    plumbing: ['Place a bucket or towel under slow drips', 'Check whether nearby fixtures are also affected'],
    electrical: ['Stop using the affected outlet or fixture', 'Check whether the breaker is tripped only if it is safe'],
    hvac: ['Confirm thermostat mode and battery', 'Check that vents are open and unobstructed'],
    'access-security': ['Keep ID available for lockout verification', 'Share whether the lock or key is damaged'],
    appliance: ['Power-cycle the appliance if safe', 'Move perishables if refrigerator cooling has stopped'],
    pest: ['Seal open food and note sighting locations', 'Avoid spraying before vendor inspection'],
    structure: ['Avoid putting weight on damaged surfaces', 'Photograph affected ceiling, wall, or floor areas'],
    general: ['Add a photo and preferred access time', 'Note whether the issue is getting worse']
  };
  return scripts[category];
}

function titleFor(category: MaintenanceCategory, unit: string, urgency: Urgency): string {
  const prefix = urgency === 'emergency' ? 'Emergency' : urgency === 'urgent' ? 'Priority' : 'Routine';
  return `${prefix} ${category.replace('-', '/')} work order for unit ${unit}`;
}

function normalizeUrgency(score: number, suggested: Urgency, threshold: number): Urgency {
  if (score >= threshold) return 'emergency';
  if (score >= 55) return 'urgent';
  if (score >= 30) return 'routine';
  return suggested === 'emergency' ? 'urgent' : suggested;
}

function urgencyLabel(urgency: Urgency): string {
  return urgency === 'emergency' ? 'P1 Emergency' : urgency === 'urgent' ? 'P2 Urgent' : urgency === 'routine' ? 'P3 Routine' : 'Watchlist';
}

function etaForUrgency(urgency: Urgency, afterHours: boolean): string {
  if (urgency === 'emergency') return afterHours ? '30-90 minutes' : 'same day, priority dispatch';
  if (urgency === 'urgent') return afterHours ? 'next available on-call slot' : 'within 24 hours';
  if (urgency === 'routine') return '1-2 business days';
  return 'monitor and follow up within 3 business days';
}

function estimateCost(input: MaintenanceRunRequest, draft: AiDraft, aiUsed: boolean) {
  const inputTokens = Math.ceil((input.requestText.length + (input.photoNotes?.length ?? 0)) / 4) + 280;
  const outputTokens = Math.ceil(JSON.stringify(draft).length / 4);
  const estimatedUsd = aiUsed ? Number(((inputTokens * 0.00000015 + outputTokens * 0.0000006) * 1.25).toFixed(4)) : 0;
  return {
    inputTokens,
    outputTokens,
    estimatedUsd,
    creditsUsed: aiUsed ? 2 : 1
  };
}

function hashText(value: string): number {
  return Array.from(value).reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}
