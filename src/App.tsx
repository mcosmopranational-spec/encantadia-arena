import { Component, ErrorInfo, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { AiOpponentRoulette } from './components/AiOpponentRoulette';
import { CombatHud } from './components/CombatHud';
import { GlobalLobbyOverlay } from './components/GlobalLobbyOverlay';
import { CodeRedeemResult, HomeOverlay } from './components/HomeOverlay';
import { TitleOverlay } from './components/TitleOverlay';
import { CombatCommand, RiftArenaEngine } from './game/engine';
import {
  isFighterUnlocked,
  loadProgression,
  LOSS_COIN_REWARD,
  PlayerProgression,
  saveProgression,
  WIN_COIN_REWARD,
} from './game/progression';
import { ArenaChoice, Difficulty, FIGHTER_LIST, FIGHTER_ROSTER, FighterId, HudSnapshot } from './game/types';
import { ArenaMultiplayerClient, PlayerRole, RoomState, ServerEvent } from './multiplayer/client';

type TitleSubView = 'home' | 'practiceSelect' | 'global1v1';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  round: 1,
  roundTimer: 99,
  playerRounds: 0,
  enemyRounds: 0,
  bannerText: null,
  bannerSubtext: null,
  matchWinner: null,
  matchOverMenuReady: false,
  matchOverCountdown: 5,
  finisherReady: false,
  comboFlash: null,
  callouts: [],
  player: {
    id: 'amihan',
    hp: FIGHTER_ROSTER.amihan.maxHp,
    maxHp: FIGHTER_ROSTER.amihan.maxHp,
    energy: 50,
    maxEnergy: 100,
    revenge: 0,
    guardMeter: 100,
    comboCount: 0,
    state: 'idle',
    canExecute: false,
    isStunned: false,
    isTransformed: false,
    transformCooldown: 0,
    abilityCooldowns: [0, 0, 0, 0, 0],
  },
  enemy: {
    id: 'pirena',
    hp: FIGHTER_ROSTER.pirena.maxHp,
    maxHp: FIGHTER_ROSTER.pirena.maxHp,
    energy: 50,
    maxEnergy: 100,
    revenge: 0,
    guardMeter: 100,
    comboCount: 0,
    state: 'idle',
    canExecute: false,
    isStunned: false,
    isTransformed: false,
    transformCooldown: 0,
    abilityCooldowns: [0, 0, 0, 0, 0],
  },
};

