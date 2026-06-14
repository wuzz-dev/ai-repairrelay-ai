import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getRuns, saveRun } from './data.js';
import { runMaintenanceTriage } from './maintenanceEngine.js';
import { maintenanceRunSchema } from './schema.js';
import { getProviderSettings } from './ai/providers.js';

const app = express();
const port = Number(process.env.PORT ?? 4174);
const appOrigin = process.env.APP_ORIGIN ?? 'http://localhost:5173';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDir = path.resolve(__dirname, '../client');

app.use(
  cors({
    origin: appOrigin === '*' ? true : appOrigin,
    credentials: true
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  const provider = getProviderSettings();
  res.json({
    ok: true,
    service: 'repairrelay-ai',
    provider: provider.provider,
    demoMode: provider.provider === 'demo',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/runs/maintenance', (_req, res) => {
  res.json({ runs: getRuns() });
});

app.post('/api/runs/maintenance', async (req, res) => {
  const parsed = maintenanceRunSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid maintenance run request',
      issues: parsed.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }))
    });
  }

  try {
    const result = await runMaintenanceTriage(parsed.data);
    saveRun(result);
    return res.status(201).json(result);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Unable to triage maintenance request' });
  }
});

app.use(express.static(clientDir));
app.get('*splat', (_req, res) => {
  res.sendFile(path.join(clientDir, 'index.html'));
});

app.listen(port, () => {
  console.log(`RepairRelay AI API listening on http://localhost:${port}`);
});
