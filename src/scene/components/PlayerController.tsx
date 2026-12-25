'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CAFE_POS,
  DANCE_CENTER,
  GIFT_KIOSK_POS,
  PHOTO_BOOTH_POS,
  SEAT_SPOTS,
  WISHING_WELL_POS,
  WORKSHOP_POS,
  clampCameraInsideCabin,
  clampCameraOutsideWalls,
  getCabinAtPosition,
  getSurfaceHeight,
  getTerrainHeight,
  getZoneAtPosition,
  isOnFrozenLake,
  localToWorld,
  resolveCollisions,
  worldToLocal,
} from '@/shared/worldConfig';
import type { InteractableTarget, MovementState } from '@/shared/types';
import { useWorldStore } from '@/store/useWorldStore';
import { audioEngine } from '@/audio/AudioEngine';
import { multiplayerClient } from '@/network/MultiplayerClient';
import { CharacterAvatar } from './CharacterAvatar';

export interface MobileInputState {
  moveX: number;
  moveY: number;
  jump: boolean;
  sprint: boolean;
  lookDeltaX: number;
  lookDeltaY: number;
}

export const mobileInput: MobileInputState = {
  moveX: 0,
  moveY: 0,
  jump: false,
  sprint: false,
  lookDeltaX: 0,
  lookDeltaY: 0,
};

