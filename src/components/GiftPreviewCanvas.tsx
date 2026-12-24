'use client';

import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { GiftType, WrapColor } from '@/shared/types';
import { GiftModel3D } from '@/scene/components/GiftModels';

export function GiftPreviewCanvas({
  type,
  wrapColor,
  opened,
}: {
  type: GiftType;
  wrapColor: WrapColor;
  opened: boolean;
}) {
  return (
    <div className="h-52 w-full overflow-hidden rounded-xl border border-white/10 bg-gradient-to-b from-slate-900/90 to-slate-950/90">
      <Canvas camera={{ position: [0, 1.45, 2.55], fov: 42 }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[4, 6, 4]} intensity={1.8} color="#fff1d6" />
        <pointLight position={[-3, 2, -2]} intensity={8} color="#82c4ff" distance={10} />
        <group position={[0, -0.45, 0]}>
          <GiftModel3D type={type} wrapColor={wrapColor} opened={opened} spin />
        </group>
        <OrbitControls enableZoom={false} enablePan={false} />
      </Canvas>
    </div>
  );
}
