import type { HealthResponse, MaintenanceRunRequest, MaintenanceRunResult } from '../types';

export async function getHealth(): Promise<HealthResponse> {
  const response = await fetch('/api/health');
  if (!response.ok) {
    throw new Error('Health check failed');
  }
  return response.json() as Promise<HealthResponse>;
}

export async function getMaintenanceRuns(): Promise<MaintenanceRunResult[]> {
  const response = await fetch('/api/runs/maintenance');
  if (!response.ok) {
    throw new Error('Unable to load maintenance runs');
  }
  const payload = (await response.json()) as { runs: MaintenanceRunResult[] };
  return payload.runs;
}

export async function createMaintenanceRun(input: MaintenanceRunRequest): Promise<MaintenanceRunResult> {
  const response = await fetch('/api/runs/maintenance', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  });
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error ?? 'Unable to run maintenance triage');
  }
  return response.json() as Promise<MaintenanceRunResult>;
}
