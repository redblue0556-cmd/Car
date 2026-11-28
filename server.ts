import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import type {
  CarCustomization,
  MultiplayerPlayerInfo,
  MultiplayerRoomState,
  RemoteRacerState,
  TrackId,
} from './src/game/types.ts';

interface ServerPlayer extends RemoteRacerState {
  isHost: boolean;
  ready: boolean;
  ws: WebSocket;
}

interface ServerRoom {
  code: string;
  hostId: string;
  trackId: TrackId;
  status: 'waiting' | 'racing' | 'finished';
  players: Map<string, ServerPlayer>;
  raceStartMs: number;
  finishedOrder: string[];
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const MAX_PLAYERS_PER_ROOM = 6;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const rooms = new Map<string, ServerRoom>();
const socketToMeta = new Map<WebSocket, { playerId: string; roomCode: string | null }>();

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      const idx = crypto.randomInt(0, CODE_ALPHABET.length);
      code += CODE_ALPHABET[idx];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function serializeRoom(room: ServerRoom): MultiplayerRoomState {
  const players: MultiplayerPlayerInfo[] = Array.from(room.players.values())
    .sort((a, b) => a.slotIndex - b.slotIndex)
    .map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      ready: p.ready,
      carId: p.carId,
      customization: p.customization,
      slotIndex: p.slotIndex,
    }));

  return {
    code: room.code,
    hostId: room.hostId,
    trackId: room.trackId,
    status: room.status,
    players,
  };
}

function serializeRacers(room: ServerRoom): RemoteRacerState[] {
  return Array.from(room.players.values())
    .sort((a, b) => a.slotIndex - b.slotIndex)
    .map((p) => ({
      id: p.id,
      name: p.name,
      carId: p.carId,
      customization: p.customization,
      slotIndex: p.slotIndex,
      x: p.x,
      z: p.z,
      heading: p.heading,
      speed: p.speed,
      steerAngle: p.steerAngle,
      lap: p.lap,
      progress: p.progress,
      finished: p.finished,
      finishTimeMs: p.finishTimeMs,
      finishPosition: p.finishPosition,
    }));
}

function broadcastRoomState(room: ServerRoom): void {
  const state = serializeRoom(room);
  for (const player of room.players.values()) {
    sendJson(player.ws, { type: 'room:state', room: state });
  }
}

function reassignSlots(room: ServerRoom): void {
  let idx = 0;
  for (const p of room.players.values()) {
    p.slotIndex = idx++;
  }
}

function leaveCurrentRoom(ws: WebSocket): void {
  const meta = socketToMeta.get(ws);
  if (!meta || !meta.roomCode) return;

  const room = rooms.get(meta.roomCode);
  meta.roomCode = null;
  if (!room) return;

  const leaving = room.players.get(meta.playerId);
  room.players.delete(meta.playerId);

  if (room.players.size === 0) {
    rooms.delete(room.code);
    return;
  }

  if (leaving?.isHost || room.hostId === meta.playerId) {
    const nextHost = room.players.values().next().value;
    if (nextHost) {
      nextHost.isHost = true;
      nextHost.ready = true;
      room.hostId = nextHost.id;
    }
  }

  if (room.status === 'waiting') {
    reassignSlots(room);
  } else {
    for (const p of room.players.values()) {
      sendJson(p.ws, {
        type: 'race:player_left',
        playerId: meta.playerId,
      });
    }
  }

  broadcastRoomState(room);
}

function sanitizeName(raw: unknown): string {
  const cleaned = typeof raw === 'string' ? raw.trim().slice(0, 18) : '';
  return cleaned.length > 0 ? cleaned : 'Pembalap';
}

