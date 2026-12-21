import React, { useState } from 'react';
import { ArrowLeft, Check, Coins, Copy, Globe, KeyRound, Lock, PlusCircle, Search, ShoppingBag, Swords, X } from 'lucide-react';
import { formatCoins, formatFullCoins, isFighterUnlocked, PlayerProgression } from '../game/progression';
import { ARENA_CONFIGS, ARENA_LIST, ArenaChoice, FIGHTER_LIST, FIGHTER_ROSTER, FighterId } from '../game/types';
import type { PlayerRole, RoomState } from '../multiplayer/client';
import { FighterPortrait } from './FighterPortrait';

interface GlobalLobbyOverlayProps {
  selectedFighter: FighterId;
  playerName: string;
  arenaChoice: ArenaChoice;
  room: RoomState | null;
  myRole: PlayerRole | null;
  searching: boolean;
  errorMsg: string | null;
  progression: PlayerProgression;
  onBackHome: () => void;
  onChangePlayerName: (name: string) => void;
  onSelectLocalFighter: (id: FighterId) => void;
  onSelectLobbyArena: (choice: ArenaChoice) => void;
  onUnlockFighter: (id: FighterId) => boolean;
  onCreateLobby: () => void;
  onJoinLobby: (code: string) => void;
  onFindMatch: () => void;
  onCancelFindMatch: () => void;
  onToggleReady: (ready: boolean) => void;
  onLeaveRoom: () => void;
}

