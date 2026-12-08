export type AttributeValueType = 'text' | 'number' | 'select' | 'boolean';

export interface EntityType {
  id: string;
  novelId: string | null;
  name: string;
  slug: string;
  categoryGroup: string;
  isSystem: boolean;
  sortOrder: number;
}

export interface AttributeDefinition {
  id: string;
  entityTypeId: string;
  name: string;
  key: string;
  valueType: AttributeValueType;
  options: string[];
  sortOrder: number;
}

export interface EntityRecord {
  id: string;
  novelId: string;
  entityTypeId: string;
  entityTypeName?: string;
  name: string;
  aliases: string[];
  summary: string;
  status: string;
  tags: string[];
  imageData: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEntityInput {
  novelId: string;
  entityTypeId: string;
  name: string;
  aliases?: string[];
  summary?: string;
  status?: string;
  tags?: string[];
}

export interface UpdateEntityInput {
  name?: string;
  aliases?: string[];
  summary?: string;
  status?: string;
  tags?: string[];
  imageData?: string | null;
}
