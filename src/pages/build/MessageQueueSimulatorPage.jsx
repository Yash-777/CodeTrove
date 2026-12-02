import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ChevronDown, CircleHelp, Pause, Play, Plus, RotateCcw, Send, Server, Trash2, Wifi } from 'lucide-react';
import ToolBackLink from '../../components/ToolBackLink.jsx';
import './MessageQueueSimulatorPage.css';

const COLORS = ['#2563eb', '#7c3aed', '#0f8f83', '#ea580c', '#ca8a04'];
const INITIAL_MESSAGES = [
  { id: 1, name: 'invoice.created', attempt: 0, state: 'queued', created: 'now' },
  { id: 2, name: 'email.welcome', attempt: 0, state: 'queued', created: 'now' },
  { id: 3, name: 'profile.updated', attempt: 1, state: 'queued', created: 'now' },
];

function clamp(value, min, max) { return Math.max(min, Math.min(max, Number(value))); }

export default function MessageQueueSimulatorPage() {
  const canvasRef = useRef(null);
  const nextIdRef = useRef(4);
  const motionRef = useRef([]);
  const seenRef = useRef(new Set());
  const messagesRef = useRef(INITIAL_MESSAGES);
  const [queueName, setQueueName] = useState('orders.queue');
  const [producerName, setProducerName] = useState('checkout-service');
  const [consumerName, setConsumerName] = useState('billing-worker');
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [running, setRunning] = useState(false);
  const [producerRate, setProducerRate] = useState(2);
  const [consumerCount, setConsumerCount] = useState(2);
  const [consumerSpeed, setConsumerSpeed] = useState(2);
  const [failureRate, setFailureRate] = useState(20);
  const [maxRetries, setMaxRetries] = useState(3);
  const [lastEvent, setLastEvent] = useState('Ready. Start the queue or enqueue a message.');
  const [selectedTab, setSelectedTab] = useState('queue');

  messagesRef.current = messages;
  const queued = useMemo(() => messages.filter((message) => message.state === 'queued'), [messages]);
  const inFlight = useMemo(() => messages.filter((message) => message.state === 'processing'), [messages]);
  const processed = useMemo(() => messages.filter((message) => message.state === 'processed'), [messages]);
  const deadLetters = useMemo(() => messages.filter((message) => message.state === 'dead-letter'), [messages]);

  const enqueue = (source = 'manual') => {
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    const names = ['order.created', 'payment.authorized', 'shipment.requested', 'customer.synced'];
    const message = { id, name: names[(id - 1) % names.length], attempt: 0, state: 'queued', created: 'now' };
    setMessages((current) => [...current.slice(-47), message]);
    setLastEvent(`${source === 'stream' ? 'Producer pushed' : 'Enqueued'} ${message.name} into ${queueName}. The producer can move on immediately.`);
  };

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => enqueue('stream'), Math.max(700, 2600 / producerRate));
    return () => window.clearInterval(timer);
  }, [running, producerRate, queueName]);

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => {
      setMessages((current) => {
        const active = current.filter((message) => message.state === 'processing').length;
        const available = current.find((message) => message.state === 'queued');
        if (!available || active >= consumerCount) return current;
        const shouldFail = Math.random() * 100 < failureRate;
        const attempt = available.attempt + 1;
        const nextState = shouldFail && attempt >= maxRetries ? 'dead-letter' : shouldFail ? 'queued' : 'processed';
        const next = current.map((message) => message.id === available.id ? { ...message, attempt, state: nextState } : message);
        if (nextState === 'processed') setLastEvent(`${consumerName} acknowledged ${available.name} after ${attempt} attempt${attempt === 1 ? '' : 's'}.`);
        else if (nextState === 'dead-letter') setLastEvent(`${available.name} exceeded ${maxRetries} retries and moved to the dead-letter queue.`);
        else setLastEvent(`${available.name} failed on attempt ${attempt}; it returned to ${queueName} for retry.`);
        return next;
      });
    }, Math.max(650, 1800 / (consumerSpeed * consumerCount)));
    return () => window.clearInterval(timer);
  }, [running, consumerCount, consumerSpeed, failureRate, maxRetries, consumerName, queueName]);

  useEffect(() => {
    const now = performance.now();
    messages.forEach((message) => {
      if (seenRef.current.has(message.id)) return;
      seenRef.current.add(message.id);
      motionRef.current.push({ id: message.id, startedAt: now, state: 'incoming', color: COLORS[message.id % COLORS.length] });
    });
    if (seenRef.current.size > 100) seenRef.current = new Set(messages.slice(-50).map((message) => message.id));
  }, [messages]);

  const reset = () => {
    setMessages([]);
    motionRef.current = [];
    seenRef.current = new Set();
    setRunning(false);
    setLastEvent('Queue reset. Producers and consumers are idle.');
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let frame;
    const draw = (now = performance.now()) => {
      const width = canvas.clientWidth || 920;
      const height = canvas.clientHeight || 480;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const text = (value, x, y, size = 12, color = '#18304f', weight = 600) => { ctx.fillStyle = color; ctx.font = `${weight} ${size}px Inter, system-ui, sans-serif`; ctx.fillText(value, x, y); };
      const box = (x, y, w, h, fill, stroke, radius = 12) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); };
      const arrow = (x1, y1, x2, y2, color, alpha = 1) => { ctx.save(); ctx.globalAlpha = alpha; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.stroke(); const angle = Math.atan2(y2 - y1, x2 - x1); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 9 * Math.cos(angle - Math.PI / 6), y2 - 9 * Math.sin(angle - Math.PI / 6)); ctx.lineTo(x2 - 9 * Math.cos(angle + Math.PI / 6), y2 - 9 * Math.sin(angle + Math.PI / 6)); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.restore(); };
      const packet = (x, y, color, label, alpha = 1) => { ctx.save(); ctx.globalAlpha = alpha; ctx.shadowColor = color; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = color; ctx.stroke(); ctx.shadowBlur = 0; text(label, x + 11, y + 4, 9, color, 800); ctx.restore(); };
      ctx.fillStyle = '#f8fbff'; ctx.fillRect(0, 0, width, height);
      const producer = { x: 24, y: height / 2 - 54, w: 165, h: 108 };
      const queue = { x: Math.max(220, width * 0.29), y: 68, w: Math.min(350, width * 0.4), h: height - 140 };
      const consumers = { x: Math.min(width - 255, queue.x + queue.w + 65), y: 62, w: 220, h: 190 };
      const dlq = { x: consumers.x, y: height - 142, w: 220, h: 82 };
      box(producer.x, producer.y, producer.w, producer.h, '#f1eaff', '#7c3aed'); text('Producer', producer.x + 20, producer.y + 30, 17, '#5b21b6', 800); text(producerName, producer.x + 20, producer.y + 53, 11, '#5b21b6'); text('push and move on', producer.x + 20, producer.y + 77, 10, '#64748b');
      box(queue.x, queue.y, queue.w, queue.h, '#edf5ff', '#2563eb', 16); text('Message queue', queue.x + 18, queue.y + 28, 17, '#1d4ed8', 800); text(queueName, queue.x + 18, queue.y + 49, 11, '#64748b'); text(`${queued.length} waiting · ${inFlight.length} in flight`, queue.x + 18, queue.y + 70, 10, '#2563eb', 700);
      const visible = queued.slice(-7);
      visible.forEach((message, index) => { const x = queue.x + 18 + index * Math.max(38, (queue.w - 36) / Math.max(7, visible.length)); const y = queue.y + 102; ctx.beginPath(); ctx.roundRect(x, y, 35, 35, 8); ctx.fillStyle = COLORS[message.id % COLORS.length]; ctx.globalAlpha = 0.15; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = COLORS[message.id % COLORS.length]; ctx.stroke(); text(`M${message.id}`, x + 6, y + 22, 9, COLORS[message.id % COLORS.length], 800); });
      box(consumers.x, consumers.y, consumers.w, consumers.h, '#f0fdfa', '#0f8f83', 16); text('Consumers', consumers.x + 18, consumers.y + 28, 17, '#0f766e', 800); text(`${consumerCount} worker${consumerCount === 1 ? '' : 's'} · ${consumerSpeed}× speed`, consumers.x + 18, consumers.y + 49, 10, '#64748b'); for (let index = 0; index < consumerCount; index += 1) { const y = consumers.y + 70 + index * 31; box(consumers.x + 18, y, consumers.w - 36, 24, '#fff', '#99f6e4', 7); text(`C${index + 1}`, consumers.x + 30, y + 16, 10, '#0f766e', 800); text(consumerName, consumers.x + 60, y + 16, 9, '#64748b'); }
      box(dlq.x, dlq.y, dlq.w, dlq.h, '#fff7ed', '#ea580c', 14); text('Dead-letter queue', dlq.x + 18, dlq.y + 27, 15, '#c2410c', 800); text(`${deadLetters.length} failed beyond retry limit`, dlq.x + 18, dlq.y + 49, 10, '#9a3412'); text(`max retries: ${maxRetries}`, dlq.x + 18, dlq.y + 66, 9, '#9a3412');
      arrow(producer.x + producer.w, producer.y + producer.h / 2, queue.x, queue.y + queue.h / 2, '#7c3aed', .42); arrow(queue.x + queue.w, queue.y + queue.h / 2, consumers.x, consumers.y + 105, '#0f8f83', .42); arrow(queue.x + queue.w * .72, queue.y + queue.h, dlq.x, dlq.y + 30, '#ea580c', .35);
      const active = [];
      motionRef.current.forEach((motion) => { const age = now - motion.startedAt; const duration = 1800; if (age > duration) return; const phase = age / duration; const from = phase < 0.48 ? { x: producer.x + producer.w, y: producer.y + producer.h / 2 } : { x: queue.x + queue.w, y: queue.y + queue.h / 2 }; const to = phase < 0.48 ? { x: queue.x, y: queue.y + queue.h / 2 } : { x: consumers.x, y: consumers.y + 105 }; const progress = phase < 0.48 ? phase / 0.48 : (phase - 0.48) / 0.52; const x = from.x + (to.x - from.x) * progress; const y = from.y + (to.y - from.y) * progress; packet(x, y, motion.color, `M${motion.id}`, Math.min(1, 0.5 + phase)); active.push(motion); });
      motionRef.current = active;
      const live = active.length;
      text(live ? `LIVE FLOW · ${live} message${live === 1 ? '' : 's'} moving` : 'FLOW IDLE · enqueue a message or start the queue', 24, 28, 10, live ? '#2563eb' : '#64748b', 850);
      text('Messages are durable until acknowledged, retried, or routed to the DLQ.', 24, height - 18, 11, '#64748b', 700);
      if (running || live) frame = window.requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener('resize', draw);
    return () => { window.removeEventListener('resize', draw); window.cancelAnimationFrame(frame); };
  }, [queueName, producerName, consumerName, messages, queued, inFlight, deadLetters, consumerCount, consumerSpeed, maxRetries, running]);

  return <main className="queue-page"><ToolBackLink /><header className="queue-hero"><div><p className="queue-eyebrow"><Activity size={14} /> ASYNC & STREAMING / SIMULATOR</p><h1>Message queue simulator</h1><p>Producers drop messages into a queue and move on. Consumers pull them one at a time, retry failures, and send poison messages to a dead-letter queue.</p></div><div className="queue-hero-badge"><Server size={22} /><span>Local simulation<br /><small>No queue broker required</small></span></div></header>
    <section className="queue-summary"><div><span>Queue</span><strong>{queueName}</strong></div><div><span>Waiting</span><strong>{queued.length}</strong></div><div><span>Processing</span><strong>{inFlight.length}</strong></div><div><span>Processed</span><strong>{processed.length}</strong></div><div><span>Dead letters</span><strong>{deadLetters.length}</strong></div></section>
    <section className="queue-canvas-card"><div className="queue-toolbar"><div><p className="queue-eyebrow">CANVAS VIEW</p><h2>Producer → queue → consumers → DLQ</h2></div><div className="queue-toolbar-actions"><button type="button" className={running ? 'is-active' : ''} onClick={() => setRunning((value) => !value)}>{running ? <Pause size={15} /> : <Play size={15} />} {running ? 'Pause queue' : 'Start queue'}</button><button type="button" className="queue-icon-button" onClick={reset} title="Reset queue"><RotateCcw size={15} /></button></div></div><canvas ref={canvasRef} className="queue-canvas" aria-label="Message queue producer, consumers, retry, and dead-letter queue simulation" /><div className="queue-canvas-actions"><button type="button" className="queue-primary-button" onClick={() => setRunning((value) => !value)}>{running ? <Pause size={15} /> : <Play size={15} />} {running ? 'Pause queue' : 'Start queue'}</button><button type="button" className="queue-secondary-button" onClick={() => enqueue()}><Send size={15} /> Enqueue one message</button><span><Wifi size={14} /> {running ? 'Queue is flowing' : 'Queue is paused'}</span></div>
      <details className="queue-controls" open><summary><span><Activity size={15} /> Simulation controls</span><small>Configure producers, consumers, retries, and the DLQ</small><ChevronDown size={16} /></summary><div className="queue-control-grid"><details open><summary>Queue and producer</summary><div className="queue-form-grid"><label>Queue name<input value={queueName} onChange={(event) => setQueueName(event.target.value || 'orders.queue')} /></label><label>Producer service<input value={producerName} onChange={(event) => setProducerName(event.target.value)} /></label><label className="queue-range">Producer rate <output>{producerRate} messages / cycle</output><input type="range" min="1" max="6" value={producerRate} onChange={(event) => setProducerRate(Number(event.target.value))} /></label></div><p className="queue-help">A producer publishes to the queue and does not wait for a consumer. The queue absorbs traffic bursts and preserves messages until a worker acknowledges them.</p></details><details open><summary>Consumers and retries</summary><div className="queue-form-grid"><label>Consumer service<input value={consumerName} onChange={(event) => setConsumerName(event.target.value)} /></label><label className="queue-range">Consumers <output>{consumerCount}</output><input type="range" min="1" max="5" value={consumerCount} onChange={(event) => setConsumerCount(Number(event.target.value))} /></label><label className="queue-range">Processing speed <output>{consumerSpeed}×</output><input type="range" min="1" max="5" value={consumerSpeed} onChange={(event) => setConsumerSpeed(Number(event.target.value))} /></label><label className="queue-range">Failure rate <output>{failureRate}%</output><input type="range" min="0" max="80" step="10" value={failureRate} onChange={(event) => setFailureRate(Number(event.target.value))} /></label><label className="queue-range">Max retries <output>{maxRetries}</output><input type="range" min="1" max="6" value={maxRetries} onChange={(event) => setMaxRetries(Number(event.target.value))} /></label></div><p className="queue-help">Consumers pull one message at a time. A failed message returns to the queue with an increased attempt count. Once it exceeds the retry limit, it is routed to the dead-letter queue for inspection or manual replay.</p></details><details open><summary>What just happened</summary><div className="queue-happened"><strong>{lastEvent}</strong><p>Retries protect transient failures. The DLQ prevents one poison message from blocking the rest of the queue.</p></div></details></div></details>
    </section>
    <section className="queue-log"><div className="queue-section-heading"><div><p className="queue-eyebrow">MESSAGE LOG</p><h2>Queue lifecycle</h2></div><span>{messages.length} retained message{messages.length === 1 ? '' : 's'}</span></div><div className="queue-tabs"><button type="button" className={selectedTab === 'queue' ? 'is-active' : ''} onClick={() => setSelectedTab('queue')}>Queue {queued.length}</button><button type="button" className={selectedTab === 'processed' ? 'is-active' : ''} onClick={() => setSelectedTab('processed')}>Processed {processed.length}</button><button type="button" className={selectedTab === 'dead' ? 'is-active' : ''} onClick={() => setSelectedTab('dead')}>Dead-letter {deadLetters.length}</button></div><div className="queue-table-wrap"><table><thead><tr><th>Message</th><th>Status</th><th>Attempts</th><th>Route</th></tr></thead><tbody>{messages.filter((message) => selectedTab === 'queue' ? message.state === 'queued' || message.state === 'processing' : selectedTab === 'processed' ? message.state === 'processed' : message.state === 'dead-letter').slice().reverse().map((message) => <tr key={message.id}><td><strong>M{message.id}</strong> <code>{message.name}</code></td><td className={`queue-status queue-status--${message.state}`}>{message.state === 'dead-letter' ? 'dead-letter queue' : message.state}</td><td>{message.attempt}</td><td>{message.state === 'dead-letter' ? 'DLQ' : queueName}</td></tr>)}{!messages.some((message) => selectedTab === 'queue' ? message.state === 'queued' || message.state === 'processing' : selectedTab === 'processed' ? message.state === 'processed' : message.state === 'dead-letter') && <tr><td colSpan="4" className="queue-empty">No messages in this view yet.</td></tr>}</tbody></table></div></section>
    <section className="queue-notes"><details><summary><CircleHelp size={15} /> What is a message queue?</summary><p>A message queue decouples producers from consumers. Producers can continue publishing while workers process messages at their own pace. Acknowledgements remove successful messages; failures can be retried, and messages that repeatedly fail are isolated in a dead-letter queue.</p></details><footer><span>Educational browser-only simulation; no queue broker is contacted.</span><a href="https://sysdesign.simuveda.in/lab/#queues" target="_blank" rel="noopener noreferrer">Reference simulator ↗</a></footer></section>
  </main>;
}
