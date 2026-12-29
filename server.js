import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

// Load optional Firebase client config if provisioned
let firebaseConfig = null;
const configPath = path.join(__dirname, 'firebase-applet-config.json');
if (fs.existsSync(configPath)) {
  try {
    firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  } catch (err) {
    console.warn('Could not parse firebase-applet-config.json:', err.message);
  }
}

// Initialize Firestore Enterprise DB (brainplay-db) via ADC when available
let firestoreDb = null;
const dbId = process.env.FIRESTORE_DATABASE_ID || firebaseConfig?.firestoreDatabaseId || 'brainplay-db';
const projectId = process.env.GOOGLE_CLOUD_PROJECT || firebaseConfig?.projectId || 'shining-cinema-l4flp';
try {
  const adminApp = getApps().length ? getApps()[0] : initializeApp({ projectId });
  firestoreDb = getFirestore(adminApp, dbId);
  console.log(`Firestore Admin initialized (${projectId}/${dbId})`);
} catch (err) {
  console.warn('Firestore Admin not initialized (local fallback active):', err.message);
}

const app = express();
app.use(express.json({ limit: '1mb' }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

// In-memory room hub (ideal with Cloud Run single-instance real-time sync, backed by Firestore snapshots)
const rooms = new Map();
const clients = new Map(); // ws -> { roomCode, playerId }
const localLeaderboard = [];

const BOT_NAMES = ['Chintu Bot', 'Gudiya Bot', 'Bunty Bot', 'Pari Bot'];
const BOT_AVATARS = ['🤖', '🐼', '🦊', '🦁'];
const PLAYER_COLORS = ['#FF4D6D', '#2563EB', '#10B981', '#F59E0B'];

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateCode() : code;
}

const ALL_GAMES = [
  'ludo', 'chess', 'parchi4', 'saapsidi',
  'carrom', 'tictactoe', 'uno', 'business',
  'atlas', 'bingo', 'dotsboxes', 'memory',
  'connect4', 'rps',
];
const TWO_PLAYER_ONLY = new Set(['chess', 'tictactoe', 'connect4', 'rps']);

function maxPlayersForGame(game, requested = null) {
  if (TWO_PLAYER_ONLY.has(game)) return 2;
  const n = Number(requested);
  if (Number.isFinite(n)) return Math.max(2, Math.min(4, Math.floor(n)));
  return 4;
}

function publicRoomView(room) {
  return {
    code: room.code,
    game: room.game,
    hostId: room.hostId,
    status: room.status,
    settings: room.settings,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      isBot: Boolean(p.isBot),
      seat: p.seat,
      connected: p.isBot ? true : Boolean(p.connected),
    })),
    gameState: room.gameState || null,
    updatedAt: room.updatedAt,
  };
}

function broadcastRoom(room, extra = null) {
  const payload = JSON.stringify(extra || { type: 'room_state', room: publicRoomView(room) });
  room.sockets.forEach((ws) => {
    if (ws.readyState === 1) {
      ws.send(payload);
    }
  });
}

async function persistRoom(room) {
  if (!firestoreDb) return;
  try {
    await firestoreDb.collection('rooms').doc(room.code).set({
      code: room.code,
      game: room.game,
      hostId: room.hostId,
      status: room.status,
      settings: room.settings,
      playerCount: room.players.length,
      playerNames: room.players.map((p) => p.name),
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  } catch {
    // Keep real-time gameplay snappy even if Firestore credentials aren't active locally
  }
}

function sendError(ws, message) {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify({ type: 'error', message }));
  }
}

// Clean up stale rooms older than 3 hours
setInterval(() => {
  const cutoff = Date.now() - 3 * 60 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    if (room.sockets.size === 0 && room.updatedAt < cutoff) {
      rooms.delete(code);
    }
  }
}, 15 * 60 * 1000);

