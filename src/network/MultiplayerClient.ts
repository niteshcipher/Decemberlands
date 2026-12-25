import type {
  AvatarAppearance,
  DanceType,
  EmoteType,
  GiftType,
  MovementState,
  OrnamentType,
  PlayerSnapshot,
  TreeOrnament,
  UserProfile,
  WrapColor,
} from '@/shared/types';
import { useWorldStore } from '@/store/useWorldStore';
import { audioEngine } from '@/audio/AudioEngine';

const TOKEN_KEY = 'christmas_together_token_v1';

function stripTrailingSlash(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function getApiBase(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return stripTrailingSlash(process.env.NEXT_PUBLIC_API_URL);
  }
  if (typeof window !== 'undefined') {
    const isLocal =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (isLocal) {
      return `${window.location.protocol}//${window.location.hostname}:4001`;
    }
    return window.location.origin;
  }
  return 'http://localhost:4001';
}

function getWsUrl(): string {
  if (process.env.NEXT_PUBLIC_MULTIPLAYER_WS_URL) {
    const clean = stripTrailingSlash(process.env.NEXT_PUBLIC_MULTIPLAYER_WS_URL);
    return clean.endsWith('/ws') ? clean : `${clean}/ws`;
  }
  if (process.env.NEXT_PUBLIC_API_URL) {
    const base = stripTrailingSlash(process.env.NEXT_PUBLIC_API_URL);
    return `${base.replace(/^http/i, 'ws')}/ws`;
  }
  if (typeof window !== 'undefined') {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const isLocal =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (isLocal) {
      return `${proto}//${window.location.hostname}:4001/ws`;
    }
    return `${proto}//${window.location.host}/ws`;
  }
  return 'ws://localhost:4001/ws';
}

class MultiplayerClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private intentionalClose = false;
  private myPlayerId: string | null = null;
  private lastDanceStartAt = 0;

  public connect() {
    if (typeof window === 'undefined') return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.intentionalClose = false;
    useWorldStore.getState().setConnectionStatus('connecting');

    try {
      const ws = new WebSocket(getWsUrl());
      this.ws = ws;

      ws.onopen = () => {
        const savedToken = window.sessionStorage.getItem(TOKEN_KEY);
        const state = useWorldStore.getState();
        ws.send(
          JSON.stringify({
            type: 'join',
            token: savedToken || state.profile.token || undefined,
            roomId: state.roomId || 'WINTER',
            username: state.profile.username,
            appearance: state.profile.appearance,
          })
        );
      };

      ws.onmessage = (ev) => {
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        this.handleMessage(data);
      };

      ws.onerror = () => {
        useWorldStore.getState().setConnectionStatus('error');
      };

      ws.onclose = () => {
        this.ws = null;
        useWorldStore.getState().setConnectionStatus('disconnected');
        if (!this.intentionalClose) {
          if (this.reconnectTimer) window.clearTimeout(this.reconnectTimer);
          this.reconnectTimer = window.setTimeout(() => this.connect(), 3500);
        }
      };
    } catch {
      useWorldStore.getState().setConnectionStatus('error');
    }
  }

  public disconnect() {
    this.intentionalClose = true;
    if (this.reconnectTimer) window.clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.ws = null;
  }

  private send(payload: unknown): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify(payload));
    return true;
  }

  private handleMessage(data: Record<string, unknown>) {
    const store = useWorldStore.getState();
    const type = String(data.type || '');

    switch (type) {
      case 'init': {
        this.myPlayerId = String(data.playerId || '');
        store.setMyPlayerId(this.myPlayerId || null);
        const prof = data.profile as UserProfile;
        if (prof.token) window.sessionStorage.setItem(TOKEN_KEY, prof.token);
        store.setProfile(prof);
        if (typeof data.roomId === 'string') {
          store.setRoomId(data.roomId);
          if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            url.searchParams.set('room', data.roomId);
            window.history.replaceState({}, '', url.toString());
          }
        }
        store.setConnectionStatus('connected');
        store.setRemotePlayers((data.players as PlayerSnapshot[]) || []);
        store.setOrnaments((data.ornaments as TreeOrnament[]) || []);
        store.setGifts((data.giftsInbox as never[]) || [], (data.giftsSent as never[]) || []);
        store.setChatHistory((data.chatHistory as never[]) || []);
        store.setFriends((data.friends as never[]) || []);
        store.setBlockedUserIds((data.blockedUserIds as string[]) || []);
        if (data.lockedCabins) store.setLockedCabins(data.lockedCabins as Record<number, { lockedBy: string; lockerName: string }>);
        if (data.music) store.setMusic(data.music as never);
        break;
      }

      case 'player:join': {
        const p = data.player as PlayerSnapshot;
        if (p.id !== this.myPlayerId) {
          store.upsertRemotePlayer(p);
          store.pushToast(`${p.username} joined the village`, undefined, 'info');
        }
        break;
      }

      case 'player:update': {
        const p = data.player as PlayerSnapshot;
        if (p.id !== this.myPlayerId) {
          store.upsertRemotePlayer(p);
          // Zero-delay safeguard: if partner stopped dancing (skip inside 1200ms pre-accept grace window or while locked!)
          const pastGrace = Date.now() - this.lastDanceStartAt > 1200;
          if (
            pastGrace &&
            store.localDance &&
            !store.localDanceLocked &&
            store.localDancePartnerId === p.userId &&
            (p.movementState !== 'dance' || !p.danceType)
          ) {
            store.setLocalDance(null);
          }
        }
        break;
      }

      case 'player:leave': {
        const leavingId = String(data.id || '');
        const leaving = store.remotePlayers[leavingId];
        if (leaving && store.localDance && store.localDancePartnerId === leaving.userId) {
          store.setLocalDance(null);
        }
        store.removeRemotePlayer(leavingId);
        break;
      }

      case 'ornament:placed': {
        const orn = data.ornament as TreeOrnament;
        store.upsertOrnament(orn);
        audioEngine.playChime('ornament');
        if (data.milestoneReached) {
          store.triggerTreeCelebration();
          audioEngine.playChime('celebrate');
          store.pushToast('Tree Lighting Celebration!', 'The village milestone was reached!', 'gold');
        } else if (orn.creatorId !== store.profile.userId) {
          store.pushToast('Tree Decorated', `${orn.createdBy} hung a new ornament.`, 'gold');
        }
        break;
      }

      case 'ornament:removed': {
        store.removeOrnament(String(data.id || ''));
        break;
      }

      case 'gift:delivered': {
        const g = data.gift as { receiverName: string } & Parameters<typeof store.addGift>[0];
        store.addGift(g);
        audioEngine.playChime('gift');
        store.pushToast('Gift Delivered!', `Sent to ${g.receiverName} and confirmed by server.`, 'success');
        break;
      }

      case 'gift:received': {
        const g = data.gift as { senderName: string } & Parameters<typeof store.addGift>[0];
        store.addGift(g);
        audioEngine.playChime('gift');
        store.pushToast('You Received a Gift!', `${g.senderName} sent you a wrapped present.`, 'gold');
        break;
      }

      case 'gift:opened': {
        store.markGiftOpened(String(data.giftId || ''), String(data.openedAt || ''));
        break;
      }

      case 'chat:message': {
        const chatMsg = data.message as {
          id: string;
          channel: 'room' | 'private';
          senderId: string;
          senderName: string;
          text: string;
        };
        store.addChatMessage(chatMsg as never);
        if (chatMsg.channel === 'private' && chatMsg.senderId !== store.profile.userId) {
          store.pushToast(
            `Private DM · ${chatMsg.senderName}`,
            chatMsg.text.slice(0, 90),
            'gold'
          );
          if (!store.chatOpen) {
            store.setActiveChatChannel('private', chatMsg.senderId);
          }
        }
        break;
      }

      case 'dance:invited': {
        const inv = data.invite as Parameters<typeof store.addDanceInvite>[0];
        store.addDanceInvite(inv);
        const label =
          inv.danceType === 'holding_hands'
            ? 'hold hands & dance!'
            : `a ${inv.danceType} dance!`;
        store.pushToast('Dance Invitation', `${inv.fromName} invited you to ${label}`, 'gold');
        break;
      }

      case 'dance:start': {
        this.lastDanceStartAt = Date.now();
        store.setSeatedSeatId(null);
        store.setLocalEmote('none');
        store.setLocalDance(data.danceType as DanceType, String(data.partnerId || ''), false);
        if (Array.isArray(data.teleportPosition)) {
          store.teleportTo(data.teleportPosition as [number, number, number], Number(data.rotationY || 0));
        }
        const startText =
          data.danceType === 'holding_hands'
            ? `Holding hands & dancing with ${String(data.partnerName || 'partner')}!`
            : `Synced with ${String(data.partnerName || 'partner')}!`;
        store.pushToast('Dancing Together', startText, 'gold');
        break;
      }

      case 'dance:locked': {
        const locked = Boolean(data.locked);
        store.setLocalDanceLocked(locked);
        store.pushToast(
          locked ? 'Locked Together!' : 'Unlocked',
          locked
            ? `${String(data.byName || 'Partner')} locked the dance — move together!`
            : `${String(data.byName || 'Partner')} unlocked movement.`,
          locked ? 'gold' : 'info'
        );
        break;
      }

      case 'dance:follow': {
        if (Array.isArray(data.position)) {
          store.setDanceFollowPose({
            position: data.position as [number, number, number],
            rotationY: Number(data.rotationY || 0),
            at: Date.now(),
          });
        }
        break;
      }

      case 'dance:stop': {
        store.setLocalDance(null);
        store.pushToast('Dance Ended', `${String(data.byName || 'Partner')} let go.`, 'info');
        break;
      }

      case 'dance:declined': {
        store.pushToast('Dance Declined', `${String(data.byName || 'Player')} politely declined.`, 'info');
        break;
      }

      case 'friends:update': {
        store.setFriends((data.friends as never[]) || []);
        if (data.notifyFrom) {
          store.pushToast('Friend Request', `${String(data.notifyFrom)} sent you a friend request!`, 'info');
        }
        break;
      }

      case 'blocks:update': {
        store.setBlockedUserIds((data.blockedUserIds as string[]) || []);
        break;
      }

      case 'report:confirmed': {
        store.pushToast('Report Submitted', 'Thank you for keeping the village welcoming.', 'success');
        break;
      }

      case 'music:sync': {
        const m = data.music as { trackIndex: number; isPlaying: boolean; hostLocked: boolean; hostId: string | null };
        store.setMusic(m);
        audioEngine.setMusicState(m.trackIndex, m.isPlaying, 'sync');
        break;
      }

      case 'fireworks:burst': {
        store.triggerFireworks();
        audioEngine.playChime('celebrate');
        break;
      }

      case 'cabin:locked': {
        const idx = Number(data.cabinIndex);
        const lock = (data.lock as { lockedBy: string; lockerName: string } | null) || null;
        store.setCabinLock(idx, lock);
        break;
      }

      case 'error': {
        store.pushToast('Notice', String(data.message || 'Action rejected by server.'), 'error');
        break;
      }
    }
  }

  // Public multiplayer actions
  public sendPose(
    position: [number, number, number],
    rotationY: number,
    movementState: MovementState,
    isLeading?: boolean
  ) {
    this.send({ type: 'move', position, rotationY, movementState, ...(isLeading ? { isLeading: true } : {}) });
  }

  public sendEmote(emote: EmoteType) {
    this.send({ type: 'emote', emote });
  }

  public sendAppearance(appearance: Partial<AvatarAppearance>) {
    this.send({ type: 'appearance:update', appearance });
  }

  public placeOrnament(payload: {
    slotIndex: number;
    ornamentType: OrnamentType;
    color: string;
    message?: string;
    rotationY?: number;
    scale?: number;
  }): boolean {
    return this.send({ type: 'ornament:place', ...payload });
  }

  public removeOrnament(id: string): boolean {
    return this.send({ type: 'ornament:remove', id });
  }

  public sendGift(payload: {
    receiverId: string;
    giftType: GiftType;
    wrapColor: WrapColor;
    message: string;
    customLabel?: string;
  }): boolean {
    return this.send({ type: 'gift:send', ...payload });
  }

  public openGift(giftId: string): boolean {
    return this.send({ type: 'gift:open', giftId });
  }

  public sendChat(text: string, channel: 'room' | 'private', recipientId?: string): boolean {
    return this.send({ type: 'chat:send', text, channel, recipientId });
  }

  public inviteDance(toUserId: string, danceType: DanceType): boolean {
    return this.send({ type: 'dance:invite', toUserId, danceType });
  }

  public respondDance(inviteId: string, accept: boolean): boolean {
    return this.send({ type: 'dance:respond', inviteId, accept });
  }

  public setDance(danceType: DanceType | null): boolean {
    return this.send({ type: 'dance:set', danceType });
  }

  public setDanceLock(locked: boolean): boolean {
    return this.send({ type: 'dance:lock', locked });
  }

  public sendFriendRequest(targetUserId: string): boolean {
    return this.send({ type: 'friend:request', targetUserId });
  }

  public acceptFriend(targetUserId: string): boolean {
    return this.send({ type: 'friend:accept', targetUserId });
  }

  public blockUser(targetUserId: string): boolean {
    return this.send({ type: 'user:block', targetUserId });
  }

  public reportUser(targetUserId: string, reason: string): boolean {
    return this.send({ type: 'user:report', targetUserId, reason });
  }

  public updateMusic(patch: { trackIndex?: number; isPlaying?: boolean; hostLocked?: boolean }): boolean {
    return this.send({ type: 'music:update', ...patch });
  }

  public triggerFireworks(): boolean {
    return this.send({ type: 'fireworks:trigger' });
  }

  public setCabinLock(cabinIndex: number, locked: boolean): boolean {
    return this.send({ type: 'cabin:lock', cabinIndex, locked });
  }

  // Room-code invite helpers
  public async createRoom(): Promise<string> {
    try {
      const res = await fetch(`${getApiBase()}/api/rooms`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.roomId) {
        return String(data.roomId);
      }
    } catch {
      // Fallback to client-generated code; server will initialize on WS join
    }
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  public joinRoom(code: string, username?: string) {
    const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) || 'WINTER';
    const store = useWorldStore.getState();
    store.setRoomId(clean);
    if (username && username.trim().length >= 2) {
      store.setProfile({ ...store.profile, username: username.trim().slice(0, 22) });
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const savedToken = window.sessionStorage.getItem(TOKEN_KEY);
      const st = useWorldStore.getState();
      this.ws.send(
        JSON.stringify({
          type: 'join',
          token: savedToken || st.profile.token || undefined,
          roomId: clean,
          username: st.profile.username,
          appearance: st.profile.appearance,
        })
      );
    } else {
      this.connect();
    }
  }

  public async searchUsers(q: string): Promise<Array<{ userId: string; username: string; online: boolean }>> {
    try {
      const roomId = useWorldStore.getState().roomId;
      const res = await fetch(`${getApiBase()}/api/users/search?roomId=${encodeURIComponent(roomId)}&q=${encodeURIComponent(q)}`);
      if (!res.ok) return [];
      const data = await res.json();
      return data.users || [];
    } catch {
      return [];
    }
  }

  public async saveProfile(patch: { username?: string; bio?: string; appearance?: Partial<AvatarAppearance> }) {
    const token = window.sessionStorage.getItem(TOKEN_KEY) || useWorldStore.getState().profile.token;
    if (!token) return;
    const res = await fetch(`${getApiBase()}/api/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = await res.json();
      useWorldStore.getState().setProfile({ ...useWorldStore.getState().profile, ...data });
    }
  }
}

export const multiplayerClient = new MultiplayerClient();
