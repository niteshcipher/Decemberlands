'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CABIN_LAYOUT,
  CAFE_POS,
  CAFE_ROT_Y,
  CAFE_TABLES,
  DANCE_CENTER,
  DANCE_RADIUS,
  GIFT_KIOSK_POS,
  PHOTO_BOOTH_POS,
  WISHING_WELL_POS,
  WORKSHOP_POS,
  getTerrainHeight,
} from '@/shared/worldConfig';
import { getProceduralTextures } from '../textures';
import { useWorldStore } from '@/store/useWorldStore';
import type { AvatarAppearance } from '@/shared/types';
import { CharacterAvatar } from './CharacterAvatar';
import { audioEngine } from '@/audio/AudioEngine';
import { multiplayerClient } from '@/network/MultiplayerClient';

const SELLER_CLARA_CAFE: AvatarAppearance = {
  bodyType: 'female',
  outfitPreset: 'custom',
  skinTone: '#f2dac6',
  hairStyle: 'bun',
  hairColor: '#4a291a',
  topStyle: 'coat',
  topColor: '#5b3320', // espresso barista coat
  scarfColor: '#f0d9b5', // warm cream latte scarf
  pantsColor: '#f2e8da',
  bootColor: '#3d2417',
  hat: 'earmuffs',
  accessory: 'glasses',
};

const SELLER_NOEL_GIFTS: AvatarAppearance = {
  bodyType: 'male',
  outfitPreset: 'custom',
  skinTone: '#f0d5be',
  hairStyle: 'short',
  hairColor: '#9c4a26', // warm ginger-auburn hair
  topStyle: 'jacket',
  topColor: '#1a5c3a', // forest emerald gift-wrapper jacket
  scarfColor: '#c8202c', // bright berry-red scarf
  pantsColor: '#242c38',
  bootColor: '#4a2f1c',
  hat: 'beanie',
  accessory: 'none',
};

const SELLER_PEPPER_WORKSHOP: AvatarAppearance = {
  bodyType: 'male',
  outfitPreset: 'custom',
  skinTone: '#ebd0b8',
  hairStyle: 'spiky',
  hairColor: '#261c1a', // dark espresso spiky hair
  topStyle: 'jacket',
  topColor: '#1e345c', // royal midnight-blue toymaker jacket
  scarfColor: '#b9dcf2', // frost ice-blue scarf
  pantsColor: '#1c2028',
  bootColor: '#3b281c',
  hat: 'antlers_red',
  accessory: 'backpack',
};

const SELLER_IVY_PHOTOS: AvatarAppearance = {
  bodyType: 'female',
  outfitPreset: 'custom',
  skinTone: '#f5e2d3',
  hairStyle: 'wavy',
  hairColor: '#e3cfa6', // champagne-blonde flowing waves
  topStyle: 'coat',
  topColor: '#9e3d5a', // dusty-rose velvet photographer coat
  scarfColor: '#f5f2ef', // pearl-white scarf
  pantsColor: '#f5f0ec',
  bootColor: '#472c1e',
  hat: 'none',
  accessory: 'glasses',
};

