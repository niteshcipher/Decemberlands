'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type {
  AvatarAppearance,
  DanceType,
  EmoteType,
  MovementState,
} from '@/shared/types';
import {
  getAnimeFaceTexture,
  getBaggyPantsTexture,
  getBurgundyTextSweaterTexture,
  getCrimsonBrocadeTexture,
  getEmeraldGoldTexture,
  getFairIsleTexture,
  getFrostSnowflakeTexture,
  getHairStrandTexture,
  getHolidayPlaidTexture,
  getNameplateTexture,
} from '../avatarTextures';

export interface CharacterAvatarProps {
  appearance: AvatarAppearance;
  username?: string;
  showNameplate?: boolean;
  movementState?: MovementState;
  emote?: EmoteType;
  danceType?: DanceType | null;
  isLocal?: boolean;
  onSelect?: () => void;
}

/** Tiny decorative satin bow used on hair, boots, and stockings */
function MiniBow({
  color,
  position,
  rotation = [0, 0, 0],
  scale = 1,
}: {
  color: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh position={[-0.045, 0, 0]} rotation={[0, 0, 0.35]}>
        <torusGeometry args={[0.036, 0.013, 6, 12]} />
        <meshStandardMaterial color={color} roughness={0.42} />
      </mesh>
      <mesh position={[0.045, 0, 0]} rotation={[0, 0, -0.35]}>
        <torusGeometry args={[0.036, 0.013, 6, 12]} />
        <meshStandardMaterial color={color} roughness={0.42} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.018, 8, 8]} />
        <meshStandardMaterial color={color} roughness={0.38} />
      </mesh>
      <mesh position={[-0.028, -0.045, 0]} rotation={[0, 0, 0.28]}>
        <boxGeometry args={[0.016, 0.075, 0.008]} />
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
      <mesh position={[0.028, -0.045, 0]} rotation={[0, 0, -0.28]}>
        <boxGeometry args={[0.016, 0.075, 0.008]} />
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
    </group>
  );
}

/** Pleated winter skirt around waist (matches all 3 female reference images!) */
function PleatedSkirt({
  color,
  trimColor,
  y,
  radiusTop = 0.2,
  radiusBot = 0.36,
  height = 0.24,
  buttons = false,
}: {
  color: string;
  trimColor: string;
  y: number;
  radiusTop?: number;
  radiusBot?: number;
  height?: number;
  buttons?: boolean;
}) {
  const pleats = 14;
  return (
    <group position={[0, y, 0]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[radiusTop, radiusBot, height, pleats * 2]} />
        <meshStandardMaterial color={color} roughness={0.62} />
      </mesh>
      {/* Crisp pleated folds orbiting skirt */}
      {Array.from({ length: pleats }, (_, i) => {
        const a = (i / pleats) * Math.PI * 2;
        const r = (radiusTop + radiusBot) * 0.49;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * r, -0.01, Math.sin(a) * r]}
            rotation={[Math.sin(a) * 0.42, -a, -Math.cos(a) * 0.42]}
            castShadow
          >
            <boxGeometry args={[0.026, height * 1.02, 0.068]} />
            <meshStandardMaterial color={color} roughness={0.6} />
          </mesh>
        );
      })}
      {/* Gold / lace bottom trim */}
      <mesh position={[0, -height / 2 + 0.014, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radiusBot - 0.008, 0.016, 6, 28]} />
        <meshStandardMaterial color={trimColor} metalness={trimColor === '#e5bf5c' ? 0.85 : 0.05} roughness={0.35} />
      </mesh>
      {buttons && (
        <group>
          <mesh position={[-0.08, 0.04, radiusTop + 0.03]}>
            <sphereGeometry args={[0.016, 8, 8]} />
            <meshStandardMaterial color="#d9b04a" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[-0.09, -0.03, radiusTop + 0.07]}>
            <sphereGeometry args={[0.016, 8, 8]} />
            <meshStandardMaterial color="#d9b04a" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/** Real sculpted tapered 3D curved hair lock using CatmullRomCurve3 (silky UGC-quality strands!) */
function HairStrand({
  points,
  radius = 0.045,
  taper = 0.14,
  flatX = 1.0,
  hairTex,
  hairColor,
}: {
  points: Array<[number, number, number]>;
  radius?: number;
  taper?: number;
  flatX?: number;
  hairTex: THREE.CanvasTexture;
  hairColor: string;
}) {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const tubularSegments = 14;
    const radialSegments = 7;
    const g = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
    const pos = g.attributes.position;
    const center = new THREE.Vector3();
    const v = new THREE.Vector3();
    const ringCount = radialSegments + 1;

    for (let i = 0; i <= tubularSegments; i++) {
      const t = i / tubularSegments;
      curve.getPointAt(t, center);
      // Lush mid-body swell tapering gracefully to a silky pointed tip!
      const swell = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.65);
      const scale = Math.max(taper, (1 - Math.pow(t, 1.55)) * (0.72 + 0.42 * swell));
      for (let j = 0; j < ringCount; j++) {
        const idx = i * ringCount + j;
        v.fromBufferAttribute(pos, idx).sub(center);
        v.x *= scale * flatX;
        v.y *= scale;
        v.z *= scale;
        pos.setXYZ(idx, center.x + v.x, center.y + v.y, center.z + v.z);
      }
    }
    g.computeVertexNormals();
    return g;
  }, [points, radius, taper, flatX]);

  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial
        map={hairTex}
        color={hairColor}
        roughness={0.38}
        metalness={0.08}
      />
    </mesh>
  );
}