wss.on('connection', (ws) => {
  ws.on('message', async (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'create_room') {
      const code = generateCode();
      const playerId = String(msg.playerId || `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      const game = ALL_GAMES.includes(msg.game) ? msg.game : 'ludo';
      const maxPlayers = maxPlayersForGame(game, msg.settings?.maxPlayers);
      const room = {
        code,
        game,
        hostId: playerId,
        status: 'waiting',
        settings: {
          level: msg.settings?.level || 'basic',
          subjects: Array.isArray(msg.settings?.subjects) && msg.settings.subjects.length
            ? msg.settings.subjects
            : ['math', 'gk', 'science', 'english', 'hindi'],
          rounds: Number(msg.settings?.rounds || 10),
          maxPlayers,
        },
        players: [{
          id: playerId,
          name: String(msg.playerName || 'Player 1').slice(0, 20),
          avatar: String(msg.avatar || '😀').slice(0, 4),
          color: PLAYER_COLORS[0],
          isBot: false,
          seat: 0,
          connected: true,
        }],
        gameState: null,
        sockets: new Set([ws]),
        updatedAt: Date.now(),
      };
      rooms.set(code, room);
      clients.set(ws, { roomCode: code, playerId });
      ws.send(JSON.stringify({ type: 'room_joined', room: publicRoomView(room), youId: playerId }));
      persistRoom(room);
      return;
    }

    if (msg.type === 'join_room') {
      const code = String(msg.roomCode || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        sendError(ws, `Room "${code}" nahi mila! Code check karke dubara try karein.`);
        return;
      }
      const playerId = String(msg.playerId || `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      let existing = room.players.find((p) => p.id === playerId);
      if (existing) {
        existing.connected = true;
      } else {
        const cap = room.settings?.maxPlayers || maxPlayersForGame(room.game);
        if (room.players.length >= cap) {
          sendError(ws, `Room full hai (${cap}/${cap})! Naya room banayein.`);
          return;
        }
        const seat = room.players.length;
        room.players.push({
          id: playerId,
          name: String(msg.playerName || `Player ${seat + 1}`).slice(0, 20),
          avatar: String(msg.avatar || BOT_AVATARS[seat % 4]).slice(0, 4),
          color: PLAYER_COLORS[seat % 4],
          isBot: false,
          seat,
          connected: true,
        });
      }
      room.sockets.add(ws);
      room.updatedAt = Date.now();
      clients.set(ws, { roomCode: code, playerId });
      ws.send(JSON.stringify({ type: 'room_joined', room: publicRoomView(room), youId: playerId }));
      broadcastRoom(room);
      persistRoom(room);
      return;
    }

    if (msg.type === 'reconnect') {
      const code = String(msg.roomCode || '').toUpperCase();
      const room = rooms.get(code);
      if (!room) return;
      const player = room.players.find((p) => p.id === msg.playerId);
      if (player) player.connected = true;
      room.sockets.add(ws);
      clients.set(ws, { roomCode: code, playerId: msg.playerId });
      ws.send(JSON.stringify({ type: 'room_state', room: publicRoomView(room) }));
      broadcastRoom(room);
      return;
    }

    if (msg.type === 'set_max_players') {
      const info = clients.get(ws);
      const room = info ? rooms.get(info.roomCode) : null;
      if (!room || room.hostId !== info.playerId || room.status !== 'waiting') return;
      if (TWO_PLAYER_ONLY.has(room.game)) return;
      const nextMax = maxPlayersForGame(room.game, msg.maxPlayers);
      if (nextMax < room.players.length) return;
      room.settings.maxPlayers = nextMax;
      room.updatedAt = Date.now();
      broadcastRoom(room);
      return;
    }

    if (msg.type === 'add_bot') {
      const info = clients.get(ws);
      const room = info ? rooms.get(info.roomCode) : null;
      if (!room || room.hostId !== info.playerId || room.status !== 'waiting') return;
      const cap = room.settings?.maxPlayers || maxPlayersForGame(room.game);
      if (room.players.length >= cap) return;
      const seat = room.players.length;
      room.players.push({
        id: `bot_${Date.now()}_${seat}`,
        name: BOT_NAMES[seat % BOT_NAMES.length],
        avatar: BOT_AVATARS[seat % BOT_AVATARS.length],
        color: PLAYER_COLORS[seat % 4],
        isBot: true,
        seat,
        connected: true,
      });
      room.updatedAt = Date.now();
      broadcastRoom(room);
      return;
    }

    if (msg.type === 'start_game') {
      const info = clients.get(ws);
      const room = info ? rooms.get(info.roomCode) : null;
      if (!room || room.hostId !== info.playerId) return;
      if (room.game === 'parchi4') {
        while (room.players.length < 4) {
          const seat = room.players.length;
          room.players.push({
            id: `bot_${Date.now()}_${seat}`,
            name: BOT_NAMES[seat % BOT_NAMES.length],
            avatar: BOT_AVATARS[seat % BOT_AVATARS.length],
            color: PLAYER_COLORS[seat % 4],
            isBot: true,
            seat,
            connected: true,
          });
        }
      }
      room.status = 'playing';
      room.gameState = msg.gameState || null;
      room.updatedAt = Date.now();
      broadcastRoom(room);
      persistRoom(room);
      return;
    }

    if (msg.type === 'game_state') {
      const info = clients.get(ws);
      const room = info ? rooms.get(info.roomCode) : null;
      if (!room || !room.players.some((p) => p.id === info.playerId)) return;
      room.gameState = msg.gameState;
      room.updatedAt = Date.now();
      broadcastRoom(room);
      return;
    }

    if (msg.type === 'game_event') {
      const info = clients.get(ws);
      const room = info ? rooms.get(info.roomCode) : null;
      if (!room || !room.players.some((p) => p.id === info.playerId)) return;
      room.updatedAt = Date.now();
      broadcastRoom(room, { type: 'game_event', from: info.playerId, event: msg.event });
      return;
    }

    if (msg.type === 'webrtc_signal') {
      const info = clients.get(ws);
      const room = info ? rooms.get(info.roomCode) : null;
      if (!room || !room.players.some((p) => p.id === info.playerId)) return;
      const targetId = String(msg.to || '');
      if (!targetId) return;
      const payload = JSON.stringify({
        type: 'webrtc_signal',
        from: info.playerId,
        signal: msg.signal,
      });
      room.sockets.forEach((peerWs) => {
        const peerInfo = clients.get(peerWs);
        if (peerInfo && peerInfo.playerId === targetId && peerWs.readyState === 1) {
          peerWs.send(payload);
        }
      });
      return;
    }

    if (msg.type === 'voice_state') {
      const info = clients.get(ws);
      const room = info ? rooms.get(info.roomCode) : null;
      if (!room || !room.players.some((p) => p.id === info.playerId)) return;
      broadcastRoom(room, {
        type: 'voice_state',
        from: info.playerId,
        micOn: Boolean(msg.micOn),
        speaking: Boolean(msg.speaking),
      });
      return;
    }

    if (msg.type === 'room_chat') {
      const info = clients.get(ws);
      const room = info ? rooms.get(info.roomCode) : null;
      const sender = room ? room.players.find((p) => p.id === info.playerId) : null;
      if (!room || !sender) return;
      const text = String(msg.text || '').trim().slice(0, 100);
      if (!text) return;
      room.updatedAt = Date.now();
      broadcastRoom(room, {
        type: 'room_chat',
        message: {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          from: sender.id,
          name: sender.name,
          avatar: sender.avatar,
          color: sender.color,
          text,
          ts: Date.now(),
        },
      });
      return;
    }

    if (msg.type === 'leave_room') {
      handleLeave(ws);
    }
  });

  ws.on('close', () => {
    handleLeave(ws);
  });
});

