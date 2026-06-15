import {
  AlertTriangle,
  BellRing,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock3,
  CreditCard,
  DollarSign,
  FileClock,
  Gauge,
  History,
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
    requestText:
      'There is water coming through the bathroom ceiling and it is spreading toward the hallway light. I put towels down but it looks like an active leak.',
    propertyType: 'mid-rise',
    afterHours: true,
    photoNotes: 'Photo shows stained ceiling, wet floor, and water near a light fixture.',
    vendorPreference: 'ClearFlow Emergency Plumbing',
    config: { propertyName: 'Harbor Ridge Apartments', serviceRegion: 'North district', residentTone: 'warm', emergencyThreshold: 76, autoDispatch: true }
  },
  {
    residentName: 'Jon Bell',
    unit: '12C',
    channel: 'portal',
    requestText: 'The refrigerator stopped cooling this morning. Freezer is still cold but milk is warm and there is a clicking sound every few minutes.',
    propertyType: 'garden',
    afterHours: false,
    photoNotes: 'No photo. Resident says appliance display is blank.',
    vendorPreference: 'ApplianceWorks',
    config: { propertyName: 'Harbor Ridge Apartments', serviceRegion: 'North district', residentTone: 'brief', emergencyThreshold: 76, autoDispatch: true }
  },
  {
    residentName: 'Ari Brooks',
    unit: '2A',
    channel: 'phone-note',
    requestText: 'Resident says front door lock is jammed and they are locked out. They are waiting in the lobby with ID.',
    propertyType: 'student',
    afterHours: true,
    photoNotes: 'Front desk confirmed resident identity.',
    vendorPreference: 'SecureEntry Locksmith',
    config: { propertyName: 'Harbor Ridge Apartments', serviceRegion: 'Central campus', residentTone: 'formal', emergencyThreshold: 72, autoDispatch: true }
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
    'Hi Maya Chen, thanks for reporting this. We classified it as emergency plumbing work order for unit 4B and are routing it to Plumbing. Expected response: 30-90 minutes.',
  managerSummary: 'Maya Chen reported plumbing trouble in unit 4B. Escalation triggers detected: active leak.',
  auditTrail: [
    { at: new Date().toISOString(), actor: 'intake', action: 'request_received', detail: 'SMS request from Maya Chen in unit 4B.' },
    { at: new Date().toISOString(), actor: 'demo-rules', action: 'issue_classified', detail: 'Plumbing routed to Plumbing with 92% confidence.' },
    { at: new Date().toISOString(), actor: 'dispatch-router', action: 'vendor_matched', detail: 'ClearFlow Emergency Plumbing selected.' }
  ],
  cost: { inputTokens: 338, outputTokens: 221, estimatedUsd: 0, creditsUsed: 1 },
  timeSavedMinutes: 42
};

const pricing = [
  { name: 'Operator', price: '$149', volume: 'Up to 100 units', note: '500 triage credits' },
  { name: 'Portfolio', price: '$399', volume: 'Up to 500 units', note: '2,500 triage credits' },
  { name: 'Regional', price: '$899', volume: 'Up to 1,500 units', note: 'Custom routing rules' }
];

