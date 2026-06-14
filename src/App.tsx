import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock3,
  CreditCard,
  DollarSign,
  FileClock,
  Gauge,
  History,
  Home,
  MailCheck,
  MessageSquareText,
  PhoneCall,
  Play,
  Route,
  Settings2,
  ShieldCheck,
  Sparkles,
  TimerReset,
  Truck,
  Wrench
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { createMaintenanceRun, getHealth, getMaintenanceRuns } from './lib/api';
import type { HealthResponse, MaintenanceRunRequest, MaintenanceRunResult } from './types';

const samples: MaintenanceRunRequest[] = [
  {
    residentName: 'Maya Chen',
    unit: '4B',
    channel: 'sms',
    requestText: 'There is water coming through the bathroom ceiling and it is spreading toward the hallway light. I put towels down but it looks like an active leak.',
    propertyType: 'mid-rise',
    afterHours: true,
    photoNotes: 'Photo shows stained ceiling, wet floor, and water near light fixture.',
    config: { propertyName: 'Harbor Ridge Apartments', residentTone: 'warm', emergencyThreshold: 76, autoDispatch: true }
  },
  {
    residentName: 'Jon Bell',
    unit: '12C',
    channel: 'portal',
    requestText: 'The refrigerator stopped cooling this morning. Freezer is still cold but milk is warm and there is a clicking sound every few minutes.',
    propertyType: 'garden',
    afterHours: false,
    config: { propertyName: 'Harbor Ridge Apartments', residentTone: 'brief', emergencyThreshold: 76, autoDispatch: true }
  },
  {
    residentName: 'Ari Brooks',
    unit: '2A',
    channel: 'phone-note',
    requestText: 'Resident says front door lock is jammed and they are locked out. They are waiting in the lobby with ID.',
    propertyType: 'student',
    afterHours: true,
    config: { propertyName: 'Harbor Ridge Apartments', residentTone: 'formal', emergencyThreshold: 72, autoDispatch: true }
  }
];

const seededRun: MaintenanceRunResult = {
  id: 'rr-demo-seeded',
  createdAt: new Date().toISOString(),
  provider: 'demo',
  demoMode: true,
  category: 'plumbing',
  urgency: 'emergency',
  urgencyScore: 91,
  habitabilityRisk: 86,
  safetyRisk: 72,
  confidence: 92,
  workOrder: {
    title: 'Emergency plumbing work order for unit 4B',
    description: samples[0].requestText,
    trade: 'Plumbing',
    priority: 'P1 Emergency',
    etaWindow: '30-90 minutes',
    accessInstructions: 'After-hours access protocol required; confirm resident availability before arrival.',
    missingInfo: ['Best entry window', 'Location of nearest shutoff'],
    troubleshooting: ['Avoid the affected area if unsafe', 'Do not attempt repairs beyond simple shutoff steps']
  },
  vendor: {
    id: 'vendor-plumb-01',
    name: 'ClearFlow Emergency Plumbing',
    trade: 'Plumbing',
    phone: '(555) 014-2280',
    responseTime: '45-90 min',
    hourlyRate: 165,
    matchScore: 94,
    matchReason: '24/7 leak response, stocked for shutoff valves and water extraction.'
  },
  residentMessage:
    'Hi Maya Chen, thanks for reporting this. We classified it as emergency plumbing work order for unit 4b and are routing it to Plumbing. Expected response: 30-90 minutes.',
  managerSummary: 'Maya Chen reported plumbing trouble in unit 4B. Escalation triggers detected: active leak.',
  auditTrail: [
    { at: new Date().toISOString(), actor: 'intake', action: 'request_received', detail: 'SMS request from Maya Chen in unit 4B.' },
    { at: new Date().toISOString(), actor: 'demo-rules', action: 'issue_classified', detail: 'plumbing routed to Plumbing with 92% confidence.' },
    { at: new Date().toISOString(), actor: 'dispatch-router', action: 'vendor_matched', detail: 'ClearFlow Emergency Plumbing selected.' }
  ],
  cost: { inputTokens: 338, outputTokens: 221, estimatedUsd: 0, creditsUsed: 1 },
  timeSavedMinutes: 42
};

