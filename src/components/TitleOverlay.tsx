import React from 'react';
import { PlayerProgression } from '../game/progression';
import { ArenaChoice, Difficulty, FighterId } from '../game/types';
import { ScreenshotCharacterPicker } from './ScreenshotCharacterPicker';

interface TitleOverlayProps {
  playerId: FighterId;
  enemyChoice: FighterId | 'random';
  arenaChoice: ArenaChoice;
  difficulty: Difficulty;
  muted: boolean;
  isPortraitRotated?: boolean;
  progression: PlayerProgression;
  onSelectPlayer: (id: FighterId) => void;
  onSelectEnemy: (choice: FighterId | 'random') => void;
  onSelectArena: (choice: ArenaChoice) => void;
  onSelectDifficulty: (d: Difficulty) => void;
  onUnlockFighter: (id: FighterId) => boolean;
  onRotateShowcase?: (deltaYaw: number) => void;
  onToggleMute: () => void;
  onBackHome: () => void;
  onStart: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  playerId,
  enemyChoice,
  arenaChoice,
  difficulty,
  muted,
  isPortraitRotated = false,
  progression,
  onSelectPlayer,
  onSelectEnemy,
  onSelectArena,
  onSelectDifficulty,
  onUnlockFighter,
  onRotateShowcase,
  onToggleMute,
  onBackHome,
  onStart,
}) => {
  return (
    <ScreenshotCharacterPicker
      selectedId={playerId}
      enemyChoice={enemyChoice}
      progression={progression}
      muted={muted}
      showMatchSettings
      arenaChoice={arenaChoice}
      difficulty={difficulty}
      defaultOpenDrawer={null}
      isPortraitRotated={isPortraitRotated}
      onSelectFighter={onSelectPlayer}
      onSelectEnemy={onSelectEnemy}
      onUnlockFighter={onUnlockFighter}
      onSelectArena={onSelectArena}
      onSelectDifficulty={onSelectDifficulty}
      onRotateShowcase={onRotateShowcase}
      onToggleMute={onToggleMute}
      onBack={onBackHome}
      onPlay={onStart}
    />
  );
};
