export type NovelStatus = 'Planning' | 'Drafting' | 'Revising' | 'On Hold' | 'Completed';

export interface Novel {
  id: string;
  title: string;
  synopsis: string;
  genre: string;
  status: NovelStatus;
  language: string;
  targetAudience: string;
  tags: string[];
  customMetadata: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface CreateNovelInput {
  title: string;
  synopsis?: string;
  genre?: string;
  status?: NovelStatus;
  language?: string;
  targetAudience?: string;
  tags?: string[];
}

export interface UpdateNovelInput {
  title?: string;
  synopsis?: string;
  genre?: string;
  status?: NovelStatus;
  language?: string;
  targetAudience?: string;
  tags?: string[];
  customMetadata?: Record<string, string>;
}

export interface NovelStats {
  characters: number;
  worldEntities: number;
  progressionSystems: number;
  relationships: number;
  storyArcs: number;
  timelineEvents: number;
  unresolvedForeshadowing: number;
  documents: number;
}

export interface RecentEntityItem {
  id: string;
  name: string;
  typeName: string;
  updatedAt: string;
}
