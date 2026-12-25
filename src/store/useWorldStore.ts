import { create } from 'zustand';
import {
  DEFAULT_APPEARANCE,
  MUSIC_TRACKS,
  TREE_MILESTONE_COUNT,
  type AvatarAppearance,
  type ChatMessage,
  type DanceInvite,
  type DanceType,
  type EmoteType,
  type FriendRecord,
  type GiftRecord,
  type InteractableTarget,
  type MovementState,
  type MusicState,
  type PlayerSnapshot,
  type TreeOrnament,
  type UserProfile,
  type WorldSettings,
} from '@/shared/types';
import { VILLAGE_ZONES, buildStarterOrnaments } from '@/shared/worldConfig';

export type ActivePanel =
  | null
  | 'profile'
  | 'friends'
  | 'gifts'
  | 'music'
  | 'emotes'
  | 'map'
  | 'settings'
  | 'customize'
  | 'decorate'
  | 'ornament_info'
  | 'player_actions'
  | 'photo';

export interface ToastNotice {
  id: string;
  title: string;
  message?: string;
  tone?: 'info' | 'gold' | 'success' | 'error';
  createdAt: number;
}

interface WorldState {
  // Entry / lifecycle
  entered: boolean;
  enterVillage: () => void;

  // Connection & room
  connectionStatus: 'disconnected' | 'connecting' | 'connected' | 'error';
  roomId: string;
  myPlayerId: string | null;
  profile: UserProfile;
  setConnectionStatus: (s: WorldState['connectionStatus']) => void;
  setRoomId: (roomId: string) => void;
  setMyPlayerId: (id: string | null) => void;
  setProfile: (p: UserProfile) => void;
  updateAppearance: (patch: Partial<AvatarAppearance>) => void;

  // Local player live state (position mirrored at low rate for map/UI; 3D loop reads mutable ref)
  localPos: [number, number, number];
  localRotY: number;
  localMovement: MovementState;
  localEmote: EmoteType;
  localDance: DanceType | null;
  localDancePartnerId: string | null;
  localDanceLocked: boolean;
  danceFollowPose: { position: [number, number, number]; rotationY: number; at: number } | null;
  seatedSeatId: string | null;
  currentZoneId: string;
  onIce: boolean;
  teleportTarget: { position: [number, number, number]; rotationY: number; nonce: number } | null;
  setLocalSpatial: (pos: [number, number, number], rotY: number, movement: MovementState, zoneId: string, onIce: boolean) => void;
  setLocalEmote: (emote: EmoteType) => void;
  setLocalDance: (dance: DanceType | null, partnerId?: string | null, locked?: boolean) => void;
  setLocalDanceLocked: (locked: boolean) => void;
  setDanceFollowPose: (pose: WorldState['danceFollowPose']) => void;
  setSeatedSeatId: (seatId: string | null) => void;
  teleportTo: (position: [number, number, number], rotationY?: number) => void;
  clearTeleport: () => void;

  // Remote multiplayer players
  remotePlayers: Record<string, PlayerSnapshot>;
  setRemotePlayers: (players: PlayerSnapshot[]) => void;
  upsertRemotePlayer: (player: PlayerSnapshot) => void;
  removeRemotePlayer: (id: string) => void;

  // World time (0..24 hours, synced to server)
  worldTimeHours: number;
  serverTimeOffsetHours: number;
  setWorldTimeHours: (h: number) => void;
  setServerTimeOffset: (offset: number) => void;

  // Tree decorations & milestone
  ornaments: TreeOrnament[];
  selectedOrnament: TreeOrnament | null;
  selectedSlotIndex: number | null;
  treeCelebrationActive: boolean;
  treeCelebratedCount: number;
  setOrnaments: (list: TreeOrnament[]) => void;
  upsertOrnament: (o: TreeOrnament) => void;
  removeOrnament: (id: string) => void;
  selectOrnament: (o: TreeOrnament | null) => void;
  setSelectedSlotIndex: (idx: number | null) => void;
  triggerTreeCelebration: () => void;
  stopTreeCelebration: () => void;