function isValidTrackId(id: unknown): id is TrackId {
  return (
    id === 'city_day' ||
    id === 'coastal_sunset' ||
    id === 'mountain_day' ||
    id === 'city_night' ||
    id === 'city_rain'
  );
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  wss.on('connection', (ws) => {
    const playerId = crypto.randomUUID().slice(0, 12);
    socketToMeta.set(ws, { playerId, roomCode: null });
    sendJson(ws, { type: 'session:init', playerId });

    ws.on('message', (rawBuf) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(rawBuf));
      } catch {
        return;
      }

      const meta = socketToMeta.get(ws);
      if (!meta) return;

      const type = msg.type;

      if (type === 'room:create') {
        leaveCurrentRoom(ws);

        const code = generateRoomCode();
        const trackId: TrackId = isValidTrackId(msg.trackId) ? msg.trackId : 'coastal_sunset';
        const carId = typeof msg.carId === 'string' && msg.carId ? msg.carId : 'sport_sedan';
        const customization = msg.customization as CarCustomization;

        const hostPlayer: ServerPlayer = {
          id: meta.playerId,
          name: sanitizeName(msg.playerName),
          isHost: true,
          ready: true,
          carId,
          customization,
          slotIndex: 0,
          x: 0,
          z: 0,
          heading: 0,
          speed: 0,
          steerAngle: 0,
          lap: 1,
          progress: 0,
          finished: false,
          finishTimeMs: 0,
          finishPosition: null,
          ws,
        };

        const room: ServerRoom = {
          code,
          hostId: meta.playerId,
          trackId,
          status: 'waiting',
          players: new Map([[meta.playerId, hostPlayer]]),
          raceStartMs: 0,
          finishedOrder: [],
        };

        rooms.set(code, room);
        meta.roomCode = code;
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:join') {
        const rawCode = typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
        if (!rawCode) {
          sendJson(ws, { type: 'room:error', message: 'Masukkan kode server terlebih dahulu.' });
          return;
        }

        const room = rooms.get(rawCode);
        if (!room) {
          sendJson(ws, {
            type: 'room:error',
            message: `Server dengan kode "${rawCode}" tidak ditemukan.`,
          });
          return;
        }
        if (room.status !== 'waiting') {
          sendJson(ws, {
            type: 'room:error',
            message: 'Balapan di server ini sudah dimulai.',
          });
          return;
        }
        if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
          sendJson(ws, {
            type: 'room:error',
            message: 'Server sudah penuh (maksimal 6 pembalap).',
          });
          return;
        }

        leaveCurrentRoom(ws);

        const carId = typeof msg.carId === 'string' && msg.carId ? msg.carId : 'sport_sedan';
        const customization = msg.customization as CarCustomization;

        const guestPlayer: ServerPlayer = {
          id: meta.playerId,
          name: sanitizeName(msg.playerName),
          isHost: false,
          ready: true,
          carId,
          customization,
          slotIndex: room.players.size,
          x: 0,
          z: 0,
          heading: 0,
          speed: 0,
          steerAngle: 0,
          lap: 1,
          progress: 0,
          finished: false,
          finishTimeMs: 0,
          finishPosition: null,
          ws,
        };

        room.players.set(meta.playerId, guestPlayer);
        meta.roomCode = room.code;
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:leave') {
        leaveCurrentRoom(ws);
        sendJson(ws, { type: 'room:left' });
        return;
      }

      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      const player = room.players.get(meta.playerId);
      if (!player) return;

      if (type === 'room:update_car') {
        if (typeof msg.carId === 'string' && msg.carId) {
          player.carId = msg.carId;
        }
        if (msg.customization && typeof msg.customization === 'object') {
          player.customization = msg.customization as CarCustomization;
        }
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:update_track') {
        if (player.isHost && room.status === 'waiting' && isValidTrackId(msg.trackId)) {
          room.trackId = msg.trackId;
          broadcastRoomState(room);
        }
        return;
      }

      if (type === 'room:toggle_ready') {
        if (room.status === 'waiting') {
          player.ready = typeof msg.ready === 'boolean' ? msg.ready : !player.ready;
          broadcastRoomState(room);
        }
        return;
      }

      if (type === 'room:start') {
        if (!player.isHost) {
          sendJson(ws, {
            type: 'room:error',
            message: 'Hanya pembuat server (Host) yang dapat memulai balapan.',
          });
          return;
        }
        if (room.players.size < 2) {
          sendJson(ws, {
            type: 'room:error',
            message: 'Minimal 2 pemain harus bergabung untuk memulai Mabar.',
          });
          return;
        }

        room.status = 'racing';
        room.raceStartMs = Date.now();
        room.finishedOrder = [];

        let slot = 0;
        for (const p of room.players.values()) {
          p.slotIndex = slot++;
          p.finished = false;
          p.finishTimeMs = 0;
          p.finishPosition = null;
          p.lap = 1;
          p.progress = 0;
          p.speed = 0;
        }

        const racers = serializeRacers(room);
        const roomState = serializeRoom(room);
        for (const p of room.players.values()) {
          sendJson(p.ws, {
            type: 'race:start',
            room: roomState,
            racers,
            startTimestamp: room.raceStartMs,
          });
        }
        return;
      }

      if (type === 'room:return_lobby') {
        if (player.isHost) {
          room.status = 'waiting';
          room.finishedOrder = [];
          for (const p of room.players.values()) {
            p.finished = false;
            p.finishTimeMs = 0;
            p.finishPosition = null;
            p.ready = true;
          }
          broadcastRoomState(room);
        }
        return;
      }

      if (type === 'race:state' && room.status === 'racing') {
        if (typeof msg.x === 'number') player.x = msg.x;
        if (typeof msg.z === 'number') player.z = msg.z;
        if (typeof msg.heading === 'number') player.heading = msg.heading;
        if (typeof msg.speed === 'number') player.speed = msg.speed;
        if (typeof msg.steerAngle === 'number') player.steerAngle = msg.steerAngle;
        if (typeof msg.lap === 'number') player.lap = msg.lap;
        if (typeof msg.progress === 'number') player.progress = msg.progress;

        if (msg.finished === true && !player.finished) {
          player.finished = true;
          player.finishTimeMs = Date.now() - room.raceStartMs;
          room.finishedOrder.push(player.id);
          player.finishPosition = room.finishedOrder.length;
        }

        const delta = {
          type: 'race:update',
          racer: {
            id: player.id,
            x: player.x,
            z: player.z,
            heading: player.heading,
            speed: player.speed,
            steerAngle: player.steerAngle,
            lap: player.lap,
            progress: player.progress,
            finished: player.finished,
            finishTimeMs: player.finishTimeMs,
            finishPosition: player.finishPosition,
          },
        };

        for (const other of room.players.values()) {
          if (other.id !== player.id) {
            sendJson(other.ws, delta);
          }
        }

        if (player.finished) {
          sendJson(player.ws, delta);
          const allFinished = Array.from(room.players.values()).every((p) => p.finished);
          if (allFinished) {
            room.status = 'finished';
            broadcastRoomState(room);
          }
        }
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(ws);
      socketToMeta.delete(ws);
    });
  });

  server.on('upgrade', (req, socket, head) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (reqUrl.pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CITY RACING server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
