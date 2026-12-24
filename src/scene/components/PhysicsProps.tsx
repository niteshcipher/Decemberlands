'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  LAKE_CENTER,
  getSurfaceHeight,
  isOnFrozenLake,
  resolveCollisions,
} from '@/shared/worldConfig';
import { getProceduralTextures } from '../textures';

type PropKind = 'snowball' | 'gift_box' | 'ice_orb';

interface DynamicBody {
  id: string;
  kind: PropKind;
  radius: number;
  mass: number;
  restitution: number;
  color: string;
  ribbon?: string;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  quat: THREE.Quaternion;
  angVel: THREE.Vector3;
}

interface ThrownSnowball {
  id: string;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
}

interface SnowPuff {
  id: string;
  origin: [number, number, number];
  age: number;
}

function SnowPuffBurst({ puff, onDone }: { puff: SnowPuff; onDone: (id: string) => void }) {
  const ref = useRef<THREE.Points>(null);
  const count = 18;
  const { geo, vel } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const v = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 2.1;
      v[i * 3] = Math.cos(a) * spd;
      v[i * 3 + 1] = 1.2 + Math.random() * 2.2;
      v[i * 3 + 2] = Math.sin(a) * spd;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geo: g, vel: v };
  }, []);
  const tRef = useRef(0);

  useFrame((_, delta) => {
    tRef.current += delta;
    const t = tRef.current;
    if (t >= 0.72) {
      onDone(puff.id);
      return;
    }
    const attr = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      attr.setXYZ(i, vel[i * 3] * t, vel[i * 3 + 1] * t - 3.6 * t * t, vel[i * 3 + 2] * t);
    }
    attr.needsUpdate = true;
    if (ref.current) {
      (ref.current.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - t / 0.72);
    }
  });

  return (
    <points ref={ref} position={puff.origin} geometry={geo}>
      <pointsMaterial color="#eef6ff" size={0.18} transparent opacity={0.9} depthWrite={false} />
    </points>
  );
}

