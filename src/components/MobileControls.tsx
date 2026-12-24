'use client';

import { useEffect, useRef, useState } from 'react';
import { mobileInput } from '@/scene/components/PlayerController';
import { useWorldStore } from '@/store/useWorldStore';
import { Hand } from 'lucide-react';
import type { InteractableTarget } from '@/shared/types';

export function MobileControls({
  onInteract,
}: {
  onInteract: (t: InteractableTarget) => void;
}) {
  const mode = useWorldStore((s) => s.settings.mobileControls);
  const entered = useWorldStore((s) => s.entered);
  const interactTarget = useWorldStore((s) => s.interactTarget);
  const [isTouch, setIsTouch] = useState(false);

  const stickRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const lookTouchRef = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    setIsTouch('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  const visible = entered && (mode === 'on' || (mode === 'auto' && isTouch));
  if (!visible) return null;

  const handleStickMove = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    mobileInput.moveX = dx / maxR;
    mobileInput.moveY = dy / maxR;
  };

  const resetStick = () => {
    setKnob({ x: 0, y: 0 });
    mobileInput.moveX = 0;
    mobileInput.moveY = 0;
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* Left Virtual Joystick */}
      <div
        ref={stickRef}
        className="pointer-events-auto fixed bottom-8 left-6 flex h-28 w-28 touch-none items-center justify-center rounded-full border border-white/20 bg-slate-950/35 backdrop-blur-md"
        onTouchStart={(e) => handleStickMove(e.touches[0].clientX, e.touches[0].clientY)}
        onTouchMove={(e) => handleStickMove(e.touches[0].clientX, e.touches[0].clientY)}
        onTouchEnd={resetStick}
        onTouchCancel={resetStick}
      >
        <div
          className="h-11 w-11 rounded-full border border-amber-200/40 bg-white/25 shadow-lg backdrop-blur"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Right-side swipe camera area */}
      <div
        className="pointer-events-auto fixed right-0 bottom-0 h-1/2 w-1/2 touch-none"
        onTouchStart={(e) => {
          const t = e.changedTouches[0];
          lookTouchRef.current = { id: t.identifier, x: t.clientX, y: t.clientY };
        }}
        onTouchMove={(e) => {
          if (!lookTouchRef.current) return;
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === lookTouchRef.current.id) {
              mobileInput.lookDeltaX += t.clientX - lookTouchRef.current.x;
              mobileInput.lookDeltaY += t.clientY - lookTouchRef.current.y;
              lookTouchRef.current = { id: t.identifier, x: t.clientX, y: t.clientY };
            }
          }
        }}
        onTouchEnd={() => {
          lookTouchRef.current = null;
        }}
      />

      {/* Right Action Buttons */}
      <div className="pointer-events-auto fixed right-6 bottom-8 flex flex-col items-end gap-2.5">
        {interactTarget && (
          <button
            onClick={() => onInteract(interactTarget)}
            className="flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-amber-500/25 px-4 py-2 text-xs font-medium text-amber-100 backdrop-blur-md active:scale-95"
          >
            <Hand className="h-4 w-4" />
            {interactTarget.label}
          </button>
        )}
        <div className="flex gap-2.5">
          <button
            onTouchStart={() => (mobileInput.sprint = true)}
            onTouchEnd={() => (mobileInput.sprint = false)}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-slate-950/45 text-[11px] font-medium text-white backdrop-blur-md active:bg-white/20"
          >
            Run
          </button>
          <button
            onTouchStart={() => (mobileInput.jump = true)}
            className="flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-slate-950/50 text-xs font-semibold text-white backdrop-blur-md active:bg-white/20"
          >
            Jump
          </button>
        </div>
      </div>
    </div>
  );
}
