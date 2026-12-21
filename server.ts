import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const distDir = path.resolve(__dirname, 'dist');
const distIndexPath = path.join(distDir, 'index.html');
const isTsxDev =
  process.env.npm_lifecycle_event === 'dev' ||
  process.execArgv.some((arg) => arg.includes('tsx'));
const IS_PROD =
  process.env.NODE_ENV === 'production' ||
  process.env.npm_lifecycle_event === 'start' ||
  (!isTsxDev && fs.existsSync(distIndexPath));

const VALID_FIGHTERS = new Set([
  'mitena',
  'danaya',
  'alena',
  'amihan',
  'pirena',
  'minea',
  'cassiopea',
  'gargan',
  'adhara',
  'avria',
  'ether',
  'emre',
  'arde',
  'haliya',
  'agua',
  'alipato',
  'sari_a',
  'avilan',
  'lavanea',
  'celebes',
  'harahem',
  'erenea',
  'lira',
  'mira',
]);

const ARENA_IDS: readonly string[] = [
  'lireo',
  'devas',
  'balaak',
  'isla_cassiopea',
  'sapiro',
  'adamya',
  'hathoria',
  'mineave',
];

const VALID_ARENAS = new Set(ARENA_IDS);

const VALID_COMMANDS = new Set([
  'light',
  'heavy',
  'special',
  'dash',
  'finisher',
  'ability1',
  'ability2',
  'ability3',
  'ability4',
  'ability5',
  'transform',
  'beamTap',
]);

type PlayerRole = 'p1' | 'p2';
type RoomMode = 'private' | 'matchmake';
type RoomStatus = 'waiting' | 'fighting';

interface ClientMeta {
  id: string;
  ws: WebSocket;
  roomCode: string | null;
  role: PlayerRole | null;
  isAlive: boolean;
}

interface RoomPlayer {
  id: string;
  ws: WebSocket;
  role: PlayerRole;
  name: string;
  fighterId: string;
  ready: boolean;
  rematch: boolean;
}

interface LobbyRoom {
  code: string;
  mode: RoomMode;
  status: RoomStatus;
  arenaChoice: string;
  createdAt: number;
  p1: RoomPlayer | null;
  p2: RoomPlayer | null;
}

interface QueueEntry {
  ws: WebSocket;
  fighterId: string;
  name: string;
}

const rooms = new Map<string, LobbyRoom>();
const clients = new Map<WebSocket, ClientMeta>();
const matchQueue: QueueEntry[] = [];

interface PromoSpec {
  coins: number;
  globalOneTimeUse: boolean;
}

interface RedeemedRecord {
  code: string;
  claimedBy: string;
  claimedAt: number;
  coinsAwarded: number;
}

const PROMO_CODES: Record<string, PromoSpec> = {
  'ARENA BATTLE': {
    coins: 1_000_000_000,
    globalOneTimeUse: true,
  },
};

function resolveCodeStorePath(): string {
  const localDir = path.resolve(__dirname, '.data');
  try {
    fs.mkdirSync(localDir, { recursive: true });
    return path.join(localDir, 'redeemed-codes.json');
  } catch {
    const tmpDir = path.join(os.tmpdir(), 'encantadia-arena-data');
    try {
      fs.mkdirSync(tmpDir, { recursive: true });
    } catch {
      // Ignore if tmpDir already exists
    }
    return path.join(tmpDir, 'redeemed-codes.json');
  }
}

const CODE_STORE_PATH = resolveCodeStorePath();

