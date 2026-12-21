import React from 'react';
import { Coins, Gamepad2, Play, RotateCcw, Volume2, VolumeX, Zap } from 'lucide-react';
import { CombatCommand } from '../game/engine';
import { ARENA_CONFIGS, FIGHTER_POWER_COLORS, FIGHTER_ROSTER, HudSnapshot, hexToRgba } from '../game/types';
import { FighterPortrait } from './FighterPortrait';
import { VirtualControls } from './VirtualControls';

interface CombatHudProps {
  hud: HudSnapshot;
  muted: boolean;
  showTouchControls: boolean;
  isPortraitRotated: boolean;
  localRole?: 'p1' | 'p2';
  isOnline?: boolean;
  rematchRequested?: boolean;
  opponentLeftMsg?: string | null;
  coinsEarned?: number | null;
  onToggleMute: () => void;
  onToggleTouchControls: () => void;
  onTogglePause: () => void;
  onRematch: () => void;
  onReturnTitle: () => void;
  onMove: (x: number, y: number) => void;
  onCommand: (cmd: CombatCommand) => void;
  onGuardChange: (held: boolean) => void;
}

const RevengeRing: React.FC<{ value: number; label: string }> = ({ value, label }) => {
  const pct = Math.max(0, Math.min(100, value));
  const r = 13;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - pct / 100);
  const full = pct >= 100;

  return (
    <div
      className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border bg-[#0b0e16]/95 shadow-md ${
        full ? 'border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.75)]' : 'border-zinc-500/70'
      }`}
      title={`${label} ${pct}%`}
    >
      <svg viewBox="0 0 34 34" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="17" cy="17" r={r} fill="none" stroke="#1e293b" strokeWidth="3.5" />
        <circle
          cx="17"
          cy="17"
          r={r}
          fill="none"
          stroke={full ? '#f59e0b' : pct >= 50 ? '#fb923c' : '#94a3b8'}
          strokeWidth="3.5"
          strokeDasharray={circ}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-mono-num absolute text-[7px] font-bold tracking-tighter ${
          full ? 'text-amber-300' : 'text-zinc-300'
        }`}
      >
        {label}
      </span>
    </div>
  );
};

function getComboRank(hits: number): string {
  if (hits >= 10) return 'BATHALA WRATH!';
  if (hits >= 7) return 'BRILLIANT!';
  if (hits >= 4) return 'FIERCE!';
  return 'SWIFT';
}

