'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CABIN_LAYOUT, getTerrainHeight, isOnFrozenLake } from '@/shared/worldConfig';
import { useWorldStore } from '@/store/useWorldStore';
import { getProceduralTextures } from '../textures';

const SNOW_COUNT_MAP = {
  off: 0,
  light: 900,
  medium: 1900,
  heavy: 3100,
  blizzard: 4400,
} as const;

export function SnowAndParticles({
  playerPosRef,
}: {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
}) {
  const snowDensity = useWorldStore((s) => s.settings.snowDensity);
  const fireworksNonce = useWorldStore((s) => s.fireworksBurstNonce);
  const textures = useMemo(() => getProceduralTextures(), []);

  const count = SNOW_COUNT_MAP[snowDensity];
  const snowRef = useRef<THREE.Points>(null);

  const snowData = useMemo(() => {
    const max = 4400;
    const pos = new Float32Array(max * 3);
    const speed = new Float32Array(max);
    const drift = new Float32Array(max);
    for (let i = 0; i < max; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 68;
      pos[i * 3 + 1] = Math.random() * 28;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 68;
      speed[i] = 1.0 + Math.random() * 2.2;
      drift[i] = Math.random() * Math.PI * 2;
    }
    return { pos, speed, drift };
  }, []);

  const snowGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(snowData.pos.slice(0, count * 3), 3));
    return g;
  }, [count, snowData.pos]);

  // Rising chimney smoke puffs
  const smokeRef = useRef<THREE.InstancedMesh>(null);
  const chimneys = useMemo(
    () =>
      CABIN_LAYOUT.map((c) => {
        const lx = 0;
        const lz = -1.84 * c.scale;
        const cos = Math.cos(c.rotY);
        const sin = Math.sin(c.rotY);
        return {
          x: c.x + lx * cos + lz * sin,
          y: getTerrainHeight(c.x, c.z) + 5.95 * c.scale,
          z: c.z - lx * sin + lz * cos,
        };
      }),
    []
  );
  const smokeCount = chimneys.length * 8;

  // Footprints in snow (circular ring buffer)
  const FOOT_MAX = 48;
  const footRef = useRef<THREE.InstancedMesh>(null);
  const footState = useRef<{
    cursor: number;
    lastPos: THREE.Vector3;
    left: boolean;
    entries: Array<{ x: number; y: number; z: number; rot: number; life: number }>;
  }>({
    cursor: 0,
    lastPos: new THREE.Vector3(0, 0, 12.2),
    left: true,
    entries: Array.from({ length: FOOT_MAX }, () => ({ x: 0, y: -10, z: 0, rot: 0, life: 0 })),
  });

  // Fireworks burst system
  const FW_MAX = 140;
  const fwRef = useRef<THREE.Points>(null);
  const fwState = useRef({
    active: false,
    life: 0,
    vel: new Float32Array(FW_MAX * 3),
    pos: new Float32Array(FW_MAX * 3),
    col: new Float32Array(FW_MAX * 3),
  });
  const lastFwNonce = useRef(0);
  const fwGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FW_MAX * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(FW_MAX * 3), 3));
    return g;
  }, []);

  // Santa's glowing Sleigh crossing the sky
  const sleighRef = useRef<THREE.Group>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (fireworksNonce > 0 && fireworksNonce !== lastFwNonce.current) {
      lastFwNonce.current = fireworksNonce;
      const fw = fwState.current;
      fw.active = true;
      fw.life = 2.6;
      const colors = [
        [1, 0.85, 0.35],
        [1, 0.32, 0.38],
        [0.45, 0.92, 0.72],
        [0.52, 0.82, 1],
      ];
      for (let i = 0; i < FW_MAX; i++) {
        const originX = i < 70 ? -8 : 8;
        const originY = i < 70 ? 25 : 28;
        const originZ = -18;
        fw.pos[i * 3] = originX;
        fw.pos[i * 3 + 1] = originY;
        fw.pos[i * 3 + 2] = originZ;

        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = 4 + Math.random() * 8.5;
        fw.vel[i * 3] = Math.sin(phi) * Math.cos(theta) * spd;
        fw.vel[i * 3 + 1] = Math.cos(phi) * spd + 2;
        fw.vel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;

        const c = colors[(i < 70 ? 0 : 1) + (i % 2)];
        fw.col[i * 3] = c[0];
        fw.col[i * 3 + 1] = c[1];
        fw.col[i * 3 + 2] = c[2];
      }
      fwGeo.attributes.color.needsUpdate = true;
    }
  }, [fireworksNonce, fwGeo]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const p = playerPosRef.current;

    // 1. Falling Snow wrapping smoothly around camera/player
    if (snowRef.current && count > 0) {
      const attr = snowGeo.attributes.position as THREE.BufferAttribute;
      const windX = snowDensity === 'blizzard' ? 4.8 : snowDensity === 'heavy' ? 2.1 : 0.75;
      const speedMul = snowDensity === 'blizzard' ? 1.85 : snowDensity === 'heavy' ? 1.25 : 1.0;

      for (let i = 0; i < count; i++) {
        let x = attr.getX(i);
        let y = attr.getY(i);
        let z = attr.getZ(i);

        y -= snowData.speed[i] * speedMul * dt;
        x += (windX + Math.sin(t * 0.9 + snowData.drift[i]) * 0.55) * dt;
        z += Math.cos(t * 0.7 + snowData.drift[i]) * 0.38 * dt;

        // Wrap relative to player so snow always feels rich & dense
        if (y < 0) y += 28;
        if (x - p.x > 34) x -= 68;
        if (x - p.x < -34) x += 68;
        if (z - p.z > 34) z -= 68;
        if (z - p.z < -34) z += 68;

        attr.setXYZ(i, x, y, z);
      }
      attr.needsUpdate = true;
    }

    // 2. Chimney Smoke Puffs
    if (smokeRef.current) {
      let idx = 0;
      for (let c = 0; c < chimneys.length; c++) {
        const ch = chimneys[c];
        for (let k = 0; k < 8; k++) {
          const cycle = ((t * 0.22 + k / 8 + c * 0.13) % 1);
          dummy.position.set(
            ch.x + cycle * 2.2 + Math.sin(t + k) * 0.2,
            ch.y + cycle * 4.8,
            ch.z + cycle * 0.8
          );
          const s = 0.25 + cycle * 0.9;
          dummy.scale.setScalar(s);
          dummy.rotation.set(0, t * 0.4, 0);
          dummy.updateMatrix();
          smokeRef.current.setMatrixAt(idx++, dummy.matrix);
        }
      }
      smokeRef.current.instanceMatrix.needsUpdate = true;
    }

    // 3. Footprints left in snow
    if (footRef.current) {
      const fs = footState.current;
      const dist = Math.hypot(p.x - fs.lastPos.x, p.z - fs.lastPos.z);
      if (dist > 0.72 && !isOnFrozenLake(p.x, p.z) && Math.hypot(p.x, p.z) > 12.6) {
        const dirRot = Math.atan2(p.x - fs.lastPos.x, p.z - fs.lastPos.z);
        const side = fs.left ? 0.17 : -0.17;
        const fx = p.x + Math.cos(dirRot) * side;
        const fz = p.z - Math.sin(dirRot) * side;
        fs.entries[fs.cursor] = {
          x: fx,
          y: getTerrainHeight(fx, fz) + 0.03,
          z: fz,
          rot: dirRot,
          life: 1.0,
        };
        fs.cursor = (fs.cursor + 1) % FOOT_MAX;
        fs.left = !fs.left;
        fs.lastPos.copy(p);
      }

      for (let i = 0; i < FOOT_MAX; i++) {
        const e = fs.entries[i];
        if (e.life > 0) {
          e.life = Math.max(0, e.life - dt * 0.045);
          dummy.position.set(e.x, e.y, e.z);
          dummy.rotation.set(-Math.PI / 2, 0, e.rot);
          dummy.scale.set(0.16, 0.28, 1);
        } else {
          dummy.position.set(0, -20, 0);
          dummy.scale.setScalar(0.001);
        }
        dummy.updateMatrix();
        footRef.current.setMatrixAt(i, dummy.matrix);
      }
      footRef.current.instanceMatrix.needsUpdate = true;
    }

    // 4. Fireworks Burst
    if (fwRef.current && fwState.current.active) {
      const fw = fwState.current;
      fw.life -= dt;
      const pAttr = fwGeo.attributes.position as THREE.BufferAttribute;
      const cAttr = fwGeo.attributes.color as THREE.BufferAttribute;
      const fade = Math.max(0, fw.life / 2.6);
      for (let i = 0; i < FW_MAX; i++) {
        fw.vel[i * 3 + 1] -= 4.8 * dt;
        fw.pos[i * 3] += fw.vel[i * 3] * dt;
        fw.pos[i * 3 + 1] += fw.vel[i * 3 + 1] * dt;
        fw.pos[i * 3 + 2] += fw.vel[i * 3 + 2] * dt;
        pAttr.setXYZ(i, fw.pos[i * 3], fw.pos[i * 3 + 1], fw.pos[i * 3 + 2]);
        cAttr.setXYZ(i, fw.col[i * 3] * fade, fw.col[i * 3 + 1] * fade, fw.col[i * 3 + 2] * fade);
      }
      pAttr.needsUpdate = true;
      cAttr.needsUpdate = true;
      if (fw.life <= 0) fw.active = false;
    }

    // 5. Santa's Sleigh gliding gracefully high across the village sky
    if (sleighRef.current) {
      const loop = (t * 0.055) % 1;
      const angle = loop * Math.PI * 2;
      const r = 46;
      const sx = Math.cos(angle) * r;
      const sz = Math.sin(angle) * r - 12;
      const sy = 27 + Math.sin(t * 0.9) * 1.8;
      sleighRef.current.position.set(sx, sy, sz);
      sleighRef.current.rotation.y = -angle;
    }
  });

  return (
    <group>
      {/* Multi-size soft snowfall */}
      {count > 0 && (
        <points ref={snowRef} geometry={snowGeo} frustumCulled={false}>
          <pointsMaterial
            map={textures.snowflakeSprite}
            size={snowDensity === 'blizzard' ? 0.34 : 0.25}
            color="#eef5ff"
            transparent
            opacity={0.86}
            depthWrite={false}
          />
        </points>
      )}

      {/* Animated chimney smoke puffs */}
      <instancedMesh ref={smokeRef} args={[undefined, undefined, smokeCount]}>
        <sphereGeometry args={[0.45, 7, 7]} />
        <meshBasicMaterial color="#cdd7e6" transparent opacity={0.18} depthWrite={false} />
      </instancedMesh>

      {/* Player snow footprints */}
      <instancedMesh ref={footRef} args={[undefined, undefined, FOOT_MAX]}>
        <circleGeometry args={[0.65, 10]} />
        <meshBasicMaterial color="#9bb2cc" transparent opacity={0.42} depthWrite={false} />
      </instancedMesh>

      {/* Fireworks */}
      <points ref={fwRef} geometry={fwGeo} frustumCulled={false}>
        <pointsMaterial
          size={0.62}
          vertexColors
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* Flying Santa Sleigh + Reindeer silhouette across the night sky */}
      <group ref={sleighRef}>
        <mesh>
          <boxGeometry args={[1.0, 0.65, 2.1]} />
          <meshStandardMaterial color="#8f1822" emissive="#4d0d12" emissiveIntensity={0.6} />
        </mesh>
        {[2.4, 3.8, 5.2].map((dz, i) => (
          <mesh key={i} position={[i % 2 === 0 ? -0.3 : 0.3, 0.1, dz]}>
            <boxGeometry args={[0.35, 0.42, 0.85]} />
            <meshStandardMaterial color="#6e4b30" />
          </mesh>
        ))}
        {/* Rudolph's glowing red nose */}
        <mesh position={[0.3, 0.25, 5.7]}>
          <sphereGeometry args={[0.14, 8, 8]} />
          <meshBasicMaterial color="#ff3344" toneMapped={false} />
        </mesh>
        <sprite position={[0, 0.4, 2.0]} scale={[6.5, 2.5, 1]}>
          <spriteMaterial
            map={textures.glowSprite}
            color="#ffe19e"
            transparent
            opacity={0.35}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      </group>
    </group>
  );
}