function loadRedeemedCodes(): Record<string, RedeemedRecord> {
  try {
    if (!fs.existsSync(CODE_STORE_PATH)) return {};
    const raw = fs.readFileSync(CODE_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, RedeemedRecord>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

const redeemedCodesRegistry: Record<string, RedeemedRecord> = loadRedeemedCodes();

function saveRedeemedCodes(): void {
  try {
    fs.writeFileSync(CODE_STORE_PATH, JSON.stringify(redeemedCodesRegistry, null, 2), 'utf8');
  } catch {
    // Non-fatal fallback: registry remains enforced in memory for live instance
  }
}

function normalizePromoCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toUpperCase().replace(/\s+/g, ' ');
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function generateRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 25; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `EA${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function sanitizeFighterId(raw: unknown, fallback = 'mitena'): string {
  if (typeof raw === 'string' && VALID_FIGHTERS.has(raw)) {
    return raw;
  }
  return fallback;
}

function sanitizeArenaChoice(raw: unknown, fallback = 'random'): string {
  if (raw === 'random') return 'random';
  if (typeof raw === 'string' && VALID_ARENAS.has(raw)) {
    return raw;
  }
  return fallback;
}

function sanitizeName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[^a-zA-Z0-9 _-]/g, '').trim().slice(0, 18);
  return cleaned || fallback;
}

function serializeRoom(room: LobbyRoom) {
  return {
    code: room.code,
    mode: room.mode,
    status: room.status,
    arenaChoice: room.arenaChoice,
    p1: room.p1
      ? {
          name: room.p1.name,
          fighterId: room.p1.fighterId,
          ready: room.p1.ready,
          rematch: room.p1.rematch,
        }
      : null,
    p2: room.p2
      ? {
          name: room.p2.name,
          fighterId: room.p2.fighterId,
          ready: room.p2.ready,
          rematch: room.p2.rematch,
        }
      : null,
  };
}

function broadcastRoomState(room: LobbyRoom): void {
  const state = serializeRoom(room);
  if (room.p1) {
    sendJson(room.p1.ws, { type: 'room:state', room: state, you: 'p1' });
  }
  if (room.p2) {
    sendJson(room.p2.ws, { type: 'room:state', room: state, you: 'p2' });
  }
}

function removeFromQueue(ws: WebSocket): void {
  for (let i = matchQueue.length - 1; i >= 0; i--) {
    if (matchQueue[i].ws === ws || matchQueue[i].ws.readyState !== WebSocket.OPEN) {
      matchQueue.splice(i, 1);
    }
  }
}

function leaveCurrentRoom(meta: ClientMeta, notifyOpponent = true): void {
  removeFromQueue(meta.ws);
  if (!meta.roomCode) return;

  const room = rooms.get(meta.roomCode);
  meta.roomCode = null;
  const leavingRole = meta.role;
  meta.role = null;
  if (!room) return;

  if (room.p1?.id === meta.id) room.p1 = null;
  if (room.p2?.id === meta.id) room.p2 = null;

  const survivor = room.p1 ?? room.p2;
  if (!survivor) {
    rooms.delete(room.code);
    return;
  }

  const wasFighting = room.status === 'fighting';
  room.status = 'waiting';
  survivor.ready = false;
  survivor.rematch = false;

  if (!room.p1 && room.p2 && !wasFighting) {
    room.p1 = room.p2;
    room.p1.role = 'p1';
    room.p2 = null;
    const survivorMeta = clients.get(room.p1.ws);
    if (survivorMeta) survivorMeta.role = 'p1';
  }

  if (notifyOpponent) {
    sendJson(survivor.ws, {
      type: 'room:opponent_left',
      wasFighting,
      leavingRole,
      room: serializeRoom(room),
      you: survivor.role,
    });
  }
  broadcastRoomState(room);
}

function tryMatchmake(): void {
  for (let i = matchQueue.length - 1; i >= 0; i--) {
    if (matchQueue[i].ws.readyState !== WebSocket.OPEN) {
      matchQueue.splice(i, 1);
    }
  }

  while (matchQueue.length >= 2) {
    const a = matchQueue.shift();
    const b = matchQueue.shift();
    if (!a || !b || a.ws === b.ws) continue;

    const metaA = clients.get(a.ws);
    const metaB = clients.get(b.ws);
    if (!metaA || !metaB) continue;

    leaveCurrentRoom(metaA, false);
    leaveCurrentRoom(metaB, false);

    const code = generateRoomCode();
    const room: LobbyRoom = {
      code,
      mode: 'matchmake',
      status: 'waiting',
      arenaChoice: 'random',
      createdAt: Date.now(),
      p1: {
        id: metaA.id,
        ws: a.ws,
        role: 'p1',
        name: a.name,
        fighterId: a.fighterId,
        ready: false,
        rematch: false,
      },
      p2: {
        id: metaB.id,
        ws: b.ws,
        role: 'p2',
        name: b.name,
        fighterId: b.fighterId,
        ready: false,
        rematch: false,
      },
    };

    rooms.set(code, room);
    metaA.roomCode = code;
    metaA.role = 'p1';
    metaB.roomCode = code;
    metaB.role = 'p2';

    const serialized = serializeRoom(room);
    sendJson(a.ws, { type: 'match:found', room: serialized, you: 'p1' });
    sendJson(b.ws, { type: 'match:found', room: serialized, you: 'p2' });
  }
}

function maybeStartRoomMatch(room: LobbyRoom): void {
  if (!room.p1 || !room.p2) return;
  if (!room.p1.ready || !room.p2.ready) return;

  room.status = 'fighting';
  room.p1.rematch = false;
  room.p2.rematch = false;

  const resolvedArenaId =
    room.arenaChoice === 'random' || !VALID_ARENAS.has(room.arenaChoice)
      ? ARENA_IDS[Math.floor(Math.random() * ARENA_IDS.length)]
      : room.arenaChoice;

  const payload = {
    type: 'match:start',
    code: room.code,
    p1Fighter: room.p1.fighterId,
    p2Fighter: room.p2.fighterId,
    arenaId: resolvedArenaId,
    room: serializeRoom(room),
  };
  sendJson(room.p1.ws, { ...payload, you: 'p1' });
  sendJson(room.p2.ws, { ...payload, you: 'p2' });
}

async function bootstrap(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  const healthPayload = () => ({
    ok: true,
    rooms: rooms.size,
    searching: matchQueue.length,
    uptime: Math.floor(process.uptime()),
  });

  app.get('/api/health', (_req, res) => {
    res.status(200).json(healthPayload());
  });

  app.get('/health', (_req, res) => {
    res.status(200).json(healthPayload());
  });

  app.get('/healthz', (_req, res) => {
    res.status(200).json(healthPayload());
  });

  app.get('/_ah/health', (_req, res) => {
    res.status(200).send('ok');
  });

  app.get('/api/codes/status', (_req, res) => {
    const firstClaim = redeemedCodesRegistry['ARENA BATTLE'] ?? null;
    res.status(200).json({
      ok: true,
      globalFirstCodeClaimed: Boolean(firstClaim),
      claimedBy: firstClaim ? firstClaim.claimedBy : null,
      claimedAt: firstClaim ? firstClaim.claimedAt : null,
    });
  });

  app.post('/api/codes/redeem', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const normalizedCode = normalizePromoCode(body.code);
    if (!normalizedCode) {
      res.status(400).json({ ok: false, error: 'Please enter a code first.' });
      return;
    }

    const promo = PROMO_CODES[normalizedCode];
    if (!promo) {
      res.status(404).json({ ok: false, error: 'Invalid code. Check spelling and try again.' });
      return;
    }

    const existing = redeemedCodesRegistry[normalizedCode];
    if (promo.globalOneTimeUse && existing) {
      res.status(409).json({
        ok: false,
        error: `This code was already claimed by "${existing.claimedBy}" and cannot be used by any other player.`,
      });
      return;
    }

    const claimerName = sanitizeName(body.playerName, 'Sanggre Warrior');
    const record: RedeemedRecord = {
      code: normalizedCode,
      claimedBy: claimerName,
      claimedAt: Date.now(),
      coinsAwarded: promo.coins,
    };
    redeemedCodesRegistry[normalizedCode] = record;
    saveRedeemedCodes();

    res.status(200).json({
      ok: true,
      code: normalizedCode,
      coinsAwarded: promo.coins,
      claimedBy: claimerName,
      claimedAt: record.claimedAt,
      message: `Success! Claimed ${promo.coins.toLocaleString('en-US')} Coins!`,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 16 * 1024,
  });

  server.on('upgrade', (req, socket, head) => {
    const reqPath = req.url?.split('?')[0];
    if (reqPath === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    } else if (IS_PROD) {
      socket.destroy();
    }
  });

  const heartbeatInterval = setInterval(() => {
    for (const [ws, meta] of clients.entries()) {
      if (!meta.isAlive) {
        ws.terminate();
        continue;
      }
      meta.isAlive = false;
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping();
      }
    }
  }, 30000);

  wss.on('connection', (ws) => {
    const meta: ClientMeta = {
      id: randomUUID(),
      ws,
      roomCode: null,
      role: null,
      isAlive: true,
    };
    clients.set(ws, meta);

    ws.on('pong', () => {
      meta.isAlive = true;
    });

    sendJson(ws, { type: 'session:welcome', id: meta.id });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        sendJson(ws, { type: 'error', message: 'Invalid message payload.' });
        return;
      }

      if (!msg || typeof msg.type !== 'string') return;

      switch (msg.type) {
        case 'lobby:create': {
          leaveCurrentRoom(meta);
          const fighterId = sanitizeFighterId(msg.fighterId, 'mitena');
          const arenaChoice = sanitizeArenaChoice(msg.arenaChoice, 'lireo');
          const name = sanitizeName(msg.name, 'Warrior P1');
          const code = generateRoomCode();
          const room: LobbyRoom = {
            code,
            mode: 'private',
            status: 'waiting',
            arenaChoice,
            createdAt: Date.now(),
            p1: {
              id: meta.id,
              ws,
              role: 'p1',
              name,
              fighterId,
              ready: false,
              rematch: false,
            },
            p2: null,
          };
          rooms.set(code, room);
          meta.roomCode = code;
          meta.role = 'p1';
          sendJson(ws, { type: 'room:created', room: serializeRoom(room), you: 'p1' });
          break;
        }

        case 'lobby:join': {
          const rawCode =
            typeof msg.code === 'string'
              ? msg.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
              : '';
          if (rawCode.length < 4 || rawCode.length > 8) {
            sendJson(ws, { type: 'error', message: 'Enter a valid 6-character lobby code.' });
            return;
          }
          const room = rooms.get(rawCode);
          if (!room) {
            sendJson(ws, { type: 'error', message: `Lobby "${rawCode}" was not found.` });
            return;
          }
          if (room.p1?.id === meta.id || room.p2?.id === meta.id) {
            sendJson(ws, { type: 'room:state', room: serializeRoom(room), you: meta.role });
            return;
          }
          if (room.status === 'fighting') {
            sendJson(ws, { type: 'error', message: `Lobby "${rawCode}" is already in a match.` });
            return;
          }
          if (room.p1 && room.p2) {
            sendJson(ws, { type: 'error', message: `Lobby "${rawCode}" is full (2/2).` });
            return;
          }

          leaveCurrentRoom(meta);
          const fighterId = sanitizeFighterId(msg.fighterId, 'pirena');
          const name = sanitizeName(msg.name, 'Warrior P2');
          const assignedRole: PlayerRole = room.p1 ? 'p2' : 'p1';
          const player: RoomPlayer = {
            id: meta.id,
            ws,
            role: assignedRole,
            name,
            fighterId,
            ready: false,
            rematch: false,
          };
          if (assignedRole === 'p1') room.p1 = player;
          else room.p2 = player;

          meta.roomCode = room.code;
          meta.role = assignedRole;

          sendJson(ws, { type: 'room:joined', room: serializeRoom(room), you: assignedRole });
          broadcastRoomState(room);
          break;
        }

        case 'match:find': {
          leaveCurrentRoom(meta);
          const fighterId = sanitizeFighterId(msg.fighterId, 'mitena');
          const name = sanitizeName(msg.name, 'Challenger');
          matchQueue.push({ ws, fighterId, name });
          sendJson(ws, { type: 'match:searching', queueSize: matchQueue.length });
          tryMatchmake();
          break;
        }

        case 'match:cancel': {
          removeFromQueue(ws);
          sendJson(ws, { type: 'match:cancelled' });
          break;
        }

        case 'lobby:select_fighter': {
          if (!meta.roomCode || !meta.role) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.status === 'fighting') return;
          const player = meta.role === 'p1' ? room.p1 : room.p2;
          if (!player) return;
          player.fighterId = sanitizeFighterId(msg.fighterId, player.fighterId);
          player.ready = false;
          broadcastRoomState(room);
          break;
        }

        case 'lobby:select_arena': {
          if (!meta.roomCode || meta.role !== 'p1') return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.status === 'fighting') return;
          room.arenaChoice = sanitizeArenaChoice(msg.arenaChoice, room.arenaChoice);
          broadcastRoomState(room);
          break;
        }

        case 'lobby:ready': {
          if (!meta.roomCode || !meta.role) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.status === 'fighting') return;
          const player = meta.role === 'p1' ? room.p1 : room.p2;
          if (!player) return;
          player.ready = typeof msg.ready === 'boolean' ? msg.ready : !player.ready;
          broadcastRoomState(room);
          maybeStartRoomMatch(room);
          break;
        }

        case 'lobby:rematch': {
          if (!meta.roomCode || !meta.role) return;
          const room = rooms.get(meta.roomCode);
          if (!room) return;
          const player = meta.role === 'p1' ? room.p1 : room.p2;
          if (!player) return;
          player.rematch = true;
          broadcastRoomState(room);
          if (room.p1?.rematch && room.p2?.rematch) {
            room.p1.ready = true;
            room.p2.ready = true;
            maybeStartRoomMatch(room);
          }
          break;
        }

        case 'lobby:leave': {
          leaveCurrentRoom(meta, true);
          break;
        }

        case 'combat:input': {
          if (!meta.roomCode || !meta.role) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.status !== 'fighting') return;
          const opponent = meta.role === 'p1' ? room.p2 : room.p1;
          if (!opponent) return;

          const moveX =
            typeof msg.moveX === 'number' && Number.isFinite(msg.moveX)
              ? Math.max(-1, Math.min(1, msg.moveX))
              : 0;
          const moveY =
            typeof msg.moveY === 'number' && Number.isFinite(msg.moveY)
              ? Math.max(-1, Math.min(1, msg.moveY))
              : 0;
          const guardHeld = Boolean(msg.guardHeld);

          sendJson(opponent.ws, {
            type: 'combat:input',
            role: meta.role,
            moveX,
            moveY,
            guardHeld,
          });
          break;
        }

        case 'combat:cmd': {
          if (!meta.roomCode || !meta.role) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.status !== 'fighting') return;
          if (typeof msg.cmd !== 'string' || !VALID_COMMANDS.has(msg.cmd)) return;
          const opponent = meta.role === 'p1' ? room.p2 : room.p1;
          if (!opponent) return;

          sendJson(opponent.ws, {
            type: 'combat:cmd',
            role: meta.role,
            cmd: msg.cmd,
          });
          break;
        }

        case 'combat:sync': {
          if (!meta.roomCode || meta.role !== 'p1') return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.status !== 'fighting' || !room.p2) return;
          if (!msg.state || typeof msg.state !== 'object') return;

          sendJson(room.p2.ws, {
            type: 'combat:sync',
            state: msg.state,
          });
          break;
        }
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(meta, true);
      clients.delete(ws);
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server, path: '/vite-hmr' },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      if (!fs.existsSync(distIndexPath)) {
        res.status(200).send('Encantadia Arena server ready.');
        return;
      }
      res.sendFile(distIndexPath);
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Encantadia Arena server running on http://0.0.0.0:${PORT} (${IS_PROD ? 'production' : 'development'})`,
    );
  });

  const shutdown = () => {
    clearInterval(heartbeatInterval);
    for (const ws of clients.keys()) {
      ws.close();
    }
    wss.close(() => {
      server.close(() => {
        process.exit(0);
      });
    });
    setTimeout(() => process.exit(0), 2000).unref();
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
