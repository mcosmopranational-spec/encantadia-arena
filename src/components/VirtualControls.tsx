import React, { useRef, useState } from 'react';
import { Shield, Sparkles } from 'lucide-react';
import { CombatCommand } from '../game/engine';
import { AbilityKind, FIGHTER_POWER_COLORS, FIGHTER_ROSTER, FighterId, hexToRgba } from '../game/types';

interface VirtualControlsProps {
  playerId: FighterId;
  energy: number;
  revenge: number;
  abilityCooldowns: [number, number, number, number, number];
  isTransformed: boolean;
  transformCooldown: number;
  finisherReady: boolean;
  isPortraitRotated: boolean;
  onMove: (x: number, y: number) => void;
  onCommand: (cmd: CombatCommand) => void;
  onGuardChange: (held: boolean) => void;
}

const MINEA_SLOT_COLORS: Array<[string, string]> = [
  ['#ef4444', '#dc2626'], // 1: Fire
  ['#06b6d4', '#0284c7'], // 2: Water
  ['#22c55e', '#eab308'], // 3: Earth
  ['#38bdf8', '#818cf8'], // 4: Air
  ['#f59e0b', '#ec4899'], // 5: 4-Gem Prism Ult
];

const AbilityGlyph: React.FC<{ kind: AbilityKind; color: string; className?: string }> = ({
  kind,
  color,
  className = 'h-4 w-4 sm:h-4.5 sm:w-4.5',
}) => {
  if (kind === 'wave') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M4 15.5C6.5 9.5 11.5 6.5 18.5 7.5C14.5 9.5 12.2 12.6 11.5 16.5C8.8 15.2 6.2 15.1 4 15.5Z"
          fill={color}
          fillOpacity="0.92"
        />
        <path d="M5 18.5C9.5 15 14 14.2 19.5 15.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'strike') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M5 19L10.5 13.5M18.5 5.5L11.5 12.5M14.5 5L19 5L19 9.5"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M8.5 11.5L12.5 15.5" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'beam') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="6.5" cy="12" r="2.8" fill="#ffffff" fillOpacity="0.95" />
        <path d="M8.5 9.6L20.5 12L8.5 14.4Z" fill={color} fillOpacity="0.95" />
        <path d="M4.5 7.5L8.5 12L4.5 16.5" stroke="#fef08a" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'outburst') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="8.2" stroke={color} strokeWidth="1.5" strokeDasharray="3.2 2.2" />
        <path
          d="M12 4.5L14 10L19.5 12L14 14L12 19.5L10 14L4.5 12L10 10Z"
          fill="#ffffff"
          fillOpacity="0.95"
        />
      </svg>
    );
  }
  // Ultimate Brilyante Gem Crest
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3L18.5 8.2L16.2 19.2L12 21L7.8 19.2L5.5 8.2Z"
        fill={color}
        fillOpacity="0.85"
        stroke="#fef08a"
        strokeWidth="1.5"
      />
      <path d="M12 3V21M5.5 8.2H18.5M7.8 19.2L12 8.2L16.2 19.2" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1.2" />
    </svg>
  );
};

