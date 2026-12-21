import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Flame,
  Lock,
  MapPin,
  RotateCw,
  Shield,
  Shuffle,
  Skull,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { formatCoins, formatFullCoins, isFighterUnlocked, PlayerProgression } from '../game/progression';
import {
  AbilitySpec,
  ARENA_CONFIGS,
  ARENA_LIST,
  ArenaChoice,
  ArenaConfig,
  Difficulty,
  ELEMENT_OF_FIGHTER,
  ElementKind,
  FIGHTER_LIST,
  FIGHTER_POWER_COLORS,
  FIGHTER_ROSTER,
  FighterId,
  FighterProfile,
  hexToRgba,
} from '../game/types';
import { FighterPortrait } from './FighterPortrait';

export type DrawerTab = 'story' | 'skills' | 'arena' | 'enemy';

interface ScreenshotCharacterPickerProps {
  selectedId: FighterId;
  progression: PlayerProgression;
  muted: boolean;
  showMatchSettings?: boolean;
  arenaChoice?: ArenaChoice;
  difficulty?: Difficulty;
  enemyChoice?: FighterId | 'random';
  defaultOpenDrawer?: 'types' | 'slots' | DrawerTab | null;
  isPortraitRotated?: boolean;
  showPlayButton?: boolean;
  onSelectFighter: (id: FighterId) => void;
  onSelectEnemy?: (choice: FighterId | 'random') => void;
  onUnlockFighter: (id: FighterId) => boolean;
  onSelectArena?: (choice: ArenaChoice) => void;
  onSelectDifficulty?: (d: Difficulty) => void;
  onRotateShowcase?: (deltaYaw: number) => void;
  onToggleMute: () => void;
  onOpenCode?: () => void;
  onBack: () => void;
  onPlay?: () => void;
}

type FilterBucket = 'all' | 'fire' | 'water' | 'earth' | 'air' | 'ice' | 'astral' | 'shadow';

const ELEMENT_FILTERS: { id: FilterBucket; label: string; accent: string }[] = [
  { id: 'all', label: 'All', accent: '#f5c469' },
  { id: 'fire', label: 'Fire', accent: '#f97316' },
  { id: 'water', label: 'Water', accent: '#38bdf8' },
  { id: 'earth', label: 'Earth', accent: '#4ade80' },
  { id: 'air', label: 'Air', accent: '#93c5fd' },
  { id: 'ice', label: 'Ice', accent: '#67e8f9' },
  { id: 'astral', label: 'Astral', accent: '#e879f9' },
  { id: 'shadow', label: 'Shadow', accent: '#a78bfa' },
];

function matchesFilter(element: ElementKind, filter: FilterBucket): boolean {
  if (filter === 'all') return true;
  if (filter === 'astral') return element === 'prism' || element === 'lunar' || element === 'divine';
  if (filter === 'shadow') return element === 'dark' || element === 'poison';
  return element === filter;
}

const ELEMENT_META: Record<ElementKind, { label: string; color: string }> = {
  fire: { label: 'Fire', color: '#fb923c' },
  water: { label: 'Water', color: '#38bdf8' },
  earth: { label: 'Earth', color: '#4ade80' },
  air: { label: 'Air', color: '#93c5fd' },
  ice: { label: 'Frost', color: '#67e8f9' },
  prism: { label: 'Prism', color: '#fde047' },
  lunar: { label: 'Lunar', color: '#c084fc' },
  divine: { label: 'Divine', color: '#facc15' },
  dark: { label: 'Shadow', color: '#a855f7' },
  poison: { label: 'Venom', color: '#c084fc' },
};

const DIFFICULTY_META: { id: Difficulty; label: string; desc: string; color: string }[] = [
  { id: 'acolyte', label: 'Acolyte', desc: 'Balanced AI', color: '#38bdf8' },
  { id: 'warlord', label: 'Warlord', desc: 'Aggressive', color: '#f59e0b' },
  { id: 'abyssal', label: 'Abyssal', desc: 'Master AI', color: '#ef4444' },
];

function normalizeDrawer(input?: 'types' | 'slots' | DrawerTab | null): DrawerTab | null {
  if (input === 'types') return 'story';
  if (input === 'slots') return 'skills';
  return input ?? null;
}

function getKindBadge(kind: AbilitySpec['kind']): string {
  switch (kind) {
    case 'strike':
      return 'STRIKE';
    case 'wave':
      return 'SHOT';
    case 'beam':
      return 'BEAM';
    case 'outburst':
      return 'BURST';
    case 'ultimate':
      return 'ULT';
  }
}

