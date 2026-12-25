import http from 'node:http';
import crypto from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { z } from 'zod';
import {
  MUSIC_TRACKS,
  TREE_MILESTONE_COUNT,
  type AvatarAppearance,
  type ChatMessage,
  type DanceInvite,
  type DanceType,
  type EmoteType,
  type GiftRecord,
  type PlayerSnapshot,
  type TreeOrnament,
} from '../../src/shared/types';
import { computeTreeSlot, VILLAGE_ZONES, WORLD_RADIUS } from '../../src/shared/worldConfig';
import { MemoryStore, normalizeRoomCode } from './db';

const PORT = Number(process.env.PORT || 4001);
const HOST = process.env.HOST || '0.0.0.0';
const SESSION_SECRET = process.env.SESSION_SECRET || 'christmas-together-memory-secret';

const store = new MemoryStore();

// Pre-create default public plaza room
store.createRoom('WINTER');

function signToken(userId: string): string {
  const payload = Buffer.from(JSON.stringify({ uid: userId, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined | null): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(parts[0]).digest('base64url');
  if (parts[1].length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(parts[1]), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf-8')) as { uid: string };
    return parsed.uid || null;
  } catch {
    return null;
  }
}

function cleanText(input: string, maxLen = 220): string {
  return input.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

interface ClientConn {
  ws: WebSocket;
  userId: string;
  playerId: string;
  roomId: string;
  snapshot: PlayerSnapshot;
  lastChatAt: number;
  lastMoveAt: number;
  danceStartedAt: number;
}

const clients = new Map<string, ClientConn>();
const userSockets = new Map<string, Set<ClientConn>>();

function safeSend(ws: WebSocket, raw: string) {
  if (ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(raw);
  } catch {
    // Ignore suddenly closed sockets so one client never crashes the whole server
  }
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) safeSend(ws, JSON.stringify(payload));
}

function clearDanceAndNotifyPartner(conn: ClientConn) {
  const prevPartnerId = conn.snapshot.dancePartnerId;
  conn.snapshot.danceType = null;
  conn.snapshot.dancePartnerId = null;
  conn.snapshot.danceLocked = false;
  if (conn.snapshot.movementState === 'dance') {
    conn.snapshot.movementState = 'idle';
  }
  conn.danceStartedAt = 0;

  if (prevPartnerId) {
    const partnerSock = getRoomClients(conn.roomId).find(
      (c) => c.userId === prevPartnerId && c.snapshot.dancePartnerId === conn.userId
    );
    if (partnerSock) {
      partnerSock.snapshot.danceType = null;
      partnerSock.snapshot.dancePartnerId = null;
      partnerSock.snapshot.danceLocked = false;
      if (partnerSock.snapshot.movementState === 'dance') {
        partnerSock.snapshot.movementState = 'idle';
      }
      partnerSock.danceStartedAt = 0;
      sendToUserInRoom(conn.roomId, partnerSock.userId, {
        type: 'dance:stop',
        byName: conn.snapshot.username,
      });
      broadcastRoom(conn.roomId, { type: 'player:update', player: partnerSock.snapshot });
    }
  }
}

function getRoomClients(roomId: string): ClientConn[] {
  return Array.from(clients.values()).filter((c) => c.roomId === roomId);
}

function broadcastRoom(roomId: string, payload: unknown, exceptPlayerId?: string) {
  const msg = JSON.stringify(payload);
  for (const conn of clients.values()) {
    if (conn.roomId !== roomId) continue;
    if (exceptPlayerId && conn.playerId === exceptPlayerId) continue;
    safeSend(conn.ws, msg);
  }
}

function sendToUserInRoom(roomId: string, userId: string, payload: unknown) {
  const set = userSockets.get(userId);
  if (!set) return;
  const msg = JSON.stringify(payload);
  for (const c of set) {
    if (c.roomId === roomId) safeSend(c.ws, msg);
  }
}

function buildFriendsForUser(userId: string) {
  const rows = store.friendships.filter(
    (f) => f.requesterId === userId || f.receiverId === userId
  );
  return rows.map((f) => {
    const otherId = f.requesterId === userId ? f.receiverId : f.requesterId;
    const other = store.findUserById(otherId);
    const online = Boolean(userSockets.get(otherId)?.size);
    let status: 'accepted' | 'pending_incoming' | 'pending_outgoing' = 'accepted';
    if (f.status === 'pending') {
      status = f.receiverId === userId ? 'pending_incoming' : 'pending_outgoing';
    }
    return {
      userId: otherId,
      username: other?.username || 'Player',
      online,
      status,
    };
  });
}

function getBlockedForUser(userId: string): string[] {
  return store.blocks.filter((b) => b.blockerId === userId).map((b) => b.blockedId);
}

async function readBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 100_000) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function respond(res: http.ServerResponse, status: number, data: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  });
  res.end(JSON.stringify(data));
}

