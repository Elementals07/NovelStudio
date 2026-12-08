export interface RelationshipType {
  id: string;
  novelId: string | null;
  name: string;
  forwardLabel: string;
  inverseLabel: string;
  isSymmetric: boolean;
  category: string;
}

export interface RelationshipRecord {
  id: string;
  novelId: string;
  sourceEntityId: string;
  sourceEntityName: string;
  sourceEntityTypeId: string;
  targetEntityId: string;
  targetEntityName: string;
  targetEntityTypeId: string;
  relationshipTypeId: string;
  relationshipTypeName: string;
  forwardLabel: string;
  inverseLabel: string;
  isSymmetric: boolean;
  category: string;
  description: string;
  startEvent: string;
  endEvent: string;
  status: string;
  strength: number;
  notes: string;
  createdAt: string;
}

export interface EntityRelationshipView {
  relationship: RelationshipRecord;
  direction: 'outgoing' | 'incoming';
  otherEntityId: string;
  otherEntityName: string;
  displayLabel: string;
}
