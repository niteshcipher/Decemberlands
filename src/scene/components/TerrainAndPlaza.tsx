'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import {
  CAFE_POS,
  DANCE_CENTER,
  GIFT_KIOSK_POS,
  LAKE_CENTER,
  LAKE_RX,
  LAKE_RZ,
  LAMP_POSTS,
  PHOTO_BOOTH_POS,
  PLAZA_BENCHES,
  WISHING_WELL_POS,
  WORKSHOP_POS,
  getTerrainHeight,
} from '@/shared/worldConfig';
import { getProceduralTextures } from '../textures';

const WALKWAY_TARGETS: Array<[number, number]> = [
  [CAFE_POS[0] + 4.5, CAFE_POS[1] + 2.5],
  [DANCE_CENTER[0] + 4.8, DANCE_CENTER[1] - 3],
  [GIFT_KIOSK_POS[0] - 2.2, GIFT_KIOSK_POS[1] - 0.5],
  [WORKSHOP_POS[0] - 3.5, WORKSHOP_POS[1] + 4.5],
  [LAKE_CENTER[0] - 10, LAKE_CENTER[1] - 3.8],
  [PHOTO_BOOTH_POS[0], PHOTO_BOOTH_POS[1] - 3],
  [WISHING_WELL_POS[0], WISHING_WELL_POS[1] + 2.2],
];

