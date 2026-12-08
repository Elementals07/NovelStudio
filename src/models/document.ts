export interface DocumentFolder {
  id: string;
  novelId: string;
  parentFolderId: string | null;
  name: string;
  sortOrder: number;
}

export interface DocumentRecord {
  id: string;
  novelId: string;
  folderId: string | null;
  title: string;
  contentMarkdown: string;
  tags: string[];
  linkedEntityIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface GlobalSearchResult {
  id: string;
  novelId: string;
  novelTitle: string;
  kind: 'character' | 'entity' | 'document' | 'arc' | 'event' | 'foreshadowing' | 'term';
  title: string;
  subtitle: string;
  section: 'characters' | 'world' | 'documents' | 'planning' | 'timeline' | 'foreshadowing' | 'terms';
}