/** Anime-inspired multi-strand layered UGC-style hairstyles matching all 3 reference sheets */
function ReferenceHair({
  style,
  hairColor,
  scarfColor,
  preset,
  ponytailRef,
}: {
  style: AvatarAppearance['hairStyle'];
  hairColor: string;
  scarfColor: string;
  preset?: AvatarAppearance['outfitPreset'];
  ponytailRef: React.RefObject<THREE.Group | null>;
}) {
  const hairTex = useMemo(() => getHairStrandTexture(hairColor), [hairColor]);
  const matProps = {
    map: hairTex,
    color: '#ffffff',
    roughness: 0.38,
    metalness: 0.08,
  };

  return (
    <group>
      {/* Full-coverage silky hair base dome (clears skin head top completely by +9cm!) */}
      <mesh position={[0, 0.095, -0.012]} scale={[1.09, 0.96, 1.1]} castShadow>
        <sphereGeometry args={[0.228, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
        <meshStandardMaterial {...matProps} />
      </mesh>
      <mesh position={[0, 0.185, -0.012]} scale={[1.08, 0.68, 1.08]} castShadow>
        <sphereGeometry args={[0.22, 24, 18]} />
        <meshStandardMaterial {...matProps} />
      </mesh>
      <mesh position={[0, 0.01, -0.075]} scale={[1.09, 1.05, 0.88]} castShadow>
        <sphereGeometry args={[0.215, 24, 18]} />
        <meshStandardMaterial {...matProps} />
      </mesh>

      {/* Subtle cute curved anime ahoge hair tuft on top */}
      <HairStrand
        hairTex={hairTex}
        hairColor="#ffffff"
        radius={0.024}
        taper={0.12}
        points={[
          [0, 0.315, 0.01],
          [0.03, 0.375, 0.03],
          [0.085, 0.365, 0.06],
        ]}
      />

      {/* Silky layered back nape strands covering rear head nicely */}
      {[-0.14, -0.085, -0.03, 0.03, 0.085, 0.14].map((nx, i) => (
        <HairStrand
          key={`nape-${i}`}
          hairTex={hairTex}
          hairColor="#ffffff"
          radius={0.056}
          taper={0.22}
          points={[
            [nx * 0.85, 0.24, -0.14],
            [nx, 0.05, -0.225],
            [nx * 1.05, -0.14 - (i % 2) * 0.035, -0.2],
          ]}
        />
      ))}

      {/* Cute curved face-framing side cheek wisps (all styles) */}
      {[-1, 1].map((side) => (
        <HairStrand
          key={`cheek-${side}`}
          hairTex={hairTex}
          hairColor="#ffffff"
          radius={0.048}
          taper={0.18}
          points={[
            [side * 0.18, 0.19, 0.09],
            [side * 0.225, 0.02, 0.115],
            [side * 0.205, -0.16, 0.095],
          ]}
        />
      ))}

      {/* Tiny hair clip bows matching Ref 2 (black) & Ref 3 (dark green) */}
      {preset === 'nordic_monochrome' && (
        <>
          <MiniBow color="#14161b" position={[-0.16, 0.145, 0.192]} rotation={[0.1, -0.4, 0.25]} scale={0.84} />
          <MiniBow color="#14161b" position={[0.16, 0.145, 0.192]} rotation={[0.1, 0.4, -0.25]} scale={0.84} />
        </>
      )}
      {preset === 'burgundy_reindeer' && (
        <>
          <MiniBow color="#1d4d32" position={[-0.15, 0.14, 0.196]} rotation={[0.1, -0.3, 0.22]} scale={0.82} />
          <MiniBow color="#1d4d32" position={[0.15, 0.14, 0.196]} rotation={[0.1, 0.3, -0.22]} scale={0.82} />
        </>
      )}

      {/* ===== 1. MESSY ANIME BANGS / SHORT / SIDEPART / SPIKY ===== */}
      {(style === 'messy_bangs' || style === 'short' || style === 'sidepart' || style === 'spiky') && (
        <group>
          {/* 7 curved tapered feathered bangs draping naturally over brow */}
          {[-0.145, -0.098, -0.048, 0, 0.048, 0.098, 0.145].map((fx, i) => (
            <HairStrand
              key={`mb-${i}`}
              hairTex={hairTex}
              hairColor="#ffffff"
              radius={0.042}
              taper={0.14}
              flatX={1.15}
              points={[
                [fx * 0.72, 0.275, 0.06],
                [fx * 0.96, 0.145, 0.198 - Math.abs(fx) * 0.14],
                [fx * 1.04 + (i % 2 === 0 ? 0.014 : -0.014), 0.005 + (i % 2) * 0.028, 0.192 - Math.abs(fx) * 0.12],
              ]}
            />
          ))}
          {/* Extra dynamic crown spikes for spiky style */}
          {style === 'spiky' &&
            [
              { x: -0.11, z: 0.05, tx: -0.22, ty: 0.41, tz: 0.08 },
              { x: -0.03, z: 0.04, tx: -0.05, ty: 0.44, tz: 0.11 },
              { x: 0.05, z: 0.04, tx: 0.09, ty: 0.43, tz: 0.1 },
              { x: 0.12, z: 0.01, tx: 0.23, ty: 0.39, tz: 0.02 },
              { x: -0.07, z: -0.06, tx: -0.14, ty: 0.4, tz: -0.15 },
              { x: 0.06, z: -0.07, tx: 0.15, ty: 0.39, tz: -0.16 },
            ].map((sp, i) => (
              <HairStrand
                key={`spk-${i}`}
                hairTex={hairTex}
                hairColor="#ffffff"
                radius={0.052}
                taper={0.1}
                points={[
                  [sp.x, 0.25, sp.z],
                  [(sp.x + sp.tx) * 0.5, 0.35, (sp.z + sp.tz) * 0.5],
                  [sp.tx, sp.ty, sp.tz],
                ]}
              />
            ))}
        </group>
      )}

      {/* ===== 2. FLUFFY SNOW-WHITE ANIME HAIR (Ref 2 Male!) ===== */}
      {style === 'fluffy' && (
        <group>
          {/* 14 sculpted curved fluffy volume locks radiating around head */}
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            const sin = Math.sin(a);
            const cos = Math.cos(a);
            const tier = i % 2 === 0 ? 0.0 : 0.045;
            return (
              <HairStrand
                key={`fl-${i}`}
                hairTex={hairTex}
                hairColor="#ffffff"
                radius={0.062}
                taper={0.16}
                points={[
                  [cos * 0.1, 0.28 + tier * 0.5, sin * 0.1],
                  [cos * 0.24, 0.18 + tier, sin * 0.24],
                  [cos * 0.29, 0.01 + tier * 0.8, sin * 0.28],
                ]}
              />
            );
          })}
          {/* Soft drooping curved front fringe framing eyes */}
          {[-0.12, -0.06, 0, 0.06, 0.12].map((bx, i) => (
            <HairStrand
              key={`flb-${i}`}
              hairTex={hairTex}
              hairColor="#ffffff"
              radius={0.048}
              taper={0.15}
              points={[
                [bx * 0.65, 0.29, 0.08],
                [bx, 0.15, 0.22],
                [bx * 1.06, -0.025 + (i % 2) * 0.025, 0.2],
              ]}
            />
          ))}
        </group>
      )}

      {/* ===== 3. GIANT CURLY TWIN PIGTAILS (Ref 1 Female & Ref 3 Female!) ===== */}
      {style === 'twintails' && (
        <group>
          {/* Silky curved straight-across doll bangs */}
          {[-0.14, -0.085, -0.03, 0.03, 0.085, 0.14].map((bx, i) => (
            <HairStrand
              key={`tb-${i}`}
              hairTex={hairTex}
              hairColor="#ffffff"
              radius={0.044}
              taper={0.18}
              flatX={1.15}
              points={[
                [bx * 0.72, 0.275, 0.06],
                [bx * 0.95, 0.16, 0.202 - Math.abs(bx) * 0.12],
                [bx, 0.045 + (i % 2) * 0.015, 0.195 - Math.abs(bx) * 0.12],
              ]}
            />
          ))}
          {/* Swaying multi-strand coiled S-curve twin pigtails */}
          <group ref={ponytailRef}>
            {[-1, 1].map((side) => (
              <group key={`tt-${side}`}>
                {/* Main voluminous spiral drill curl */}
                <HairStrand
                  hairTex={hairTex}
                  hairColor="#ffffff"
                  radius={0.095}
                  taper={0.18}
                  points={[
                    [side * 0.2, 0.18, -0.03],
                    [side * 0.36, 0.12, -0.02],
                    [side * 0.31, -0.1, -0.1],
                    [side * 0.42, -0.32, 0.02],
                    [side * 0.33, -0.56, -0.06],
                    [side * 0.39, -0.72, 0.05],
                  ]}
                />
                {/* Secondary offset silky ribbon curl weaving alongside */}
                <HairStrand
                  hairTex={hairTex}
                  hairColor="#ffffff"
                  radius={0.068}
                  taper={0.15}
                  points={[
                    [side * 0.21, 0.16, -0.06],
                    [side * 0.33, 0.04, 0.05],
                    [side * 0.42, -0.18, -0.02],
                    [side * 0.3, -0.44, 0.07],
                    [side * 0.36, -0.66, -0.02],
                  ]}
                />
                {/* Delicate playful side flyaway curl */}
                <HairStrand
                  hairTex={hairTex}
                  hairColor="#ffffff"
                  radius={0.04}
                  taper={0.12}
                  points={[
                    [side * 0.22, 0.14, 0.02],
                    [side * 0.39, -0.02, 0.09],
                    [side * 0.46, -0.24, 0.04],
                  ]}
                />
              </group>
            ))}
          </group>
        </group>
      )}

      {/* ===== 4. LONG SILKY CURLED SILVER HAIR (Ref 2 Female!) ===== */}
      {(style === 'longcurl' || style === 'wavy') && (
        <group>
          {/* Soft center-parted curtain bangs */}
          {[-1, 1].map((side) => (
            <group key={`lc-${side}`}>
              <HairStrand
                hairTex={hairTex}
                hairColor="#ffffff"
                radius={0.044}
                taper={0.16}
                points={[
                  [side * 0.02, 0.28, 0.08],
                  [side * 0.095, 0.17, 0.2],
                  [side * 0.175, 0.04, 0.165],
                ]}
              />
              {/* Long flowing front S-wave locks draped over shoulders */}
              <HairStrand
                hairTex={hairTex}
                hairColor="#ffffff"
                radius={0.066}
                taper={0.16}
                points={[
                  [side * 0.19, 0.19, 0.05],
                  [side * 0.245, -0.05, 0.11],
                  [side * 0.205, -0.32, 0.08],
                  [side * 0.28, -0.56, 0.13],
                ]}
              />
              {/* Outer airy curled tendril */}
              <HairStrand
                hairTex={hairTex}
                hairColor="#ffffff"
                radius={0.042}
                taper={0.12}
                points={[
                  [side * 0.21, 0.14, 0.01],
                  [side * 0.29, -0.15, 0.07],
                  [side * 0.34, -0.44, 0.14],
                ]}
              />
            </group>
          ))}
          {/* 7 cascading silky wavy back hair strands */}
          {[-0.18, -0.12, -0.06, 0, 0.06, 0.12, 0.18].map((wx, i) => (
            <HairStrand
              key={`lb-${i}`}
              hairTex={hairTex}
              hairColor="#ffffff"
              radius={0.065}
              taper={0.18}
              points={[
                [wx * 0.88, 0.24, -0.12],
                [wx, -0.05, -0.24],
                [wx * 1.12, -0.34, -0.2],
                [wx * 1.18 + (i % 2 === 0 ? 0.03 : -0.03), -0.62, -0.25],
              ]}
            />
          ))}
        </group>
      )}

      {/* ===== 5. LAYERED INWARD-CURVED BOB ===== */}
      {style === 'bob' && (
        <group>
          {[-0.13, -0.065, 0, 0.065, 0.13].map((bx, i) => (
            <HairStrand
              key={`bb-${i}`}
              hairTex={hairTex}
              hairColor="#ffffff"
              radius={0.042}
              taper={0.18}
              points={[
                [bx * 0.72, 0.27, 0.06],
                [bx, 0.16, 0.2],
                [bx * 1.02, 0.06, 0.195],
              ]}
            />
          ))}
          {[-1, 1].map((side) => (
            <HairStrand
              key={`bs-${side}`}
              hairTex={hairTex}
              hairColor="#ffffff"
              radius={0.072}
              taper={0.28}
              points={[
                [side * 0.19, 0.18, 0.01],
                [side * 0.24, -0.02, 0.04],
                [side * 0.19, -0.2, 0.06],
              ]}
            />
          ))}
        </group>
      )}

      {/* ===== 6. HIGH DYNAMIC PONYTAIL ===== */}
      {style === 'ponytail' && (
        <group ref={ponytailRef} position={[0, 0.16, -0.21]}>
          <mesh rotation={[Math.PI / 2 - 0.3, 0, 0]}>
            <torusGeometry args={[0.072, 0.028, 10, 18]} />
            <meshStandardMaterial color={scarfColor} roughness={0.85} />
          </mesh>
          {[-0.045, 0, 0.045].map((px, i) => (
            <HairStrand
              key={`pt-${i}`}
              hairTex={hairTex}
              hairColor="#ffffff"
              radius={0.056}
              taper={0.16}
              points={[
                [px * 0.6, 0.01, -0.02],
                [px * 1.2, -0.14, -0.15],
                [px * 1.4, -0.36, -0.11],
                [px * 1.5, -0.58, -0.16],
              ]}
            />
          ))}
        </group>
      )}

      {/* ===== 7. COILED BRAIDED TOP BUN + GOLDEN HAIRPIN ===== */}
      {style === 'bun' && (
        <group position={[0, 0.3, -0.09]}>
          <mesh castShadow>
            <sphereGeometry args={[0.118, 18, 14]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0.2, 0]}>
            <torusGeometry args={[0.098, 0.04, 10, 20]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[0.02, 0.02, 0]} rotation={[0.15, 0.2, 1.05]}>
            <cylinderGeometry args={[0.008, 0.012, 0.29, 6]} />
            <meshStandardMaterial color="#e6bf5a" metalness={0.92} roughness={0.2} />
          </mesh>
          <mesh position={[0.14, 0.09, 0.02]}>
            <sphereGeometry args={[0.024, 8, 8]} />
            <meshStandardMaterial color="#f5d57a" metalness={0.92} roughness={0.18} />
          </mesh>
        </group>
      )}
    </group>
  );
}