function CabinFireplace() {
  const flame1Ref = useRef<THREE.Mesh>(null);
  const flame2Ref = useRef<THREE.Mesh>(null);
  const flame3Ref = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const flick = 0.88 + Math.sin(t * 9.5) * 0.1 + Math.sin(t * 17.2) * 0.06;
    if (flame1Ref.current) {
      flame1Ref.current.scale.set(1, 0.88 + Math.sin(t * 11) * 0.22, 1);
      flame1Ref.current.rotation.z = Math.sin(t * 7.2) * 0.08;
    }
    if (flame2Ref.current) {
      flame2Ref.current.scale.set(0.95, 0.82 + Math.cos(t * 14) * 0.24, 0.95);
    }
    if (flame3Ref.current) {
      flame3Ref.current.scale.set(0.9, 0.85 + Math.sin(t * 16 + 1) * 0.2, 0.9);
    }
    if (lightRef.current) {
      lightRef.current.intensity = 22 * flick;
    }
  });

  return (
    <group position={[0, 0.71, -1.62]}>
      {/* Stacked stone chimney breast rising cleanly into the roof */}
      <mesh position={[0, 1.55, -0.22]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 3.1, 0.7]} />
        <meshStandardMaterial color="#6e737c" roughness={0.92} />
      </mesh>
      {/* Side stone pillars framing dark firebox */}
      <mesh position={[-0.78, 0.55, 0.22]}>
        <boxGeometry args={[0.45, 1.1, 0.52]} />
        <meshStandardMaterial color="#5e636b" roughness={0.92} />
      </mesh>
      <mesh position={[0.78, 0.55, 0.22]}>
        <boxGeometry args={[0.45, 1.1, 0.52]} />
        <meshStandardMaterial color="#5e636b" roughness={0.92} />
      </mesh>
      {/* Hearth floor slab */}
      <mesh position={[0, 0.08, 0.34]} receiveShadow>
        <boxGeometry args={[2.1, 0.16, 0.92]} />
        <meshStandardMaterial color="#4f545c" roughness={0.9} />
      </mesh>
      {/* Warm dark firebox backing */}
      <mesh position={[0, 0.52, 0.02]}>
        <boxGeometry args={[1.15, 0.92, 0.2]} />
        <meshStandardMaterial color="#1f1918" roughness={0.95} />
      </mesh>
      {/* Wooden mantel shelf + hanging crimson stockings */}
      <mesh position={[0, 1.14, 0.24]} castShadow>
        <boxGeometry args={[2.25, 0.14, 0.65]} />
        <meshStandardMaterial color="#4e301a" roughness={0.78} />
      </mesh>
      {[-0.6, 0.6].map((sx, i) => (
        <group key={i} position={[sx, 0.92, 0.54]}>
          <mesh>
            <boxGeometry args={[0.2, 0.34, 0.08]} />
            <meshStandardMaterial color="#a81d2a" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <boxGeometry args={[0.22, 0.08, 0.09]} />
            <meshStandardMaterial color="#f5f2eb" roughness={0.94} />
          </mesh>
        </group>
      ))}
      {/* Stacked charred firewood logs */}
      <mesh position={[-0.18, 0.24, 0.25]} rotation={[0.1, 0.35, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.09, 0.72, 8]} />
        <meshStandardMaterial color="#3b2214" roughness={0.95} />
      </mesh>
      <mesh position={[0.18, 0.24, 0.22]} rotation={[-0.1, -0.35, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.085, 0.7, 8]} />
        <meshStandardMaterial color="#2e1a10" roughness={0.95} />
      </mesh>
      {/* Roaring layered animated 3D flames */}
      <mesh ref={flame1Ref} position={[0, 0.52, 0.26]}>
        <coneGeometry args={[0.28, 0.68, 8]} />
        <meshBasicMaterial color="#ff6a1a" toneMapped={false} />
      </mesh>
      <mesh ref={flame2Ref} position={[-0.16, 0.48, 0.28]}>
        <coneGeometry args={[0.18, 0.54, 7]} />
        <meshBasicMaterial color="#ffae2b" toneMapped={false} />
      </mesh>
      <mesh ref={flame3Ref} position={[0.12, 0.46, 0.3]}>
        <coneGeometry args={[0.16, 0.46, 7]} />
        <meshBasicMaterial color="#ffe57f" toneMapped={false} />
      </mesh>
      {/* Warm flickering firelight illuminating entire cabin interior! */}
      <pointLight ref={lightRef} position={[0, 0.85, 0.85]} color="#ff9e42" intensity={22} distance={10} decay={2} />
    </group>
  );
}

function FiresideArmchair({ position, rotationY }: { position: [number, number, number]; rotationY: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Wooden frame legs */}
      {[[-0.32, -0.26], [0.32, -0.26], [-0.32, 0.26], [0.32, 0.26]].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.22, lz]} castShadow>
          <boxGeometry args={[0.08, 0.44, 0.08]} />
          <meshStandardMaterial color="#4a2c18" roughness={0.78} />
        </mesh>
      ))}
      {/* Plush crimson seat cushion */}
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.76, 0.14, 0.68]} />
        <meshStandardMaterial color="#8f1e28" roughness={0.86} />
      </mesh>
      {/* Cozy backrest */}
      <mesh position={[0, 0.82, -0.28]} castShadow>
        <boxGeometry args={[0.76, 0.68, 0.16]} />
        <meshStandardMaterial color="#7d1822" roughness={0.88} />
      </mesh>
      {/* Wooden armrests */}
      <mesh position={[-0.36, 0.6, 0]} castShadow>
        <boxGeometry args={[0.1, 0.12, 0.66]} />
        <meshStandardMaterial color="#4a2c18" roughness={0.78} />
      </mesh>
      <mesh position={[0.36, 0.6, 0]} castShadow>
        <boxGeometry args={[0.1, 0.12, 0.66]} />
        <meshStandardMaterial color="#4a2c18" roughness={0.78} />
      </mesh>
    </group>
  );
}

