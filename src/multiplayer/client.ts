import type { CombatCommand } from '../game/engine';
import type { ArenaChoice, ArenaId, FighterActionState, FighterId, GamePhase } from '../game/types';

export type PlayerRole = 'p1' | 'p2';
export type RoomMode = 'private' | 'matchmake';

export interface RoomPlayerSummary {
  name: string;
  fighterId: FighterId;
  ready: boolean;
  rematch: boolean;
}

export interface RoomState {
  code: string;
  mode: RoomMode;
  status: 'waiting' | 'fighting';
  arenaChoice?: ArenaChoice;
  p1: RoomPlayerSummary | null;
  p2: RoomPlayerSummary | null;
}

export interface NetworkMatchSnapshot {
  phase: GamePhase;
  round: number;
  roundTimer: number;
  playerRounds: number;
  enemyRounds: number;
  matchWinner: 'player' | 'enemy' | null;
  finishHimWinner: 'player' | 'enemy' | null;
  bannerText: string | null;
  bannerSubtext: string | null;
  p1: {
    x: number;
    z: number;
    airY: number;
    yaw: number;
    hp: number;
    energy: number;
    revenge: number;
    guardMeter: number;
    state: FighterActionState;
    isTransformed?: boolean;
  };
  p2: {
    x: number;
    z: number;
    airY: number;
    yaw: number;
    hp: number;
    energy: number;
    revenge: number;
    guardMeter: number;
    state: FighterActionState;
    isTransformed?: boolean;
  };
  beamClash?: {
    active: boolean;
    balance: number;
    timer: number;
    maxDuration: number;
    playerTaps: number;
    enemyTaps: number;
  };
}

export type ServerEvent =
  | { type: 'session:welcome'; id: string }
  | { type: 'room:created'; room: RoomState; you: PlayerRole }
  | { type: 'room:joined'; room: RoomState; you: PlayerRole }
  | { type: 'room:state'; room: RoomState; you: PlayerRole }
  | { type: 'room:opponent_left'; wasFighting: boolean; leavingRole: PlayerRole | null; room: RoomState; you: PlayerRole }
  | { type: 'match:searching'; queueSize: number }
  | { type: 'match:cancelled' }
  | { type: 'match:found'; room: RoomState; you: PlayerRole }
  | { type: 'match:start'; code: string; p1Fighter: FighterId; p2Fighter: FighterId; arenaId?: ArenaId; room: RoomState; you: PlayerRole }
  | { type: 'combat:input'; role: PlayerRole; moveX: number; moveY: number; guardHeld: boolean }
  | { type: 'combat:cmd'; role: PlayerRole; cmd: CombatCommand }
  | { type: 'combat:sync'; state: NetworkMatchSnapshot }
  | { type: 'error'; message: string };

export class ArenaMultiplayerClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<(event: ServerEvent) => void>();
  private openPromise: Promise<void> | null = null;

  public connect(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    if (this.openPromise) {
      return this.openPromise;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;

    this.openPromise = new Promise((resolve, reject) => {
      const socket = new WebSocket(url);
      this.ws = socket;

      const onOpen = () => {
        socket.removeEventListener('open', onOpen);
        socket.removeEventListener('error', onErr);
        this.openPromise = null;
        resolve();
      };

      const onErr = () => {
        socket.removeEventListener('open', onOpen);
        socket.removeEventListener('error', onErr);
        this.openPromise = null;
        reject(new Error('Could not connect to multiplayer server.'));
      };

      socket.addEventListener('open', onOpen);
      socket.addEventListener('error', onErr);

      socket.addEventListener('message', (evt) => {
        try {
          const data = JSON.parse(String(evt.data)) as ServerEvent;
          this.listeners.forEach((cb) => cb(data));
        } catch {
          // Ignore malformed frame
        }
      });

      socket.addEventListener('close', () => {
        if (this.ws === socket) {
          this.ws = null;
        }
      });
    });

    return this.openPromise;
  }

  public isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  public subscribe(listener: (event: ServerEvent) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private async send(payload: Record<string, unknown>) {
    if (!this.isConnected()) {
      await this.connect();
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public sendImmediate(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public createLobby(fighterId: FighterId, name: string, arenaChoice: ArenaChoice = 'lireo') {
    return this.send({ type: 'lobby:create', fighterId, name, arenaChoice });
  }

  public joinLobby(code: string, fighterId: FighterId, name: string) {
    return this.send({ type: 'lobby:join', code, fighterId, name });
  }

  public findMatch(fighterId: FighterId, name: string) {
    return this.send({ type: 'match:find', fighterId, name });
  }

  public cancelMatch() {
    this.sendImmediate({ type: 'match:cancel' });
  }

  public selectFighter(fighterId: FighterId) {
    return this.send({ type: 'lobby:select_fighter', fighterId });
  }

  public selectArena(arenaChoice: ArenaChoice) {
    return this.send({ type: 'lobby:select_arena', arenaChoice });
  }

  public setReady(ready: boolean) {
    return this.send({ type: 'lobby:ready', ready });
  }

  public requestRematch() {
    return this.send({ type: 'lobby:rematch' });
  }

  public leaveRoom() {
    this.sendImmediate({ type: 'lobby:leave' });
  }

  public sendCombatInput(moveX: number, moveY: number, guardHeld: boolean) {
    this.sendImmediate({ type: 'combat:input', moveX, moveY, guardHeld });
  }

  public sendCombatCommand(cmd: CombatCommand) {
    this.sendImmediate({ type: 'combat:cmd', cmd });
  }

  public sendCombatSync(state: NetworkMatchSnapshot) {
    this.sendImmediate({ type: 'combat:sync', state });
  }

  public disconnect() {
    this.openPromise = null;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
