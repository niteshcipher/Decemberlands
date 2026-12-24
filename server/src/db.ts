import crypto from 'node:crypto';
import type {
  AvatarAppearance,
  ChatMessage,
  DanceInvite,
  GiftRecord,
  MusicState,
  TreeOrnament,
} from '../../src/shared/types';
import { DEFAULT_APPEARANCE } from '../../src/shared/types';
import { buildStarterOrnaments } from '../../src/shared/worldConfig';

export interface SessionUser {
  id: string;
  username: string;
  bio: string;
  appearance: AvatarAppearance;
  isGuest: boolean;
  createdAt: string;
}

export interface StoredFriendship {
  requesterId: string;
  receiverId: string;
  status: 'pending' | 'accepted';
  createdAt: string;
}

export interface StoredBlock {
  blockerId: string;
  blockedId: string;
}

export interface StoredReport {
  id: string;
  reporterId: string;
  reportedId: string;
  reason: string;
  createdAt: string;
}

export interface RoomState {
  code: string;
  createdAt: string;
  ornaments: TreeOrnament[];
  gifts: GiftRecord[];
  chatMessages: ChatMessage[];
  danceInvites: Map<string, DanceInvite>;
  lockedCabins: Record<number, { lockedBy: string; lockerName: string }>;
  music: MusicState;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(length = 6): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += CODE_CHARS[crypto.randomInt(0, CODE_CHARS.length)];
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) || 'WINTER';
}

/** Pure in-memory room & session store (zero database / zero disk writes). */
export class MemoryStore {
  public users = new Map<string, SessionUser>();
  public rooms = new Map<string, RoomState>();
  public friendships: StoredFriendship[] = [];
  public blocks: StoredBlock[] = [];
  public reports: StoredReport[] = [];

  public createRoom(preferredCode?: string): RoomState {
    let code = preferredCode ? normalizeRoomCode(preferredCode) : generateRoomCode(6);
    while (!preferredCode && this.rooms.has(code)) {
      code = generateRoomCode(6);
    }
    const existing = this.rooms.get(code);
    if (existing) return existing;

    const room: RoomState = {
      code,
      createdAt: new Date().toISOString(),
      ornaments: buildStarterOrnaments(),
      gifts: [],
      chatMessages: [
        {
          id: `welcome-${code}`,
          channel: 'room',
          senderId: 'system-village',
          senderName: 'Christmas Village',
          text: `Welcome to room ${code}! Share the invite code or link so friends can join you here.`,
          createdAt: new Date().toISOString(),
        },
      ],
      danceInvites: new Map(),
      lockedCabins: {},
      music: {
        trackIndex: 0,
        isPlaying: false,
        category: 'all',
        startedAt: Date.now(),
        pausedAt: 0,
        hostLocked: false,
        hostId: null,
      },
    };
    this.rooms.set(code, room);
    return room;
  }

  public getOrCreateRoom(code: string): RoomState {
    const clean = normalizeRoomCode(code);
    return this.rooms.get(clean) || this.createRoom(clean);
  }

  public findUserById(id: string): SessionUser | undefined {
    return this.users.get(id);
  }

  public createSessionUser(username: string, appearance?: Partial<AvatarAppearance>): SessionUser {
    const clean = username.trim().slice(0, 22) || `Player${crypto.randomInt(100, 999)}`;
    const user: SessionUser = {
      id: `usr_${crypto.randomUUID().slice(0, 12)}`,
      username: clean,
      bio: 'Celebrating Christmas together!',
      appearance: { ...DEFAULT_APPEARANCE, ...(appearance || {}) },
      isGuest: true,
      createdAt: new Date().toISOString(),
    };
    this.users.set(user.id, user);
    return user;
  }

  public sanitizePublicUser(user: SessionUser) {
    return {
      userId: user.id,
      username: user.username,
      bio: user.bio,
      appearance: user.appearance,
      isGuest: user.isGuest,
    };
  }
}
