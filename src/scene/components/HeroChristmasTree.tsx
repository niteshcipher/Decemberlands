'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TREE_ORNAMENT_SLOTS, TREE_POS } from '@/shared/worldConfig';
import type { TreeOrnament } from '@/shared/types';
import { useWorldStore } from '@/store/useWorldStore';
import { getProceduralTextures } from '../textures';

interface SparkleBurst {
  id: string;
  origin: [number, number, number];
  color: string;
  age: number;
}

function PlacementBurst({ burst, onDone }: { burst: SparkleBurst; onDone: (id: string) => void }) {
  const ref = useRef<THREE.Points>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const count = 38;

  const { geo, vel } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const v = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = 1.1 + Math.random() * 2.8;
      v[i * 3] = Math.sin(phi) * Math.cos(theta) * spd;
      v[i * 3 + 1] = Math.cos(phi) * spd + 0.8;
      v[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geo: g, vel: v };
  }, []);

  const age = useRef(0);

  useFrame((_, delta) => {
    age.current += delta;
    const t = age.current;
    if (t >= 1.45) {
      onDone(burst.id);
      return;
    }
    const attr = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const x = vel[i * 3] * t;
      const y = vel[i * 3 + 1] * t - 1.2 * t * t;
      const z = vel[i * 3 + 2] * t;
      attr.setXYZ(i, x, y, z);
    }
    attr.needsUpdate = true;
    if (ref.current) {
      (ref.current.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - t / 1.45);
    }
    if (ringRef.current) {
      const s = 0.3 + t * 2.8;
      ringRef.current.scale.setScalar(s);
      (ringRef.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - t / 1.1) * 0.85);
    }
  });

  return (
    <group position={burst.origin}>
      <points ref={ref} geometry={geo}>
        <pointsMaterial
          color={burst.color}
          size={0.22}
          transparent
          opacity={1}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.38, 0.48, 24]} />
        <meshBasicMaterial
          color="#ffe8a3"
          transparent
          opacity={0.85}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function OrnamentMesh({
  ornament,
  isSelected,
  celebrate,
  index,
  onClick,
}: {
  ornament: TreeOrnament;
  isSelected: boolean;
  celebrate: boolean;
  index: number;
  onClick: (o: TreeOrnament) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const glintRef = useRef<THREE.Sprite>(null);
  const [hovered, setHovered] = useState(false);
  const spawnTime = useRef(0);
  const textures = useMemo(() => getProceduralTextures(), []);

  useFrame(({ clock }, delta) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    spawnTime.current = Math.min(1, spawnTime.current + delta * 2.8);
    // Elastic spring pop-in when newly hung!
    const x = spawnTime.current;
    const spring = x === 1 ? 1 : 1 + Math.pow(2, -8 * x) * Math.sin((x * 6 - 0.75) * Math.PI);

    const pulse = celebrate
      ? 1.28 + Math.sin(t * 7 + index * 0.55) * 0.14
      : hovered || isSelected
        ? 1.34
        : 1.18;
    ref.current.scale.setScalar(ornament.scale * spring * pulse);

    // Realistic gentle swinging pendulum motion on the cord
    ref.current.rotation.z = Math.sin(t * 1.45 + index * 0.8) * 0.085;
    ref.current.rotation.x = Math.cos(t * 1.1 + index * 0.5) * 0.04;

    if (glintRef.current) {
      const twinkle = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.8 + index * 2.1), 4);
      const gs = (celebrate ? 1.55 : hovered || isSelected ? 1.45 : 0.85) * (0.65 + twinkle * 0.55);
      glintRef.current.scale.set(gs, gs, 1);
      (glintRef.current.material as THREE.SpriteMaterial).opacity =
        hovered || isSelected ? 0.95 : celebrate ? 0.88 : twinkle * 0.55;
    }
  });

  const c = ornament.color || '#e9b949';
  const accentGold = '#f0c965';

  return (
    <group
      ref={ref}
      position={ornament.position}
      rotation={[0, ornament.rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onClick(ornament);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Twisted golden hanging cord + loop attaching into tree branch */}
      <mesh position={[0, 0.36, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 0.24, 6]} />
        <meshStandardMaterial color={accentGold} metalness={0.92} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.48, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.045, 0.012, 6, 12]} />
        <meshStandardMaterial color={accentGold} metalness={0.92} roughness={0.22} />
      </mesh>

      {/* Scalloped brass ornament crown */}
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.045, 0.078, 0.1, 10]} />
        <meshStandardMaterial color={accentGold} metalness={0.94} roughness={0.18} />
      </mesh>

      {/* ====== 1. HANGING GIFT BOX ====== */}
      {ornament.type === 'hanging_gift' ? (
        <group position={[0, -0.06, 0]}>
          {/* Satin wrapped box */}
          <mesh castShadow>
            <boxGeometry args={[0.42, 0.38, 0.42]} />
            <meshPhysicalMaterial
              color={c}
              roughness={0.35}
              metalness={0.22}
              clearcoat={0.75}
              clearcoatRoughness={0.2}
            />
          </mesh>
          {/* Separate overhanging lid */}
          <mesh position={[0, 0.19, 0]} castShadow>
            <boxGeometry args={[0.45, 0.1, 0.45]} />
            <meshPhysicalMaterial color={c} roughness={0.32} metalness={0.25} clearcoat={0.85} />
          </mesh>
          {/* Crossed metallic gold ribbons */}
          <mesh>
            <boxGeometry args={[0.46, 0.41, 0.085]} />
            <meshStandardMaterial color={accentGold} metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.085, 0.41, 0.46]} />
            <meshStandardMaterial color={accentGold} metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Top ribbon bow loops */}
          <mesh position={[-0.08, 0.28, 0]} rotation={[0, 0, 0.45]}>
            <torusGeometry args={[0.075, 0.026, 8, 14]} />
            <meshStandardMaterial color={accentGold} metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0.08, 0.28, 0]} rotation={[0, 0, -0.45]}>
            <torusGeometry args={[0.075, 0.026, 8, 14]} />
            <meshStandardMaterial color={accentGold} metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

      /* ====== 2. CHRISTMAS STOCKING ====== */
      ) : ornament.type === 'stocking' ? (
        <group position={[0, -0.04, 0]}>
          {/* Fluffy white fur cuff */}
          <mesh position={[0, 0.21, 0]}>
            <cylinderGeometry args={[0.145, 0.138, 0.12, 14]} />
            <meshStandardMaterial color="#f5f2eb" roughness={0.96} />
          </mesh>
          {/* Leg sock body */}
          <mesh position={[0, -0.03, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.112, 0.38, 12]} />
            <meshStandardMaterial color={c} roughness={0.86} />
          </mesh>
          {/* Foot toe pointing right */}
          <mesh position={[0.13, -0.2, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <capsuleGeometry args={[0.105, 0.18, 6, 10]} />
            <meshStandardMaterial color={c} roughness={0.86} />
          </mesh>
          {/* White heel & toe accents */}
          <mesh position={[0.27, -0.2, 0]}>
            <sphereGeometry args={[0.098, 10, 10]} />
            <meshStandardMaterial color="#f5f2eb" roughness={0.92} />
          </mesh>
          <mesh position={[-0.06, -0.21, 0]}>
            <sphereGeometry args={[0.088, 10, 10]} />
            <meshStandardMaterial color="#f5f2eb" roughness={0.92} />
          </mesh>
          {/* Tiny candy cane peeking out the top! */}
          <mesh position={[-0.04, 0.32, 0.03]} rotation={[0, 0, 0.28]}>
            <cylinderGeometry args={[0.025, 0.025, 0.2, 8]} />
            <meshStandardMaterial map={textures.candyStripeMap} roughness={0.25} />
          </mesh>
        </group>

      /* ====== 3. MINI HOLLY WREATH ====== */
      ) : ornament.type === 'mini_wreath' ? (
        <group position={[0, -0.02, 0]}>
          <mesh castShadow>
            <torusGeometry args={[0.2, 0.075, 10, 20]} />
            <meshStandardMaterial color={c} roughness={0.85} />
          </mesh>
          {/* Glowing red holly berries */}
          {[0.3, 1.4, 2.5, 3.6, 4.7, 5.8].map((a, bi) => (
            <mesh key={bi} position={[Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.072]}>
              <sphereGeometry args={[0.032, 8, 8]} />
              <meshStandardMaterial color="#d41e2e" emissive="#5c0810" emissiveIntensity={0.45} roughness={0.25} />
            </mesh>
          ))}
          {/* Top crimson velvet bow */}
          <mesh position={[-0.06, 0.22, 0.06]} rotation={[0, 0, 0.38]}>
            <torusGeometry args={[0.055, 0.02, 8, 12]} />
            <meshStandardMaterial color="#c81e2c" roughness={0.45} />
          </mesh>
          <mesh position={[0.06, 0.22, 0.06]} rotation={[0, 0, -0.38]}>
            <torusGeometry args={[0.055, 0.02, 8, 12]} />
            <meshStandardMaterial color="#c81e2c" roughness={0.45} />
          </mesh>
        </group>

      /* ====== 4. HANGING MINI SNOW GLOBE ====== */
      ) : ornament.type === 'hanging_globe' ? (
        <group position={[0, -0.04, 0]}>
          <mesh>
            <sphereGeometry args={[0.25, 22, 22]} />
            <meshPhysicalMaterial
              color={c}
              transparent
              opacity={0.44}
              roughness={0.05}
              metalness={0.12}
              clearcoat={1.0}
              clearcoatRoughness={0.05}
            />
          </mesh>
          {/* Wooden globe base ring */}
          <mesh position={[0, -0.21, 0]}>
            <cylinderGeometry args={[0.14, 0.16, 0.09, 14]} />
            <meshStandardMaterial color="#59351c" roughness={0.58} />
          </mesh>
          {/* Tiny glowing pine inside */}
          <mesh position={[0, -0.05, 0]}>
            <coneGeometry args={[0.11, 0.24, 8]} />
            <meshStandardMaterial color="#1f693e" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.09, 0]}>
            <sphereGeometry args={[0.036, 8, 8]} />
            <meshBasicMaterial color="#ffe485" toneMapped={false} />
          </mesh>
          {/* Snowy bottom rim inside globe */}
          <mesh position={[0, -0.15, 0]}>
            <cylinderGeometry args={[0.16, 0.14, 0.05, 14]} />
            <meshStandardMaterial color="#eaf3fc" roughness={0.9} />
          </mesh>
        </group>

      /* ====== 5. RADIANT EIGHT-POINT STAR ====== */
      ) : ornament.type === 'star' ? (
        <group>
          <mesh>
            <octahedronGeometry args={[0.28, 0]} />
            <meshStandardMaterial
              color={c}
              emissive={c}
              emissiveIntensity={celebrate ? 2.9 : 1.5}
              metalness={0.75}
              roughness={0.16}
              toneMapped={false}
            />
          </mesh>
          <mesh rotation={[0, Math.PI / 4, Math.PI / 4]}>
            <octahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial
              color={c}
              emissive={c}
              emissiveIntensity={1.4}
              metalness={0.8}
              roughness={0.18}
              toneMapped={false}
            />
          </mesh>
        </group>

      /* ====== 6. BRANCHED CRYSTAL SNOWFLAKE ====== */
      ) : ornament.type === 'snowflake' ? (
        <group>
          {[0, Math.PI / 3, (2 * Math.PI) / 3].map((ang, idx) => (
            <group key={idx} rotation={[0, 0, ang]}>
              <mesh>
                <boxGeometry args={[0.56, 0.045, 0.04]} />
                <meshStandardMaterial
                  color={c}
                  emissive={c}
                  emissiveIntensity={1.15}
                  metalness={0.4}
                  roughness={0.12}
                  toneMapped={false}
                />
              </mesh>
              {[-0.18, 0.18].map((bx, bi) => (
                <group key={bi} position={[bx, 0, 0]}>
                  <mesh rotation={[0, 0, Math.PI / 4]}>
                    <boxGeometry args={[0.14, 0.028, 0.03]} />
                    <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.0} toneMapped={false} />
                  </mesh>
                  <mesh rotation={[0, 0, -Math.PI / 4]}>
                    <boxGeometry args={[0.14, 0.028, 0.03]} />
                    <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.0} toneMapped={false} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
          <mesh>
            <octahedronGeometry args={[0.09, 0]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        </group>

      /* ====== 7. CANDY CANE ====== */
      ) : ornament.type === 'candy_cane' ? (
        <group rotation={[0, 0, 0.22]}>
          <mesh position={[0, -0.06, 0]}>
            <cylinderGeometry args={[0.062, 0.062, 0.48, 12]} />
            <meshPhysicalMaterial map={textures.candyStripeMap} roughness={0.2} clearcoat={0.95} />
          </mesh>
          <mesh position={[0.09, 0.18, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.09, 0.058, 10, 16, Math.PI]} />
            <meshPhysicalMaterial map={textures.candyStripeMap} roughness={0.2} clearcoat={0.95} />
          </mesh>
          {/* Satin bow tied onto candy cane */}
          <mesh position={[0, 0.02, 0.06]}>
            <boxGeometry args={[0.16, 0.06, 0.04]} />
            <meshStandardMaterial color="#1f6b3e" roughness={0.5} />
          </mesh>
        </group>

      /* ====== 8. FLARED BRASS SLEIGH BELL ====== */
      ) : ornament.type === 'bell' ? (
        <group>
          <mesh castShadow>
            <cylinderGeometry args={[0.095, 0.24, 0.36, 18]} />
            <meshPhysicalMaterial color={c} metalness={0.95} roughness={0.16} clearcoat={0.8} />
          </mesh>
          <mesh position={[0, -0.17, 0]}>
            <torusGeometry args={[0.23, 0.025, 8, 18]} />
            <meshStandardMaterial color={accentGold} metalness={0.95} roughness={0.18} />
          </mesh>
          <mesh position={[0, -0.21, 0]}>
            <sphereGeometry args={[0.065, 10, 10]} />
            <meshStandardMaterial color="#7d5316" metalness={0.9} roughness={0.28} />
          </mesh>
          {/* Crimson top bow */}
          <mesh position={[-0.08, 0.21, 0.04]} rotation={[0, 0, 0.35]}>
            <torusGeometry args={[0.06, 0.022, 8, 12]} />
            <meshStandardMaterial color="#c41e2c" roughness={0.45} />
          </mesh>
          <mesh position={[0.08, 0.21, 0.04]} rotation={[0, 0, -0.35]}>
            <torusGeometry args={[0.06, 0.022, 8, 12]} />
            <meshStandardMaterial color="#c41e2c" roughness={0.45} />
          </mesh>
        </group>

      /* ====== 9. VELVET RIBBON BOW ====== */
      ) : ornament.type === 'ribbon' ? (
        <group>
          <mesh position={[-0.16, 0.02, 0]} rotation={[0, 0, 0.3]}>
            <torusGeometry args={[0.13, 0.048, 10, 18]} />
            <meshPhysicalMaterial color={c} roughness={0.42} metalness={0.18} clearcoat={0.5} />
          </mesh>
          <mesh position={[0.16, 0.02, 0]} rotation={[0, 0, -0.3]}>
            <torusGeometry args={[0.13, 0.048, 10, 18]} />
            <meshPhysicalMaterial color={c} roughness={0.42} metalness={0.18} clearcoat={0.5} />
          </mesh>
          {/* Puffed knot center */}
          <mesh>
            <sphereGeometry args={[0.075, 12, 12]} />
            <meshStandardMaterial color={c} roughness={0.4} />
          </mesh>
          {/* Curved hanging tails */}
          <mesh position={[-0.09, -0.2, 0]} rotation={[0, 0, 0.22]}>
            <boxGeometry args={[0.075, 0.3, 0.03]} />
            <meshStandardMaterial color={c} roughness={0.45} />
          </mesh>
          <mesh position={[0.09, -0.2, 0]} rotation={[0, 0, -0.22]}>
            <boxGeometry args={[0.075, 0.3, 0.03]} />
            <meshStandardMaterial color={c} roughness={0.45} />
          </mesh>
        </group>

      /* ====== 10. FAIRY LIGHT TRIO ====== */
      ) : ornament.type === 'lights' ? (
        <group>
          {[[-0.12, 0], [0, -0.14], [0.12, -0.02]].map(([lx, ly], li) => (
            <group key={li} position={[lx, ly, 0]}>
              <mesh>
                <sphereGeometry args={[0.11, 12, 12]} />
                <meshStandardMaterial
                  color="#fff8da"
                  emissive={c}
                  emissiveIntensity={celebrate ? 3.5 : 2.5}
                  toneMapped={false}
                />
              </mesh>
              <sprite scale={[1.05, 1.05, 1]}>
                <spriteMaterial
                  map={textures.glowSprite}
                  color={c}
                  transparent
                  opacity={0.78}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </sprite>
            </group>
          ))}
        </group>

      /* ====== 11. REALISTIC GLASS BAUBLES & WISH KEEPSAKE ORB ====== */
      ) : (
        <group>
          <mesh castShadow>
            <sphereGeometry args={[0.23, 24, 24]} />
            <meshPhysicalMaterial
              color={c}
              metalness={ornament.type === 'silver_ball' ? 0.98 : 0.78}
              roughness={0.09}
              clearcoat={1.0}
              clearcoatRoughness={0.04}
              emissive={ornament.type === 'personalized' || isSelected || hovered ? c : '#000000'}
              emissiveIntensity={isSelected || hovered ? 0.75 : ornament.type === 'personalized' ? 0.45 : 0.08}
            />
          </mesh>
          {/* Embossed gold filigree equatorial ring */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.234, 0.018, 8, 28]} />
            <meshStandardMaterial color={accentGold} metalness={0.95} roughness={0.18} />
          </mesh>
          {ornament.type === 'personalized' && (
            <mesh rotation={[0.4, 0.8, 0]}>
              <torusGeometry args={[0.28, 0.014, 8, 28]} />
              <meshStandardMaterial color="#ffe58c" emissive="#d8a232" emissiveIntensity={1.1} metalness={0.9} roughness={0.18} />
            </mesh>
          )}
        </group>
      )}

      {/* Twinkling star-glint bokeh sprite on every ornament */}
      <sprite ref={glintRef} position={[0, 0.02, 0.22]} scale={[0.9, 0.9, 1]}>
        <spriteMaterial
          map={textures.glowSprite}
          color={hovered || isSelected ? '#ffe899' : c}
          transparent
          opacity={0.5}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
    </group>
  );
}

export function HeroChristmasTree({ nightFactor = 1 }: { nightFactor?: number }) {
  const starRef = useRef<THREE.Group>(null);
  const bulbsRef = useRef<THREE.InstancedMesh>(null);
  const stardustRef = useRef<THREE.Points>(null);
  const textures = useMemo(() => getProceduralTextures(), []);

  const ornaments = useWorldStore((s) => s.ornaments);
  const selectedOrnament = useWorldStore((s) => s.selectedOrnament);
  const selectOrnament = useWorldStore((s) => s.selectOrnament);
  const celebrate = useWorldStore((s) => s.treeCelebrationActive);
  const decorateMode = useWorldStore((s) => s.activePanel === 'decorate');
  const setSelectedSlotIndex = useWorldStore((s) => s.setSelectedSlotIndex);
  const selectedSlotIndex = useWorldStore((s) => s.selectedSlotIndex);

  // Real 3D placement sparkle bursts when ornaments are hung!
  const [bursts, setBursts] = useState<SparkleBurst[]>([]);
  const seenIds = useRef<Set<string>>(new Set());
  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      for (const o of ornaments) seenIds.current.add(o.id);
      return;
    }
    const fresh = ornaments.filter((o) => !seenIds.current.has(o.id));
    if (fresh.length > 0) {
      for (const o of fresh) seenIds.current.add(o.id);
      setBursts((prev) => [
        ...prev,
        ...fresh.map((o) => ({
          id: `${o.id}-${Date.now()}`,
          origin: o.position,
          color: o.color || '#ffe588',
          age: 0,
        })),
      ]);
    }
  }, [ornaments]);

  // 310 spiral fairy lights around the tree!
  const fairyLights = useMemo(() => {
    const arr: Array<{ pos: [number, number, number]; color: THREE.Color; phase: number }> = [];
    const palette = [
      new THREE.Color('#ffd980'),
      new THREE.Color('#fff0cc'),
      new THREE.Color('#ff5e5e'),
      new THREE.Color('#6dc8ff'),
      new THREE.Color('#74f5a5'),
    ];
    const total = 310;
    for (let i = 0; i < total; i++) {
      const t = i / (total - 1);
      const y = 1.9 + t * 12.8;
      const r = 5.0 * (1 - t * 0.84) + 0.14 * Math.sin(i * 1.4);
      const angle = t * Math.PI * 19.5;
      const color = i % 4 === 0 ? palette[(i / 4) % palette.length] : palette[i % 2];
      arr.push({
        pos: [Math.cos(angle) * r, y, Math.sin(angle) * r],
        color,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return arr;
  }, []);

  // Rising golden stardust vortex particles orbiting up the tree!
  const stardustCount = 120;
  const stardustGeo = useMemo(() => {
    const pos = new Float32Array(stardustCount * 3);
    const col = new Float32Array(stardustCount * 3);
    for (let i = 0; i < stardustCount; i++) {
      const t = i / stardustCount;
      const a = t * Math.PI * 10;
      const r = 5.6 * (1 - t * 0.72) + Math.random() * 0.6;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 1.0 + t * 15.2;
      pos[i * 3 + 2] = Math.sin(a) * r;
      col[i * 3] = 1.0;
      col[i * 3 + 1] = 0.82 + Math.random() * 0.18;
      col[i * 3 + 2] = 0.42 + Math.random() * 0.4;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, []);

  // Golden tinsel garland spiral + secondary crimson/pearl beaded spiral
  const { garlandGoldGeo, garlandRedGeo } = useMemo(() => {
    const makeSpiral = (turns: number, offsetAng: number, rScale: number, tubeR: number) => {
      const pts: THREE.Vector3[] = [];
      const steps = 160;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const y = 2.2 + t * 12.1;
        const r = 4.92 * rScale * (1 - t * 0.83) + Math.sin(t * Math.PI * 14) * 0.12;
        const angle = t * Math.PI * turns + offsetAng;
        pts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 180, tubeR, 6, false);
    };
    return {
      garlandGoldGeo: makeSpiral(12, 0, 1.0, 0.09),
      garlandRedGeo: makeSpiral(10, Math.PI, 1.02, 0.06),
    };
  }, []);

  const tiers = useMemo(
    () => [
      { y: 3.1, r: 5.55, h: 3.85, segs: 12 },
      { y: 5.2, r: 4.85, h: 3.65, segs: 12 },
      { y: 7.2, r: 4.15, h: 3.35, segs: 12 },
      { y: 9.0, r: 3.45, h: 3.05, segs: 11 },
      { y: 10.7, r: 2.75, h: 2.75, segs: 10 },
      { y: 12.2, r: 2.02, h: 2.42, segs: 10 },
      { y: 13.5, r: 1.38, h: 2.12, segs: 9 },
      { y: 14.6, r: 0.82, h: 1.72, segs: 8 },
    ],
    []
  );

  const baseGifts = useMemo(
    () => [
      { x: 2.3, z: 1.4, w: 1.1, h: 0.85, d: 1.1, col: '#9e1c28', rib: '#f0c766', rot: 0.3 },
      { x: -2.2, z: 1.7, w: 1.25, h: 0.72, d: 0.95, col: '#1f5c3a', rib: '#e8c468', rot: -0.5 },
      { x: 0.8, z: -2.5, w: 1.0, h: 1.05, d: 1.0, col: '#1e3562', rib: '#dbe6f5', rot: 0.8 },
      { x: -1.8, z: -2.0, w: 1.15, h: 0.65, d: 1.15, col: '#c7973c', rib: '#8f1b24', rot: -0.2 },
      { x: 2.6, z: -1.2, w: 0.85, h: 0.75, d: 0.85, col: '#a84461', rib: '#f7dce2', rot: 0.6 },
      { x: -0.6, z: 2.7, w: 0.92, h: 0.62, d: 0.92, col: '#cfe2f0', rib: '#285280', rot: -0.35 },
      { x: 1.1, z: 2.4, w: 0.72, h: 0.92, d: 0.72, col: '#b82530', rib: '#fff1cc', rot: 0.12 },
    ],
    []
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);
  const occupiedSlots = useMemo(() => new Set(ornaments.map((o) => o.slotIndex)), [ornaments]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (starRef.current) {
      starRef.current.rotation.y = t * (celebrate ? 2.1 : 0.5);
      const pulse = celebrate ? 1.28 + Math.sin(t * 9) * 0.22 : 1.0 + Math.sin(t * 2.4) * 0.08;
      starRef.current.scale.setScalar(pulse);
    }

    // Orbit shimmering golden stardust vortex upward around the tree
    if (stardustRef.current) {
      stardustRef.current.rotation.y = t * (celebrate ? 0.9 : 0.24);
      const mat = stardustRef.current.material as THREE.PointsMaterial;
      mat.size = celebrate ? 0.38 : 0.24 + Math.sin(t * 2.2) * 0.05;
      mat.opacity = (celebrate ? 0.95 : 0.58) * (0.4 + nightFactor * 0.6);
    }

    // Animate 310 twinkling fairy bulbs
    if (bulbsRef.current) {
      const dim = THREE.MathUtils.lerp(0.4, 1.0, nightFactor);
      fairyLights.forEach((l, i) => {
        const wave = celebrate
          ? 0.5 + 0.5 * Math.sin(t * 10 - l.pos[1] * 1.15)
          : 0.62 + 0.38 * Math.sin(t * 3.1 + l.phase);
        const s = (celebrate ? 1.45 : 1.12) * (0.76 + wave * 0.5);
        dummy.position.set(l.pos[0], l.pos[1], l.pos[2]);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        bulbsRef.current!.setMatrixAt(i, dummy.matrix);

        if (celebrate) {
          tmpColor.setHSL((t * 0.45 + l.pos[1] * 0.08) % 1, 0.9, 0.72);
        } else {
          tmpColor.copy(l.color).multiplyScalar(dim * (0.95 + wave * 0.85));
        }
        bulbsRef.current!.setColorAt(i, tmpColor);
      });
      bulbsRef.current.instanceMatrix.needsUpdate = true;
      if (bulbsRef.current.instanceColor) bulbsRef.current.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group position={TREE_POS}>
      {/* Stone octagonal base platform */}
      <mesh position={[0, 0.22, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[3.3, 3.6, 0.44, 12]} />
        <meshStandardMaterial color="#87919c" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.45, 0]} receiveShadow>
        <cylinderGeometry args={[3.22, 3.25, 0.08, 12]} />
        <meshStandardMaterial color="#e5eff9" roughness={0.9} />
      </mesh>

      {/* Low wooden festive perimeter fence */}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const r = 3.22;
        return (
          <group key={i} position={[Math.cos(a) * r, 0.52, Math.sin(a) * r]} rotation={[0, -a, 0]}>
            <mesh position={[0, 0.35, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.08, 0.78, 8]} />
              <meshStandardMaterial color="#5c3a21" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.76, 0]}>
              <sphereGeometry args={[0.09, 8, 8]} />
              <meshStandardMaterial color="#d4aa4c" metalness={0.8} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.52, 0.84]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.045, 0.045, 1.72, 6]} />
              <meshStandardMaterial color="#4e301a" roughness={0.88} />
            </mesh>
          </group>
        );
      })}

      {/* Massive trunk */}
      <mesh position={[0, 1.8, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.85, 3.8, 10]} />
        <meshStandardMaterial color="#3b2616" roughness={0.95} />
      </mesh>

      {/* Lush multi-tiered conifer foliage + snow-dusted upper rims */}
      {tiers.map((tier, idx) => (
        <group key={idx} position={[0, tier.y, 0]} rotation={[0, idx * 0.42, 0]}>
          <mesh castShadow receiveShadow>
            <coneGeometry args={[tier.r, tier.h, tier.segs]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#143b26' : '#18442c'} roughness={0.88} flatShading />
          </mesh>
          <mesh position={[0, -0.35, 0]} rotation={[0, Math.PI / tier.segs, 0]} castShadow>
            <coneGeometry args={[tier.r * 1.04, tier.h * 0.72, tier.segs]} />
            <meshStandardMaterial color="#10301f" roughness={0.92} flatShading />
          </mesh>
          <mesh position={[0, tier.h * 0.16, 0]}>
            <coneGeometry args={[tier.r * 0.86, tier.h * 0.48, tier.segs]} />
            <meshStandardMaterial color="#dce8f5" roughness={0.9} flatShading />
          </mesh>
        </group>
      ))}

      {/* Twin garlands: Golden tinsel + Crimson velvet ribbon */}
      <mesh geometry={garlandGoldGeo}>
        <meshStandardMaterial
          color="#e3b84f"
          metalness={0.9}
          roughness={0.22}
          emissive="#7a5210"
          emissiveIntensity={0.45}
        />
      </mesh>
      <mesh geometry={garlandRedGeo}>
        <meshStandardMaterial
          color="#a81d2b"
          metalness={0.35}
          roughness={0.38}
          emissive="#3b060d"
          emissiveIntensity={0.3}
        />
      </mesh>

      {/* 310 Instanced twinkling fairy lights */}
      <instancedMesh ref={bulbsRef} args={[undefined, undefined, fairyLights.length]}>
        <sphereGeometry args={[0.11, 8, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* Orbiting magical golden stardust vortex */}
      <points ref={stardustRef} geometry={stardustGeo}>
        <pointsMaterial
          map={textures.glowSprite}
          size={0.26}
          vertexColors
          transparent
          opacity={0.7}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* Warm layered atmospheric glow halos wrapping the tree */}
      {[3.8, 6.8, 9.8, 12.6].map((hy, idx) => (
        <sprite key={idx} position={[0, hy, 0]} scale={[13.5 - idx * 2.2, 6.6 - idx * 0.8, 1]}>
          <spriteMaterial
            map={textures.glowSprite}
            color={celebrate ? '#ffde8a' : '#ffbf66'}
            transparent
            opacity={0.18 * nightFactor + (celebrate ? 0.22 : 0)}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      ))}

      {/* Hero internal lighting */}
      <pointLight
        position={[0, 7.2, 0]}
        color={celebrate ? '#ffe899' : '#ffbe66'}
        intensity={(celebrate ? 82 : 46) * (0.45 + nightFactor * 0.55)}
        distance={28}
        decay={1.8}
      />

      {/* Radiant Rotating Bethlehem Star Topper + Volumetric-style Glow Beam */}
      <group ref={starRef} position={[0, 15.95, 0]}>
        <mesh>
          <octahedronGeometry args={[0.92, 0]} />
          <meshStandardMaterial
            color="#ffe894"
            emissive="#ffd04d"
            emissiveIntensity={3.6}
            metalness={0.72}
            roughness={0.12}
            toneMapped={false}
          />
        </mesh>
        <mesh rotation={[0, Math.PI / 4, Math.PI / 4]}>
          <octahedronGeometry args={[0.78, 0]} />
          <meshStandardMaterial
            color="#fff4c4"
            emissive="#ffbb33"
            emissiveIntensity={3.0}
            toneMapped={false}
          />
        </mesh>
        {/* Cross flare sprite */}
        <sprite scale={[9.2, 9.2, 1]}>
          <spriteMaterial
            map={textures.glowSprite}
            color="#ffe58c"
            transparent
            opacity={celebrate ? 1.0 : 0.88}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
        {/* Subtle upward northern light beam above topper */}
        <mesh position={[0, 3.6, 0]}>
          <cylinderGeometry args={[0.08, 1.05, 7.2, 16, 1, true]} />
          <meshBasicMaterial
            color="#ffe7a6"
            transparent
            opacity={celebrate ? 0.24 : 0.08}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Stacked gift boxes around the base */}
      {baseGifts.map((g, i) => (
        <group key={i} position={[g.x, 0.44 + g.h / 2, g.z]} rotation={[0, g.rot, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[g.w, g.h, g.d]} />
            <meshPhysicalMaterial color={g.col} roughness={0.45} clearcoat={0.35} />
          </mesh>
          <mesh>
            <boxGeometry args={[g.w + 0.03, g.h + 0.02, 0.14]} />
            <meshStandardMaterial color={g.rib} metalness={0.78} roughness={0.25} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.14, g.h + 0.02, g.d + 0.03]} />
            <meshStandardMaterial color={g.rib} metalness={0.78} roughness={0.25} />
          </mesh>
        </group>
      ))}

      {/* Collaborative placed ornaments & hanging gifts */}
      {ornaments.map((o, idx) => (
        <OrnamentMesh
          key={o.id}
          ornament={o}
          index={idx}
          celebrate={celebrate}
          isSelected={selectedOrnament?.id === o.id}
          onClick={(orn) => selectOrnament(orn)}
        />
      ))}

      {/* Live 3D sparkle explosions on newly placed ornaments */}
      {bursts.map((b) => (
        <PlacementBurst
          key={b.id}
          burst={b}
          onDone={(id) => setBursts((prev) => prev.filter((x) => x.id !== id))}
        />
      ))}

      {/* Glowing open branch markers in Decorate mode */}
      {decorateMode &&
        TREE_ORNAMENT_SLOTS.filter((s) => !occupiedSlots.has(s.index)).map((slot) => {
          const isPicked = selectedSlotIndex === slot.index;
          return (
            <group key={slot.index} position={slot.position}>
              <mesh
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedSlotIndex(slot.index);
                }}
                onPointerOver={() => {
                  document.body.style.cursor = 'pointer';
                }}
                onPointerOut={() => {
                  document.body.style.cursor = 'auto';
                }}
              >
                <sphereGeometry args={[isPicked ? 0.3 : 0.2, 12, 12]} />
                <meshBasicMaterial
                  color={isPicked ? '#ffe680' : '#80ecff'}
                  transparent
                  opacity={isPicked ? 0.98 : 0.65}
                />
              </mesh>
              <sprite scale={[isPicked ? 1.4 : 0.85, isPicked ? 1.4 : 0.85, 1]}>
                <spriteMaterial
                  map={textures.glowSprite}
                  color={isPicked ? '#ffe680' : '#80ecff'}
                  transparent
                  opacity={isPicked ? 0.9 : 0.45}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </sprite>
            </group>
          );
        })}
    </group>
  );
}