function App() {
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
  const [roiUnits, setRoiUnits] = useState(280);
  const [roiRequests, setRoiRequests] = useState(34);
  const [roiMinutes, setRoiMinutes] = useState(18);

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

  const metrics = useMemo(() => {
    const creditsUsed = runs.reduce((sum, run) => sum + run.cost.creditsUsed, 0);
    const cost = runs.reduce((sum, run) => sum + run.cost.estimatedUsd, 0);
    const time = runs.reduce((sum, run) => sum + run.timeSavedMinutes, 0);
    const emergencyCount = runs.filter((run) => run.urgency === 'emergency').length;
    return { creditsUsed, cost, time, emergencyCount, creditsRemaining: 500 - creditsUsed };
  }, [runs]);

  const roi = useMemo(() => {
    const hours = Math.round((roiRequests * roiMinutes) / 60);
    const labor = hours * 58;
    const avoidedAfterHours = Math.round(roiRequests * 0.18) * 95;
    const saved = labor + avoidedAfterHours;
    return { hours, saved, net: saved - 399, coverage: Math.max(1, Math.ceil(roiUnits / 500)) };
  }, [roiMinutes, roiRequests, roiUnits]);

  function chooseSample(index: number) {
    const sample = samples[index];
    setSelectedSample(index);
    setForm({ ...sample, config: { ...sample.config, ...settings } });
    setError('');
  }

  async function handleRun(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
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
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <Wrench size={22} aria-hidden="true" />
          <div>
            <strong>RepairRelay</strong>
            <span>Maintenance desk</span>
          </div>
        </div>
        <nav aria-label="Workspace">
          {[
            ['Intake', MessageSquareText],
            ['Triage', Gauge],
            ['Dispatch', Truck],
            ['Settings', Settings2]
          ].map(([label, Icon]) => (
            <a href={`#${String(label).toLowerCase()}`} key={String(label)}>
              {(() => {
                const IconComponent = Icon as typeof MessageSquareText;
                return <IconComponent size={17} aria-hidden="true" />;
              })()}
              {String(label)}
            </a>
          ))}
        </nav>
        <div className="sidebar-note">
          <ShieldCheck size={18} aria-hidden="true" />
          <span>Emergency routing stays rule-backed; managers can review before dispatch.</span>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p>Property operations</p>
            <h1>Maintenance triage, vendor routing, and resident updates</h1>
          </div>
          <button className="primary-action" onClick={() => void handleRun()} disabled={isRunning}>
            <Play size={17} aria-hidden="true" />
            {isRunning ? 'Running' : 'Run triage'}
          </button>
        </header>

        <section className="metric-grid">
          <Metric icon={<TimerReset size={19} />} label="Time saved" value={`${metrics.time}m`} detail="Across current queue" />
          <Metric icon={<CreditCard size={19} />} label="Credits left" value={metrics.creditsRemaining.toString()} detail={`${metrics.creditsUsed} used`} />
          <Metric icon={<DollarSign size={19} />} label="AI cost" value={`$${metrics.cost.toFixed(4)}`} detail="Demo provider is zero-cost" />
          <Metric icon={<BellRing size={19} />} label="P1 incidents" value={metrics.emergencyCount.toString()} detail="Escalated today" />
        </section>

        <section className="workbench">
          <form className="panel intake-panel" id="intake" onSubmit={(event) => void handleRun(event)}>
            <div className="panel-header">
              <div>
                <p>Resident intake</p>
                <h2>Classify a request with enough context to dispatch</h2>
              </div>
              <MessageSquareText size={20} aria-hidden="true" />
            </div>

            <div className="sample-tabs" role="tablist" aria-label="Maintenance samples">
              {samples.map((sample, index) => (
                <button type="button" className={selectedSample === index ? 'active' : ''} key={sample.unit} onClick={() => chooseSample(index)}>
                  Unit {sample.unit}
                </button>
              ))}
            </div>

            <div className="field-row">
              <label>
                Resident
                <input value={form.residentName} onChange={(event) => setForm({ ...form, residentName: event.target.value })} />
              </label>
              <label>
                Unit
                <input value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} />
              </label>
            </div>

            <div className="field-row">
              <label>
                Channel
                <select value={form.channel} onChange={(event) => setForm({ ...form, channel: event.target.value as MaintenanceRunRequest['channel'] })}>
                  <option value="sms">SMS</option>
                  <option value="portal">Portal</option>
                  <option value="email">Email</option>
                  <option value="phone-note">Phone note</option>
                </select>
              </label>
              <label>
                Property type
                <select value={form.propertyType} onChange={(event) => setForm({ ...form, propertyType: event.target.value as MaintenanceRunRequest['propertyType'] })}>
                  <option value="garden">Garden</option>
                  <option value="mid-rise">Mid-rise</option>
                  <option value="single-family">Single-family</option>
                  <option value="student">Student</option>
                  <option value="senior">Senior</option>
                </select>
              </label>
            </div>

            <label className="check-line">
              <input type="checkbox" checked={form.afterHours} onChange={(event) => setForm({ ...form, afterHours: event.target.checked })} />
              After-hours request
            </label>

            <label>
              Request details
              <textarea value={form.requestText} onChange={(event) => setForm({ ...form, requestText: event.target.value })} />
            </label>
            <label>
              Photo notes
              <textarea className="short" value={form.photoNotes ?? ''} onChange={(event) => setForm({ ...form, photoNotes: event.target.value })} />
            </label>
            <label>
              Vendor preference
              <input value={form.vendorPreference ?? ''} onChange={(event) => setForm({ ...form, vendorPreference: event.target.value })} />
            </label>
            {error ? <p className="error-line">{error}</p> : null}
            <button className="primary-action wide" disabled={isRunning}>
              {isRunning ? 'Running triage' : 'Create work order'}
            </button>
          </form>

          <section className="panel triage-panel" id="triage">
            <div className="panel-header">
              <div>
                <p>Triage result</p>
                <h2>{activeRun.workOrder.title}</h2>
              </div>
              <Gauge size={20} aria-hidden="true" />
            </div>

            <div className={`status-banner ${activeRun.urgency}`}>
              <strong>{activeRun.workOrder.priority}</strong>
              <span>{activeRun.confidence}% confidence</span>
            </div>
            <p className="summary">{activeRun.managerSummary}</p>

            <div className="score-grid">
              <Score label="Urgency" value={activeRun.urgencyScore} />
              <Score label="Habitability" value={activeRun.habitabilityRisk} />
              <Score label="Safety" value={activeRun.safetyRisk} />
            </div>

            <div className="two-lists">
              <div>
                <h3>Missing info</h3>
                {activeRun.workOrder.missingInfo.map((item) => (
                  <p key={item}>
                    <AlertTriangle size={15} aria-hidden="true" />
                    {item}
                  </p>
                ))}
              </div>
              <div>
                <h3>Troubleshooting</h3>
                {activeRun.workOrder.troubleshooting.map((item) => (
                  <p key={item}>
                    <CheckCircle2 size={15} aria-hidden="true" />
                    {item}
                  </p>
                ))}
              </div>
            </div>
          </section>
        </section>

        <section className="two-column">
          <section className="panel" id="dispatch">
            <div className="panel-header">
              <div>
                <p>Vendor dispatch</p>
                <h2>{activeRun.vendor.name}</h2>
              </div>
              <Truck size={20} aria-hidden="true" />
            </div>
            <div className="vendor-card">
              <span>{activeRun.vendor.trade}</span>
              <p>{activeRun.vendor.matchReason}</p>
              <div className="vendor-meta">
                <strong>
                  <PhoneCall size={15} aria-hidden="true" />
                  {activeRun.vendor.phone}
                </strong>
                <strong>
                  <Clock3 size={15} aria-hidden="true" />
                  {activeRun.vendor.responseTime}
                </strong>
                <strong>
                  <DollarSign size={15} aria-hidden="true" />
                  {activeRun.vendor.hourlyRate}/hr
                </strong>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <p>Resident update</p>
                <h2>Message staged for approval</h2>
              </div>
              <MailCheck size={20} aria-hidden="true" />
            </div>
            <textarea className="message-box" readOnly value={activeRun.residentMessage} />
            <button className="secondary-action">
              <MailCheck size={16} aria-hidden="true" />
              Stage update
            </button>
          </section>
        </section>

        <section className="two-column">
          <section className="panel history-panel">
            <div className="panel-header">
              <div>
                <p>Run history</p>
                <h2>Recent triage decisions</h2>
              </div>
              <History size={20} aria-hidden="true" />
            </div>
            <div className="history-list">
              {runs.map((run) => (
                <button type="button" className={activeRun.id === run.id ? 'active' : ''} key={run.id} onClick={() => setActiveRun(run)}>
                  <span>{run.workOrder.priority}</span>
                  <strong>{run.category}</strong>
                  <em>{new Date(run.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</em>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <p>Audit trail</p>
                <h2>Why the automation routed this way</h2>
              </div>
              <FileClock size={20} aria-hidden="true" />
            </div>
            <div className="audit-list">
              {activeRun.auditTrail.map((event) => (
                <p key={`${event.action}-${event.detail}`}>
                  <strong>{event.action.replaceAll('_', ' ')}</strong>
                  <span>{event.detail}</span>
                </p>
              ))}
            </div>
          </section>
        </section>

        <section className="two-column">
          <section className="panel" id="settings">
            <div className="panel-header">
              <div>
                <p>Configuration</p>
                <h2>Dispatch rules</h2>
              </div>
              <Settings2 size={20} aria-hidden="true" />
            </div>
            <div className="calculator-grid">
              <label>
                Property
                <input value={settings.propertyName} onChange={(event) => setSettings({ ...settings, propertyName: event.target.value })} />
              </label>
              <label>
                Region
                <input value={settings.serviceRegion} onChange={(event) => setSettings({ ...settings, serviceRegion: event.target.value })} />
              </label>
              <label>
                Emergency threshold
                <input type="number" min="50" max="95" value={settings.emergencyThreshold} onChange={(event) => setSettings({ ...settings, emergencyThreshold: Number(event.target.value) })} />
              </label>
              <label>
                Resident tone
                <select value={settings.residentTone} onChange={(event) => setSettings({ ...settings, residentTone: event.target.value as 'warm' | 'formal' | 'brief' })}>
                  <option value="warm">Warm</option>
                  <option value="formal">Formal</option>
                  <option value="brief">Brief</option>
                </select>
              </label>
              <label className="check-line">
                <input type="checkbox" checked={settings.autoDispatch} onChange={(event) => setSettings({ ...settings, autoDispatch: event.target.checked })} />
                Auto-dispatch when above threshold
              </label>
            </div>
            <div className="health-box">
              <Route size={17} aria-hidden="true" />
              <span>{health ? `${health.provider} provider${health.demoMode ? ' demo' : ''}` : 'API health unknown'}</span>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <p>ROI model</p>
                <h2>Manager time recovered</h2>
              </div>
              <Sparkles size={20} aria-hidden="true" />
            </div>
            <div className="calculator-grid">
              <label>
                Units
                <input type="number" min="50" value={roiUnits} onChange={(event) => setRoiUnits(Number(event.target.value))} />
              </label>
              <label>
                Monthly requests
                <input type="number" min="10" value={roiRequests} onChange={(event) => setRoiRequests(Number(event.target.value))} />
              </label>
              <label>
                Minutes saved/request
                <input type="number" min="8" value={roiMinutes} onChange={(event) => setRoiMinutes(Number(event.target.value))} />
              </label>
            </div>
            <div className="roi-result">
              <strong>${roi.net.toLocaleString()}</strong>
              <span>estimated monthly net value from {roi.hours} hours returned</span>
            </div>
          </section>
        </section>

        <section className="panel pricing-panel">
          <div className="panel-header">
            <div>
              <p>Pricing</p>
              <h2>Plans aligned to units and request volume</h2>
            </div>
            <CreditCard size={20} aria-hidden="true" />
          </div>
          <div className="pricing-grid">
            {pricing.map((plan) => (
              <article key={plan.name}>
                <span>{plan.name}</span>
                <strong>{plan.price}<small>/mo</small></strong>
                <p>{plan.volume}</p>
                <em>{plan.note}</em>
              </article>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}

function Metric({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) {
  return (
    <article className="metric-card">
      {icon}
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

function Score({ label, value }: { label: string; value: number }) {
  return (
    <div className="score-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <div>
        <i style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export default App;