export const GlobalLobbyOverlay: React.FC<GlobalLobbyOverlayProps> = ({
  selectedFighter,
  playerName,
  arenaChoice,
  room,
  myRole,
  searching,
  errorMsg,
  progression,
  onBackHome,
  onChangePlayerName,
  onSelectLocalFighter,
  onSelectLobbyArena,
  onUnlockFighter,
  onCreateLobby,
  onJoinLobby,
  onFindMatch,
  onCancelFindMatch,
  onToggleReady,
  onLeaveRoom,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [previewLockedId, setPreviewLockedId] = useState<FighterId | null>(null);
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const effectiveArena = room?.arenaChoice ?? arenaChoice;
  const arenaLabel = effectiveArena === 'random' ? 'Random Realm' : ARENA_CONFIGS[effectiveArena]?.name ?? 'Lireo';

  const handleCopyCode = () => {
    if (!room?.code) return;
    navigator.clipboard?.writeText(room.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const myPlayer = room && myRole ? room[myRole] : null;
  const bothPresent = Boolean(room?.p1 && room?.p2);
  const activeFighterId = previewLockedId ?? myPlayer?.fighterId ?? selectedFighter;
  const activeProfile = FIGHTER_ROSTER[activeFighterId];
  const activeUnlocked = isFighterUnlocked(progression, activeFighterId);
  const canAffordActive = progression.coins >= activeProfile.coinCost;

  const handlePickFighter = (id: FighterId) => {
    setLockNotice(null);
    if (!isFighterUnlocked(progression, id)) {
      setPreviewLockedId(id);
      return;
    }
    setPreviewLockedId(null);
    onSelectLocalFighter(id);
  };

  const handleBuyPreviewFighter = () => {
    if (activeUnlocked) return;
    if (!canAffordActive) {
      setLockNotice(
        `Need ${formatFullCoins(activeProfile.coinCost - progression.coins)} more Coins to unlock ${activeProfile.name}.`,
      );
      return;
    }
    if (onUnlockFighter(activeFighterId)) {
      setLockNotice(null);
      setPreviewLockedId(null);
      onSelectLocalFighter(activeFighterId);
    }
  };

  const displayError = lockNotice || errorMsg;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between gap-1.5 overflow-hidden bg-[#050810] p-2.5 sm:p-4">
      <img
        src="/assets/aistudio/000713c1b986014f1ed43bcade0748e8_f6990c93.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-[1.03] object-cover object-center brightness-90 contrast-110"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(5,9,16,0.35)_0%,rgba(4,7,14,0.8)_80%,rgba(3,5,10,0.95)_100%)]"
      />

      {/* Header */}
      <div className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (searching) onCancelFindMatch();
              if (room) onLeaveRoom();
              onBackHome();
            }}
            className="pointer-events-auto flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-sky-300/60 bg-[#080d19]/88 px-3 text-xs font-bold tracking-wider text-sky-100 uppercase shadow-lg transition-colors hover:border-amber-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-sky-300" />
            <span>Back</span>
          </button>
          <div>
            <h1 className="font-elemental flex items-center gap-1.5 text-sm font-black tracking-[0.14em] uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-xl">
              <Globe className="h-4 w-4 text-sky-300 sm:h-5 sm:w-5" />
              <span className="text-elemental-vortex">PLAY · GLOBAL 1v1</span>
            </h1>
            <p className="text-[9px] font-semibold tracking-widest text-sky-200/95 uppercase sm:text-[10px]">
              Create Lobby · Join with Code · Win +500 / Loss +100 Coins
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="pointer-events-auto flex h-9 items-center gap-1 rounded-full border border-amber-300/60 bg-[#080d19]/88 px-2.5 text-xs font-extrabold text-amber-200 shadow-lg">
            <Coins className="h-3.5 w-3.5 text-amber-300" />
            <span className="font-mono-num text-white">{formatCoins(progression.coins)}</span>
          </div>

          {!room && !searching && (
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-sky-300/50 bg-[#080d19]/88 px-2.5 py-1 shadow-lg">
              <label htmlFor="global-warrior-name" className="hidden text-[10px] font-bold tracking-wider text-amber-200 uppercase sm:inline">
                Name:
              </label>
              <input
                id="global-warrior-name"
                type="text"
                maxLength={18}
                value={playerName}
                onChange={(e) => onChangePlayerName(e.target.value)}
                placeholder="Sang'gre Warrior"
                className="w-28 rounded bg-[#050811] px-2 py-0.5 text-xs font-semibold text-white outline-none focus:ring-1 focus:ring-sky-400 sm:w-36"
              />
            </div>
          )}
        </div>
      </div>

      {/* Scrollable Main Content for Mobile */}
      <div className="pointer-events-auto relative z-10 mx-auto my-auto flex max-h-[calc(100vh-5rem)] w-full max-w-4xl flex-col gap-2.5 overflow-y-auto overscroll-contain touch-pan-y px-0.5 py-1">
        {displayError && (
          <div className="shrink-0 rounded-lg border border-red-400/60 bg-red-950/92 px-3 py-1.5 text-center text-xs font-semibold text-red-100">
            {displayError}
          </div>
        )}

        {/* Step A: Not in a room & not searching -> Create Lobby / Join with Code / Find Match */}
        {!room && !searching && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {/* Option 1: Create Lobby */}
            <div className="flex flex-col justify-between rounded-xl border-2 border-[#e0b25b]/70 bg-[#090c15]/95 p-3.5 shadow-2xl sm:p-4">
              <div>
                <PlusCircle className="h-5 w-5 text-amber-300 sm:h-6 sm:w-6" />
                <h2 className="font-display mt-2 text-base font-extrabold italic tracking-wider text-white">
                  CREATE LOBBY
                </h2>
                <p className="mt-1 text-xs text-zinc-300">
                  Host a private 1v1 room and share your 6-character code with a challenger.
                </p>
              </div>
              <button
                type="button"
                onClick={onCreateLobby}
                className="font-display mt-3 h-9 w-full whitespace-nowrap rounded-lg bg-amber-600 text-xs font-extrabold tracking-wider text-white uppercase transition-colors hover:bg-amber-500"
              >
                Create Room
              </button>
            </div>

            {/* Option 2: Join with Code */}
            <div className="flex flex-col justify-between rounded-xl border-2 border-emerald-400/55 bg-[#090c15]/95 p-3.5 shadow-2xl sm:p-4">
              <div>
                <KeyRound className="h-5 w-5 text-emerald-300 sm:h-6 sm:w-6" />
                <h2 className="font-display mt-2 text-base font-extrabold italic tracking-wider text-white">
                  JOIN WITH CODE
                </h2>
                <p className="mt-1 text-xs text-zinc-300">
                  Enter a lobby code from another player to jump straight into their 1v1.
                </p>
                <input
                  type="text"
                  maxLength={8}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  placeholder="ENTER CODE"
                  className="font-mono-num mt-2 h-8 w-full rounded border border-white/20 bg-[#05070c] px-2.5 text-center text-sm font-bold tracking-[0.25em] text-white uppercase outline-none focus:border-emerald-400"
                />
              </div>
              <button
                type="button"
                disabled={joinCode.trim().length < 4}
                onClick={() => onJoinLobby(joinCode.trim())}
                className="font-display mt-2.5 h-9 w-full whitespace-nowrap rounded-lg bg-emerald-600 text-xs font-extrabold tracking-wider text-white uppercase transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
              >
                Join Lobby
              </button>
            </div>

            {/* Option 3: Find Match */}
            <div className="flex flex-col justify-between rounded-xl border-2 border-sky-400/60 bg-[#090c15]/95 p-3.5 shadow-2xl sm:p-4">
              <div>
                <Search className="h-5 w-5 text-sky-300 sm:h-6 sm:w-6" />
                <h2 className="font-display mt-2 text-base font-extrabold italic tracking-wider text-white">
                  FIND MATCH
                </h2>
                <p className="mt-1 text-xs text-zinc-300">
                  Enter the global matchmaking queue and battle the next challenger online.
                </p>
              </div>
              <button
                type="button"
                onClick={onFindMatch}
                className="font-display mt-3 h-9 w-full whitespace-nowrap rounded-lg bg-sky-600 text-xs font-extrabold tracking-wider text-white uppercase transition-colors hover:bg-sky-500"
              >
                Find Match
              </button>
            </div>
          </div>
        )}

        {/* Step B: Searching Queue */}
        {!room && searching && (
          <div className="mx-auto w-full max-w-md rounded-xl border-2 border-sky-400/60 bg-[#090d16]/95 p-5 text-center shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
            <h2 className="font-display mt-3 text-lg font-extrabold italic tracking-wider text-white">
              SEARCHING FOR OPPONENT...
            </h2>
            <p className="mt-1 text-xs text-zinc-300">
              Selected Champion: <strong className="text-amber-300">{FIGHTER_ROSTER[selectedFighter].name}</strong>
            </p>
            <button
              type="button"
              onClick={onCancelFindMatch}
              className="mt-4 inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-white/20 bg-[#141826] px-4 text-xs font-semibold text-zinc-200 hover:border-red-400/60 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
              <span>Cancel Search</span>
            </button>
          </div>
        )}

        {/* Step C: Inside Live 1v1 Room */}
        {room && (
          <div className="rounded-xl border-2 border-[#e0b25b]/45 bg-[#080b12]/95 p-3 shadow-2xl sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold tracking-wider text-sky-300 uppercase">
                  {room.mode === 'matchmake' ? 'Matchmade 1v1' : 'Private 1v1 Lobby'}
                </span>
                <span className="text-zinc-600">·</span>
                <span className="text-zinc-300">
                  Code: <strong className="font-mono-num tracking-widest text-amber-300">{room.code}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1 rounded border border-white/15 bg-[#121624] px-2 py-0.5 text-[10px] font-semibold text-zinc-200 hover:border-amber-400"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onLeaveRoom}
                className="rounded border border-red-400/40 bg-red-950/50 px-2.5 py-0.5 text-[11px] font-semibold text-red-200 hover:bg-red-900/70"
              >
                Leave Lobby
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(['p1', 'p2'] as const).map((slot) => {
                const slotPlayer = room[slot];
                const isMe = myRole === slot;
                const prof = slotPlayer ? FIGHTER_ROSTER[slotPlayer.fighterId] : null;
                return (
                  <div
                    key={slot}
                    className={`flex items-center justify-between gap-2 rounded-md border p-2 ${
                      isMe
                        ? 'border-amber-400/60 bg-[#141928]'
                        : slotPlayer
                          ? 'border-sky-400/35 bg-[#101522]'
                          : 'border-dashed border-white/15 bg-[#0a0d15]'
                    }`}
                  >
                    {slotPlayer && prof ? (
                      <>
                        <div className="flex min-w-0 items-center gap-2">
                          <FighterPortrait id={slotPlayer.fighterId} className="h-9 w-9 shrink-0 rounded-xs" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono-num text-[10px] font-bold text-zinc-400 uppercase">{slot}</span>
                              <span className="truncate text-xs font-bold text-white">
                                {slotPlayer.name} {isMe ? '(You)' : ''}
                              </span>
                            </div>
                            <div className="font-display truncate text-xs font-extrabold italic text-amber-300">
                              {prof.name} · {prof.weapon}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 text-[10px] font-extrabold tracking-wider uppercase ${
                            slotPlayer.ready ? 'text-emerald-400' : 'text-zinc-400'
                          }`}
                        >
                          {slotPlayer.ready ? 'READY' : 'PICKING'}
                        </span>
                      </>
                    ) : (
                      <div className="flex w-full items-center justify-center py-2 text-xs text-zinc-400">
                        Waiting for opponent to join with code <strong className="ml-1 text-amber-300">{room.code}</strong>...
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Scrollable 24-Champion Shop/Selector */}
            <div className="mt-2.5 grid max-h-36 grid-cols-4 gap-1 overflow-y-auto overscroll-contain touch-pan-y pr-0.5 sm:grid-cols-6 md:grid-cols-8">
              {FIGHTER_LIST.map((f) => {
                const chosen = activeFighterId === f.id;
                const owned = isFighterUnlocked(progression, f.id);
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handlePickFighter(f.id)}
                    className={`flex items-center gap-1 rounded border px-1 py-1 transition-colors ${
                      chosen
                        ? 'border-amber-400 bg-[#1a1f2d] text-white'
                        : 'border-white/10 bg-[#0e111a] text-zinc-300 hover:border-white/30'
                    }`}
                  >
                    <FighterPortrait id={f.id} className="h-6 w-6 shrink-0 rounded-xs" />
                    <div className="min-w-0 flex-1 text-left">
                      <div className="font-display truncate text-[8px] font-bold sm:text-[10px]">{f.name}</div>
                      <div className={`flex items-center gap-0.5 text-[7px] font-bold ${owned ? 'text-emerald-300' : 'text-amber-300'}`}>
                        {!owned && <Lock className="h-2 w-2" />}
                        <span>{f.coinCost === 0 ? 'FREE' : owned ? 'OWNED' : formatCoins(f.coinCost)}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Arena Selector */}
            <div className="mt-2 flex items-center gap-1 overflow-x-auto touch-pan-x pb-0.5">
              <span className="shrink-0 text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                Arena ({arenaLabel}):
              </span>
              {myRole === 'p1' ? (
                <div className="flex flex-nowrap items-center gap-1">
                  {ARENA_LIST.map((ar) => (
                    <button
                      key={ar.id}
                      type="button"
                      onClick={() => onSelectLobbyArena(ar.id)}
                      className={`shrink-0 whitespace-nowrap rounded-xs px-2 py-0.5 text-[9px] font-bold transition-colors ${
                        effectiveArena === ar.id
                          ? 'bg-[#1a439c] text-white ring-1 ring-amber-300/70'
                          : 'bg-[#121622] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {ar.name}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onSelectLobbyArena('random')}
                    className={`shrink-0 whitespace-nowrap rounded-xs px-2 py-0.5 text-[9px] font-bold transition-colors ${
                      effectiveArena === 'random'
                        ? 'bg-[#1a439c] text-white ring-1 ring-amber-300/70'
                        : 'bg-[#121622] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Random
                  </button>
                </div>
              ) : (
                <span className="text-[10px] text-zinc-300">Host P1 selects the Encantadia battleground</span>
              )}
            </div>
            {effectiveArena !== 'random' && ARENA_CONFIGS[effectiveArena] && (
              <div className="mt-1 flex items-center gap-1.5 text-[9px] text-zinc-300">
                <span className="font-semibold text-amber-300/90 uppercase tracking-wider">Atmosphere:</span>
                <span className="text-emerald-300/90">{ARENA_CONFIGS[effectiveArena].weather}</span>
              </div>
            )}

            {/* Ready / Unlock CTA — PLAY / READY UP stays hidden until purchased */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] text-zinc-300">
                {!activeUnlocked
                  ? `Purchase ${activeProfile.name} (${formatFullCoins(activeProfile.coinCost)} Coins) to unlock Ready Up.`
                  : bothPresent
                    ? 'Both warriors are in! Click READY to launch the 1v1 battle.'
                    : 'Pick an unlocked champion while waiting for your opponent.'}
              </div>
              {!activeUnlocked ? (
                <button
                  type="button"
                  onClick={handleBuyPreviewFighter}
                  className={`font-display inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-5 text-xs font-extrabold uppercase shadow-lg transition-transform active:scale-95 ${
                    canAffordActive
                      ? 'border-amber-200 bg-gradient-to-b from-emerald-600 to-emerald-800 text-white hover:from-emerald-500 hover:to-emerald-700'
                      : 'border-amber-400/60 bg-zinc-800 text-amber-200'
                  }`}
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>{formatFullCoins(activeProfile.coinCost)} COINS</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!bothPresent}
                  onClick={() => onToggleReady(!(myPlayer?.ready ?? false))}
                  className={`font-display inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-5 text-xs font-extrabold italic tracking-wider uppercase shadow-lg transition-transform active:scale-95 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400 ${
                    myPlayer?.ready
                      ? 'border border-emerald-300 bg-emerald-700 text-white hover:bg-emerald-600'
                      : 'border-2 border-[#e0b25b] bg-gradient-to-b from-[#1a439c] to-[#0a1c47] text-white hover:from-[#2151b8] hover:to-[#0f2863]'
                  }`}
                >
                  <Swords className="h-3.5 w-3.5" />
                  <span>{myPlayer?.ready ? 'READY' : 'READY UP'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="relative z-10 shrink-0 text-center text-[10px] tracking-widest text-zinc-300 uppercase [text-shadow:0_1px_4px_#000]">
        Real-time WebSocket 1v1 · Host P1 vs Challenger P2
      </div>
    </div>
  );
};
