'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { PlayerSnapshot } from '@/shared/types';
import { useWorldStore } from '@/store/useWorldStore';
import { CharacterAvatar } from './CharacterAvatar';

function RemoteAvatar({ player }: { player: PlayerSnapshot }) {
  const ref = useRef<THREE.Group>(null);
  const currentPos = useRef(new THREE.Vector3(...player.position));
  const currentRot = useRef(player.rotationY);
  const setSelectedPlayerId = useWorldStore((s) => s.setSelectedPlayerId);

  useFrame((_, delta) => {
    const damp = Math.min(1, delta * 9.5);
    currentPos.current.lerp(
      new THREE.Vector3(player.position[0], player.position[1], player.position[2]),
      damp
    );
    let diff = player.rotationY - currentRot.current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    currentRot.current += diff * damp;

    if (ref.current) {
      ref.current.position.copy(currentPos.current);
      ref.current.rotation.y = currentRot.current;
    }
  });

  return (
    <group ref={ref} position={player.position} rotation={[0, player.rotationY, 0]}>
      <CharacterAvatar
        appearance={player.appearance}
        username={player.username}
        showNameplate
        movementState={player.movementState}
        emote={player.emote}
        danceType={player.danceType}
        onSelect={() => setSelectedPlayerId(player.userId)}
      />
    </group>
  );
}

export function RemotePlayers() {
  const remotePlayers = useWorldStore((s) => s.remotePlayers);
  const myUserId = useWorldStore((s) => s.profile.userId);
  const blocked = useWorldStore((s) => s.blockedUserIds);

  const list = Object.values(remotePlayers).filter(
    (p) => p.userId !== myUserId && !blocked.includes(p.userId)
  );

  return (
    <group>
      {list.map((p) => (
        <RemoteAvatar key={p.id} player={p} />
      ))}
    </group>
  );
}
