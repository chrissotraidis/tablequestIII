// Arena wire cost: one human and seven bots for N seconds on an isolated server.
// Reports snapshot JSON bytes and the bytes that actually crossed the socket.
//   node tools/measure_arena_wire.mjs        (TQ_WIRE_SECONDS=30)
import { spawn } from 'node:child_process';
import { WebSocket } from 'ws';
import { fileURLToPath } from 'node:url';
const repo = fileURLToPath(new URL('..', import.meta.url));
const seconds = Number(process.env.TQ_WIRE_SECONDS || 30), port = 4243;
const server = spawn(process.execPath, ['server/arena-server.mjs'], { cwd: repo, env: { ...process.env, PORT: String(port), TQ_ARENA_COUNTDOWN_MS: '500', TQ_DATA_FILE: '/tmp/tq-wire-lb.json', TQ_TELEMETRY_FILE: '/tmp/tq-wire-t.jsonl' }, stdio: ['ignore', 'pipe', 'inherit'] });
try {
    await new Promise((resolve) => server.stdout.on('data', (chunk) => { if (String(chunk).includes('arena.started')) resolve(); }));
    const ws = new WebSocket('ws://127.0.0.1:' + port + '/arena/ws');
    const send = (data) => ws.send(JSON.stringify({ v: 1, ...data }));
    let matchId = 0, state = '', seq = 0, snapshots = 0, jsonBytes = 0, wireStart = 0, startedAt = 0;
    ws.on('open', () => send({ type: 'hello', protocol: 1, name: 'Wire' }));
    ws.on('message', (raw) => {
        const data = JSON.parse(raw);
        if (data.type === 'welcome') { send({ type: 'bots', enabled: true }); setTimeout(() => send({ type: 'start' }), 300); }
        if (data.type === 'room') { state = data.state; matchId = data.matchId; }
        if (data.type === 'snapshot' && data.state === 'active') {
            if (!startedAt) { startedAt = Date.now(); wireStart = ws._socket.bytesRead; }
            snapshots++; jsonBytes += raw.length;
        }
    });
    const input = setInterval(() => { if (state === 'active') send({ type: 'input', matchId, seq: ++seq, moveY: 1, yaw: seq / 40, fire: seq % 8 === 0 }); }, 33);
    while (!startedAt || Date.now() - startedAt < seconds * 1000) await new Promise((resolve) => setTimeout(resolve, 100));
    clearInterval(input);
    const elapsed = (Date.now() - startedAt) / 1000, wire = ws._socket.bytesRead - wireStart;
    const health = await (await fetch('http://127.0.0.1:' + port + '/health')).json();
    console.log(JSON.stringify({ seconds: +elapsed.toFixed(1), snapshots, snapshotJsonBytesAvg: Math.round(jsonBytes / snapshots), jsonKBps: +(jsonBytes / elapsed / 1000).toFixed(1), wireKBps: +(wire / elapsed / 1000).toFixed(1), extensions: ws.extensions || 'none', tickMsP95: health.metrics?.tickMsP95 ?? health.tickMsP95, eventLoopP99Ms: health.metrics?.eventLoopP99Ms ?? health.eventLoopP99Ms }));
    ws.close();
} finally { server.kill('SIGTERM'); }