  // Gifts
  giftsInbox: GiftRecord[];
  giftsSent: GiftRecord[];
  openingGift: GiftRecord | null;
  setGifts: (inbox: GiftRecord[], sent: GiftRecord[]) => void;
  addGift: (gift: GiftRecord) => void;
  markGiftOpened: (giftId: string, openedAt: string) => void;
  setOpeningGift: (gift: GiftRecord | null) => void;

  // Social
  friends: FriendRecord[];
  blockedUserIds: string[];
  chatMessages: ChatMessage[];
  activeChatChannel: 'room' | 'private';
  chatOpen: boolean;
  privateChatUserId: string | null;
  selectedPlayerId: string | null;
  pendingDanceInvites: DanceInvite[];
  setFriends: (friends: FriendRecord[]) => void;
  setBlockedUserIds: (ids: string[]) => void;
  addChatMessage: (msg: ChatMessage) => void;
  setChatHistory: (msgs: ChatMessage[]) => void;
  setChatOpen: (open: boolean) => void;
  setActiveChatChannel: (ch: 'room' | 'private', userId?: string | null) => void;
  setSelectedPlayerId: (id: string | null) => void;
  addDanceInvite: (invite: DanceInvite) => void;
  removeDanceInvite: (id: string) => void;

  // Music
  music: MusicState;
  setMusic: (patch: Partial<MusicState>) => void;
  activeEmbed: { provider: 'spotify' | 'youtube'; title: string; subtitle: string; embedUrl: string } | null;
  setActiveEmbed: (embed: WorldState['activeEmbed']) => void;

  // Cabin door locks (cabin index -> lock owner info)
  lockedCabins: Record<number, { lockedBy: string; lockerName: string }>;
  setLockedCabins: (map: Record<number, { lockedBy: string; lockerName: string }>) => void;
  setCabinLock: (cabinIndex: number, lock: { lockedBy: string; lockerName: string } | null) => void;

  // Activities
  fireworksBurstNonce: number;
  triggerFireworks: () => void;
  wishingCoinNonce: number;
  triggerWishingCoin: () => void;
  photoCaptureNonce: number;
  requestPhotoCapture: () => void;

  // UI
  activePanel: ActivePanel;
  setActivePanel: (p: ActivePanel) => void;
  interactTarget: InteractableTarget | null;
  setInteractTarget: (t: InteractableTarget | null) => void;
  toasts: ToastNotice[];
  pushToast: (title: string, message?: string, tone?: ToastNotice['tone']) => void;
  dismissToast: (id: string) => void;

  // Settings
  settings: WorldSettings;
  updateSettings: (patch: Partial<WorldSettings>) => void;
}

const DEFAULT_SETTINGS: WorldSettings = {
  graphicsQuality: 'high',
  snowDensity: 'medium',
  permanentNight: true,
  auroraEnabled: true,
  shadowsEnabled: true,
  cinematicDanceCamera: true,
  mobileControls: 'auto',
  timeSpeed: 1,
  musicVolume: 0.38,
  ambientWindVolume: 0.28,
  ambientFireVolume: 0.22,
  ambientBellsVolume: 0.2,
  footstepVolume: 0.32,
};

