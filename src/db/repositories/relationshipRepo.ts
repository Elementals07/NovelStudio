import type { Database, SqlValue } from 'sql.js';
import type {
  EntityRelationshipView,
  RelationshipRecord,
  RelationshipType,
} from '../../models/relationship';
import { schedulePersist } from '../database';

function rowToRelationshipType(row: Record<string, SqlValue>): RelationshipType {
  return {
    id: String(row.id),
    novelId: row.novel_id ? String(row.novel_id) : null,
    name: String(row.name),
    forwardLabel: String(row.forward_label),
    inverseLabel: String(row.inverse_label),
    isSymmetric: Number(row.is_symmetric) === 1,
    category: String(row.category ?? 'General'),
  };
}

function rowToRelationship(row: Record<string, SqlValue>): RelationshipRecord {
  return {
    id: String(row.id),
    novelId: String(row.novel_id),
    sourceEntityId: String(row.source_entity_id),
    sourceEntityName: String(row.source_entity_name ?? ''),
    sourceEntityTypeId: String(row.source_entity_type_id ?? ''),
    targetEntityId: String(row.target_entity_id),
    targetEntityName: String(row.target_entity_name ?? ''),
    targetEntityTypeId: String(row.target_entity_type_id ?? ''),
    relationshipTypeId: String(row.relationship_type_id),
    relationshipTypeName: String(row.relationship_type_name ?? ''),
    forwardLabel: String(row.forward_label ?? ''),
    inverseLabel: String(row.inverse_label ?? ''),
    isSymmetric: Number(row.is_symmetric) === 1,
    category: String(row.category ?? 'General'),
    description: String(row.description ?? ''),
    startEvent: String(row.start_event ?? ''),
    endEvent: String(row.end_event ?? ''),
    status: String(row.status ?? 'Active'),
    strength: Number(row.strength ?? 3),
    notes: String(row.notes ?? ''),
    createdAt: String(row.created_at),
  };
}

export function listRelationshipTypes(
  db: Database,
  novelId: string
): RelationshipType[] {
  const stmt = db.prepare(
    `SELECT * FROM relationship_types
     WHERE novel_id IS NULL OR novel_id = ?
     ORDER BY category ASC, name ASC`
  );
  stmt.bind([novelId]);
  const list: RelationshipType[] = [];
  while (stmt.step()) {
    list.push(rowToRelationshipType(stmt.getAsObject()));
  }
  stmt.free();
  return list;
}

