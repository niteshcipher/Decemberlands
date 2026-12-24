'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import { useWorldStore } from '@/store/useWorldStore';
import { multiplayerClient } from '@/network/MultiplayerClient';

const QUICK_MESSAGES = ['Merry Christmas!', 'Come dance!', "Let's decorate!"];

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function ChatBox() {
  const chatOpen = useWorldStore((s) => s.chatOpen);
  const setChatOpen = useWorldStore((s) => s.setChatOpen);
  const chatMessages = useWorldStore((s) => s.chatMessages);
  const addChatMessage = useWorldStore((s) => s.addChatMessage);
  const channel = useWorldStore((s) => s.activeChatChannel);
  const setChannel = useWorldStore((s) => s.setActiveChatChannel);
  const privateUserId = useWorldStore((s) => s.privateChatUserId);
  const profile = useWorldStore((s) => s.profile);
  const roomId = useWorldStore((s) => s.roomId);
  const connectionStatus = useWorldStore((s) => s.connectionStatus);
  const remotePlayers = useWorldStore((s) => s.remotePlayers);
  const pushToast = useWorldStore((s) => s.pushToast);

  const [text, setText] = useState('');
  const [unread, setUnread] = useState(0);
  const lastCountRef = useRef(chatMessages.length);
  const listEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // List all selectable DM partners (online players in room excluding self)
  const dmPartners = useMemo(
    () =>
      Object.values(remotePlayers).filter((p) => p.userId && p.userId !== profile.userId),
    [remotePlayers, profile.userId]
  );

  // Resolve target name even if the partner just stepped offline
  const privateTarget = useMemo(() => {
    if (!privateUserId) return undefined;
    const online = dmPartners.find((p) => p.userId === privateUserId);
    if (online) return { userId: online.userId, username: online.username, online: true };
    const hist = chatMessages.find(
      (m) => m.channel === 'private' && (m.senderId === privateUserId || m.recipientId === privateUserId)
    );
    if (hist) {
      const name = hist.senderId === privateUserId ? hist.senderName : hist.recipientName || 'Player';
      return { userId: privateUserId, username: name, online: false };
    }
    return undefined;
  }, [privateUserId, dmPartners, chatMessages]);

  const visibleMessages = chatMessages.filter((m) =>
    channel === 'private'
      ? Boolean(privateUserId) &&
        m.channel === 'private' &&
        (m.senderId === privateUserId || m.recipientId === privateUserId)
      : m.channel === 'room'
  );

  useEffect(() => {
    if (chatMessages.length > lastCountRef.current) {
      if (!chatOpen) {
        setUnread((u) => u + (chatMessages.length - lastCountRef.current));
      }
      lastCountRef.current = chatMessages.length;
    }
  }, [chatMessages.length, chatOpen]);

  useEffect(() => {
    if (chatOpen) {
      setUnread(0);
      lastCountRef.current = chatMessages.length;
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatOpen, visibleMessages.length, chatMessages.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.code === 'Escape' && chatOpen) setChatOpen(false);
        return;
      }
      if (e.key === '/') {
        e.preventDefault();
        setChatOpen(true);
        setTimeout(() => inputRef.current?.focus(), 60);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chatOpen, setChatOpen]);

  const dispatchMessage = (raw: string) => {
    const trimmed = raw.trim().slice(0, 280);
    if (!trimmed) return;

    if (channel === 'private' && !privateUserId) {
      pushToast('Pick a Recipient', 'Choose a player in the Private DM tab first.', 'error');
      return;
    }

    const sentLive = multiplayerClient.sendChat(
      trimmed,
      channel,
      channel === 'private' ? privateUserId || undefined : undefined
    );

    if (!sentLive) {
      if (channel === 'private') {
        pushToast('Offline', 'Connect to the multiplayer server to send private DMs.', 'error');
        return;
      }
      // Show room message immediately in local preview
      addChatMessage({
        id: `local-msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        channel: 'room',
        senderId: profile.userId || 'local-me',
        senderName: profile.username || 'You',
        text: trimmed,
        createdAt: new Date().toISOString(),
      });
    }
    setText('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    dispatchMessage(text);
  };

  if (!chatOpen) {
    return (
      <button
        onClick={() => {
          setChatOpen(true);
          setTimeout(() => inputRef.current?.focus(), 80);
        }}
        className="pointer-events-auto fixed bottom-3 left-3 z-30 flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/70 px-4 py-2 text-xs font-medium text-amber-50 shadow-lg backdrop-blur-xl transition hover:border-amber-300/50 hover:bg-slate-900/85"
      >
        <MessageSquare className="h-3.5 w-3.5 text-amber-300" />
        <span>Chat</span>
        {unread > 0 ? (
          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unread}
          </span>
        ) : (
          <span className="text-[10px] text-slate-400">({chatMessages.length})</span>
        )}
      </button>
    );
  }

  const dmBlocked = channel === 'private' && !privateUserId;

  return (
    <div className="pointer-events-auto fixed bottom-3 left-3 z-40 flex w-[340px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-2xl border border-white/18 bg-slate-950/84 text-xs shadow-2xl backdrop-blur-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              connectionStatus === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
          <span className="font-semibold tracking-wide text-amber-100">
            {channel === 'private' && privateTarget
              ? `DM · ${privateTarget.username}`
              : `Village · ${roomId}`}
          </span>
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-slate-300">
            {connectionStatus === 'connected' ? 'Live' : 'Local'}
          </span>
        </div>
        <button
          onClick={() => setChatOpen(false)}
          className="rounded-full p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
          aria-label="Close chat"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Channel Switcher */}
      <div className="flex gap-1 border-b border-white/10 bg-black/20 p-1.5 text-[11px]">
        <button
          onClick={() => setChannel('room', null)}
          className={`flex-1 rounded-lg py-1 font-medium transition ${
            channel === 'room' ? 'bg-amber-400/25 text-amber-100' : 'text-slate-400 hover:text-white'
          }`}
        >
          Village Room
        </button>
        <button
          onClick={() => setChannel('private', privateUserId || dmPartners[0]?.userId || null)}
          className={`flex-1 rounded-lg py-1 font-medium transition ${
            channel === 'private' ? 'bg-rose-500/25 text-rose-100' : 'text-slate-400 hover:text-white'
          }`}
        >
          Private DM {dmPartners.length > 0 ? `(${dmPartners.length})` : ''}
        </button>
      </div>

      {/* Private DM Recipient Selector Pills */}
      {channel === 'private' && (
        <div className="flex gap-1.5 overflow-x-auto border-b border-white/10 bg-rose-950/20 px-2.5 py-1.5">
          {dmPartners.length === 0 ? (
            <span className="text-[10px] text-slate-400">
              No other players in room {roomId} yet — share the invite code!
            </span>
          ) : (
            dmPartners.map((p) => (
              <button
                key={p.userId}
                onClick={() => setChannel('private', p.userId)}
                className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-medium transition ${
                  privateUserId === p.userId
                    ? 'border-rose-300/70 bg-rose-500/30 text-white'
                    : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {p.username}
              </button>
            ))
          )}
        </div>
      )}

      {/* Message List */}
      <div className="flex max-h-56 min-h-36 flex-col gap-2 overflow-y-auto px-3 py-2.5">
        {visibleMessages.length === 0 ? (
          <div className="my-auto py-4 text-center text-[11px] text-slate-400">
            {dmBlocked
              ? 'Pick an online player above to start a private message.'
              : channel === 'private' && privateTarget
                ? `Start a private chat with ${privateTarget.username}.`
                : 'Say hello to kick off the village chat!'}
          </div>
        ) : (
          visibleMessages.slice(-45).map((m) => {
            const isSystem = m.senderId === 'system-village';
            const isMine =
              m.senderId === profile.userId ||
              m.senderId === 'local-me' ||
              (connectionStatus !== 'connected' && m.senderName === profile.username);

            if (isSystem) {
              return (
                <div
                  key={m.id}
                  className="mx-auto max-w-[90%] rounded-full border border-amber-300/20 bg-amber-500/10 px-3 py-1 text-center text-[10px] italic text-amber-100/90"
                >
                  {m.text}
                </div>
              );
            }

            return (
              <div
                key={m.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div className="mb-0.5 flex items-center gap-1.5 px-1 text-[10px]">
                  <span className={isMine ? 'font-semibold text-amber-200' : 'font-semibold text-sky-200'}>
                    {isMine ? 'You' : m.senderName}
                  </span>
                  <span className="text-slate-500">{formatTime(m.createdAt)}</span>
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-1.5 leading-snug break-words ${
                    isMine
                      ? 'rounded-tr-sm border border-amber-300/30 bg-gradient-to-r from-amber-500/30 to-rose-500/30 text-white'
                      : 'rounded-tl-sm border border-white/12 bg-white/10 text-slate-100'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      {/* Quick Holiday Greeting Pills */}
      {!dmBlocked && (
        <div className="flex gap-1.5 overflow-x-auto border-t border-white/8 px-2.5 py-1.5">
          {QUICK_MESSAGES.map((qm) => (
            <button
              key={qm}
              onClick={() => dispatchMessage(qm)}
              className="shrink-0 rounded-full border border-white/12 bg-white/5 px-2.5 py-0.5 text-[10px] text-slate-200 transition hover:border-amber-300/45 hover:bg-amber-400/15 hover:text-amber-100"
            >
              {qm}
            </button>
          ))}
        </div>
      )}

      {/* Input Bar */}
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5 border-t border-white/10 bg-black/30 p-2">
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={dmBlocked}
          maxLength={280}
          placeholder={
            dmBlocked
              ? 'Select a player above to DM...'
              : channel === 'private' && privateTarget
                ? `Message ${privateTarget.username}...`
                : 'Type a village message... (press /)'
          }
          className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white outline-none placeholder:text-slate-400 focus:border-amber-300/55 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!text.trim() || dmBlocked}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow transition hover:brightness-110 disabled:opacity-35"
          aria-label="Send message"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}
