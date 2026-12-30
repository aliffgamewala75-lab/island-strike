import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  Bomb,
  Car,
  Crosshair,
  Footprints,
  Gauge,
  Hand,
  HeartPulse,
  MoveDown,
  OctagonX,
  PlaneTakeoff,
  RotateCw,
  Shield,
  ShoppingBag,
  Sparkles,
  Umbrella,
  UserMinus,
} from 'lucide-react';
import { SCOPE_SHORT_LABELS } from '../game/catalog';
import { HudButtonLayout, HudControlConfig, HudSnapshot } from '../game/types';

interface MobileControlsProps {
  hud: HudSnapshot;
  layout: HudButtonLayout;
  visible: boolean;
  hudOpacity?: number;
  leftFireMode?: 'always' | 'scope_only' | 'off';
  onMove: (x: number, y: number) => void;
  onLook: (dx: number, dy: number) => void;
  onFire: (firing: boolean) => void;
  onAds: () => void;
  onJump: () => void;
  onCrouch: () => void;
  onProne: () => void;
  onReload: () => void;
  onGloo: () => void;
  onGrenade: () => void;
  onSprint: () => void;
  onMedkit: () => void;
  onInteract: () => void;
  onBackpack: () => void;
  onVehicleExit: () => void;
  onVehicleControl: (throttle: number, steer: number, brake: boolean, handbrake: boolean) => void;
  onAbility: () => void;
  onEject: () => void;
  onChute: () => void;
}

const BASE_PX: Record<keyof HudButtonLayout, number> = {
  joystick: 260,
  fire: 112,
  leftFire: 92,
  ads: 84,
  jump: 84,
  crouch: 84,
  prone: 84,
  reload: 80,
  gloo: 88,
  grenade: 82,
  sprint: 82,
  medkit: 80,
  interact: 82,
  backpack: 82,
  vehicle: 82,
  ability: 84,
};