function extractAuthUser(req: http.IncomingMessage) {
  const hdr = req.headers.authorization || '';
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;
  const uid = verifyToken(token);
  if (!uid) return null;
  return store.findUserById(uid) || null;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return respond(res, 204, {});
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  try {
    // Root health check for cloud load balancers & PaaS probes (Render/Railway/Fly)
    if ((url.pathname === '/' || url.pathname === '/api/health') && req.method === 'GET') {
      return respond(res, 200, {
        ok: true,
        service: 'christmas-together-multiplayer',
        mode: 'in-memory',
        activeRooms: store.rooms.size,
        onlinePlayers: clients.size,
        serverTimeMs: Date.now(),
      });
    }

    // Create a fresh shareable room code
    if (url.pathname === '/api/rooms' && req.method === 'POST') {
      const room = store.createRoom();
      return respond(res, 200, {
        roomId: room.code,
        playerCount: 0,
      });
    }

    // Check room code existence & player count
    if (url.pathname.startsWith('/api/rooms/') && req.method === 'GET') {
      const code = normalizeRoomCode(url.pathname.slice('/api/rooms/'.length));
      const room = store.rooms.get(code);
      if (!room) {
        return respond(res, 404, { exists: false, error: 'Room not found' });
      }
      return respond(res, 200, {
        exists: true,
        roomId: room.code,
        playerCount: getRoomClients(room.code).length,
      });
    }

    // Search users (optionally scoped to a room)
    if (url.pathname === '/api/users/search' && req.method === 'GET') {
      const q = (url.searchParams.get('q') || '').trim().toLowerCase();
      const roomId = url.searchParams.get('roomId') ? normalizeRoomCode(url.searchParams.get('roomId')!) : null;
      const roomUserIds = roomId ? new Set(getRoomClients(roomId).map((c) => c.userId)) : null;

      const list = Array.from(store.users.values())
        .filter((u) => (!roomUserIds || roomUserIds.has(u.id)) && (!q || u.username.toLowerCase().includes(q)))
        .slice(0, 25)
        .map((u) => ({
          userId: u.id,
          username: u.username,
          online: Boolean(userSockets.get(u.id)?.size),
        }));
      return respond(res, 200, { users: list });
    }

    // Update profile & appearance in memory
    if (url.pathname === '/api/profile' && req.method === 'PUT') {
      const user = extractAuthUser(req);
      if (!user) return respond(res, 401, { error: 'Unauthorized' });
      const body = await readBody(req);
      if (typeof body.username === 'string' && body.username.trim().length >= 2) {
        user.username = cleanText(body.username, 22);
      }
      if (typeof body.bio === 'string') user.bio = cleanText(body.bio, 140);
      if (body.appearance && typeof body.appearance === 'object') {
        user.appearance = { ...user.appearance, ...(body.appearance as Partial<AvatarAppearance>) };
      }
      const sockets = userSockets.get(user.id);
      if (sockets) {
        for (const c of sockets) {
          c.snapshot.username = user.username;
          c.snapshot.appearance = user.appearance;
          broadcastRoom(c.roomId, { type: 'player:update', player: c.snapshot });
        }
      }
      return respond(res, 200, store.sanitizePublicUser(user));
    }

    return respond(res, 404, { error: 'Not found' });
  } catch (err) {
    console.error('[http] error:', err);
    return respond(res, 500, { error: 'Internal server error' });
  }
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 });

const aliveSockets = new WeakMap<WebSocket, boolean>();

// Keepalive ping/pong every 25s so cloud proxies (Render, Railway, Cloudflare, Nginx) never drop idle connections
const heartbeatTimer = setInterval(() => {
  for (const ws of wss.clients) {
    if (aliveSockets.get(ws) === false) {
      ws.terminate();
      continue;
    }
    aliveSockets.set(ws, false);
    try {
      ws.ping();
    } catch {
      ws.terminate();
    }
  }
}, 25_000);

