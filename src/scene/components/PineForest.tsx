'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { PINE_TREES } from '@/shared/worldConfig';

export function PineForest() {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const foliage1Ref = useRef<THREE.InstancedMesh>(null);
  const foliage2Ref = useRef<THREE.InstancedMesh>(null);
  const foliage3Ref = useRef<THREE.InstancedMesh>(null);
  const snow1Ref = useRef<THREE.InstancedMesh>(null);
  const snow2Ref = useRef<THREE.InstancedMesh>(null);
  const snow3Ref = useRef<THREE.InstancedMesh>(null);

  const trees = PINE_TREES;

  useEffect(() => {
    const dummy = new THREE.Object3D();
    trees.forEach((t, i) => {
      const s = t.scale;

      // Trunk
      dummy.position.set(t.x, t.y + 0.8 * s, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      // Foliage Tier 1 (bottom)
      dummy.position.set(t.x, t.y + 2.35 * s, t.z);
      dummy.updateMatrix();
      foliage1Ref.current?.setMatrixAt(i, dummy.matrix);
      dummy.position.set(t.x, t.y + 2.75 * s, t.z);
      dummy.scale.set(s * 0.96, s * 0.55, s * 0.96);
      dummy.updateMatrix();
      snow1Ref.current?.setMatrixAt(i, dummy.matrix);

      // Foliage Tier 2 (mid)
      dummy.scale.set(s, s, s);
      dummy.position.set(t.x, t.y + 4.1 * s, t.z);
      dummy.updateMatrix();
      foliage2Ref.current?.setMatrixAt(i, dummy.matrix);
      dummy.position.set(t.x, t.y + 4.48 * s, t.z);
      dummy.scale.set(s * 0.94, s * 0.55, s * 0.94);
      dummy.updateMatrix();
      snow2Ref.current?.setMatrixAt(i, dummy.matrix);

      // Foliage Tier 3 (top)
      dummy.scale.set(s, s, s);
      dummy.position.set(t.x, t.y + 5.75 * s, t.z);
      dummy.updateMatrix();
      foliage3Ref.current?.setMatrixAt(i, dummy.matrix);
      dummy.position.set(t.x, t.y + 6.12 * s, t.z);
      dummy.scale.set(s * 0.9, s * 0.56, s * 0.9);
      dummy.updateMatrix();
      snow3Ref.current?.setMatrixAt(i, dummy.matrix);
    });

    [
      trunkRef,
      foliage1Ref,
      foliage2Ref,
      foliage3Ref,
      snow1Ref,
      snow2Ref,
      snow3Ref,
    ].forEach((r) => {
      if (r.current) {
        r.current.instanceMatrix.needsUpdate = true;
      }
    });
  }, [trees]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.36, 1.8, 7]} />
        <meshStandardMaterial color="#422c1b" roughness={0.95} />
      </instancedMesh>

      <instancedMesh ref={foliage1Ref} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <coneGeometry args={[2.1, 3.0, 8]} />
        <meshStandardMaterial color="#183828" roughness={0.92} flatShading />
      </instancedMesh>
      <instancedMesh ref={foliage2Ref} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <coneGeometry args={[1.65, 2.7, 8]} />
        <meshStandardMaterial color="#1c402d" roughness={0.92} flatShading />
      </instancedMesh>
      <instancedMesh ref={foliage3Ref} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <coneGeometry args={[1.15, 2.3, 8]} />
        <meshStandardMaterial color="#214a34" roughness={0.92} flatShading />
      </instancedMesh>

      {/* Realistic snow dusting resting on upper boughs */}
      <instancedMesh ref={snow1Ref} args={[undefined, undefined, trees.length]} receiveShadow>
        <coneGeometry args={[2.02, 2.0, 8]} />
        <meshStandardMaterial color="#dbe7f5" roughness={0.88} flatShading />
      </instancedMesh>
      <instancedMesh ref={snow2Ref} args={[undefined, undefined, trees.length]} receiveShadow>
        <coneGeometry args={[1.58, 1.85, 8]} />
        <meshStandardMaterial color="#e0ecf8" roughness={0.88} flatShading />
      </instancedMesh>
      <instancedMesh ref={snow3Ref} args={[undefined, undefined, trees.length]} receiveShadow>
        <coneGeometry args={[1.12, 1.7, 8]} />
        <meshStandardMaterial color="#e9f2fc" roughness={0.88} flatShading />
      </instancedMesh>
    </group>
  );
}
