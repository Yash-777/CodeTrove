import { useEffect, useMemo, useState } from 'react';
import { Activity, CheckCircle2, CircleHelp, GitBranch, Play, RotateCcw, ShieldAlert, Sparkles, XCircle } from 'lucide-react';
import ToolBackLink from '../../components/ToolBackLink.jsx';
import './SagaSimulatorPage.css';

const STEPS = [
  { id: 'payment', name: 'Payment', service: 'payment-service', action: 'Authorize payment', compensate: 'Refund payment', color: '#7c3aed' },
  { id: 'inventory', name: 'Inventory', service: 'inventory-service', action: 'Reserve stock', compensate: 'Release stock', color: '#2563eb' },
  { id: 'shipping', name: 'Shipping', service: 'shipping-service', action: 'Create shipment', compensate: 'Cancel shipment', color: '#0891b2' },
  { id: 'notification', name: 'Notification', service: 'notification-service', action: 'Send confirmation', compensate: 'Send cancellation', color: '#ea580c' },
];

const MODES = {
  orchestration: {
    label: 'Orchestration',
    short: 'Coordinator-led',
    description: 'A central saga coordinator calls each service and explicitly invokes compensating actions when a later step fails.',
  },
  choreography: {
    label: 'Choreography',
    short: 'Event-driven',
    description: 'Each service listens for the previous event, performs its work, and publishes the next event or a compensating event.',
  },
};

const SPEEDS = { slow: 1200, normal: 760, fast: 360 };

function eventLabel(event) {
  if (event.type === 'start') return 'Saga started';
  if (event.type === 'success') return `${event.step.action} succeeded`;
  if (event.type === 'failure') return `${event.step.action} failed`;
  return `${event.step.compensate} completed`;
}

