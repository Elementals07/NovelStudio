export interface ProgressionSystem {
  id: string;
  novelId: string;
  name: string;
  description: string;
  usesLevels: boolean;
  usesSubStages: boolean;
  subStages: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ProgressionRank {
  id: string;
  systemId: string;
  sortOrder: number;
  rankNumber: number;
  name: string;
  description: string;
  requirements: string;
  breakthroughConditions: string;
  benefits: string;
  limitations: string;
  unlockableAbilities: string[];
}

export interface CharacterProgressionTrack {
  id: string;
  characterId: string;
  characterName?: string;
  systemId: string;
  systemName?: string;
  currentRankId: string | null;
  currentRankName?: string | null;
  currentRankSortOrder?: number | null;
  currentRankNumber?: number | null;
  currentSubStage: string;
  currentLevel: number | null;
  notes: string;
}

export interface ProgressionEvent {
  id: string;
  trackId: string;
  previousRankId: string | null;
  previousRankName?: string | null;
  newRankId: string | null;
  newRankName?: string | null;
  previousLevel: number | null;
  newLevel: number | null;
  eventDateOrArc: string;
  isFailedAttempt: boolean;
  requirementsFulfilled: string;
  abilitiesUnlocked: string;
  attributeChanges: string;
  equipmentChanges: string;
  costsConsequences: string;
  notes: string;
  sortOrder: number;
  createdAt: string;
}