// Prune empty custom rooms older than 1 hour so in-memory server stays lean forever
const cleanupTimer = setInterval(() => {
  const cutoff = Date.now() - 60 * 60 * 1000;
  for (const [code, room] of store.rooms.entries()) {
    if (code === 'WINTER') continue;
    if (getRoomClients(code).length === 0 && new Date(room.createdAt).getTime() < cutoff) {
      store.rooms.delete(code);
    }
  }
}, 10 * 60 * 1000);

wss.on('close', () => {
  clearInterval(heartbeatTimer);
  clearInterval(cleanupTimer);
});

const moveSchema = z.object({
  position: z.tuple([z.number(), z.number(), z.number()]),
  rotationY: z.number(),
  movementState: z.enum(['idle', 'walk', 'run', 'jump', 'skate', 'sit', 'dance']),
  isLeading: z.boolean().optional(),
});

wss.on('connection', (ws) => {
  aliveSockets.set(ws, true);
  ws.on('pong', () => {
    aliveSockets.set(ws, true);
  });
  let activeConn: ClientConn | null = null;

  const leaveActive = () => {
    if (!activeConn) return;
    const prev = activeConn;
    activeConn = null;
    if (prev.snapshot.danceType || prev.snapshot.dancePartnerId) {
      clearDanceAndNotifyPartner(prev);
    }
    clients.delete(prev.playerId);
    const set = userSockets.get(prev.userId);
    if (set) {
      set.delete(prev);
      if (set.size === 0) userSockets.delete(prev.userId);
    }
    // Release any cabin doors locked by this user if they no longer have a socket in this room
    const stillInRoom = getRoomClients(prev.roomId).some((c) => c.userId === prev.userId);
    if (!stillInRoom) {
      const prevRoom = store.rooms.get(prev.roomId);
      if (prevRoom) {
        for (const [idxStr, lock] of Object.entries(prevRoom.lockedCabins)) {
          if (lock.lockedBy === prev.userId) {
            const cabinIndex = Number(idxStr);
            delete prevRoom.lockedCabins[cabinIndex];
            broadcastRoom(prev.roomId, {
              type: 'cabin:locked',
              cabinIndex,
              lock: null,
            });
          }
        }
      }
    }
    broadcastRoom(prev.roomId, { type: 'player:leave', id: prev.playerId });
  };

  ws.on('message', (rawBuf) => {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(rawBuf.toString());
    } catch {
      return;
    }

    const type = String(msg.type || '');

    // JOIN (isolated by shareable room code!)
    if (type === 'join') {
      leaveActive();
      const token = typeof msg.token === 'string' ? msg.token : null;
      const requestedRoom = typeof msg.roomId === 'string' ? normalizeRoomCode(msg.roomId) : 'WINTER';
      const room = msg.createRoom ? store.createRoom() : store.getOrCreateRoom(requestedRoom);

      let userId = verifyToken(token);
      let user = userId ? store.findUserById(userId) : undefined;
      const reqName = cleanText(String(msg.username || ''), 22);
      const reqAppearance = msg.appearance && typeof msg.appearance === 'object'
        ? (msg.appearance as Partial<AvatarAppearance>)
        : undefined;

      if (!user) {
        user = store.createSessionUser(reqName || `Player${crypto.randomInt(100, 999)}`, reqAppearance);
        userId = user.id;
      } else {
        if (reqName && reqName.length >= 2) user.username = reqName;
        if (reqAppearance) user.appearance = { ...user.appearance, ...reqAppearance };
      }

      const existingCount = getRoomClients(room.code).length;
      const isHost = existingCount === 0 || !room.music.hostId;
      if (isHost) room.music.hostId = user.id;

      const playerId = `ply_${crypto.randomUUID().slice(0, 10)}`;
      const snapshot: PlayerSnapshot = {
        id: playerId,
        userId: user.id,
        username: user.username,
        appearance: user.appearance,
        position: VILLAGE_ZONES[0].spawn,
        rotationY: VILLAGE_ZONES[0].spawnRotationY,
        movementState: 'idle',
        emote: 'none',
        danceType: null,
        dancePartnerId: null,
        isOnline: true,
        isHost,
        lastUpdated: Date.now(),
      };

      activeConn = {
        ws,
        userId: user.id,
        playerId,
        roomId: room.code,
        snapshot,
        lastChatAt: 0,
        lastMoveAt: 0,
        danceStartedAt: 0,
      };
      clients.set(playerId, activeConn);
      if (!userSockets.has(user.id)) userSockets.set(user.id, new Set());
      userSockets.get(user.id)!.add(activeConn);

      sendJson(ws, {
        type: 'init',
        roomId: room.code,
        playerId,
        profile: {
          ...store.sanitizePublicUser(user),
          token: signToken(user.id),
          authProvider: 'local',
        },
        players: getRoomClients(room.code).map((c) => c.snapshot),
        ornaments: room.ornaments,
        giftsInbox: room.gifts.filter((g) => g.receiverId === user!.id),
        giftsSent: room.gifts.filter((g) => g.senderId === user!.id),
        chatHistory: room.chatMessages
          .filter((m) => m.channel === 'room' || m.senderId === user!.id || m.recipientId === user!.id)
          .slice(-60),
        friends: buildFriendsForUser(user.id),
        blockedUserIds: getBlockedForUser(user.id),
        lockedCabins: room.lockedCabins,
        music: room.music,
        serverTimeMs: Date.now(),
      });

      broadcastRoom(room.code, { type: 'player:join', player: snapshot }, playerId);
      return;
    }

    if (!activeConn) return;
    const conn = activeConn;
    const room = store.getOrCreateRoom(conn.roomId);

    // MOVEMENT
    if (type === 'move') {
      const now = Date.now();
      const parsed = moveSchema.safeParse(msg);
      if (!parsed.success) return;

      // Never throttle movement state transitions (e.g. dance -> walk) so stops propagate instantly!
      const stateChanged = parsed.data.movementState !== conn.snapshot.movementState;
      if (!stateChanged && now - conn.lastMoveAt < 35) return;

      let [x, y, z] = parsed.data.position;
      const dist = Math.hypot(x, z);
      if (dist > WORLD_RADIUS) {
        x = (x / dist) * WORLD_RADIUS;
        z = (z / dist) * WORLD_RADIUS;
      }
      y = Math.max(-2, Math.min(20, y));

      const isDancing = Boolean(conn.snapshot.danceType || conn.snapshot.dancePartnerId);
      const isLockedCouple = Boolean(conn.snapshot.danceLocked && conn.snapshot.dancePartnerId && conn.snapshot.danceType);

      if (isLockedCouple) {
        // Locked couple dance: keep BOTH dancing AND move the partner smoothly with the mover!
        conn.lastMoveAt = now;
        conn.snapshot.position = [x, y, z];
        conn.snapshot.rotationY = parsed.data.rotationY;
        conn.snapshot.movementState = 'dance';
        conn.snapshot.lastUpdated = now;
        broadcastRoom(conn.roomId, { type: 'player:update', player: conn.snapshot }, conn.playerId);

        if (parsed.data.isLeading) {
          const partnerSock = getRoomClients(conn.roomId).find(
            (c) => c.userId === conn.snapshot.dancePartnerId && c.snapshot.dancePartnerId === conn.userId
          );
          if (partnerSock) {
            const spacing = conn.snapshot.danceType === 'holding_hands' ? 0.98 : 1.15;
            let bx = x + Math.sin(parsed.data.rotationY) * spacing;
            let bz = z + Math.cos(parsed.data.rotationY) * spacing;
            const bDist = Math.hypot(bx, bz);
            if (bDist > WORLD_RADIUS) {
              bx = (bx / bDist) * WORLD_RADIUS;
              bz = (bz / bDist) * WORLD_RADIUS;
            }
            let partnerRotY = parsed.data.rotationY + Math.PI;
            while (partnerRotY > Math.PI) partnerRotY -= Math.PI * 2;
            while (partnerRotY < -Math.PI) partnerRotY += Math.PI * 2;

            partnerSock.lastMoveAt = now;
            partnerSock.snapshot.position = [bx, y, bz];
            partnerSock.snapshot.rotationY = partnerRotY;
            partnerSock.snapshot.movementState = 'dance';
            partnerSock.snapshot.lastUpdated = now;
            sendToUserInRoom(conn.roomId, partnerSock.userId, {
              type: 'dance:follow',
              position: [bx, y, bz],
              rotationY: partnerRotY,
            });
            broadcastRoom(conn.roomId, { type: 'player:update', player: partnerSock.snapshot }, partnerSock.playerId);
          }
        }
        return;
      }

      if (isDancing && parsed.data.movementState !== 'dance') {
        const elapsedSinceStart = now - conn.danceStartedAt;
        const movedDist = Math.hypot(x - conn.snapshot.position[0], z - conn.snapshot.position[2]);
        // Guard against ANY stale pre-accept in-flight packet (idle/walk/run/etc.) right after dance:start,
        // while immediately breaking the dance (and notifying partner!) on real movement afterward.
        if (elapsedSinceStart < 900 && movedDist < 0.35) {
          return;
        }
        clearDanceAndNotifyPartner(conn);
      }

      conn.lastMoveAt = now;
      conn.snapshot.position = [x, y, z];
      conn.snapshot.rotationY = parsed.data.rotationY;
      conn.snapshot.movementState = parsed.data.movementState;
      conn.snapshot.lastUpdated = now;
      broadcastRoom(conn.roomId, { type: 'player:update', player: conn.snapshot }, conn.playerId);
      return;
    }

    // EMOTE
    if (type === 'emote') {
      const emote = String(msg.emote || 'none') as EmoteType;
      conn.snapshot.emote = emote;
      if (emote !== 'none' && (conn.snapshot.danceType || conn.snapshot.dancePartnerId)) {
        clearDanceAndNotifyPartner(conn);
      }
      if (emote === 'sit') conn.snapshot.movementState = 'sit';
      else if (conn.snapshot.movementState === 'sit') conn.snapshot.movementState = 'idle';
      broadcastRoom(conn.roomId, { type: 'player:update', player: conn.snapshot });
      return;
    }

    // APPEARANCE UPDATE
    if (type === 'appearance:update' && msg.appearance && typeof msg.appearance === 'object') {
      const user = store.findUserById(conn.userId);
      if (!user) return;
      user.appearance = { ...user.appearance, ...(msg.appearance as Partial<AvatarAppearance>) };
      conn.snapshot.appearance = user.appearance;
      broadcastRoom(conn.roomId, { type: 'player:update', player: conn.snapshot });
      return;
    }

    // TREE ORNAMENT / HANGING GIFT PLACE (unlimited slots — no 64 cap!)
    if (type === 'ornament:place') {
      const usedSlots = new Set(room.ornaments.map((o) => o.slotIndex));
      let slotIndex = Number.isInteger(Number(msg.slotIndex)) && Number(msg.slotIndex) >= 0
        ? Number(msg.slotIndex)
        : 0;
      // If requested slot is already taken, automatically pick the next free spiral branch slot
      while (usedSlots.has(slotIndex)) {
        slotIndex++;
      }
      const slot = computeTreeSlot(slotIndex);
      const ornament: TreeOrnament = {
        id: `orn_${crypto.randomUUID().slice(0, 10)}`,
        slotIndex,
        type: String(msg.ornamentType || 'gold_ball') as TreeOrnament['type'],
        color: cleanText(String(msg.color || '#e9b949'), 16),
        position: slot.position,
        rotationY: Number(msg.rotationY ?? slot.rotationY),
        scale: Math.max(0.7, Math.min(1.4, Number(msg.scale || 1.0))),
        createdBy: conn.snapshot.username,
        creatorId: conn.userId,
        message: cleanText(String(msg.message || ''), 120) || undefined,
        createdAt: new Date().toISOString(),
      };
      room.ornaments.push(ornament);
      const milestoneReached = room.ornaments.length === TREE_MILESTONE_COUNT;
      broadcastRoom(conn.roomId, { type: 'ornament:placed', ornament, milestoneReached });
      return;
    }

    // REMOVE ORNAMENT
    if (type === 'ornament:remove') {
      const id = String(msg.id || '');
      const idx = room.ornaments.findIndex((o) => o.id === id);
      if (idx === -1) return;
      if (room.ornaments[idx].creatorId !== conn.userId) {
        return sendJson(ws, { type: 'error', message: 'You can only remove your own ornaments.' });
      }
      room.ornaments.splice(idx, 1);
      broadcastRoom(conn.roomId, { type: 'ornament:removed', id });
      return;
    }

    // GIFT SEND (scoped to room!)
    if (type === 'gift:send') {
      const receiverId = String(msg.receiverId || '');
      const receiver = store.findUserById(receiverId);
      if (!receiver) return sendJson(ws, { type: 'error', message: 'Recipient not found in this room.' });
      const gift: GiftRecord = {
        id: `gift_${crypto.randomUUID().slice(0, 10)}`,
        type: String(msg.giftType || 'snow_globe') as GiftRecord['type'],
        senderId: conn.userId,
        senderName: conn.snapshot.username,
        receiverId: receiver.id,
        receiverName: receiver.username,
        message: cleanText(String(msg.message || 'Warm Christmas wishes!'), 220),
        wrapColor: String(msg.wrapColor || 'crimson') as GiftRecord['wrapColor'],
        customLabel: cleanText(String(msg.customLabel || ''), 40) || undefined,
        status: 'delivered',
        createdAt: new Date().toISOString(),
      };
      room.gifts.unshift(gift);
      sendToUserInRoom(conn.roomId, conn.userId, { type: 'gift:delivered', gift });
      sendToUserInRoom(conn.roomId, receiver.id, { type: 'gift:received', gift });
      return;
    }

    if (type === 'gift:open') {
      const giftId = String(msg.giftId || '');
      const gift = room.gifts.find((g) => g.id === giftId);
      if (!gift || gift.receiverId !== conn.userId) return;
      gift.status = 'opened';
      gift.openedAt = new Date().toISOString();
      sendToUserInRoom(conn.roomId, conn.userId, { type: 'gift:opened', giftId, openedAt: gift.openedAt });
      sendToUserInRoom(conn.roomId, gift.senderId, { type: 'gift:opened', giftId, openedAt: gift.openedAt });
      return;
    }

    // DANCE INVITES (scoped to room!)
    if (type === 'dance:invite') {
      const toId = String(msg.toUserId || '');
      const danceType = String(msg.danceType || 'slow') as DanceType;
      const invite: DanceInvite = {
        id: `dinv_${crypto.randomUUID().slice(0, 8)}`,
        fromId: conn.userId,
        fromName: conn.snapshot.username,
        toId,
        danceType,
        createdAt: new Date().toISOString(),
      };
      room.danceInvites.set(invite.id, invite);
      sendToUserInRoom(conn.roomId, toId, { type: 'dance:invited', invite });
      return;
    }

    if (type === 'dance:respond') {
      const inviteId = String(msg.inviteId || '');
      const accept = Boolean(msg.accept);
      const invite = room.danceInvites.get(inviteId);
      if (!invite || invite.toId !== conn.userId) return;
      room.danceInvites.delete(inviteId);

      if (accept) {
        const senderSock = getRoomClients(conn.roomId).find((c) => c.userId === invite.fromId);
        if (senderSock) {
          const now = Date.now();
          senderSock.danceStartedAt = now;
          conn.danceStartedAt = now;
          senderSock.snapshot.emote = 'none';
          conn.snapshot.emote = 'none';
          senderSock.snapshot.danceType = invite.danceType;
          senderSock.snapshot.dancePartnerId = conn.userId;
          senderSock.snapshot.danceLocked = false;
          senderSock.snapshot.movementState = 'dance';
          senderSock.snapshot.lastUpdated = now;
          conn.snapshot.danceType = invite.danceType;
          conn.snapshot.dancePartnerId = senderSock.userId;
          conn.snapshot.danceLocked = false;
          conn.snapshot.movementState = 'dance';
          conn.snapshot.lastUpdated = now;

          const [sx, sy, sz] = senderSock.snapshot.position;
          const spacing = invite.danceType === 'holding_hands' ? 0.98 : 1.15;
          const senderPos: [number, number, number] = [sx, sy, sz];
          const partnerPos: [number, number, number] = [sx + spacing, sy, sz];
          conn.snapshot.position = partnerPos;
          senderSock.snapshot.rotationY = Math.PI / 2;
          conn.snapshot.rotationY = -Math.PI / 2;

          sendToUserInRoom(conn.roomId, senderSock.userId, {
            type: 'dance:start',
            danceType: invite.danceType,
            partnerId: conn.userId,
            partnerName: conn.snapshot.username,
            teleportPosition: senderPos,
            rotationY: Math.PI / 2,
          });
          sendToUserInRoom(conn.roomId, conn.userId, {
            type: 'dance:start',
            danceType: invite.danceType,
            partnerId: senderSock.userId,
            partnerName: senderSock.snapshot.username,
            teleportPosition: partnerPos,
            rotationY: -Math.PI / 2,
          });
          broadcastRoom(conn.roomId, { type: 'player:update', player: senderSock.snapshot });
          broadcastRoom(conn.roomId, { type: 'player:update', player: conn.snapshot });
        }
      } else {
        sendToUserInRoom(conn.roomId, invite.fromId, {
          type: 'dance:declined',
          byName: conn.snapshot.username,
        });
      }
      return;
    }

    if (type === 'dance:lock') {
      const locked = Boolean(msg.locked);
      const partnerId = conn.snapshot.dancePartnerId;
      if (!partnerId || !conn.snapshot.danceType) return;
      const partnerSock = getRoomClients(conn.roomId).find(
        (c) => c.userId === partnerId && c.snapshot.dancePartnerId === conn.userId
      );
      if (!partnerSock) return;

      conn.snapshot.danceLocked = locked;
      partnerSock.snapshot.danceLocked = locked;
      sendToUserInRoom(conn.roomId, conn.userId, {
        type: 'dance:locked',
        locked,
        byName: conn.snapshot.username,
      });
      sendToUserInRoom(conn.roomId, partnerSock.userId, {
        type: 'dance:locked',
        locked,
        byName: conn.snapshot.username,
      });
      broadcastRoom(conn.roomId, { type: 'player:update', player: conn.snapshot });
      broadcastRoom(conn.roomId, { type: 'player:update', player: partnerSock.snapshot });
      return;
    }

    if (type === 'dance:set') {
      const danceType = msg.danceType ? (String(msg.danceType) as DanceType) : null;
      if (!danceType) {
        clearDanceAndNotifyPartner(conn);
      } else {
        conn.snapshot.danceType = danceType;
        conn.snapshot.movementState = 'dance';
        conn.danceStartedAt = Date.now();
      }
      broadcastRoom(conn.roomId, { type: 'player:update', player: conn.snapshot });
      return;
    }

    // CHAT (scoped to room!)
    if (type === 'chat:send') {
      const now = Date.now();
      if (now - conn.lastChatAt < 700) {
        return sendJson(ws, { type: 'error', message: 'Slow down a little before sending another message.' });
      }
      conn.lastChatAt = now;
      const text = cleanText(String(msg.text || ''), 280);
      if (!text) return;
      const channel = msg.channel === 'private' ? 'private' : 'room';
      const recipientId = typeof msg.recipientId === 'string' ? msg.recipientId : undefined;
      const recipient = recipientId ? store.findUserById(recipientId) : undefined;

      const chat: ChatMessage = {
        id: `msg_${crypto.randomUUID().slice(0, 10)}`,
        channel,
        senderId: conn.userId,
        senderName: conn.snapshot.username,
        recipientId: recipient?.id,
        recipientName: recipient?.username,
        text,
        createdAt: new Date().toISOString(),
      };
      if (channel === 'private') {
        if (!recipient) {
          return sendJson(ws, { type: 'error', message: 'Please select a valid player for Private DM.' });
        }
        const recipInRoom = getRoomClients(conn.roomId).some((c) => c.userId === recipient.id);
        if (!recipInRoom) {
          return sendJson(ws, { type: 'error', message: `${recipient.username} is not in this room right now.` });
        }
        room.chatMessages.push(chat);
        if (room.chatMessages.length > 150) room.chatMessages.shift();
        sendToUserInRoom(conn.roomId, conn.userId, { type: 'chat:message', message: chat });
        sendToUserInRoom(conn.roomId, recipient.id, { type: 'chat:message', message: chat });
      } else {
        room.chatMessages.push(chat);
        if (room.chatMessages.length > 150) room.chatMessages.shift();
        broadcastRoom(conn.roomId, { type: 'chat:message', message: chat });
      }
      return;
    }

    // FRIENDS
    if (type === 'friend:request') {
      const targetId = String(msg.targetUserId || '');
      if (!targetId || targetId === conn.userId || !store.findUserById(targetId)) return;
      const existing = store.friendships.find(
        (f) =>
          (f.requesterId === conn.userId && f.receiverId === targetId) ||
          (f.requesterId === targetId && f.receiverId === conn.userId)
      );
      if (!existing) {
        store.friendships.push({
          requesterId: conn.userId,
          receiverId: targetId,
          status: 'pending',
          createdAt: new Date().toISOString(),
        });
      }
      sendToUserInRoom(conn.roomId, conn.userId, { type: 'friends:update', friends: buildFriendsForUser(conn.userId) });
      sendToUserInRoom(conn.roomId, targetId, {
        type: 'friends:update',
        friends: buildFriendsForUser(targetId),
        notifyFrom: conn.snapshot.username,
      });
      return;
    }

    if (type === 'friend:accept') {
      const targetId = String(msg.targetUserId || '');
      const row = store.friendships.find((f) => f.requesterId === targetId && f.receiverId === conn.userId);
      if (row) {
        row.status = 'accepted';
        sendToUserInRoom(conn.roomId, conn.userId, { type: 'friends:update', friends: buildFriendsForUser(conn.userId) });
        sendToUserInRoom(conn.roomId, targetId, { type: 'friends:update', friends: buildFriendsForUser(targetId) });
      }
      return;
    }

    // BLOCK & REPORT
    if (type === 'user:block') {
      const blockedId = String(msg.targetUserId || '');
      if (blockedId && !store.blocks.some((b) => b.blockerId === conn.userId && b.blockedId === blockedId)) {
        store.blocks.push({ blockerId: conn.userId, blockedId });
      }
      sendJson(ws, { type: 'blocks:update', blockedUserIds: getBlockedForUser(conn.userId) });
      return;
    }

    if (type === 'user:report') {
      const reportedId = String(msg.targetUserId || '');
      const reason = cleanText(String(msg.reason || 'Inappropriate behavior'), 200);
      store.reports.push({
        id: `rep_${crypto.randomUUID().slice(0, 8)}`,
        reporterId: conn.userId,
        reportedId,
        reason,
        createdAt: new Date().toISOString(),
      });
      sendJson(ws, { type: 'report:confirmed' });
      return;
    }

    // SHARED ROOM MUSIC
    if (type === 'music:update') {
      if (room.music.hostLocked && room.music.hostId && room.music.hostId !== conn.userId) {
        return sendJson(ws, { type: 'error', message: 'Music playlist is currently host-locked.' });
      }
      if (typeof msg.trackIndex === 'number') {
        room.music.trackIndex = ((msg.trackIndex % MUSIC_TRACKS.length) + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
      }
      if (typeof msg.isPlaying === 'boolean') room.music.isPlaying = msg.isPlaying;
      if (typeof msg.hostLocked === 'boolean' && (room.music.hostId === conn.userId || !room.music.hostId)) {
        room.music.hostLocked = msg.hostLocked;
        room.music.hostId = conn.userId;
      }
      room.music.startedAt = Date.now();
      broadcastRoom(conn.roomId, { type: 'music:sync', music: room.music });
      return;
    }

    // SHARED FIREWORKS
    if (type === 'fireworks:trigger') {
      broadcastRoom(conn.roomId, { type: 'fireworks:burst', by: conn.snapshot.username });
      return;
    }

    // CABIN DOOR LOCK / UNLOCK (synced live across room!)
    if (type === 'cabin:lock') {
      const cabinIndex = Number(msg.cabinIndex);
      if (!Number.isInteger(cabinIndex) || cabinIndex < 0 || cabinIndex > 5) return;
      const locked = Boolean(msg.locked);
      const existing = room.lockedCabins[cabinIndex];
      if (!locked && existing && existing.lockedBy !== conn.userId) {
        return sendJson(ws, { type: 'error', message: `Door is locked by ${existing.lockerName}.` });
      }
      if (locked) {
        room.lockedCabins[cabinIndex] = { lockedBy: conn.userId, lockerName: conn.snapshot.username };
      } else {
        delete room.lockedCabins[cabinIndex];
      }
      broadcastRoom(conn.roomId, {
        type: 'cabin:locked',
        cabinIndex,
        lock: room.lockedCabins[cabinIndex] || null,
      });
    }
  });

  ws.on('close', leaveActive);
  ws.on('error', leaveActive);
});

server.listen(PORT, HOST, () => {
  console.log(`[christmas-server] Listening on http://${HOST}:${PORT} (WS: /ws, mode: in-memory rooms)`);
});

function shutdown() {
  clearInterval(heartbeatTimer);
  clearInterval(cleanupTimer);
  wss.close(() => {
    server.close(() => process.exit(0));
  });
  setTimeout(() => process.exit(0), 3000).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
