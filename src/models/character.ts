import type { EntityRecord } from './entity';

export interface CharacterProfile {
  entityId: string;
  gender: string;
  age: string;
  species: string;
  appearance: string;
  background: string;
  biography: string;
  personalityTraits: string;
  behavior: string;
  strengths: string;
  weaknesses: string;
  motivations: string;
  fears: string;
  beliefs: string;
  personalGoals: string;
  storyRole: string;
  affiliation: string;
  firstAppearance: string;
  characterArc: string;
  secrets: string;
}

export interface CharacterRecord extends EntityRecord {
  profile: CharacterProfile;
}

export interface CreateCharacterInput {
  novelId: string;
  name: string;
  aliases?: string[];
  summary?: string;
  status?: string;
  tags?: string[];
  imageData?: string | null;
  profile?: Partial<Omit<CharacterProfile, 'entityId'>>;
}

export interface UpdateCharacterInput {
  name?: string;
  aliases?: string[];
  summary?: string;
  status?: string;
  tags?: string[];
  imageData?: string | null;
  profile?: Partial<Omit<CharacterProfile, 'entityId'>>;
}