export const VirtualControls: React.FC<VirtualControlsProps> = ({
  playerId,
  energy,
  revenge,
  abilityCooldowns,
  isTransformed,
  transformCooldown,
  isPortraitRotated,
  onMove,
  onCommand,
  onGuardChange,
}) => {
  const padRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const focusDownAtRef = useRef<number>(0);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const profile = FIGHTER_ROSTER[playerId];
  const palette = FIGHTER_POWER_COLORS[playerId];
  const maxRadius = 42;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const sx = clientX - cx;
    const sy = clientY - cy;

    let dx = isPortraitRotated ? sy : sx;
    let dy = isPortraitRotated ? -sx : sy;

    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxRadius, -dy / maxRadius);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const abilityCmds: CombatCommand[] = ['ability1', 'ability2', 'ability3', 'ability4', 'ability5'];

  const getSlotPalette = (slot: number): [string, string, string] => {
    if (playerId === 'minea') {
      const [c1, c2] = MINEA_SLOT_COLORS[Math.min(4, Math.max(0, slot - 1))];
      return ['#fef9c3', c1, c2];
    }
    return [palette.core, palette.glow, palette.rim];
  };

  const getAbilitySurfaceStyle = (slot: number, kind: AbilityKind, ready: boolean, isFreeUltra: boolean): React.CSSProperties => {
    const [core, glow, rim] = getSlotPalette(slot);
    if (!ready) {
      return {
        background: `linear-gradient(160deg, rgba(11,14,22,0.92), ${hexToRgba(rim, 0.22)})`,
        borderColor: hexToRgba(glow, 0.25),
      };
    }

    if (kind === 'ultimate') {
      if (playerId === 'minea') {
        return {
          background:
            'linear-gradient(135deg, rgba(239,68,68,0.92) 0%, rgba(245,158,11,0.92) 28%, rgba(34,197,94,0.9) 54%, rgba(6,182,212,0.92) 78%, rgba(168,85,247,0.94) 100%)',
          borderColor: '#fef08a',
          boxShadow: '0 0 22px rgba(250,204,21,0.85), inset 0 1px 0 rgba(255,255,255,0.55)',
        };
      }
      return {
        background: `radial-gradient(circle at 30% 24%, ${hexToRgba(core, 0.72)} 0%, ${hexToRgba(glow, 0.9)} 45%, ${hexToRgba(rim, 0.96)} 100%)`,
        borderColor: isFreeUltra ? '#fef08a' : core,
        boxShadow: `0 0 22px ${hexToRgba(glow, 0.9)}, inset 0 1px 0 rgba(255,255,255,0.5)`,
      };
    }

    if (kind === 'outburst' || kind === 'beam') {
      return {
        background: `linear-gradient(155deg, ${hexToRgba(core, 0.35)} 0%, ${hexToRgba(glow, 0.84)} 48%, ${hexToRgba(rim, 0.95)} 100%)`,
        borderColor: isFreeUltra ? '#fde047' : core,
        boxShadow: `0 0 ${kind === 'outburst' ? 18 : 15}px ${hexToRgba(glow, 0.72)}, inset 0 1px 0 rgba(255,255,255,0.35)`,
      };
    }

    return {
      background: `linear-gradient(155deg, ${hexToRgba(glow, 0.72)}, ${hexToRgba(rim, 0.9)})`,
      borderColor: hexToRgba(core, 0.88),
      boxShadow: `0 0 12px ${hexToRgba(glow, 0.56)}, inset 0 1px 0 rgba(255,255,255,0.3)`,
    };
  };

  const basicAttackStyle: React.CSSProperties = {
    background: `radial-gradient(circle at 30% 25%, ${hexToRgba(palette.core, 0.36)} 0%, ${hexToRgba(palette.glow, 0.6)} 52%, ${hexToRgba(palette.rim, 0.82)} 100%)`,
    borderColor: hexToRgba(palette.core, 0.88),
    boxShadow: `0 4px 16px ${hexToRgba(palette.glow, 0.42)}, inset 0 1px 0 rgba(255,255,255,0.35)`,
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-3 pb-2.5 sm:px-6 sm:pb-4">
      {/* Left: Classic Translucent 8-Way Arcade Ball-Top Joystick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          pointerIdRef.current = e.pointerId;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current === e.pointerId) resetStick();
        }}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative flex h-26 w-26 items-center justify-center rounded-full border-2 border-white/25 bg-[#080a10]/70 shadow-[0_4px_20px_rgba(0,0,0,0.55)] touch-none sm:h-30 sm:w-30"
        aria-label="Arcade joystick"
      >
        <div className="relative h-18 w-18 rounded-full border border-white/15 sm:h-22 sm:w-22">
          <div className="absolute top-0.5 left-1/2 -translate-x-1/2 border-x-[5px] border-b-[8px] border-x-transparent border-b-amber-300/65" />
          <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2 border-x-[5px] border-t-[8px] border-x-transparent border-t-amber-300/65" />
          <div className="absolute top-1/2 left-0.5 -translate-y-1/2 border-y-[5px] border-r-[8px] border-y-transparent border-r-amber-300/65" />
          <div className="absolute top-1/2 right-0.5 -translate-y-1/2 border-y-[5px] border-l-[8px] border-y-transparent border-l-amber-300/65" />
        </div>

        <div
          className="absolute h-10 w-10 rounded-full border border-red-200/55 shadow-[0_4px_12px_rgba(0,0,0,0.65)] sm:h-11 sm:w-11"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
            background:
              'radial-gradient(circle at 35% 30%, rgba(255,140,120,0.94) 0%, rgba(215,35,35,0.82) 45%, rgba(120,10,18,0.9) 100%)',
          }}
        />
      </div>

      {/* Right: Transformation Crest + Redesigned Encantadia Ability Medallions + Classic P/K/F */}
      <div className="pointer-events-auto flex flex-col items-end gap-2 select-none">
        {profile.canTransform && (
          <button
            type="button"
            disabled={transformCooldown > 0.05}
            onPointerDown={(e) => {
              e.stopPropagation();
              onCommand('transform');
            }}
            style={
              transformCooldown <= 0.05
                ? {
                    background: isTransformed
                      ? `linear-gradient(90deg, ${hexToRgba(palette.glow, 0.9)}, ${hexToRgba(palette.rim, 0.95)})`
                      : `linear-gradient(90deg, #0d111b, ${hexToRgba(palette.rim, 0.68)}, #0d111b)`,
                    borderColor: isTransformed ? '#facc15' : palette.glow,
                    boxShadow: `0 0 18px ${isTransformed ? 'rgba(250,204,21,0.7)' : hexToRgba(palette.glow, 0.65)}`,
                  }
                : undefined
            }
            className={`flex items-center gap-1.5 rounded-md border-2 px-3 py-1 text-[10px] font-extrabold tracking-wider uppercase transition-transform active:scale-95 [text-shadow:0_1px_3px_rgba(0,0,0,0.9)] sm:px-3.5 sm:py-1.5 sm:text-xs ${
              transformCooldown > 0.05
                ? 'border-zinc-600/50 bg-[#0d1018]/85 text-zinc-400'
                : 'text-white'
            }`}
            title="Transform between Royal Encantadia Outfit and Pang-Digmaan Warrior Armor (Key T)"
          >
            {isTransformed ? (
              <Shield className="h-3.5 w-3.5 text-amber-200 sm:h-4 sm:w-4" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-white sm:h-4 sm:w-4" />
            )}
            <span className="font-display">
              {transformCooldown > 0.1
                ? `TRANSFORM ${transformCooldown.toFixed(1)}s`
                : isTransformed
                  ? 'WARRIOR ARMOR · [T]'
                  : 'TRANSFORMATION · [T]'}
            </span>
          </button>
        )}

        {/* Top Row: Redesigned 5 Encantadia Brilyante Ability Crest Buttons */}
        <div className="flex items-end gap-1.5 sm:gap-2">
          {profile.abilities.map((ab, idx) => {
            const cd = abilityCooldowns[idx];
            const freeUltra = revenge >= 100 && ab.slot >= 3;
            const hasEx = energy >= ab.cost || freeUltra;
            const onCooldown = cd > 0.05;
            const ready = !onCooldown && hasEx;
            const [core, glow] = getSlotPalette(ab.slot);
            const cdRatio = onCooldown ? Math.min(1, cd / Math.max(1, ab.cooldown)) : 0;
            const isUltimate = ab.kind === 'ultimate';
            const isMajor = ab.kind === 'beam' || ab.kind === 'outburst';
            const ringCirc = 2 * Math.PI * 19;

            return (
              <div key={ab.slot} className="relative flex flex-col items-center">
                {freeUltra && !onCooldown && (
                  <span className="font-display -mb-1 z-10 rounded-xs bg-amber-400 px-1 py-px text-[7px] font-black tracking-wider text-black uppercase shadow">
                    ULTRA
                  </span>
                )}
                <button
                  type="button"
                  disabled={!ready}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onCommand(abilityCmds[idx]);
                  }}
                  style={getAbilitySurfaceStyle(ab.slot, ab.kind, ready, freeUltra)}
                  className={`group relative flex flex-col items-center justify-center border-2 transition-transform active:scale-90 [text-shadow:0_1px_3px_rgba(0,0,0,0.95)] ${
                    isUltimate
                      ? 'h-13 w-13 rounded-xl rotate-0 sm:h-15 sm:w-15'
                      : isMajor
                        ? 'h-11.5 w-11.5 rounded-lg sm:h-13.5 sm:w-13.5'
                        : 'h-10.5 w-10.5 rounded-full sm:h-12.5 sm:w-12.5'
                  } ${ready ? 'text-white' : 'text-white/45'}`}
                  title={`${ab.name} (${ab.slot}) — Cost ${ab.cost} EX${ab.summary ? ` · ${ab.summary}` : ''}`}
                >
                  {/* Radial Cooldown Arc Overlay */}
                  {onCooldown && (
                    <svg
                      viewBox="0 0 44 44"
                      className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="22"
                        cy="22"
                        r="19"
                        fill="none"
                        stroke="rgba(15,23,42,0.75)"
                        strokeWidth="3.5"
                      />
                      <circle
                        cx="22"
                        cy="22"
                        r="19"
                        fill="none"
                        stroke={glow}
                        strokeWidth="3.5"
                        strokeDasharray={ringCirc}
                        strokeDashoffset={ringCirc * (1 - cdRatio)}
                        strokeLinecap="round"
                      />
                    </svg>
                  )}

                  {/* Top-left Keycap Badge */}
                  <span className="font-mono-num absolute top-0.5 left-1 text-[7px] font-black opacity-85 sm:text-[8px]">
                    {ab.slot}
                  </span>

                  {/* Top-right EX Cost Chip */}
                  <span
                    className={`font-mono-num absolute top-0.5 right-1 text-[7px] font-bold sm:text-[8px] ${
                      freeUltra ? 'text-amber-200' : hasEx ? 'text-sky-100' : 'text-red-300/80'
                    }`}
                  >
                    {freeUltra ? '0' : ab.cost}
                  </span>

                  {/* Center Ability Emblem or Cooldown Seconds */}
                  {onCooldown ? (
                    <span className="font-mono-num text-[11px] font-black text-amber-100 sm:text-xs">
                      {cd >= 10 ? `${Math.ceil(cd)}s` : cd.toFixed(1)}
                    </span>
                  ) : (
                    <>
                      <AbilityGlyph
                        kind={ab.kind}
                        color={ready ? core : '#94a3b8'}
                        className={isUltimate ? 'mt-0.5 h-5 w-5 sm:h-5.5 sm:w-5.5' : 'mt-0.5 h-4 w-4 sm:h-4.5 sm:w-4.5'}
                      />
                      <span className="font-display mt-0.5 max-w-[92%] truncate text-[7px] font-extrabold leading-none tracking-tight uppercase sm:text-[8px]">
                        {ab.shortLabel}
                      </span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Bottom Row: Classic Arcade P, K, F */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onCommand('light');
            }}
            style={basicAttackStyle}
            className="font-display flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 text-white transition-transform active:scale-90 [text-shadow:0_1px_3px_rgba(0,0,0,0.95)] sm:h-13 sm:w-13"
            title="Light Slash (J / Click)"
          >
            <span className="text-base leading-none font-extrabold sm:text-lg">P</span>
            <span className="text-[7px] font-bold tracking-wider opacity-85">SLASH</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onCommand('heavy');
            }}
            style={basicAttackStyle}
            className="font-display flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 text-white transition-transform active:scale-90 [text-shadow:0_1px_3px_rgba(0,0,0,0.95)] sm:h-13 sm:w-13"
            title="Heavy Cleave (K / Right Click)"
          >
            <span className="text-base leading-none font-extrabold sm:text-lg">K</span>
            <span className="text-[7px] font-bold tracking-wider opacity-85">CLEAVE</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              focusDownAtRef.current = performance.now();
              onGuardChange(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              onGuardChange(false);
              if (performance.now() - focusDownAtRef.current < 185 && energy >= 15) {
                onCommand('dash');
              }
            }}
            onPointerLeave={() => onGuardChange(false)}
            onPointerCancel={() => onGuardChange(false)}
            className="font-display flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 border-cyan-100/90 bg-cyan-500/55 text-white shadow-[0_3px_14px_rgba(34,211,238,0.4)] transition-transform active:scale-90 sm:h-13 sm:w-13"
            title="Hold to Guard · Tap to Dash (Q / F / Shift)"
          >
            <span className="text-base leading-none font-extrabold sm:text-lg">F</span>
            <span className="text-[7px] font-bold tracking-wider opacity-90">GUARD</span>
          </button>
        </div>
      </div>
    </div>
  );
};