function App() {
  const [activeView, setActiveView] = useState<'landing' | 'dashboard'>('landing');
  const [roiUnits, setRoiUnits] = useState(280);
  const [roiRequests, setRoiRequests] = useState(34);
  const [roiMinutes, setRoiMinutes] = useState(18);
  const [selectedSample, setSelectedSample] = useState(0);
  const [form, setForm] = useState<MaintenanceRunRequest>(samples[0]);
  const [runs, setRuns] = useState<MaintenanceRunResult[]>([seededRun]);
  const [activeRun, setActiveRun] = useState<MaintenanceRunResult>(seededRun);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState({
    emergencyThreshold: 76,
    autoDispatch: true,
    residentTone: 'warm' as 'warm' | 'formal' | 'brief',
    propertyName: 'Harbor Ridge Apartments',
    serviceRegion: 'North district'
  });

  useEffect(() => {
    getHealth().then(setHealth).catch(() => setHealth(null));
    getMaintenanceRuns()
      .then((loadedRuns) => {
        if (loadedRuns.length) {
          setRuns(loadedRuns);
          setActiveRun(loadedRuns[0]);
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    setForm({ ...samples[selectedSample], config: { ...samples[selectedSample].config, ...settings } });
  }, [selectedSample, settings]);

  const roi = useMemo(() => {
    const monthlyHours = (roiRequests * roiMinutes) / 60;
    const laborValue = monthlyHours * 58;
    const avoidedAfterHours = Math.round(roiRequests * 0.18) * 95;
    const saved = laborValue + avoidedAfterHours;
    return {
      monthlyHours: Math.round(monthlyHours),
      saved: Math.round(saved),
      net: Math.round(saved - 399),
      unitCoverage: Math.max(1, Math.round(roiUnits / 500))
    };
  }, [roiMinutes, roiRequests, roiUnits]);

  const metrics = useMemo(() => {
    const creditsUsed = runs.reduce((sum, run) => sum + run.cost.creditsUsed, 0);
    const cost = runs.reduce((sum, run) => sum + run.cost.estimatedUsd, 0);
    const time = runs.reduce((sum, run) => sum + run.timeSavedMinutes, 0);
    const emergencyCount = runs.filter((run) => run.urgency === 'emergency').length;
    return { creditsUsed, cost, time, emergencyCount, creditsRemaining: 500 - creditsUsed };
  }, [runs]);

  async function handleRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsRunning(true);
    setError('');
    try {
      const result = await createMaintenanceRun({ ...form, config: settings });
      setRuns((current) => [result, ...current.filter((run) => run.id !== seededRun.id)].slice(0, 12));
      setActiveRun(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to run triage');
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setActiveView('landing')} aria-label="RepairRelay AI home">
          <span className="brand-mark">
            <Wrench size={20} />
          </span>
          <span>
            <strong>RepairRelay AI</strong>
            <small>Maintenance automation</small>
          </span>
        </button>
        <nav>
          <button className={activeView === 'landing' ? 'active' : ''} onClick={() => setActiveView('landing')}>
            <Home size={16} /> Overview
          </button>
          <button className={activeView === 'dashboard' ? 'active' : ''} onClick={() => setActiveView('dashboard')}>
            <Gauge size={16} /> Dashboard
          </button>
        </nav>
      </header>

      {activeView === 'landing' ? (
        <Landing
          roiUnits={roiUnits}
          roiRequests={roiRequests}
          roiMinutes={roiMinutes}
          setRoiUnits={setRoiUnits}
          setRoiRequests={setRoiRequests}
          setRoiMinutes={setRoiMinutes}
          roi={roi}
          onLaunch={() => setActiveView('dashboard')}
        />
      ) : (
        <Dashboard
          form={form}
          setForm={setForm}
          selectedSample={selectedSample}
          setSelectedSample={setSelectedSample}
          runs={runs}
          activeRun={activeRun}
          setActiveRun={setActiveRun}
          health={health}
          isRunning={isRunning}
          error={error}
          settings={settings}
          setSettings={setSettings}
          metrics={metrics}
          onRun={handleRun}
        />
      )}
    </div>
  );
}

type LandingProps = {
  roiUnits: number;
  roiRequests: number;
  roiMinutes: number;
  setRoiUnits: (value: number) => void;
  setRoiRequests: (value: number) => void;
  setRoiMinutes: (value: number) => void;
  roi: { monthlyHours: number; saved: number; net: number; unitCoverage: number };
  onLaunch: () => void;
};

function Landing(props: LandingProps) {
  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <Sparkles size={16} /> AI maintenance triage
          </span>
          <h1>RepairRelay AI</h1>
          <p>
            Turn resident repair requests into prioritized work orders, vendor dispatches, and polished resident updates before the phone tree starts to burn time.
          </p>
          <div className="hero-actions">
            <button className="primary-action" onClick={props.onLaunch}>
              <Play size={18} /> Run demo triage
            </button>
            <a href="#pricing" className="secondary-action">
              View pricing
            </a>
          </div>
          <div className="trust-strip" aria-label="Trust signals">
            <span><ShieldCheck size={16} /> Audit trail</span>
            <span><Clock3 size={16} /> 24/7 routing rules</span>
            <span><CreditCard size={16} /> Metered credits</span>
          </div>
        </div>
        <div className="hero-visual" role="img" aria-label="Maintenance technician reviewing a repair request">
          <div className="hero-card status-card">
            <span>Live triage</span>
            <strong>P1 water leak</strong>
            <small>Vendor matched in 11 seconds</small>
          </div>
        </div>
      </section>

      <section className="workflow-section">
        <div className="section-heading">
          <span className="eyebrow">Before and after</span>
          <h2>From maintenance chaos to a clean dispatch queue</h2>
        </div>
        <div className="workflow-grid">
          <div className="workflow-panel before">
            <h3>Before</h3>
            {['Resident leaves partial details', 'Manager guesses urgency', 'Vendor list checked by hand', 'Resident asks for updates'].map((item) => (
              <p key={item}><AlertTriangle size={16} /> {item}</p>
            ))}
          </div>
          <div className="workflow-arrow">
            <ArrowRight size={28} />
          </div>
          <div className="workflow-panel after">
            <h3>After</h3>
            {['AI classifies issue and risk', 'Missing details requested', 'Trade and vendor are matched', 'Resident message is ready'].map((item) => (
              <p key={item}><CheckCircle2 size={16} /> {item}</p>
            ))}
          </div>
        </div>
      </section>

      <section className="roi-section">
        <div className="section-heading">
          <span className="eyebrow">ROI calculator</span>
          <h2>Estimate monthly manager time recovered</h2>
        </div>
        <div className="roi-layout">
          <div className="calculator">
            <label>
              Units managed
              <input type="range" min="50" max="1500" value={props.roiUnits} onChange={(event) => props.setRoiUnits(Number(event.target.value))} />
              <strong>{props.roiUnits}</strong>
            </label>
            <label>
              Monthly requests
              <input type="range" min="10" max="180" value={props.roiRequests} onChange={(event) => props.setRoiRequests(Number(event.target.value))} />
              <strong>{props.roiRequests}</strong>
            </label>
            <label>
              Minutes saved per request
              <input type="range" min="8" max="35" value={props.roiMinutes} onChange={(event) => props.setRoiMinutes(Number(event.target.value))} />
              <strong>{props.roiMinutes}</strong>
            </label>
          </div>
          <div className="roi-result">
            <span>Estimated impact</span>
            <strong>${props.roi.saved.toLocaleString()}</strong>
            <p>{props.roi.monthlyHours} manager hours recovered monthly, before avoided misroutes and churn risk.</p>
            <small>Portfolio plan fit: {props.roi.unitCoverage} location group{props.roi.unitCoverage > 1 ? 's' : ''}</small>
          </div>
        </div>
      </section>

      <section className="pricing-section" id="pricing">
        <div className="section-heading">
          <span className="eyebrow">Pricing</span>
          <h2>Plans aligned to unit count and request volume</h2>
        </div>
        <div className="pricing-grid">
          {[
            ['Operator', '$149', 'Up to 100 units', '500 triage credits'],
            ['Portfolio', '$399', 'Up to 500 units', '2,500 triage credits'],
            ['Regional', '$899', 'Up to 1,500 units', 'Custom routing rules']
          ].map(([name, price, units, credits]) => (
            <article className="price-card" key={name}>
              <span>{name}</span>
              <strong>{price}<small>/mo</small></strong>
              <p>{units}</p>
              <p>{credits}</p>
              <button onClick={props.onLaunch}>Try workflow</button>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

type DashboardProps = {
  form: MaintenanceRunRequest;
  setForm: (value: MaintenanceRunRequest) => void;
  selectedSample: number;
  setSelectedSample: (value: number) => void;
  runs: MaintenanceRunResult[];
  activeRun: MaintenanceRunResult;
  setActiveRun: (value: MaintenanceRunResult) => void;
  health: HealthResponse | null;
  isRunning: boolean;
  error: string;
  settings: {
    emergencyThreshold: number;
    autoDispatch: boolean;
    residentTone: 'warm' | 'formal' | 'brief';
    propertyName: string;
    serviceRegion: string;
  };
  setSettings: (value: DashboardProps['settings']) => void;
  metrics: { creditsUsed: number; cost: number; time: number; emergencyCount: number; creditsRemaining: number };
  onRun: (event: FormEvent<HTMLFormElement>) => void;
};

function Dashboard(props: DashboardProps) {
  const run = props.activeRun;
  return (
    <main className="dashboard">
      <section className="dashboard-header">
        <div>
          <span className="eyebrow"><Building2 size={16} /> Harbor Ridge portfolio</span>
          <h1>Maintenance operations dashboard</h1>
        </div>
        <div className="health-pill">
          <span className={props.health?.ok ? 'dot online' : 'dot'} />
          {props.health ? `${props.health.provider} provider${props.health.demoMode ? ' demo' : ''}` : 'API offline'}
        </div>
      </section>

      <section className="metric-grid">
        <Metric icon={<TimerReset size={18} />} label="Time saved" value={`${props.metrics.time} min`} />
        <Metric icon={<CreditCard size={18} />} label="Credits left" value={props.metrics.creditsRemaining.toString()} />
        <Metric icon={<DollarSign size={18} />} label="AI cost" value={`$${props.metrics.cost.toFixed(4)}`} />
        <Metric icon={<BellRing size={18} />} label="P1 runs" value={props.metrics.emergencyCount.toString()} />
      </section>

      <section className="workbench">
        <form className="simulator panel" onSubmit={props.onRun}>
          <div className="panel-title">
            <MessageSquareText size={18} />
            <h2>Resident request simulator</h2>
          </div>
          <div className="sample-tabs" role="tablist">
            {samples.map((sample, index) => (
              <button type="button" className={props.selectedSample === index ? 'selected' : ''} key={sample.unit} onClick={() => props.setSelectedSample(index)}>
                Unit {sample.unit}
              </button>
            ))}
          </div>
          <div className="field-row">
            <label>
              Resident
              <input value={props.form.residentName} onChange={(event) => props.setForm({ ...props.form, residentName: event.target.value })} />
            </label>
            <label>
              Unit
              <input value={props.form.unit} onChange={(event) => props.setForm({ ...props.form, unit: event.target.value })} />
            </label>
          </div>
          <div className="field-row">
            <label>
              Channel
              <select value={props.form.channel} onChange={(event) => props.setForm({ ...props.form, channel: event.target.value as MaintenanceRunRequest['channel'] })}>
                <option value="sms">SMS</option>
                <option value="portal">Portal</option>
                <option value="email">Email</option>
                <option value="phone-note">Phone note</option>
              </select>
            </label>
            <label className="toggle-line">
              After hours
              <input type="checkbox" checked={props.form.afterHours} onChange={(event) => props.setForm({ ...props.form, afterHours: event.target.checked })} />
            </label>
          </div>
          <label>
            Request details
            <textarea value={props.form.requestText} onChange={(event) => props.setForm({ ...props.form, requestText: event.target.value })} />
          </label>
          <label>
            Photo notes
            <textarea className="short" value={props.form.photoNotes ?? ''} onChange={(event) => props.setForm({ ...props.form, photoNotes: event.target.value })} />
          </label>
          {props.error && <p className="error-line">{props.error}</p>}
          <button className="primary-action wide" disabled={props.isRunning}>
            {props.isRunning ? <Clock3 size={18} /> : <Sparkles size={18} />}
            {props.isRunning ? 'Running triage' : 'Run maintenance triage'}
          </button>
        </form>

        <div className="triage-board panel">
          <div className="panel-title">
            <ClipboardList size={18} />
            <h2>Triage board</h2>
          </div>
          <div className={`urgency-banner ${run.urgency}`}>
            <span>{run.workOrder.priority}</span>
            <strong>{run.workOrder.title}</strong>
            <small>{run.confidence}% confidence</small>
          </div>
          <div className="score-grid">
            <Score label="Urgency" value={run.urgencyScore} />
            <Score label="Habitability" value={run.habitabilityRisk} />
            <Score label="Safety" value={run.safetyRisk} />
          </div>
          <div className="list-block">
            <h3>Missing info</h3>
            {run.workOrder.missingInfo.map((item) => <p key={item}><CheckCircle2 size={15} /> {item}</p>)}
          </div>
          <div className="list-block">
            <h3>Troubleshooting</h3>
            {run.workOrder.troubleshooting.map((item) => <p key={item}><Wrench size={15} /> {item}</p>)}
          </div>
        </div>

        <div className="dispatch panel">
          <div className="panel-title">
            <Truck size={18} />
            <h2>Vendor dispatch queue</h2>
          </div>
          <div className="vendor-card">
            <span>{run.vendor.trade}</span>
            <strong>{run.vendor.name}</strong>
            <p>{run.vendor.matchReason}</p>
            <div className="vendor-meta">
              <span><PhoneCall size={15} /> {run.vendor.phone}</span>
              <span><Clock3 size={15} /> {run.vendor.responseTime}</span>
              <span><DollarSign size={15} /> {run.vendor.hourlyRate}/hr</span>
            </div>
          </div>
          <div className="composer">
            <div className="panel-title slim">
              <MailCheck size={17} />
              <h3>Resident update composer</h3>
            </div>
            <textarea readOnly value={run.residentMessage} />
            <button><MessageSquareText size={16} /> Stage update</button>
          </div>
        </div>
      </section>

      <section className="lower-grid">
        <div className="panel history-panel">
          <div className="panel-title">
            <History size={18} />
            <h2>Run history</h2>
          </div>
          {props.runs.map((historyRun) => (
            <button key={historyRun.id} className={historyRun.id === run.id ? 'history-item selected' : 'history-item'} onClick={() => props.setActiveRun(historyRun)}>
              <span>{historyRun.workOrder.priority}</span>
              <strong>{historyRun.category}</strong>
              <small>{new Date(historyRun.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
            </button>
          ))}
        </div>

        <div className="panel audit-panel">
          <div className="panel-title">
            <FileClock size={18} />
            <h2>Audit trail</h2>
          </div>
          {run.auditTrail.map((event) => (
            <div className="audit-row" key={`${event.action}-${event.detail}`}>
              <span>{event.actor}</span>
              <strong>{event.action.replaceAll('_', ' ')}</strong>
              <p>{event.detail}</p>
            </div>
          ))}
        </div>

        <div className="panel settings-panel">
          <div className="panel-title">
            <Settings2 size={18} />
            <h2>Configuration</h2>
          </div>
          <label>
            Property name
            <input value={props.settings.propertyName} onChange={(event) => props.setSettings({ ...props.settings, propertyName: event.target.value })} />
          </label>
          <label>
            Emergency threshold
            <input type="range" min="50" max="95" value={props.settings.emergencyThreshold} onChange={(event) => props.setSettings({ ...props.settings, emergencyThreshold: Number(event.target.value) })} />
            <strong>{props.settings.emergencyThreshold}</strong>
          </label>
          <label>
            Resident tone
            <select value={props.settings.residentTone} onChange={(event) => props.setSettings({ ...props.settings, residentTone: event.target.value as 'warm' | 'formal' | 'brief' })}>
              <option value="warm">Warm</option>
              <option value="formal">Formal</option>
              <option value="brief">Brief</option>
            </select>
          </label>
          <label className="toggle-line">
            Auto dispatch
            <input type="checkbox" checked={props.settings.autoDispatch} onChange={(event) => props.setSettings({ ...props.settings, autoDispatch: event.target.checked })} />
          </label>
          <div className="usage-box">
            <Route size={17} />
            <span>{run.provider} pipeline</span>
            <strong>{run.cost.creditsUsed} credit{run.cost.creditsUsed > 1 ? 's' : ''}</strong>
          </div>
        </div>
      </section>
    </main>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="metric-card">
      {icon}
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function Score({ label, value }: { label: string; value: number }) {
  return (
    <div className="score">
      <span>{label}</span>
      <strong>{value}</strong>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export default App;