function AlpineCabin({
  cabinIndex,
  position,
  rotY,
  scale = 1,
  variant = 'warm',
  nightFactor = 1,
}: {
  cabinIndex: number;
  position: [number, number, number];
  rotY: number;
  scale?: number;
  variant?: 'warm' | 'alpine' | 'red';
  nightFactor?: number;
}) {
  const textures = useMemo(() => getProceduralTextures(), []);
  const doorRef = useRef<THREE.Group>(null);
  const lockInfo = useWorldStore((s) => s.lockedCabins[cabinIndex]);
  const isLocked = Boolean(lockInfo);
  const wallColor = variant === 'red' ? '#7b2226' : variant === 'alpine' ? '#d4d0c8' : '#b8946e';

  useFrame((_, delta) => {
    if (!doorRef.current) return;
    const targetRot = isLocked ? 0 : -Math.PI * 0.62;
    doorRef.current.rotation.y = THREE.MathUtils.lerp(
      doorRef.current.rotation.y,
      targetRot,
      Math.min(1, delta * 6.5)
    );
  });

  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      {/* Stone foundation base */}
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.4, 0.7, 5.0]} />
        <meshStandardMaterial map={textures.brickMap} color="#8e949d" roughness={0.92} />
      </mesh>
      {/* Cozy warm wooden interior floor */}
      <mesh position={[0, 0.705, 0]} receiveShadow>
        <boxGeometry args={[5.85, 0.04, 4.45]} />
        <meshStandardMaterial map={textures.woodLogMap} color="#8a5a36" roughness={0.72} />
      </mesh>
      {/* Front wooden porch step leading right through the open door */}
      <mesh position={[0, 0.22, 2.65]} castShadow receiveShadow>
        <boxGeometry args={[2.05, 0.44, 0.78]} />
        <meshStandardMaterial map={textures.woodLogMap} color="#704528" roughness={0.82} />
      </mesh>
      {/* Woven crimson circular hearth rug */}
      <mesh position={[0, 0.73, -0.25]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.55, 24]} />
        <meshStandardMaterial color="#8f242e" roughness={0.95} />
      </mesh>

      {/* Hollow enterable cabin perimeter walls (leaving wide 1.86m open doorway!) */}
      {/* Back wall */}
      <mesh position={[0, 2.0, -2.25]} castShadow receiveShadow>
        <boxGeometry args={[6.0, 2.7, 0.18]} />
        <meshStandardMaterial map={variant === 'warm' ? textures.woodLogMap : undefined} color={wallColor} roughness={0.86} />
      </mesh>
      {/* Left wall */}
      <mesh position={[-2.95, 2.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 2.7, 4.6]} />
        <meshStandardMaterial map={variant === 'warm' ? textures.woodLogMap : undefined} color={wallColor} roughness={0.86} />
      </mesh>
      {/* Right wall */}
      <mesh position={[2.95, 2.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 2.7, 4.6]} />
        <meshStandardMaterial map={variant === 'warm' ? textures.woodLogMap : undefined} color={wallColor} roughness={0.86} />
      </mesh>
      {/* Front-left wall segment */}
      <mesh position={[-1.98, 2.0, 2.25]} castShadow receiveShadow>
        <boxGeometry args={[2.04, 2.7, 0.18]} />
        <meshStandardMaterial map={variant === 'warm' ? textures.woodLogMap : undefined} color={wallColor} roughness={0.86} />
      </mesh>
      {/* Front-right wall segment */}
      <mesh position={[1.98, 2.0, 2.25]} castShadow receiveShadow>
        <boxGeometry args={[2.04, 2.7, 0.18]} />
        <meshStandardMaterial map={variant === 'warm' ? textures.woodLogMap : undefined} color={wallColor} roughness={0.86} />
      </mesh>
      {/* Door lintel header above open doorway */}
      <mesh position={[0, 3.05, 2.25]} castShadow>
        <boxGeometry args={[2.0, 0.6, 0.2]} />
        <meshStandardMaterial color={wallColor} roughness={0.86} />
      </mesh>

      {/* Animated swinging wooden front door with wreath & lock indicator light! */}
      <group ref={doorRef} position={[-0.95, 1.72, 2.3]} rotation={[0, -Math.PI * 0.62, 0]}>
        <mesh position={[0.92, 0, 0]} castShadow>
          <boxGeometry args={[1.86, 2.02, 0.1]} />
          <meshStandardMaterial color="#4c2c16" roughness={0.82} />
        </mesh>
        <mesh position={[0.92, 0.36, 0.08]}>
          <torusGeometry args={[0.24, 0.06, 8, 16]} />
          <meshStandardMaterial color="#1f5433" roughness={0.86} />
        </mesh>
        <mesh position={[0.92, 0.56, 0.12]}>
          <boxGeometry args={[0.14, 0.08, 0.05]} />
          <meshStandardMaterial color="#c8202c" />
        </mesh>
        {/* Brass door handle + glowing lock status indicator */}
        <mesh position={[1.66, -0.04, 0.08]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial
            color={isLocked ? '#ff5460' : '#e6bf5e'}
            emissive={isLocked ? '#ff2a3c' : '#80f5a8'}
            emissiveIntensity={isLocked ? 2.4 : 0.4}
            metalness={isLocked ? 0.2 : 0.85}
            toneMapped={false}
          />
        </mesh>
      </group>
      {/* Warm porch lantern flanking the open door */}
      <mesh position={[1.15, 2.15, 2.45]}>
        <sphereGeometry args={[0.11, 8, 8]} />
        <meshStandardMaterial color="#ffe4a3" emissive="#ffa83d" emissiveIntensity={2.1} toneMapped={false} />
      </mesh>

      {/* Roaring Burning Fireplace & Chimney inside every cabin! */}
      <CabinFireplace />

      {/* Two cozy sittable fireside armchairs angled toward the flames */}
      <FiresideArmchair position={[-1.35, 0.71, -0.35]} rotationY={Math.PI * 0.76} />
      <FiresideArmchair position={[1.35, 0.71, -0.35]} rotationY={-Math.PI * 0.76} />

      {/* Overhanging pitched gable roof */}
      <mesh position={[0, 3.85, 1.35]} rotation={[0.62, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.0, 0.28, 3.7]} />
        <meshStandardMaterial map={textures.roofSlateMap} roughness={0.8} />
      </mesh>
      <mesh position={[0, 3.85, -1.35]} rotation={[-0.62, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.0, 0.28, 3.7]} />
        <meshStandardMaterial map={textures.roofSlateMap} roughness={0.8} />
      </mesh>
      <mesh position={[0, 4.08, 1.32]} rotation={[0.62, 0, 0]} receiveShadow>
        <boxGeometry args={[7.15, 0.32, 3.78]} />
        <meshStandardMaterial color="#e6f0fa" roughness={0.92} />
      </mesh>
      <mesh position={[0, 4.08, -1.32]} rotation={[-0.62, 0, 0]} receiveShadow>
        <boxGeometry args={[7.15, 0.32, 3.78]} />
        <meshStandardMaterial color="#e6f0fa" roughness={0.92} />
      </mesh>

      {/* Gable end triangles */}
      <mesh position={[2.95, 3.85, 0]} rotation={[0, Math.PI / 2, 0]}>
        <coneGeometry args={[2.32, 1.9, 4]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>
      <mesh position={[-2.95, 3.85, 0]} rotation={[0, Math.PI / 2, 0]}>
        <coneGeometry args={[2.32, 1.9, 4]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} />
      </mesh>

      {/* Exterior roof chimney directly aligned over the indoor fireplace */}
      <mesh position={[0, 4.4, -1.84]} castShadow>
        <boxGeometry args={[1.05, 2.8, 0.92]} />
        <meshStandardMaterial map={textures.brickMap} roughness={0.92} />
      </mesh>
      <mesh position={[0, 5.88, -1.84]}>
        <boxGeometry args={[1.2, 0.2, 1.08]} />
        <meshStandardMaterial color="#e6f0fa" roughness={0.92} />
      </mesh>

      {/* Glowing front windows flanking the open doorway */}
      {[-1.95, 1.95].map((wx, i) => (
        <group key={i} position={[wx, 2.05, 2.36]}>
          <mesh>
            <planeGeometry args={[1.25, 1.15]} />
            <meshStandardMaterial
              map={textures.windowGlowMap}
              emissive="#ffaa42"
              emissiveIntensity={0.4 + nightFactor * 1.35}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, -0.62, 0.09]}>
            <boxGeometry args={[1.45, 0.1, 0.22]} />
            <meshStandardMaterial color="#40291a" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Roofline warm string lights */}
      {[-3.0, -2.0, -1.0, 0, 1.0, 2.0, 3.0].map((lx, i) => (
        <mesh key={i} position={[lx, 2.86, 2.75]}>
          <sphereGeometry args={[0.065, 6, 6]} />
          <meshBasicMaterial color={i % 2 === 0 ? '#ffd778' : '#ffecd2'} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

export function VillageBuildings({ nightFactor = 1 }: { nightFactor?: number }) {
  const textures = useMemo(() => getProceduralTextures(), []);
  const danceRingRef = useRef<THREE.Mesh>(null);
  const clockHandRef = useRef<THREE.Mesh>(null);
  const coinRef = useRef<THREE.Mesh>(null);
  const coinAnim = useRef(0);
  const wishingCoinNonce = useWorldStore((s) => s.wishingCoinNonce);
  const lastCoinNonce = useRef(0);
  const musicPlaying = useWorldStore((s) => s.music.isPlaying);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (danceRingRef.current) {
      const mat = danceRingRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = musicPlaying ? 1.2 + Math.sin(t * 5.2) * 0.6 : 0.45;
      danceRingRef.current.rotation.z = t * (musicPlaying ? 0.35 : 0.08);
    }
    if (clockHandRef.current) {
      clockHandRef.current.rotation.z = -t * 0.08;
    }

    if (wishingCoinNonce !== lastCoinNonce.current && wishingCoinNonce > 0) {
      lastCoinNonce.current = wishingCoinNonce;
      coinAnim.current = 1.0;
    }
    if (coinRef.current) {
      if (coinAnim.current > 0) {
        coinAnim.current = Math.max(0, coinAnim.current - delta * 1.15);
        const p = 1 - coinAnim.current;
        coinRef.current.visible = true;
        coinRef.current.position.set(0, 1.05 + Math.sin(p * Math.PI) * 1.8 - p * 0.7, (1 - p) * 1.1);
        coinRef.current.rotation.x = p * Math.PI * 6;
      } else {
        coinRef.current.visible = false;
      }
    }
  });

  return (
    <group>
      {/* 1. Six Snow-Covered Village Cabins */}
      {CABIN_LAYOUT.map((c, idx) => (
        <AlpineCabin
          key={idx}
          cabinIndex={idx}
          position={[c.x, getTerrainHeight(c.x, c.z), c.z]}
          rotY={c.rotY}
          scale={c.scale}
          variant={c.variant}
          nightFactor={nightFactor}
        />
      ))}

      {/* 2. Hearth & Pine Christmas Café */}
      <group position={[CAFE_POS[0], getTerrainHeight(CAFE_POS[0], CAFE_POS[1]), CAFE_POS[1]]} rotation={[0, CAFE_ROT_Y, 0]}>
        <group position={[-2.5, 0, -1.5]}>
          {/* Chalet body */}
          <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[8.4, 4.4, 5.8]} />
            <meshStandardMaterial map={textures.woodLogMap} color="#7c4e2e" roughness={0.82} />
          </mesh>
          {/* Large warm café glass storefront */}
          <mesh position={[0, 1.65, 2.93]}>
            <planeGeometry args={[6.4, 2.4]} />
            <meshStandardMaterial
              map={textures.windowGlowMap}
              emissive="#ffae44"
              emissiveIntensity={0.6 + nightFactor * 1.6}
              toneMapped={false}
            />
          </mesh>
          {/* Striped awning */}
          <mesh position={[0, 3.1, 3.6]} rotation={[0.42, 0, 0]} castShadow>
            <boxGeometry args={[7.4, 0.14, 1.9]} />
            <meshStandardMaterial color="#8f1e29" roughness={0.7} />
          </mesh>
          {/* Pitched snowy roof */}
          <mesh position={[0, 5.2, 1.6]} rotation={[0.56, 0, 0]} castShadow>
            <boxGeometry args={[9.4, 0.3, 4.4]} />
            <meshStandardMaterial map={textures.roofSlateMap} />
          </mesh>
          <mesh position={[0, 5.2, -1.6]} rotation={[-0.56, 0, 0]} castShadow>
            <boxGeometry args={[9.4, 0.3, 4.4]} />
            <meshStandardMaterial map={textures.roofSlateMap} />
          </mesh>
          <mesh position={[0, 5.42, 1.56]} rotation={[0.56, 0, 0]}>
            <boxGeometry args={[9.5, 0.32, 4.46]} />
            <meshStandardMaterial color="#e8f1fa" roughness={0.92} />
          </mesh>
          <mesh position={[0, 5.42, -1.56]} rotation={[-0.56, 0, 0]}>
            <boxGeometry args={[9.5, 0.32, 4.46]} />
            <meshStandardMaterial color="#e8f1fa" roughness={0.92} />
          </mesh>
          {/* Glowing café interior light spill */}
          <pointLight position={[0, 2.2, 4.4]} color="#ffb35c" intensity={22} distance={15} decay={2} />
        </group>

        {/* Café outdoor serving bar + steaming hot cocoa Seller (Clara) */}
        <group position={[-0.3, 0, 2.2]} rotation={[0, 0.15, 0]}>
          {/* Cozy wooden service counter */}
          <mesh position={[0, 0.52, 0.52]} castShadow receiveShadow>
            <boxGeometry args={[2.3, 1.04, 0.62]} />
            <meshStandardMaterial color="#6e4124" roughness={0.78} />
          </mesh>
          <mesh position={[0, 1.06, 0.52]}>
            <boxGeometry args={[2.45, 0.1, 0.72]} />
            <meshStandardMaterial map={textures.woodLogMap} roughness={0.62} />
          </mesh>
          {/* Cocoa mugs ready on serving counter */}
          {[-0.55, 0.48].map((mx, mi) => (
            <mesh key={mi} position={[mx, 1.18, 0.56]}>
              <cylinderGeometry args={[0.08, 0.072, 0.15, 12]} />
              <meshStandardMaterial color={mi === 0 ? '#b8242e' : '#1f613d'} roughness={0.35} />
            </mesh>
          ))}
          <group position={[0, 0.14, 0]}>
            <CharacterAvatar
              appearance={SELLER_CLARA_CAFE}
              username="Clara · Café"
              showNameplate
              movementState="idle"
              emote="hot_cocoa"
              onSelect={() => {
                const st = useWorldStore.getState();
                st.setLocalEmote('hot_cocoa');
                multiplayerClient.sendEmote('hot_cocoa');
                audioEngine.playChime('wish');
                st.pushToast('Clara · Hearth & Pine', 'Fresh hot chocolate served with marshmallows!', 'gold');
              }}
            />
          </group>
        </group>

        {/* Outdoor heated café bistro tables + steaming hot cocoa mugs + proper sittable chairs */}
        {CAFE_TABLES.map(([tx, tz], i) => (
          <group key={i} position={[tx, 0, tz]}>
            <mesh position={[0, 0.4, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.14, 0.8, 8]} />
              <meshStandardMaterial color="#1f252c" metalness={0.7} />
            </mesh>
            <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.68, 0.68, 0.08, 16]} />
              <meshStandardMaterial map={textures.woodLogMap} roughness={0.7} />
            </mesh>
            {/* Ceramic hot cocoa mug */}
            <mesh position={[0.15, 0.94, 0.05]}>
              <cylinderGeometry args={[0.09, 0.08, 0.16, 12]} />
              <meshStandardMaterial color="#b8242e" roughness={0.35} />
            </mesh>
            <mesh position={[0.15, 1.01, 0.05]}>
              <cylinderGeometry args={[0.075, 0.075, 0.02, 12]} />
              <meshStandardMaterial color="#5c3317" roughness={0.3} />
            </mesh>
            {/* Two defined bistro chairs facing the table */}
            {[-0.95, 0.95].map((cx, ci) => (
              <group key={ci} position={[cx, 0, 0]} rotation={[0, cx < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
                {/* Chair legs */}
                {[
                  [-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19],
                ].map(([lx, lz], li) => (
                  <mesh key={li} position={[lx, 0.24, lz]} castShadow>
                    <boxGeometry args={[0.055, 0.48, 0.055]} />
                    <meshStandardMaterial color="#232830" metalness={0.65} roughness={0.4} />
                  </mesh>
                ))}
                {/* Wooden seat cushion */}
                <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
                  <boxGeometry args={[0.48, 0.07, 0.46]} />
                  <meshStandardMaterial map={textures.woodLogMap} color="#7d4f2c" roughness={0.72} />
                </mesh>
                {/* Crimson padded cushion top */}
                <mesh position={[0, 0.525, 0.01]}>
                  <boxGeometry args={[0.42, 0.035, 0.4]} />
                  <meshStandardMaterial color="#8f1e28" roughness={0.85} />
                </mesh>
                {/* Backrest uprights & slat */}
                <mesh position={[-0.19, 0.78, -0.2]} castShadow>
                  <boxGeometry args={[0.05, 0.58, 0.05]} />
                  <meshStandardMaterial color="#232830" metalness={0.65} roughness={0.4} />
                </mesh>
                <mesh position={[0.19, 0.78, -0.2]} castShadow>
                  <boxGeometry args={[0.05, 0.58, 0.05]} />
                  <meshStandardMaterial color="#232830" metalness={0.65} roughness={0.4} />
                </mesh>
                <mesh position={[0, 0.92, -0.2]} castShadow>
                  <boxGeometry args={[0.46, 0.24, 0.06]} />
                  <meshStandardMaterial map={textures.woodLogMap} color="#6b4225" roughness={0.75} />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* 3. Music & Dance Pavilion (Octagonal Illuminated Gazebo) */}
      <group position={[DANCE_CENTER[0], getTerrainHeight(DANCE_CENTER[0], DANCE_CENTER[1]), DANCE_CENTER[1]]}>
        {/* Raised octagonal deck */}
        <mesh position={[0, 0.16, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[DANCE_RADIUS, DANCE_RADIUS + 0.35, 0.34, 8]} />
          <meshStandardMaterial map={textures.woodLogMap} roughness={0.62} />
        </mesh>
        {/* Glowing dance floor ring inlay */}
        <mesh ref={danceRingRef} position={[0, 0.34, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.2, 5.2, 32]} />
          <meshStandardMaterial
            color="#f5c76e"
            emissive="#ffaa3d"
            emissiveIntensity={0.65}
            transparent
            opacity={0.75}
            roughness={0.25}
          />
        </mesh>
        {/* Eight gazebo columns */}
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
          const r = DANCE_RADIUS - 0.55;
          return (
            <group key={i} position={[Math.cos(a) * r, 0.3, Math.sin(a) * r]}>
              <mesh position={[0, 2.2, 0]} castShadow>
                <cylinderGeometry args={[0.14, 0.17, 4.4, 8]} />
                <meshStandardMaterial color="#f0ece3" roughness={0.65} />
              </mesh>
              <mesh position={[0, 4.0, 0]}>
                <sphereGeometry args={[0.16, 10, 10]} />
                <meshStandardMaterial color="#ffe2a3" emissive="#ffb048" emissiveIntensity={2.1} toneMapped={false} />
              </mesh>
            </group>
          );
        })}
        {/* Pavilion roof dome */}
        <mesh position={[0, 5.65, 0]} castShadow>
          <coneGeometry args={[DANCE_RADIUS + 0.65, 2.35, 8]} />
          <meshStandardMaterial map={textures.roofSlateMap} roughness={0.8} />
        </mesh>
        <mesh position={[0, 6.0, 0]}>
          <coneGeometry args={[DANCE_RADIUS + 0.5, 2.1, 8]} />
          <meshStandardMaterial color="#e4eff9" roughness={0.92} />
        </mesh>
        {/* Center chandelier */}
        <mesh position={[0, 4.25, 0]}>
          <sphereGeometry args={[0.38, 12, 12]} />
          <meshStandardMaterial color="#fff3cf" emissive="#ffb852" emissiveIntensity={2.5} toneMapped={false} />
        </mesh>
        <pointLight position={[0, 3.8, 0]} color="#ffc87d" intensity={28} distance={18} decay={2} />
      </group>

      {/* 4. Santa's Workshop */}
      <group
        position={[WORKSHOP_POS[0], getTerrainHeight(WORKSHOP_POS[0], WORKSHOP_POS[1]), WORKSHOP_POS[1]]}
        rotation={[0, -0.58, 0]}
      >
        <group position={[1.5, 0, -2.5]}>
          <mesh position={[0, 2.7, 0]} castShadow receiveShadow>
            <boxGeometry args={[9.8, 5.4, 6.8]} />
            <meshStandardMaterial color="#871c22" roughness={0.78} />
          </mesh>
          {/* Snow-covered roof */}
          <mesh position={[0, 6.2, 1.9]} rotation={[0.56, 0, 0]} castShadow>
            <boxGeometry args={[10.8, 0.35, 5.2]} />
            <meshStandardMaterial color="#e9f2fc" roughness={0.9} />
          </mesh>
          <mesh position={[0, 6.2, -1.9]} rotation={[-0.56, 0, 0]} castShadow>
            <boxGeometry args={[10.8, 0.35, 5.2]} />
            <meshStandardMaterial color="#e9f2fc" roughness={0.9} />
          </mesh>
          {/* Candy-cane entrance pillars */}
          {[-1.55, 1.55].map((px, i) => (
            <mesh key={i} position={[px, 2.0, 3.7]} castShadow>
              <cylinderGeometry args={[0.24, 0.24, 4.0, 14]} />
              <meshStandardMaterial map={textures.candyStripeMap} roughness={0.35} />
            </mesh>
          ))}
          {/* Giant glowing workshop clock */}
          <group position={[0, 4.65, 3.45]}>
            <mesh>
              <cylinderGeometry args={[0.92, 0.92, 0.14, 24]} />
              <meshStandardMaterial color="#d8ab4a" metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.78, 0.78, 0.05, 24]} />
              <meshStandardMaterial color="#fff8e3" emissive="#ffd985" emissiveIntensity={0.95} />
            </mesh>
            <mesh ref={clockHandRef} position={[0, 0.18, 0.13]}>
              <boxGeometry args={[0.07, 0.56, 0.04]} />
              <meshStandardMaterial color="#2a1d14" />
            </mesh>
          </group>
          {/* Warm glowing side windows */}
          {[-3.2, 3.2].map((wx, i) => (
            <mesh key={i} position={[wx, 2.2, 3.43]}>
              <planeGeometry args={[1.6, 1.8]} />
              <meshStandardMaterial
                map={textures.windowGlowMap}
                emissive="#ffaa42"
                emissiveIntensity={0.6 + nightFactor * 1.45}
                toneMapped={false}
              />
            </mesh>
          ))}
          {/* Double red workshop door */}
          <mesh position={[0, 1.65, 3.42]}>
            <boxGeometry args={[2.2, 3.3, 0.14]} />
            <meshStandardMaterial color="#28593c" roughness={0.75} />
          </mesh>
          {/* Workshop Seller (Pepper · Toymaker) greeting outside candy-cane doors */}
          <group position={[2.25, 0, 4.35]} rotation={[0, -0.35, 0]}>
            <CharacterAvatar
              appearance={SELLER_PEPPER_WORKSHOP}
              username="Pepper · Workshop"
              showNameplate
              movementState="idle"
              emote="wave"
              onSelect={() => {
                const st = useWorldStore.getState();
                st.triggerFireworks();
                multiplayerClient.triggerFireworks();
                audioEngine.playChime('celebrate');
                st.pushToast('Pepper · Toymaker', 'Happy holidays! Launching workshop fireworks!', 'gold');
              }}
            />
          </group>
          <pointLight position={[0, 3.2, 5.2]} color="#ffbf6b" intensity={22} distance={18} decay={2} />
        </group>

        {/* Parked Santa Sleigh right outside Workshop */}
        <group position={[-4.5, 0.35, 3.2]} rotation={[0, 0.45, 0]}>
          {/* Runners */}
          {[-0.65, 0.65].map((rx, i) => (
            <mesh key={i} position={[rx, -0.15, 0]}>
              <boxGeometry args={[0.09, 0.1, 3.1]} />
              <meshStandardMaterial color="#d4a74a" metalness={0.85} roughness={0.22} />
            </mesh>
          ))}
          {/* Red sleigh body */}
          <mesh position={[0, 0.45, 0]} castShadow>
            <boxGeometry args={[1.45, 0.85, 2.5]} />
            <meshStandardMaterial color="#a61924" roughness={0.35} metalness={0.25} />
          </mesh>
          {/* Gold trim seat */}
          <mesh position={[0, 0.82, -0.75]} castShadow>
            <boxGeometry args={[1.48, 0.65, 0.45]} />
            <meshStandardMaterial color="#d8a846" metalness={0.78} roughness={0.3} />
          </mesh>
          {/* Front lantern */}
          <mesh position={[0, 0.95, 1.32]}>
            <sphereGeometry args={[0.14, 10, 10]} />
            <meshStandardMaterial color="#ffe5a3" emissive="#ffae42" emissiveIntensity={2.3} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* 5. Gift Exchange Kiosk */}
      <group
        position={[GIFT_KIOSK_POS[0] + 1.5, getTerrainHeight(GIFT_KIOSK_POS[0] + 1.5, GIFT_KIOSK_POS[1]), GIFT_KIOSK_POS[1]]}
        rotation={[0, -Math.PI * 0.42, 0]}
      >
        <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.2, 1.2, 2.2]} />
          <meshStandardMaterial color="#7d1f26" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.24, 0]} castShadow>
          <boxGeometry args={[4.5, 0.14, 2.5]} />
          <meshStandardMaterial map={textures.woodLogMap} roughness={0.7} />
        </mesh>
        {[-1.85, 1.85].map((px, i) => (
          <mesh key={i} position={[px, 2.1, -0.85]}>
            <cylinderGeometry args={[0.1, 0.1, 3.0, 8]} />
            <meshStandardMaterial color="#f0ece1" roughness={0.65} />
          </mesh>
        ))}
        <mesh position={[0, 3.55, 0]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[4.7, 0.2, 2.8]} />
          <meshStandardMaterial color="#1d5939" roughness={0.78} />
        </mesh>
        <mesh position={[0, 3.7, 0]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[4.75, 0.18, 2.85]} />
          <meshStandardMaterial color="#e8f1fa" roughness={0.9} />
        </mesh>
        {/* Display wrapped boxes on counter */}
        <mesh position={[-1.1, 1.55, 0.2]}>
          <boxGeometry args={[0.52, 0.52, 0.52]} />
          <meshStandardMaterial color="#d4a03d" metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[0.2, 1.48, 0.3]}>
          <boxGeometry args={[0.42, 0.38, 0.42]} />
          <meshStandardMaterial color="#c8202c" roughness={0.45} />
        </mesh>
        <mesh position={[1.2, 1.58, 0.15]}>
          <boxGeometry args={[0.55, 0.58, 0.55]} />
          <meshStandardMaterial color="#214678" roughness={0.45} />
        </mesh>
        {/* Gift Shop Seller (Noel) standing warmly behind the counter! */}
        <group position={[0, 0.24, -1.45]} rotation={[0, 0, 0]}>
          <CharacterAvatar
            appearance={SELLER_NOEL_GIFTS}
            username="Noel · Gifts"
            showNameplate
            movementState="idle"
            emote="wave"
            onSelect={() => {
              useWorldStore.getState().setActivePanel('gifts');
            }}
          />
        </group>
        <pointLight position={[0, 2.6, 0.6]} color="#ffc97a" intensity={16} distance={11} decay={2} />
      </group>

      {/* 6. Christmas Photo Booth */}
      <group position={[PHOTO_BOOTH_POS[0], getTerrainHeight(PHOTO_BOOTH_POS[0], PHOTO_BOOTH_POS[1]), PHOTO_BOOTH_POS[1]]}>
        {/* Illuminated candy-striped arch */}
        <mesh position={[-1.7, 1.7, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.18, 3.4, 14]} />
          <meshStandardMaterial map={textures.candyStripeMap} roughness={0.35} />
        </mesh>
        <mesh position={[1.7, 1.7, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.18, 3.4, 14]} />
          <meshStandardMaterial map={textures.candyStripeMap} roughness={0.35} />
        </mesh>
        <mesh position={[0, 3.4, 0]}>
          <torusGeometry args={[1.7, 0.19, 12, 32, Math.PI]} />
          <meshStandardMaterial map={textures.candyStripeMap} roughness={0.35} />
        </mesh>
        {/* Golden garland lights around arch */}
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 8) * Math.PI;
          return (
            <mesh key={i} position={[Math.cos(a) * 1.9, 3.4 + Math.sin(a) * 1.9, 0.18]}>
              <sphereGeometry args={[0.09, 8, 8]} />
              <meshBasicMaterial color="#ffe49e" toneMapped={false} />
            </mesh>
          );
        })}
        {/* Frosted backdrop */}
        <mesh position={[0, 1.65, -0.45]}>
          <planeGeometry args={[3.1, 3.2]} />
          <meshStandardMaterial
            color="#1c3559"
            emissive="#1a3d6b"
            emissiveIntensity={0.4}
            roughness={0.5}
          />
        </mesh>
        {/* Photo Booth Host (Ivy) welcoming visitors beside the arch */}
        <group position={[2.45, 0, 0.75]} rotation={[0, -0.5, 0]}>
          <CharacterAvatar
            appearance={SELLER_IVY_PHOTOS}
            username="Ivy · Photos"
            showNameplate
            movementState="idle"
            emote="wave"
            onSelect={() => {
              useWorldStore.getState().setActivePanel('photo');
            }}
          />
        </group>
        {/* Spotlight warm glow */}
        <pointLight position={[0, 3.2, 1.8]} color="#ffe0ad" intensity={18} distance={9} decay={2} />
      </group>

      {/* 7. Starlight Wishing Well */}
      <group position={[WISHING_WELL_POS[0], getTerrainHeight(WISHING_WELL_POS[0], WISHING_WELL_POS[1]), WISHING_WELL_POS[1]]}>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.15, 1.25, 1.04, 12]} />
          <meshStandardMaterial map={textures.brickMap} color="#9299a3" roughness={0.92} />
        </mesh>
        {/* Glowing icy water surface */}
        <mesh position={[0, 0.92, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.92, 16]} />
          <meshStandardMaterial
            color="#6cbde6"
            emissive="#2d8cc9"
            emissiveIntensity={0.85}
            roughness={0.1}
            metalness={0.5}
          />
        </mesh>
        {/* Wooden roof supports */}
        {[-1.02, 1.02].map((px, i) => (
          <mesh key={i} position={[px, 1.65, 0]} castShadow>
            <boxGeometry args={[0.14, 1.9, 0.14]} />
            <meshStandardMaterial color="#4e301a" roughness={0.85} />
          </mesh>
        ))}
        <mesh position={[0, 2.72, 0]} castShadow>
          <coneGeometry args={[1.65, 1.15, 4]} />
          <meshStandardMaterial map={textures.roofSlateMap} roughness={0.8} />
        </mesh>
        <mesh position={[0, 2.95, 0]}>
          <coneGeometry args={[1.55, 0.95, 4]} />
          <meshStandardMaterial color="#e6f0fa" roughness={0.92} />
        </mesh>
        {/* Animated tossed golden wishing coin */}
        <mesh ref={coinRef} visible={false}>
          <cylinderGeometry args={[0.09, 0.09, 0.02, 12]} />
          <meshStandardMaterial color="#ffdf6e" emissive="#ffb829" emissiveIntensity={1.6} metalness={0.95} roughness={0.15} />
        </mesh>
        <pointLight position={[0, 1.5, 0]} color="#88d2ff" intensity={10} distance={8} decay={2} />
      </group>
    </group>
  );
}