/** Real-time rigid-body physics props: rolling snowballs, pushable gifts, gliding lake orbs, and thrown snowballs! */
export function PhysicsProps({
  playerPosRef,
  playerVelRef,
}: {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  playerVelRef: React.MutableRefObject<THREE.Vector3>;
}) {
  const textures = useMemo(() => getProceduralTextures(), []);
  const meshRefs = useRef<Array<THREE.Group | null>>([]);
  const thrownRefs = useRef<Array<THREE.Mesh | null>>([]);
  const [puffs, setPuffs] = useState<SnowPuff[]>([]);
  const [, forceThrownRender] = useState(0);

  const bodies = useMemo<DynamicBody[]>(() => {
    const make = (
      id: string,
      kind: PropKind,
      x: number,
      z: number,
      radius: number,
      mass: number,
      restitution: number,
      color: string,
      ribbon?: string
    ): DynamicBody => ({
      id,
      kind,
      radius,
      mass,
      restitution,
      color,
      ribbon,
      pos: new THREE.Vector3(x, getSurfaceHeight(x, z) + radius + 0.05, z),
      vel: new THREE.Vector3(0, 0, 0),
      quat: new THREE.Quaternion(),
      angVel: new THREE.Vector3(0, 0, 0),
    });

    return [
      // Giant rollable snowballs in the plaza & near paths
      make('snow-1', 'snowball', -3.8, 7.6, 0.52, 2.2, 0.32, '#eaf2fa'),
      make('snow-2', 'snowball', 4.6, 6.9, 0.44, 1.5, 0.38, '#e6f0fa'),
      make('snow-3', 'snowball', 2.4, -7.8, 0.56, 2.6, 0.28, '#e8f1fa'),
      make('snow-4', 'snowball', -11.5, 2.5, 0.48, 1.8, 0.35, '#e6f0fa'),

      // Pushable & kickable satin gift boxes near Gift Kiosk & Plaza
      make('gift-1', 'gift_box', 9.2, 4.4, 0.42, 1.1, 0.24, '#a81e2c', '#f0c869'),
      make('gift-2', 'gift_box', 9.6, 5.4, 0.36, 0.9, 0.28, '#1f613d', '#e6c36a'),
      make('gift-3', 'gift_box', 8.5, 5.2, 0.38, 1.0, 0.25, '#1e3562', '#dbe6f5'),
      make('gift-4', 'gift_box', -2.6, 10.6, 0.34, 0.85, 0.28, '#cfa03e', '#8f1b24'),
      make('gift-5', 'gift_box', 3.2, 10.4, 0.38, 0.95, 0.25, '#a8435e', '#f7dce2'),

      // Glossy low-friction curling/skating orbs on the Frozen Lake!
      make('orb-1', 'ice_orb', LAKE_CENTER[0] - 2.4, LAKE_CENTER[1] - 1.2, 0.44, 1.2, 0.72, '#d9283b'),
      make('orb-2', 'ice_orb', LAKE_CENTER[0] + 2.8, LAKE_CENTER[1] + 1.8, 0.44, 1.2, 0.72, '#2d9ee0'),
      make('orb-3', 'ice_orb', LAKE_CENTER[0] + 0.2, LAKE_CENTER[1] - 3.6, 0.44, 1.2, 0.72, '#f0bd4d'),
    ];
  }, []);

  const thrownRef = useRef<ThrownSnowball[]>([]);

  // Press F key to throw a real parabolic snowball from the player!
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'KeyF') {
        const p = playerPosRef.current;
        const v = playerVelRef.current;
        // Aim forward in player velocity or facing camera direction
        let dx = v.x;
        let dz = v.z;
        const mag = Math.hypot(dx, dz);
        if (mag < 0.2) {
          dx = 0;
          dz = -1;
        } else {
          dx /= mag;
          dz /= mag;
        }
        thrownRef.current.push({
          id: `tb-${Date.now()}-${Math.random()}`,
          pos: new THREE.Vector3(p.x + dx * 0.5, p.y + 1.55, p.z + dz * 0.5),
          vel: new THREE.Vector3(dx * 16 + v.x * 0.35, 5.2, dz * 16 + v.z * 0.35),
          life: 3.0,
        });
        forceThrownRender((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playerPosRef, playerVelRef]);

  const tmpAxis = useMemo(() => new THREE.Vector3(), []);
  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  const spawnPuff = (x: number, y: number, z: number) => {
    setPuffs((prev) => [...prev.slice(-10), { id: `${Date.now()}-${Math.random()}`, origin: [x, y, z], age: 0 }]);
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.04);
    const pPos = playerPosRef.current;
    const pVel = playerVelRef.current;
    const playerR = 0.48;

    // 1. Sub-step physics for rock-solid collision stability
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      const onIce = isOnFrozenLake(b.pos.x, b.pos.z);

      // Gravity
      b.vel.y -= 18.5 * dt;

      // Subtle terrain slope downhill acceleration so snowballs roll down hills naturally!
      const eps = 0.35;
      const hx = getSurfaceHeight(b.pos.x + eps, b.pos.z) - getSurfaceHeight(b.pos.x - eps, b.pos.z);
      const hz = getSurfaceHeight(b.pos.x, b.pos.z + eps) - getSurfaceHeight(b.pos.x, b.pos.z - eps);
      const slopeScale = b.kind === 'gift_box' ? 4.2 : 8.5;
      b.vel.x -= (hx / (2 * eps)) * slopeScale * dt;
      b.vel.z -= (hz / (2 * eps)) * slopeScale * dt;

      // Integrate position
      b.pos.addScaledVector(b.vel, dt);

      // Solid static world collision (buildings, lamps, benches, gazebo pillars, pine trunks!)
      const preX = b.pos.x;
      const preZ = b.pos.z;
      const [rx, rz] = resolveCollisions(b.pos.x, b.pos.z, b.radius, 2);
      if (Math.abs(rx - preX) > 0.0005 || Math.abs(rz - preZ) > 0.0005) {
        const nx = rx - preX;
        const nz = rz - preZ;
        const nLen = Math.hypot(nx, nz) || 1;
        const unx = nx / nLen;
        const unz = nz / nLen;
        const vn = b.vel.x * unx + b.vel.z * unz;
        if (vn < 0) {
          b.vel.x -= (1 + b.restitution) * vn * unx;
          b.vel.z -= (1 + b.restitution) * vn * unz;
          if (Math.abs(vn) > 2.2) spawnPuff(b.pos.x, b.pos.y, b.pos.z);
        }
        b.pos.x = rx;
        b.pos.z = rz;
      }

      // Ground / Deck / Ice contact + rolling friction
      const surfY = getSurfaceHeight(b.pos.x, b.pos.z) + b.radius;
      if (b.pos.y <= surfY) {
        const impactVy = b.vel.y;
        b.pos.y = surfY;
        if (impactVy < -1.8) {
          b.vel.y = -impactVy * b.restitution;
          if (b.kind === 'snowball' && impactVy < -3.0) {
            spawnPuff(b.pos.x, surfY - b.radius + 0.1, b.pos.z);
          }
        } else {
          b.vel.y = 0;
        }

        // Surface friction (very low on Frozen Lake ice!)
        const friction = onIce ? 0.35 : b.kind === 'gift_box' ? 3.2 : 1.35;
        const damp = Math.exp(-friction * dt);
        b.vel.x *= damp;
        b.vel.z *= damp;
      }

      // Player-vs-Prop solid impulse interaction (walking nudges, sprinting kicks!)
      const dx = b.pos.x - pPos.x;
      const dz = b.pos.z - pPos.z;
      const dist = Math.hypot(dx, dz);
      const minD = b.radius + playerR;
      if (dist < minD && Math.abs(b.pos.y - (pPos.y + b.radius)) < 1.25) {
        const nx = dist > 0.0001 ? dx / dist : 0;
        const nz = dist > 0.0001 ? dz / dist : 1;
        const overlap = minD - dist;
        b.pos.x += nx * overlap;
        b.pos.z += nz * overlap;

        const pSpeedAlong = pVel.x * nx + pVel.z * nz;
        const pushForce = Math.max(1.8, pSpeedAlong * 1.45 + 1.4) / Math.sqrt(b.mass);
        b.vel.x += nx * pushForce * (onIce ? 1.35 : 1.0);
        b.vel.z += nz * pushForce * (onIce ? 1.35 : 1.0);
        if (pSpeedAlong > 4.2 && b.vel.y < 1.2) {
          b.vel.y = b.kind === 'ice_orb' ? 2.6 : 1.6;
        }
        if (pSpeedAlong > 3.2 && b.kind === 'snowball') {
          spawnPuff(b.pos.x - nx * b.radius, b.pos.y, b.pos.z - nz * b.radius);
        }
      }

      // Update realistic rolling rotation quaternion directly from velocity
      const hSpeed = Math.hypot(b.vel.x, b.vel.z);
      if (hSpeed > 0.03) {
        tmpAxis.set(b.vel.z / hSpeed, 0, -b.vel.x / hSpeed);
        const angle = (hSpeed * dt) / b.radius;
        tmpQuat.setFromAxisAngle(tmpAxis, angle);
        b.quat.premultiply(tmpQuat);
        // keep upright axis stable
        tmpAxis.crossVectors(upVec, b.vel);
      }
    }

    // 2. Prop-vs-Prop elastic rigid-body collisions
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        const dx = b.pos.x - a.pos.x;
        const dy = b.pos.y - a.pos.y;
        const dz = b.pos.z - a.pos.z;
        const dist = Math.hypot(dx, dy, dz);
        const minD = a.radius + b.radius;
        if (dist < minD && dist > 0.0001) {
          const nx = dx / dist;
          const ny = dy / dist;
          const nz = dz / dist;
          const invA = 1 / a.mass;
          const invB = 1 / b.mass;
          const overlap = (minD - dist) / (invA + invB);

          a.pos.x -= nx * overlap * invA;
          a.pos.y -= ny * overlap * invA;
          a.pos.z -= nz * overlap * invA;
          b.pos.x += nx * overlap * invB;
          b.pos.y += ny * overlap * invB;
          b.pos.z += nz * overlap * invB;

          const rvx = b.vel.x - a.vel.x;
          const rvy = b.vel.y - a.vel.y;
          const rvz = b.vel.z - a.vel.z;
          const vn = rvx * nx + rvy * ny + rvz * nz;
          if (vn < 0) {
            const e = Math.min(a.restitution, b.restitution);
            const imp = (-(1 + e) * vn) / (invA + invB);
            a.vel.x -= imp * invA * nx;
            a.vel.y -= imp * invA * ny;
            a.vel.z -= imp * invA * nz;
            b.vel.x += imp * invB * nx;
            b.vel.y += imp * invB * ny;
            b.vel.z += imp * invB * nz;
          }
        }
      }
    }

    // Apply transforms to meshes
    for (let i = 0; i < bodies.length; i++) {
      const m = meshRefs.current[i];
      if (m) {
        m.position.copy(bodies[i].pos);
        m.quaternion.copy(bodies[i].quat);
      }
    }

    // 3. Thrown parabolic snowballs
    const list = thrownRef.current;
    let removed = false;
    for (let i = list.length - 1; i >= 0; i--) {
      const tb = list[i];
      tb.life -= dt;
      tb.vel.y -= 16.5 * dt;
      tb.pos.addScaledVector(tb.vel, dt);

      const gY = getSurfaceHeight(tb.pos.x, tb.pos.z) + 0.14;
      const [cx, cz] = resolveCollisions(tb.pos.x, tb.pos.z, 0.14, 1);
      const hitWall = Math.hypot(cx - tb.pos.x, cz - tb.pos.z) > 0.01;

      if (tb.pos.y <= gY || hitWall || tb.life <= 0) {
        spawnPuff(tb.pos.x, Math.max(gY, tb.pos.y), tb.pos.z);
        list.splice(i, 1);
        removed = true;
      } else {
        const mesh = thrownRefs.current[i];
        if (mesh) mesh.position.copy(tb.pos);
      }
    }
    if (removed) forceThrownRender((n) => n + 1);
  });

  return (
    <group>
      {bodies.map((b, i) => (
        <group
          key={b.id}
          ref={(el) => {
            meshRefs.current[i] = el;
          }}
          position={b.pos}
        >
          {b.kind === 'snowball' ? (
            <mesh castShadow receiveShadow>
              <sphereGeometry args={[b.radius, 20, 18]} />
              <meshStandardMaterial
                map={textures.snowMap}
                bumpMap={textures.snowBump}
                bumpScale={0.09}
                color={b.color}
                roughness={0.85}
              />
            </mesh>
          ) : b.kind === 'ice_orb' ? (
            <mesh castShadow receiveShadow>
              <sphereGeometry args={[b.radius, 22, 20]} />
              <meshPhysicalMaterial
                color={b.color}
                roughness={0.14}
                metalness={0.55}
                clearcoat={1.0}
                clearcoatRoughness={0.08}
              />
            </mesh>
          ) : (
            <group>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[b.radius * 1.72, b.radius * 1.72, b.radius * 1.72]} />
                <meshPhysicalMaterial color={b.color} roughness={0.38} clearcoat={0.65} />
              </mesh>
              <mesh>
                <boxGeometry args={[b.radius * 1.78, b.radius * 1.78, b.radius * 0.34]} />
                <meshStandardMaterial color={b.ribbon || '#f0c869'} metalness={0.85} roughness={0.22} />
              </mesh>
              <mesh>
                <boxGeometry args={[b.radius * 0.34, b.radius * 1.78, b.radius * 1.78]} />
                <meshStandardMaterial color={b.ribbon || '#f0c869'} metalness={0.85} roughness={0.22} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* Active thrown snowballs */}
      {thrownRef.current.map((tb, i) => (
        <mesh
          key={tb.id}
          ref={(el) => {
            thrownRefs.current[i] = el;
          }}
          position={tb.pos}
          castShadow
        >
          <sphereGeometry args={[0.14, 12, 10]} />
          <meshStandardMaterial color="#f0f7ff" roughness={0.82} />
        </mesh>
      ))}

      {/* Crisp snow-puff impact bursts */}
      {puffs.map((p) => (
        <SnowPuffBurst
          key={p.id}
          puff={p}
          onDone={(id) => setPuffs((prev) => prev.filter((x) => x.id !== id))}
        />
      ))}
    </group>
  );
}
