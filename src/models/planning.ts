export interface StoryArc {
  id: string;
  novelId: string;
  parentArcId: string | null;
  name: string;
  summary: string;
  centralConflict: string;
  mainObjective: string;
  beginningConditions: string;
  expectedOutcome: string;
  consequences: string;
  status: string;
  estimatedChapterRange: string;
  sortOrder: number;
  linkedEntityIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface TimelineEvent {
  id: string;
  novelId: string;
  title: string;
  description: string;
  dateLabel: string;
  isApproximate: boolean;
  duration: string;
  locationEntityId: string | null;
  locationName?: string | null;
  arcId: string | null;
  arcName?: string | null;
  consequences: string;
  sortOrder: number;
  linkedEntityIds: string[];
  createdAt: string;
}

export interface ForeshadowingEntry {
  id: string;
  novelId: string;
  name: string;
  initialClue: string;
  setupLocation: string;
  setupEventId: string | null;
  expectedPayoff: string;
  payoffEventId: string | null;
  status: string;
  notes: string;
  linkedEntityIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface TermEntry {
  id: string;
  novelId: string;
  term: string;
  definition: string;
  category: string;
  aliases: string[];
  firstAppearance: string;
  sortOrder: number | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}