export const useWorldStore = create<WorldState>((set, get) => ({
  entered: false,
  enterVillage: () => set({ entered: true }),

  connectionStatus: 'disconnected',
  roomId: 'WINTER',
  myPlayerId: null,
  profile: {
    userId: '',
    username: 'Traveler',
    bio: 'Visiting the snowy village.',
    appearance: { ...DEFAULT_APPEARANCE },
    isGuest: true,
    authProvider: 'local',
  },
  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
  setRoomId: (roomId) => set({ roomId: roomId.toUpperCase() }),
  setMyPlayerId: (myPlayerId) => set({ myPlayerId }),
  setProfile: (profile) => set({ profile }),
  updateAppearance: (patch) =>
    set((s) => ({
      profile: {
        ...s.profile,
        appearance: { ...s.profile.appearance, ...patch },
      },
    })),

  localPos: VILLAGE_ZONES[0].spawn,
  localRotY: VILLAGE_ZONES[0].spawnRotationY,
  localMovement: 'idle',
  localEmote: 'none',
  localDance: null,
  localDancePartnerId: null,
  localDanceLocked: false,
  danceFollowPose: null,
  seatedSeatId: null,
  currentZoneId: 'plaza',
  onIce: false,
  teleportTarget: null,
  setLocalSpatial: (localPos, localRotY, localMovement, currentZoneId, onIce) =>
    set({ localPos, localRotY, localMovement, currentZoneId, onIce }),
  setLocalEmote: (localEmote) => set({ localEmote }),
  setLocalDance: (localDance, partnerId = null, locked = false) =>
    set({
      localDance,
      localDancePartnerId: localDance ? partnerId ?? null : null,
      localDanceLocked: localDance ? Boolean(locked) : false,
      danceFollowPose: null,
    }),
  setLocalDanceLocked: (localDanceLocked) => set({ localDanceLocked }),
  setDanceFollowPose: (danceFollowPose) => set({ danceFollowPose }),
  setSeatedSeatId: (seatedSeatId) => set({ seatedSeatId }),
  teleportTo: (position, rotationY = Math.PI) =>
    set({ teleportTarget: { position, rotationY, nonce: Date.now() } }),
  clearTeleport: () => set({ teleportTarget: null }),

  remotePlayers: {},
  setRemotePlayers: (players) => {
    const map: Record<string, PlayerSnapshot> = {};
    for (const p of players) map[p.id] = p;
    set({ remotePlayers: map });
  },
  upsertRemotePlayer: (player) =>
    set((s) => ({
      remotePlayers: { ...s.remotePlayers, [player.id]: player },
    })),
  removeRemotePlayer: (id) =>
    set((s) => {
      const next = { ...s.remotePlayers };
      delete next[id];
      return { remotePlayers: next };
    }),

  // Start at magical 21:30 Christmas Night!
  worldTimeHours: 21.5,
  serverTimeOffsetHours: 0,
  setWorldTimeHours: (worldTimeHours) => set({ worldTimeHours: ((worldTimeHours % 24) + 24) % 24 }),
  setServerTimeOffset: (serverTimeOffsetHours) => set({ serverTimeOffsetHours }),

  // Pre-seed the starter ornaments & hanging gifts immediately so the tree always looks rich on frame 1!
  ornaments: buildStarterOrnaments(),
  selectedOrnament: null,
  selectedSlotIndex: null,
  treeCelebrationActive: false,
  treeCelebratedCount: 0,
  setOrnaments: (ornaments) => set({ ornaments }),
  upsertOrnament: (o) =>
    set((s) => {
      const idx = s.ornaments.findIndex((x) => x.id === o.id || x.slotIndex === o.slotIndex);
      const next = idx >= 0 ? s.ornaments.map((x, i) => (i === idx ? o : x)) : [...s.ornaments, o];
      const hitMilestone = next.length >= TREE_MILESTONE_COUNT && s.ornaments.length < TREE_MILESTONE_COUNT;
      return {
        ornaments: next,
        treeCelebrationActive: hitMilestone ? true : s.treeCelebrationActive,
        treeCelebratedCount: hitMilestone ? s.treeCelebratedCount + 1 : s.treeCelebratedCount,
      };
    }),
  removeOrnament: (id) =>
    set((s) => ({
      ornaments: s.ornaments.filter((x) => x.id !== id),
      selectedOrnament: s.selectedOrnament?.id === id ? null : s.selectedOrnament,
    })),
  selectOrnament: (selectedOrnament) =>
    set({ selectedOrnament, activePanel: selectedOrnament ? 'ornament_info' : null }),
  setSelectedSlotIndex: (selectedSlotIndex) => set({ selectedSlotIndex }),
  triggerTreeCelebration: () =>
    set((s) => ({
      treeCelebrationActive: true,
      treeCelebratedCount: s.treeCelebratedCount + 1,
      fireworksBurstNonce: Date.now(),
    })),
  stopTreeCelebration: () => set({ treeCelebrationActive: false }),

  giftsInbox: [],
  giftsSent: [],
  openingGift: null,
  setGifts: (giftsInbox, giftsSent) => set({ giftsInbox, giftsSent }),
  addGift: (gift) =>
    set((s) => {
      const me = s.profile.userId;
      const isInbox = gift.receiverId === me;
      const isSent = gift.senderId === me;
      return {
        giftsInbox: isInbox
          ? [gift, ...s.giftsInbox.filter((g) => g.id !== gift.id)]
          : s.giftsInbox,
        giftsSent: isSent
          ? [gift, ...s.giftsSent.filter((g) => g.id !== gift.id)]
          : s.giftsSent,
      };
    }),
  markGiftOpened: (giftId, openedAt) =>
    set((s) => ({
      giftsInbox: s.giftsInbox.map((g) =>
        g.id === giftId ? { ...g, status: 'opened', openedAt } : g
      ),
      giftsSent: s.giftsSent.map((g) =>
        g.id === giftId ? { ...g, status: 'opened', openedAt } : g
      ),
    })),
  setOpeningGift: (openingGift) => set({ openingGift }),

  friends: [],
  blockedUserIds: [],
  chatMessages: [],
  activeChatChannel: 'room',
  chatOpen: false,
  privateChatUserId: null,
  selectedPlayerId: null,
  pendingDanceInvites: [],
  setFriends: (friends) => set({ friends }),
  setBlockedUserIds: (blockedUserIds) => set({ blockedUserIds }),
  addChatMessage: (msg) =>
    set((s) => {
      if (s.blockedUserIds.includes(msg.senderId)) return s;
      if (s.chatMessages.some((m) => m.id === msg.id)) return s;
      const next = [...s.chatMessages, msg].slice(-120);
      return { chatMessages: next };
    }),
  setChatHistory: (chatMessages) => set({ chatMessages }),
  setChatOpen: (chatOpen) => set({ chatOpen }),
  setActiveChatChannel: (activeChatChannel, userId = null) =>
    set({ activeChatChannel, privateChatUserId: userId }),
  setSelectedPlayerId: (selectedPlayerId) =>
    set({ selectedPlayerId, activePanel: selectedPlayerId ? 'player_actions' : null }),
  addDanceInvite: (invite) =>
    set((s) => ({
      pendingDanceInvites: [invite, ...s.pendingDanceInvites.filter((i) => i.id !== invite.id)],
    })),
  removeDanceInvite: (id) =>
    set((s) => ({
      pendingDanceInvites: s.pendingDanceInvites.filter((i) => i.id !== id),
    })),

  music: {
    trackIndex: 0,
    isPlaying: false,
    category: 'all',
    startedAt: 0,
    pausedAt: 0,
    hostLocked: false,
    hostId: null,
  },
  setMusic: (patch) =>
    set((s) => {
      const next = { ...s.music, ...patch };
      next.trackIndex = ((next.trackIndex % MUSIC_TRACKS.length) + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
      return { music: next };
    }),
  activeEmbed: null,
  setActiveEmbed: (activeEmbed) => set({ activeEmbed }),

  lockedCabins: {},
  setLockedCabins: (lockedCabins) => set({ lockedCabins }),
  setCabinLock: (cabinIndex, lock) =>
    set((s) => {
      const next = { ...s.lockedCabins };
      if (lock) next[cabinIndex] = lock;
      else delete next[cabinIndex];
      return { lockedCabins: next };
    }),

  fireworksBurstNonce: 0,
  triggerFireworks: () => set({ fireworksBurstNonce: Date.now() }),
  wishingCoinNonce: 0,
  triggerWishingCoin: () => set({ wishingCoinNonce: Date.now() }),
  photoCaptureNonce: 0,
  requestPhotoCapture: () => set({ photoCaptureNonce: Date.now() }),

  activePanel: null,
  setActivePanel: (activePanel) => set({ activePanel }),
  interactTarget: null,
  setInteractTarget: (interactTarget) => set({ interactTarget }),
  toasts: [],
  pushToast: (title, message, tone = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({
      toasts: [...s.toasts.slice(-3), { id, title, message, tone, createdAt: Date.now() }],
    }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 4500);
  },
  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  settings: DEFAULT_SETTINGS,
  updateSettings: (patch) =>
    set((s) => ({ settings: { ...s.settings, ...patch } })),
}));
