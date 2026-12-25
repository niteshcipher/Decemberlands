'use client';

import { useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Gift,
  Lock,
  MapPin,
  Moon,
  Music2,
  Settings,
  Shirt,
  Smile,
  Sparkles,
  Sun,
  Unlock,
  User,
  Users,
  X,
} from 'lucide-react';
import { VILLAGE_ZONES, getCabinAtPosition } from '@/shared/worldConfig';
import {
  DEFAULT_FEMALE_APPEARANCE,
  DEFAULT_MALE_APPEARANCE,
  type InteractableTarget,
} from '@/shared/types';
import { useWorldStore } from '@/store/useWorldStore';
import { audioEngine } from '@/audio/AudioEngine';
import { multiplayerClient } from '@/network/MultiplayerClient';
import { ActivePanelHost } from './Panels';
import { ChatBox } from './ChatBox';

function formatClock(hours: number): string {
  const h = Math.floor(((hours % 24) + 24) % 24);
  const m = Math.floor((hours - Math.floor(hours)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function HUD({ onInteract }: { onInteract: (t: InteractableTarget) => void }) {
  const entered = useWorldStore((s) => s.entered);
  const enterVillage = useWorldStore((s) => s.enterVillage);
  const activePanel = useWorldStore((s) => s.activePanel);
  const setActivePanel = useWorldStore((s) => s.setActivePanel);
  const currentZoneId = useWorldStore((s) => s.currentZoneId);
  const onIce = useWorldStore((s) => s.onIce);
  const worldTimeHours = useWorldStore((s) => s.worldTimeHours);
  const permanentNight = useWorldStore((s) => s.settings.permanentNight);
  const updateSettings = useWorldStore((s) => s.updateSettings);
  const connectionStatus = useWorldStore((s) => s.connectionStatus);
  const roomId = useWorldStore((s) => s.roomId);
  const profile = useWorldStore((s) => s.profile);
  const localPos = useWorldStore((s) => s.localPos);
  const localDance = useWorldStore((s) => s.localDance);
  const localDancePartnerId = useWorldStore((s) => s.localDancePartnerId);
  const localDanceLocked = useWorldStore((s) => s.localDanceLocked);
  const setLocalDance = useWorldStore((s) => s.setLocalDance);
  const setLocalDanceLocked = useWorldStore((s) => s.setLocalDanceLocked);
  const lockedCabins = useWorldStore((s) => s.lockedCabins);
  const setCabinLock = useWorldStore((s) => s.setCabinLock);
  const interactTarget = useWorldStore((s) => s.interactTarget);
  const remotePlayers = useWorldStore((s) => s.remotePlayers);
  const activeEmbed = useWorldStore((s) => s.activeEmbed);
  const setActiveEmbed = useWorldStore((s) => s.setActiveEmbed);
  const inboxUnread = useWorldStore((s) => s.giftsInbox.filter((g) => g.status === 'delivered').length);

  const pendingInvites = useWorldStore((s) => s.pendingDanceInvites);
  const removeInvite = useWorldStore((s) => s.removeDanceInvite);
  const toasts = useWorldStore((s) => s.toasts);
  const dismissToast = useWorldStore((s) => s.dismissToast);
  const pushToast = useWorldStore((s) => s.pushToast);

  const [nameInput, setNameInput] = useState(profile.username === 'Traveler' ? '' : profile.username);
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  const copyInviteLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${roomId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      pushToast('Invite Link Copied', `Share code ${roomId} or paste the link for friends!`, 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast('Room Code', `Share code: ${roomId}`, 'info');
    }
  };

  const launchIntoRoom = async (mode: 'public' | 'host' | 'join') => {
    audioEngine.unlock();
    // Only start the default village song if no other song is already playing
    if (!audioEngine.isAnyMusicPlaying() && !useWorldStore.getState().music.isPlaying) {
      audioEngine.setMusicState(0, true, 'user');
      useWorldStore.getState().setMusic({ isPlaying: true, trackIndex: 0 });
    }
    const chosenName = nameInput.trim() || profile.username || 'Player';
    let targetCode = roomId || 'WINTER';
    if (mode === 'host') {
      targetCode = await multiplayerClient.createRoom();
    } else if (mode === 'join' && joinCode.trim()) {
      targetCode = joinCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    }
    multiplayerClient.joinRoom(targetCode, chosenName);
    enterVillage();
    if (mode === 'host') {
      pushToast('Room Created!', `Invite code: ${targetCode} — click Copy in top-left to share.`, 'gold');
    }
  };

  const zoneName = VILLAGE_ZONES.find((z) => z.id === currentZoneId)?.name || 'Central Plaza';
  const onlineCount = Math.max(connectionStatus === 'connected' ? 1 : 0, Object.keys(remotePlayers).length);
  const activeCabin = entered ? getCabinAtPosition(localPos[0], localPos[2]) : null;
  const activeCabinLock = activeCabin ? lockedCabins[activeCabin.index] : undefined;
  const canToggleLock =
    Boolean(activeCabin) &&
    (!activeCabinLock || activeCabinLock.lockedBy === profile.userId || activeCabinLock.lockedBy === 'local-me');

  /* ---- Full-bleed Magical Entry Screen over Live 3D Village ---- */
  if (!entered) {
    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-between px-6 py-10 text-center">
        <div />

        <div className="flex flex-col items-center">
          <h1
            className="text-4xl font-semibold tracking-tight text-white drop-shadow-[0_4px_28px_rgba(255,200,110,0.45)] sm:text-6xl"
            style={{ fontFamily: 'Georgia, Cambria, serif' }}
          >
            Christmas Together
          </h1>
          <p className="mt-2.5 max-w-md text-sm text-slate-200/90 drop-shadow">
            Host a private room with an invite code or join friends in the snowy village. Decorate the giant tree, sit by the café, skate on the lake, and dance together.
          </p>

          {/* Compact translucent join controls floating directly over live 3D scene */}
          <div className="pointer-events-auto mt-6 w-full max-w-md space-y-2.5 rounded-2xl border border-white/15 bg-slate-950/50 p-3.5 backdrop-blur-xl">
            <div className="flex gap-2">
              <input
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={22}
                placeholder="Your display name..."
                className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none placeholder:text-slate-400 focus:border-amber-300/60"
              />
              <div className="flex overflow-hidden rounded-xl border border-white/15 bg-black/35 text-xs">
                <button
                  onClick={() => {
                    useWorldStore.getState().updateAppearance(DEFAULT_MALE_APPEARANCE);
                    multiplayerClient.sendAppearance(DEFAULT_MALE_APPEARANCE);
                  }}
                  className={`px-3 py-2 font-medium transition ${profile.appearance.bodyType === 'male'
                    ? 'bg-sky-500/35 text-sky-100'
                    : 'text-slate-300 hover:bg-white/10'
                    }`}
                >
                  Male
                </button>
                <button
                  onClick={() => {
                    useWorldStore.getState().updateAppearance(DEFAULT_FEMALE_APPEARANCE);
                    multiplayerClient.sendAppearance(DEFAULT_FEMALE_APPEARANCE);
                  }}
                  className={`px-3 py-2 font-medium transition ${profile.appearance.bodyType === 'female'
                    ? 'bg-rose-500/35 text-rose-100'
                    : 'text-slate-300 hover:bg-white/10'
                    }`}
                >
                  Female
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => launchIntoRoom('public')}
                className="flex-1 rounded-xl border border-amber-200/60 bg-gradient-to-r from-amber-500/90 to-rose-600/90 px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:brightness-110"
              >
                Enter Village ({roomId})
              </button>
              <button
                onClick={() => launchIntoRoom('host')}
                className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-amber-100 transition hover:bg-white/20"
              >
                Host New Room
              </button>
            </div>

            <div className="flex gap-2">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={10}
                placeholder="Enter invite code (e.g. K7M4PX)"
                className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs tracking-wider text-white uppercase outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:border-amber-300/60"
              />
              <button
                onClick={() => launchIntoRoom('join')}
                disabled={!joinCode.trim()}
                className="rounded-xl bg-emerald-500/30 px-4 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/45 disabled:opacity-40"
              >
                Join Code
              </button>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-slate-200/75 drop-shadow">
          WASD Move · Mouse Drag Orbit · Shift Run · Space Jump · E Sit / Interact · F Throw Snowball
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: typeof activePanel; icon: React.ReactNode; label: string; badge?: number }> = [
    { id: 'decorate', icon: <Sparkles className="h-4 w-4" />, label: 'Tree' },
    { id: 'gifts', icon: <Gift className="h-4 w-4" />, label: 'Gifts', badge: inboxUnread },
    { id: 'emotes', icon: <Smile className="h-4 w-4" />, label: 'Emotes' },
    { id: 'music', icon: <Music2 className="h-4 w-4" />, label: 'Music' },
    { id: 'friends', icon: <Users className="h-4 w-4" />, label: 'Friends' },
    { id: 'map', icon: <MapPin className="h-4 w-4" />, label: 'Map' },
    { id: 'customize', icon: <Shirt className="h-4 w-4" />, label: 'Look' },
    { id: 'photo', icon: <Camera className="h-4 w-4" />, label: 'Photo' },
    { id: 'profile', icon: <User className="h-4 w-4" />, label: 'Profile' },
    { id: 'settings', icon: <Settings className="h-4 w-4" />, label: 'Settings' },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-30">
      {/* Top-Left Subtle Zone & Time Chip */}
      <div className="pointer-events-auto fixed top-3 left-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/60 px-3.5 py-1.5 text-xs text-white backdrop-blur-md">
          <span
            className={`h-2 w-2 rounded-full ${connectionStatus === 'connected'
              ? 'bg-emerald-400'
              : connectionStatus === 'connecting'
                ? 'animate-pulse bg-amber-400'
                : 'bg-rose-400'
              }`}
            title={`Multiplayer: ${connectionStatus}`}
          />
          <span className="font-medium text-amber-100">{zoneName}</span>
          {onIce && <span className="rounded bg-sky-400/20 px-1.5 py-0.5 text-[10px] text-sky-200">Skating</span>}
          <span className="text-slate-400">·</span>
          <span className="text-slate-300">{onlineCount} online</span>
        </div>

        <button
          onClick={copyInviteLink}
          className="flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-slate-950/65 px-3 py-1.5 text-xs text-amber-100 backdrop-blur-md transition hover:bg-amber-400/20"
          title="Copy shareable room invite link"
        >
          <span className="font-mono font-semibold tracking-wider">{roomId}</span>
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5 text-amber-200" />}
        </button>

        <button
          onClick={() => updateSettings({ permanentNight: !permanentNight })}
          className="flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/60 px-3 py-1.5 text-xs text-slate-200 backdrop-blur-md transition hover:bg-white/15"
          title="Toggle Permanent Christmas Night vs 24h Day/Night Cycle"
        >
          {permanentNight ? <Moon className="h-3.5 w-3.5 text-amber-200" /> : <Sun className="h-3.5 w-3.5 text-amber-300" />}
          <span>{formatClock(worldTimeHours)}</span>
        </button>
      </div>

      {/* Top-Right Minimal Icon Dock */}
      <div className="pointer-events-auto fixed top-3 right-3 flex max-w-[calc(100vw-24px)] flex-wrap justify-end gap-1 rounded-2xl border border-white/15 bg-slate-950/55 p-1.5 backdrop-blur-md">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActivePanel(activePanel === item.id ? null : item.id)}
            title={item.label}
            className={`relative flex h-8 w-8 items-center justify-center rounded-xl transition ${activePanel === item.id
              ? 'bg-amber-400/30 text-amber-100'
              : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
          >
            {item.icon}
            {item.badge && item.badge > 0 ? (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                {item.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* Top-Center Floating Status Pills (stacked cleanly so cabin lock, dance controls & invites never overlap) */}
      {(activeCabin || pendingInvites.length > 0 || localDance) && (
        <div className="pointer-events-none fixed top-16 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
          {/* Active Dance Lock & Stop Pill */}
          {localDance && (
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-rose-300/40 bg-slate-950/75 px-3.5 py-1.5 text-xs text-rose-50 shadow-xl backdrop-blur-xl">
              <span>
                {localDance === 'holding_hands'
                  ? 'Holding Hands & Dancing'
                  : `Dancing (${localDance})`}
              </span>
              {localDancePartnerId && (
                <button
                  onClick={() => {
                    const next = !localDanceLocked;
                    setLocalDanceLocked(next);
                    multiplayerClient.setDanceLock(next);
                  }}
                  title="Lock together so moving carries your partner along while dancing"
                  className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                    localDanceLocked
                      ? 'bg-emerald-500/35 text-emerald-100 ring-1 ring-emerald-300/50 hover:bg-emerald-500/50'
                      : 'bg-amber-400/25 text-amber-100 hover:bg-amber-400/40'
                  }`}
                >
                  {localDanceLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                  {localDanceLocked ? 'Locked' : 'Lock'}
                </button>
              )}
              <button
                onClick={() => {
                  setLocalDance(null);
                  multiplayerClient.setDance(null);
                }}
                className="rounded-full bg-rose-500/30 px-2.5 py-0.5 text-[11px] font-medium text-rose-100 transition hover:bg-rose-500/45"
              >
                {localDance === 'holding_hands' ? 'Let Go' : 'Stop'}
              </button>
            </div>
          )}

          {/* Cabin Door Lock / Unlock Pill (appears automatically after entering any cabin!) */}
          {activeCabin && (
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-amber-300/35 bg-slate-950/75 px-3.5 py-1.5 text-xs text-white shadow-xl backdrop-blur-xl">
              <span className="text-amber-100">{activeCabin.label}</span>
              {activeCabinLock ? (
                <button
                  disabled={!canToggleLock}
                  onClick={() => {
                    const sent = multiplayerClient.setCabinLock(activeCabin.index, false);
                    if (!sent) setCabinLock(activeCabin.index, null);
                    audioEngine.playChime('wish');
                    pushToast('Door Unlocked', `${activeCabin.label} door swung open.`, 'info');
                  }}
                  className="flex items-center gap-1 rounded-full bg-rose-500/30 px-2.5 py-1 font-medium text-rose-100 transition hover:bg-rose-500/45 disabled:opacity-50"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  {canToggleLock ? 'Unlock Door' : `Locked by ${activeCabinLock.lockerName}`}
                </button>
              ) : (
                <button
                  onClick={() => {
                    const sent = multiplayerClient.setCabinLock(activeCabin.index, true);
                    if (!sent) {
                      setCabinLock(activeCabin.index, {
                        lockedBy: profile.userId || 'local-me',
                        lockerName: profile.username || 'You',
                      });
                    }
                    audioEngine.playChime('ornament');
                    pushToast('Door Locked', `${activeCabin.label} door closed for privacy.`, 'gold');
                  }}
                  className="flex items-center gap-1 rounded-full bg-amber-400/25 px-2.5 py-1 font-medium text-amber-100 transition hover:bg-amber-400/40"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Lock Door
                </button>
              )}
            </div>
          )}

          {/* Dance Invitations Banner */}
          {pendingInvites.length > 0 && (
            <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-amber-300/40 bg-slate-950/85 px-4 py-2.5 text-xs text-white shadow-xl backdrop-blur-xl">
              <span>
                <strong className="text-amber-200">{pendingInvites[0].fromName}</strong> invited you to{' '}
                {pendingInvites[0].danceType === 'holding_hands'
                  ? 'hold hands & dance!'
                  : `a ${pendingInvites[0].danceType} dance!`}
              </span>
              <button
                onClick={() => {
                  multiplayerClient.respondDance(pendingInvites[0].id, true);
                  removeInvite(pendingInvites[0].id);
                }}
                className="rounded-lg bg-emerald-500/30 px-2.5 py-1 font-medium text-emerald-100 hover:bg-emerald-500/45"
              >
                Accept
              </button>
              <button
                onClick={() => {
                  multiplayerClient.respondDance(pendingInvites[0].id, false);
                  removeInvite(pendingInvites[0].id);
                }}
                className="rounded-lg bg-white/10 px-2.5 py-1 text-slate-300 hover:bg-white/20"
              >
                Decline
              </button>
            </div>
          )}
        </div>
      )}

      {/* Contextual Interact Prompt */}
      {interactTarget && !activePanel && (
        <button
          onClick={() => onInteract(interactTarget)}
          className="pointer-events-auto fixed bottom-8 left-1/2 hidden -translate-x-1/2 items-center gap-2.5 rounded-full border border-amber-300/45 bg-slate-950/75 px-5 py-2.5 text-xs text-white shadow-xl backdrop-blur-md transition hover:scale-105 hover:bg-slate-900/90 sm:flex"
        >
          <kbd className="rounded bg-amber-400/25 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-200">E</kbd>
          <span className="font-medium">{interactTarget.label}</span>
          {interactTarget.sublabel && <span className="text-slate-400">· {interactTarget.sublabel}</span>}
        </button>
      )}

      {/* Redesigned Modern Game Chat Box (Desktop & Mobile) */}
      <ChatBox />

      {/* Persistent Official Spotify / YouTube Mini-Player (keeps playing while exploring!) */}
      {activeEmbed && (
        <div className="pointer-events-auto fixed right-3 bottom-16 z-30 w-[300px] overflow-hidden rounded-2xl border border-emerald-400/35 bg-slate-950/90 shadow-2xl backdrop-blur-xl sm:w-[320px]">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px]">
            <div className="flex min-w-0 items-center gap-1.5">
              <Music2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              <span className="truncate font-medium text-white">{activeEmbed.title}</span>
              <span className="shrink-0 text-[10px] text-slate-400">· {activeEmbed.provider === 'spotify' ? 'Spotify' : 'YouTube'}</span>
            </div>
            <button
              onClick={() => setActiveEmbed(null)}
              className="ml-2 rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
              title="Close player"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <iframe
            key={activeEmbed.embedUrl}
            src={activeEmbed.embedUrl}
            width="100%"
            height={activeEmbed.provider === 'spotify' ? 80 : 180}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="block border-0"
            title={activeEmbed.title}
          />
        </div>
      )}

      {/* Toast Stack */}
      <div
        className={`pointer-events-none fixed right-3 flex flex-col items-end gap-2 transition-all ${
          activeEmbed
            ? activeEmbed.provider === 'youtube'
              ? 'bottom-[252px]'
              : 'bottom-[156px]'
            : 'bottom-4'
        }`}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            onClick={() => dismissToast(t.id)}
            className={`pointer-events-auto max-w-xs cursor-pointer rounded-xl border px-3.5 py-2 text-xs shadow-lg backdrop-blur-md ${t.tone === 'gold'
              ? 'border-amber-300/45 bg-amber-950/80 text-amber-50'
              : t.tone === 'success'
                ? 'border-emerald-400/40 bg-emerald-950/80 text-emerald-50'
                : t.tone === 'error'
                  ? 'border-rose-400/45 bg-rose-950/85 text-rose-50'
                  : 'border-white/20 bg-slate-950/80 text-slate-100'
              }`}
          >
            <div className="font-semibold">{t.title}</div>
            {t.message && <div className="mt-0.5 text-[11px] opacity-85">{t.message}</div>}
          </div>
        ))}
      </div>

      {/* Active Menu Panel */}
      <ActivePanelHost />
    </div>
  );
}