export function createRelationshipType(
  db: Database,
  input: {
    novelId: string;
    name: string;
    forwardLabel: string;
    inverseLabel: string;
    isSymmetric?: boolean;
    category?: string;
  }
): RelationshipType {
  const name = input.name.trim();
  const forwardLabel = input.forwardLabel.trim();
  const inverseLabel = input.inverseLabel.trim() || forwardLabel;
  if (!name || !forwardLabel) {
    throw new Error('Relationship type name and forward label are required.');
  }
  const id = `rt-custom-${crypto.randomUUID()}`;
  const isSymmetric = input.isSymmetric ? 1 : 0;
  const category = input.category?.trim() || 'General';

  const stmt = db.prepare(
    `INSERT INTO relationship_types (
      id, novel_id, name, forward_label, inverse_label, is_symmetric, category
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run([id, input.novelId, name, forwardLabel, inverseLabel, isSymmetric, category]);
  stmt.free();
  schedulePersist();

  return {
    id,
    novelId: input.novelId,
    name,
    forwardLabel,
    inverseLabel,
    isSymmetric: isSymmetric === 1,
    category,
  };
}

const BASE_SELECT = `
  SELECT r.*,
         se.name AS source_entity_name,
         se.entity_type_id AS source_entity_type_id,
         te.name AS target_entity_name,
         te.entity_type_id AS target_entity_type_id,
         rt.name AS relationship_type_name,
         rt.forward_label,
         rt.inverse_label,
         rt.is_symmetric,
         rt.category
  FROM relationships r
  JOIN entities se ON se.id = r.source_entity_id
  JOIN entities te ON te.id = r.target_entity_id
  JOIN relationship_types rt ON rt.id = r.relationship_type_id
`;

export function listRelationships(
  db: Database,
  novelId: string,
  filters?: { category?: string; relationshipTypeId?: string }
): RelationshipRecord[] {
  const clauses = ['r.novel_id = ?'];
  const params: SqlValue[] = [novelId];

  if (filters?.category) {
    clauses.push('rt.category = ?');
    params.push(filters.category);
  }
  if (filters?.relationshipTypeId) {
    clauses.push('r.relationship_type_id = ?');
    params.push(filters.relationshipTypeId);
  }

  const stmt = db.prepare(
    `${BASE_SELECT} WHERE ${clauses.join(' AND ')} ORDER BY r.created_at DESC`
  );
  stmt.bind(params);
  const list: RelationshipRecord[] = [];
  while (stmt.step()) {
    list.push(rowToRelationship(stmt.getAsObject()));
  }
  stmt.free();
  return list;
}

export function listRelationshipsForEntity(
  db: Database,
  entityId: string
): EntityRelationshipView[] {
  const stmt = db.prepare(
    `${BASE_SELECT}
     WHERE r.source_entity_id = ? OR r.target_entity_id = ?
     ORDER BY r.created_at DESC`
  );
  stmt.bind([entityId, entityId]);
  const views: EntityRelationshipView[] = [];
  while (stmt.step()) {
    const rel = rowToRelationship(stmt.getAsObject());
    const isOutgoing = rel.sourceEntityId === entityId;
    views.push({
      relationship: rel,
      direction: isOutgoing ? 'outgoing' : 'incoming',
      otherEntityId: isOutgoing ? rel.targetEntityId : rel.sourceEntityId,
      otherEntityName: isOutgoing ? rel.targetEntityName : rel.sourceEntityName,
      displayLabel: isOutgoing ? rel.forwardLabel : rel.inverseLabel,
    });
  }
  stmt.free();
  return views;
}

export function createRelationship(
  db: Database,
  input: {
    novelId: string;
    sourceEntityId: string;
    targetEntityId: string;
    relationshipTypeId: string;
    description?: string;
    startEvent?: string;
    endEvent?: string;
    status?: string;
    strength?: number;
    notes?: string;
  }
): RelationshipRecord {
  if (input.sourceEntityId === input.targetEntityId) {
    throw new Error('An entity cannot have a relationship with itself.');
  }

  // Enforce single-edge invariant: if symmetric, also block reverse duplicate
  const rtStmt = db.prepare(`SELECT is_symmetric FROM relationship_types WHERE id = ?`);
  rtStmt.bind([input.relationshipTypeId]);
  const rtRow = rtStmt.step() ? rtStmt.getAsObject() : null;
  rtStmt.free();
  if (!rtRow) throw new Error('Relationship type not found.');

  if (Number(rtRow.is_symmetric) === 1) {
    const revStmt = db.prepare(
      `SELECT id FROM relationships
       WHERE relationship_type_id = ?
         AND ((source_entity_id = ? AND target_entity_id = ?)
           OR (source_entity_id = ? AND target_entity_id = ?))`
    );
    revStmt.bind([
      input.relationshipTypeId,
      input.sourceEntityId,
      input.targetEntityId,
      input.targetEntityId,
      input.sourceEntityId,
    ]);
    const hasDup = revStmt.step();
    revStmt.free();
    if (hasDup) {
      throw new Error('A symmetric relationship of this type already exists between these entities.');
    }
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const stmt = db.prepare(
    `INSERT INTO relationships (
      id, novel_id, source_entity_id, target_entity_id, relationship_type_id,
      description, start_event, end_event, status, strength, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run([
    id,
    input.novelId,
    input.sourceEntityId,
    input.targetEntityId,
    input.relationshipTypeId,
    input.description ?? '',
    input.startEvent ?? '',
    input.endEvent ?? '',
    input.status ?? 'Active',
    input.strength ?? 3,
    input.notes ?? '',
    now,
  ]);
  stmt.free();
  schedulePersist();

  return listRelationships(db, input.novelId).find((r) => r.id === id)!;
}

export function deleteRelationship(db: Database, id: string): void {
  const stmt = db.prepare(`DELETE FROM relationships WHERE id = ?`);
  stmt.run([id]);
  stmt.free();
  schedulePersist();
}