export function MobileControls({
  hud,
  layout,
  visible,
  hudOpacity = 0.9,
  leftFireMode = 'always',
  onMove,
  onLook,
  onFire,
  onAds,
  onJump,
  onCrouch,
  onProne,
  onReload,
  onGloo,
  onGrenade,
  onSprint,
  onMedkit,
  onInteract,
  onBackpack,
  onVehicleExit,
  onVehicleControl,
  onAbility,
  onEject,
  onChute,
}: MobileControlsProps) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [pressedMap, setPressedMap] = useState<Record<string, boolean>>({});
  const joyState = useRef<{ x: number; y: number; id: number; maxR: number } | null>(null);
  const lookState = useRef<{ x: number; y: number; id: number } | null>(null);
  const fireDrag = useRef<{ y: number; id: number } | null>(null);
  const vehRef = useRef({ throttle: 0, steer: 0, brake: false, handbrake: false });
  const airDirRef = useRef({ x: 0, y: 0 });

  if (!visible) return null;

  const isInVehicle = hud.vehicle !== null;
  const isAirPhase =
    hud.phase === 'airplane' || hud.phase === 'freefall' || hud.phase === 'parachute';

  const setPressed = (key: string, down: boolean) => {
    setPressedMap((prev) => (prev[key] === down ? prev : { ...prev, [key]: down }));
  };

  const getSizePx = (key: keyof HudButtonLayout, cfg: HudControlConfig) => {
    const scale = Math.max(0.1, Math.min(1.0, cfg.scale ?? 0.5));
    return Math.round(BASE_PX[key] * scale);
  };

  const getStyle = (key: keyof HudButtonLayout): React.CSSProperties => {
    const cfg = layout[key];
    const sz = getSizePx(key, cfg);
    const alpha = Math.max(0, Math.min(1, (cfg.opacity ?? 0.85) * hudOpacity));
    return {
      left: `${cfg.x}%`,
      top: `${cfg.y}%`,
      width: `${sz}px`,
      height: `${sz}px`,
      opacity: alpha,
      transform: `translate(-50%, -50%) scale(${pressedMap[key] ? 0.91 : 1})`,
      touchAction: 'none',
    };
  };

  const isVisible = (key: keyof HudButtonLayout) => layout[key]?.visible !== false;

  const emitVeh = (patch: Partial<typeof vehRef.current>) => {
    vehRef.current = { ...vehRef.current, ...patch };
    const v = vehRef.current;
    onVehicleControl(v.throttle, v.steer, v.brake, v.handbrake);
  };

  const emitAirDir = (patch: { x?: number; y?: number }) => {
    airDirRef.current = { ...airDirRef.current, ...patch };
    onMove(airDirRef.current.x, airDirRef.current.y);
  };

  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const maxR = Math.max(24, rect.width * 0.4);
    joyState.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      id: e.pointerId,
      maxR,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setPressed('joystick', true);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyState.current || joyState.current.id !== e.pointerId) return;
    const { x, y, maxR } = joyState.current;
    const dx = e.clientX - x;
    const dy = e.clientY - y;
    const dist = Math.hypot(dx, dy);
    const cl = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * cl;
    const ky = Math.sin(ang) * cl;
    setKnob({ x: kx, y: ky });
    onMove(kx / maxR, ky / maxR);
  };

  const handleJoyEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyState.current || joyState.current.id !== e.pointerId) return;
    joyState.current = null;
    setKnob({ x: 0, y: 0 });
    setPressed('joystick', false);
    onMove(0, 0);
  };

  const handleLookStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookState.current) return;
    lookState.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!lookState.current || lookState.current.id !== e.pointerId) return;
    const dx = e.clientX - lookState.current.x;
    const dy = e.clientY - lookState.current.y;
    lookState.current.x = e.clientX;
    lookState.current.y = e.clientY;
    onLook(dx * 1.45, dy * 1.45);
  };

  const handleLookEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!lookState.current || lookState.current.id !== e.pointerId) return;
    lookState.current = null;
  };

  const handleFireDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    fireDrag.current = { y: e.clientY, id: e.pointerId };
    setPressed('fire', true);
    onFire(true);
  };

  const handleFireMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!fireDrag.current || fireDrag.current.id !== e.pointerId) return;
    const dy = e.clientY - fireDrag.current.y;
    fireDrag.current.y = e.clientY;
    // Dragging upward on Fire lifts aim smoothly for headshots
    if (Math.abs(dy) > 0.3) {
      onLook(0, dy * 1.55);
    }
  };

  const handleFireUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (fireDrag.current && fireDrag.current.id !== e.pointerId) return;
    fireDrag.current = null;
    setPressed('fire', false);
    onFire(false);
  };

  const actionDown =
    (key: string, fn: () => void) => (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      setPressed(key, true);
      fn();
    };

  const actionUp = (key: string) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setPressed(key, false);
  };

  const btnBase =
    'pointer-events-auto absolute flex flex-col items-center justify-center rounded-full border border-white/35 bg-black/45 text-white shadow-[0_4px_14px_rgba(0,0,0,0.45)] transition-transform duration-75';

  const showLeftFire =
    isVisible('leftFire') &&
    (leftFireMode === 'always' || (leftFireMode === 'scope_only' && hud.isADS));

  return (
    <div className="pointer-events-none fixed inset-0 z-20 touch-none select-none overflow-hidden">
      {/* Dedicated camera look drag pad on right half (below top bar) */}
      <div
        className="pointer-events-auto absolute right-0 top-12 bottom-0 w-[56%] touch-none"
        onPointerDown={handleLookStart}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookEnd}
        onPointerCancel={handleLookEnd}
      />

      {/* ========== AIRPLANE / FREEFALL / PARACHUTE CONTROLS ========== */}
      {isAirPhase && (
        <>
          {hud.phase === 'airplane' && (
            <button
              type="button"
              onPointerDown={actionDown('eject', onEject)}
              onPointerUp={actionUp('eject')}
              onPointerCancel={actionUp('eject')}
              className="pointer-events-auto absolute right-8 bottom-24 flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-amber-300 bg-amber-500/80 text-slate-950 shadow-xl active:scale-90"
            >
              <PlaneTakeoff className="h-7 w-7" />
              <span className="font-display text-[10px] font-black tracking-wider">EJECT</span>
            </button>
          )}

          {hud.phase === 'freefall' && (
            <button
              type="button"
              onPointerDown={actionDown('chute', onChute)}
              onPointerUp={actionUp('chute')}
              onPointerCancel={actionUp('chute')}
              className="pointer-events-auto absolute right-8 bottom-24 flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-sky-300 bg-sky-500/80 text-white shadow-xl active:scale-90"
            >
              <Umbrella className="h-7 w-7" />
              <span className="font-display text-[10px] font-black tracking-wider">CHUTE</span>
            </button>
          )}

          {(hud.phase === 'freefall' || hud.phase === 'parachute') && (
            <div className="pointer-events-auto absolute left-8 bottom-10 grid grid-cols-3 gap-2">
              <div />
              <button
                type="button"
                onPointerDown={() => emitAirDir({ y: -1 })}
                onPointerUp={() => emitAirDir({ y: 0 })}
                onPointerCancel={() => emitAirDir({ y: 0 })}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-black/50 text-white active:bg-amber-500/70"
                aria-label="Steer forward"
              >
                <ArrowUp className="h-5 w-5" />
              </button>
              <div />
              <button
                type="button"
                onPointerDown={() => emitAirDir({ x: -1 })}
                onPointerUp={() => emitAirDir({ x: 0 })}
                onPointerCancel={() => emitAirDir({ x: 0 })}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-black/50 text-white active:bg-amber-500/70"
                aria-label="Steer left"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onPointerDown={() => emitAirDir({ y: 1 })}
                onPointerUp={() => emitAirDir({ y: 0 })}
                onPointerCancel={() => emitAirDir({ y: 0 })}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-black/50 text-white active:bg-amber-500/70"
                aria-label="Steer backward"
              >
                <ArrowDown className="h-5 w-5" />
              </button>
              <button
                type="button"
                onPointerDown={() => emitAirDir({ x: 1 })}
                onPointerUp={() => emitAirDir({ x: 0 })}
                onPointerCancel={() => emitAirDir({ x: 0 })}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-black/50 text-white active:bg-amber-500/70"
                aria-label="Steer right"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          )}
        </>
      )}

      {/* ========== VEHICLE CONTROLS (REPLACES COMBAT MOVEMENT) ========== */}
      {isInVehicle && hud.vehicle && (
        <>
          {/* Compact vehicle telemetry badge */}
          <div className="pointer-events-none absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded border border-white/25 bg-slate-950/75 px-3 py-1.5 text-white shadow-lg">
            <div className="flex items-center gap-1.5">
              <Gauge className="h-4 w-4 text-amber-400" />
              <span className="font-mono-hud text-sm font-bold">{hud.vehicle.speedKmh}</span>
              <span className="text-[10px] text-slate-300">KM/H</span>
            </div>
            <div className="h-4 w-px bg-white/20" />
            <div className="flex flex-col gap-0.5 w-20">
              <span className="text-[9px] text-slate-300">HP {hud.vehicle.hp}</span>
              <div className="h-1.5 w-full overflow-hidden rounded-sm bg-white/15">
                <div
                  className="h-full bg-emerald-400"
                  style={{ width: `${Math.max(0, (hud.vehicle.hp / hud.vehicle.maxHp) * 100)}%` }}
                />
              </div>
            </div>
            <div className="flex flex-col gap-0.5 w-16">
              <span className="text-[9px] text-slate-300">FUEL {hud.vehicle.fuel}%</span>
              <div className="h-1.5 w-full overflow-hidden rounded-sm bg-white/15">
                <div
                  className="h-full bg-amber-400"
                  style={{ width: `${Math.max(0, Math.min(100, hud.vehicle.fuel))}%` }}
                />
              </div>
            </div>
          </div>

          {/* Left: Steer Left & Steer Right */}
          <div className="pointer-events-auto absolute bottom-10 left-8 flex items-center gap-4">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                emitVeh({ steer: 1 });
              }}
              onPointerUp={() => emitVeh({ steer: 0 })}
              onPointerCancel={() => emitVeh({ steer: 0 })}
              className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/40 bg-black/55 text-white active:bg-amber-500/75"
              aria-label="Steer Left"
            >
              <ArrowLeft className="h-7 w-7" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                emitVeh({ steer: -1 });
              }}
              onPointerUp={() => emitVeh({ steer: 0 })}
              onPointerCancel={() => emitVeh({ steer: 0 })}
              className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/40 bg-black/55 text-white active:bg-amber-500/75"
              aria-label="Steer Right"
            >
              <ArrowRight className="h-7 w-7" />
            </button>
          </div>

          {/* Right: Accelerator, Brake, Handbrake, Exit */}
          <button
            type="button"
            onPointerDown={actionDown('veh_exit', () => {
              vehRef.current = { throttle: 0, steer: 0, brake: false, handbrake: false };
              onVehicleControl(0, 0, false, false);
              onVehicleExit();
            })}
            onPointerUp={actionUp('veh_exit')}
            className="pointer-events-auto absolute right-6 top-36 flex h-12 w-12 flex-col items-center justify-center rounded-full border border-rose-400/70 bg-rose-950/75 text-rose-100 shadow-lg active:scale-90"
            aria-label="Exit Vehicle"
          >
            <Car className="h-4 w-4" />
            <span className="text-[8px] font-bold">EXIT</span>
          </button>

          <div className="pointer-events-auto absolute bottom-10 right-8 flex items-end gap-3">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                emitVeh({ handbrake: true });
              }}
              onPointerUp={() => emitVeh({ handbrake: false })}
              onPointerCancel={() => emitVeh({ handbrake: false })}
              className="flex h-13 w-13 flex-col items-center justify-center rounded-full border border-amber-300/70 bg-black/55 text-amber-200 active:bg-amber-500/75"
              aria-label="Handbrake"
            >
              <OctagonX className="h-5 w-5" />
              <span className="text-[8px] font-bold">DRIFT</span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                emitVeh({ brake: true });
              }}
              onPointerUp={() => emitVeh({ brake: false })}
              onPointerCancel={() => emitVeh({ brake: false })}
              className="flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-rose-400/75 bg-black/55 text-rose-200 active:bg-rose-500/75"
              aria-label="Brake"
            >
              <span className="font-display text-[10px] font-black">BRAKE</span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                emitVeh({ throttle: 1 });
              }}
              onPointerUp={() => emitVeh({ throttle: 0 })}
              onPointerCancel={() => emitVeh({ throttle: 0 })}
              className="flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-emerald-400 bg-emerald-600/65 text-white shadow-xl active:bg-emerald-500"
              aria-label="Accelerate"
            >
              <ArrowUp className="h-7 w-7" />
              <span className="font-display text-[10px] font-black">GAS</span>
            </button>
          </div>
        </>
      )}

      {/* ========== NORMAL COMBAT MULTI-TOUCH HUD ========== */}
      {!isAirPhase && !isInVehicle && (
        <>
          {/* Virtual Movement Joystick */}
          {isVisible('joystick') && (
            <div
              className="pointer-events-auto absolute flex items-center justify-center rounded-full border-2 border-white/30 bg-black/35 shadow-lg"
              style={getStyle('joystick')}
              onPointerDown={handleJoyStart}
              onPointerMove={handleJoyMove}
              onPointerUp={handleJoyEnd}
              onPointerCancel={handleJoyEnd}
              aria-label="Move Joystick"
            >
              <div
                className={`h-[42%] w-[42%] rounded-full border-2 ${
                  hud.sprintLocked
                    ? 'border-amber-300 bg-amber-400/50'
                    : 'border-white/75 bg-white/30'
                }`}
                style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
              />
            </div>
          )}

          {/* Main Right Fire Button (supports upward drag for headshot aim lift) */}
          {isVisible('fire') && (
            <button
              type="button"
              style={getStyle('fire')}
              onPointerDown={handleFireDown}
              onPointerMove={handleFireMove}
              onPointerUp={handleFireUp}
              onPointerCancel={handleFireUp}
              className={`${btnBase} ${
                pressedMap.fire
                  ? 'border-amber-300 bg-amber-500/80 text-slate-950'
                  : 'border-white/60 bg-black/55 text-white'
              }`}
              aria-label="Fire"
            >
              <Crosshair className="h-[46%] w-[46%] stroke-[2.3]" />
            </button>
          )}

          {/* Optional Left Fire Button for 3/4-Finger Claw */}
          {showLeftFire && (
            <button
              type="button"
              style={getStyle('leftFire')}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                setPressed('leftFire', true);
                onFire(true);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                setPressed('leftFire', false);
                onFire(false);
              }}
              onPointerCancel={() => {
                setPressed('leftFire', false);
                onFire(false);
              }}
              className={`${btnBase} ${
                pressedMap.leftFire
                  ? 'border-amber-300 bg-amber-500/80 text-slate-950'
                  : 'border-white/45 bg-black/50 text-white'
              }`}
              aria-label="Left Fire"
            >
              <Crosshair className="h-[44%] w-[44%] stroke-[2.2]" />
            </button>
          )}

          {isVisible('ads') && (
            <button
              type="button"
              style={getStyle('ads')}
              onPointerDown={actionDown('ads', onAds)}
              onPointerUp={actionUp('ads')}
              onPointerCancel={actionUp('ads')}
              className={`${btnBase} ${
                hud.isADS ? 'border-amber-400 bg-amber-500/65 text-slate-950' : ''
              }`}
              aria-label="Scope / Aim"
            >
              <span className="font-display text-[10px] font-black tracking-wide">
                {SCOPE_SHORT_LABELS[hud.activeScope] ?? 'ADS'}
              </span>
            </button>
          )}

          {isVisible('jump') && (
            <button
              type="button"
              style={getStyle('jump')}
              onPointerDown={actionDown('jump', onJump)}
              onPointerUp={actionUp('jump')}
              onPointerCancel={actionUp('jump')}
              className={btnBase}
              aria-label="Jump"
            >
              <ArrowUp className="h-[48%] w-[48%]" />
            </button>
          )}

          {isVisible('crouch') && (
            <button
              type="button"
              style={getStyle('crouch')}
              onPointerDown={actionDown('crouch', onCrouch)}
              onPointerUp={actionUp('crouch')}
              onPointerCancel={actionUp('crouch')}
              className={`${btnBase} ${
                hud.stance === 'crouch' ? 'border-amber-400 bg-amber-500/55 text-slate-950' : ''
              }`}
              aria-label="Crouch"
            >
              <UserMinus className="h-[46%] w-[46%]" />
            </button>
          )}

          {isVisible('prone') && (
            <button
              type="button"
              style={getStyle('prone')}
              onPointerDown={actionDown('prone', onProne)}
              onPointerUp={actionUp('prone')}
              onPointerCancel={actionUp('prone')}
              className={`${btnBase} ${
                hud.stance === 'prone' ? 'border-amber-400 bg-amber-500/55 text-slate-950' : ''
              }`}
              aria-label="Prone"
            >
              <MoveDown className="h-[46%] w-[46%]" />
            </button>
          )}

          {isVisible('reload') && (
            <button
              type="button"
              style={getStyle('reload')}
              onPointerDown={actionDown('reload', onReload)}
              onPointerUp={actionUp('reload')}
              onPointerCancel={actionUp('reload')}
              className={btnBase}
              aria-label="Reload"
            >
              <RotateCw className={`h-[46%] w-[46%] ${hud.isReloading ? 'animate-spin' : ''}`} />
            </button>
          )}

          {isVisible('gloo') && (
            <button
              type="button"
              style={getStyle('gloo')}
              onPointerDown={actionDown('gloo', onGloo)}
              onPointerUp={actionUp('gloo')}
              onPointerCancel={actionUp('gloo')}
              className={`${btnBase} ${
                hud.glooPreviewActive ? 'border-sky-300 bg-sky-500/70' : 'border-sky-300/60'
              }`}
              aria-label="Gloo Wall"
            >
              <Shield className="h-[40%] w-[40%] text-sky-200" />
              <span className="font-mono-hud text-[9px] font-bold leading-none">
                {hud.glooWalls}
              </span>
            </button>
          )}

          {isVisible('grenade') && (
            <button
              type="button"
              style={getStyle('grenade')}
              onPointerDown={actionDown('grenade', onGrenade)}
              onPointerUp={actionUp('grenade')}
              onPointerCancel={actionUp('grenade')}
              className={btnBase}
              aria-label="Grenade"
            >
              <Bomb className="h-[40%] w-[40%] text-orange-300" />
              <span className="font-mono-hud text-[9px] font-bold leading-none">
                {hud.grenades}
              </span>
            </button>
          )}

          {isVisible('sprint') && (
            <button
              type="button"
              style={getStyle('sprint')}
              onPointerDown={actionDown('sprint', onSprint)}
              onPointerUp={actionUp('sprint')}
              onPointerCancel={actionUp('sprint')}
              className={`${btnBase} ${
                hud.sprintLocked ? 'border-amber-300 bg-amber-500/65 text-slate-950' : ''
              }`}
              aria-label="Sprint Lock"
            >
              <Footprints className="h-[46%] w-[46%]" />
            </button>
          )}

          {isVisible('medkit') && (
            <button
              type="button"
              style={getStyle('medkit')}
              onPointerDown={actionDown('medkit', onMedkit)}
              onPointerUp={actionUp('medkit')}
              onPointerCancel={actionUp('medkit')}
              className={`${btnBase} border-emerald-300/55`}
              aria-label="Medkit"
            >
              <HeartPulse className="h-[40%] w-[40%] text-emerald-300" />
              <span className="font-mono-hud text-[9px] font-bold leading-none">
                {hud.medkits + hud.firstAids}
              </span>
            </button>
          )}

          {isVisible('interact') && hud.nearbyPrompt && (
            <button
              type="button"
              style={getStyle('interact')}
              onPointerDown={actionDown('interact', onInteract)}
              onPointerUp={actionUp('interact')}
              onPointerCancel={actionUp('interact')}
              className={`${btnBase} ${
                hud.nearbyPrompt.kind === 'vending'
                  ? 'border-sky-300 bg-sky-500/85 text-slate-950'
                  : 'border-amber-300 bg-amber-500/75 text-slate-950'
              }`}
              aria-label={hud.nearbyPrompt.kind === 'vending' ? 'Open Vending Shop' : 'Interact'}
            >
              {hud.nearbyPrompt.kind === 'vending' ? (
                <ShoppingBag className="h-[46%] w-[46%]" />
              ) : (
                <Hand className="h-[46%] w-[46%]" />
              )}
            </button>
          )}

          {isVisible('backpack') && (
            <button
              type="button"
              style={getStyle('backpack')}
              onPointerDown={actionDown('backpack', onBackpack)}
              onPointerUp={actionUp('backpack')}
              onPointerCancel={actionUp('backpack')}
              className={`${btnBase} rounded-xl`}
              aria-label="Backpack"
            >
              <Backpack className="h-[46%] w-[46%]" />
            </button>
          )}

          {isVisible('vehicle') && hud.nearbyPrompt?.kind === 'vehicle' && (
            <button
              type="button"
              style={getStyle('vehicle')}
              onPointerDown={actionDown('vehicle', onInteract)}
              onPointerUp={actionUp('vehicle')}
              onPointerCancel={actionUp('vehicle')}
              className={`${btnBase} border-sky-300 bg-sky-600/70`}
              aria-label="Enter Vehicle"
            >
              <Car className="h-[46%] w-[46%]" />
            </button>
          )}

          {isVisible('ability') && (
            <button
              type="button"
              style={getStyle('ability')}
              disabled={hud.abilityCooldown > 0}
              onPointerDown={actionDown('ability', onAbility)}
              onPointerUp={actionUp('ability')}
              onPointerCancel={actionUp('ability')}
              className={`${btnBase} ${
                hud.abilityActive
                  ? 'border-amber-300 bg-amber-500/80 text-slate-950'
                  : hud.abilityCooldown > 0
                  ? 'border-white/15 bg-black/35 text-slate-400'
                  : 'border-amber-300/70'
              }`}
              aria-label="Ability"
            >
              <Sparkles className="h-[40%] w-[40%] text-amber-300" />
              <span className="font-mono-hud text-[9px] font-bold leading-none">
                {hud.abilityCooldown > 0 ? hud.abilityCooldown : 'ACT'}
              </span>
            </button>
          )}
        </>
      )}
    </div>
  );
}