export function CharacterAvatar({
  appearance,
  username,
  showNameplate = false,
  movementState = 'idle',
  emote = 'none',
  danceType = null,
  isLocal = false,
  onSelect,
}: CharacterAvatarProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftHipRef = useRef<THREE.Group>(null);
  const rightHipRef = useRef<THREE.Group>(null);
  const leftKneeRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);
  const scarfTailRef = useRef<THREE.Mesh>(null);
  const ponytailRef = useRef<THREE.Group | null>(null);
  const phaseRef = useRef(Math.random() * 6.28);

  const isFemale = appearance.bodyType === 'female';
  const preset = appearance.outfitPreset || 'custom';

  const faceTex = useMemo(
    () => getAnimeFaceTexture(appearance.skinTone, appearance.bodyType),
    [appearance.skinTone, appearance.bodyType]
  );
  const fairIsleTex = useMemo(() => getFairIsleTexture(), []);
  const brocadeTex = useMemo(() => getCrimsonBrocadeTexture(), []);
  const burgundyTex = useMemo(() => getBurgundyTextSweaterTexture(), []);
  const frostTex = useMemo(() => getFrostSnowflakeTexture(), []);
  const emeraldTex = useMemo(() => getEmeraldGoldTexture(), []);
  const plaidTex = useMemo(() => getHolidayPlaidTexture(), []);
  const baggyPantsTex = useMemo(
    () => getBaggyPantsTexture(appearance.pantsColor),
    [appearance.pantsColor]
  );
  const nameplateTex = useMemo(
    () => (showNameplate && username ? getNameplateTexture(username, isLocal) : null),
    [showNameplate, username, isLocal]
  );

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime + phaseRef.current;
    const damp = Math.min(1, delta * 12);

    const body = bodyRef.current;
    const head = headRef.current;
    const lArm = leftArmRef.current;
    const rArm = rightArmRef.current;
    const lHip = leftHipRef.current;
    const rHip = rightHipRef.current;
    const lKnee = leftKneeRef.current;
    const rKnee = rightKneeRef.current;
    if (!body || !head || !lArm || !rArm || !lHip || !rHip || !lKnee || !rKnee) return;

    let bodyY = 0;
    let bodyZ = 0;
    let bodyRotX = 0;
    let bodyRotZ = 0;
    let headRotX = 0;
    let headRotY = 0;
    let lArmX = 0.04;
    let lArmZ = isFemale ? 0.14 : 0.08;
    let rArmX = 0.04;
    let rArmZ = isFemale ? -0.14 : -0.08;
    let lHipX = 0;
    let rHipX = 0;
    let lKneeX = 0;
    let rKneeX = 0;

    if (movementState === 'dance') {
      const d = danceType || 'slow';
      if (d === 'holding_hands') {
        // Arms reach straight forward to clasp partner's hands while gently swaying together!
        const sway = Math.sin(t * 2.1);
        bodyRotZ = sway * 0.065;
        bodyY = Math.abs(Math.sin(t * 2.1)) * 0.032;
        lArmX = -1.42 + sway * 0.07;
        rArmX = -1.42 - sway * 0.07;
        lArmZ = -0.14;
        rArmZ = 0.14;
        lHipX = sway * 0.14;
        rHipX = -sway * 0.14;
        lKneeX = 0.08;
        rKneeX = 0.08;
        headRotY = sway * 0.12;
      } else if (d === 'slow' || d === 'romantic') {
        const sway = Math.sin(t * 2.2);
        bodyRotZ = sway * 0.08;
        bodyY = Math.abs(Math.sin(t * 2.2)) * 0.04;
        lArmX = -0.9;
        lArmZ = 0.25;
        rArmX = -0.82;
        rArmZ = -0.22;
        lHipX = sway * 0.16;
        rHipX = -sway * 0.16;
        lKneeX = 0.1;
        rKneeX = 0.1;
        headRotY = sway * 0.14;
      } else if (d === 'waltz') {
        const w = Math.sin(t * 3.1);
        bodyY = Math.abs(Math.sin(t * 3.1)) * 0.09;
        bodyRotZ = w * 0.1;
        lArmX = -1.0;
        lArmZ = 0.45;
        rArmX = -1.0;
        rArmZ = -0.45;
        lHipX = w * 0.36;
        rHipX = -w * 0.36;
        lKneeX = Math.max(0, -w * 0.32);
        rKneeX = Math.max(0, w * 0.32);
      } else {
        const b = Math.sin(t * 5.8);
        bodyY = Math.abs(Math.sin(t * 5.8)) * 0.14;
        bodyRotZ = Math.sin(t * 2.9) * 0.11;
        lArmX = -0.55 + b * 1.15;
        rArmX = -0.55 - b * 1.15;
        lArmZ = 0.4 + Math.abs(b) * 0.35;
        rArmZ = -0.4 - Math.abs(b) * 0.35;
        lHipX = b * 0.42;
        rHipX = -b * 0.42;
        lKneeX = Math.max(0, -b * 0.45);
        rKneeX = Math.max(0, b * 0.45);
        headRotY = Math.sin(t * 2.9) * 0.22;
      }
    } else if (movementState === 'walk') {
      const s = Math.sin(t * 8.0);
      bodyY = Math.abs(s) * 0.04;
      bodyRotX = 0.04;
      lHipX = s * 0.56;
      rHipX = -s * 0.56;
      lKneeX = Math.max(0, -s * 0.52);
      rKneeX = Math.max(0, s * 0.52);
      lArmX = -s * 0.48;
      rArmX = s * 0.48;
    } else if (movementState === 'run') {
      const s = Math.sin(t * 12.2);
      bodyY = Math.abs(s) * 0.085;
      bodyRotX = 0.16;
      lHipX = s * 0.92;
      rHipX = -s * 0.92;
      lKneeX = Math.max(0, -s * 0.95) + 0.12;
      rKneeX = Math.max(0, s * 0.95) + 0.12;
      lArmX = -s * 0.88;
      rArmX = s * 0.88;
    } else if (movementState === 'skate') {
      const glide = Math.sin(t * 2.5);
      bodyY = 0.02;
      bodyRotX = 0.14;
      bodyRotZ = glide * 0.12;
      lHipX = glide * 0.38;
      rHipX = -glide * 0.38;
      lKneeX = 0.22;
      rKneeX = 0.22;
      lArmZ = 0.52;
      rArmZ = -0.52;
    } else if (movementState === 'jump') {
      bodyY = 0.05;
      lArmX = -0.9;
      rArmX = -0.9;
      lHipX = -0.35;
      rHipX = 0.28;
      lKneeX = 0.48;
      rKneeX = 0.32;
    } else if (movementState === 'sit' || emote === 'sit') {
      bodyY = -0.17;
      bodyZ = -0.04;
      bodyRotX = -0.04;
      lHipX = -Math.PI * 0.48;
      rHipX = -Math.PI * 0.48;
      lKneeX = Math.PI * 0.48;
      rKneeX = Math.PI * 0.48;
      lArmX = -0.52;
      lArmZ = 0.16;
      rArmX = -0.52;
      rArmZ = -0.16;
    } else {
      bodyY = Math.sin(t * 1.9) * 0.012;
      headRotY = Math.sin(t * 0.7) * 0.06;
    }

    if (emote === 'wave') {
      rArmX = -2.5;
      rArmZ = -0.55 + Math.sin(t * 10.5) * 0.35;
      headRotY = 0.12;
    } else if (emote === 'clap') {
      lArmX = -1.15;
      rArmX = -1.15;
      lArmZ = -0.22 + Math.sin(t * 11) * 0.22;
      rArmZ = 0.22 - Math.sin(t * 11) * 0.22;
    } else if (emote === 'cheer') {
      lArmX = -2.65 + Math.sin(t * 8) * 0.18;
      rArmX = -2.65 - Math.sin(t * 8) * 0.18;
      bodyY += Math.abs(Math.sin(t * 6.5)) * 0.1;
    } else if (emote === 'laugh') {
      headRotX = -0.2 + Math.sin(t * 12) * 0.08;
      bodyRotX = Math.sin(t * 12) * 0.05;
    } else if (emote === 'hot_cocoa') {
      rArmX = -1.2;
      rArmZ = -0.2;
      headRotX = -0.05;
    }

    body.position.y = THREE.MathUtils.lerp(body.position.y, bodyY, damp);
    body.position.z = THREE.MathUtils.lerp(body.position.z, bodyZ, damp);
    body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, bodyRotX, damp);
    body.rotation.z = THREE.MathUtils.lerp(body.rotation.z, bodyRotZ, damp);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, headRotX, damp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, headRotY, damp);
    lArm.rotation.x = THREE.MathUtils.lerp(lArm.rotation.x, lArmX, damp);
    lArm.rotation.z = THREE.MathUtils.lerp(lArm.rotation.z, lArmZ, damp);
    rArm.rotation.x = THREE.MathUtils.lerp(rArm.rotation.x, rArmX, damp);
    rArm.rotation.z = THREE.MathUtils.lerp(rArm.rotation.z, rArmZ, damp);
    lHip.rotation.x = THREE.MathUtils.lerp(lHip.rotation.x, lHipX, damp);
    rHip.rotation.x = THREE.MathUtils.lerp(rHip.rotation.x, rHipX, damp);
    lKnee.rotation.x = THREE.MathUtils.lerp(lKnee.rotation.x, lKneeX, damp);
    rKnee.rotation.x = THREE.MathUtils.lerp(rKnee.rotation.x, rKneeX, damp);

    if (scarfTailRef.current) {
      const swayAmt = movementState === 'run' ? 0.55 : movementState === 'walk' || movementState === 'skate' ? 0.28 : 0.08;
      scarfTailRef.current.rotation.x = 0.16 + swayAmt + Math.sin(t * 5.0) * 0.1;
    }
    if (ponytailRef.current) {
      const bounce = movementState === 'run' ? 0.28 : movementState === 'walk' ? 0.12 : 0.03;
      ponytailRef.current.rotation.x = bounce + Math.sin(t * 5.5) * 0.06;
    }
  });

  // Reference Roblox-cute proportions: oversized blocky sweater for Male, sleek fitted torso + pleated skirt for Female
  const torsoW = isFemale ? 0.36 : 0.49;
  const torsoH = isFemale ? 0.5 : 0.58;
  const torsoD = isFemale ? 0.22 : 0.27;
  const shoulderX = isFemale ? 0.25 : 0.35;
  const armW = isFemale ? 0.125 : 0.21;
  const hipX = isFemale ? 0.115 : 0.135;
  const legW = isFemale ? 0.19 : 0.225;

  // Choose sweater/dress texture directly matching all 6 matching holiday outfit sets!
  const torsoTexture =
    preset === 'nordic_monochrome' && !isFemale
      ? fairIsleTex
      : preset === 'crimson_santa' && isFemale
        ? brocadeTex
        : preset === 'burgundy_reindeer'
          ? burgundyTex
          : preset === 'frost_princess'
            ? frostTex
            : preset === 'velvet_emerald'
              ? emeraldTex
              : preset === 'holiday_plaid'
                ? plaidTex
                : null;

  const hasDressOrSkirt = isFemale || appearance.topStyle === 'dress';

  const armColor =
    (preset === 'crimson_santa' || preset === 'frost_princess' || preset === 'velvet_emerald') && isFemale
      ? appearance.skinTone
      : preset === 'nordic_monochrome' && !isFemale
        ? '#f2f3f5'
        : appearance.topColor;

  const gloveColor =
    preset === 'crimson_santa' && isFemale
      ? '#b3121e'
      : preset === 'nordic_monochrome' && isFemale
        ? '#14161b'
        : preset === 'frost_princess' && isFemale
          ? '#d8ecfa'
          : preset === 'velvet_emerald' && isFemale
            ? '#f5efe6'
            : appearance.skinTone;

  return (
    <group
      ref={rootRef}
      onClick={(e) => {
        if (onSelect) {
          e.stopPropagation();
          onSelect();
        }
      }}
    >
      <group ref={bodyRef}>
        {/* ====== TORSO / OVERSIZED SWEATER OR BROCADE BODICE ====== */}
        <group position={[0, 1.0, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[torsoW, torsoH, torsoD]} />
            <meshStandardMaterial
              map={torsoTexture ?? undefined}
              color={torsoTexture ? '#ffffff' : appearance.topColor}
              roughness={0.72}
            />
          </mesh>

          {/* Off-shoulder fluffy fur capelet for Crimson, Frost, Emerald & Plaid dresses! */}
          {isFemale &&
            (preset === 'crimson_santa' ||
              preset === 'frost_princess' ||
              preset === 'velvet_emerald' ||
              preset === 'holiday_plaid') && (
              <group position={[0, 0.21, 0]}>
                <mesh scale={[1.18, 0.56, 0.88]} castShadow>
                  <cylinderGeometry args={[0.24, 0.3, 0.28, 18]} />
                  <meshStandardMaterial color="#f6f4ef" roughness={0.96} />
                </mesh>
                <MiniBow
                  color={
                    preset === 'frost_princess'
                      ? '#7cbce6'
                      : preset === 'velvet_emerald'
                        ? '#e6bf5e'
                        : preset === 'holiday_plaid'
                          ? '#8c2d44'
                          : '#c41422'
                  }
                  position={[0, 0.04, 0.24]}
                  scale={1.35}
                />
                <mesh position={[-0.04, -0.1, 0.22]}>
                  <sphereGeometry args={[0.042, 10, 10]} />
                  <meshStandardMaterial color="#ffffff" roughness={0.96} />
                </mesh>
                <mesh position={[0.04, -0.15, 0.21]}>
                  <sphereGeometry args={[0.042, 10, 10]} />
                  <meshStandardMaterial color="#ffffff" roughness={0.96} />
                </mesh>
              </group>
            )}

          {/* Ref 2 Female: Black collar capelet + white bow */}
          {isFemale && preset === 'nordic_monochrome' && (
            <group position={[0, 0.21, 0]}>
              <mesh scale={[1.1, 0.55, 0.85]}>
                <cylinderGeometry args={[0.19, 0.26, 0.24, 16]} />
                <meshStandardMaterial color="#14161c" roughness={0.75} />
              </mesh>
              <MiniBow color="#f4f5f7" position={[0, -0.02, 0.19]} scale={0.72} />
            </group>
          )}

          {/* Pleated Mini Skirt / Holiday Gown for Female or when topStyle === 'dress'! */}
          {hasDressOrSkirt && (
            <PleatedSkirt
              y={appearance.topStyle === 'dress' ? -0.34 : -0.29}
              height={appearance.topStyle === 'dress' ? 0.34 : 0.24}
              radiusBot={appearance.topStyle === 'dress' ? 0.42 : 0.36}
              color={
                preset === 'burgundy_reindeer'
                  ? '#f2eadc'
                  : preset === 'nordic_monochrome'
                    ? '#f5f6f8'
                    : preset === 'frost_princess'
                      ? '#7cbce6'
                      : preset === 'velvet_emerald'
                        ? '#195e3a'
                        : preset === 'holiday_plaid'
                          ? '#99344c'
                          : appearance.topStyle === 'dress'
                            ? appearance.topColor
                            : '#aa1220'
              }
              trimColor={
                preset === 'nordic_monochrome'
                  ? '#15171c'
                  : preset === 'frost_princess'
                    ? '#e8f4fc'
                    : preset === 'crimson_santa' || preset === 'velvet_emerald'
                      ? '#e5bf5c'
                      : '#f2e8dc'
              }
              buttons={preset === 'burgundy_reindeer'}
            />
          )}

          {/* Backpack accessory */}
          {appearance.accessory === 'backpack' && (
            <mesh position={[0, 0.02, -torsoD / 2 - 0.09]} castShadow>
              <boxGeometry args={[0.32, 0.36, 0.15]} />
              <meshStandardMaterial color="#5c3b22" roughness={0.78} />
            </mesh>
          )}
        </group>

        {/* ====== COZY TURTLENECK / THICK FRINGED SCARF ====== */}
        {(preset === 'crimson_santa' && !isFemale) ||
          preset === 'nordic_monochrome' ||
          preset === 'burgundy_reindeer' ? (
          <group position={[0, 1.3, 0]}>
            <mesh>
              <cylinderGeometry args={[isFemale ? 0.19 : 0.215, isFemale ? 0.205 : 0.23, 0.135, 18]} />
              <meshStandardMaterial color={appearance.scarfColor} roughness={0.92} />
            </mesh>
            {!(preset === 'crimson_santa' && !isFemale) && (
              <mesh ref={scarfTailRef} position={[0.1, -0.17, 0.165]}>
                <boxGeometry args={[0.105, 0.36, 0.046]} />
                <meshStandardMaterial color={appearance.scarfColor} roughness={0.92} />
              </mesh>
            )}
          </group>
        ) : null}

        {/* ====== ANIME-ROBLOX HEAD (Compact cute proportions so hair completely covers top!) ====== */}
        <group ref={headRef} position={[0, 1.54, 0]}>
          {/* Compact cute rounded-cylinder Roblox head (skin top = +0.245m, completely inside hair!) */}
          <mesh castShadow>
            <cylinderGeometry args={[0.194, 0.194, 0.26, 24]} />
            <meshStandardMaterial color={appearance.skinTone} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.13, 0]} scale={[1, 0.58, 1]}>
            <sphereGeometry args={[0.194, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={appearance.skinTone} roughness={0.55} />
          </mesh>
          <mesh position={[0, -0.13, 0]} scale={[1, 0.58, 1]}>
            <sphereGeometry args={[0.194, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
            <meshStandardMaterial color={appearance.skinTone} roughness={0.55} />
          </mesh>

          {/* Curved front face decal DEAD-CENTER facing +Z */}
          <mesh position={[0, -0.01, 0.004]} rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.197, 0.197, 0.255, 28, 1, true, -Math.PI * 0.32, Math.PI * 0.64]} />
            <meshBasicMaterial map={faceTex} transparent depthWrite={false} />
          </mesh>

          {/* Glasses accessory */}
          {appearance.accessory === 'glasses' && (
            <group position={[0, 0.02, 0.208]}>
              <mesh position={[-0.072, 0, 0]}>
                <torusGeometry args={[0.048, 0.008, 6, 16]} />
                <meshStandardMaterial color="#d4b054" metalness={0.88} roughness={0.22} />
              </mesh>
              <mesh position={[0.072, 0, 0]}>
                <torusGeometry args={[0.048, 0.008, 6, 16]} />
                <meshStandardMaterial color="#d4b054" metalness={0.88} roughness={0.22} />
              </mesh>
            </group>
          )}

          {/* ====== DETAILED ANIME HAIRSTYLES ====== */}
          <ReferenceHair
            style={appearance.hairStyle}
            hairColor={appearance.hairColor}
            scarfColor={appearance.scarfColor}
            preset={preset}
            ponytailRef={ponytailRef}
          />

          {/* ====== SIGNATURE HEADWEAR FROM ALL 3 REFERENCES ====== */}
          {appearance.hat === 'santa' && (
            <group position={[0, 0.22, -0.01]}>
              <mesh rotation={[Math.PI / 2 - 0.1, 0, 0]}>
                <torusGeometry args={[0.23, 0.052, 12, 24]} />
                <meshStandardMaterial color="#f8f6f2" roughness={0.96} />
              </mesh>
              <mesh position={[0, 0.2, -0.05]} rotation={[-0.32, 0, 0]} castShadow>
                <coneGeometry args={[0.225, 0.44, 16]} />
                <meshStandardMaterial color="#c41422" roughness={0.78} />
              </mesh>
              <mesh position={[-0.14, 0.16, -0.18]}>
                <sphereGeometry args={[0.08, 12, 12]} />
                <meshStandardMaterial color="#f8f6f2" roughness={0.96} />
              </mesh>
            </group>
          )}

          {/* Ref 1 Female: GIANT oversized crimson satin hair bow! */}
          {appearance.hat === 'bow_giant' && (
            <group position={[0, 0.3, 0.02]}>
              <MiniBow color="#b8101e" position={[0, 0, 0]} scale={2.45} />
            </group>
          )}

          {/* Ref 2: Delicate Pearl-Wire Reindeer Antlers + Black Headband */}
          {appearance.hat === 'antlers_pearl' && (
            <group position={[0, 0.21, 0]}>
              {isFemale && (
                <mesh position={[0, 0.01, 0.02]}>
                  <torusGeometry args={[0.215, 0.024, 8, 22, Math.PI]} />
                  <meshStandardMaterial color="#14161c" roughness={0.65} />
                </mesh>
              )}
              {[-1, 1].map((side) => (
                <group key={side} position={[side * 0.16, 0.12, 0.02]} rotation={[0.1, 0, side * -0.45]}>
                  <mesh>
                    <cylinderGeometry args={[0.01, 0.01, 0.24, 6]} />
                    <meshStandardMaterial color="#dce4ef" metalness={0.6} roughness={0.25} />
                  </mesh>
                  <mesh position={[side * 0.05, 0.06, 0]} rotation={[0, 0, side * -0.7]}>
                    <cylinderGeometry args={[0.008, 0.008, 0.12, 6]} />
                    <meshStandardMaterial color="#dce4ef" metalness={0.6} roughness={0.25} />
                  </mesh>
                  <mesh position={[0, 0.13, 0]}>
                    <sphereGeometry args={[0.026, 8, 8]} />
                    <meshStandardMaterial color="#f8f9fc" metalness={0.35} roughness={0.18} />
                  </mesh>
                  <mesh position={[side * 0.09, 0.1, 0]}>
                    <sphereGeometry args={[0.022, 8, 8]} />
                    <meshStandardMaterial color="#f8f9fc" metalness={0.35} roughness={0.18} />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {/* Ref 3: Red Velvet Reindeer Antlers with Tiny Gold Beads */}
          {appearance.hat === 'antlers_red' && (
            <group position={[0, 0.19, 0]}>
              {[-1, 1].map((side) => (
                <group key={side} position={[side * 0.14, 0.14, 0]} rotation={[0.08, 0, side * -0.42]}>
                  <mesh castShadow>
                    <capsuleGeometry args={[0.032, 0.26, 6, 10]} />
                    <meshStandardMaterial color="#8f121d" roughness={0.78} />
                  </mesh>
                  <mesh position={[side * 0.065, 0.05, 0]} rotation={[0, 0, side * -0.75]} castShadow>
                    <capsuleGeometry args={[0.024, 0.14, 6, 10]} />
                    <meshStandardMaterial color="#8f121d" roughness={0.78} />
                  </mesh>
                  <mesh position={[side * -0.05, 0.11, 0]} rotation={[0, 0, side * 0.65]} castShadow>
                    <capsuleGeometry args={[0.022, 0.11, 6, 10]} />
                    <meshStandardMaterial color="#8f121d" roughness={0.78} />
                  </mesh>
                  <mesh position={[0, 0.02, 0.032]}>
                    <sphereGeometry args={[0.015, 6, 6]} />
                    <meshStandardMaterial color="#e8c35f" metalness={0.9} roughness={0.2} />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {appearance.hat === 'beanie' && (
            <group position={[0, 0.16, -0.01]}>
              <mesh rotation={[Math.PI / 2 - 0.12, 0, 0]}>
                <torusGeometry args={[0.21, 0.042, 10, 22]} />
                <meshStandardMaterial color={appearance.scarfColor} roughness={0.92} />
              </mesh>
              <mesh position={[0, 0.04, 0]}>
                <sphereGeometry args={[0.214, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
                <meshStandardMaterial color={appearance.scarfColor} roughness={0.92} />
              </mesh>
            </group>
          )}

          {appearance.hat === 'earmuffs' && (
            <group>
              <mesh position={[0, 0.03, 0]}>
                <torusGeometry args={[0.225, 0.018, 8, 22, Math.PI]} />
                <meshStandardMaterial color="#2b2d36" roughness={0.62} />
              </mesh>
              <mesh position={[-0.225, 0.01, 0]}>
                <sphereGeometry args={[0.075, 12, 12]} />
                <meshStandardMaterial color={appearance.scarfColor} roughness={0.95} />
              </mesh>
              <mesh position={[0.225, 0.01, 0]}>
                <sphereGeometry args={[0.075, 12, 12]} />
                <meshStandardMaterial color={appearance.scarfColor} roughness={0.95} />
              </mesh>
            </group>
          )}
        </group>

        {/* ====== LEFT ARM + CUFF + GLOVE ====== */}
        <group ref={leftArmRef} position={[-shoulderX, 1.24, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <boxGeometry args={[armW, 0.5, armW]} />
            <meshStandardMaterial color={armColor} roughness={0.72} />
          </mesh>
          {/* Fair Isle sleeve band for Ref 2 Male */}
          {preset === 'nordic_monochrome' && !isFemale && (
            <mesh position={[0, -0.18, 0]}>
              <boxGeometry args={[armW + 0.012, 0.14, armW + 0.012]} />
              <meshStandardMaterial map={fairIsleTex} roughness={0.78} />
            </mesh>
          )}
          <mesh position={[0, -0.5, 0]}>
            <boxGeometry args={[armW * 0.92, 0.11, armW * 0.92]} />
            <meshStandardMaterial color={gloveColor} roughness={0.78} />
          </mesh>
        </group>

        {/* ====== RIGHT ARM + CUFF + GLOVE + HOT COCOA ====== */}
        <group ref={rightArmRef} position={[shoulderX, 1.24, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <boxGeometry args={[armW, 0.5, armW]} />
            <meshStandardMaterial color={armColor} roughness={0.72} />
          </mesh>
          {preset === 'nordic_monochrome' && !isFemale && (
            <mesh position={[0, -0.18, 0]}>
              <boxGeometry args={[armW + 0.012, 0.14, armW + 0.012]} />
              <meshStandardMaterial map={fairIsleTex} roughness={0.78} />
            </mesh>
          )}
          <mesh position={[0, -0.5, 0]}>
            <boxGeometry args={[armW * 0.92, 0.11, armW * 0.92]} />
            <meshStandardMaterial color={gloveColor} roughness={0.78} />
          </mesh>
          {emote === 'hot_cocoa' && (
            <group position={[0, -0.54, 0.11]}>
              <mesh>
                <cylinderGeometry args={[0.06, 0.054, 0.13, 12]} />
                <meshStandardMaterial color="#b51c27" roughness={0.35} />
              </mesh>
            </group>
          )}
        </group>

        {/* ====== SOFT GLOWING HEART SPARKLE WHEN HOLDING HANDS & DANCING ====== */}
        {movementState === 'dance' && danceType === 'holding_hands' && (
          <group position={[0, 1.18, 0.5]}>
            <mesh>
              <octahedronGeometry args={[0.055, 0]} />
              <meshBasicMaterial color="#ff9ec4" toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.12, 0]} scale={0.55}>
              <octahedronGeometry args={[0.055, 0]} />
              <meshBasicMaterial color="#ffe2a8" toneMapped={false} />
            </mesh>
          </group>
        )}

        {/* ====== LEFT & RIGHT LEGS (Baggy trousers for Male / Thigh-highs & fur bow boots for Female!) ====== */}
        {[-1, 1].map((side) => {
          const isLeft = side === -1;
          return (
            <group
              key={side}
              ref={isLeft ? leftHipRef : rightHipRef}
              position={[side * hipX, 0.72, 0]}
            >
              {/* Upper thigh */}
              <mesh position={[0, -0.17, 0]} castShadow>
                <boxGeometry args={[legW, 0.35, legW]} />
                <meshStandardMaterial
                  map={!isFemale && preset === 'crimson_santa' ? baggyPantsTex : undefined}
                  color={isFemale ? '#f4f0ea' : appearance.pantsColor}
                  roughness={0.8}
                />
              </mesh>
              {/* Ref 2 Female: black thigh-high garter band + tiny black bow */}
              {isFemale && preset === 'nordic_monochrome' && (
                <group position={[0, -0.24, 0]}>
                  <mesh>
                    <boxGeometry args={[legW + 0.018, 0.036, legW + 0.018]} />
                    <meshStandardMaterial color="#14161c" />
                  </mesh>
                  <MiniBow color="#14161c" position={[side * (legW * 0.56), 0, 0]} rotation={[0, side * Math.PI / 2, 0]} scale={0.62} />
                </group>
              )}

              {/* Lower shin + winter boots / fluffy fur bow boots / leg warmers */}
              <group ref={isLeft ? leftKneeRef : rightKneeRef} position={[0, -0.34, 0]}>
                <mesh position={[0, -0.13, 0]} castShadow>
                  <boxGeometry
                    args={[
                      isFemale && preset === 'nordic_monochrome' ? legW * 1.1 : legW * 1.02,
                      0.28,
                      isFemale && preset === 'nordic_monochrome' ? legW * 1.1 : legW * 1.02,
                    ]}
                  />
                  <meshStandardMaterial
                    map={!isFemale && preset === 'crimson_santa' ? baggyPantsTex : undefined}
                    color={
                      isFemale && preset === 'burgundy_reindeer'
                        ? '#4a2f22'
                        : isFemale
                          ? '#f4f2ef'
                          : appearance.pantsColor
                    }
                    roughness={0.84}
                  />
                </mesh>

                {/* Ref 1 Female: Iconic fluffy white fur-trimmed red boots + red satin bow! */}
                {isFemale && preset === 'crimson_santa' && (
                  <group position={[0, -0.14, 0]}>
                    <mesh position={[0, 0.02, 0]}>
                      <boxGeometry args={[legW + 0.06, 0.14, legW + 0.06]} />
                      <meshStandardMaterial color="#f6f4ef" roughness={0.96} />
                    </mesh>
                    <MiniBow color="#c41422" position={[0, -0.02, legW * 0.68]} scale={0.95} />
                  </group>
                )}

                {/* Shoes / chunky winter boots */}
                <mesh position={[0, -0.29, 0.03]} castShadow>
                  <boxGeometry args={[legW * 1.08, 0.14, legW * 1.24]} />
                  <meshStandardMaterial color={appearance.bootColor} roughness={0.62} />
                </mesh>
              </group>
            </group>
          );
        })}
      </group>

      {/* Soft contact shadow */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.38, 16]} />
        <meshBasicMaterial color="#0b1526" transparent opacity={0.32} depthWrite={false} />
      </mesh>

      {/* Pure WebGL pill nameplate (zero nested React roots / zero React 19 unmount errors!) */}
      {nameplateTex && (
        <sprite
          position={[0, 2.32, 0]}
          scale={[1.85, 0.41, 1]}
          onClick={(e) => {
            if (onSelect) {
              e.stopPropagation();
              onSelect();
            }
          }}
        >
          <spriteMaterial map={nameplateTex} transparent depthWrite={false} />
        </sprite>
      )}
    </group>
  );
}
