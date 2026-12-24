'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WRAP_COLORS, type GiftType, type WrapColor } from '@/shared/types';

export function GiftModel3D({
  type,
  wrapColor = 'crimson',
  opened = true,
  spin = true,
}: {
  type: GiftType;
  wrapColor?: WrapColor;
  opened?: boolean;
  spin?: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const itemRef = useRef<THREE.Group>(null);
  const openProgress = useRef(opened ? 1 : 0);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (groupRef.current && spin) {
      groupRef.current.rotation.y = t * 0.55;
    }

    const target = opened ? 1 : 0;
    openProgress.current = THREE.MathUtils.lerp(openProgress.current, target, Math.min(1, delta * 4.2));
    const p = openProgress.current;

    if (lidRef.current) {
      lidRef.current.position.y = 0.56 + p * 0.95;
      lidRef.current.rotation.x = -p * 1.15;
      lidRef.current.position.z = -p * 0.55;
      lidRef.current.scale.setScalar(1 - p * 0.15);
    }
    if (itemRef.current) {
      itemRef.current.position.y = 0.2 + p * 0.65 + (opened ? Math.sin(t * 2.5) * 0.05 : 0);
      itemRef.current.scale.setScalar(Math.max(0.01, p * 1.05));
    }
  });

  const wrap = WRAP_COLORS[wrapColor] || WRAP_COLORS.crimson;

  return (
    <group ref={groupRef}>
      {/* Wrapped gift box base */}
      <group visible={!opened || openProgress.current < 0.99}>
        <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.52, 0.92]} />
          <meshStandardMaterial color={wrap.hex} roughness={0.48} />
        </mesh>
        <mesh position={[0, 0.26, 0]}>
          <boxGeometry args={[0.94, 0.53, 0.16]} />
          <meshStandardMaterial color={wrap.ribbon} metalness={0.68} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.26, 0]}>
          <boxGeometry args={[0.16, 0.53, 0.94]} />
          <meshStandardMaterial color={wrap.ribbon} metalness={0.68} roughness={0.28} />
        </mesh>
      </group>

      {/* Animated popping lid */}
      <group ref={lidRef} position={[0, 0.56, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.0, 0.18, 1.0]} />
          <meshStandardMaterial color={wrap.hex} roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.14, 0]} rotation={[0, 0.4, 0.3]}>
          <torusGeometry args={[0.14, 0.045, 8, 16]} />
          <meshStandardMaterial color={wrap.ribbon} metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.14, 0]} rotation={[0, -0.4, -0.3]}>
          <torusGeometry args={[0.14, 0.045, 8, 16]} />
          <meshStandardMaterial color={wrap.ribbon} metalness={0.75} roughness={0.25} />
        </mesh>
      </group>

      {/* Inner 3D Keepsake asset */}
      <group ref={itemRef} position={[0, 0.85, 0]}>
        {type === 'teddy_bear' && (
          <group>
            <mesh position={[0, 0, 0]} castShadow>
              <sphereGeometry args={[0.3, 16, 16]} />
              <meshStandardMaterial color="#b97b4c" roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.34, 0]}>
              <sphereGeometry args={[0.24, 16, 16]} />
              <meshStandardMaterial color="#b97b4c" roughness={0.92} />
            </mesh>
            <mesh position={[-0.18, 0.52, 0]}>
              <sphereGeometry args={[0.09, 10, 10]} />
              <meshStandardMaterial color="#b97b4c" roughness={0.92} />
            </mesh>
            <mesh position={[0.18, 0.52, 0]}>
              <sphereGeometry args={[0.09, 10, 10]} />
              <meshStandardMaterial color="#b97b4c" roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.3, 0.21]}>
              <sphereGeometry args={[0.08, 10, 10]} />
              <meshStandardMaterial color="#e0be99" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.21, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.2, 0.05, 8, 16]} />
              <meshStandardMaterial color="#b81d2a" roughness={0.88} />
            </mesh>
          </group>
        )}

        {type === 'rose' && (
          <group rotation={[0, 0, 0.16]}>
            <mesh position={[0, -0.05, 0]}>
              <cylinderGeometry args={[0.03, 0.035, 0.72, 8]} />
              <meshStandardMaterial color="#235c36" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.36, 0]}>
              <dodecahedronGeometry args={[0.19, 1]} />
              <meshStandardMaterial color="#cc1f3e" emissive="#520816" emissiveIntensity={0.4} roughness={0.45} />
            </mesh>
            <mesh position={[0.14, 0.05, 0]} rotation={[0, 0, -0.8]}>
              <boxGeometry args={[0.05, 0.2, 0.12]} />
              <meshStandardMaterial color="#2d6e40" roughness={0.75} />
            </mesh>
          </group>
        )}

        {type === 'snow_globe' && (
          <group>
            <mesh position={[0, -0.22, 0]}>
              <cylinderGeometry args={[0.28, 0.34, 0.24, 18]} />
              <meshStandardMaterial color="#4e2e18" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.12, 0]}>
              <sphereGeometry args={[0.38, 22, 22]} />
              <meshPhysicalMaterial
                color="#cce8f7"
                transparent
                opacity={0.42}
                roughness={0.05}
                metalness={0.1}
                clearcoat={1}
              />
            </mesh>
            {/* Tiny pine tree inside globe */}
            <mesh position={[0, 0.08, 0]}>
              <coneGeometry args={[0.15, 0.34, 8]} />
              <meshStandardMaterial color="#1f613b" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.26, 0]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshBasicMaterial color="#ffe07a" />
            </mesh>
          </group>
        )}

        {type === 'heart' && (
          <group rotation={[0, 0, Math.PI / 4]}>
            <mesh position={[-0.12, 0.12, 0]}>
              <sphereGeometry args={[0.2, 16, 16]} />
              <meshPhysicalMaterial
                color="#e82e52"
                emissive="#a81232"
                emissiveIntensity={0.65}
                roughness={0.12}
                clearcoat={1}
              />
            </mesh>
            <mesh position={[0.12, -0.12, 0]}>
              <sphereGeometry args={[0.2, 16, 16]} />
              <meshPhysicalMaterial
                color="#e82e52"
                emissive="#a81232"
                emissiveIntensity={0.65}
                roughness={0.12}
                clearcoat={1}
              />
            </mesh>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.36, 0.36, 0.26]} />
              <meshPhysicalMaterial
                color="#e82e52"
                emissive="#a81232"
                emissiveIntensity={0.65}
                roughness={0.12}
                clearcoat={1}
              />
            </mesh>
          </group>
        )}

        {type === 'chocolates' && (
          <group>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.72, 0.18, 0.56]} />
              <meshStandardMaterial color="#592e1a" roughness={0.5} />
            </mesh>
            {[-0.2, 0, 0.2].map((x, xi) =>
              [-0.12, 0.12].map((z, zi) => (
                <mesh key={`${xi}-${zi}`} position={[x, 0.12, z]}>
                  <sphereGeometry args={[0.085, 10, 10]} />
                  <meshStandardMaterial color={(xi + zi) % 2 === 0 ? '#3a1f12' : '#d49d5e'} roughness={0.35} />
                </mesh>
              ))
            )}
          </group>
        )}

        {type === 'star' && (
          <group>
            <mesh>
              <octahedronGeometry args={[0.36, 0]} />
              <meshStandardMaterial
                color="#ffe380"
                emissive="#ffbd33"
                emissiveIntensity={1.6}
                metalness={0.78}
                roughness={0.18}
              />
            </mesh>
            <mesh rotation={[0, Math.PI / 4, Math.PI / 4]}>
              <octahedronGeometry args={[0.3, 0]} />
              <meshStandardMaterial color="#ffd559" emissive="#ffb024" emissiveIntensity={1.2} />
            </mesh>
          </group>
        )}

        {type === 'mini_tree' && (
          <group>
            <mesh position={[0, -0.25, 0]}>
              <cylinderGeometry args={[0.16, 0.12, 0.22, 10]} />
              <meshStandardMaterial color="#8c3224" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.02, 0]}>
              <coneGeometry args={[0.3, 0.42, 9]} />
              <meshStandardMaterial color="#1a5c37" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.28, 0]}>
              <coneGeometry args={[0.21, 0.34, 9]} />
              <meshStandardMaterial color="#237045" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.49, 0]}>
              <octahedronGeometry args={[0.075, 0]} />
              <meshStandardMaterial color="#ffe066" emissive="#ffbe33" emissiveIntensity={1.8} />
            </mesh>
          </group>
        )}

        {type === 'custom' && (
          <group>
            <mesh>
              <dodecahedronGeometry args={[0.32, 0]} />
              <meshPhysicalMaterial
                color={wrap.ribbon}
                emissive={wrap.hex}
                emissiveIntensity={0.35}
                metalness={0.75}
                roughness={0.18}
                clearcoat={1}
              />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}
