'use client';

import { useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import type { InteractableTarget, MovementState } from '@/shared/types';
import { useWorldStore } from '@/store/useWorldStore';
import { multiplayerClient } from '@/network/MultiplayerClient';
import { audioEngine } from '@/audio/AudioEngine';
import { SEAT_SPOTS } from '@/shared/worldConfig';
import { HUD } from '@/components/HUD';
import { MobileControls } from '@/components/MobileControls';

const ChristmasWorld = dynamic(
  () => import('@/scene/components/ChristmasWorld').then((m) => m.ChristmasWorld),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#060f24] text-amber-100">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-amber-300/30 border-t-amber-300" />
        <p className="mt-4 text-sm tracking-widest uppercase">Preparing the Winter Village...</p>
      </div>
    ),
  }
);

export default function HomePage() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      useWorldStore.getState().setRoomId(roomParam.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10));
    }
    multiplayerClient.connect();
    return () => {
      multiplayerClient.disconnect();
    };
  }, []);

  const handleSyncPose = useCallback(
    (pos: [number, number, number], rotY: number, movement: MovementState, isLeading?: boolean) => {
      multiplayerClient.sendPose(pos, rotY, movement, isLeading);
    },
    []
  );

  const handleInteract = useCallback((target: InteractableTarget) => {
    const store = useWorldStore.getState();
    audioEngine.unlock();

    switch (target.kind) {
      case 'seat': {
        const seatId = String(target.payload?.seatId || '');
        const seat = SEAT_SPOTS.find((s) => s.id === seatId);
        if (!seat) break;
        if (store.seatedSeatId === seat.id || target.payload?.action === 'stand') {
          store.setSeatedSeatId(null);
          store.setLocalEmote('none');
          multiplayerClient.sendEmote('none');
          store.teleportTo(
            [
              seat.position[0] + Math.sin(seat.facingY) * 0.65,
              seat.position[1],
              seat.position[2] + Math.cos(seat.facingY) * 0.65,
            ],
            seat.facingY
          );
        } else {
          store.setLocalDance(null);
          store.setSeatedSeatId(seat.id);
          store.setLocalEmote('sit');
          multiplayerClient.sendEmote('sit');
          store.teleportTo(seat.position, seat.facingY);
        }
        break;
      }
      case 'tree':
        store.setActivePanel('decorate');
        break;
      case 'gift_kiosk':
        store.setActivePanel('gifts');
        break;
      case 'photo_booth':
        store.setActivePanel('photo');
        break;
      case 'cafe_seat':
        store.setLocalEmote(store.localEmote === 'hot_cocoa' ? 'none' : 'hot_cocoa');
        multiplayerClient.sendEmote(store.localEmote === 'hot_cocoa' ? 'none' : 'hot_cocoa');
        store.pushToast('Hearth & Pine Café', 'Warm spiced hot chocolate served!', 'gold');
        audioEngine.playChime('wish');
        break;
      case 'dance_floor':
        if (store.localDance) {
          store.setLocalDance(null);
          multiplayerClient.setDance(null);
        } else {
          store.setLocalDance('group');
          multiplayerClient.setDance('group');
          if (!store.music.isPlaying) {
            store.setMusic({ isPlaying: true });
            audioEngine.setMusicState(store.music.trackIndex, true, 'sync');
          }
          store.pushToast('Group Dance', 'Dancing beneath the pavilion lanterns!', 'gold');
        }
        break;
      case 'wishing_well':
        store.triggerWishingCoin();
        audioEngine.playChime('wish');
        store.pushToast('Wish Made', 'Your golden coin shimmered into the well.', 'gold');
        break;
      case 'workshop':
        store.triggerFireworks();
        multiplayerClient.triggerFireworks();
        audioEngine.playChime('celebrate');
        store.pushToast('Workshop Fireworks!', 'Merry Christmas from Santa’s Workshop!', 'gold');
        break;
    }
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#060f24] select-none">
      <ChristmasWorld onSyncPose={handleSyncPose} onInteract={handleInteract} />
      <HUD onInteract={handleInteract} />
      <MobileControls onInteract={handleInteract} />
    </main>
  );
}
