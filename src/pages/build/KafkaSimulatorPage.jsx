import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ChevronDown, CircleHelp, Pause, Play, Plus, RotateCcw, Send, Server, Wifi, X } from 'lucide-react';
import ToolBackLink from '../../components/ToolBackLink.jsx';
import './KafkaSimulatorPage.css';

const COLORS = ['#2563eb', '#16a34a', '#ea580c', '#9333ea', '#0891b2', '#ca8a04'];
const DEFAULT_EVENT = { key: 'order-42', value: '{"orderId":42,"status":"created"}' };
const DEFAULT_GROUPS = [
  { id: 'group-a', name: 'Group-1', service: 'inventory-service', consumers: 2, speed: 2, crashed: 0, color: '#7c3aed' },
  { id: 'group-b', name: 'Group-2', service: 'analytics-service', consumers: 1, speed: 1, crashed: 0, color: '#0f8f83' },
];

function clamp(value, min, max) { return Math.max(min, Math.min(max, Number(value))); }
function makeMessage(partition, offset, key, value) { return { id: `${partition}-${offset}-${Date.now()}`, partition, offset, key, value, time: new Date().toLocaleTimeString() }; }
function groupLabel(group) { return `${group.name} · ${group.service}`; }

export default function KafkaSimulatorPage() {
  const canvasRef = useRef(null);
  const messagesRef = useRef([]);
  const groupsRef = useRef(DEFAULT_GROUPS);
  const rebalanceTimers = useRef({});
  const motionRef = useRef([]);
  const seenMessageIdsRef = useRef(new Set());
  const [topic, setTopic] = useState('orders');
  const [partitionCount, setPartitionCount] = useState(3);
  const [replicationFactor, setReplicationFactor] = useState(3);
  const [minInSync, setMinInSync] = useState(2);
  const [retentionMs, setRetentionMs] = useState('604800000');
  const [deleteRetentionMs, setDeleteRetentionMs] = useState('86400000');
  const [cleanupPolicy, setCleanupPolicy] = useState('compact,delete');
  const [messageKey, setMessageKey] = useState(DEFAULT_EVENT.key);
  const [eventValue, setEventValue] = useState(DEFAULT_EVENT.value);
  const [idempotent, setIdempotent] = useState(true);
  const [keySerializer, setKeySerializer] = useState('StringSerializer');
  const [valueSerializer, setValueSerializer] = useState('JsonSerializer');
  const [producerService, setProducerService] = useState('order-service');
  const [producerRate, setProducerRate] = useState(2);
  const [acks, setAcks] = useState('all');
  const [groups, setGroups] = useState(DEFAULT_GROUPS);
  const [messages, setMessages] = useState([]);
  const [readOffsets, setReadOffsets] = useState({ 'group-a': [0, 0, 0], 'group-b': [0, 0, 0] });
  const [running, setRunning] = useState(false);
  const [view, setView] = useState('cluster');
  const [lastEvent, setLastEvent] = useState('Ready. Produce an event or start the simulation.');
  const [rebalancing, setRebalancing] = useState({});
  const [selectedPartition, setSelectedPartition] = useState(0);

  messagesRef.current = messages;
  groupsRef.current = groups;

  const partitionMessages = useMemo(() => Array.from({ length: partitionCount }, (_, partition) => messages.filter((message) => message.partition === partition)), [messages, partitionCount]);
  const leaders = useMemo(() => Array.from({ length: partitionCount }, (_, partition) => partition % replicationFactor), [partitionCount, replicationFactor]);
  const totalEvents = messages.length;
  const produce = () => {
    setMessages((current) => {
      const partition = idempotent && messageKey.trim() ? Math.abs([...messageKey].reduce((sum, char) => sum + char.charCodeAt(0), 0)) % partitionCount : current.length % partitionCount;
      const offset = (current.filter((message) => message.partition === partition).at(-1)?.offset ?? -1) + 1;
      return [...current, makeMessage(partition, offset, messageKey || '(no key)', eventValue || '(empty value)')].slice(-72);
    });
    const partition = idempotent && messageKey.trim() ? Math.abs([...messageKey].reduce((sum, char) => sum + char.charCodeAt(0), 0)) % partitionCount : messages.length % partitionCount;
    setLastEvent(`Produced ${messageKey || 'an unkeyed event'} → ${topic}-${partition}. Acks: ${acks}.`);
  };

  useEffect(() => {
    const now = performance.now();
    messages.forEach((message) => {
      if (seenMessageIdsRef.current.has(message.id)) return;
      seenMessageIdsRef.current.add(message.id);
      motionRef.current.push({ id: message.id, partition: message.partition, offset: message.offset, startedAt: now, color: COLORS[message.partition % COLORS.length] });
    });
    if (seenMessageIdsRef.current.size > 180) seenMessageIdsRef.current = new Set(messages.slice(-90).map((message) => message.id));
  }, [messages]);

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(produce, Math.max(350, 1700 / producerRate));
    return () => window.clearInterval(timer);
  }, [running, producerRate, messageKey, eventValue, partitionCount, idempotent, acks, topic]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentMessages = messagesRef.current;
      setReadOffsets((current) => {
        const next = { ...current };
        groupsRef.current.forEach((group) => {
          if (rebalancing[group.id] || group.consumers - group.crashed <= 0) return;
          const active = Math.max(1, group.consumers - group.crashed);
          const offsets = [...(next[group.id] || Array(partitionCount).fill(0))];
          for (let partition = 0; partition < partitionCount; partition += 1) {
            if (partition % active !== 0 && active > 1) continue;
            const available = currentMessages.filter((message) => message.partition === partition).length;
            offsets[partition] = Math.min(available, offsets[partition] + group.speed);
          }
          next[group.id] = offsets.slice(0, partitionCount).concat(Array(Math.max(0, partitionCount - offsets.length)).fill(0));
        });
        return next;
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [partitionCount, rebalancing]);

  useEffect(() => {
    setReadOffsets((current) => Object.fromEntries(groups.map((group) => [group.id, Array.from({ length: partitionCount }, (_, index) => current[group.id]?.[index] || 0)])));
  }, [partitionCount, groups.length]);

  const triggerRebalance = (groupId, message) => {
    setRebalancing((current) => ({ ...current, [groupId]: true }));
    setLastEvent(`${message} ${groups.find((group) => group.id === groupId)?.name || groupId} paused while partitions rebalance.`);
    window.clearTimeout(rebalanceTimers.current[groupId]);
    rebalanceTimers.current[groupId] = window.setTimeout(() => {
      setRebalancing((current) => ({ ...current, [groupId]: false }));
      setLastEvent(`${groups.find((group) => group.id === groupId)?.name || groupId} finished rebalancing and resumed reading.`);
    }, 1200);
  };

  const updateGroup = (groupId, field, value) => {
    setGroups((current) => current.map((group) => group.id === groupId ? { ...group, [field]: value } : group));
    if (field === 'consumers' || field === 'crashed' || field === 'speed') triggerRebalance(groupId, field === 'crashed' ? 'Consumer crash changed.' : 'Consumer membership changed.');
  };
  const addGroup = () => {
    if (groups.length >= 3) return setLastEvent('Group-1, Group-2, and Group-3 are already available.');
    const number = groups.length + 1;
    const group = { id: `group-${number}`, name: `Group-${number}`, service: number === 3 ? 'billing-service' : 'consumer-service', consumers: 1, speed: 1, crashed: 0, color: COLORS[(number + 2) % COLORS.length] };
    setGroups((current) => [...current, group]);
    setReadOffsets((current) => ({ ...current, [group.id]: Array(partitionCount).fill(0) }));
    setLastEvent(`Added ${group.name}. New groups receive the same topic but maintain independent offsets.`);
  };
  const deleteGroup = (groupId) => {
    if (groups.length === 1) return setLastEvent('Keep at least one consumer group in the simulator.');
    const group = groups.find((item) => item.id === groupId);
    setGroups((current) => current.filter((item) => item.id !== groupId));
    setReadOffsets((current) => { const next = { ...current }; delete next[groupId]; return next; });
    setRebalancing((current) => { const next = { ...current }; delete next[groupId]; return next; });
    setLastEvent(`${group?.name || 'Consumer group'} deleted. Other groups keep their own offsets.`);
  };
  const reset = () => { setMessages([]); setReadOffsets(Object.fromEntries(groups.map((group) => [group.id, Array(partitionCount).fill(0)]))); setRunning(false); setRebalancing({}); setLastEvent('Simulation reset. The topic log is empty and all consumer offsets are back at 0.'); };
  const changePartitions = (value) => { const next = clamp(value, 1, 6); setPartitionCount(next); setMinInSync((current) => Math.min(current, next)); setLastEvent(`Topic partition count changed to ${next}. Existing consumer groups will rebalance.`); };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let frame;
    const draw = (now = performance.now()) => {
      const width = canvas.clientWidth || 900; const height = canvas.clientHeight || 440; const ratio = window.devicePixelRatio || 1;
      canvas.width = width * ratio; canvas.height = height * ratio; const ctx = canvas.getContext('2d'); ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, width, height);
      const text = (value, x, y, size = 12, color = '#18304f', weight = 600) => { ctx.fillStyle = color; ctx.font = `${weight} ${size}px Inter, system-ui, sans-serif`; ctx.fillText(value, x, y); };
      const box = (x, y, w, h, fill, stroke, radius = 12) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); };
      const arrow = (x1, y1, x2, y2, color, alpha = 1) => { ctx.save(); ctx.globalAlpha = alpha; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.stroke(); const angle = Math.atan2(y2 - y1, x2 - x1); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 9 * Math.cos(angle - Math.PI / 6), y2 - 9 * Math.sin(angle - Math.PI / 6)); ctx.lineTo(x2 - 9 * Math.cos(angle + Math.PI / 6), y2 - 9 * Math.sin(angle + Math.PI / 6)); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.restore(); };
      const packet = (x, y, color, label, alpha = 1) => { ctx.save(); ctx.globalAlpha = alpha; ctx.shadowColor = color; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = color; ctx.stroke(); ctx.shadowBlur = 0; text(label, x + 11, y + 4, 9, color, 800); ctx.restore(); };
      ctx.fillStyle = '#f8fbff'; ctx.fillRect(0, 0, width, height);
      const producer = { x: 20, y: height / 2 - 48, w: 150, h: 96 }; box(producer.x, producer.y, producer.w, producer.h, '#f1eaff', '#7c3aed'); text('Producer', producer.x + 22, producer.y + 29, 17, '#5b21b6', 800); text(producerService, producer.x + 22, producer.y + 51, 11, '#5b21b6'); text('send(key, value)', producer.x + 22, producer.y + 73, 10, '#6b7280');
      const cluster = { x: 210, y: 25, w: Math.max(360, width - 470), h: height - 50 }; box(cluster.x, cluster.y, cluster.w, cluster.h, '#f5f8fc', '#94a3b8', 18); text('Kafka cluster', cluster.x + 22, cluster.y + 31, 18, '#18304f', 800); text(`Topic: ${topic}`, cluster.x + cluster.w - 130, cluster.y + 31, 11, '#64748b');
      const partitionTargets = {};
      if (view === 'leader') {
        const gap = cluster.w / Math.max(1, partitionCount);
        for (let partition = 0; partition < partitionCount; partition += 1) { const x = cluster.x + 20 + partition * gap; const y = cluster.y + 105; const color = COLORS[partition % COLORS.length]; const target = { x: x + Math.min(120, gap - 12) / 2, y: y + 39 }; partitionTargets[partition] = target; box(x, y, Math.min(120, gap - 12), 78, '#e1ecff', color, 12); text(`P${partition} · Leader`, x + 10, y + 29, 12, color, 800); text(`${topic}-${partition}`, x + 10, y + 51, 10, '#64748b'); text(`offset ${partitionMessages[partition]?.at(-1)?.offset ?? 0}`, x + 10, y + 67, 9, '#334155'); arrow(producer.x + producer.w, producer.y + producer.h / 2, target.x, target.y, color, .42); }
      } else {
        const brokerHeight = Math.min(92, (cluster.h - 75) / replicationFactor - 10);
        for (let broker = 0; broker < replicationFactor; broker += 1) { const y = cluster.y + 48 + broker * (brokerHeight + 10); box(cluster.x + 18, y, cluster.w - 36, brokerHeight, '#edf2f7', '#cbd5e1', 12); text(`Broker ${broker + 1}`, cluster.x + 30, y + 22, 13, '#18304f', 800); const cellGap = (cluster.w - 160) / Math.max(1, partitionCount); for (let partition = 0; partition < partitionCount; partition += 1) { const x = cluster.x + 125 + partition * cellGap; const isLeader = leaders[partition] === broker; const color = COLORS[partition % COLORS.length]; const target = { x: x + Math.max(86, cellGap - 10) / 2, y: y + brokerHeight / 2 }; if (isLeader) partitionTargets[partition] = target; box(x, y + 10, Math.max(86, cellGap - 10), brokerHeight - 22, isLeader ? '#e1ecff' : '#fff', isLeader ? color : `${color}99`, 9); text(`P${partition} · ${isLeader ? 'Leader' : 'Follower'}`, x + 8, y + 30, 10, color, 800); text(`${topic}-${partition}`, x + 8, y + 49, 9, '#64748b'); text(`offset ${partitionMessages[partition]?.at(-1)?.offset ?? 0}`, x + 8, y + 64, 9, '#334155'); if (isLeader) arrow(producer.x + producer.w, producer.y + producer.h / 2, target.x, target.y, color, .42); } }
      }
      const groupsX = width - 230; const groupTargets = {};
      groups.forEach((group, groupIndex) => { const y = 50 + groupIndex * 150; const active = Math.max(1, group.consumers - group.crashed); box(groupsX, y, 205, 110, '#fff', group.color, 14); text(group.name, groupsX + 16, y + 25, 15, group.color, 800); text(group.service, groupsX + 16, y + 44, 10, '#64748b'); text(rebalancing[group.id] ? 'rebalancing…' : `${active} active consumer${active === 1 ? '' : 's'}`, groupsX + 16, y + 63, 10, rebalancing[group.id] ? '#ea580c' : '#334155', 700); text(`offsets ${((readOffsets[group.id] || []).reduce((sum, value) => sum + value, 0))}`, groupsX + 16, y + 82, 10, '#64748b'); for (let consumer = 0; consumer < active; consumer += 1) { const consumerPartitions = Array.from({ length: partitionCount }, (_, partition) => partition).filter((partition) => partition % active === consumer); const target = { x: groupsX, y: y + 96 - consumer * 22 }; groupTargets[`${group.id}-${consumer}`] = target; text(`C${consumer + 1}  ${consumerPartitions.map((partition) => `P${partition}`).join(',') || 'waiting'}`, groupsX + 108, y + 25 + consumer * 20, 9, group.color, 800); }
        for (let partition = 0; partition < partitionCount; partition += 1) { const consumer = partition % active; if (!rebalancing[group.id] && partitionTargets[partition]) arrow(partitionTargets[partition].x, partitionTargets[partition].y, groupTargets[`${group.id}-${consumer}`].x, groupTargets[`${group.id}-${consumer}`].y, group.color, .28); }
      });
      const activeMotions = [];
      motionRef.current.forEach((motion) => { const partitionTarget = partitionTargets[motion.partition]; if (!partitionTarget) return; const age = now - motion.startedAt; const duration = 1900; if (age > duration) return; const phase = age / duration; const color = motion.color; const start = { x: producer.x + producer.w, y: producer.y + producer.h / 2 }; const group = groups[0]; const active = group ? Math.max(1, group.consumers - group.crashed) : 1; const consumerTarget = group && groupTargets[`${group.id}-${motion.partition % active}`]; let from = start; let to = partitionTarget; let progress = Math.min(1, phase / .58); let label = `P${motion.partition} #${motion.offset}`; if (phase > .58 && consumerTarget && !rebalancing[group.id]) { from = partitionTarget; to = consumerTarget; progress = Math.min(1, (phase - .58) / .42); label = `${group.name} · ${motion.offset}`; } const x = from.x + (to.x - from.x) * progress; const y = from.y + (to.y - from.y) * progress; const trailProgress = Math.max(0, progress - .16); const tx = from.x + (to.x - from.x) * trailProgress; const ty = from.y + (to.y - from.y) * trailProgress; ctx.save(); ctx.globalAlpha = .2; ctx.strokeStyle = color; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke(); ctx.restore(); packet(x, y, color, label, Math.min(1, .45 + phase)); activeMotions.push(motion); });
      motionRef.current = activeMotions; const liveCount = activeMotions.length; if (running || liveCount) { text(`LIVE FLOW  ${liveCount ? `· ${liveCount} event${liveCount === 1 ? '' : 's'} in flight` : '· producer ready'}`, 22, 24, 10, liveCount ? '#2563eb' : '#64748b', 850); frame = window.requestAnimationFrame(draw); } else text('FLOW IDLE  · press Start stream or Produce one event', 22, 24, 10, '#64748b', 850); text(view === 'leader' ? 'Leader view · offsets and live flow' : 'Cluster view · topic order and replicas', 22, height - 14, 11, '#64748b', 700);
    };
    draw(); window.addEventListener('resize', draw); return () => { window.removeEventListener('resize', draw); window.cancelAnimationFrame(frame); };
  }, [topic, partitionCount, replicationFactor, messages, groups, readOffsets, producerService, partitionMessages, leaders, view, rebalancing, running]);

  return <main className="kafka-page"><ToolBackLink /><header className="kafka-page__hero"><div><p className="kafka-eyebrow"><Activity size={14} /> ASYNC & STREAMING / SIMULATOR</p><h1>Apache Kafka cluster architecture</h1><p>Produce keyed events, watch them land in partitions, and compare how independent consumer groups read the same topic at different speeds.</p></div><div className="kafka-page__hero-badge"><Server size={22} /><span>Local simulation<br /><small>No Kafka broker required</small></span></div></header>
    <section className="kafka-summary"><div><span>Topic</span><strong>{topic}</strong></div><div><span>Partitions</span><strong>{partitionCount}</strong></div><div><span>Replication</span><strong>{replicationFactor}</strong></div><div><span>Events in log</span><strong>{totalEvents}</strong></div><div><span>State</span><strong className={running ? 'is-live' : ''}>{running ? 'Producing' : 'Paused'}</strong></div></section>
    <section className="kafka-canvas-card"><div className="kafka-canvas-toolbar"><div><p className="kafka-eyebrow">CANVAS VIEW</p><h2>{view === 'leader' ? 'Leader flow and offsets' : 'Cluster view · topic order'}</h2></div><div className="kafka-toolbar-actions"><button type="button" className={view === 'cluster' ? 'is-active' : ''} onClick={() => setView('cluster')}>Cluster view</button><button type="button" className={view === 'leader' ? 'is-active' : ''} onClick={() => setView('leader')}>Leader only</button><button type="button" className="kafka-icon-button" onClick={reset} title="Reset simulation"><RotateCcw size={15} /></button></div></div><canvas ref={canvasRef} className="kafka-canvas" aria-label="Kafka producer, broker, partition, and consumer group simulation" /><div className="kafka-flow-legend" aria-live="polite"><span><i className="kafka-flow-dot kafka-flow-dot--producer" />Producer → leader partition</span><span><i className="kafka-flow-dot kafka-flow-dot--consumer" />Partition → assigned consumer</span><span className="kafka-flow-legend__hint">Glowing packets are live events</span></div>
      <div className="kafka-canvas-actions"><button type="button" className="kafka-primary-button" onClick={() => setRunning((value) => !value)}>{running ? <Pause size={15} /> : <Play size={15} />} {running ? 'Pause stream' : 'Start stream'}</button><button type="button" className="kafka-secondary-button" onClick={produce}><Send size={15} /> Produce one event</button><span><Wifi size={14} /> {Object.values(rebalancing).some(Boolean) ? 'Rebalance in progress' : 'Simulation connected'}</span></div>
      <details className="kafka-controls" open><summary><span><Activity size={15} /> Simulation controls</span><small>Expand a section to tune the event, cluster, consumer groups, and log behavior</small><ChevronDown size={16} /></summary><div className="kafka-control-grid">
        <details open><summary>1. Event data</summary><div className="kafka-form-grid">
          <label>Producer service<input value={producerService} onChange={(event) => setProducerService(event.target.value)} /></label>
          <label className="kafka-checkbox"><input type="checkbox" checked={idempotent} onChange={(event) => setIdempotent(event.target.checked)} /> Idempotent key routing <small>Same key goes to the same partition.</small></label>
          
          <label>Message key<input value={messageKey} onChange={(event) => setMessageKey(event.target.value)} /></label>
          <label>Event value<textarea value={eventValue} onChange={(event) => setEventValue(event.target.value)} rows="3" /></label>
          
          <label>Key serializer<select value={keySerializer} onChange={(event) => setKeySerializer(event.target.value)}><option>StringSerializer</option><option>LongSerializer</option><option>JsonSerializer</option></select></label>
          <label>Value serializer<select value={valueSerializer} onChange={(event) => setValueSerializer(event.target.value)}><option>JsonSerializer</option><option>StringSerializer</option><option>ByteArraySerializer</option></select></label>
          <label className="kafka-range">Producer rate <output>{producerRate} events / cycle</output><input type="range" min="1" max="8" value={producerRate} onChange={(event) => setProducerRate(Number(event.target.value))} /></label>
          
          </div></details>
        <details open><summary>2. Kafka cluster</summary><div className="kafka-form-grid"><label>Topic name<input value={topic} onChange={(event) => setTopic(event.target.value || 'orders')} /></label><label className="kafka-range">Partition count <output>{partitionCount}</output><input type="range" min="1" max="6" value={partitionCount} onChange={(event) => changePartitions(event.target.value)} /></label><label className="kafka-range">Replication factor / brokers <output>{replicationFactor}</output><input type="range" min="1" max="5" value={replicationFactor} onChange={(event) => setReplicationFactor(clamp(event.target.value, 1, 5))} /></label><label className="kafka-range">min.insync.replicas <output>{minInSync}</output><input type="range" min="1" max={partitionCount} value={minInSync} onChange={(event) => setMinInSync(clamp(event.target.value, 1, partitionCount))} /></label><label>Acks<select value={acks} onChange={(event) => setAcks(event.target.value)}><option>all</option><option>1</option><option>0</option></select></label><label>cleanup.policy<select value={cleanupPolicy} onChange={(event) => setCleanupPolicy(event.target.value)}><option>delete</option><option>compact</option><option>compact,delete</option></select></label><label>retention.ms<select value={retentionMs} onChange={(event) => setRetentionMs(event.target.value)}><option value="604800000">7 days</option><option value="86400000">24 hours</option><option value="2592000000">30 days</option><option value="-1">unlimited</option></select></label><label>delete.retention.ms<select value={deleteRetentionMs} onChange={(event) => setDeleteRetentionMs(event.target.value)}><option value="86400000">24 hours</option><option value="604800000">7 days</option><option value="3600000">1 hour</option></select></label></div><p className="kafka-help">Kafka keeps copies of every partition on different brokers. One copy is the leader, and the others are followers. With <code>cleanup.policy=compact</code> (or <code>compact,delete</code>), the latest record for a key is retained. A tombstone is a record with a null value, for example <code>kafkaTemplate.send('{topic}', 'user-1', null)</code>; it must use the same key so it lands in the same partition, and consumers must handle <code>record.value() === null</code>. Tombstones remain for <code>delete.retention.ms</code> (24 hours by default), then compaction removes them. <code>retention.ms</code> / <code>log.retention.hours</code> controls normal data retention (7 days here). A record is about 1 MB by default; send large files to object storage and publish only their location.</p><div className="kafka-config-table"><span><strong>num.partitions</strong> 1 · auto-created topic partitions</span><span><strong>default.replication.factor</strong> 1 · use 3 in production</span><span><strong>retention.bytes</strong> -1 · per-partition size limit</span><span><strong>segment.bytes</strong> 1 GiB · log segment size</span><span><strong>message.max.bytes</strong> about 1 MB · largest record batch</span><span><strong>unclean.leader.election.enable</strong> false · avoids data loss</span><span><strong>auto.create.topics.enable</strong> true · turn off in production</span></div></details>
        <details open><summary>3. Consumer groups</summary><div className="kafka-groups">{groups.map((group) => <article className="kafka-group-card" key={group.id} style={{ '--group-color': group.color }}><div className="kafka-group-card__heading"><div><strong>{groupLabel(group)}</strong><small>Topic: {topic} · independent offsets</small></div><div className="kafka-group-card__actions"><span className={rebalancing[group.id] ? 'is-rebalancing' : ''}>{rebalancing[group.id] ? 'Rebalancing' : `${Math.max(0, group.consumers - group.crashed)} active`}</span><button type="button" className="kafka-delete-group" onClick={() => deleteGroup(group.id)} title={`Delete ${group.name}`}><X size={13} /></button></div></div><div className="kafka-group-card__controls"><label>Consumers <output>{group.consumers}</output><input type="range" min="1" max="5" value={group.consumers} onChange={(event) => updateGroup(group.id, 'consumers', Number(event.target.value))} /></label><label>Speed <output>{group.speed}×</output><input type="range" min="1" max="5" value={group.speed} onChange={(event) => updateGroup(group.id, 'speed', Number(event.target.value))} /></label><label>Crash consumers <output>{group.crashed}</output><input type="range" min="0" max={Math.max(0, group.consumers - 1)} value={Math.min(group.crashed, Math.max(0, group.consumers - 1))} onChange={(event) => updateGroup(group.id, 'crashed', Number(event.target.value))} /></label></div><p>Each partition is assigned to one consumer in this group. Membership changes pause this group while it rebalances; offsets remain independent and retention decides when data is removed.</p></article>)}</div><button type="button" className="kafka-add-group" onClick={addGroup}><Plus size={14} /> Add New Group</button><p className="kafka-help">Consumers can read the same topic at different speeds. Kafka does not delete a message just because one group read it.</p></details>
        <details open><summary>4. What just happened</summary><div className="kafka-happened"><strong>{lastEvent}</strong><p>Offsets are bookmarks maintained independently by each consumer group. The event log remains available for other groups even after one group reads it.</p></div></details>
      </div></details>
    </section>
    <section className="kafka-log"><div className="kafka-section-heading"><div><p className="kafka-eyebrow">TOPIC LOG</p><h2>Events and consumer offsets</h2></div><span>{messages.length} retained event{messages.length === 1 ? '' : 's'}</span></div><div className="kafka-log-tabs">{Array.from({ length: partitionCount }, (_, partition) => <button type="button" key={partition} className={selectedPartition === partition ? 'is-active' : ''} onClick={() => setSelectedPartition(partition)}>Partition {partition} <small>{partitionMessages[partition]?.length || 0}</small></button>)}</div><div className="kafka-table-wrap"><table><thead><tr><th>Offset</th><th>Key</th><th>Value</th><th>Produced</th>{groups.slice(0, 2).map((group) => <th key={group.id}>{group.name}</th>)}</tr></thead><tbody>{(partitionMessages[selectedPartition] || []).slice().reverse().map((message) => <tr key={message.id}><td><strong>{message.offset}</strong></td><td><code>{message.key}</code></td><td>{message.value}</td><td>{message.time}</td>{groups.slice(0, 2).map((group) => <td key={group.id} className={(readOffsets[group.id]?.[selectedPartition] || 0) > message.offset ? 'is-read' : ''}>{(readOffsets[group.id]?.[selectedPartition] || 0) > message.offset ? 'read' : 'pending'}</td>)}</tr>)}{!partitionMessages[selectedPartition]?.length && <tr><td colSpan={4 + Math.min(groups.length, 2)} className="kafka-empty">No events in this partition yet. Produce one or start the stream.</td></tr>}</tbody></table></div></section>
    <section className="kafka-notes"><details><summary><CircleHelp size={15} /> A topic is a log</summary><p>A Kafka topic is an ordered, append-only log split into partitions. Producers append records, while each consumer group keeps its own bookmark (offset). This is why the groups can read the same event at different speeds without competing with each other.</p></details><footer><span>Educational browser-only simulation; no Kafka broker is contacted.</span><a href="https://sysdesign.simuveda.in/lab/#kafka" target="_blank" rel="noopener noreferrer">Reference simulator ↗</a><a href="https://kodekloud.com/playgrounds/playground-kafka" target="_blank" rel="noopener noreferrer">Kafka playground ↗</a></footer></section>
  </main>;
}