export const ScreenshotCharacterPicker: React.FC<ScreenshotCharacterPickerProps> = ({
  selectedId,
  progression,
  muted,
  showMatchSettings = false,
  arenaChoice = 'lireo',
  difficulty = 'warlord',
  enemyChoice = 'random',
  defaultOpenDrawer = null,
  isPortraitRotated = false,
  showPlayButton = true,
  onSelectFighter,
  onSelectEnemy,
  onUnlockFighter,
  onSelectArena,
  onSelectDifficulty,
  onRotateShowcase,
  onToggleMute,
  onOpenCode,
  onBack,
  onPlay,
}) => {
  const [drawer, setDrawer] = useState<DrawerTab | null>(() => normalizeDrawer(defaultOpenDrawer));
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const [elementFilter, setElementFilter] = useState<FilterBucket>('all');
  const [enemyFilter, setEnemyFilter] = useState<FilterBucket>('all');

  const rotateDragRef = useRef<number | null>(null);
  const rowScrollRef = useRef<HTMLDivElement | null>(null);
  const rowDragRef = useRef<{ lastAxis: number; moved: boolean } | null>(null);
  const suppressRowClickRef = useRef<boolean>(false);
  const cardRefs = useRef<Partial<Record<FighterId, HTMLButtonElement | null>>>({});

  const profile: FighterProfile = FIGHTER_ROSTER[selectedId];
  const palette = FIGHTER_POWER_COLORS[selectedId];
  const element = ELEMENT_OF_FIGHTER[selectedId];
  const elMeta = ELEMENT_META[element];
  const isUnlocked = isFighterUnlocked(progression, selectedId);
  const canAfford = progression.coins >= profile.coinCost;

  const chosenEnemyProfile = enemyChoice !== 'random' ? FIGHTER_ROSTER[enemyChoice] : null;
  const activeArenaObj: ArenaConfig | null =
    arenaChoice !== 'random' ? ARENA_CONFIGS[arenaChoice] : null;

  const filteredFighters = useMemo(() => {
    return FIGHTER_LIST.filter((f) => matchesFilter(ELEMENT_OF_FIGHTER[f.id], elementFilter));
  }, [elementFilter]);

  const filteredEnemies = useMemo(() => {
    return FIGHTER_LIST.filter(
      (f) => f.id !== selectedId && matchesFilter(ELEMENT_OF_FIGHTER[f.id], enemyFilter),
    );
  }, [enemyFilter, selectedId]);

  const statBounds = useMemo(() => {
    const speeds = FIGHTER_LIST.map((f) => f.moveSpeed);
    const dmg = FIGHTER_LIST.map((f) => f.specialDamage + f.abilities[4].damage);
    const atk = FIGHTER_LIST.map((f) => f.attackSpeed);
    const reach = FIGHTER_LIST.map((f) => f.reach);
    return {
      minSpd: Math.min(...speeds) - 0.35,
      maxSpd: Math.max(...speeds),
      minDmg: Math.min(...dmg) - 6,
      maxDmg: Math.max(...dmg),
      minAtk: Math.min(...atk) - 0.12,
      maxAtk: Math.max(...atk),
      minReach: Math.min(...reach) - 0.25,
      maxReach: Math.max(...reach),
    };
  }, []);

  const spdPct = Math.max(
    18,
    Math.min(100, Math.round(((profile.moveSpeed - statBounds.minSpd) / (statBounds.maxSpd - statBounds.minSpd)) * 100)),
  );
  const pwrTotal = profile.specialDamage + profile.abilities[4].damage;
  const pwrPct = Math.max(
    20,
    Math.min(100, Math.round(((pwrTotal - statBounds.minDmg) / (statBounds.maxDmg - statBounds.minDmg)) * 100)),
  );
  const atkPct = Math.max(
    20,
    Math.min(100, Math.round(((profile.attackSpeed - statBounds.minAtk) / (statBounds.maxAtk - statBounds.minAtk)) * 100)),
  );
  const reachPct = Math.max(
    20,
    Math.min(100, Math.round(((profile.reach - statBounds.minReach) / (statBounds.maxReach - statBounds.minReach)) * 100)),
  );

  // Keep selected card centered inside the single-row carousel when changed
  useEffect(() => {
    const el = cardRefs.current[selectedId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedId, elementFilter]);

  const handleCardClick = (id: FighterId) => {
    setNotice(null);
    onSelectFighter(id);
    if (enemyChoice === id && onSelectEnemy) {
      onSelectEnemy('random');
    }
  };

  const handlePriceClick = () => {
    if (isUnlocked) return;
    if (!canAfford) {
      setNotice({
        text: `Need ${formatFullCoins(profile.coinCost - progression.coins)} more Coins to unlock ${profile.name}.`,
        ok: false,
      });
      return;
    }
    const bought = onUnlockFighter(selectedId);
    if (bought) {
      setNotice({
        text: showPlayButton
          ? `${profile.name} unlocked! Ready for battle.`
          : `${profile.name} unlocked! View their lore & skills.`,
        ok: true,
      });
    }
  };

  const readHorizontalCoord = (e: React.PointerEvent<HTMLDivElement>) =>
    isPortraitRotated ? e.clientY : e.clientX;

  const scrollRowBy = (delta: number) => {
    rowScrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between overflow-hidden">
      {/* Subtle top & bottom vignettes ONLY — center hero stays crystal clear and bright */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#040711]/80 via-[#040711]/35 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#03060f]/95 via-[#040814]/72 to-transparent"
      />

      {/* TOP BAR: Compact corners so the CENTER 3D character face is NEVER blocked */}
      <header className="relative z-20 flex shrink-0 items-start justify-between gap-2 p-2 sm:p-3">
        {/* Top-Left: Back + Selected Character Nameplate */}
        <div className="flex min-w-0 items-start gap-2">
          <button
            type="button"
            onClick={onBack}
            className="pointer-events-auto group flex h-8 shrink-0 items-center gap-1 border border-[#e0b25b]/75 bg-[#070d1f]/88 px-2.5 text-[10px] font-black tracking-[0.14em] text-amber-100 uppercase shadow-lg transition-all hover:border-amber-200 hover:bg-[#112046] active:scale-95 sm:h-9 sm:px-3"
            style={{ clipPath: 'polygon(0 0, calc(100% - 7px) 0, 100% 7px, 100% 100%, 0 100%)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5 text-amber-300 transition-transform group-hover:-translate-x-0.5" />
            <span className="hidden sm:inline">Back</span>
          </button>

          {/* Compact Champion Identity Header */}
          <div
            className="relative min-w-0 border bg-[#060b1b]/82 px-2.5 py-1 shadow-xl sm:px-3.5 sm:py-1.5"
            style={{
              borderColor: hexToRgba(palette.glow, 0.7),
              clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%)',
            }}
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1"
              style={{ background: `linear-gradient(180deg, ${palette.core}, ${palette.glow})` }}
            />
            <div className="flex items-center gap-1.5 pl-1">
              <span className="font-mono-num text-[8px] font-bold tracking-[0.14em] text-amber-300 sm:text-[9px]">
                #{profile.code}
              </span>
              <span
                className="text-[8px] font-black tracking-[0.16em] uppercase sm:text-[9px]"
                style={{ color: elMeta.color }}
              >
                {elMeta.label}
              </span>
              <span className="hidden text-zinc-500 sm:inline">·</span>
              <span className="hidden truncate text-[9px] font-semibold text-zinc-300 uppercase sm:inline">
                {profile.faction}
              </span>
            </div>
            <h1 className="font-elemental text-elemental-vortex truncate pl-1 text-sm leading-tight font-black tracking-[0.12em] uppercase sm:text-xl">
              {profile.name}
            </h1>
            <p className="hidden truncate pl-1 text-[10px] font-medium text-sky-100/80 sm:block">
              {profile.title} · {profile.weapon}
            </p>
          </div>
        </div>

        {/* Top-Right: Coins + Audio + Drawer Buttons */}
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenCode}
              disabled={!onOpenCode}
              className="pointer-events-auto flex h-8 items-center gap-1 border border-[#e0b25b]/70 bg-[#070f24]/90 px-2.5 text-[11px] font-extrabold text-amber-200 shadow-lg transition-colors hover:border-amber-200 disabled:cursor-default sm:h-9 sm:px-3 sm:text-xs"
            >
              <Coins className="h-3.5 w-3.5 text-amber-300" />
              <span className="font-mono-num text-white">{formatCoins(progression.coins)}</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="pointer-events-auto flex h-8 w-8 items-center justify-center border border-[#e0b25b]/60 bg-[#070f24]/90 text-amber-100 shadow-lg transition-colors hover:border-amber-200 sm:h-9 sm:w-9"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? <VolumeX className="h-4 w-4 text-orange-300" /> : <Volume2 className="h-4 w-4 text-sky-300" />}
            </button>
          </div>

          {/* Sleek Side Tab Chips */}
          <div className="pointer-events-auto flex items-center gap-1">
            <TabChip
              active={drawer === 'story'}
              label="Lore"
              icon={<BookOpen className="h-3 w-3" />}
              accent="#f5c469"
              onClick={() => setDrawer((d) => (d === 'story' ? null : 'story'))}
            />
            <TabChip
              active={drawer === 'skills'}
              label="Skills"
              icon={<Sparkles className="h-3 w-3" />}
              accent={palette.glow}
              onClick={() => setDrawer((d) => (d === 'skills' ? null : 'skills'))}
            />
            {showMatchSettings && onSelectArena && onSelectDifficulty && (
              <TabChip
                active={drawer === 'arena'}
                label="Arena"
                icon={<MapPin className="h-3 w-3" />}
                accent={activeArenaObj?.accentHex ?? '#34d399'}
                onClick={() => setDrawer((d) => (d === 'arena' ? null : 'arena'))}
              />
            )}
            {showMatchSettings && onSelectEnemy && (
              <TabChip
                active={drawer === 'enemy'}
                label="Enemy"
                icon={<Skull className="h-3 w-3" />}
                accent="#fb7185"
                onClick={() => setDrawer((d) => (d === 'enemy' ? null : 'enemy'))}
              />
            )}
          </div>
        </div>
      </header>

      {/* MIDDLE OPEN 3D SHOWCASE STAGE */}
      <div className="relative flex min-h-0 flex-1 items-center">
        {/* Transparent Drag-to-Rotate Surface covering the entire center 3D character */}
        <div
          className="pointer-events-auto absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            rotateDragRef.current = readHorizontalCoord(e);
          }}
          onPointerMove={(e) => {
            if (rotateDragRef.current === null) return;
            const pos = readHorizontalCoord(e);
            const delta = pos - rotateDragRef.current;
            rotateDragRef.current = pos;
            onRotateShowcase?.(delta * 0.015);
          }}
          onPointerUp={(e) => {
            rotateDragRef.current = null;
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }}
          onPointerCancel={() => {
            rotateDragRef.current = null;
          }}
        />

        {/* Compact Floating Stat Strip tucked cleanly on far LEFT edge (keeps center face 100% open) */}
        <aside className="pointer-events-none relative z-10 ml-2 hidden w-[132px] shrink-0 flex-col gap-2 border border-[#e0b25b]/40 bg-[#050a18]/78 p-2.5 md:flex">
          <div className="flex items-center justify-between border-b border-white/10 pb-1 text-[9px] font-black tracking-[0.16em] text-amber-200 uppercase">
            <span>Stats</span>
            <span className="font-mono-num text-emerald-300">{profile.maxHp} HP</span>
          </div>
          <StatRow label="PWR" value={`${pwrTotal}`} pct={pwrPct} color={palette.glow} icon={<Flame className="h-2.5 w-2.5" />} />
          <StatRow label="SPD" value={profile.moveSpeed.toFixed(1)} pct={spdPct} color="#38bdf8" icon={<Wind className="h-2.5 w-2.5" />} />
          <StatRow label="ATK" value={`${Math.round(profile.attackSpeed * 100)}`} pct={atkPct} color="#facc15" icon={<Zap className="h-2.5 w-2.5" />} />
          <StatRow label="RNG" value={profile.reach.toFixed(1)} pct={reachPct} color="#c084fc" icon={<Swords className="h-2.5 w-2.5" />} />
          <div className="mt-0.5 flex items-center gap-1 border-t border-white/10 pt-1.5 text-[8px] font-semibold tracking-wider text-zinc-400 uppercase">
            <RotateCw className="h-2.5 w-2.5 text-amber-300" />
            <span>Drag hero</span>
          </div>
        </aside>

        {/* Purchase Feedback Banner (tucked high-center below header when triggered) */}
        {notice && (
          <div
            className={`pointer-events-auto absolute top-1 left-1/2 z-30 -translate-x-1/2 border px-3 py-1 text-center text-[11px] font-bold shadow-xl ${
              notice.ok
                ? 'border-emerald-400/75 bg-emerald-950/92 text-emerald-100'
                : 'border-amber-400/75 bg-amber-950/92 text-amber-100'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* RIGHT-SIDE FLOATING DRAWERS (never cover the centered character face!) */}
        {drawer !== null && (
          <aside className="pointer-events-auto absolute top-1 right-2 bottom-2 z-30 flex w-[268px] max-w-[82vw] flex-col overflow-hidden border border-[#e0b25b]/60 bg-[#050a18]/92 shadow-2xl sm:right-3 sm:w-[320px]">
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-2.5 py-1.5">
              <span className="font-display text-[10px] font-black tracking-[0.18em] text-amber-200 uppercase">
                {drawer === 'story'
                  ? 'Champion Lore'
                  : drawer === 'skills'
                    ? `5 Skills · ${palette.label}`
                    : drawer === 'arena'
                      ? 'Arena & Difficulty'
                      : 'Choose Enemy'}
              </span>
              <button
                type="button"
                onClick={() => setDrawer(null)}
                aria-label="Close panel"
                className="flex h-5 w-5 items-center justify-center border border-white/15 bg-white/5 text-zinc-300 hover:border-amber-200 hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </div>

            {drawer === 'story' && (
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y p-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-zinc-200">
                  <span className="inline-flex items-center gap-1">
                    <Shield className="h-3 w-3 text-emerald-300" />
                    <strong className="text-emerald-200">HP</strong>{' '}
                    <span className="font-mono-num">{profile.maxHp}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Crown className="h-3 w-3 text-amber-300" />
                    {profile.finisherName}
                  </span>
                </div>
                <div className="mt-1.5 text-[10px] font-bold" style={{ color: palette.glow }}>
                  Special: {profile.specialName}
                </div>
                <p className="mt-2 border-t border-white/10 pt-2 text-[11px] leading-relaxed text-zinc-100">
                  {profile.story}
                </p>
              </div>
            )}

            {drawer === 'skills' && (
              <div className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain touch-pan-y p-2">
                {profile.abilities.map((ab: AbilitySpec) => (
                  <div
                    key={ab.slot}
                    className="flex items-start justify-between gap-2 border px-2 py-1.5"
                    style={{
                      borderColor: hexToRgba(palette.glow, ab.kind === 'ultimate' ? 0.72 : 0.28),
                      background: `linear-gradient(120deg, ${hexToRgba(palette.glow, ab.kind === 'ultimate' ? 0.22 : 0.1)} 0%, rgba(8,14,28,0.95) 100%)`,
                    }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-white sm:text-[11px]">
                        <span
                          className="font-mono-num flex h-4 w-4 shrink-0 items-center justify-center text-[9px] font-black text-[#060b16]"
                          style={{ backgroundColor: palette.glow }}
                        >
                          {ab.slot}
                        </span>
                        <span className="truncate">{ab.name}</span>
                        <span className="border border-white/15 bg-black/40 px-1 text-[7px] font-bold tracking-wider text-zinc-300 uppercase">
                          {getKindBadge(ab.kind)}
                        </span>
                      </div>
                      {ab.summary && (
                        <p className="mt-0.5 text-[9.5px] leading-snug text-zinc-300">{ab.summary}</p>
                      )}
                    </div>
                    <div className="font-mono-num shrink-0 text-right leading-tight">
                      <div className="text-[10px] font-extrabold" style={{ color: palette.core }}>
                        {ab.damage}
                      </div>
                      <div className="text-[8px] font-bold text-amber-200/80">
                        {ab.cooldown}s
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {drawer === 'arena' && showMatchSettings && onSelectArena && onSelectDifficulty && (
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y p-2.5">
                {activeArenaObj && (
                  <div className="mb-1.5 text-[9px] font-semibold text-emerald-300">
                    Weather: {activeArenaObj.weather}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-1">
                  {ARENA_LIST.map((ar: ArenaConfig) => {
                    const active = arenaChoice === ar.id;
                    return (
                      <button
                        key={ar.id}
                        type="button"
                        onClick={() => onSelectArena(ar.id)}
                        className={`border px-2 py-1.5 text-left transition-all ${
                          active ? 'bg-[#10244d] text-white' : 'border-white/12 bg-[#0a1226]/90 text-zinc-300 hover:border-white/35'
                        }`}
                        style={active ? { borderColor: ar.accentHex } : undefined}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-[10px] font-bold">{ar.name}</span>
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: ar.accentHex }} />
                        </div>
                        <div className="truncate text-[8px] text-zinc-400">{ar.subtitle}</div>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => onSelectArena('random')}
                    className={`flex items-center justify-center gap-1 border px-2 py-1.5 text-[10px] font-bold ${
                      arenaChoice === 'random'
                        ? 'border-amber-300 bg-[#182c59] text-amber-100'
                        : 'border-white/12 bg-[#0a1226]/90 text-zinc-300 hover:border-white/35'
                    }`}
                  >
                    <Shuffle className="h-3 w-3 text-amber-300" />
                    <span>Random</span>
                  </button>
                </div>

                <div className="mt-2.5 border-t border-white/10 pt-2">
                  <span className="mb-1 block text-[9px] font-black tracking-[0.16em] text-amber-300 uppercase">
                    AI Difficulty
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {DIFFICULTY_META.map((dm) => {
                      const active = difficulty === dm.id;
                      return (
                        <button
                          key={dm.id}
                          type="button"
                          onClick={() => onSelectDifficulty(dm.id)}
                          className={`border px-1 py-1 text-center ${
                            active ? 'bg-[#122652] text-white' : 'border-white/12 bg-[#0a1226]/90 text-zinc-300 hover:border-white/35'
                          }`}
                          style={active ? { borderColor: dm.color } : undefined}
                        >
                          <div className="text-[9px] font-extrabold uppercase" style={active ? { color: dm.color } : undefined}>
                            {dm.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {drawer === 'enemy' && showMatchSettings && onSelectEnemy && (
              <div className="flex min-h-0 flex-1 flex-col p-2">
                <div className="mb-1.5 flex shrink-0 items-center justify-between gap-1">
                  <span className="text-[9px] font-bold text-rose-200 uppercase">
                    {chosenEnemyProfile ? `VS ${chosenEnemyProfile.name}` : 'Random Spin'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectEnemy('random')}
                    className={`flex items-center gap-1 border px-2 py-0.5 text-[8px] font-black tracking-wider uppercase ${
                      enemyChoice === 'random'
                        ? 'border-amber-200 bg-amber-500/25 text-amber-100'
                        : 'border-white/15 bg-[#120d21] text-zinc-300 hover:border-amber-300/60'
                    }`}
                  >
                    <Shuffle className="h-2.5 w-2.5 text-amber-300" />
                    <span>Random</span>
                  </button>
                </div>

                <div className="mb-1.5 flex shrink-0 items-center gap-1 overflow-x-auto touch-pan-x pb-0.5 [&::-webkit-scrollbar]:hidden">
                  {ELEMENT_FILTERS.map((ef) => (
                    <button
                      key={ef.id}
                      type="button"
                      onClick={() => setEnemyFilter(ef.id)}
                      className={`shrink-0 border px-1.5 py-[1px] text-[8px] font-bold uppercase ${
                        enemyFilter === ef.id
                          ? 'border-rose-300 bg-rose-500/25 text-white'
                          : 'border-white/10 bg-[#120d21] text-zinc-400'
                      }`}
                    >
                      {ef.label}
                    </button>
                  ))}
                </div>

                <div className="grid min-h-0 flex-1 grid-cols-3 auto-rows-[74px] gap-1 overflow-y-auto overscroll-contain touch-pan-y pr-1 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-rose-400/70">
                  {filteredEnemies.map((ef) => {
                    const isSelectedEnemy = enemyChoice === ef.id;
                    return (
                      <button
                        key={ef.id}
                        type="button"
                        onClick={() => onSelectEnemy(ef.id)}
                        className={`relative flex flex-col overflow-hidden border transition-all ${
                          isSelectedEnemy
                            ? 'border-rose-300 ring-1 ring-rose-300'
                            : 'border-white/15 hover:border-rose-300/70'
                        }`}
                      >
                        <div className="min-h-0 w-full flex-1 bg-[#080d1d]">
                          <FighterPortrait id={ef.id} mirrored className="h-full w-full !border-0" />
                        </div>
                        <div className="shrink-0 bg-[#050812] px-1 py-0.5 text-center">
                          <span className="font-display block truncate text-[8px] leading-none font-black text-white uppercase">
                            {ef.name}
                          </span>
                        </div>
                        {isSelectedEnemy && (
                          <span className="absolute top-0.5 right-0.5 flex h-3.5 w-3.5 items-center justify-center bg-rose-500 text-white">
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* BOTTOM DOCK: Filter + Play CTA row, above ONE Single-Row Horizontal Character Slider */}
      <footer className="pointer-events-auto relative z-20 shrink-0 px-2 pb-2 sm:px-3 sm:pb-3">
        {/* Control Strip above the slider */}
        <div className="mb-1.5 flex items-center justify-between gap-2">
          {/* Elemental Filter Tabs (scroll horizontally if narrow) */}
          <div className="flex min-w-0 items-center gap-1 overflow-x-auto touch-pan-x [&::-webkit-scrollbar]:hidden">
            {ELEMENT_FILTERS.map((ef) => {
              const active = elementFilter === ef.id;
              return (
                <button
                  key={ef.id}
                  type="button"
                  onClick={() => setElementFilter(ef.id)}
                  className={`flex h-6 shrink-0 items-center gap-1 border px-2 text-[9px] font-bold tracking-[0.08em] uppercase transition-all sm:h-7 ${
                    active
                      ? 'bg-[#12244c]/95 text-white shadow'
                      : 'border-white/15 bg-[#060c1d]/82 text-zinc-300 hover:border-white/35 hover:text-white'
                  }`}
                  style={
                    active
                      ? { borderColor: ef.accent, boxShadow: `0 0 10px ${hexToRgba(ef.accent, 0.35)}` }
                      : undefined
                  }
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: ef.accent }} />
                  <span>{ef.label}</span>
                </button>
              );
            })}
          </div>

          {/* Right Action Button: PLAY / FIGHT <ENEMY> or UNLOCK */}
          <div className="flex shrink-0 items-center gap-1.5">
            {showMatchSettings && onSelectEnemy && (
              <button
                type="button"
                onClick={() => setDrawer((d) => (d === 'enemy' ? null : 'enemy'))}
                className="hidden h-7 items-center gap-1.5 border border-rose-400/55 bg-[#12081b]/90 px-2 text-[9px] font-black tracking-wider text-rose-200 uppercase hover:border-rose-300 sm:flex sm:h-8"
              >
                {chosenEnemyProfile ? (
                  <>
                    <FighterPortrait id={chosenEnemyProfile.id} mirrored className="h-5 w-5 !border-0" />
                    <span>VS {chosenEnemyProfile.name}</span>
                  </>
                ) : (
                  <>
                    <Shuffle className="h-3 w-3 text-amber-300" />
                    <span>VS Random</span>
                  </>
                )}
              </button>
            )}

            {isUnlocked ? (
              showPlayButton ? (
                <button
                  type="button"
                  onClick={onPlay}
                  className="group flex h-8 items-center gap-1.5 border-2 border-amber-200 bg-gradient-to-r from-[#8f4c12] via-[#c77f20] to-[#1d4ed8] px-4 text-[10px] font-black tracking-[0.16em] text-white uppercase shadow-[0_0_20px_rgba(251,191,36,0.42)] transition-all hover:brightness-110 active:scale-95 sm:h-9 sm:px-7 sm:text-xs"
                  style={{ clipPath: 'polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%)' }}
                >
                  <Swords className="h-3.5 w-3.5 text-amber-200 sm:h-4 sm:w-4" />
                  <span className="font-display whitespace-nowrap">
                    {chosenEnemyProfile ? `Fight ${chosenEnemyProfile.name}` : 'Play'}
                  </span>
                </button>
              ) : (
                <div className="flex h-7 items-center gap-1 border border-emerald-400/60 bg-emerald-950/90 px-3 text-[9px] font-black tracking-[0.14em] text-emerald-200 uppercase sm:h-8">
                  <Check className="h-3 w-3 text-emerald-300" />
                  <span>Owned</span>
                </div>
              )
            ) : (
              <button
                type="button"
                onClick={handlePriceClick}
                className={`flex h-8 items-center gap-1.5 border-2 px-3.5 text-[10px] font-black tracking-[0.12em] uppercase shadow-xl transition-all active:scale-95 sm:h-9 sm:px-5 sm:text-xs ${
                  canAfford
                    ? 'border-emerald-200 bg-gradient-to-r from-emerald-700 to-teal-600 text-white hover:brightness-110'
                    : 'border-amber-300/65 bg-gradient-to-r from-[#282019] to-[#1a1f32] text-amber-200 hover:border-amber-200'
                }`}
                style={{ clipPath: 'polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)' }}
              >
                <Coins className="h-3.5 w-3.5 text-amber-300" />
                <span className="font-display whitespace-nowrap">
                  {formatCoins(profile.coinCost)} Coins
                </span>
              </button>
            )}
          </div>
        </div>

        {/* SINGLE-ROW HORIZONTAL SLIDER WITH LEFT/RIGHT ARROWS */}
        <div className="relative flex items-center gap-1 border border-[#e0b25b]/55 bg-[#050a18]/86 p-1.5 shadow-[0_-6px_28px_rgba(0,0,0,0.72)]">
          {/* Slide Left Button */}
          <button
            type="button"
            onClick={() => scrollRowBy(-260)}
            aria-label="Scroll characters left"
            className="flex h-[84px] w-7 shrink-0 items-center justify-center border border-[#e0b25b]/40 bg-[#0b1530]/92 text-amber-200 transition-colors hover:border-amber-200 hover:bg-[#162a59] hover:text-white active:scale-95 sm:h-[104px] sm:w-8"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          {/* Horizontal Scroll Track — ONE SINGLE ROW */}
          <div
            ref={rowScrollRef}
            onWheel={(e) => {
              const el = rowScrollRef.current;
              if (!el) return;
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.preventDefault();
                el.scrollLeft += e.deltaY;
              }
            }}
            onPointerDownCapture={(e) => {
              rowDragRef.current = { lastAxis: readHorizontalCoord(e), moved: false };
            }}
            onPointerMoveCapture={(e) => {
              const st = rowDragRef.current;
              const el = rowScrollRef.current;
              if (!st || !el) return;
              const axis = readHorizontalCoord(e);
              const delta = axis - st.lastAxis;
              if (!st.moved && Math.abs(delta) < 6) return;
              st.moved = true;
              suppressRowClickRef.current = true;
              st.lastAxis = axis;
              el.scrollLeft -= delta;
            }}
            onPointerUpCapture={() => {
              if (rowDragRef.current?.moved) {
                window.setTimeout(() => {
                  suppressRowClickRef.current = false;
                }, 40);
              }
              rowDragRef.current = null;
            }}
            onPointerCancelCapture={() => {
              rowDragRef.current = null;
              suppressRowClickRef.current = false;
            }}
            onClickCapture={(e) => {
              if (suppressRowClickRef.current) {
                e.preventDefault();
                e.stopPropagation();
                suppressRowClickRef.current = false;
              }
            }}
            className="flex min-w-0 flex-1 flex-row flex-nowrap items-stretch gap-1.5 overflow-x-auto overscroll-contain touch-pan-x pb-0.5 sm:gap-2 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-[#040812] [&::-webkit-scrollbar-thumb]:bg-[#e0b25b]/75"
          >
            {filteredFighters.map((f) => {
              const owned = isFighterUnlocked(progression, f.id);
              const selected = f.id === selectedId;
              const isChosenEnemy = showMatchSettings && enemyChoice === f.id;
              const fp = FIGHTER_POWER_COLORS[f.id];
              const fel = ELEMENT_OF_FIGHTER[f.id];

              return (
                <button
                  key={f.id}
                  ref={(node) => {
                    cardRefs.current[f.id] = node;
                  }}
                  type="button"
                  onClick={() => handleCardClick(f.id)}
                  className={`group relative flex h-[84px] w-[72px] shrink-0 flex-col overflow-hidden border transition-all duration-150 sm:h-[104px] sm:w-[88px] ${
                    selected
                      ? '-translate-y-1 border-amber-200 ring-1 ring-amber-200'
                      : isChosenEnemy
                        ? 'border-rose-400/90'
                        : owned
                          ? 'border-white/22 hover:border-amber-200/80'
                          : 'border-white/12 hover:border-amber-300/65'
                  }`}
                  style={{
                    boxShadow: selected
                      ? `0 0 0 1px ${fp.core}, 0 0 18px ${hexToRgba(fp.glow, 0.78)}`
                      : isChosenEnemy
                        ? '0 0 12px rgba(244,63,94,0.45)'
                        : undefined,
                    background: '#060a16',
                  }}
                >
                  {/* Upper Face Portrait Box (Dedicated space — NEVER overlapped by name!) */}
                  <div
                    className={`relative min-h-0 w-full flex-1 overflow-hidden ${
                      owned || selected ? 'opacity-100' : 'opacity-72 grayscale-[25%]'
                    }`}
                  >
                    <FighterPortrait
                      id={f.id}
                      className="h-full w-full !border-0 !shadow-none transition-transform duration-200 group-hover:scale-105"
                    />

                    {/* Tiny corner dot & lock/status */}
                    <span
                      className="pointer-events-none absolute top-1 left-1 h-2 w-2 rounded-full border border-black/70"
                      style={{ backgroundColor: ELEMENT_META[fel].color }}
                    />
                    {isChosenEnemy ? (
                      <span className="pointer-events-none absolute top-0.5 right-0.5 bg-rose-600 px-1 text-[7px] font-black text-white uppercase">
                        AI
                      </span>
                    ) : !owned ? (
                      <span className="pointer-events-none absolute top-0.5 right-0.5 flex items-center gap-0.5 bg-black/80 px-1 py-[1px] text-[7px] font-bold text-amber-200">
                        <Lock className="h-2 w-2" />
                      </span>
                    ) : selected ? (
                      <span className="pointer-events-none absolute top-0.5 right-0.5 bg-amber-300 px-1 text-[7px] font-black text-[#081020] uppercase">
                        P1
                      </span>
                    ) : null}
                  </div>

                  {/* Dedicated Bottom Name Bar (Sits cleanly BELOW the face!) */}
                  <div
                    className="shrink-0 border-t px-1 py-0.5 text-center sm:py-1"
                    style={{
                      borderColor: selected ? hexToRgba(fp.core, 0.7) : 'rgba(255,255,255,0.1)',
                      background: selected
                        ? `linear-gradient(90deg, ${hexToRgba(fp.glow, 0.35)}, #0b1634, ${hexToRgba(fp.glow, 0.35)})`
                        : '#050914',
                    }}
                  >
                    <span className="font-display block truncate text-[8.5px] leading-none font-black tracking-[0.04em] text-white uppercase sm:text-[9.5px]">
                      {f.name}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Slide Right Button */}
          <button
            type="button"
            onClick={() => scrollRowBy(260)}
            aria-label="Scroll characters right"
            className="flex h-[84px] w-7 shrink-0 items-center justify-center border border-[#e0b25b]/40 bg-[#0b1530]/92 text-amber-200 transition-colors hover:border-amber-200 hover:bg-[#162a59] hover:text-white active:scale-95 sm:h-[104px] sm:w-8"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </footer>
    </div>
  );
};