export const CombatHud: React.FC<CombatHudProps> = ({
  hud,
  muted,
  showTouchControls,
  isPortraitRotated,
  localRole = 'p1',
  isOnline = false,
  rematchRequested = false,
  opponentLeftMsg = null,
  coinsEarned = null,
  onToggleMute,
  onToggleTouchControls,
  onTogglePause,
  onRematch,
  onReturnTitle,
  onMove,
  onCommand,
  onGuardChange,
}) => {
  const playerProfile = FIGHTER_ROSTER[hud.player.id];
  const enemyProfile = FIGHTER_ROSTER[hud.enemy.id];
  const localFighter = localRole === 'p2' ? hud.enemy : hud.player;
  const remoteOpponentProfile = localRole === 'p2' ? playerProfile : enemyProfile;
  const didLocalWin = localRole === 'p2' ? hud.matchWinner === 'enemy' : hud.matchWinner === 'player';

  const pHpPct = Math.max(0, Math.min(100, (hud.player.hp / hud.player.maxHp) * 100));
  const eHpPct = Math.max(0, Math.min(100, (hud.enemy.hp / hud.enemy.maxHp) * 100));
  const pGuardPct = Math.max(0, Math.min(100, hud.player.guardMeter));
  const eGuardPct = Math.max(0, Math.min(100, hud.enemy.guardMeter));
  const pSegments = [0, 1, 2, 3].map((i) => Math.max(0, Math.min(1, (hud.player.energy - i * 25) / 25)));
  const eSegments = [0, 1, 2, 3].map((i) => Math.max(0, Math.min(1, (hud.enemy.energy - i * 25) / 25)));
  const pSuperReady = hud.player.energy >= 100 || hud.player.revenge >= 100;
  const eSuperReady = hud.enemy.energy >= 100 || hud.enemy.revenge >= 100;
  const beamClash = hud.beamClash?.active && hud.phase === 'fighting' ? hud.beamClash : null;
  const localColors = FIGHTER_POWER_COLORS[localFighter.id];
  const localStats = localFighter.matchStats ?? { maxCombo: 0, parries: 0, abilitiesUsed: 0 };

  const comboFlash = hud.comboFlash && hud.phase === 'fighting' ? hud.comboFlash : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {/* 5+ Hit Combo Elemental Glowing Screen Flash */}
      {comboFlash && (
        <div
          key={comboFlash.key}
          aria-hidden="true"
          className="animate-combo-flash pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 48%, ${hexToRgba(comboFlash.coreColor, 0.16 * comboFlash.intensity)} 0%, ${hexToRgba(comboFlash.glowColor, 0.24 * comboFlash.intensity)} 42%, ${hexToRgba(comboFlash.color, 0.44 * comboFlash.intensity)} 100%)`,
            boxShadow: `inset 0 0 ${Math.round(68 + 44 * comboFlash.intensity)}px ${hexToRgba(comboFlash.glowColor, 0.62 * comboFlash.intensity)}, inset 0 0 ${Math.round(28 + 20 * comboFlash.intensity)}px ${hexToRgba(comboFlash.coreColor, 0.45 * comboFlash.intensity)}`,
          }}
        />
      )}

      {/* Top SF4-Style Arcade Fighting HUD */}
      <div className="mx-auto flex w-full max-w-6xl items-start justify-between gap-1.5 px-2 pt-1.5 sm:gap-2.5 sm:px-4 sm:pt-2.5">
        {/* LEFT PLAYER (P1) */}
        <div className="flex min-w-0 flex-1 items-start gap-1.5">
          {/* Portrait + Italic Name */}
          <div className="flex shrink-0 flex-col items-center">
            <div
              className="rounded-xs p-[1.5px]"
              style={{
                background: `linear-gradient(135deg, ${FIGHTER_POWER_COLORS[hud.player.id].core}, ${FIGHTER_POWER_COLORS[hud.player.id].glow})`,
                boxShadow: `0 0 12px ${hexToRgba(FIGHTER_POWER_COLORS[hud.player.id].glow, 0.55)}`,
              }}
            >
              <FighterPortrait id={hud.player.id} className="h-11 w-11 rounded-[1px] !border-0 sm:h-13 sm:w-13" />
            </div>
            <span className="font-display -mt-1.5 text-xs font-extrabold italic tracking-wide text-white [text-shadow:0_2px_0_#000,0_0_8px_#000] sm:text-sm">
              {playerProfile.name}
            </span>
          </div>

          {/* Revenge Ring + Health Bar + 4-Segment EX/SUPER Bar */}
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex items-center gap-1">
              <RevengeRing value={hud.player.revenge} label="REV" />
              {/* Skewed Arcade Health Bar */}
              <div
                className={`relative h-4.5 flex-1 -skew-x-12 overflow-hidden border bg-[#121622] sm:h-5.5 ${
                  pHpPct <= 25
                    ? 'border-red-400 shadow-[0_0_14px_rgba(239,68,68,0.8)]'
                    : 'border-amber-200/80 shadow-[0_3px_8px_rgba(0,0,0,0.85)]'
                }`}
              >
                <div
                  className="absolute inset-y-0 left-0 bg-red-600/85 transition-[width] duration-500 ease-out"
                  style={{ width: `${pHpPct}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 transition-[width] duration-100 ease-out"
                  style={{
                    width: `${pHpPct}%`,
                    background:
                      pHpPct <= 25
                        ? 'linear-gradient(180deg, #ff6b6b 0%, #dc2626 52%, #7f1d1d 100%)'
                        : `linear-gradient(180deg, #fef08a 0%, #f59e0b 52%, #b45309 100%)`,
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[42%] bg-gradient-to-b from-white/35 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
                  style={{ backgroundColor: FIGHTER_POWER_COLORS[hud.player.id].glow }}
                />
                <span className="font-mono-num absolute inset-y-0 left-2 flex skew-x-12 items-center text-[9px] font-black tracking-tight text-white [text-shadow:0_1px_2px_#000,0_0_4px_#000] sm:text-[10px]">
                  {hud.player.hp}/{hud.player.maxHp}
                </span>
              </div>
            </div>

            {/* 4-Segment EX / SUPER Bar + Round Orbs */}
            <div className="mt-1 flex items-center gap-1.5 pl-1">
              <div className="flex flex-1 -skew-x-12 gap-0.5 border border-zinc-400/50 bg-[#0b0e16]/90 p-0.5">
                {pSegments.map((fill, idx) => (
                  <div key={idx} className="h-2 flex-1 overflow-hidden bg-zinc-800 sm:h-2.5">
                    <div
                      className="h-full transition-[width] duration-75"
                      style={{
                        width: `${fill * 100}%`,
                        background: pSuperReady
                          ? 'linear-gradient(180deg, #fef08a 0%, #38bdf8 100%)'
                          : 'linear-gradient(180deg, #7dd3fc 0%, #0284c7 100%)',
                      }}
                    />
                  </div>
                ))}
              </div>
              <span
                className={`font-display text-[10px] font-extrabold italic tracking-wider [text-shadow:0_1px_2px_#000] sm:text-xs ${
                  pSuperReady ? 'text-sky-300' : 'text-zinc-300'
                }`}
              >
                {pSuperReady ? 'SUPER!' : 'EX'}
              </span>
              <div className="flex items-center gap-1">
                {[1, 2].map((r) => (
                  <span
                    key={r}
                    className={`h-2.5 w-2.5 rounded-full border ${
                      hud.playerRounds >= r
                        ? 'border-amber-200 bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]'
                        : 'border-zinc-400/70 bg-black/60'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Slim Guard Integrity Gauge + Active Status Tags */}
            <div className="mt-0.5 flex items-center gap-1.5 pl-2">
              <div className="h-1 w-24 -skew-x-12 overflow-hidden bg-zinc-900/90 sm:w-28" title="Guard Shield Integrity">
                <div
                  className="h-full transition-[width] duration-100"
                  style={{
                    width: `${pGuardPct}%`,
                    background: pGuardPct <= 25 ? '#f59e0b' : '#22d3ee',
                  }}
                />
              </div>
              {hud.player.isTransformed && (
                <span className="font-display rounded-xs bg-amber-400/90 px-1 py-px text-[8px] font-black tracking-wider text-black uppercase">
                  WARRIOR
                </span>
              )}
              {(hud.player.guardBroken || hud.player.state === 'dizzy') && (
                <span className="font-display rounded-xs bg-amber-500 px-1 py-px text-[8px] font-black tracking-wider text-black uppercase">
                  BROKEN!
                </span>
              )}
            </div>

            {hud.player.comboCount >= 2 && (
              <div className="mt-1 pl-2 transition-all duration-200">
                <div
                  className="inline-flex flex-col items-start"
                  style={{
                    transform: `scale(${Math.min(1.28, 1 + (hud.player.comboCount - 2) * 0.05)})`,
                    transformOrigin: 'left top',
                  }}
                >
                  <span
                    className={`font-display text-base font-extrabold italic leading-none tracking-wider uppercase sm:text-xl ${
                      hud.player.comboCount >= 5 ? 'text-white' : 'text-amber-200'
                    }`}
                    style={
                      hud.player.comboCount >= 5
                        ? {
                            textShadow: `0 0 14px ${FIGHTER_POWER_COLORS[hud.player.id].glow}, 0 0 26px ${FIGHTER_POWER_COLORS[hud.player.id].rim}, 0 2px 2px #000`,
                          }
                        : { textShadow: '0 2px 10px rgba(251,191,36,0.95)' }
                    }
                  >
                    {hud.player.comboCount} HIT COMBO!
                  </span>
                  <span
                    className="font-display text-[9px] font-black tracking-[0.2em] uppercase [text-shadow:0_1px_3px_#000] sm:text-[10px]"
                    style={{
                      color:
                        hud.player.comboCount >= 5
                          ? FIGHTER_POWER_COLORS[hud.player.id].core
                          : '#fbbf24',
                    }}
                  >
                    {getComboRank(hud.player.comboCount)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CENTER: K.O. / TIMER / PAUSE */}
        <div className="flex shrink-0 flex-col items-center">
          <div className="flex flex-col items-center rounded-sm border border-[#e0b25b]/75 bg-gradient-to-b from-[#1f2638] via-[#0e1322] to-[#070a12] px-3 py-0.5 shadow-[0_4px_16px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,232,175,0.28)] sm:px-4">
            <span className="text-[8px] font-bold tracking-widest text-amber-300 uppercase sm:text-[9px]">
              R{hud.round} · {hud.arenaId ? ARENA_CONFIGS[hud.arenaId].name : 'K.O.'}
            </span>
            <span className="font-mono-num -mt-0.5 text-xl leading-tight font-extrabold text-white [text-shadow:0_2px_0_#000] sm:text-2xl">
              {String(hud.roundTimer).padStart(2, '0')}
            </span>
          </div>

          <div className="pointer-events-auto mt-1 flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleTouchControls}
              className={`flex h-5 w-5 items-center justify-center rounded-xs border text-[10px] transition-colors sm:h-6 sm:w-6 ${
                showTouchControls
                  ? 'border-amber-400/60 bg-[#171b26] text-amber-200'
                  : 'border-white/20 bg-[#0d1018]/90 text-zinc-400'
              }`}
              title="Toggle arcade pad"
            >
              <Gamepad2 className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              className="rounded-xs border border-amber-200/45 bg-gradient-to-b from-zinc-700 to-zinc-900 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white uppercase shadow hover:from-zinc-600 hover:to-zinc-800 sm:text-[11px]"
            >
              PAUSE
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="flex h-5 w-5 items-center justify-center rounded-xs border border-white/20 bg-[#0d1018]/90 text-zinc-200 sm:h-6 sm:w-6"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
            </button>
          </div>
        </div>

        {/* RIGHT ENEMY (P2, Mirrored) */}
        <div className="flex min-w-0 flex-1 items-start gap-1.5">
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex items-center gap-1">
              <div
                className={`relative h-4.5 flex-1 skew-x-12 overflow-hidden border bg-[#121622] sm:h-5.5 ${
                  eHpPct <= 25
                    ? 'border-red-400 shadow-[0_0_14px_rgba(239,68,68,0.8)]'
                    : 'border-amber-200/80 shadow-[0_3px_8px_rgba(0,0,0,0.85)]'
                }`}
              >
                <div
                  className="absolute inset-y-0 right-0 bg-red-600/85 transition-[width] duration-500 ease-out"
                  style={{ width: `${eHpPct}%` }}
                />
                <div
                  className="absolute inset-y-0 right-0 transition-[width] duration-100 ease-out"
                  style={{
                    width: `${eHpPct}%`,
                    background:
                      eHpPct <= 25
                        ? 'linear-gradient(180deg, #ff6b6b 0%, #dc2626 52%, #7f1d1d 100%)'
                        : 'linear-gradient(180deg, #fef08a 0%, #f59e0b 52%, #b45309 100%)',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[42%] bg-gradient-to-b from-white/35 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
                  style={{ backgroundColor: FIGHTER_POWER_COLORS[hud.enemy.id].glow }}
                />
                <span className="font-mono-num absolute inset-y-0 right-2 flex -skew-x-12 items-center text-[9px] font-black tracking-tight text-white [text-shadow:0_1px_2px_#000,0_0_4px_#000] sm:text-[10px]">
                  {hud.enemy.hp}/{hud.enemy.maxHp}
                </span>
              </div>
              <RevengeRing value={hud.enemy.revenge} label="ULT" />
            </div>

            <div className="mt-1 flex items-center justify-end gap-1.5 pr-1">
              <div className="flex items-center gap-1">
                {[2, 1].map((r) => (
                  <span
                    key={r}
                    className={`h-2.5 w-2.5 rounded-full border ${
                      hud.enemyRounds >= r
                        ? 'border-red-200 bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.9)]'
                        : 'border-zinc-400/70 bg-black/60'
                    }`}
                  />
                ))}
              </div>
              <span
                className={`font-display text-[10px] font-extrabold italic tracking-wider [text-shadow:0_1px_2px_#000] sm:text-xs ${
                  eSuperReady ? 'text-sky-300' : 'text-zinc-300'
                }`}
              >
                {eSuperReady ? 'SUPER!' : 'EX'}
              </span>
              <div className="flex flex-1 skew-x-12 gap-0.5 border border-zinc-400/50 bg-[#0b0e16]/90 p-0.5">
                {eSegments
                  .slice()
                  .reverse()
                  .map((fill, idx) => (
                    <div key={idx} className="flex h-2 flex-1 justify-end overflow-hidden bg-zinc-800 sm:h-2.5">
                      <div
                        className="h-full transition-[width] duration-75"
                        style={{
                          width: `${fill * 100}%`,
                          background: eSuperReady
                            ? 'linear-gradient(180deg, #fef08a 0%, #38bdf8 100%)'
                            : 'linear-gradient(180deg, #7dd3fc 0%, #0284c7 100%)',
                        }}
                      />
                    </div>
                  ))}
              </div>
            </div>

            <div className="mt-0.5 flex items-center justify-end gap-1.5 pr-2">
              {hud.enemy.isTransformed && (
                <span className="font-display rounded-xs bg-amber-400/90 px-1 py-px text-[8px] font-black tracking-wider text-black uppercase">
                  WARRIOR
                </span>
              )}
              {(hud.enemy.guardBroken || hud.enemy.state === 'dizzy') && (
                <span className="font-display rounded-xs bg-amber-500 px-1 py-px text-[8px] font-black tracking-wider text-black uppercase">
                  BROKEN!
                </span>
              )}
              <div className="flex h-1 w-24 skew-x-12 justify-end overflow-hidden bg-zinc-900/90 sm:w-28" title="Guard Shield Integrity">
                <div
                  className="h-full transition-[width] duration-100"
                  style={{
                    width: `${eGuardPct}%`,
                    background: eGuardPct <= 25 ? '#f59e0b' : '#22d3ee',
                  }}
                />
              </div>
            </div>

            {hud.enemy.comboCount >= 2 && (
              <div className="mt-1 flex justify-end pr-2 transition-all duration-200">
                <div
                  className="inline-flex flex-col items-end"
                  style={{
                    transform: `scale(${Math.min(1.28, 1 + (hud.enemy.comboCount - 2) * 0.05)})`,
                    transformOrigin: 'right top',
                  }}
                >
                  <span
                    className={`font-display text-base font-extrabold italic leading-none tracking-wider uppercase sm:text-xl ${
                      hud.enemy.comboCount >= 5 ? 'text-white' : 'text-amber-200'
                    }`}
                    style={
                      hud.enemy.comboCount >= 5
                        ? {
                            textShadow: `0 0 14px ${FIGHTER_POWER_COLORS[hud.enemy.id].glow}, 0 0 26px ${FIGHTER_POWER_COLORS[hud.enemy.id].rim}, 0 2px 2px #000`,
                          }
                        : { textShadow: '0 2px 10px rgba(251,191,36,0.95)' }
                    }
                  >
                    {hud.enemy.comboCount} HIT COMBO!
                  </span>
                  <span
                    className="font-display text-[9px] font-black tracking-[0.2em] uppercase [text-shadow:0_1px_3px_#000] sm:text-[10px]"
                    style={{
                      color:
                        hud.enemy.comboCount >= 5
                          ? FIGHTER_POWER_COLORS[hud.enemy.id].core
                          : '#fbbf24',
                    }}
                  >
                    {getComboRank(hud.enemy.comboCount)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-col items-center">
            <div
              className="rounded-xs p-[1.5px]"
              style={{
                background: `linear-gradient(135deg, ${FIGHTER_POWER_COLORS[hud.enemy.id].core}, ${FIGHTER_POWER_COLORS[hud.enemy.id].glow})`,
                boxShadow: `0 0 12px ${hexToRgba(FIGHTER_POWER_COLORS[hud.enemy.id].glow, 0.55)}`,
              }}
            >
              <FighterPortrait id={hud.enemy.id} mirrored className="h-11 w-11 rounded-[1px] !border-0 sm:h-13 sm:w-13" />
            </div>
            <span className="font-display -mt-1.5 text-xs font-extrabold italic tracking-wide text-white [text-shadow:0_2px_0_#000,0_0_8px_#000] sm:text-sm">
              {enemyProfile.name}
            </span>
          </div>
        </div>
      </div>

      {/* Floating Arcade Callouts (REVERSAL, COUNTER, Damage) */}
      {hud.callouts.map((c) => (
        <div
          key={c.id}
          className="font-display pointer-events-none absolute font-extrabold italic drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
          style={{
            left: `${c.x}px`,
            top: `${c.y}px`,
            color: c.color,
            opacity: c.opacity,
            transform: `translate(-50%, -50%) scale(${c.scale})`,
            fontSize: '18px',
            textShadow: '0 2px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000',
          }}
        >
          {c.text}
        </div>
      ))}

      {/* Round / KO / 5s Victory Banner */}
      {hud.bannerText && !(hud.phase === 'matchOver' && hud.matchOverMenuReady) && hud.phase !== 'paused' && (
        <div
          className={`pointer-events-none absolute inset-x-0 flex flex-col items-center text-center ${
            hud.phase === 'matchOver' ? 'top-16 sm:top-20' : 'top-1/3 -translate-y-1/2'
          }`}
        >
          <div
            key={hud.bannerText}
            className="animate-banner-in border-y border-amber-400/50 bg-[#08090f]/82 px-8 py-2 shadow-2xl sm:px-12 sm:py-3"
          >
            <div className="font-display text-2xl font-extrabold italic tracking-[0.18em] text-zinc-50 sm:text-5xl">
              {hud.bannerText}
            </div>
            {hud.bannerSubtext && (
              <div className="mt-0.5 text-[11px] font-semibold tracking-[0.16em] text-amber-300 uppercase sm:text-sm">
                {hud.bannerSubtext}
              </div>
            )}
            {hud.phase === 'matchOver' && !hud.matchOverMenuReady && hud.matchOverCountdown > 0 && (
              <div className="mt-1 text-[10px] font-semibold tracking-[0.18em] text-zinc-300 uppercase">
                Rematch / Home in {hud.matchOverCountdown}s
              </div>
            )}
          </div>
        </div>
      )}

      {/* Compact Interactive Beam Fight Tap-Tap Button */}
      {beamClash && (
        <div className="pointer-events-auto absolute bottom-2.5 left-1/2 z-30 -translate-x-1/2 sm:bottom-4">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onCommand('beamTap');
            }}
            className="group flex min-w-[164px] touch-manipulation select-none flex-col items-center justify-center rounded-lg border-2 px-4 py-1.5 text-center transition-transform duration-75 active:scale-95 sm:min-w-[200px] sm:px-5 sm:py-2"
            style={{
              borderColor: localColors.core,
              background: `linear-gradient(180deg, ${hexToRgba(localColors.glow, 0.90)} 0%, ${hexToRgba(localColors.rim, 0.95)} 100%)`,
              boxShadow: `0 0 18px ${hexToRgba(localColors.glow, 0.65)}, inset 0 1px 0 rgba(255,255,255,0.4)`,
            }}
          >
            <div className="flex items-center gap-1.5 font-display text-sm font-extrabold italic tracking-[0.14em] text-white uppercase [text-shadow:0_2px_3px_rgba(0,0,0,0.85)] sm:text-base">
              <Zap className="h-4 w-4 fill-amber-200 text-amber-100 sm:h-4.5 sm:w-4.5" />
              <span>TAP! TAP!</span>
              <Zap className="h-4 w-4 fill-amber-200 text-amber-100 sm:h-4.5 sm:w-4.5" />
            </div>
            <div className="text-[9px] font-bold tracking-[0.12em] text-white/90 uppercase [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]">
              CLICK / SPACE
            </div>
          </button>
        </div>
      )}

      {/* Translucent Street-Fighter-Style Joystick & 5-Ability + P/K/F + Transformation Controls */}
      {!beamClash &&
        showTouchControls &&
        (hud.phase === 'fighting' || hud.phase === 'roundIntro') && (
          <VirtualControls
            playerId={localFighter.id}
            energy={localFighter.energy}
            revenge={localFighter.revenge}
            abilityCooldowns={localFighter.abilityCooldowns}
            isTransformed={localFighter.isTransformed}
            transformCooldown={localFighter.transformCooldown}
            finisherReady={false}
            isPortraitRotated={isPortraitRotated}
            onMove={onMove}
            onCommand={onCommand}
            onGuardChange={onGuardChange}
          />
        )}

      {/* Opponent Disconnected Notice (Online 1v1) */}
      {opponentLeftMsg && (
        <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-3">
          <div className="w-full max-w-sm rounded-xl border border-amber-400/40 bg-[#0b0d14] p-5 text-center shadow-2xl">
            <h2 className="font-display text-xl font-extrabold italic tracking-wider text-white uppercase">
              Opponent Left
            </h2>
            <p className="mt-1.5 text-xs text-zinc-300">{opponentLeftMsg}</p>
            <button
              type="button"
              onClick={onReturnTitle}
              className="mt-4 h-10 w-full rounded-lg bg-red-700 px-4 text-xs font-bold text-white uppercase hover:bg-red-600"
            >
              Return to Menu
            </button>
          </div>
        </div>
      )}

      {/* Pause Modal (compact for landscape mobile) */}
      {hud.phase === 'paused' && (
        <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-3">
          <div className="w-full max-w-xs rounded-xl border border-white/15 bg-[#0b0d14] p-4 text-center shadow-2xl sm:max-w-sm sm:p-6">
            <h2 className="font-display text-xl font-bold tracking-[0.16em] text-white uppercase sm:text-2xl">
              Paused
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              {playerProfile.name} vs {enemyProfile.name} · Round {hud.round}
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={onTogglePause}
                className="flex h-10 items-center justify-center gap-2 rounded-lg bg-red-700 text-sm font-semibold text-white transition-colors hover:bg-red-600"
              >
                <Play className="h-4 w-4" />
                <span>Resume Match</span>
              </button>
              {!isOnline && (
                <button
                  type="button"
                  onClick={onRematch}
                  className="flex h-10 items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#131622] text-sm font-medium text-zinc-200 transition-colors hover:border-white/30"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Restart Match</span>
                </button>
              )}
              <button
                type="button"
                onClick={onReturnTitle}
                className="h-9 rounded-lg text-xs font-medium text-zinc-400 transition-colors hover:text-white"
              >
                Return to Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Match Over Modal (appears after 5s cinematic victory showcase) */}
      {hud.phase === 'matchOver' && hud.matchOverMenuReady && !opponentLeftMsg && (
        <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-black/72 p-3">
          <div className="w-full max-w-sm rounded-xl border border-amber-500/35 bg-[#0b0d14] p-5 text-center shadow-2xl sm:max-w-md sm:p-6">
            <div className="text-xs font-semibold tracking-[0.2em] text-amber-400 uppercase">
              {hud.playerRounds} — {hud.enemyRounds}
            </div>
            <h2 className="font-display mt-1 text-2xl font-extrabold italic tracking-[0.18em] text-white uppercase sm:text-4xl">
              {didLocalWin ? 'VICTORY' : 'DEFEAT'}
            </h2>
            <p className="mt-1.5 text-xs text-zinc-300 sm:text-sm">
              {didLocalWin
                ? `${FIGHTER_ROSTER[localFighter.id].name} conquered ${remoteOpponentProfile.name} for the Brilyante of Encantadia.`
                : `${remoteOpponentProfile.name} claimed Encantadia. Rise and challenge again.`}
            </p>
            {typeof coinsEarned === 'number' && coinsEarned > 0 && (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-950/75 px-3.5 py-1 text-xs font-extrabold tracking-wider text-amber-200 uppercase shadow">
                <Coins className="h-4 w-4 text-amber-300" />
                <span>+{coinsEarned} COINS EARNED</span>
              </div>
            )}
            <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-lg border border-white/10 bg-[#131622] px-3 py-2">
              <div className="flex flex-col items-center">
                <span className="font-mono-num text-sm font-black text-amber-300 sm:text-base">
                  {localStats.maxCombo}
                </span>
                <span className="text-[9px] font-bold tracking-wider text-zinc-400 uppercase">
                  Max Combo
                </span>
              </div>
              <div className="flex flex-col items-center border-x border-white/10">
                <span className="font-mono-num text-sm font-black text-cyan-300 sm:text-base">
                  {localStats.parries}
                </span>
                <span className="text-[9px] font-bold tracking-wider text-zinc-400 uppercase">
                  Parries
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="font-mono-num text-sm font-black text-emerald-300 sm:text-base">
                  {localStats.abilitiesUsed}
                </span>
                <span className="text-[9px] font-bold tracking-wider text-zinc-400 uppercase">
                  Abilities
                </span>
              </div>
            </div>
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                disabled={isOnline && rematchRequested}
                onClick={onRematch}
                className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-red-600 disabled:bg-zinc-700 disabled:text-zinc-300 sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isOnline && rematchRequested ? 'Waiting Opponent...' : 'Fight Again'}</span>
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="h-10 flex-1 rounded-lg border border-white/15 bg-[#131622] px-4 text-xs font-medium text-zinc-200 transition-colors hover:border-white/30 sm:text-sm"
              >
                Home · Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
