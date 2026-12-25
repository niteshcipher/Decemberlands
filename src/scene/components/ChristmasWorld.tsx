'use client';

import { useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { InteractableTarget, MovementState } from '@/shared/types';
import { VILLAGE_ZONES } from '@/shared/worldConfig';
import { useWorldStore } from '@/store/useWorldStore';
import { DayNightCycle } from './DayNightCycle';
import { TerrainAndPlaza } from './TerrainAndPlaza';
import { PineForest } from './PineForest';
import { HeroChristmasTree } from './HeroChristmasTree';
import { VillageBuildings } from './VillageBuildings';
import { SnowAndParticles } from './SnowAndParticles';
import { PlayerController } from './PlayerController';
import { RemotePlayers } from './RemotePlayers';
import { PhysicsProps } from './PhysicsProps';

function PhotoCaptureBridge() {
  const { gl, scene, camera } = useThree();
  const nonce = useWorldStore((s) => s.photoCaptureNonce);
  const last = useRef(0);
  const pushToast = useWorldStore((s) => s.pushToast);

  useEffect(() => {
    if (nonce > 0 && nonce !== last.current) {
      last.current = nonce;
      gl.render(scene, camera);
      const dataUrl = gl.domElement.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `christmas-together-${Date.now()}.png`;
      a.click();
      pushToast('Postcard Saved', 'Your 3D village photo was downloaded as PNG.', 'success');
    }
  }, [nonce, gl, scene, camera, pushToast]);

  return null;
}

export function ChristmasWorld({
  onSyncPose,
  onInteract,
}: {
  onSyncPose: (pos: [number, number, number], rotY: number, movement: MovementState, isLeading?: boolean) => void;
  onInteract: (target: InteractableTarget) => void;
}) {
  const playerPosRef = useRef(new THREE.Vector3(...VILLAGE_ZONES[0].spawn));
  const playerVelRef = useRef(new THREE.Vector3());
  const [nightFactor, setNightFactor] = useState(1);
  const nightTimer = useRef(0);

  const settings = useWorldStore((s) => s.settings);
  const dpr: [number, number] =
    settings.graphicsQuality === 'low'
      ? [1, 1]
      : settings.graphicsQuality === 'medium'
        ? [1, 1.5]
        : [1, 2];

  const handleLightState = (nf: number) => {
    if (Math.abs(nf - nightTimer.current) > 0.05) {
      nightTimer.current = nf;
      setNightFactor(nf);
    }
  };

  return (
    <div className="relative h-full w-full bg-[#060f24]">
      <Canvas
        shadows={settings.shadowsEnabled}
        dpr={dpr}
        camera={{ fov: 50, near: 0.25, far: 260, position: [0, 9.5, 24] }}
        gl={{
          antialias: settings.graphicsQuality !== 'low',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.12,
          preserveDrawingBuffer: true, // Enables real Photo Booth PNG capture!
        }}
      >
        <fogExp2 attach="fog" args={['#0c172b', 0.0135]} />
        <DayNightCycle onLightState={handleLightState} />
        <TerrainAndPlaza />
        <PineForest />
        <HeroChristmasTree nightFactor={nightFactor} />
        <VillageBuildings nightFactor={nightFactor} />
        <SnowAndParticles playerPosRef={playerPosRef} />
        <PlayerController
          playerPosRef={playerPosRef}
          playerVelRef={playerVelRef}
          onSyncPose={onSyncPose}
          onInteract={onInteract}
        />
        <PhysicsProps playerPosRef={playerPosRef} playerVelRef={playerVelRef} />
        <RemotePlayers />
        <PhotoCaptureBridge />
      </Canvas>
    </div>
  );
}
