'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useWorldStore } from '@/store/useWorldStore';
import { getProceduralTextures } from '../textures';

const SKY_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = /* glsl */ `
  varying vec3 vWorldPos;
  uniform vec3 uZenithColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform float uSunGlow;
  uniform float uTime;
  uniform float uNightFactor;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uZenithColor, pow(h, 0.52));

    // Warm sun/twilight horizon scattering
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    col += vec3(1.0, 0.62, 0.34) * pow(sunDot, 12.0) * 0.45 * uSunGlow;
    col += vec3(1.0, 0.9, 0.72) * pow(sunDot, 180.0) * 0.9 * uSunGlow;

    // Subtle cool moonlit glow at zenith during night
    float horizonMist = exp(-abs(dir.y) * 9.0) * 0.14 * uNightFactor;
    col += vec3(0.24, 0.36, 0.56) * horizonMist;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const AURORA_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const AURORA_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;

  float wave(float x, float t) {
    return sin(x * 7.0 + t * 0.45) * 0.5 +
           sin(x * 13.0 - t * 0.32) * 0.3 +
           sin(x * 23.0 + t * 0.18) * 0.2;
  }

  void main() {
    float band = wave(vUv.x, uTime);
    float vertical = smoothstep(0.0, 0.25, vUv.y) * pow(1.0 - vUv.y, 1.85);
    float shimmer = 0.55 + 0.45 * sin(vUv.x * 38.0 + uTime * 1.1 + band * 3.0);
    float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

    vec3 green = vec3(0.16, 0.92, 0.62);
    vec3 teal = vec3(0.12, 0.68, 0.88);
    vec3 violet = vec3(0.58, 0.28, 0.88);
    vec3 col = mix(green, teal, smoothstep(0.15, 0.6, vUv.y));
    col = mix(col, violet, smoothstep(0.55, 0.95, vUv.y));

    float alpha = vertical * shimmer * edgeFade * (0.5 + 0.5 * band) * uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function computeNightFactor(hours: number): number {
  // 0 = full bright day, 1 = deep night
  if (hours >= 20 || hours < 5) return 1.0;
  if (hours >= 5 && hours < 7.5) return 1.0 - (hours - 5) / 2.5;
  if (hours >= 17 && hours < 20) return (hours - 17) / 3.0;
  return 0.0;
}

export function DayNightCycle({
  onLightState,
}: {
  onLightState?: (nightFactor: number) => void;
}) {
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const starsRef = useRef<THREE.Points>(null);
  const moonRef = useRef<THREE.Mesh>(null);
  const sunRef = useRef<THREE.Mesh>(null);
  const cloudGroupRef = useRef<THREE.Group>(null);
  const shootingStarRef = useRef<THREE.Mesh>(null);
  const lastBroadcast = useRef(0);

  const settings = useWorldStore((s) => s.settings);
  const textures = useMemo(() => getProceduralTextures(), []);

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uZenithColor: { value: new THREE.Color('#060f24') },
          uHorizonColor: { value: new THREE.Color('#1a2b4d') },
          uSunDir: { value: new THREE.Vector3(0.4, 0.5, -0.6) },
          uSunGlow: { value: 0.0 },
          uTime: { value: 0 },
          uNightFactor: { value: 1.0 },
        },
      }),
    []
  );

  const auroraMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: AURORA_VERT,
        fragmentShader: AURORA_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.42 },
        },
      }),
    []
  );

  // Twinkling stars
  const starGeo = useMemo(() => {
    const count = 900;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.14 + Math.random() * 0.86);
      const r = 135 + Math.random() * 25;
      pos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      pos[i * 3 + 1] = Math.cos(phi) * r;
      pos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return geo;
  }, []);

  // Aurora curved ribbon geometry
  const auroraGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(170, 44, 48, 8);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const curveZ = Math.sin(x * 0.038) * 18 + Math.cos(x * 0.015) * 12;
      const tilt = y * 0.16;
      pos.setZ(i, curveZ + tilt);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Soft cloud positions
  const clouds = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => {
      const ang = (i / 14) * Math.PI * 2;
      const r = 48 + (i % 3) * 24;
      return {
        x: Math.cos(ang) * r,
        y: 34 + (i % 4) * 5.5,
        z: Math.sin(ang) * r,
        scale: 16 + (i % 3) * 8,
        speed: 0.4 + (i % 3) * 0.25,
      };
    });
  }, []);

  // Reusable color objects (zero GC pressure inside useFrame!)
  const tmp = useMemo(
    () => ({
      zenithDay: new THREE.Color('#4d83c9'),
      zenithDusk: new THREE.Color('#20264c'),
      zenithNight: new THREE.Color('#050c1e'),
      horizonDay: new THREE.Color('#c8dff2'),
      horizonDusk: new THREE.Color('#c86b51'),
      horizonNight: new THREE.Color('#132440'),
      sunColor: new THREE.Color('#fff1d6'),
      moonColor: new THREE.Color('#b6cff5'),
      duskLight: new THREE.Color('#ffaa77'),
      fogDay: new THREE.Color('#c4d9ea'),
      fogDusk: new THREE.Color('#463d5c'),
      fogNight: new THREE.Color('#0c172b'),
      curZenith: new THREE.Color(),
      curHorizon: new THREE.Color(),
      curFog: new THREE.Color(),
    }),
    []
  );

  const starState = useRef({ active: false, t: 0, start: new THREE.Vector3(), dir: new THREE.Vector3() });

  useFrame(({ scene, clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const state = useWorldStore.getState();

    // Advance clock smoothly unless permanent night is locked
    let h = state.worldTimeHours;
    if (settings.permanentNight) {
      h = 21.6;
    } else {
      h = (h + dt * 0.0166 * settings.timeSpeed) % 24;
      if (t - lastBroadcast.current > 0.25) {
        state.setWorldTimeHours(h);
        lastBroadcast.current = t;
      } else {
        useWorldStore.setState({ worldTimeHours: h });
      }
    }

    const nightFactor = computeNightFactor(h);
    const duskFactor = Math.max(0, 1 - Math.abs(h - 18.2) / 2.2) + Math.max(0, 1 - Math.abs(h - 6.2) / 2.0);
    const duskClamped = Math.min(1, duskFactor);

    // Sun & Moon orbital arc
    const sunAngle = ((h - 6) / 24) * Math.PI * 2;
    const sx = Math.cos(sunAngle) * 110;
    const sy = Math.sin(sunAngle) * 85;
    const sz = -65;

    const mx = -sx * 0.9;
    const my = Math.max(24, -sy * 0.85 + 22);
    const mz = -85;

    if (sunRef.current) {
      sunRef.current.position.set(sx, sy, sz);
      sunRef.current.visible = sy > -8;
    }
    if (moonRef.current) {
      moonRef.current.position.set(mx, my, mz);
      moonRef.current.visible = nightFactor > 0.15;
    }

    // Sky palette blending
    tmp.curZenith.copy(tmp.zenithDay).lerp(tmp.zenithDusk, duskClamped).lerp(tmp.zenithNight, nightFactor);
    tmp.curHorizon.copy(tmp.horizonDay).lerp(tmp.horizonDusk, duskClamped).lerp(tmp.horizonNight, nightFactor);
    tmp.curFog.copy(tmp.fogDay).lerp(tmp.fogDusk, duskClamped * 0.65).lerp(tmp.fogNight, nightFactor);

    skyMat.uniforms.uZenithColor.value.copy(tmp.curZenith);
    skyMat.uniforms.uHorizonColor.value.copy(tmp.curHorizon);
    skyMat.uniforms.uSunDir.value.set(sx, sy, sz);
    skyMat.uniforms.uSunGlow.value = Math.max(0, 1 - nightFactor * 0.95);
    skyMat.uniforms.uTime.value = t;
    skyMat.uniforms.uNightFactor.value = nightFactor;

    if (scene.fog && scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(tmp.curFog);
      scene.fog.density = 0.0095 + nightFactor * 0.004;
    }

    // Main directional light switches cleanly between sun and moonlight
    if (dirLightRef.current) {
      if (nightFactor > 0.65) {
        dirLightRef.current.position.set(mx * 0.45, Math.max(30, my * 0.6), mz * 0.45);
        dirLightRef.current.color.copy(tmp.moonColor);
        dirLightRef.current.intensity = 1.05;
      } else {
        dirLightRef.current.position.set(sx * 0.45, Math.max(18, sy * 0.65), sz * 0.45);
        dirLightRef.current.color.copy(tmp.sunColor).lerp(tmp.duskLight, duskClamped);
        dirLightRef.current.intensity = THREE.MathUtils.lerp(2.2, 1.1, duskClamped);
      }
    }

    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(0.95, 0.45, nightFactor);
    }
    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(0.4, 0.24, nightFactor);
    }

    if (starsRef.current) {
      const mat = starsRef.current.material as THREE.PointsMaterial;
      mat.opacity = Math.max(0, (nightFactor - 0.15) * 0.95);
      starsRef.current.rotation.y = t * 0.004;
    }

    auroraMat.uniforms.uTime.value = t;
    auroraMat.uniforms.uOpacity.value = settings.auroraEnabled
      ? Math.max(0, (nightFactor - 0.35) * 0.65)
      : 0;

    if (cloudGroupRef.current) {
      cloudGroupRef.current.rotation.y = t * 0.006;
    }

    // Occasional shooting stars across the night sky
    if (shootingStarRef.current) {
      const ss = starState.current;
      if (!ss.active && nightFactor > 0.6 && Math.random() < dt * 0.12) {
        ss.active = true;
        ss.t = 0;
        ss.start.set((Math.random() - 0.5) * 110, 52 + Math.random() * 24, -78 - Math.random() * 25);
        ss.dir.set(18 + Math.random() * 14, -10 - Math.random() * 6, 4);
      }
      if (ss.active) {
        ss.t += dt * 1.15;
        shootingStarRef.current.visible = true;
        shootingStarRef.current.position.copy(ss.start).addScaledVector(ss.dir, ss.t);
        shootingStarRef.current.lookAt(
          shootingStarRef.current.position.clone().add(ss.dir)
        );
        const fade = Math.sin(Math.min(1, ss.t / 1.4) * Math.PI);
        (shootingStarRef.current.material as THREE.MeshBasicMaterial).opacity = fade * 0.9;
        if (ss.t > 1.4) {
          ss.active = false;
          shootingStarRef.current.visible = false;
        }
      } else {
        shootingStarRef.current.visible = false;
      }
    }

    onLightState?.(nightFactor);
  });

  return (
    <group>
      {/* Sky dome */}
      <mesh material={skyMat} renderOrder={-10}>
        <sphereGeometry args={[180, 32, 20]} />
      </mesh>

      {/* Stars */}
      <points ref={starsRef} geometry={starGeo}>
        <pointsMaterial
          color="#edf4ff"
          size={1.05}
          sizeAttenuation
          transparent
          opacity={0.9}
          depthWrite={false}
        />
      </points>

      {/* Aurora Borealis ribbons in the northern sky */}
      <mesh
        geometry={auroraGeo}
        material={auroraMat}
        position={[0, 46, -105]}
        rotation={[0.28, 0.12, 0]}
      />

      {/* Glowing Moon */}
      <mesh ref={moonRef} position={[-35, 58, -85]}>
        <sphereGeometry args={[5.8, 24, 24]} />
        <meshBasicMaterial color="#eef5ff" />
        <sprite scale={[24, 24, 1]}>
          <spriteMaterial
            map={textures.glowSprite}
            color="#a9c8f7"
            transparent
            opacity={0.42}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      </mesh>

      {/* Sun disk */}
      <mesh ref={sunRef} visible={false}>
        <sphereGeometry args={[5.2, 20, 20]} />
        <meshBasicMaterial color="#fff3cf" />
      </mesh>

      {/* Shooting Star streak */}
      <mesh ref={shootingStarRef} visible={false}>
        <cylinderGeometry args={[0.04, 0.22, 10, 6]} />
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Subtle drifting high-altitude clouds */}
      <group ref={cloudGroupRef}>
        {clouds.map((c, idx) => (
          <sprite key={idx} position={[c.x, c.y, c.z]} scale={[c.scale * 2.2, c.scale * 0.65, 1]}>
            <spriteMaterial
              map={textures.snowflakeSprite}
              color="#7b93b8"
              transparent
              opacity={0.14}
              depthWrite={false}
            />
          </sprite>
        ))}
      </group>

      {/* Core atmospheric lighting */}
      <ambientLight ref={ambientRef} color="#8ba8d6" intensity={0.25} />
      <hemisphereLight
        ref={hemiLightRef}
        args={['#7ea2d9', '#25354f', 0.45]}
      />
      <directionalLight
        ref={dirLightRef}
        position={[-26, 42, -32]}
        color="#b6cff5"
        intensity={1.05}
        castShadow={settings.shadowsEnabled}
        shadow-mapSize-width={settings.graphicsQuality === 'high' ? 2048 : 1024}
        shadow-mapSize-height={settings.graphicsQuality === 'high' ? 2048 : 1024}
        shadow-camera-left={-44}
        shadow-camera-right={44}
        shadow-camera-top={44}
        shadow-camera-bottom={-44}
        shadow-camera-near={5}
        shadow-camera-far={130}
        shadow-bias={-0.0004}
      />
    </group>
  );
}