function handleLeave(ws) {
  const info = clients.get(ws);
  if (!info) return;
  clients.delete(ws);
  const room = rooms.get(info.roomCode);
  if (!room) return;
  room.sockets.delete(ws);
  const player = room.players.find((p) => p.id === info.playerId);
  const wasConnected = Boolean(player?.connected);
  if (player) {
    player.connected = false;
  }
  room.updatedAt = Date.now();
  if (wasConnected && room.status === 'playing' && player && !player.isBot) {
    const remainingHumans = room.players.filter((p) => !p.isBot && p.connected);
    room.status = 'ended';
    broadcastRoom(room, {
      type: 'player_left',
      leftPlayerId: player.id,
      leftPlayerName: player.name,
      remainingHumans: remainingHumans.length,
      room: publicRoomView(room),
    });
    persistRoom(room);
    return;
  }
  broadcastRoom(room);
}

// REST APIs
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    app: 'BrainPlay Hub',
    activeRooms: rooms.size,
    firestoreReady: Boolean(firestoreDb),
  });
});

app.get('/api/config', (_req, res) => {
  res.json({
    firebaseConfigured: Boolean(firebaseConfig),
    firebaseConfig: firebaseConfig || null,
  });
});

// Reliable server-side Hindi MP3 TTS proxy (fixes silent WebView/mobile speechSynthesis in 4 Parchi!)
const ttsCache = new Map();
app.get('/api/tts', async (req, res) => {
  try {
    const raw = String(req.query?.q || '').trim().slice(0, 120);
    if (!raw) return res.status(400).json({ error: 'Missing text' });
    const lang = String(req.query?.lang || 'hi').toLowerCase() === 'en' ? 'en' : 'hi';
    const key = `${lang}:${raw}`;

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Content-Type', 'audio/mpeg');

    if (ttsCache.has(key)) {
      return res.send(ttsCache.get(key));
    }

    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(lang)}&client=tw-ob&q=${encodeURIComponent(raw)}`;
    const upstream = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
      },
    });
    if (!upstream.ok) {
      return res.status(502).json({ error: 'TTS upstream error' });
    }
    const buf = Buffer.from(await upstream.arrayBuffer());
    if (ttsCache.size > 60) {
      const oldestKey = ttsCache.keys().next().value;
      if (oldestKey) ttsCache.delete(oldestKey);
    }
    ttsCache.set(key, buf);
    return res.send(buf);
  } catch {
    return res.status(502).json({ error: 'TTS fetch failed' });
  }
});

app.get('/api/rooms/:code', (req, res) => {
  const room = rooms.get(String(req.params.code || '').toUpperCase());
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json({ room: publicRoomView(room) });
});

app.get('/api/leaderboard', async (_req, res) => {
  if (firestoreDb) {
    try {
      const snap = await firestoreDb.collection('leaderboard')
        .orderBy('score', 'desc')
        .limit(20)
        .get();
      const entries = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      return res.json({ entries });
    } catch {
      // Fallback below
    }
  }
  const sorted = [...localLeaderboard].sort((a, b) => b.score - a.score).slice(0, 20);
  res.json({ entries: sorted });
});

app.post('/api/leaderboard', async (req, res) => {
  const name = String(req.body?.name || 'Kid Star').slice(0, 24);
  const game = String(req.body?.game || 'ludo').slice(0, 16);
  const rawScore = Number(req.body?.score ?? 0);
  const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100000, Math.floor(rawScore))) : 0;
  const avatar = String(req.body?.avatar || '⭐').slice(0, 4);
  const entry = {
    name,
    game,
    score,
    avatar,
    createdAt: new Date().toISOString(),
  };

  if (firestoreDb) {
    try {
      const docRef = await firestoreDb.collection('leaderboard').add(entry);
      return res.json({ ok: true, id: docRef.id, entry });
    } catch {
      // Fallback to memory below
    }
  }
  localLeaderboard.push({ id: `mem_${Date.now()}`, ...entry });
  res.json({ ok: true, entry });
});

// Serve built Vite SPA
const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.send('BrainPlay Hub server is running. Run "npm run build" to serve the frontend.');
  });
}

server.listen(PORT, HOST, () => {
  console.log(`BrainPlay Hub listening at http://localhost:${PORT}`);
});