interface AppErrorBoundaryState {
  hasError: boolean;
  message: string | null;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false, message: null };

  static getDerivedStateFromError(err: Error): AppErrorBoundaryState {
    return { hasError: true, message: err?.message || 'Unexpected error while loading the arena.' };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled cleanly via fallback recovery screen
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex h-screen w-screen items-center justify-center bg-[#06070c] p-6 text-center text-zinc-100">
          <div className="w-full max-w-sm rounded-2xl border border-amber-300/45 bg-[#0b1020] p-6 shadow-2xl">
            <h1 className="font-elemental text-xl font-black tracking-wider text-amber-200 uppercase">
              Unable to Open Arena
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-zinc-300">
              {this.state.message || 'Graphics initialization was interrupted. Tap Reload Game to try again.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="font-display mt-4 h-10 w-full rounded-xl border border-amber-300/70 bg-gradient-to-r from-[#1a439c] to-[#0a1c47] text-xs font-extrabold tracking-widest text-white uppercase shadow-lg hover:brightness-110"
            >
              Reload Game
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppContent />
    </AppErrorBoundary>
  );
}

function AppContent() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<RiftArenaEngine | null>(null);
  const mpRef = useRef<ArenaMultiplayerClient | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [titleSubView, setTitleSubView] = useState<TitleSubView>('home');
  const [playerId, setPlayerId] = useState<FighterId>('amihan');
  const [enemyId, setEnemyId] = useState<FighterId>('pirena');
  const [enemyChoice, setEnemyChoice] = useState<FighterId | 'random'>('random');
  const [difficulty, setDifficulty] = useState<Difficulty>('warlord');
  const [arenaChoice, setArenaChoice] = useState<ArenaChoice>('lireo');
  const [playerName, setPlayerName] = useState<string>('Sanggre Warrior');
  const [progression, setProgression] = useState<PlayerProgression>(() => loadProgression());
  const [globalFirstCodeClaimed, setGlobalFirstCodeClaimed] = useState<boolean>(false);
  const [globalFirstCodeClaimer, setGlobalFirstCodeClaimer] = useState<string | null>(null);
  const [lastMatchCoinsEarned, setLastMatchCoinsEarned] = useState<number | null>(null);
  const [rouletteTargetId, setRouletteTargetId] = useState<FighterId | null>(null);
  const [championsPickerOpen, setChampionsPickerOpen] = useState(false);
  const matchRewardedRef = useRef<boolean>(false);
  const [muted, setMuted] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [engineRetryCount, setEngineRetryCount] = useState(0);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(true);
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() => {
    if (typeof window === 'undefined') return { w: 1280, h: 720 };
    return { w: Math.max(1, window.innerWidth || 1280), h: Math.max(1, window.innerHeight || 720) };
  });

  // Global 1v1 Multiplayer State
  const [room, setRoom] = useState<RoomState | null>(null);
  const [myRole, setMyRole] = useState<PlayerRole | null>(null);
  const [searching, setSearching] = useState(false);
  const [mpError, setMpError] = useState<string | null>(null);
  const [isOnlineMatch, setIsOnlineMatch] = useState(false);
  const [rematchRequested, setRematchRequested] = useState(false);
  const [opponentLeftMsg, setOpponentLeftMsg] = useState<string | null>(null);

  const isPortrait = viewport.h > viewport.w;

  // Persist progression & sync server global promo code claim state
  useEffect(() => {
    saveProgression(progression);
  }, [progression]);

  const refreshGlobalCodeStatus = useCallback(() => {
    fetch('/api/codes/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { globalFirstCodeClaimed?: boolean; claimedBy?: string | null } | null) => {
        if (data && typeof data.globalFirstCodeClaimed === 'boolean') {
          setGlobalFirstCodeClaimed(data.globalFirstCodeClaimed);
          setGlobalFirstCodeClaimer(data.claimedBy ?? null);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshGlobalCodeStatus();
  }, [refreshGlobalCodeStatus]);

  useEffect(() => {
    const syncViewport = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
    };
  }, []);

  const tryLockLandscape = useCallback(() => {
    try {
      const orientation = screen.orientation as unknown as { lock?: (o: string) => Promise<void> };
      if (orientation && typeof orientation.lock === 'function') {
        orientation.lock('landscape').catch(() => {});
      }
    } catch {
      // Ignore on browsers that require fullscreen or disallow orientation lock
    }
  }, []);

  // Initialize Engine + WebSocket Multiplayer Client
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let engine: RiftArenaEngine;
    try {
      setEngineError(null);
      engine = new RiftArenaEngine(mount, (snapshot) => {
        setHud(snapshot);
      });
      engineRef.current = engine;
    } catch (err) {
      engineRef.current = null;
      setEngineError(
        err instanceof Error && err.message
          ? err.message
          : '3D graphics (WebGL) could not start on this browser.',
      );
      return;
    }

    const mp = new ArenaMultiplayerClient();
    mpRef.current = mp;

    engine.setNetworkCallbacks({
      onLocalInput: (mx, my, guardHeld) => mp.sendCombatInput(mx, my, guardHeld),
      onLocalCommand: (cmd) => mp.sendCombatCommand(cmd),
      onSyncSnapshot: (snap) => mp.sendCombatSync(snap),
    });

    const unsub = mp.subscribe((evt: ServerEvent) => {
      if (evt.type === 'room:created' || evt.type === 'room:joined' || evt.type === 'room:state') {
        setMpError(null);
        setSearching(false);
        setRoom(evt.room);
        setMyRole(evt.you);
        if (evt.room.arenaChoice && evt.room.arenaChoice !== 'random') {
          engine.setArena(evt.room.arenaChoice);
        }
        if (evt.room.p1 && evt.room.p2) {
          engine.setMatchup(evt.room.p1.fighterId, evt.room.p2.fighterId, 'warlord');
        }
      } else if (evt.type === 'match:searching') {
        setMpError(null);
        setSearching(true);
      } else if (evt.type === 'match:cancelled') {
        setSearching(false);
      } else if (evt.type === 'match:found') {
        setMpError(null);
        setSearching(false);
        setRoom(evt.room);
        setMyRole(evt.you);
      } else if (evt.type === 'match:start') {
        setMpError(null);
        setSearching(false);
        setRematchRequested(false);
        setOpponentLeftMsg(null);
        setRoom(evt.room);
        setMyRole(evt.you);
        setIsOnlineMatch(true);
        tryLockLandscape();
        engine.startOnlineMatch(evt.you, evt.p1Fighter, evt.p2Fighter, evt.arenaId);
      } else if (evt.type === 'room:opponent_left') {
        setRoom(evt.room);
        setMyRole(evt.you);
        setRematchRequested(false);
        if (evt.wasFighting) {
          setOpponentLeftMsg('Your opponent disconnected from the 1v1 match.');
        } else {
          setMpError('Opponent left the lobby.');
        }
      } else if (evt.type === 'combat:input') {
        engine.setRemoteInput(evt.moveX, evt.moveY, evt.guardHeld);
      } else if (evt.type === 'combat:cmd') {
        engine.issueRemoteCommand(evt.cmd);
      } else if (evt.type === 'combat:sync') {
        engine.applySyncSnapshot(evt.state);
      } else if (evt.type === 'error') {
        setMpError(evt.message);
      }
    });

    const canvas = mount.querySelector('canvas');
    const handleLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleRestored = () => {
      setContextLost(false);
    };
    canvas?.addEventListener('webglcontextlost', handleLost);
    canvas?.addEventListener('webglcontextrestored', handleRestored);

    return () => {
      unsub();
      mp.disconnect();
      mpRef.current = null;
      canvas?.removeEventListener('webglcontextlost', handleLost);
      canvas?.removeEventListener('webglcontextrestored', handleRestored);
      engine.dispose();
      engineRef.current = null;
    };
  }, [tryLockLandscape, engineRetryCount]);

  // Sync matchup changes on title screen (1v1 only)
  useEffect(() => {
    if (hud.phase === 'title' && !room) {
      engineRef.current?.setMatchup(playerId, enemyId, difficulty);
    }
  }, [playerId, enemyId, difficulty, hud.phase, room]);

  // Toggle right-side full-body character showcase whenever the picker overlay is active
  const isPickerShowcase =
    hud.phase === 'title' &&
    !room &&
    (titleSubView === 'practiceSelect' || (titleSubView === 'home' && championsPickerOpen));
  useEffect(() => {
    engineRef.current?.setPickerShowcase(isPickerShowcase);
  }, [isPickerShowcase]);

  const handleRotateShowcase = useCallback((deltaYaw: number) => {
    engineRef.current?.rotateShowcase(deltaYaw);
  }, []);

  // Award coins when a match ends (+500 Win, +100 Loss)
  useEffect(() => {
    if (hud.phase === 'roundIntro' || hud.phase === 'fighting' || hud.phase === 'title') {
      if (hud.phase === 'roundIntro' || hud.phase === 'title') {
        matchRewardedRef.current = false;
        setLastMatchCoinsEarned(null);
      }
      return;
    }

    if (hud.phase === 'matchOver' && hud.matchWinner && !matchRewardedRef.current) {
      matchRewardedRef.current = true;
      const localRole = isOnlineMatch && myRole ? myRole : 'p1';
      const didLocalWin = localRole === 'p2' ? hud.matchWinner === 'enemy' : hud.matchWinner === 'player';
      const reward = didLocalWin ? WIN_COIN_REWARD : LOSS_COIN_REWARD;
      setLastMatchCoinsEarned(reward);
      setProgression((prev) => ({
        ...prev,
        coins: prev.coins + reward,
        wins: prev.wins + (didLocalWin ? 1 : 0),
        losses: prev.losses + (didLocalWin ? 0 : 1),
      }));
    }
  }, [hud.phase, hud.matchWinner, isOnlineMatch, myRole]);

  // Sync arena preview when browsing menus
  const handleSelectArena = useCallback((choice: ArenaChoice) => {
    setArenaChoice(choice);
    engineRef.current?.setArena(choice);
  }, []);

  const handleUnlockFighter = useCallback(
    (id: FighterId): boolean => {
      if (isFighterUnlocked(progression, id)) return true;
      const cost = FIGHTER_ROSTER[id].coinCost;
      if (progression.coins < cost) return false;
      setProgression((prev) => {
        if (isFighterUnlocked(prev, id) || prev.coins < cost) return prev;
        return {
          ...prev,
          coins: prev.coins - cost,
          unlockedFighters: [...prev.unlockedFighters, id],
        };
      });
      setPlayerId(id);
      return true;
    },
    [progression],
  );

  const handleRedeemCode = useCallback(
    async (rawCode: string): Promise<CodeRedeemResult> => {
      try {
        const res = await fetch('/api/codes/redeem', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: rawCode, playerName }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          code?: string;
          coinsAwarded?: number;
          claimedBy?: string;
          message?: string;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          refreshGlobalCodeStatus();
          return { ok: false, message: data.error || 'Unable to redeem code.' };
        }
        const awarded = typeof data.coinsAwarded === 'number' ? data.coinsAwarded : 0;
        const redeemedCode = data.code || rawCode.trim().toUpperCase();
        setProgression((prev) => ({
          ...prev,
          coins: prev.coins + awarded,
          redeemedCodes: prev.redeemedCodes.includes(redeemedCode)
            ? prev.redeemedCodes
            : [...prev.redeemedCodes, redeemedCode],
        }));
        if (redeemedCode === 'ARENA BATTLE') {
          setGlobalFirstCodeClaimed(true);
          setGlobalFirstCodeClaimer(data.claimedBy ?? playerName);
        }
        return { ok: true, message: data.message || `Claimed ${awarded.toLocaleString('en-US')} Coins!` };
      } catch {
        return { ok: false, message: 'Network error while checking code. Try again.' };
      }
    },
    [playerName, refreshGlobalCodeStatus],
  );

  const ensureUnlockedFighter = useCallback(
    (desired: FighterId): FighterId => (isFighterUnlocked(progression, desired) ? desired : 'amihan'),
    [progression],
  );

  const handleStartMatchWithEnemy = useCallback(
    (chosenEnemy: FighterId) => {
      if (!engineRef.current) {
        setRouletteTargetId(null);
        setEngineError((prev) => prev || '3D arena engine is not ready yet. Tap Retry to launch.');
        return;
      }
      const safePlayer = ensureUnlockedFighter(playerId);
      if (safePlayer !== playerId) {
        setPlayerId(safePlayer);
      }
      setEnemyId(chosenEnemy);
      setRouletteTargetId(null);
      tryLockLandscape();
      setIsOnlineMatch(false);
      setOpponentLeftMsg(null);
      matchRewardedRef.current = false;
      setLastMatchCoinsEarned(null);
      engineRef.current.startMatch(safePlayer, chosenEnemy, difficulty, arenaChoice, '1v1');
    },
    [playerId, difficulty, arenaChoice, tryLockLandscape, ensureUnlockedFighter],
  );

  const handleLaunchAiRoulette = useCallback(() => {
    if (!engineRef.current) {
      setEngineError((prev) => prev || '3D arena engine could not start. Tap Retry to launch.');
      return;
    }
    if (!isFighterUnlocked(progression, playerId)) return;
    if (enemyChoice !== 'random' && enemyChoice !== playerId) {
      setEnemyId(enemyChoice);
      setRouletteTargetId(enemyChoice);
      return;
    }
    const pool = FIGHTER_LIST.filter((f) => f.id !== playerId);
    const randomOpp = pool[Math.floor(Math.random() * pool.length)]?.id ?? 'pirena';
    setEnemyId(randomOpp);
    setRouletteTargetId(randomOpp);
  }, [progression, playerId, enemyChoice]);

  const handleStartMatch = useCallback(() => {
    handleStartMatchWithEnemy(enemyId);
  }, [handleStartMatchWithEnemy, enemyId]);

  // Keyboard M mute shortcut & Enter start on Practice 1v1 Select (only if unlocked & roulette closed)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'KeyM') {
        setMuted((prev) => {
          const next = !prev;
          engineRef.current?.setMuted(next);
          return next;
        });
      }
      if (hud.phase === 'title' && titleSubView === 'practiceSelect' && !rouletteTargetId && e.code === 'Enter') {
        if (isFighterUnlocked(progression, playerId)) {
          e.preventDefault();
          handleLaunchAiRoulette();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.phase, titleSubView, rouletteTargetId, progression, playerId, handleLaunchAiRoulette]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleRematch = useCallback(() => {
    if (isOnlineMatch) {
      setRematchRequested(true);
      mpRef.current?.requestRematch().catch((err: Error) => {
        setMpError(err.message);
      });
    } else {
      handleStartMatch();
    }
  }, [isOnlineMatch, handleStartMatch]);

  const handleReturnHome = useCallback(() => {
    if (isOnlineMatch || room || searching) {
      mpRef.current?.cancelMatch();
      mpRef.current?.leaveRoom();
    }
    setRoom(null);
    setMyRole(null);
    setSearching(false);
    setIsOnlineMatch(false);
    setRematchRequested(false);
    setOpponentLeftMsg(null);
    setTitleSubView('home');
    engineRef.current?.returnToTitle();
  }, [isOnlineMatch, room, searching]);

  const handleCreateLobby = useCallback(() => {
    setMpError(null);
    const safeId = ensureUnlockedFighter(playerId);
    if (safeId !== playerId) setPlayerId(safeId);
    mpRef.current?.createLobby(safeId, playerName, arenaChoice).catch((err: Error) => {
      setMpError(err.message);
    });
  }, [playerId, playerName, arenaChoice, ensureUnlockedFighter]);

  const handleJoinLobby = useCallback(
    (code: string) => {
      setMpError(null);
      const safeId = ensureUnlockedFighter(playerId);
      if (safeId !== playerId) setPlayerId(safeId);
      mpRef.current?.joinLobby(code, safeId, playerName).catch((err: Error) => {
        setMpError(err.message);
      });
    },
    [playerId, playerName, ensureUnlockedFighter],
  );

  const handleFindMatch = useCallback(() => {
    setMpError(null);
    const safeId = ensureUnlockedFighter(playerId);
    if (safeId !== playerId) setPlayerId(safeId);
    mpRef.current?.findMatch(safeId, playerName).catch((err: Error) => {
      setMpError(err.message);
    });
  }, [playerId, playerName, ensureUnlockedFighter]);

  const handleCancelFindMatch = useCallback(() => {
    mpRef.current?.cancelMatch();
    setSearching(false);
  }, []);

  const handleSelectLobbyFighter = useCallback(
    (id: FighterId) => {
      if (!isFighterUnlocked(progression, id)) return;
      setPlayerId(id);
      mpRef.current?.selectFighter(id).catch((err: Error) => {
        setMpError(err.message);
      });
    },
    [progression],
  );

  const handleSelectLobbyArena = useCallback((choice: ArenaChoice) => {
    setArenaChoice(choice);
    engineRef.current?.setArena(choice);
    mpRef.current?.selectArena(choice).catch((err: Error) => {
      setMpError(err.message);
    });
  }, []);

  const handleToggleReady = useCallback((ready: boolean) => {
    mpRef.current?.setReady(ready).catch((err: Error) => {
      setMpError(err.message);
    });
  }, []);

  const handleLeaveRoom = useCallback(() => {
    mpRef.current?.leaveRoom();
    setRoom(null);
    setMyRole(null);
    setMpError(null);
  }, []);

  const handleMove = useCallback((x: number, y: number) => {
    engineRef.current?.setVirtualInput({ moveX: x, moveY: y });
  }, []);

  const handleCommand = useCallback((cmd: CombatCommand) => {
    engineRef.current?.issueCommand(cmd);
  }, []);

  const handleGuardChange = useCallback((held: boolean) => {
    engineRef.current?.setVirtualInput({ guardHeld: held });
  }, []);

  return (
    <main
      className="relative h-screen w-screen overflow-hidden bg-[#06070c]"
      style={
        isPortrait
          ? {
              width: `${viewport.h}px`,
              height: `${viewport.w}px`,
              position: 'fixed',
              top: 0,
              left: `${viewport.w}px`,
              transform: 'rotate(90deg)',
              transformOrigin: 'top left',
            }
          : undefined
      }
    >
      {/* Isolated WebGL mount container */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full touch-none" />

      {(contextLost || engineError) && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#06070c]/95 p-6 text-center">
          <div className="w-full max-w-sm rounded-2xl border border-amber-300/35 bg-[#0b1020] p-6 shadow-2xl">
            <h2 className="font-display text-xl font-bold text-white">
              {contextLost ? 'Graphics Context Interrupted' : 'Unable to Start 3D Arena'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-zinc-300">
              {contextLost
                ? 'WebGL rendering was paused by your browser. Tap Retry to restore the arena.'
                : engineError || 'Enable hardware acceleration or WebGL in your browser, then tap Retry.'}
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setContextLost(false);
                  setEngineError(null);
                  setEngineRetryCount((c) => c + 1);
                }}
                className="font-display h-9 flex-1 rounded-lg bg-gradient-to-r from-[#1a439c] to-[#0a1c47] text-xs font-extrabold tracking-wider text-white uppercase"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="font-display h-9 flex-1 rounded-lg border border-white/20 bg-[#131829] text-xs font-bold tracking-wider text-zinc-200 uppercase"
              >
                Reload
              </button>
            </div>
          </div>
        </div>
      )}

      {hud.phase === 'title' ? (
        titleSubView === 'home' ? (
          <HomeOverlay
            previewId={playerId}
            playerName={playerName}
            difficulty={difficulty}
            muted={muted}
            showTouchControls={showTouchControls}
            isPortraitRotated={isPortrait}
            progression={progression}
            globalFirstCodeClaimed={globalFirstCodeClaimed}
            globalFirstCodeClaimer={globalFirstCodeClaimer}
            onChangePreview={setPlayerId}
            onChangePlayerName={setPlayerName}
            onChangeDifficulty={setDifficulty}
            onToggleMute={handleToggleMute}
            onToggleTouchControls={() => setShowTouchControls((v) => !v)}
            onUnlockFighter={handleUnlockFighter}
            onRedeemCode={handleRedeemCode}
            onRotateShowcase={handleRotateShowcase}
            onChampionsOpenChange={setChampionsPickerOpen}
            onGoGlobal1v1={() => {
              setMpError(null);
              if (!isFighterUnlocked(progression, playerId)) {
                setPlayerId('amihan');
              }
              setTitleSubView('global1v1');
            }}
            onGoPractice={() => {
              setTitleSubView('practiceSelect');
            }}
            onPlayWithRoulette={handleLaunchAiRoulette}
          />
        ) : titleSubView === 'global1v1' ? (
          <GlobalLobbyOverlay
            selectedFighter={playerId}
            playerName={playerName}
            arenaChoice={arenaChoice}
            room={room}
            myRole={myRole}
            searching={searching}
            errorMsg={mpError}
            progression={progression}
            onBackHome={() => {
              setMpError(null);
              setTitleSubView('home');
            }}
            onChangePlayerName={setPlayerName}
            onSelectLocalFighter={handleSelectLobbyFighter}
            onSelectLobbyArena={handleSelectLobbyArena}
            onUnlockFighter={handleUnlockFighter}
            onCreateLobby={handleCreateLobby}
            onJoinLobby={handleJoinLobby}
            onFindMatch={handleFindMatch}
            onCancelFindMatch={handleCancelFindMatch}
            onToggleReady={handleToggleReady}
            onLeaveRoom={handleLeaveRoom}
          />
        ) : (
          <TitleOverlay
            playerId={playerId}
            enemyChoice={enemyChoice}
            arenaChoice={arenaChoice}
            difficulty={difficulty}
            muted={muted}
            isPortraitRotated={isPortrait}
            progression={progression}
            onSelectPlayer={setPlayerId}
            onSelectEnemy={setEnemyChoice}
            onSelectArena={handleSelectArena}
            onSelectDifficulty={setDifficulty}
            onUnlockFighter={handleUnlockFighter}
            onRotateShowcase={handleRotateShowcase}
            onToggleMute={handleToggleMute}
            onBackHome={() => setTitleSubView('home')}
            onStart={handleLaunchAiRoulette}
          />
        )
      ) : (
        <CombatHud
          hud={hud}
          muted={muted}
          showTouchControls={showTouchControls}
          isPortraitRotated={isPortrait}
          localRole={isOnlineMatch && myRole ? myRole : 'p1'}
          isOnline={isOnlineMatch}
          rematchRequested={rematchRequested}
          opponentLeftMsg={opponentLeftMsg}
          coinsEarned={lastMatchCoinsEarned}
          onToggleMute={handleToggleMute}
          onToggleTouchControls={() => setShowTouchControls((v) => !v)}
          onTogglePause={() => engineRef.current?.togglePause()}
          onRematch={handleRematch}
          onReturnTitle={handleReturnHome}
          onMove={handleMove}
          onCommand={handleCommand}
          onGuardChange={handleGuardChange}
        />
      )}

      {/* Spinning AI Opponent Names + Power Strike Roulette / VS Matchup Screen */}
      {hud.phase === 'title' && rouletteTargetId && (
        <AiOpponentRoulette
          playerId={playerId}
          targetEnemyId={rouletteTargetId}
          arenaChoice={arenaChoice}
          isManualChoice={enemyChoice !== 'random' && enemyChoice === rouletteTargetId}
          onComplete={handleStartMatchWithEnemy}
        />
      )}
    </main>
  );
}
