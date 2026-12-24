'use client';

import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { AvatarAppearance } from '@/shared/types';
import { CharacterAvatar } from '@/scene/components/CharacterAvatar';

export function AvatarPreviewCanvas({ appearance }: { appearance: AvatarAppearance }) {
  return (
    <div className="h-60 w-full overflow-hidden rounded-xl border border-white/10 bg-gradient-to-b from-[#0d1c36] to-[#060c1a]">
      <Canvas camera={{ position: [0, 1.25, 3.05], fov: 40 }}>
        <ambientLight intensity={0.75} />
        <directionalLight position={[3, 5, 4]} intensity={1.65} color="#fff0d1" />
        <pointLight position={[-3, 2, 2]} intensity={6} color="#8dc2ff" distance={10} />
        <group position={[0, -0.88, 0]} rotation={[0, 0.25, 0]}>
          <CharacterAvatar appearance={appearance} movementState="idle" />
        </group>
        <OrbitControls enableZoom={false} enablePan={false} target={[0, 0.1, 0]} />
      </Canvas>
    </div>
  );
}
