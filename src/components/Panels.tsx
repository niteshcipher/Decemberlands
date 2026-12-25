'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import {
  X,
  Sparkles,
  Gift,
  Users,
  Music2,
  Smile,
  MapPin,
  Settings,
  User,
  Shirt,
  Camera,
  Play,   
  Pause,
  SkipBack,
  SkipForward,
  Lock,
  Unlock,
  Search,
  Check,
  ShieldAlert,
  Ban,
  MessageCircle,
  Trash2,
  Heart,
  Shuffle,
  ExternalLink,
} from 'lucide-react';
import {
  AVATAR_PRESETS,
  DANCE_STYLES,
  DEFAULT_FEMALE_APPEARANCE,
  DEFAULT_MALE_APPEARANCE,
  GIFT_CATALOG,
  MUSIC_TRACKS,
  ORNAMENT_CATALOG,
  TREE_MILESTONE_COUNT,
  WRAP_COLORS,
  type DanceType,
  type EmoteType,
  type GiftType,
  type HairStyle,
  type HatStyle,
  type OrnamentType,
  type WrapColor,
} from '@/shared/types';
import { TREE_ORNAMENT_SLOTS, VILLAGE_ZONES, computeTreeSlot } from '@/shared/worldConfig';
import { useWorldStore } from '@/store/useWorldStore';
import { multiplayerClient } from '@/network/MultiplayerClient';
import { audioEngine } from '@/audio/AudioEngine';

const GiftPreviewCanvas = dynamic(
  () => import('./GiftPreviewCanvas').then((m) => m.GiftPreviewCanvas),
  { ssr: false }
);
const AvatarPreviewCanvas = dynamic(
  () => import('./AvatarPreviewCanvas').then((m) => m.AvatarPreviewCanvas),
  { ssr: false }
);

