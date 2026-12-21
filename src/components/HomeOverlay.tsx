import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Globe,
  KeyRound,
  Settings,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatCoins, formatFullCoins, PlayerProgression } from '../game/progression';
import { Difficulty, FIGHTER_LIST, FighterId } from '../game/types';
import { ScreenshotCharacterPicker } from './ScreenshotCharacterPicker';

export type HomeTab = 'menu' | 'champions' | 'code' | 'settings';

export interface CodeRedeemResult {
  ok: boolean;
  message: string;
}

interface HomeOverlayProps {
  previewId: FighterId;
  playerName: string;
  difficulty: Difficulty;
  muted: boolean;
  showTouchControls: boolean;
  isPortraitRotated?: boolean;
  progression: PlayerProgression;
  globalFirstCodeClaimed: boolean;
  globalFirstCodeClaimer: string | null;
  onChangePreview: (id: FighterId) => void;
  onChangePlayerName: (name: string) => void;
  onChangeDifficulty: (d: Difficulty) => void;
  onToggleMute: () => void;
  onToggleTouchControls: () => void;
  onUnlockFighter: (id: FighterId) => boolean;
  onRedeemCode: (code: string) => Promise<CodeRedeemResult>;
  onRotateShowcase?: (deltaYaw: number) => void;
  onChampionsOpenChange?: (open: boolean) => void;
  onGoGlobal1v1: () => void;
  onGoPractice: () => void;
  onPlayWithRoulette: () => void;
}