export function TerrainAndPlaza() {
  const textures = useMemo(() => getProceduralTextures(), []);

  // Displaced sculpted snow ground mesh
  const groundGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(170, 170, 120, 120);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, getTerrainHeight(x, z));
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Alpine mountain ring framing the entire horizon
  const mountains = useMemo(() => {
    const list: Array<{ x: number; z: number; r: number; h: number; rot: number }> = [];
    const count = 28;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (i % 2) * 0.04;
      const dist = 86 + (i % 3) * 14;
      list.push({
        x: Math.cos(ang) * dist,
        z: Math.sin(ang) * dist,
        r: 18 + (i % 4) * 6,
        h: 28 + ((i * 7) % 5) * 9,
        rot: i * 1.3,
      });
    }
    return list;
  }, []);

  // Lamppost positions come from single source of truth LAMP_POSTS
  const lamps = useMemo<Array<[number, number, number]>>(
    () => LAMP_POSTS.map(([x, z]) => [x, getTerrainHeight(x, z), z]),
    []
  );

  // Cobblestone flagstone stepping stones along radial walkways
  const steppingStones = useMemo(() => {
    const stones: Array<{ x: number; y: number; z: number; s: number; r: number }> = [];
    for (const [tx, tz] of WALKWAY_TARGETS) {
      const len = Math.hypot(tx, tz);
      const start = 12.2;
      const steps = Math.max(3, Math.floor((len - start) / 1.55));
      for (let i = 0; i <= steps; i++) {
        const f = (start + (i / steps) * (len - start)) / len;
        const x = tx * f + Math.sin(i * 1.9) * 0.22;
        const z = tz * f + Math.cos(i * 1.7) * 0.22;
        stones.push({
          x,
          y: getTerrainHeight(x, z) + 0.03,
          z,
          s: 0.65 + (i % 3) * 0.14,
          r: i * 0.9,
        });
      }
    }
    return stones;
  }, []);

  // Plaza wooden benches come from single source of truth PLAZA_BENCHES
  const benches = PLAZA_BENCHES;

  return (
    <group>
      {/* Main snowy ground terrain */}
      <mesh geometry={groundGeo} receiveShadow>
        <meshStandardMaterial
          map={textures.snowMap}
          bumpMap={textures.snowBump}
          bumpScale={0.18}
          color="#dce7f4"
          roughness={0.86}
          metalness={0.04}
        />
      </mesh>

      {/* Central cobblestone circular plaza */}
      <mesh position={[0, 0.045, 0]} receiveShadow>
        <cylinderGeometry args={[12.5, 13.0, 0.1, 48]} />
        <meshStandardMaterial
          map={textures.cobbleMap}
          bumpMap={textures.cobbleBump}
          bumpScale={0.14}
          roughness={0.78}
          metalness={0.06}
        />
      </mesh>

      {/* Decorative plaza inner stone trim ring */}
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[12.0, 12.6, 56]} />
        <meshStandardMaterial color="#b9c6d4" roughness={0.85} />
      </mesh>

      {/* Inner gold inlay compass ring around Hero Tree */}
      <mesh position={[0, 0.105, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.8, 6.02, 48]} />
        <meshStandardMaterial
          color="#c89e4a"
          roughness={0.35}
          metalness={0.75}
          emissive="#634210"
          emissiveIntensity={0.4}
        />
      </mesh>

      {/* Radial stone walkways */}
      {steppingStones.map((st, idx) => (
        <mesh
          key={idx}
          position={[st.x, st.y, st.z]}
          rotation={[0, st.r, 0]}
          receiveShadow
        >
          <cylinderGeometry args={[st.s * 0.65, st.s * 0.72, 0.08, 7]} />
          <meshStandardMaterial color="#7b838e" roughness={0.86} />
        </mesh>
      ))}

      {/* Ornate Victorian Plaza & Village Lampposts */}
      {lamps.map(([x, y, z], idx) => (
        <group key={idx} position={[x, y, z]}>
          {/* Cast iron base */}
          <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.16, 0.28, 0.4, 8]} />
            <meshStandardMaterial color="#1f252c" metalness={0.75} roughness={0.35} />
          </mesh>
          {/* Pole */}
          <mesh position={[0, 1.95, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.09, 3.2, 8]} />
            <meshStandardMaterial color="#1f252c" metalness={0.75} roughness={0.35} />
          </mesh>
          {/* Festive wreath bow on plaza poles */}
          {idx < 8 && (
            <group position={[0, 2.3, 0]}>
              <mesh>
                <torusGeometry args={[0.24, 0.07, 8, 16]} />
                <meshStandardMaterial color="#1e4d2e" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.22, 0.08]}>
                <boxGeometry args={[0.18, 0.1, 0.08]} />
                <meshStandardMaterial color="#b51c27" roughness={0.6} />
              </mesh>
            </group>
          )}
          {/* Lantern housing */}
          <mesh position={[0, 3.68, 0]}>
            <cylinderGeometry args={[0.22, 0.14, 0.48, 6]} />
            <meshStandardMaterial
              color="#ffe6a3"
              emissive="#ffae42"
              emissiveIntensity={2.1}
              toneMapped={false}
            />
          </mesh>
          {/* Lantern roof cap */}
          <mesh position={[0, 4.02, 0]} castShadow>
            <coneGeometry args={[0.32, 0.28, 6]} />
            <meshStandardMaterial color="#1a2026" metalness={0.7} roughness={0.4} />
          </mesh>
          {/* Snow tuft on cap */}
          <mesh position={[0, 4.12, 0]}>
            <coneGeometry args={[0.22, 0.14, 6]} />
            <meshStandardMaterial color="#e8f1fa" roughness={0.9} />
          </mesh>
          {/* Warm bokeh glow halo */}
          <sprite position={[0, 3.68, 0]} scale={[2.6, 2.6, 1]}>
            <spriteMaterial
              map={textures.glowSprite}
              color="#ffbc5e"
              transparent
              opacity={0.55}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        </group>
      ))}

      {/* Warm plaza fill lights (optimized — only 4 key lights around plaza) */}
      <pointLight position={[8, 4.2, 8]} color="#ffb861" intensity={16} distance={22} decay={2} />
      <pointLight position={[-8, 4.2, 8]} color="#ffb861" intensity={16} distance={22} decay={2} />
      <pointLight position={[8, 4.2, -8]} color="#ffb861" intensity={14} distance={22} decay={2} />
      <pointLight position={[-8, 4.2, -8]} color="#ffb861" intensity={14} distance={22} decay={2} />

      {/* Festive wooden plaza benches with snow */}
      {benches.map((b) => (
        <group key={b.id} position={[b.x, b.y, b.z]} rotation={[0, b.rotY, 0]}>
          {/* Legs */}
          <mesh position={[-0.75, 0.24, 0]} castShadow>
            <boxGeometry args={[0.1, 0.48, 0.5]} />
            <meshStandardMaterial color="#1d2228" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0.75, 0.24, 0]} castShadow>
            <boxGeometry args={[0.1, 0.48, 0.5]} />
            <meshStandardMaterial color="#1d2228" metalness={0.7} roughness={0.4} />
          </mesh>
          {/* Seat */}
          <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.85, 0.08, 0.54]} />
            <meshStandardMaterial map={textures.woodLogMap} roughness={0.82} />
          </mesh>
          {/* Backrest */}
          <mesh position={[0, 0.85, -0.22]} rotation={[0.16, 0, 0]} castShadow>
            <boxGeometry args={[1.85, 0.42, 0.07]} />
            <meshStandardMaterial map={textures.woodLogMap} roughness={0.82} />
          </mesh>
          {/* Soft snow dusting on bench top */}
          <mesh position={[0, 0.535, 0.05]}>
            <boxGeometry args={[1.7, 0.04, 0.34]} />
            <meshStandardMaterial color="#e6f0fa" roughness={0.92} />
          </mesh>
        </group>
      ))}

      {/* Mirror Frozen Lake */}
      <group position={[LAKE_CENTER[0], -0.04, LAKE_CENTER[1]]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[LAKE_RX, LAKE_RZ, 1]} receiveShadow>
          <circleGeometry args={[1, 48]} />
          <meshStandardMaterial
            map={textures.iceMap}
            roughnessMap={textures.iceRoughness}
            roughness={0.14}
            metalness={0.28}
            color="#a9d8f0"
            emissive="#1a3b58"
            emissiveIntensity={0.28}
          />
        </mesh>
        {/* Wooden pier jutting onto the lake */}
        <group position={[-LAKE_RX + 1.8, 0.28, -2.5]} rotation={[0, 0.2, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[4.6, 0.16, 2.2]} />
            <meshStandardMaterial map={textures.woodLogMap} roughness={0.85} />
          </mesh>
          {[-1.8, 0, 1.8].map((px, i) => (
            <group key={i}>
              <mesh position={[px, -0.1, -0.95]}>
                <cylinderGeometry args={[0.1, 0.1, 0.85, 8]} />
                <meshStandardMaterial color="#3c2a1b" roughness={0.9} />
              </mesh>
              <mesh position={[px, -0.1, 0.95]}>
                <cylinderGeometry args={[0.1, 0.1, 0.85, 8]} />
                <meshStandardMaterial color="#3c2a1b" roughness={0.9} />
              </mesh>
            </group>
          ))}
          {/* Pier corner lantern */}
          <mesh position={[2.0, 0.65, 0.95]}>
            <cylinderGeometry args={[0.07, 0.08, 1.1, 8]} />
            <meshStandardMaterial color="#252c35" metalness={0.7} />
          </mesh>
          <mesh position={[2.0, 1.25, 0.95]}>
            <sphereGeometry args={[0.14, 10, 10]} />
            <meshStandardMaterial color="#ffe49d" emissive="#ffa93d" emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* Distant snow-capped Alpine mountains */}
      {mountains.map((m, idx) => (
        <group key={idx} position={[m.x, -1.5, m.z]} rotation={[0, m.rot, 0]}>
          <mesh receiveShadow>
            <coneGeometry args={[m.r, m.h, 7]} />
            <meshStandardMaterial color="#25344c" roughness={0.95} flatShading />
          </mesh>
          {/* Snow cap */}
          <mesh position={[0, m.h * 0.28, 0]}>
            <coneGeometry args={[m.r * 0.56, m.h * 0.46, 7]} />
            <meshStandardMaterial color="#d4e2f2" roughness={0.88} flatShading />
          </mesh>
        </group>
      ))}

      {/* Snowbank boulders framing edges */}
      {[
        [-14, 3], [16, -2], [22, 12], [-24, -2], [-9, -20], [12, 19], [36, -2], [-34, 18],
      ].map(([x, z], idx) => (
        <mesh
          key={idx}
          position={[x, getTerrainHeight(x, z) + 0.15, z]}
          scale={[1.4 + (idx % 3) * 0.4, 0.65, 1.1 + (idx % 2) * 0.4]}
          receiveShadow
          castShadow
        >
          <dodecahedronGeometry args={[0.85, 1]} />
          <meshStandardMaterial color="#cbd9e8" roughness={0.92} />
        </mesh>
      ))}
    </group>
  );
}