interface StatRowProps {
  label: string;
  value: string;
  pct: number;
  color: string;
  icon: React.ReactNode;
}

const StatRow: React.FC<StatRowProps> = ({ label, value, pct, color, icon }) => (
  <div>
    <div className="mb-0.5 flex items-center justify-between text-[8.5px] font-bold uppercase">
      <span className="flex items-center gap-1 text-zinc-300">
        <span style={{ color }}>{icon}</span>
        {label}
      </span>
      <span className="font-mono-num text-white">{value}</span>
    </div>
    <div className="h-1 w-full overflow-hidden bg-white/12">
      <div
        className="h-full transition-all duration-300"
        style={{ width: `${pct}%`, backgroundColor: color, boxShadow: `0 0 8px ${hexToRgba(color, 0.55)}` }}
      />
    </div>
  </div>
);

interface TabChipProps {
  active: boolean;
  label: string;
  icon: React.ReactNode;
  accent: string;
  onClick: () => void;
}

const TabChip: React.FC<TabChipProps> = ({ active, label, icon, accent, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex h-7 items-center gap-1 border px-2 text-[9px] font-black tracking-[0.1em] uppercase shadow transition-all sm:h-7 sm:px-2.5 ${
      active
        ? 'bg-[#122552]/95 text-white'
        : 'border-[#e0b25b]/45 bg-[#060c1d]/86 text-zinc-200 hover:border-[#e0b25b]/90 hover:text-white'
    }`}
    style={active ? { borderColor: accent, boxShadow: `0 0 10px ${hexToRgba(accent, 0.4)}` } : undefined}
  >
    <span style={{ color: active ? accent : undefined }}>{icon}</span>
    <span className="hidden sm:inline">{label}</span>
  </button>
);
