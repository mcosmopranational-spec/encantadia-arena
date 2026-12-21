import { FIGHTER_ROSTER, FighterId } from './types';

export const FREE_STARTER_FIGHTERS: readonly FighterId[] = ['amihan', 'pirena', 'danaya', 'alena'];

export const WIN_COIN_REWARD = 500;
export const LOSS_COIN_REWARD = 100;

export interface PlayerProgression {
  coins: number;
  unlockedFighters: FighterId[];
  redeemedCodes: string[];
  wins: number;
  losses: number;
}

const STORAGE_KEY = 'encantadia_elements_profile_v1';

const DEFAULT_PROGRESSION: PlayerProgression = {
  coins: 0,
  unlockedFighters: [...FREE_STARTER_FIGHTERS],
  redeemedCodes: [],
  wins: 0,
  losses: 0,
};

function sanitizeUnlocked(list: unknown): FighterId[] {
  const valid = new Set<FighterId>(FREE_STARTER_FIGHTERS);
  if (Array.isArray(list)) {
    for (const item of list) {
      if (typeof item === 'string' && item in FIGHTER_ROSTER) {
        valid.add(item as FighterId);
      }
    }
  }
  return Array.from(valid);
}

export function loadProgression(): PlayerProgression {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESSION, unlockedFighters: [...FREE_STARTER_FIGHTERS] };
    const parsed = JSON.parse(raw) as Partial<PlayerProgression>;
    return {
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) && parsed.coins >= 0 ? Math.floor(parsed.coins) : 0,
      unlockedFighters: sanitizeUnlocked(parsed.unlockedFighters),
      redeemedCodes: Array.isArray(parsed.redeemedCodes)
        ? parsed.redeemedCodes.filter((c): c is string => typeof c === 'string')
        : [],
      wins: typeof parsed.wins === 'number' && parsed.wins >= 0 ? Math.floor(parsed.wins) : 0,
      losses: typeof parsed.losses === 'number' && parsed.losses >= 0 ? Math.floor(parsed.losses) : 0,
    };
  } catch {
    return { ...DEFAULT_PROGRESSION, unlockedFighters: [...FREE_STARTER_FIGHTERS] };
  }
}

export function saveProgression(prog: PlayerProgression): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
  } catch {
    // Ignore storage quota errors
  }
}

export function isFighterUnlocked(prog: PlayerProgression, id: FighterId): boolean {
  if (FIGHTER_ROSTER[id].coinCost <= 0) return true;
  return prog.unlockedFighters.includes(id);
}

export function formatCoins(amount: number): string {
  if (amount >= 1_000_000_000) {
    const val = amount / 1_000_000_000;
    return `${Number.isInteger(val) ? val : val.toFixed(2).replace(/\.?0+$/, '')}B`;
  }
  if (amount >= 1_000_000) {
    const val = amount / 1_000_000;
    return `${Number.isInteger(val) ? val : val.toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (amount >= 10_000) {
    const val = amount / 1_000;
    return `${Number.isInteger(val) ? val : val.toFixed(1).replace(/\.0$/, '')}K`;
  }
  return amount.toLocaleString('en-US');
}

export function formatFullCoins(amount: number): string {
  return Math.max(0, Math.floor(amount)).toLocaleString('en-US');
}