export function PlayerController({
  playerPosRef,
  playerVelRef,
  onSyncPose,
  onInteract,
}: {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  playerVelRef: React.MutableRefObject<THREE.Vector3>;
  onSyncPose: (pos: [number, number, number], rotY: number, movement: MovementState, isLeading?: boolean) => void;
  onInteract: (target: InteractableTarget) => void;
}) {
  const { camera, gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });

  const camYaw = useRef(0);
  const camPitch = useRef(0.32);
  const camDist = useRef(7.8);

  const vel = useRef(new THREE.Vector3());
  const rotY = useRef(Math.PI);
  const verticalVel = useRef(0);
  const grounded = useRef(true);
  const lastMovement = useRef<MovementState>('idle');
  const lastUiSync = useRef(0);
  const lastNetSync = useRef(0);
  const lastInteractCheck = useRef(0);
  const lastTeleportNonce = useRef(0);

  const entered = useWorldStore((s) => s.entered);
  const profile = useWorldStore((s) => s.profile);
  const localEmote = useWorldStore((s) => s.localEmote);
  const localDance = useWorldStore((s) => s.localDance);
  const localMovement = useWorldStore((s) => s.localMovement);
  const cinematicDance = useWorldStore((s) => s.settings.cinematicDanceCamera);

  // Input listeners
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      keysRef.current[e.code] = true;
      if (e.code === 'KeyE') {
        const target = useWorldStore.getState().interactTarget;
        if (target) onInteract(target);
      }
      if (e.code === 'Space') {
        // Cancel sitting / dancing on jump
        const st = useWorldStore.getState();
        if (st.localDance) st.setLocalDance(null);
        if (st.seatedSeatId || st.localEmote === 'sit') {
          st.setSeatedSeatId(null);
          st.setLocalEmote('none');
        }
      }
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);

    const canvas = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 0 || e.button === 2) {
        dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      camYaw.current -= dx * 0.0062;
      // Allow looking far UP into the sky (-0.88 rad) to view tree topper, aurora, sleigh & fireworks!
      camPitch.current = THREE.MathUtils.clamp(camPitch.current + dy * 0.0048, -0.88, 1.2);
    };
    const onPointerUp = () => {
      dragRef.current.active = false;
    };
    const onWheel = (e: WheelEvent) => {
      camDist.current = THREE.MathUtils.clamp(camDist.current + e.deltaY * 0.006, 3.2, 17.5);
    };
    const onCtx = (e: MouseEvent) => e.preventDefault();

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: true });
    canvas.addEventListener('contextmenu', onCtx);

    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onCtx);
    };
  }, [gl.domElement, onInteract]);

  const tmpLook = useRef(new THREE.Vector3());
  const tmpCamPos = useRef(new THREE.Vector3());

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const state = useWorldStore.getState();

    // Gentle panoramic hero shot before user clicks "Enter Village"
    if (!entered) {
      const orbitA = t * 0.13 + 0.35;
      camera.position.set(Math.sin(orbitA) * 24, 9.4 + Math.sin(t * 0.25) * 1.1, Math.cos(orbitA) * 24);
      camera.lookAt(0, 6.2, 0);
      if (groupRef.current) {
        groupRef.current.position.copy(playerPosRef.current);
        groupRef.current.rotation.y = rotY.current;
      }
      return;
    }

    // Apply fast-travel teleport if requested
    if (state.teleportTarget && state.teleportTarget.nonce !== lastTeleportNonce.current) {
      lastTeleportNonce.current = state.teleportTarget.nonce;
      const [tx, ty, tz] = state.teleportTarget.position;
      playerPosRef.current.set(tx, Math.max(ty, getTerrainHeight(tx, tz)), tz);
      rotY.current = state.teleportTarget.rotationY;
      camYaw.current = state.teleportTarget.rotationY + Math.PI;
      vel.current.set(0, 0, 0);
      state.clearTeleport();
    }

    // Consume mobile camera look deltas (also allow looking up at sky!)
    if (mobileInput.lookDeltaX !== 0 || mobileInput.lookDeltaY !== 0) {
      camYaw.current -= mobileInput.lookDeltaX * 0.008;
      camPitch.current = THREE.MathUtils.clamp(camPitch.current + mobileInput.lookDeltaY * 0.006, -0.88, 1.2);
      mobileInput.lookDeltaX = 0;
      mobileInput.lookDeltaY = 0;
    }

    // Gather directional input
    const keys = keysRef.current;
    let inZ = 0;
    let inX = 0;
    if (keys['KeyW'] || keys['ArrowUp']) inZ -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) inZ += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) inX -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) inX += 1;

    // Merge virtual joystick
    if (Math.abs(mobileInput.moveX) > 0.05 || Math.abs(mobileInput.moveY) > 0.05) {
      inX += mobileInput.moveX;
      inZ += mobileInput.moveY;
    }

    const hasInput = Math.hypot(inX, inZ) > 0.05;
    const isSprinting = Boolean(keys['ShiftLeft'] || keys['ShiftRight'] || mobileInput.sprint);
    const wantsJump = Boolean(keys['Space'] || mobileInput.jump);
    mobileInput.jump = false;

    const p = playerPosRef.current;
    const onIce = isOnFrozenLake(p.x, p.z);

    const isLockedDanceMove = Boolean(state.localDance && state.localDanceLocked);
    if (hasInput && ((state.localDance && !isLockedDanceMove) || state.seatedSeatId || state.localEmote === 'sit')) {
      if (state.localDance && !isLockedDanceMove) {
        state.setLocalDance(null);
        multiplayerClient.setDance(null);
      }
      if (state.seatedSeatId) {
        // Step smoothly forward off the seat when pressing movement keys
        const activeSeat = SEAT_SPOTS.find((s) => s.id === state.seatedSeatId);
        if (activeSeat) {
          p.x += Math.sin(activeSeat.facingY) * 0.55;
          p.z += Math.cos(activeSeat.facingY) * 0.55;
        }
        state.setSeatedSeatId(null);
      }
      if (state.localEmote === 'sit') state.setLocalEmote('none');
    }

    // If seated properly on a bench or café chair, lock neatly to the exact seat cushion
    const lockedSeat = state.seatedSeatId
      ? SEAT_SPOTS.find((s) => s.id === state.seatedSeatId)
      : undefined;

    if (lockedSeat) {
      p.set(lockedSeat.position[0], lockedSeat.position[1], lockedSeat.position[2]);
      rotY.current = lockedSeat.facingY;
      vel.current.set(0, 0, 0);
      verticalVel.current = 0;
      grounded.current = true;
    } else if (isLockedDanceMove && !hasInput && state.danceFollowPose && Date.now() - state.danceFollowPose.at < 450) {
      // Smoothly glide right along with your locked dance partner (without snapping camera yaw!)
      const [fx, fy, fz] = state.danceFollowPose.position;
      p.x = THREE.MathUtils.lerp(p.x, fx, Math.min(1, dt * 16));
      p.y = THREE.MathUtils.lerp(p.y, Math.max(fy, getSurfaceHeight(fx, fz)), Math.min(1, dt * 16));
      p.z = THREE.MathUtils.lerp(p.z, fz, Math.min(1, dt * 16));
      let rDiff = state.danceFollowPose.rotationY - rotY.current;
      while (rDiff > Math.PI) rDiff -= Math.PI * 2;
      while (rDiff < -Math.PI) rDiff += Math.PI * 2;
      rotY.current += rDiff * Math.min(1, dt * 16);
      vel.current.set(0, 0, 0);
      verticalVel.current = 0;
      grounded.current = true;
    } else {
      // Camera-basis movement direction
      const forwardX = -Math.sin(camYaw.current);
      const forwardZ = -Math.cos(camYaw.current);
      const rightX = Math.cos(camYaw.current);
      const rightZ = -Math.sin(camYaw.current);

      let desiredX = forwardX * -inZ + rightX * inX;
      let desiredZ = forwardZ * -inZ + rightZ * inX;
      const mag = Math.hypot(desiredX, desiredZ);
      if (mag > 0.001) {
        desiredX /= mag;
        desiredZ /= mag;
      }

      const maxSpeed = onIce ? (isSprinting ? 10.5 : 7.8) : isSprinting ? 8.2 : 4.8;
      const accel = onIce ? 2.6 : 12.0; // icy glide momentum!
      const friction = onIce ? 0.9 : 11.0;

      if (hasInput) {
        vel.current.x = THREE.MathUtils.lerp(vel.current.x, desiredX * maxSpeed, Math.min(1, dt * accel));
        vel.current.z = THREE.MathUtils.lerp(vel.current.z, desiredZ * maxSpeed, Math.min(1, dt * accel));
        const targetRot = Math.atan2(desiredX, desiredZ);
        let diff = targetRot - rotY.current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        rotY.current += diff * Math.min(1, dt * 11);
      } else {
        vel.current.x = THREE.MathUtils.lerp(vel.current.x, 0, Math.min(1, dt * friction));
        vel.current.z = THREE.MathUtils.lerp(vel.current.z, 0, Math.min(1, dt * friction));
      }

      // Jump & Gravity
      if (wantsJump && grounded.current) {
        verticalVel.current = 7.2;
        grounded.current = false;
      }
      verticalVel.current -= 19.5 * dt;

      let nx = p.x + vel.current.x * dt;
      let nz = p.z + vel.current.z * dt;
      const lockedIndices = Object.keys(state.lockedCabins).map(Number);
      [nx, nz] = resolveCollisions(nx, nz, 0.45, 2, lockedIndices);

      const groundY = getSurfaceHeight(nx, nz);
      let ny = p.y + verticalVel.current * dt;
      if (ny <= groundY) {
        ny = groundY;
        verticalVel.current = 0;
        grounded.current = true;
      }
      p.set(nx, ny, nz);
    }

    // Mirror velocity for real-time rigid-body prop impulse kicks & snowball aiming!
    playerVelRef.current.copy(vel.current);

    const horizSpeed = Math.hypot(vel.current.x, vel.current.z);
    let moveState: MovementState = 'idle';
    if (state.localDance) {
      moveState = 'dance';
    } else if (lockedSeat || state.localEmote === 'sit') {
      moveState = 'sit';
    } else if (!grounded.current) {
      moveState = 'jump';
    } else if (horizSpeed > 0.35) {
      if (onIce) moveState = 'skate';
      else if (horizSpeed > 6.1) moveState = 'run';
      else moveState = 'walk';
      audioEngine.playSnowFootstep(onIce);
    }

    if (groupRef.current) {
      groupRef.current.position.copy(p);
      groupRef.current.rotation.y = rotY.current;
    }

    // Smooth 3rd-person orbit camera supporting FULL upward sky viewing AND cozy indoor cabin framing!
    const insideCabin = getCabinAtPosition(p.x, p.z);
    const seatedInCabin = Boolean(insideCabin && lockedSeat);

    if (seatedInCabin && insideCabin) {
      // CINEMATIC interior breathing pan strictly INSIDE cabin walls framing BOTH you & the roaring fireplace!
      const s = insideCabin.scale;
      const [playerLocalX] = worldToLocal(insideCabin.x, insideCabin.z, insideCabin.rotY, p.x, p.z);
      const swayX = Math.sin(t * 0.32) * 0.45 * s;
      const swayY = Math.sin(t * 0.24) * 0.14;
      const camLocalX = (playerLocalX < 0 ? 1.52 : -1.52) * s + swayX;
      const camLocalZ = (1.56 + Math.cos(t * 0.28) * 0.2) * s;
      const [worldCamX, worldCamZ] = localToWorld(insideCabin.x, insideCabin.z, insideCabin.rotY, camLocalX, camLocalZ);
      const [clampedX, clampedY, clampedZ] = clampCameraInsideCabin(
        worldCamX,
        insideCabin.floorY + 1.82 + swayY,
        worldCamZ,
        insideCabin
      );

      const [fireWX, fireWZ] = localToWorld(insideCabin.x, insideCabin.z, insideCabin.rotY, 0, -1.42 * s);

      tmpCamPos.current.set(clampedX, clampedY, clampedZ);
      camera.position.lerp(tmpCamPos.current, Math.min(1, dt * 4.5));
      tmpLook.current.set(
        THREE.MathUtils.lerp(p.x, fireWX, 0.38),
        insideCabin.floorY + 1.24,
        THREE.MathUtils.lerp(p.z, fireWZ, 0.38)
      );
      camera.lookAt(tmpLook.current);
    } else {
      // Gentle slow cinematic orbit while sitting outdoors (plaza bench or café chair) or dancing!
      if (state.localDance && cinematicDance) {
        camYaw.current += dt * 0.24;
      } else if (lockedSeat && !dragRef.current.active) {
        camYaw.current += dt * 0.16;
      }
      const baseDist = state.localDance && cinematicDance ? 5.6 : lockedSeat ? 5.2 : camDist.current;
      const dist = insideCabin ? Math.min(baseDist, 2.55) : baseDist;
      const pitch = state.localDance && cinematicDance ? 0.24 : lockedSeat ? 0.22 : camPitch.current;

      let desiredCamX = p.x + Math.sin(camYaw.current) * Math.cos(pitch) * dist;
      let desiredCamY = p.y + 1.65 + Math.sin(pitch) * dist;
      let desiredCamZ = p.z + Math.cos(camYaw.current) * Math.cos(pitch) * dist;

      if (insideCabin) {
        // Strictly clamp camera INSIDE cabin walls & under ceiling — zero wall clipping!
        [desiredCamX, desiredCamY, desiredCamZ] = clampCameraInsideCabin(
          desiredCamX,
          desiredCamY,
          desiredCamZ,
          insideCabin
        );
      } else {
        const terrainAtCam = getTerrainHeight(desiredCamX, desiredCamZ) + 0.55;
        desiredCamY = Math.max(terrainAtCam, desiredCamY);
        [desiredCamX, desiredCamZ] = clampCameraOutsideWalls(desiredCamX, desiredCamZ, p.x, p.z);
      }

      // When pitching negative (looking UP), raise the look target skyward so you cleanly see
      // the giant tree topper, aurora borealis, shooting stars, moon, Santa's sleigh & fireworks!
      const lookUpBoost = pitch < 0 ? Math.abs(Math.sin(pitch)) * (dist + (insideCabin ? 2.5 : 8.5)) : 0;
      const lookTargetY = p.y + 1.48 + lookUpBoost;
      const lookForward = pitch < 0 ? Math.abs(Math.sin(pitch)) * (insideCabin ? 1.8 : 4.5) : 0;

      tmpCamPos.current.set(desiredCamX, desiredCamY, desiredCamZ);
      camera.position.lerp(tmpCamPos.current, Math.min(1, dt * 10.0));
      tmpLook.current.set(
        p.x - Math.sin(camYaw.current) * lookForward,
        lookTargetY,
        p.z - Math.cos(camYaw.current) * lookForward
      );
      camera.lookAt(tmpLook.current);
    }

    const moveStateChanged = moveState !== lastMovement.current;

    // Sync lightweight UI state at ~8 Hz or immediately on state change
    if (t - lastUiSync.current > 0.12 || moveStateChanged) {
      lastUiSync.current = t;
      lastMovement.current = moveState;
      const zone = getZoneAtPosition(p.x, p.z);
      state.setLocalSpatial([p.x, p.y, p.z], rotY.current, moveState, zone.id, onIce);
    }

    // Broadcast movement at ~16 Hz AND immediately on state transitions (zero stop/start dance lag!)
    const isLeadingLocked = Boolean(isLockedDanceMove && hasInput);
    if (moveStateChanged || t - lastNetSync.current > 0.06) {
      lastNetSync.current = t;
      onSyncPose([p.x, p.y, p.z], rotY.current, moveState, isLeadingLocked);
    }

    // Check nearby contextual interactions at ~5 Hz (seats get top priority when close!)
    if (t - lastInteractCheck.current > 0.16) {
      lastInteractCheck.current = t;

      if (state.seatedSeatId) {
        const seat = SEAT_SPOTS.find((s) => s.id === state.seatedSeatId);
        if (seat && state.interactTarget?.id !== `stand-${seat.id}`) {
          state.setInteractTarget({
            id: `stand-${seat.id}`,
            kind: 'seat',
            label: 'Stand Up',
            sublabel: seat.sublabel,
            position: seat.position,
            payload: { seatId: seat.id, action: 'stand' },
          });
        }
      } else {
        // First check nearest sittable bench or café chair within 2.35m
        let bestSeat: { seat: (typeof SEAT_SPOTS)[number]; dist: number } | null = null;
        for (const s of SEAT_SPOTS) {
          const d = Math.hypot(p.x - s.position[0], p.z - s.position[2]);
          if (d < 2.35 && (!bestSeat || d < bestSeat.dist)) {
            bestSeat = { seat: s, dist: d };
          }
        }

        if (bestSeat) {
          const targetId = `sit-${bestSeat.seat.id}`;
          if (state.interactTarget?.id !== targetId) {
            state.setInteractTarget({
              id: targetId,
              kind: 'seat',
              label: bestSeat.seat.label,
              sublabel: bestSeat.seat.sublabel,
              position: bestSeat.seat.position,
              payload: { seatId: bestSeat.seat.id, action: 'sit' },
            });
          }
        } else {
          const candidates: Array<{ target: InteractableTarget; maxDist: number }> = [
            {
              maxDist: 7.8,
              target: {
                id: 'tree',
                kind: 'tree',
                label: 'Decorate Christmas Tree',
                sublabel: `${state.ornaments.length} ornaments placed`,
                position: [0, 0, 0],
              },
            },
            {
              maxDist: 5.8,
              target: {
                id: 'cafe',
                kind: 'cafe_seat',
                label: 'Order Hot Chocolate',
                sublabel: 'Hearth & Pine Café',
                position: [CAFE_POS[0] + 3.0, 0, CAFE_POS[1] + 2.0],
              },
            },
            {
              maxDist: 7.5,
              target: {
                id: 'dance',
                kind: 'dance_floor',
                label: state.localDance ? 'Stop Dancing' : 'Start Festive Dance',
                sublabel: 'Music & Dance Pavilion',
                position: [DANCE_CENTER[0], 0, DANCE_CENTER[1]],
              },
            },
            {
              maxDist: 4.8,
              target: {
                id: 'gifts',
                kind: 'gift_kiosk',
                label: 'Open Gift Exchange',
                sublabel: `${state.giftsInbox.filter((g) => g.status === 'delivered').length} unopened gifts`,
                position: [GIFT_KIOSK_POS[0], 0, GIFT_KIOSK_POS[1]],
              },
            },
            {
              maxDist: 4.5,
              target: {
                id: 'photo',
                kind: 'photo_booth',
                label: 'Capture Holiday Photo',
                sublabel: 'Christmas Photo Booth',
                position: [PHOTO_BOOTH_POS[0], 0, PHOTO_BOOTH_POS[1]],
              },
            },
            {
              maxDist: 4.0,
              target: {
                id: 'well',
                kind: 'wishing_well',
                label: 'Toss a Wishing Coin',
                sublabel: 'Starlight Wishing Well',
                position: [WISHING_WELL_POS[0], 0, WISHING_WELL_POS[1]],
              },
            },
            {
              maxDist: 6.2,
              target: {
                id: 'workshop',
                kind: 'workshop',
                label: 'Launch Village Fireworks',
                sublabel: "Santa's Workshop",
                position: [WORKSHOP_POS[0] - 2.0, 0, WORKSHOP_POS[1] + 3.5],
              },
            },
          ];

          let best: InteractableTarget | null = null;
          let bestDist = Infinity;
          for (const c of candidates) {
            const d = Math.hypot(p.x - c.target.position[0], p.z - c.target.position[2]);
            if (d < c.maxDist && d < bestDist) {
              bestDist = d;
              best = c.target;
            }
          }
          if (state.interactTarget?.id !== best?.id) {
            state.setInteractTarget(best);
          }
        }
      }
    }
  });

  return (
    <group ref={groupRef} position={playerPosRef.current}>
      <CharacterAvatar
        appearance={profile.appearance}
        username={profile.username}
        showNameplate={entered}
        movementState={localDance ? 'dance' : localMovement}
        emote={localEmote}
        danceType={localDance}
        isLocal
      />
    </group>
  );
}
