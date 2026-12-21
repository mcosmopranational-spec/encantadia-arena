import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Flame, Shield, Sparkles, Swords, Wind, Zap } from 'lucide-react';
import {
  ARENA_CONFIGS,
  ArenaChoice,
  ELEMENT_OF_FIGHTER,
  FIGHTER_LIST,
  FIGHTER_POWER_COLORS,
  FIGHTER_ROSTER,
  FighterId,
  FighterProfile,
  hexToRgba,
} from '../game/types';
import { FighterPortrait } from './FighterPortrait';

interface AiOpponentRouletteProps {
  playerId: FighterId;
  targetEnemyId: FighterId;
  arenaChoice?: ArenaChoice;
  isManualChoice?: boolean;
  onComplete: (chosenEnemyId: FighterId) => void;
}

const REEL_LENGTH = 18;

export const AiOpponentRoulette: React.FC<AiOpponentRouletteProps> = ({
  playerId,
  targetEnemyId,
  arenaChoice = 'random',
  isManualChoice = false,
  onComplete,
}) => {
  const playerProfile = FIGHTER_ROSTER[playerId];
  const playerPalette = FIGHTER_POWER_COLORS[playerId];
  const targetProfile = FIGHTER_ROSTER[targetEnemyId];

  // Build deterministic-length reel ending on targetEnemyId at the last slot
  const reelFighters = useMemo<FighterProfile[]>(() => {
    const others = FIGHTER_LIST.filter((f) => f.id !== targetEnemyId && f.id !== playerId);
    const shuffled = [...others].sort(() => Math.random() - 0.5);
    const list: FighterProfile[] = [];
    for (let i = 0; i < REEL_LENGTH - 1; i++) {
      list.push(shuffled[i % shuffled.length] ?? targetProfile);
    }
    list.push(targetProfile);
    return list;
  }, [playerId, targetEnemyId, targetProfile]);

  const [stage, setStage] = useState<'spinning' | 'clash' | 'locked'>(
    isManualChoice ? 'clash' : 'spinning',
  );
  const [reelIndex, setReelIndex] = useState(isManualChoice ? REEL_LENGTH - 1 : 0);
  const [spinProgress, setSpinProgress] = useState(isManualChoice ? 1 : 0);
  const completedRef = useRef(false);

  useEffect(() => {
    completedRef.current = false;
    const start = performance.now();
    let rafId = 0;

    const spinDuration = isManualChoice ? 0 : 1850;
    const clashDuration = 340;
    const holdDuration = 1280;

    const tick = (now: number) => {
      const elapsed = now - start;

      if (elapsed < spinDuration) {
        const t = elapsed / spinDuration;
        // Fast start, suspenseful slowdown onto targetEnemyId
        const eased = 1 - Math.pow(1 - t, 3);
        const idx = Math.min(REEL_LENGTH - 1, Math.floor(eased * REEL_LENGTH));
        setSpinProgress(eased);
        setReelIndex(idx);
        setStage('spinning');
      } else if (elapsed < spinDuration + clashDuration) {
        setSpinProgress(1);
        setReelIndex(REEL_LENGTH - 1);
        setStage('clash');
      } else if (elapsed < spinDuration + clashDuration + holdDuration) {
        setSpinProgress(1);
        setReelIndex(REEL_LENGTH - 1);
        setStage('locked');
      } else {
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete(targetEnemyId);
        }
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isManualChoice, targetEnemyId, onComplete]);

  const activeEnemy = stage === 'spinning' ? (reelFighters[reelIndex] ?? targetProfile) : targetProfile;
  const activeEnemyPalette = FIGHTER_POWER_COLORS[activeEnemy.id];
  const arenaLabel =
    arenaChoice !== 'random' ? ARENA_CONFIGS[arenaChoice].name : 'Random Realm';

  const handleSkip = () => {
    if (!completedRef.current) {
      completedRef.current = true;
      onComplete(targetEnemyId);
    }
  };

  // Visible window of 7 fighters around reelIndex for the horizontal strip
  const windowOffsets = [-3, -2, -1, 0, 1, 2, 3];

  const playerPwr = playerProfile.specialDamage + playerProfile.abilities[4].damage;
  const enemyPwr = activeEnemy.specialDamage + activeEnemy.abilities[4].damage;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#04060d] p-3 select-none sm:p-5">
      {/* Split Elemental Atmospheric Backdrops */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-all duration-150"
        style={{
          background: `radial-gradient(circle at 18% 48%, ${hexToRgba(playerPalette.glow, stage === 'clash' ? 0.52 : 0.34)} 0%, rgba(5,8,18,0.92) 52%),
                       radial-gradient(circle at 82% 48%, ${hexToRgba(activeEnemyPalette.glow, stage === 'clash' ? 0.52 : 0.34)} 0%, rgba(5,8,18,0.92) 52%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/2 opacity-25"
        style={{
          background: `linear-gradient(125deg, ${hexToRgba(playerPalette.glow, 0.55)} 0%, transparent 62%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-25"
        style={{
          background: `linear-gradient(-125deg, ${hexToRgba(activeEnemyPalette.glow, 0.55)} 0%, transparent 62%)`,
        }}
      />

      {/* Diagonal Gold Rift Seam */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-15%] left-1/2 h-[130%] w-[2px] -translate-x-1/2 rotate-[12deg] transition-all duration-200"
        style={{
          background: `linear-gradient(180deg, transparent 0%, ${playerPalette.core} 28%, #fde68a 50%, ${activeEnemyPalette.core} 72%, transparent 100%)`,
          boxShadow: stage === 'clash'
            ? `0 0 36px 8px #fde68a, 0 0 70px 18px ${playerPalette.glow}`
            : `0 0 18px 2px ${hexToRgba('#fde68a', 0.65)}`,
        }}
      />

      {/* Clash Energy Flash Overlay */}
      {stage === 'clash' && (
        <div
          aria-hidden="true"
          className="animate-combo-flash pointer-events-none absolute inset-0 z-30 bg-white/30"
        />
      )}

      {/* TOP BAR: Match Header & Skip */}
      <header className="relative z-20 flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2 border border-[#e0b25b]/55 bg-[#060b1a]/88 px-3 py-1">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span className="font-display text-[10px] font-black tracking-[0.2em] text-amber-100 uppercase sm:text-xs">
            {stage === 'spinning'
              ? 'Summoning Challenger...'
              : isManualChoice
                ? 'Selected Matchup'
                : 'Challenger Locked'}
          </span>
          <span className="hidden h-3 w-[1px] bg-white/20 sm:inline-block" />
          <span className="hidden text-[9px] font-bold tracking-[0.16em] text-emerald-300 uppercase sm:inline">
            {arenaLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="flex h-8 items-center gap-1.5 border border-[#e0b25b]/60 bg-[#08122b]/90 px-3 text-[10px] font-black tracking-[0.16em] text-amber-100 uppercase shadow-lg transition-colors hover:border-amber-200 hover:bg-[#132652] active:scale-95"
        >
          <span>Skip</span>
          <FastForward className="h-3 w-3 text-amber-300" />
        </button>
      </header>

      {/* MAIN VS FACE-OFF STAGE */}
      <main className="relative z-20 my-2 flex min-h-0 flex-1 items-center justify-center gap-2 sm:gap-5">
        {/* LEFT: PLAYER CHAMPION CARD */}
        <FighterMatchCard
          fighter={playerProfile}
          side="left"
          badge="YOU"
          highlightColor={playerPalette.glow}
          coreColor={playerPalette.core}
          pwr={playerPwr}
          isLocked={stage !== 'spinning'}
        />

        {/* CENTER: VS CREST */}
        <div className="relative z-30 flex shrink-0 flex-col items-center justify-center px-1 sm:px-2">
          <div
            className={`relative flex h-14 w-14 items-center justify-center border-2 border-amber-200 bg-[#070b18]/95 shadow-[0_0_32px_rgba(251,191,36,0.55)] sm:h-20 sm:w-20 ${
              stage !== 'spinning' ? 'animate-vs-crest' : ''
            }`}
            style={{
              transform: 'rotate(45deg)',
              boxShadow:
                stage === 'clash'
                  ? `0 0 48px ${playerPalette.glow}, 0 0 48px ${activeEnemyPalette.glow}`
                  : '0 0 28px rgba(251,191,36,0.45)',
            }}
          >
            <div className="-rotate-45 text-center">
              <div className="font-elemental text-elemental-vortex text-xl leading-none font-black tracking-[0.06em] sm:text-3xl">
                VS
              </div>
              <Swords className="mx-auto mt-0.5 h-3 w-3 text-amber-200/90 sm:h-3.5 sm:w-3.5" />
            </div>
          </div>
        </div>

        {/* RIGHT: SPINNING / LOCKED OPPONENT CARD */}
        <FighterMatchCard
          fighter={activeEnemy}
          side="right"
          badge={stage === 'spinning' ? 'SCANNING' : 'OPPONENT'}
          highlightColor={activeEnemyPalette.glow}
          coreColor={activeEnemyPalette.core}
          pwr={enemyPwr}
          isLocked={stage !== 'spinning'}
          isSpinning={stage === 'spinning'}
        />
      </main>

      {/* BOTTOM: Roulette Portrait Strip OR Locked Comparison Footer */}
      <footer className="relative z-20 flex shrink-0 flex-col items-center gap-2">
        {!isManualChoice && (
          <div className="relative flex w-full max-w-2xl items-center justify-center gap-1.5 overflow-hidden border border-[#e0b25b]/45 bg-[#050914]/85 px-3 py-1.5">
            {/* Center Crosshair Frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0.5 left-1/2 z-10 w-[56px] -translate-x-1/2 border-2 border-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.55)] sm:w-[68px]"
            />

            {windowOffsets.map((offset) => {
              const targetIdx =
                (reelIndex + offset + reelFighters.length) % reelFighters.length;
              const f = reelFighters[targetIdx];
              const isCenter = offset === 0;
              const pal = FIGHTER_POWER_COLORS[f.id];

              return (
                <div
                  key={`${offset}-${f.id}`}
                  className={`relative h-10 w-10 shrink-0 overflow-hidden border transition-all duration-100 sm:h-12 sm:w-12 ${
                    isCenter
                      ? 'scale-110 border-amber-200 opacity-100'
                      : Math.abs(offset) === 1
                        ? 'scale-95 border-white/25 opacity-65'
                        : 'scale-85 border-white/10 opacity-30'
                  }`}
                  style={{
                    background: `radial-gradient(circle at 50% 35%, ${hexToRgba(pal.glow, isCenter ? 0.5 : 0.2)} 0%, #070c1c 80%)`,
                  }}
                >
                  <FighterPortrait id={f.id} mirrored className="h-full w-full object-cover object-top" />
                </div>
              );
            })}
          </div>
        )}

        {/* Progress / Ready Bar */}
        <div className="flex w-full max-w-2xl items-center justify-between gap-3 text-[10px] font-bold tracking-[0.16em] uppercase">
          <span className="truncate text-sky-200/90">
            {playerProfile.name} · {playerProfile.finisherName}
          </span>
          <div className="h-1 flex-1 overflow-hidden bg-white/15">
            <div
              className="h-full transition-all duration-75"
              style={{
                width: `${Math.round(spinProgress * 100)}%`,
                background: `linear-gradient(90deg, ${playerPalette.glow}, #fde68a, ${activeEnemyPalette.glow})`,
              }}
            />
          </div>
          <span className="truncate text-rose-200/90">
            {activeEnemy.name} · {ELEMENT_OF_FIGHTER[activeEnemy.id]}
          </span>
        </div>
      </footer>
    </div>
  );
};

interface FighterMatchCardProps {
  fighter: FighterProfile;
  side: 'left' | 'right';
  badge: string;
  highlightColor: string;
  coreColor: string;
  pwr: number;
  isLocked: boolean;
  isSpinning?: boolean;
}

const FighterMatchCard: React.FC<FighterMatchCardProps> = ({
  fighter,
  side,
  badge,
  highlightColor,
  coreColor,
  pwr,
  isLocked,
  isSpinning = false,
}) => {
  const isLeft = side === 'left';
  return (
    <div
      className={`relative flex h-full max-h-[360px] min-w-0 flex-1 max-w-[380px] flex-col overflow-hidden border-2 bg-[#060b18]/88 shadow-2xl transition-all duration-150 ${
        isLocked ? (isLeft ? 'animate-vs-left' : 'animate-vs-right') : ''
      }`}
      style={{
        borderColor: isSpinning ? hexToRgba(highlightColor, 0.55) : coreColor,
        boxShadow: isSpinning
          ? `0 12px 36px rgba(0,0,0,0.72)`
          : `0 0 32px ${hexToRgba(highlightColor, 0.48)}, 0 14px 40px rgba(0,0,0,0.8)`,
        clipPath: isLeft
          ? 'polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 0 100%)'
          : 'polygon(18px 0, 100% 0, 100% 100%, 0 100%, 0 18px)',
      }}
    >
      {/* Background radial elemental aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 38%, ${hexToRgba(highlightColor, isSpinning ? 0.34 : 0.48)} 0%, transparent 72%)`,
        }}
      />

      {/* Shimmer sweep when locked */}
      {isLocked && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-vs-shimmer"
        />
      )}

      {/* Portrait Frame */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-2 sm:p-3">
        <FighterPortrait
          id={fighter.id}
          mirrored={!isLeft}
          className={`h-full w-full max-w-[260px] object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.9)] transition-transform duration-150 ${
            isSpinning ? 'scale-[0.96] opacity-90' : 'scale-100 opacity-100'
          }`}
        />

        {/* Corner Role Badge */}
        <span
          className={`absolute top-2 px-2 py-0.5 text-[8px] font-black tracking-[0.2em] uppercase shadow sm:text-[9px] ${
            isLeft ? 'left-2 bg-amber-300 text-[#081020]' : 'right-2 bg-rose-500 text-white'
          }`}
        >
          {badge}
        </span>
      </div>

      {/* Bottom Name & Stats Plate */}
      <div
        className={`relative z-10 border-t border-white/15 bg-gradient-to-t from-[#03050c] via-[#060c1d]/96 to-[#060c1d]/82 px-3 py-2 sm:px-4 sm:py-2.5 ${
          isLeft ? 'text-left' : 'text-right'
        }`}
      >
        <div
          className={`text-[8px] font-black tracking-[0.18em] uppercase sm:text-[9px] ${
            isLeft ? 'text-amber-300' : 'text-rose-300'
          }`}
        >
          {fighter.faction}
        </div>
        <h3 className="font-elemental text-elemental-vortex truncate text-base leading-tight font-black tracking-[0.1em] uppercase sm:text-2xl">
          {fighter.name}
        </h3>
        <div className="truncate text-[9px] font-medium text-sky-100/80 sm:text-[10px]">
          {fighter.title}
        </div>

        {/* Stat Strip */}
        <div
          className={`mt-1.5 flex items-center gap-2.5 border-t border-white/10 pt-1.5 text-[9px] font-bold sm:text-[10px] ${
            isLeft ? 'justify-start' : 'justify-end'
          }`}
        >
          <span className="inline-flex items-center gap-1 text-emerald-200">
            <Shield className="h-3 w-3 text-emerald-400" />
            <span className="font-mono-num">{fighter.maxHp}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-amber-200">
            <Flame className="h-3 w-3 text-orange-400" />
            <span className="font-mono-num">{pwr}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-sky-200">
            <Wind className="h-3 w-3 text-sky-400" />
            <span className="font-mono-num">{fighter.moveSpeed.toFixed(1)}</span>
          </span>
          <span className="hidden items-center gap-1 text-purple-200 sm:inline-flex">
            <Zap className="h-3 w-3 text-purple-400" />
            <span className="font-mono-num">{Math.round(fighter.attackSpeed * 100)}</span>
          </span>
        </div>
      </div>
    </div>
  );
};