export default function SagaSimulatorPage() {
  const [mode, setMode] = useState('orchestration');
  const [failure, setFailure] = useState('inventory');
  const [speed, setSpeed] = useState('normal');
  const [orderId, setOrderId] = useState('order-1042');
  const [run, setRun] = useState({ phase: 'idle', cursor: 0, successful: [], events: [], failedStep: null });

  const currentMode = MODES[mode];
  const isActive = run.phase === 'executing' || run.phase === 'compensating';
  const completedCount = run.successful.length;
  const progress = run.phase === 'completed' ? 100 : Math.min(100, Math.round((completedCount / STEPS.length) * 100));

  useEffect(() => {
    if (!isActive) return undefined;
    const timer = window.setInterval(() => {
      setRun((current) => {
        if (current.phase === 'executing') {
          const step = STEPS[current.cursor];
          if (!step) return { ...current, phase: 'completed' };
          if (failure !== 'none' && step.id === failure) {
            return {
              ...current,
              phase: current.successful.length ? 'compensating' : 'failed',
              cursor: current.successful.length - 1,
              failedStep: step,
              events: [...current.events, { type: 'failure', step }],
            };
          }
          const successful = [...current.successful, step.id];
          const events = [...current.events, { type: 'success', step }];
          return { ...current, successful, events, cursor: current.cursor + 1, phase: current.cursor === STEPS.length - 1 ? 'completed' : 'executing' };
        }
        if (current.phase === 'compensating') {
          const step = STEPS[current.cursor];
          if (!step) return { ...current, phase: 'failed' };
          const events = [...current.events, { type: 'compensated', step }];
          return { ...current, events, cursor: current.cursor - 1, phase: current.cursor === 0 ? 'failed' : 'compensating' };
        }
        return current;
      });
    }, SPEEDS[speed]);
    return () => window.clearInterval(timer);
  }, [failure, isActive, speed]);

  const reset = () => setRun({ phase: 'idle', cursor: 0, successful: [], events: [], failedStep: null });
  const start = () => setRun({ phase: 'executing', cursor: 0, successful: [], events: [{ type: 'start' }], failedStep: null });
  const stepState = useMemo(() => Object.fromEntries(STEPS.map((step) => {
    const events = run.events.filter((event) => event.step?.id === step.id);
    const last = events.at(-1);
    return [step.id, last?.type || 'pending'];
  })), [run.events]);

  return (
    <main className="saga-page">
      <ToolBackLink />
      <header className="saga-hero">
        <div>
          <p className="saga-eyebrow"><Activity size={14} /> ASYNC & STREAMING / SIMULATOR</p>
          <h1>Saga Pattern Simulator</h1>
          <p>Run a distributed order transaction across Payment, Inventory, Shipping, and Notification. Inject a failure and watch compensating transactions restore consistency without a distributed lock or 2PC.</p>
        </div>
        <div className="saga-hero-badge"><GitBranch size={22} /><span>Eventual consistency<br /><small>Browser-only simulation</small></span></div>
      </header>

      <section className="saga-summary" aria-label="Saga status">
        <div><span>Mode</span><strong>{currentMode.label}</strong></div>
        <div><span>Order</span><strong>{orderId}</strong></div>
        <div><span>Forward steps</span><strong>{completedCount} / {STEPS.length}</strong></div>
        <div><span>State</span><strong className={`saga-state saga-state--${run.phase}`}>{run.phase === 'idle' ? 'Ready' : run.phase}</strong></div>
      </section>

      <section className="saga-simulator-card">
        <div className="saga-card-head">
          <div><p className="saga-eyebrow">LIVE TRANSACTION FLOW</p><h2>{mode === 'orchestration' ? 'Coordinator-led execution' : 'Event-driven execution'}</h2></div>
          <div className="saga-actions"><button type="button" className="saga-secondary-button" onClick={reset}><RotateCcw size={15} /> Reset</button><button type="button" className="saga-primary-button" onClick={start} disabled={isActive}><Play size={15} /> {run.phase === 'completed' || run.phase === 'failed' ? 'Run again' : 'Run saga'}</button></div>
        </div>
        <div className="saga-progress"><span style={{ width: `${progress}%` }} /></div>
        <div className={`saga-flow saga-flow--${mode}`}>
          {mode === 'orchestration' && <div className="saga-coordinator"><Sparkles size={16} /><strong>Saga coordinator</strong><small>commands + compensation</small></div>}
          {STEPS.map((step, index) => {
            const status = stepState[step.id];
            return <div className="saga-flow-step" key={step.id} style={{ '--step-color': step.color }}>
              {index > 0 && <div className="saga-connector" aria-hidden="true"><span>{mode === 'choreography' ? 'event' : 'command'}</span><i /></div>}
              <article className={`saga-service saga-service--${status}`}>
                <div className="saga-service-top"><span className="saga-service-index">0{index + 1}</span><span className="saga-service-icon">{status === 'success' ? <CheckCircle2 size={17} /> : status === 'failure' ? <XCircle size={17} /> : status === 'compensated' ? <RotateCcw size={17} /> : <Activity size={17} />}</span></div>
                <strong>{step.name}</strong><small>{step.service}</small><span className="saga-service-status">{status === 'pending' ? step.action : status === 'success' ? 'Committed locally' : status === 'failure' ? 'Failure injected' : status === 'compensated' ? 'Compensated' : step.action}</span>
              </article>
            </div>;
          })}
        </div>
        <div className="saga-flow-note" aria-live="polite"><ShieldAlert size={15} /><span>{run.phase === 'compensating' ? `Failure in ${run.failedStep?.name}. Rolling back successful steps in reverse order.` : run.phase === 'failed' ? 'Saga failed and local changes were compensated. The system reaches a consistent state.' : run.phase === 'completed' ? 'All local transactions committed. The order saga completed successfully.' : currentMode.description}</span></div>
      </section>

      <section className="saga-controls-card">
        <div className="saga-section-title"><div><p className="saga-eyebrow">SIMULATION CONTROLS</p><h2>Change the transaction conditions</h2></div><span>Try both coordination styles with the same failure</span></div>
        <div className="saga-control-grid">
          <label>Order ID<input value={orderId} onChange={(event) => setOrderId(event.target.value)} disabled={isActive} /></label>
          <label>Failure point<select value={failure} onChange={(event) => { setFailure(event.target.value); reset(); }} disabled={isActive}><option value="none">No failure</option>{STEPS.map((step) => <option key={step.id} value={step.id}>{step.name} · {step.action}</option>)}</select></label>
          <label>Playback speed<select value={speed} onChange={(event) => setSpeed(event.target.value)} disabled={isActive}><option value="slow">Slow · explain each step</option><option value="normal">Normal</option><option value="fast">Fast</option></select></label>
          <div className="saga-mode-picker"><span>Coordination mode</span><div role="group" aria-label="Coordination mode"><button type="button" className={mode === 'orchestration' ? 'is-active' : ''} onClick={() => { setMode('orchestration'); reset(); }}>Orchestration</button><button type="button" className={mode === 'choreography' ? 'is-active' : ''} onClick={() => { setMode('choreography'); reset(); }}>Choreography</button></div><small>{currentMode.description}</small></div>
        </div>
      </section>

      <section className="saga-event-card"><div className="saga-section-title"><div><p className="saga-eyebrow">EXECUTION LOG</p><h2>What just happened</h2></div><span>{run.events.length} event{run.events.length === 1 ? '' : 's'}</span></div><ol className="saga-event-log">{run.events.length === 0 && <li className="saga-empty-log">Press <strong>Run saga</strong> to see forward actions and compensation events here.</li>}{run.events.map((event, index) => <li key={`${event.type}-${event.step?.id || 'start'}-${index}`} className={`saga-event saga-event--${event.type}`}><span>{event.type === 'failure' ? <XCircle size={15} /> : event.type === 'compensated' ? <RotateCcw size={15} /> : <CheckCircle2 size={15} />}</span><div><strong>{eventLabel(event)}</strong><small>{event.type === 'start' ? `${currentMode.label} · ${orderId}` : event.type === 'compensated' ? `Compensation event · ${event.step.service}` : `${event.step.service} · local transaction`}</small></div></li>)}</ol></section>

      <section className="saga-learning"><div><p className="saga-eyebrow">LEARN THE PATTERN</p><h2>Why a saga instead of one distributed transaction?</h2><p>There is no single transaction that covers them all. A saga runs the steps one by one, and if one fails it runs an undo for each step that already succeeded. Each service owns its local transaction, so the system avoids a distributed lock or two-phase commit and reaches consistency through compensating actions.</p></div><div className="saga-learning-grid"><details><summary>What is orchestration?</summary><p>A central coordinator knows the workflow, sends commands, records progress, and calls compensating actions. It is easy to visualize and change, but the coordinator carries more responsibility.</p></details><details><summary>What is choreography?</summary><p>Services react to events from other services. There is no central controller, so services are more autonomous, but the event chain can be harder to trace as the workflow grows.</p></details><details><summary>When does compensation run?</summary><p>Compensation runs only for steps that completed successfully before the failure. It runs in reverse order so dependent work is undone before earlier work.</p></details><details><summary>What trade-offs should I remember?</summary><p>Sagas provide eventual consistency, not an instantaneous global rollback. Design idempotent commands, durable events, retries, timeouts, and an operator path for compensation failures.</p></details></div></section>

      <section className="saga-notes"><details><summary><CircleHelp size={15} /> Saga design pattern notes</summary><p>Use a saga for a business workflow that crosses service boundaries, such as placing an order. Keep each local transaction short. Publish durable events or commands through an outbox, make retries safe with idempotency keys, and monitor stuck or failed compensations.</p></details><footer><span>Educational browser-only simulation; no payment, inventory, or shipping service is contacted.</span><a href="https://www.systematlas.dev/simulation/saga" target="_blank" rel="noopener noreferrer">System Atlas reference ↗</a><a href="https://sysdesign.simuveda.in/lab/#saga-pattern" target="_blank" rel="noopener noreferrer">SimuVeda reference ↗</a></footer></section>
    </main>
  );
}