export const HomeOverlay: React.FC<HomeOverlayProps> = ({
  previewId,
  playerName,
  difficulty,
  muted,
  showTouchControls,
  isPortraitRotated = false,
  progression,
  globalFirstCodeClaimed,
  globalFirstCodeClaimer,
  onChangePreview,
  onChangePlayerName,
  onChangeDifficulty,
  onToggleMute,
  onToggleTouchControls,
  onUnlockFighter,
  onRedeemCode,
  onRotateShowcase,
  onChampionsOpenChange,
  onGoGlobal1v1,
  onGoPractice,
  onPlayWithRoulette,
}) => {
  const [tab, setTab] = useState<HomeTab>('menu');
  const [codeInput, setCodeInput] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [codeFeedback, setCodeFeedback] = useState<CodeRedeemResult | null>(null);

  useEffect(() => {
    onChampionsOpenChange?.(tab === 'champions');
    return () => onChampionsOpenChange?.(false);
  }, [tab, onChampionsOpenChange]);

  const handleSubmitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim() || redeeming) return;
    setRedeeming(true);
    setCodeFeedback(null);
    const result = await onRedeemCode(codeInput.trim());
    setCodeFeedback(result);
    if (result.ok) {
      setCodeInput('');
    }
    setRedeeming(false);
  };

  // Use clean screenshot layout when browsing CHARACTERS (Story, Abilities, & Shop only — no PLAY button)
  if (tab === 'champions') {
    return (
      <ScreenshotCharacterPicker
        selectedId={previewId}
        progression={progression}
        muted={muted}
        defaultOpenDrawer={null}
        isPortraitRotated={isPortraitRotated}
        showPlayButton={false}
        onSelectFighter={onChangePreview}
        onUnlockFighter={onUnlockFighter}
        onRotateShowcase={onRotateShowcase}
        onToggleMute={onToggleMute}
        onOpenCode={() => {
          setCodeFeedback(null);
          setTab('code');
        }}
        onBack={() => setTab('menu')}
      />
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between overflow-hidden bg-[#050810] p-2.5 sm:p-4">
      {/* Full-bleed Elemental Vortex Background (replaces standing 3D characters on Home) */}
      <img
        src="/assets/aistudio/000713c1b986014f1ed43bcade0748e8_f6990c93.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-[1.03] object-cover object-center brightness-95 contrast-110"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(5,9,16,0.22)_0%,rgba(4,7,14,0.72)_76%,rgba(3,5,10,0.92)_100%)]"
      />

      {/* Top Bar: Coins + Sub-tab Title + Audio Mute */}
      <div className="relative z-10 flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCodeFeedback(null);
              setTab('code');
            }}
            className="pointer-events-auto flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-300/60 bg-[#080d19]/85 px-3 text-xs font-extrabold text-amber-200 shadow-[0_4px_16px_rgba(0,0,0,0.75)] transition-transform hover:scale-[1.02] hover:border-sky-300"
            title="Your Coins — tap to redeem codes"
          >
            <Coins className="h-4 w-4 text-amber-300" />
            <span className="font-mono-num text-white">{formatCoins(progression.coins)}</span>
            <span className="hidden text-[10px] font-semibold tracking-wider text-sky-200 sm:inline">COINS</span>
          </button>

          {tab !== 'menu' && (
            <h1 className="font-elemental text-elemental-vortex truncate text-sm font-black tracking-[0.14em] drop-shadow-[0_2px_12px_rgba(0,0,0,0.98)] sm:text-lg">
              {tab === 'code' ? 'REDEEM CODE' : 'ARENA SETTINGS'}
            </h1>
          )}
        </div>

        <div className="flex items-center gap-2">
          {tab !== 'menu' && (
            <button
              type="button"
              onClick={() => setTab('menu')}
              className="pointer-events-auto flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-sky-300/55 bg-[#080d19]/85 px-3.5 text-xs font-bold tracking-wider text-sky-100 uppercase shadow-lg transition-colors hover:border-amber-300 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-sky-300" />
              <span>Back</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-amber-300/55 bg-[#080d19]/85 text-amber-100 shadow-lg transition-colors hover:border-sky-300 hover:text-white"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX className="h-4 w-4 text-orange-300" /> : <Volume2 className="h-4 w-4 text-sky-300" />}
          </button>
        </div>
      </div>

      {/* 1. CENTERED SCROLLABLE HOME MENU */}
      {tab === 'menu' && (
        <div className="pointer-events-auto relative z-10 mx-auto my-auto flex max-h-[calc(100vh-5.5rem)] w-full max-w-xs flex-col items-center overflow-y-auto overscroll-contain touch-pan-y px-1 py-1 sm:max-w-sm">
          <div className="mb-3 flex shrink-0 flex-col items-center text-center">
            <h1 className="font-elemental text-elemental-vortex text-3xl leading-none font-black tracking-[0.14em] uppercase drop-shadow-[0_4px_18px_rgba(0,0,0,0.98)] sm:text-[2.65rem]">
              ENCANTADIA
            </h1>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="h-[1.5px] w-6 bg-gradient-to-r from-transparent to-sky-400" />
              <p className="font-display bg-gradient-to-r from-sky-200 via-amber-200 to-orange-300 bg-clip-text text-[10px] font-extrabold tracking-[0.26em] text-transparent uppercase drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] sm:text-xs">
                The Battle of Elements
              </p>
              <span className="h-[1.5px] w-6 bg-gradient-to-l from-transparent to-orange-400" />
            </div>
          </div>

          <nav className="flex w-full shrink-0 flex-col gap-2" aria-label="Main Menu">
            <button
              type="button"
              onClick={onGoGlobal1v1}
              className="group flex h-11 w-full items-center justify-between rounded-xl border border-sky-400/60 bg-gradient-to-r from-[#071526]/88 via-[#0a192e]/85 to-[#0b101d]/88 px-4 shadow-[0_6px_20px_rgba(0,0,0,0.75)] transition-all duration-150 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-[0_0_22px_rgba(56,189,248,0.38)] active:scale-[0.98] sm:h-12"
            >
              <span className="flex items-center gap-2.5">
                <Globe className="h-4 w-4 text-sky-300 sm:h-5 sm:w-5" />
                <span className="font-elemental bg-gradient-to-r from-sky-100 via-cyan-200 to-amber-100 bg-clip-text text-lg font-black tracking-[0.14em] text-transparent uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-xl">
                  PLAY
                </span>
              </span>
              <span className="text-[10px] font-semibold tracking-wide text-sky-200/95 sm:text-[11px]">
                Global · Code & Lobby
              </span>
            </button>

            <button
              type="button"
              onClick={onGoPractice}
              className="group flex h-11 w-full items-center justify-between rounded-xl border border-orange-400/60 bg-gradient-to-r from-[#1c0e09]/88 via-[#171110]/85 to-[#0a0d16]/88 px-4 shadow-[0_6px_20px_rgba(0,0,0,0.75)] transition-all duration-150 hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-[0_0_22px_rgba(251,146,60,0.36)] active:scale-[0.98] sm:h-12"
            >
              <span className="flex items-center gap-2.5">
                <Swords className="h-4 w-4 text-orange-300 sm:h-5 sm:w-5" />
                <span className="font-elemental bg-gradient-to-r from-amber-100 via-orange-200 to-amber-300 bg-clip-text text-lg font-black tracking-[0.14em] text-transparent uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-xl">
                  PRACTICE
                </span>
              </span>
              <span className="text-[10px] font-semibold tracking-wide text-orange-200/95 sm:text-[11px]">
                1v1 vs AI · +500 Win
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTab('champions')}
              className="group flex h-11 w-full items-center justify-between rounded-xl border border-emerald-400/55 bg-gradient-to-r from-[#071c15]/88 via-[#0a1718]/85 to-[#080d17]/88 px-4 shadow-[0_6px_20px_rgba(0,0,0,0.75)] transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-[0_0_22px_rgba(74,222,128,0.34)] active:scale-[0.98] sm:h-12"
            >
              <span className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-emerald-300 sm:h-5 sm:w-5" />
                <span className="font-elemental bg-gradient-to-r from-emerald-100 via-teal-200 to-amber-100 bg-clip-text text-lg font-black tracking-[0.12em] text-transparent uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-xl">
                  CHARACTERS
                </span>
              </span>
              <span className="text-[10px] font-semibold tracking-wide text-emerald-200/95 sm:text-[11px]">
                Shop · Lore & Skills
              </span>
            </button>

            <button
              type="button"
              onClick={async () => {
                const res = await onRedeemCode('DAILY250');
                setCodeFeedback(res);
                setTab('code');
              }}
              className="group flex h-11 w-full items-center justify-between rounded-xl border border-emerald-400/60 bg-gradient-to-r from-[#072618]/88 via-[#0a2219]/85 to-[#080c16]/88 px-4 shadow-[0_6px_20px_rgba(0,0,0,0.75)] transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-[0_0_22px_rgba(52,211,153,0.34)] active:scale-[0.98] sm:h-12"
            >
              <span className="flex items-center gap-2.5">
                <Coins className="h-4 w-4 text-emerald-300 sm:h-5 sm:w-5" />
                <span className="font-elemental bg-gradient-to-r from-emerald-100 via-teal-200 to-amber-100 bg-clip-text text-lg font-black tracking-[0.14em] text-transparent uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-xl">
                  DAILY BONUS
                </span>
              </span>
              <span className="text-[10px] font-semibold tracking-wide text-emerald-200/95 sm:text-[11px]">
                Claim +250 Coins
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCodeFeedback(null);
                setTab('code');
              }}
              className="group flex h-11 w-full items-center justify-between rounded-xl border border-amber-300/60 bg-gradient-to-r from-[#1a1407]/88 via-[#121218]/85 to-[#080c16]/88 px-4 shadow-[0_6px_20px_rgba(0,0,0,0.75)] transition-all duration-150 hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-[0_0_22px_rgba(250,204,21,0.34)] active:scale-[0.98] sm:h-12"
            >
              <span className="flex items-center gap-2.5">
                <KeyRound className="h-4 w-4 text-amber-300 sm:h-5 sm:w-5" />
                <span className="font-elemental bg-gradient-to-r from-yellow-100 via-amber-200 to-orange-200 bg-clip-text text-lg font-black tracking-[0.14em] text-transparent uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-xl">
                  CODE
                </span>
              </span>
              <span className="text-[10px] font-semibold tracking-wide text-amber-200/95 sm:text-[11px]">
                Redeem Coins
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTab('settings')}
              className="group flex h-10 w-full items-center justify-between rounded-xl border border-slate-400/45 bg-[#080d18]/82 px-4 shadow-[0_6px_18px_rgba(0,0,0,0.7)] transition-all duration-150 hover:-translate-y-0.5 hover:border-sky-300/70 active:scale-[0.98] sm:h-11"
            >
              <span className="flex items-center gap-2.5">
                <Settings className="h-4 w-4 text-slate-300 sm:h-5 sm:w-5" />
                <span className="font-elemental text-base font-bold tracking-[0.14em] text-zinc-100 uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-lg">
                  SETTINGS
                </span>
              </span>
              <span className="text-[10px] font-semibold tracking-wide text-zinc-300 sm:text-[11px]">
                Name · AI · Audio
              </span>
            </button>
          </nav>
        </div>
      )}

      {/* 2. CODE REDEMPTION SCREEN */}
      {tab === 'code' && (
        <div className="pointer-events-auto relative z-10 mx-auto my-auto max-h-[calc(100vh-5rem)] w-full max-w-md overflow-y-auto overscroll-contain touch-pan-y rounded-2xl border border-amber-300/55 bg-[#070b16]/90 p-4 shadow-2xl sm:p-5">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-amber-300" />
              <h2 className="font-elemental text-elemental-vortex text-base font-black tracking-wider uppercase sm:text-lg">
                REDEEM CODE
              </h2>
            </div>
            <div className="flex items-center gap-1 rounded-full border border-amber-300/40 bg-[#08122b] px-2.5 py-1 text-xs font-bold text-amber-200">
              <Coins className="h-3.5 w-3.5 text-amber-300" />
              <span className="font-mono-num text-white">{formatFullCoins(progression.coins)}</span>
            </div>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-zinc-200">
            Enter a reward code to claim coins and unlock Bathaluman, Kambal-Diwa, and royal champions faster. Global one-time codes lock permanently once claimed by the first player.
          </p>

          <form onSubmit={handleSubmitCode} className="mt-3 space-y-2.5">
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              placeholder="ENTER CODE"
              maxLength={32}
              className="font-mono-num h-10 w-full rounded-lg border border-amber-300/55 bg-[#050814] px-3 text-center text-sm font-bold tracking-[0.2em] text-amber-100 uppercase outline-none focus:border-sky-300"
            />
            <button
              type="submit"
              disabled={!codeInput.trim() || redeeming}
              className="font-elemental h-10 w-full rounded-xl border border-amber-300/70 bg-gradient-to-r from-[#0e3459] via-[#1b362a] to-[#59240c] text-sm font-black tracking-[0.14em] text-amber-100 uppercase shadow-lg transition-transform hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {redeeming ? 'CHECKING...' : 'REDEEM CODE'}
            </button>
          </form>

          {codeFeedback && (
            <div
              className={`mt-3 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                codeFeedback.ok
                  ? 'border-emerald-400/60 bg-emerald-950/80 text-emerald-100'
                  : 'border-red-400/60 bg-red-950/80 text-red-100'
              }`}
            >
              {codeFeedback.ok && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />}
              <span>{codeFeedback.message}</span>
            </div>
          )}

          <div className="mt-3 space-y-1.5 rounded-lg border border-white/10 bg-[#070d1f] p-3 text-[11px] text-zinc-300">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-300 uppercase">Global Launch Code Status</span>
              <span
                className={`font-bold uppercase ${
                  globalFirstCodeClaimed ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {globalFirstCodeClaimed ? 'CLAIMED' : 'AVAILABLE'}
              </span>
            </div>
            {globalFirstCodeClaimed && (
              <p className="text-[10px] text-zinc-400">
                Already claimed by <strong className="text-zinc-200">{globalFirstCodeClaimer ?? 'another player'}</strong> (one-time global use limit).
              </p>
            )}
            <div className="border-t border-white/10 pt-1.5 text-[10px] text-zinc-300">
              <strong className="text-emerald-300">Battle Rewards:</strong> Victory <strong className="text-amber-300">+500 Coins</strong> · Defeat <strong className="text-sky-300">+100 Coins</strong> (Practice & Global Play)
            </div>
          </div>
        </div>
      )}

      {/* 3. MOBILE-SCROLLABLE SETTINGS SCREEN */}
      {tab === 'settings' && (
        <div className="pointer-events-auto relative z-10 mx-auto my-auto max-h-[calc(100vh-5rem)] w-full max-w-2xl overflow-y-auto overscroll-contain touch-pan-y rounded-2xl border border-sky-300/45 bg-[#070b16]/90 p-4 shadow-2xl">
          <h2 className="font-elemental text-elemental-vortex text-lg font-black tracking-wider uppercase">
            Arena Settings
          </h2>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-white/10 bg-[#0d1428]/90 p-3">
              <label htmlFor="warrior-name" className="block text-[11px] font-bold tracking-wider text-sky-200 uppercase">
                Warrior Name (Global Play)
              </label>
              <input
                id="warrior-name"
                type="text"
                maxLength={18}
                value={playerName}
                onChange={(e) => onChangePlayerName(e.target.value)}
                placeholder="Sang'gre Warrior"
                className="mt-1.5 w-full rounded border border-white/20 bg-[#07090f] px-2.5 py-1.5 text-xs text-white outline-none focus:border-sky-400"
              />
            </div>

            <div className="rounded-lg border border-white/10 bg-[#0d1428]/90 p-3">
              <div className="text-[11px] font-bold tracking-wider text-orange-200 uppercase">
                Practice AI Difficulty
              </div>
              <div className="mt-1.5 flex rounded border border-white/10 bg-[#07090f] p-0.5">
                {(['acolyte', 'warlord', 'abyssal'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onChangeDifficulty(d)}
                    className={`flex-1 rounded-xs py-1 text-xs font-semibold capitalize transition-colors ${
                      difficulty === d ? 'bg-gradient-to-r from-sky-600 to-orange-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0d1428]/90 p-3 text-left transition-colors hover:border-sky-300/45"
            >
              <div>
                <div className="text-xs font-bold text-white">Combat Sound Effects</div>
                <div className="text-[11px] text-zinc-400">Blades, elemental beams & gongs</div>
              </div>
              <span
                className={`text-xs font-bold tracking-wider uppercase ${
                  muted ? 'text-zinc-400' : 'text-emerald-400'
                }`}
              >
                {muted ? 'MUTED' : 'ON'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleTouchControls}
              className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0d1428]/90 p-3 text-left transition-colors hover:border-sky-300/45"
            >
              <div>
                <div className="text-xs font-bold text-white">On-Screen Arcade Pad</div>
                <div className="text-[11px] text-zinc-400">Joystick + 5 abilities + P/K/F</div>
              </div>
              <span
                className={`text-xs font-bold tracking-wider uppercase ${
                  showTouchControls ? 'text-amber-300' : 'text-zinc-400'
                }`}
              >
                {showTouchControls ? 'VISIBLE' : 'HIDDEN'}
              </span>
            </button>
          </div>

          <div className="mt-3 rounded-lg border border-white/10 bg-[#0b1020]/90 p-2.5 text-[11px] text-zinc-300">
            <span className="font-bold text-amber-300">Controls:</span> Move WASD / Arrows · Light/Heavy J / K · Abilities 1–5 (Beam Space, Burst E, Ult R) · Guard Q · Dash Shift · Finisher F
          </div>
        </div>
      )}

      {/* Subtle footer hint on main menu */}
      {tab === 'menu' ? (
        <div className="relative z-10 shrink-0 text-center text-[10px] font-semibold tracking-[0.16em] text-sky-100/90 uppercase [text-shadow:0_1px_6px_#000]">
          Win +500 Coins · Loss +100 Coins · {progression.unlockedFighters.length}/{FIGHTER_LIST.length} Unlocked
        </div>
      ) : (
        <div className="relative z-10" />
      )}
    </div>
  );
};