function PanelShell({
  title,
  icon,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4 sm:items-start sm:justify-end sm:pt-16">
      <div
        className={`flex max-h-[82vh] w-full flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/78 text-slate-100 shadow-2xl backdrop-blur-xl ${wide ? 'sm:w-[440px]' : 'sm:w-[370px]'
          }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-wide text-amber-100">
            {icon}
            {title}
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1 text-slate-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}

/* ==================== 1. TREE DECORATE ==================== */
function DecoratePanel({ onClose }: { onClose: () => void }) {
  const ornaments = useWorldStore((s) => s.ornaments);
  const selectedSlotIndex = useWorldStore((s) => s.selectedSlotIndex);
  const setSelectedSlotIndex = useWorldStore((s) => s.setSelectedSlotIndex);
  const connectionStatus = useWorldStore((s) => s.connectionStatus);
  const pushToast = useWorldStore((s) => s.pushToast);
  const triggerCelebration = useWorldStore((s) => s.triggerTreeCelebration);
  const stopCelebration = useWorldStore((s) => s.stopTreeCelebration);
  const celebrateActive = useWorldStore((s) => s.treeCelebrationActive);

  const [category, setCategory] = useState<'hanging_gift' | 'ornament'>('hanging_gift');
  const [type, setType] = useState<OrnamentType>('hanging_gift');
  const [color, setColor] = useState('#c61f30');
  const [message, setMessage] = useState('');
  const [rotationY, setRotationY] = useState(0);
  const [scale, setScale] = useState(1.05);

  const occupied = new Set(ornaments.map((o) => o.slotIndex));
  let nextFreeSlot = TREE_ORNAMENT_SLOTS.find((s) => !occupied.has(s.index))?.index ?? 0;
  while (occupied.has(nextFreeSlot)) nextFreeSlot++;
  const activeSlot =
    selectedSlotIndex !== null && !occupied.has(selectedSlotIndex)
      ? selectedSlotIndex
      : nextFreeSlot;

  const filteredItems = ORNAMENT_CATALOG.filter((item) => item.category === category);

  const upsertOrnament = useWorldStore((s) => s.upsertOrnament);
  const profile = useWorldStore((s) => s.profile);

  const handlePlace = () => {
    const slot = computeTreeSlot(activeSlot);

    const sentToServer = multiplayerClient.placeOrnament({
      slotIndex: activeSlot,
      ornamentType: type,
      color,
      message: message.trim() || undefined,
      rotationY,
      scale,
    });

    if (!sentToServer) {
      // Immediate local placement so decorating ALWAYS works visibly even without backend running
      upsertOrnament({
        id: `local-orn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        slotIndex: activeSlot,
        type,
        color,
        position: slot.position,
        rotationY,
        scale,
        createdBy: profile.username || 'You',
        creatorId: profile.userId || 'local-player',
        message: message.trim() || undefined,
        createdAt: new Date().toISOString(),
      });
      audioEngine.playChime('ornament');
    }

    setMessage('');
    setSelectedSlotIndex(null);
    pushToast(
      category === 'hanging_gift' ? 'Gift Hung on Tree!' : 'Ornament Placed!',
      sentToServer
        ? 'Synced live for everyone in the room!'
        : 'Added to your tree! (Start multiplayer server to share with friends)',
      'success'
    );
  };

  const progress = Math.min(100, Math.round((ornaments.length / TREE_MILESTONE_COUNT) * 100));

  return (
    <PanelShell title="Decorate & Hang Gifts" icon={<Sparkles className="h-4 w-4 text-amber-300" />} onClose={onClose} wide>
      <div className="mb-3 rounded-xl border border-amber-300/25 bg-amber-500/10 p-3">
        <div className="flex items-center justify-between text-xs text-amber-100">
          <span>Lighting Milestone</span>
          <span className="font-semibold">{ornaments.length} / {TREE_MILESTONE_COUNT}</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-rose-400 transition-all" style={{ width: `${progress}%` }} />
        </div>
        <button
          onClick={() => {
            if (celebrateActive) {
              stopCelebration();
            } else {
              triggerCelebration();
              multiplayerClient.triggerFireworks();
              audioEngine.playChime('celebrate');
            }
          }}
          className="mt-2.5 w-full rounded-lg bg-gradient-to-r from-amber-400/30 to-rose-500/30 py-1.5 text-xs font-semibold text-amber-100 transition hover:brightness-125"
        >
          {celebrateActive ? 'Stop Tree Light Show' : 'Trigger Sparkle Light Show & Fireworks'}
        </button>
      </div>

      {/* Tabs: Hanging Gifts vs Ornaments */}
      <div className="mb-2.5 grid grid-cols-2 gap-1 rounded-xl bg-white/5 p-1 text-xs">
        <button
          onClick={() => {
            setCategory('hanging_gift');
            setType('hanging_gift');
            setColor('#c61f30');
          }}
          className={`rounded-lg py-1.5 font-medium transition ${category === 'hanging_gift' ? 'bg-rose-500/30 text-rose-100' : 'text-slate-300 hover:text-white'
            }`}
        >
          Hanging Gifts (4)
        </button>
        <button
          onClick={() => {
            setCategory('ornament');
            setType('gold_ball');
            setColor('#e9b949');
          }}
          className={`rounded-lg py-1.5 font-medium transition ${category === 'ornament' ? 'bg-amber-400/25 text-amber-100' : 'text-slate-300 hover:text-white'
            }`}
        >
          Ornaments (10)
        </button>
      </div>

      <p className="mb-2 text-[11px] text-slate-300">
        Click any glowing blue branch marker or keep hanging unlimited gifts (next: Slot #{activeSlot + 1}).
      </p>

      <div className="grid grid-cols-2 gap-1.5">
        {filteredItems.map((item) => (
          <button
            key={item.type}
            onClick={() => {
              setType(item.type);
              setColor(item.defaultColor);
            }}
            className={`rounded-xl border px-2.5 py-2 text-left text-xs transition ${type === item.type
              ? 'border-amber-300/70 bg-amber-400/20 text-white'
              : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
          >
            <div className="font-medium">{item.label}</div>
            <div className="mt-0.5 line-clamp-1 text-[10px] text-slate-400">{item.description}</div>
          </button>
        ))}
      </div>

      <div className="mt-3 space-y-2.5">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="text-slate-300">Color</span>
          <div className="flex items-center gap-1.5">
            {['#c61f30', '#e9b949', '#d7e2ec', '#1f6b3e', '#4aa8e8', '#e888a6'].map((hex) => (
              <button
                key={hex}
                onClick={() => setColor(hex)}
                className={`h-6 w-6 rounded-full border-2 transition ${color === hex ? 'scale-110 border-white' : 'border-transparent'}`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs text-slate-300">
            Rotation ({Math.round((rotationY * 180) / Math.PI)}°)
            <input
              type="range"
              min={0}
              max={6.28}
              step={0.1}
              value={rotationY}
              onChange={(e) => setRotationY(Number(e.target.value))}
              className="mt-1 w-full accent-amber-300"
            />
          </label>
          <label className="block text-xs text-slate-300">
            Size ({scale.toFixed(2)}×)
            <input
              type="range"
              min={0.8}
              max={1.4}
              step={0.05}
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className="mt-1 w-full accent-amber-300"
            />
          </label>
        </div>

        <label className="block text-xs text-slate-300">
          {category === 'hanging_gift' ? 'Gift Note / Tag (optional)' : 'Wish / Dedication Message (optional)'}
          <input
            type="text"
            maxLength={120}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={category === 'hanging_gift' ? 'A tiny surprise for everyone...' : 'Wishing everyone a warm Christmas...'}
            className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-amber-300/60"
          />
        </label>

        <button
          onClick={handlePlace}
          className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:brightness-110"
        >
          {category === 'hanging_gift' ? 'Hang Gift on Tree' : 'Hang Ornament on Tree'}
        </button>
        <div className="text-center text-[10px] text-slate-400">
          {connectionStatus === 'connected'
            ? 'Synced live with everyone in your room'
            : 'Local preview active — start server (pnpm run server) for live multiplayer'}
        </div>
      </div>
    </PanelShell>
  );
}

/* ==================== 2. ORNAMENT INSPECTOR ==================== */
function OrnamentInfoPanel({ onClose }: { onClose: () => void }) {
  const o = useWorldStore((s) => s.selectedOrnament);
  const myId = useWorldStore((s) => s.profile.userId);
  const removeLocal = useWorldStore((s) => s.removeOrnament);
  if (!o) return null;
  const isOwner = o.creatorId === myId || o.creatorId === 'local-player';

  return (
    <PanelShell title="Tree Ornament" icon={<Sparkles className="h-4 w-4 text-amber-300" />} onClose={onClose}>
      <div className="space-y-3 text-xs">
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
          <div className="h-9 w-9 shrink-0 rounded-full border border-white/30" style={{ backgroundColor: o.color }} />
          <div>
            <div className="font-semibold text-amber-100">
              {ORNAMENT_CATALOG.find((c) => c.type === o.type)?.label || o.type}
            </div>
            <div className="text-[11px] text-slate-400">Hung by {o.createdBy}</div>
          </div>
        </div>
        {o.message && (
          <div className="rounded-xl border border-amber-300/15 bg-amber-500/10 p-3 italic text-amber-50">
            &ldquo;{o.message}&rdquo;
          </div>
        )}
        <div className="text-[11px] text-slate-400">
          Placed {new Date(o.createdAt).toLocaleString()}
        </div>
        {isOwner && (
          <button
            onClick={() => {
              const sent = multiplayerClient.removeOrnament(o.id);
              if (!sent) removeLocal(o.id);
              onClose();
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/20 py-2 text-xs font-medium text-rose-100 hover:bg-rose-500/30"
          >
            <Trash2 className="h-3.5 w-3.5" /> Remove My Ornament
          </button>
        )}
      </div>
    </PanelShell>
  );
}

/* ==================== 3. GIFTS ==================== */
function GiftsPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<'send' | 'inbox' | 'sent'>('send');
  const [giftType, setGiftType] = useState<GiftType>('snow_globe');
  const [wrapColor, setWrapColor] = useState<WrapColor>('crimson');
  const [message, setMessage] = useState('');
  const [customLabel, setCustomLabel] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Array<{ userId: string; username: string; online: boolean }>>([]);
  const [receiver, setReceiver] = useState<{ userId: string; username: string } | null>(null);

  const inbox = useWorldStore((s) => s.giftsInbox);
  const sent = useWorldStore((s) => s.giftsSent);
  const openingGift = useWorldStore((s) => s.openingGift);
  const setOpeningGift = useWorldStore((s) => s.setOpeningGift);
  const myId = useWorldStore((s) => s.profile.userId);
  const pushToast = useWorldStore((s) => s.pushToast);
  const status = useWorldStore((s) => s.connectionStatus);

  useEffect(() => {
    const t = setTimeout(async () => {
      const users = await multiplayerClient.searchUsers(query);
      setResults(users.filter((u) => u.userId !== myId));
    }, 220);
    return () => clearTimeout(t);
  }, [query, myId]);

  const handleSend = () => {
    if (!receiver) {
      pushToast('Select a Recipient', 'Search and pick a player first.', 'error');
      return;
    }
    const ok = multiplayerClient.sendGift({
      receiverId: receiver.userId,
      giftType,
      wrapColor,
      message: message.trim() || 'Merry Christmas!',
      customLabel: giftType === 'custom' ? customLabel.trim() : undefined,
    });
    if (!ok) {
      pushToast('Offline', 'Cannot confirm gift delivery while disconnected from server.', 'error');
      return;
    }
    setMessage('');
    setCustomLabel('');
  };

  if (openingGift) {
    return (
      <PanelShell title="Unwrap Gift" icon={<Gift className="h-4 w-4 text-rose-300" />} onClose={() => setOpeningGift(null)} wide>
        <div className="space-y-3">
          <GiftPreviewCanvas type={openingGift.type} wrapColor={openingGift.wrapColor} opened={openingGift.status === 'opened'} />
          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
            <div className="font-semibold text-amber-100">
              {openingGift.customLabel || GIFT_CATALOG.find((g) => g.type === openingGift.type)?.label}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400">From {openingGift.senderName}</div>
            <p className="mt-2 italic text-slate-100">&ldquo;{openingGift.message}&rdquo;</p>
          </div>
          {openingGift.status !== 'opened' ? (
            <button
              onClick={() => {
                multiplayerClient.openGift(openingGift.id);
                audioEngine.playChime('gift');
                setOpeningGift({ ...openingGift, status: 'opened', openedAt: new Date().toISOString() });
              }}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 py-2.5 text-xs font-semibold text-white"
            >
              Open Gift Now
            </button>
          ) : (
            <div className="text-center text-xs text-emerald-300">Saved in your keepsake inventory.</div>
          )}
        </div>
      </PanelShell>
    );
  }

  return (
    <PanelShell title="Gift Exchange" icon={<Gift className="h-4 w-4 text-rose-300" />} onClose={onClose} wide>
      <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-white/5 p-1 text-xs">
        {(['send', 'inbox', 'sent'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg py-1.5 font-medium capitalize transition ${tab === t ? 'bg-amber-400/25 text-amber-100' : 'text-slate-400 hover:text-white'
              }`}
          >
            {t} {t === 'inbox' && inbox.length > 0 ? `(${inbox.length})` : ''}
          </button>
        ))}
      </div>

      {tab === 'send' && (
        <div className="space-y-3">
          <GiftPreviewCanvas type={giftType} wrapColor={wrapColor} opened={true} />

          <div className="grid grid-cols-2 gap-1.5">
            {GIFT_CATALOG.map((g) => (
              <button
                key={g.type}
                onClick={() => setGiftType(g.type)}
                className={`rounded-lg border px-2 py-1.5 text-left text-[11px] transition ${giftType === g.type
                  ? 'border-amber-300/60 bg-amber-400/20 text-white'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          {giftType === 'custom' && (
            <input
              type="text"
              maxLength={40}
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              placeholder="Custom gift title..."
              className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none"
            />
          )}

          <div>
            <div className="mb-1 text-[11px] text-slate-300">Wrapping Paper</div>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(WRAP_COLORS) as WrapColor[]).map((wc) => (
                <button
                  key={wc}
                  onClick={() => setWrapColor(wc)}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] ${wrapColor === wc ? 'border-amber-300 bg-white/15 text-white' : 'border-white/10 bg-white/5 text-slate-300'
                    }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: WRAP_COLORS[wc].hex }} />
                  {WRAP_COLORS[wc].label.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search recipient username..."
                className="w-full rounded-lg border border-white/15 bg-black/40 py-2 pr-3 pl-8 text-xs text-white outline-none focus:border-amber-300/60"
              />
            </div>
            {results.length > 0 && (
              <div className="mt-1.5 max-h-24 space-y-1 overflow-y-auto">
                {results.map((u) => (
                  <button
                    key={u.userId}
                    onClick={() => setReceiver(u)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${receiver?.userId === u.userId ? 'bg-amber-400/25 text-amber-100' : 'bg-white/5 text-slate-200 hover:bg-white/10'
                      }`}
                  >
                    <span>{u.username}</span>
                    <span className={`text-[10px] ${u.online ? 'text-emerald-300' : 'text-slate-400'}`}>
                      {u.online ? 'Online' : 'Offline'}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {results.length === 0 && (
              <div className="mt-1.5 text-[11px] text-slate-400">
                No other players registered yet. Open another browser tab to test live multiplayer gifting!
              </div>
            )}
          </div>

          <textarea
            rows={2}
            maxLength={220}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write a personal holiday message..."
            className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none"
          />

          <button
            onClick={handleSend}
            disabled={status !== 'connected' || !receiver}
            className="w-full rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 py-2.5 text-xs font-semibold text-white disabled:opacity-45"
          >
            {receiver ? `Send Gift to ${receiver.username}` : 'Select a Recipient'}
          </button>
        </div>
      )}

      {tab === 'inbox' && (
        <div className="space-y-2">
          {inbox.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">No gifts received yet.</div>
          ) : (
            inbox.map((g) => (
              <button
                key={g.id}
                onClick={() => setOpeningGift(g)}
                className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3 text-left text-xs hover:bg-white/10"
              >
                <div>
                  <div className="font-medium text-amber-100">
                    {g.customLabel || GIFT_CATALOG.find((c) => c.type === g.type)?.label}
                  </div>
                  <div className="text-[11px] text-slate-400">From {g.senderName}</div>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] ${g.status === 'opened' ? 'bg-white/10 text-slate-300' : 'bg-rose-500/30 text-rose-200'}`}>
                  {g.status === 'opened' ? 'Opened' : 'Unwrap'}
                </span>
              </button>
            ))
          )}
        </div>
      )}

      {tab === 'sent' && (
        <div className="space-y-2">
          {sent.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">You haven&apos;t sent any gifts yet.</div>
          ) : (
            sent.map((g) => (
              <div key={g.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
                <div>
                  <div className="font-medium text-white">
                    {g.customLabel || GIFT_CATALOG.find((c) => c.type === g.type)?.label}
                  </div>
                  <div className="text-[11px] text-slate-400">To {g.receiverName}</div>
                </div>
                <span className="text-[10px] text-emerald-300 capitalize">{g.status}</span>
              </div>
            ))
          )}
        </div>
      )}
    </PanelShell>
  );
}

/* ==================== 4. CHARACTER CUSTOMIZE ==================== */
function CustomizePanel({ onClose }: { onClose: () => void }) {
  const appearance = useWorldStore((s) => s.profile.appearance);
  const updateAppearance = useWorldStore((s) => s.updateAppearance);
  const pushToast = useWorldStore((s) => s.pushToast);

  const patch = (p: Partial<typeof appearance>) => {
    updateAppearance(p);
    multiplayerClient.sendAppearance(p);
  };

  return (
    <PanelShell title="Character Appearance" icon={<Shirt className="h-4 w-4 text-amber-300" />} onClose={onClose} wide>
      <div className="space-y-3 text-xs">
        <AvatarPreviewCanvas appearance={appearance} />

        {/* Matching Couple Outfits Gallery (from your 3 reference sheets!) */}
        <div>
          <div className="mb-1.5 text-[11px] font-semibold text-amber-100">Holiday Dresses & Outfits ({AVATAR_PRESETS.length})</div>
          <div className="grid max-h-48 grid-cols-2 gap-1.5 overflow-y-auto pr-0.5">
            {AVATAR_PRESETS.map((pr) => {
              const active =
                appearance.outfitPreset === pr.appearance.outfitPreset &&
                appearance.bodyType === pr.appearance.bodyType;
              return (
                <button
                  key={pr.id}
                  onClick={() => patch({ ...pr.appearance })}
                  className={`rounded-xl border px-2.5 py-2 text-left transition ${active
                    ? 'border-amber-300/80 bg-amber-400/20 text-white'
                    : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                    }`}
                >
                  <div className="text-[11px] font-semibold">{pr.label}</div>
                  <div className="mt-0.5 line-clamp-1 text-[9px] text-slate-400">{pr.subtitle}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Male / Female silhouette toggle */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => patch({ ...DEFAULT_MALE_APPEARANCE })}
            className={`rounded-xl border py-2 font-semibold transition ${appearance.bodyType === 'male'
              ? 'border-sky-300/70 bg-sky-500/25 text-sky-100'
              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
          >
            Male Avatar
          </button>
          <button
            onClick={() => patch({ ...DEFAULT_FEMALE_APPEARANCE })}
            className={`rounded-xl border py-2 font-semibold transition ${appearance.bodyType === 'female'
              ? 'border-rose-300/70 bg-rose-500/25 text-rose-100'
              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
          >
            Female Avatar
          </button>
        </div>

        <div>
          <div className="mb-1 text-slate-300">Skin Tone</div>
          <div className="flex gap-2">
            {['#f6efe6', '#f2e8df', '#e8c2a0', '#d19a72', '#a86e48', '#6b4229'].map((c) => (
              <button
                key={c}
                onClick={() => patch({ skinTone: c })}
                className={`h-7 w-7 rounded-full border-2 ${appearance.skinTone === c ? 'border-amber-300 scale-110' : 'border-white/20'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 text-slate-300">Hairstyle</div>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                ['messy_bangs', 'Messy Bangs'],
                ['fluffy', 'Fluffy White'],
                ['twintails', 'Twintails'],
                ['longcurl', 'Long Curl'],
                ['short', 'Short'],
                ['spiky', 'Spiky'],
                ['wavy', 'Wavy'],
                ['bob', 'Bob'],
                ['ponytail', 'Ponytail'],
                ['bun', 'Bun'],
              ] as Array<[HairStyle, string]>
            ).map(([h, label]) => (
              <button
                key={h}
                onClick={() => patch({ hairStyle: h })}
                className={`rounded-lg border py-1 text-[10px] ${appearance.hairStyle === h ? 'border-amber-300 bg-amber-400/20 text-white' : 'border-white/10 bg-white/5 text-slate-300'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 text-slate-300">Hair Color</div>
          <div className="flex gap-2">
            {['#eff1f5', '#f2e6c9', '#d9b166', '#362720', '#1c1718', '#9e322c'].map((c) => (
              <button
                key={c}
                onClick={() => patch({ hairColor: c })}
                className={`h-6 w-6 rounded-full border-2 ${appearance.hairColor === c ? 'border-amber-300 scale-110' : 'border-white/25'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 text-slate-300">Winter Top / Dress</div>
          <div className="grid grid-cols-4 gap-1">
            {(['dress', 'coat', 'jacket', 'hoodie'] as const).map((t) => (
              <button
                key={t}
                onClick={() => patch({ topStyle: t })}
                className={`rounded-lg border py-1.5 text-[11px] capitalize ${appearance.topStyle === t ? 'border-amber-300 bg-amber-400/20 text-white' : 'border-white/10 bg-white/5 text-slate-300'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 text-slate-300">Outfit Color</div>
          <div className="flex gap-2">
            {['#8e1b24', '#1d5c3b', '#1e3866', '#4a2b5e', '#d6cfc2', '#262b36'].map((c) => (
              <button
                key={c}
                onClick={() => patch({ topColor: c })}
                className={`h-6 w-6 rounded-full border-2 ${appearance.topColor === c ? 'border-white scale-110' : 'border-transparent'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 text-slate-300">Scarf & Mittens</div>
          <div className="flex gap-2">
            {['#f3e5c8', '#b81d2a', '#246e48', '#d9a441', '#6faee0', '#c76e88'].map((c) => (
              <button
                key={c}
                onClick={() => patch({ scarfColor: c })}
                className={`h-6 w-6 rounded-full border-2 ${appearance.scarfColor === c ? 'border-white scale-110' : 'border-transparent'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 text-slate-300">Headwear & Antlers</div>
          <div className="grid grid-cols-4 gap-1">
            {(
              [
                ['santa', 'Santa'],
                ['bow_giant', 'Big Bow'],
                ['antlers_pearl', 'Pearl Antler'],
                ['antlers_red', 'Red Antler'],
                ['beanie', 'Beanie'],
                ['earmuffs', 'Earmuffs'],
                ['none', 'None'],
              ] as Array<[HatStyle, string]>
            ).map(([h, label]) => (
              <button
                key={h}
                onClick={() => patch({ hat: h })}
                className={`rounded-lg border py-1 text-[10px] ${appearance.hat === h ? 'border-amber-300 bg-amber-400/20 text-white' : 'border-white/10 bg-white/5 text-slate-300'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1 text-slate-300">Accessory</div>
          <div className="grid grid-cols-3 gap-1">
            {(['none', 'glasses', 'backpack'] as const).map((a) => (
              <button
                key={a}
                onClick={() => patch({ accessory: a })}
                className={`rounded-lg border py-1 capitalize ${appearance.accessory === a ? 'border-amber-300 bg-amber-400/20' : 'border-white/10 bg-white/5'}`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={() => {
            multiplayerClient.saveProfile({ appearance });
            pushToast('Look Saved', 'Your avatar appearance is updated.', 'success');
          }}
          className="w-full rounded-xl bg-amber-500/30 py-2 font-semibold text-amber-100 hover:bg-amber-500/40"
        >
          Save Appearance
        </button>
      </div>
    </PanelShell>
  );
}

/* ==================== 5. MUSIC PLAYER (REAL MP3 / STREAMS + ORCHESTRAL SYNTH) ==================== */
const LIVE_RADIO_PRESETS = [
  { name: 'SomaFM Christmas Lounge', url: 'https://ice2.somafm.com/christmas-128-mp3' },
  { name: 'SomaFM Jolly Ol’ Soul', url: 'https://ice2.somafm.com/jollysoul-128-mp3' },
];

function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

const SPOTIFY_FEATURED_TRACKS: Array<{
  id: string;
  title: string;
  artist: string;
  spotifyId: string;
}> = [
  { id: 'last-christmas', title: 'Last Christmas', artist: 'Wham!', spotifyId: '2FRnf9qhLbvw8fu4IBXx78' },
  { id: 'golden-brown', title: 'Golden Brown', artist: 'The Stranglers', spotifyId: '2AX5E86cn9n2dgioZEjirI' },
  { id: 'love-story', title: "Love Story (Taylor's Version)", artist: 'Taylor Swift', spotifyId: '3CeCwYWvdfXbZLXFhBrbnZ' },
  { id: 'dandelions', title: 'Dandelions', artist: 'Ruth B.', spotifyId: '2eAvDnpXP5W0cVtiI0PUxV' },
  { id: 'sweater-weather', title: 'Sweater Weather', artist: 'The Neighbourhood', spotifyId: '0cQVqPuHQP4KEwc7ZUQmj6' },
  { id: 'city-of-stars', title: 'City of Stars', artist: 'Ryan Gosling', spotifyId: '1jJ6lY6YKGUmycwG7osqE8' },
];

function parseMediaEmbedUrl(raw: string): {
  provider: 'spotify' | 'youtube';
  title: string;
  subtitle: string;
  embedUrl: string;
} | null {
  const input = raw.trim();
  if (!input) return null;

  // Spotify track / album / playlist URL
  const spMatch = input.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist)\/([A-Za-z0-9]+)/i);
  if (spMatch) {
    return {
      provider: 'spotify',
      title: `Spotify ${spMatch[1].charAt(0).toUpperCase() + spMatch[1].slice(1)}`,
      subtitle: 'Official Spotify Embed Player',
      embedUrl: `https://open.spotify.com/embed/${spMatch[1].toLowerCase()}/${spMatch[2]}?utm_source=generator&theme=0`,
    };
  }

  // YouTube / YouTube Music watch, youtu.be, shorts, or embed URL
  const ytMatch =
    input.match(/(?:youtube\.com\/watch\?[^#]*v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/i);
  if (ytMatch) {
    return {
      provider: 'youtube',
      title: 'YouTube Player',
      subtitle: 'Official YouTube Embed',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`,
    };
  }

  return null;
}

function MusicPanel({ onClose }: { onClose: () => void }) {
  const music = useWorldStore((s) => s.music);
  const setMusic = useWorldStore((s) => s.setMusic);
  const activeEmbed = useWorldStore((s) => s.activeEmbed);
  const setActiveEmbed = useWorldStore((s) => s.setActiveEmbed);
  const settings = useWorldStore((s) => s.settings);
  const updateSettings = useWorldStore((s) => s.updateSettings);
  const pushToast = useWorldStore((s) => s.pushToast);

  const [streamUrl, setStreamUrl] = useState('');
  const [embedInput, setEmbedInput] = useState('');
  const [customInfo, setCustomInfo] = useState(() => audioEngine.getCustomTrackInfo());

  useEffect(() => {
    const id = window.setInterval(() => {
      setCustomInfo(audioEngine.getCustomTrackInfo());
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  const track = MUSIC_TRACKS[music.trackIndex] || MUSIC_TRACKS[0];

  const syncPlay = (nextPlaying: boolean, nextIdx = music.trackIndex) => {
    setActiveEmbed(null);
    audioEngine.stopCustomAudio();
    audioEngine.unlock();
    setMusic({ isPlaying: nextPlaying, trackIndex: nextIdx });
    audioEngine.setMusicState(nextIdx, nextPlaying);
    multiplayerClient.updateMusic({ isPlaying: nextPlaying, trackIndex: nextIdx });
    setCustomInfo(audioEngine.getCustomTrackInfo());
  };

  const playSpotifyTrack = (t: (typeof SPOTIFY_FEATURED_TRACKS)[number]) => {
    audioEngine.stopMusicKeepAmbience();
    setMusic({ isPlaying: false });
    multiplayerClient.updateMusic({ isPlaying: false });
    setActiveEmbed({
      provider: 'spotify',
      title: t.title,
      subtitle: `${t.artist} · Spotify`,
      embedUrl: `https://open.spotify.com/embed/track/${t.spotifyId}?utm_source=generator&theme=0`,
    });
    setCustomInfo(audioEngine.getCustomTrackInfo());
    pushToast('Loaded Official Track', `${t.title} — ${t.artist} (press Play in player)`, 'success');
  };

  const handleLoadEmbed = () => {
    const parsed = parseMediaEmbedUrl(embedInput);
    if (!parsed) {
      pushToast('Invalid Link', 'Paste a valid Spotify track/playlist or YouTube video URL.', 'error');
      return;
    }
    audioEngine.stopMusicKeepAmbience();
    setMusic({ isPlaying: false });
    multiplayerClient.updateMusic({ isPlaying: false });
    setActiveEmbed(parsed);
    setEmbedInput('');
    setCustomInfo(audioEngine.getCustomTrackInfo());
    pushToast('Loaded Player', parsed.subtitle, 'success');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setActiveEmbed(null);
    const added = await audioEngine.addLocalFiles(files);
    e.target.value = '';
    if (added > 0) {
      setMusic({ isPlaying: true });
      pushToast('Added to Queue', `${added} song${added > 1 ? 's' : ''} added to your local player.`, 'success');
    } else {
      pushToast('Unsupported File', 'Select MP3, WAV, OGG, M4A, or FLAC audio files.', 'error');
    }
    setCustomInfo(audioEngine.getCustomTrackInfo());
  };

  const handlePlayStream = async (url: string, label: string) => {
    if (!url.trim()) return;
    setActiveEmbed(null);
    const ok = await audioEngine.playCustomUrl(url.trim(), label);
    if (ok) {
      setMusic({ isPlaying: true });
      pushToast('Now Streaming', label, 'success');
    } else {
      pushToast('Stream Unavailable', 'Check your internet connection or try another MP3 URL.', 'error');
    }
    setCustomInfo(audioEngine.getCustomTrackInfo());
  };

  return (
    <PanelShell title="Christmas Music & Real Songs" icon={<Music2 className="h-4 w-4 text-amber-300" />} onClose={onClose} wide>
      <div className="space-y-3.5 text-xs">
        {/* Now Playing Banner */}
        <div className="rounded-xl border border-amber-300/20 bg-gradient-to-br from-amber-500/15 to-rose-500/10 p-3.5">
          <div className="text-[10px] tracking-widest text-amber-200/80 uppercase">
            {customInfo.active ? 'Real Audio / Stream' : `${track.category} · Full Arrangement`}
          </div>
          <div className="mt-0.5 truncate text-sm font-semibold text-white">
            {customInfo.active ? customInfo.name || 'Custom Audio' : track.title}
          </div>
          <div className="text-[11px] text-slate-300">
            {customInfo.active ? 'Your selected song or radio stream' : track.artist}
          </div>

          {customInfo.active && customInfo.duration > 0 && (
            <div className="mt-2">
              <input
                type="range"
                min={0}
                max={customInfo.duration}
                value={customInfo.currentTime}
                onChange={(e) => audioEngine.seekCustom(Number(e.target.value))}
                className="w-full accent-amber-300"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>{fmtTime(customInfo.currentTime)}</span>
                <span>{fmtTime(customInfo.duration)}</span>
              </div>
            </div>
          )}

          <div className="mt-3 flex items-center justify-center gap-3">
            <button
              onClick={async () => {
                if (customInfo.active && customInfo.queue.length > 0) {
                  await audioEngine.prevLocalTrack();
                  setCustomInfo(audioEngine.getCustomTrackInfo());
                } else {
                  syncPlay(music.isPlaying, music.trackIndex - 1);
                }
              }}
              className="rounded-full bg-white/10 p-2 hover:bg-white/20"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                if (customInfo.active) {
                  const next = !customInfo.playing;
                  audioEngine.setMusicState(music.trackIndex, next);
                  setMusic({ isPlaying: next });
                  setCustomInfo(audioEngine.getCustomTrackInfo());
                } else {
                  syncPlay(!music.isPlaying);
                }
              }}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow-lg hover:bg-amber-300"
            >
              {(customInfo.active ? customInfo.playing : music.isPlaying) ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="ml-0.5 h-4 w-4" />
              )}
            </button>
            <button
              onClick={async () => {
                if (customInfo.active && customInfo.queue.length > 0) {
                  await audioEngine.nextLocalTrack();
                  setCustomInfo(audioEngine.getCustomTrackInfo());
                } else {
                  syncPlay(music.isPlaying, music.trackIndex + 1);
                }
              }}
              className="rounded-full bg-white/10 p-2 hover:bg-white/20"
            >
              <SkipForward className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                audioEngine.toggleLocalShuffle();
                setCustomInfo(audioEngine.getCustomTrackInfo());
              }}
              className={`rounded-full p-2 transition ${customInfo.shuffle ? 'bg-emerald-500/35 text-emerald-200' : 'bg-white/10 text-slate-300 hover:bg-white/20'}`}
              title="Shuffle local MP3 queue"
            >
              <Shuffle className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => multiplayerClient.updateMusic({ hostLocked: !music.hostLocked })}
              className="rounded-full bg-white/10 p-2 hover:bg-white/20"
              title={music.hostLocked ? 'Unlock playlist' : 'Lock playlist as host'}
            >
              {music.hostLocked ? <Lock className="h-3.5 w-3.5 text-amber-300" /> : <Unlock className="h-3.5 w-3.5 text-slate-300" />}
            </button>
          </div>
          <button
            onClick={() => {
              setActiveEmbed(null);
              audioEngine.stopMusicKeepAmbience();
              setMusic({ isPlaying: false });
              multiplayerClient.updateMusic({ isPlaying: false });
              setCustomInfo(audioEngine.getCustomTrackInfo());
            }}
            className="mt-2.5 w-full rounded-lg border border-white/10 bg-black/25 py-1 text-[10px] text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            Stop Song (Keep Winter Wind, Fire & Bells)
          </button>
        </div>

        {/* Official Spotify / YouTube Embed Player (keeps playing in floating mini-player after closing panel!) */}
        <div className="space-y-2 rounded-xl border border-emerald-400/25 bg-emerald-950/20 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-emerald-200">Official Original Songs (Spotify / YouTube)</span>
            {activeEmbed && (
              <button
                onClick={() => setActiveEmbed(null)}
                className="text-[10px] text-slate-300 hover:text-white"
              >
                Close Player
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {SPOTIFY_FEATURED_TRACKS.map((t) => {
              const selected = activeEmbed?.embedUrl.includes(t.spotifyId);
              return (
                <button
                  key={t.id}
                  onClick={() => playSpotifyTrack(t)}
                  className={`flex flex-col rounded-lg border px-2.5 py-1.5 text-left transition ${
                    selected
                      ? 'border-emerald-300/70 bg-emerald-500/25 text-white'
                      : 'border-white/10 bg-black/30 text-slate-200 hover:border-emerald-300/45 hover:bg-emerald-500/10'
                  }`}
                >
                  <span className="truncate text-[11px] font-medium">{t.title}</span>
                  <span className="truncate text-[10px] text-slate-400">{t.artist}</span>
                </button>
              );
            })}
          </div>
          <div className="flex gap-1.5">
            <input
              value={embedInput}
              onChange={(e) => setEmbedInput(e.target.value)}
              placeholder="Paste any Spotify track/playlist or YouTube URL..."
              className="flex-1 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-[11px] text-white outline-none placeholder:text-slate-400"
            />
            <button
              onClick={handleLoadEmbed}
              className="flex items-center gap-1 rounded-lg bg-emerald-500/30 px-3 py-1.5 text-[11px] font-medium text-emerald-100 hover:bg-emerald-500/45"
            >
              <ExternalLink className="h-3 w-3" /> Load
            </button>
          </div>
          <div className="text-[10px] text-slate-400">
            Log in to Spotify in your browser for full tracks (30s previews otherwise), or paste any YouTube URL. The mini-player stays active when you close this panel.
          </div>
        </div>

        {/* Multi-Song Local MP3 Queue + Live Christmas Radio Streams */}
        <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-amber-100">My Local MP3 Queue &amp; Radio</span>
            {customInfo.queue.length > 0 && (
              <button
                onClick={() => {
                  audioEngine.clearLocalQueue();
                  setMusic({ isPlaying: false });
                  setCustomInfo(audioEngine.getCustomTrackInfo());
                }}
                className="text-[10px] text-rose-300 hover:underline"
              >
                Clear Queue
              </button>
            )}
          </div>
          <label className="flex cursor-pointer items-center justify-center rounded-lg border border-dashed border-amber-300/40 bg-amber-400/10 py-2 text-[11px] font-medium text-amber-100 hover:bg-amber-400/20">
            + Add Local MP3 / WAV / OGG Songs (Select Multiple)
            <input type="file" accept="audio/*" multiple onChange={handleFileUpload} className="hidden" />
          </label>
          {customInfo.queue.length > 0 && (
            <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
              {customInfo.queue.map((qName, idx) => (
                <div
                  key={`${qName}-${idx}`}
                  className={`flex items-center justify-between rounded-lg px-2 py-1.5 text-[11px] ${
                    customInfo.active && idx === customInfo.queueIndex
                      ? 'bg-amber-400/20 text-amber-100'
                      : 'bg-black/25 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <button
                    onClick={async () => {
                      setActiveEmbed(null);
                      await audioEngine.playQueueIndex(idx);
                      setMusic({ isPlaying: true });
                      setCustomInfo(audioEngine.getCustomTrackInfo());
                    }}
                    className="flex-1 truncate text-left"
                  >
                    {idx + 1}. {qName}
                  </button>
                  <button
                    onClick={() => {
                      audioEngine.removeQueueItem(idx);
                      setCustomInfo(audioEngine.getCustomTrackInfo());
                    }}
                    className="ml-2 text-slate-400 hover:text-rose-300"
                    title="Remove song"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-1.5">
            {LIVE_RADIO_PRESETS.map((st) => (
              <button
                key={st.url}
                onClick={() => handlePlayStream(st.url, st.name)}
                className="rounded-lg border border-white/15 bg-black/30 px-2 py-1.5 text-[10px] text-slate-200 hover:border-amber-300/50 hover:text-white"
              >
                Live: {st.name.replace('SomaFM ', '')}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            <input
              value={streamUrl}
              onChange={(e) => setStreamUrl(e.target.value)}
              placeholder="Paste direct MP3 or audio stream URL..."
              className="flex-1 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-[11px] text-white outline-none"
            />
            <button
              onClick={() => handlePlayStream(streamUrl, 'Custom Stream')}
              className="rounded-lg bg-amber-400/25 px-3 py-1.5 text-[11px] font-medium text-amber-100 hover:bg-amber-400/35"
            >
              Play
            </button>
          </div>
        </div>

        {/* Built-in Full Arrangement Playlist */}
        <div className="space-y-1">
          <div className="text-[11px] font-medium text-slate-300">Built-In Holiday Arrangements</div>
          {MUSIC_TRACKS.map((t, i) => (
            <button
              key={t.id}
              onClick={() => syncPlay(true, i)}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition ${!customInfo.active && i === music.trackIndex ? 'bg-amber-400/20 text-amber-100' : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
            >
              <div>
                <div className="font-medium">{t.title}</div>
                <div className="text-[10px] capitalize text-slate-400">{t.category} · {t.bpm} BPM</div>
              </div>
              {!customInfo.active && i === music.trackIndex && music.isPlaying && <span className="text-[10px] text-amber-300">Playing</span>}
            </button>
          ))}
        </div>

        {/* Soundscape Mixer */}
        <div className="space-y-2 border-t border-white/10 pt-3">
          <div className="text-[11px] font-medium text-slate-300">Soundscape Mixer</div>
          {[
            { key: 'musicVolume', label: 'Music' },
            { key: 'ambientWindVolume', label: 'Winter Wind' },
            { key: 'ambientFireVolume', label: 'Hearth Crackling' },
            { key: 'ambientBellsVolume', label: 'Distant Bells' },
            { key: 'footstepVolume', label: 'Snow Footsteps' },
          ].map(({ key, label }) => (
            <label key={key} className="flex items-center justify-between gap-3 text-[11px] text-slate-300">
              <span>{label}</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={settings[key as keyof typeof settings] as number}
                onChange={(e) => {
                  audioEngine.unlock();
                  const val = Number(e.target.value);
                  updateSettings({ [key]: val });
                  audioEngine.applySettings({ [key]: val });
                }}
                className="w-36 accent-amber-300"
              />
            </label>
          ))}
        </div>
      </div>
    </PanelShell>
  );
}

/* ==================== 6. EMOTES & DANCES ==================== */
function EmotesPanel({ onClose }: { onClose: () => void }) {
  const localEmote = useWorldStore((s) => s.localEmote);
  const localDance = useWorldStore((s) => s.localDance);
  const setLocalEmote = useWorldStore((s) => s.setLocalEmote);
  const setLocalDance = useWorldStore((s) => s.setLocalDance);

  const emotes: Array<{ id: EmoteType; label: string }> = [
    { id: 'wave', label: 'Wave' },
    { id: 'clap', label: 'Clap' },
    { id: 'laugh', label: 'Laugh' },
    { id: 'cheer', label: 'Cheer' },
    { id: 'sit', label: 'Sit Down' },
    { id: 'hot_cocoa', label: 'Hot Cocoa' },
  ];

  return (
    <PanelShell title="Emotes & Dances" icon={<Smile className="h-4 w-4 text-amber-300" />} onClose={onClose}>
      <div className="space-y-4 text-xs">
        <div>
          <div className="mb-2 text-[11px] font-medium text-slate-300">Expressions & Actions</div>
          <div className="grid grid-cols-2 gap-1.5">
            {emotes.map((e) => (
              <button
                key={e.id}
                onClick={() => {
                  const next = localEmote === e.id ? 'none' : e.id;
                  setLocalEmote(next);
                  multiplayerClient.sendEmote(next);
                }}
                className={`rounded-xl border py-2 font-medium transition ${localEmote === e.id ? 'border-amber-300 bg-amber-400/25 text-white' : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                  }`}
              >
                {e.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-300">Synchronized Dances</span>
            {localDance && (
              <button
                onClick={() => {
                  setLocalDance(null);
                  multiplayerClient.setDance(null);
                }}
                className="text-[10px] text-rose-300 hover:underline"
              >
                Stop Dancing
              </button>
            )}
          </div>
          <div className="space-y-1.5">
            {DANCE_STYLES.map((d) => (
              <button
                key={d.type}
                onClick={() => {
                  const next = localDance === d.type ? null : d.type;
                  setLocalDance(next);
                  multiplayerClient.setDance(next);
                  if (next) {
                    audioEngine.unlock();
                    if (!useWorldStore.getState().music.isPlaying) {
                      useWorldStore.getState().setMusic({ isPlaying: true });
                      audioEngine.setMusicState(useWorldStore.getState().music.trackIndex, true, 'sync');
                    }
                  }
                }}
                className={`w-full rounded-xl border px-3 py-2 text-left transition ${localDance === d.type ? 'border-amber-300 bg-amber-400/25 text-white' : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
                  }`}
              >
                <div className="font-medium">{d.label}</div>
                <div className="text-[10px] text-slate-400">{d.description}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </PanelShell>
  );
}

/* ==================== 7. WORLD MAP ==================== */
function MapPanel({ onClose }: { onClose: () => void }) {
  const teleportTo = useWorldStore((s) => s.teleportTo);
  const localPos = useWorldStore((s) => s.localPos);
  const remotePlayers = useWorldStore((s) => s.remotePlayers);

  const toPct = (v: number) => `${50 + (v / 92) * 50}%`;

  return (
    <PanelShell title="Village Map & Fast Travel" icon={<MapPin className="h-4 w-4 text-amber-300" />} onClose={onClose} wide>
      <div className="relative mb-3 h-56 w-full overflow-hidden rounded-xl border border-white/15 bg-gradient-to-br from-[#0f2342] via-[#122a47] to-[#0a182d]">
        {VILLAGE_ZONES.filter((z) => z.id !== 'tree').map((z) => (
          <button
            key={z.id}
            onClick={() => {
              teleportTo(z.spawn, z.spawnRotationY);
              onClose();
            }}
            style={{ left: toPct(z.center[0]), top: toPct(z.center[2]) }}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-300/40 bg-slate-950/80 px-2 py-0.5 text-[9px] font-medium whitespace-nowrap text-amber-100 hover:bg-amber-400/30"
          >
            {z.name.split(' ')[0]}
          </button>
        ))}
        {/* Local dot */}
        <div
          style={{ left: toPct(localPos[0]), top: toPct(localPos[2]) }}
          className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-emerald-400 shadow"
        />
        {/* Remote dots */}
        {Object.values(remotePlayers).map((p) => (
          <div
            key={p.id}
            style={{ left: toPct(p.position[0]), top: toPct(p.position[2]) }}
            className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-400"
            title={p.username}
          />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1.5 text-xs">
        {VILLAGE_ZONES.map((z) => (
          <button
            key={z.id}
            onClick={() => {
              teleportTo(z.spawn, z.spawnRotationY);
              onClose();
            }}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left transition hover:border-amber-300/40 hover:bg-white/10"
          >
            <div className="font-medium text-amber-100">{z.name}</div>
            <div className="line-clamp-1 text-[10px] text-slate-400">{z.description}</div>
          </button>
        ))}
      </div>
    </PanelShell>
  );
}

/* ==================== 8. FRIENDS & NEARBY ==================== */
function FriendsPanel({ onClose }: { onClose: () => void }) {
  const friends = useWorldStore((s) => s.friends);
  const remotePlayers = useWorldStore((s) => s.remotePlayers);
  const myId = useWorldStore((s) => s.profile.userId);
  const setSelectedPlayerId = useWorldStore((s) => s.setSelectedPlayerId);

  const nearby = Object.values(remotePlayers).filter((p) => p.userId !== myId);

  return (
    <PanelShell title="Friends & Nearby Players" icon={<Users className="h-4 w-4 text-amber-300" />} onClose={onClose}>
      <div className="space-y-4 text-xs">
        <div>
          <div className="mb-1.5 text-[11px] font-medium text-slate-300">
            Online in Village ({nearby.length})
          </div>
          {nearby.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-[11px] text-slate-400">
              No other players connected right now. Share this room URL or open a second tab to meet yourself in real time!
            </div>
          ) : (
            <div className="space-y-1.5">
              {nearby.map((p) => (
                <div
                  key={p.id}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2"
                >
                  <button
                    onClick={() => setSelectedPlayerId(p.userId)}
                    className="flex-1 text-left font-medium text-white hover:text-amber-200"
                  >
                    {p.username}
                  </button>
                  <button
                    onClick={() => {
                      const st = useWorldStore.getState();
                      st.setActiveChatChannel('private', p.userId);
                      st.setChatOpen(true);
                      onClose();
                    }}
                    className="flex items-center gap-1 rounded-lg bg-rose-500/25 px-2 py-1 text-[10px] font-medium text-rose-100 hover:bg-rose-500/40"
                    title={`Message ${p.username}`}
                  >
                    <MessageCircle className="h-3 w-3" /> DM
                  </button>
                  <button
                    onClick={() => setSelectedPlayerId(p.userId)}
                    className="rounded-lg bg-white/10 px-2 py-1 text-[10px] text-amber-200 hover:bg-white/20"
                  >
                    Interact
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="mb-1.5 text-[11px] font-medium text-slate-300">Friends ({friends.length})</div>
          {friends.length === 0 ? (
            <div className="text-[11px] text-slate-400">Click any player in the village to send a friend request.</div>
          ) : (
            <div className="space-y-1.5">
              {friends.map((f) => (
                <div key={f.userId} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <div>
                    <div className="font-medium text-white">{f.username}</div>
                    <div className={`text-[10px] ${f.online ? 'text-emerald-300' : 'text-slate-400'}`}>
                      {f.status === 'pending_incoming'
                        ? 'Wants to be friends'
                        : f.status === 'pending_outgoing'
                          ? 'Request pending'
                          : f.online
                            ? 'Online now'
                            : 'Offline'}
                    </div>
                  </div>
                  {f.status === 'pending_incoming' ? (
                    <button
                      onClick={() => multiplayerClient.acceptFriend(f.userId)}
                      className="flex items-center gap-1 rounded-full bg-emerald-500/25 px-2.5 py-1 text-[10px] text-emerald-100"
                    >
                      <Check className="h-3 w-3" /> Accept
                    </button>
                  ) : f.status === 'accepted' && f.online ? (
                    <button
                      onClick={() => {
                        const st = useWorldStore.getState();
                        st.setActiveChatChannel('private', f.userId);
                        st.setChatOpen(true);
                        onClose();
                      }}
                      className="flex items-center gap-1 rounded-full bg-rose-500/25 px-2.5 py-1 text-[10px] text-rose-100 hover:bg-rose-500/40"
                    >
                      <MessageCircle className="h-3 w-3" /> DM
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PanelShell>
  );
}

/* ==================== 9. PLAYER ACTIONS ==================== */
function PlayerActionsPanel({ onClose }: { onClose: () => void }) {
  const targetId = useWorldStore((s) => s.selectedPlayerId);
  const remotePlayers = useWorldStore((s) => s.remotePlayers);
  const setChatOpen = useWorldStore((s) => s.setChatOpen);
  const setChannel = useWorldStore((s) => s.setActiveChatChannel);
  const target = Object.values(remotePlayers).find((p) => p.userId === targetId);
  if (!target) return null;

  return (
    <PanelShell title={target.username} icon={<User className="h-4 w-4 text-amber-300" />} onClose={onClose}>
      <div className="space-y-2 text-xs">
        <div className="mb-2 text-[11px] font-medium text-slate-300">Invite to Synchronized Dance</div>
        <button
          onClick={() => {
            multiplayerClient.inviteDance(target.userId, 'holding_hands');
            useWorldStore.getState().pushToast('Invite Sent', `Asked ${target.username} to hold hands & dance!`, 'gold');
            onClose();
          }}
          className="mb-1.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-300/50 bg-gradient-to-r from-rose-500/35 to-amber-500/25 py-2.5 font-semibold text-rose-50 shadow-md transition hover:brightness-115"
        >
          <Heart className="h-3.5 w-3.5 fill-rose-300 text-rose-200" /> Hold Hands &amp; Dance
        </button>
        <div className="grid grid-cols-2 gap-1.5">
          {DANCE_STYLES.filter((d) => d.type !== 'holding_hands').map((d) => (
            <button
              key={d.type}
              onClick={() => {
                multiplayerClient.inviteDance(target.userId, d.type as DanceType);
                useWorldStore.getState().pushToast('Invite Sent', `Invited ${target.username} to ${d.label}.`, 'info');
                onClose();
              }}
              className="flex items-center justify-center gap-1 rounded-xl border border-amber-300/30 bg-amber-500/15 py-2 hover:bg-amber-500/25"
            >
              <Heart className="h-3.5 w-3.5 text-rose-300" /> {d.label}
            </button>
          ))}
        </div>

        <button
          onClick={() => {
            setChannel('private', target.userId);
            setChatOpen(true);
            onClose();
          }}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 hover:bg-white/20"
        >
          <MessageCircle className="h-3.5 w-3.5" /> Private Message
        </button>

        <button
          onClick={() => {
            multiplayerClient.sendFriendRequest(target.userId);
            useWorldStore.getState().pushToast('Request Sent', `Friend request sent to ${target.username}.`, 'success');
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 py-2 text-emerald-100 hover:bg-emerald-500/30"
        >
          <Users className="h-3.5 w-3.5" /> Add Friend
        </button>

        <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-white/10 pt-3">
          <button
            onClick={() => {
              multiplayerClient.blockUser(target.userId);
              onClose();
            }}
            className="flex items-center justify-center gap-1 rounded-lg bg-white/5 py-1.5 text-slate-300 hover:bg-rose-500/20 hover:text-rose-200"
          >
            <Ban className="h-3 w-3" /> Block
          </button>
          <button
            onClick={() => {
              multiplayerClient.reportUser(target.userId, 'Reported from village');
              onClose();
            }}
            className="flex items-center justify-center gap-1 rounded-lg bg-white/5 py-1.5 text-slate-300 hover:bg-rose-500/20 hover:text-rose-200"
          >
            <ShieldAlert className="h-3 w-3" /> Report
          </button>
        </div>
      </div>
    </PanelShell>
  );
}

/* ==================== 10. PROFILE & ROOM SHARE ==================== */
function ProfilePanel({ onClose }: { onClose: () => void }) {
  const profile = useWorldStore((s) => s.profile);
  const roomId = useWorldStore((s) => s.roomId);
  const pushToast = useWorldStore((s) => s.pushToast);

  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [nextCode, setNextCode] = useState('');

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?room=${roomId}`
      : `?room=${roomId}`;

  return (
    <PanelShell title="Profile & Room Invite" icon={<User className="h-4 w-4 text-amber-300" />} onClose={onClose}>
      <div className="space-y-3.5 text-xs">
        {/* Room Code Invite Card */}
        <div className="space-y-2 rounded-xl border border-amber-300/25 bg-amber-500/10 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-amber-100/85">Active Room Code</span>
            <span className="font-mono text-sm font-bold tracking-widest text-amber-200">{roomId}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(inviteUrl);
                  pushToast('Copied!', `Invite link for room ${roomId} copied.`, 'success');
                } catch {
                  pushToast('Room Code', `Share code: ${roomId}`, 'info');
                }
              }}
              className="rounded-lg bg-amber-400/25 py-1.5 font-medium text-amber-100 hover:bg-amber-400/35"
            >
              Copy Invite Link
            </button>
            <button
              onClick={async () => {
                const code = await multiplayerClient.createRoom();
                multiplayerClient.joinRoom(code, username);
                pushToast('New Room Hosted', `Share code ${code} with your friends!`, 'gold');
              }}
              className="rounded-lg bg-white/10 py-1.5 font-medium text-white hover:bg-white/20"
            >
              Host New Room
            </button>
          </div>
          <div className="flex gap-1.5 pt-1">
            <input
              value={nextCode}
              onChange={(e) => setNextCode(e.target.value.toUpperCase())}
              placeholder="Switch room code..."
              maxLength={10}
              className="flex-1 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 font-mono text-white uppercase outline-none"
            />
            <button
              onClick={() => {
                if (!nextCode.trim()) return;
                multiplayerClient.joinRoom(nextCode.trim(), username);
                setNextCode('');
                pushToast('Joined Room', `Connected to ${nextCode.trim()}`, 'success');
              }}
              className="rounded-lg bg-emerald-500/25 px-3 py-1.5 font-medium text-emerald-100 hover:bg-emerald-500/35"
            >
              Join
            </button>
          </div>
        </div>

        <label className="block text-slate-300">
          Display Name
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={22}
            className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
          />
        </label>
        <label className="block text-slate-300">
          Bio
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={140}
            rows={2}
            className="mt-1 w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
          />
        </label>
        <button
          onClick={async () => {
            await multiplayerClient.saveProfile({ username, bio });
            useWorldStore.getState().setProfile({ ...profile, username, bio });
            pushToast('Profile Saved', 'Your name is now live in the room.', 'success');
          }}
          className="w-full rounded-xl bg-amber-500/30 py-2 font-semibold text-amber-100 hover:bg-amber-500/40"
        >
          Update Display Name
        </button>
        <div className="text-center text-[10px] text-slate-400">
          No database required — rooms run live in memory while players are connected.
        </div>
      </div>
    </PanelShell>
  );
}

/* ==================== 11. PHOTO BOOTH ==================== */
function PhotoPanel({ onClose }: { onClose: () => void }) {
  const requestPhoto = useWorldStore((s) => s.requestPhotoCapture);
  const triggerFw = useWorldStore((s) => s.triggerFireworks);

  return (
    <PanelShell title="Christmas Photo Booth" icon={<Camera className="h-4 w-4 text-amber-300" />} onClose={onClose}>
      <div className="space-y-3 text-xs text-slate-300">
        <p>Frame your favorite angle of the village or stand under the Photo Booth arch, then snap a high-resolution PNG postcard directly from the 3D scene.</p>
        <button
          onClick={() => {
            onClose();
            setTimeout(() => requestPhoto(), 180);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 py-2.5 font-semibold text-white"
        >
          <Camera className="h-4 w-4" /> Capture Postcard PNG
        </button>
        <button
          onClick={() => {
            triggerFw();
            multiplayerClient.triggerFireworks();
          }}
          className="w-full rounded-xl border border-amber-300/35 bg-amber-500/15 py-2 text-amber-100 hover:bg-amber-500/25"
        >
          Launch Fireworks First
        </button>
      </div>
    </PanelShell>
  );
}

/* ==================== 12. SETTINGS ==================== */
function SettingsPanel({ onClose }: { onClose: () => void }) {
  const settings = useWorldStore((s) => s.settings);
  const update = useWorldStore((s) => s.updateSettings);

  return (
    <PanelShell title="World Settings" icon={<Settings className="h-4 w-4 text-amber-300" />} onClose={onClose}>
      <div className="space-y-3.5 text-xs">
        <label className="flex items-center justify-between">
          <span>Permanent Christmas Night</span>
          <input
            type="checkbox"
            checked={settings.permanentNight}
            onChange={(e) => update({ permanentNight: e.target.checked })}
            className="h-4 w-4 accent-amber-300"
          />
        </label>
        <label className="flex items-center justify-between">
          <span>Northern Lights (Aurora)</span>
          <input
            type="checkbox"
            checked={settings.auroraEnabled}
            onChange={(e) => update({ auroraEnabled: e.target.checked })}
            className="h-4 w-4 accent-amber-300"
          />
        </label>
        <label className="flex items-center justify-between">
          <span>Dynamic Shadows</span>
          <input
            type="checkbox"
            checked={settings.shadowsEnabled}
            onChange={(e) => update({ shadowsEnabled: e.target.checked })}
            className="h-4 w-4 accent-amber-300"
          />
        </label>
        <label className="flex items-center justify-between">
          <span>Cinematic Dance Camera</span>
          <input
            type="checkbox"
            checked={settings.cinematicDanceCamera}
            onChange={(e) => update({ cinematicDanceCamera: e.target.checked })}
            className="h-4 w-4 accent-amber-300"
          />
        </label>

        {!settings.permanentNight && (
          <label className="block">
            Day/Night Cycle Speed ({settings.timeSpeed}×)
            <input
              type="range"
              min={1}
              max={60}
              value={settings.timeSpeed}
              onChange={(e) => update({ timeSpeed: Number(e.target.value) })}
              className="mt-1 w-full accent-amber-300"
            />
          </label>
        )}

        <div>
          <div className="mb-1 text-slate-300">Snowfall Density</div>
          <div className="grid grid-cols-5 gap-1">
            {(['off', 'light', 'medium', 'heavy', 'blizzard'] as const).map((d) => (
              <button
                key={d}
                onClick={() => update({ snowDensity: d })}
                className={`rounded-lg border py-1 text-[10px] capitalize ${settings.snowDensity === d ? 'border-amber-300 bg-amber-400/20 text-white' : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 text-slate-300">Graphics Quality</div>
          <div className="grid grid-cols-3 gap-1">
            {(['low', 'medium', 'high'] as const).map((q) => (
              <button
                key={q}
                onClick={() => update({ graphicsQuality: q })}
                className={`rounded-lg border py-1.5 capitalize ${settings.graphicsQuality === q ? 'border-amber-300 bg-amber-400/20 text-white' : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 text-slate-300">Mobile Touch Controls</div>
          <div className="grid grid-cols-3 gap-1">
            {(['auto', 'on', 'off'] as const).map((m) => (
              <button
                key={m}
                onClick={() => update({ mobileControls: m })}
                className={`rounded-lg border py-1.5 capitalize ${settings.mobileControls === m ? 'border-amber-300 bg-amber-400/20 text-white' : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>
    </PanelShell>
  );
}

export function ActivePanelHost() {
  const activePanel = useWorldStore((s) => s.activePanel);
  const setActivePanel = useWorldStore((s) => s.setActivePanel);
  const close = () => setActivePanel(null);

  switch (activePanel) {
    case 'decorate':
      return <DecoratePanel onClose={close} />;
    case 'ornament_info':
      return <OrnamentInfoPanel onClose={close} />;
    case 'gifts':
      return <GiftsPanel onClose={close} />;
    case 'customize':
      return <CustomizePanel onClose={close} />;
    case 'music':
      return <MusicPanel onClose={close} />;
    case 'emotes':
      return <EmotesPanel onClose={close} />;
    case 'map':
      return <MapPanel onClose={close} />;
    case 'friends':
      return <FriendsPanel onClose={close} />;
    case 'player_actions':
      return <PlayerActionsPanel onClose={close} />;
    case 'profile':
      return <ProfilePanel onClose={close} />;
    case 'photo':
      return <PhotoPanel onClose={close} />;
    case 'settings':
      return <SettingsPanel onClose={close} />;
    default:
      return null;
  }
}
