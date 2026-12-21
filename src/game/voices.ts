import { FighterId } from './types';
export { VoiceManager, VoiceManager as VoiceLineManager, voiceManager } from './audio';
export type { VoiceActionType, VoiceQueueItem } from './audio';

export type CharacterActionKey =
  | 'light1'
  | 'light2'
  | 'light3'
  | 'heavy'
  | 'special'
  | 'ability1'
  | 'ability2'
  | 'beam'
  | 'outburst'
  | 'ultimate'
  | 'finisher'
  | 'death'
  | 'bark'
  | 'victory';

export interface VoiceMappingEntry {
  fighterId: FighterId;
  actionKey: CharacterActionKey;
  label: string;
  url: string;
}

