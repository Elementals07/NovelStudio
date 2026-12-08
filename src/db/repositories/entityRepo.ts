import type { Database, SqlValue } from 'sql.js';
import type {
  AttributeDefinition,
  AttributeValueType,
  CreateEntityInput,
  EntityRecord,
  EntityType,
  UpdateEntityInput,
} from '../../models/entity';
import { schedulePersist } from '../database';

function parseJson<T>(raw: SqlValue | undefined, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function rowToEntityType(row: Record<string, SqlValue>): EntityType {
  return {
    id: String(row.id),
    novelId: row.novel_id ? String(row.novel_id) : null,
    name: String(row.name),
    slug: String(row.slug),
    categoryGroup: String(row.category_group ?? 'World'),
    isSystem: Number(row.is_system) === 1,
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function rowToAttributeDef(row: Record<string, SqlValue>): AttributeDefinition {
  return {
    id: String(row.id),
    entityTypeId: String(row.entity_type_id),
    name: String(row.name),
    key: String(row.key),
    valueType: String(row.value_type ?? 'text') as AttributeValueType,
    options: parseJson<string[]>(row.options_json, []),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function rowToEntity(row: Record<string, SqlValue>): EntityRecord {
  return {
    id: String(row.id),
    novelId: String(row.novel_id),
    entityTypeId: String(row.entity_type_id),
    entityTypeName: row.entity_type_name ? String(row.entity_type_name) : undefined,
    name: String(row.name),
    aliases: parseJson<string[]>(row.aliases_json, []),
    summary: String(row.summary ?? ''),
    status: String(row.status ?? 'Active'),
    tags: parseJson<string[]>(row.tags_json, []),
    imageData: row.image_data ? String(row.image_data) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function listEntityTypes(
  db: Database,
  novelId: string,
  options?: { excludeCharacter?: boolean }
): EntityType[] {
  const filterChar = options?.excludeCharacter ? "AND id != 'sys-character'" : '';
  const stmt = db.prepare(
    `SELECT * FROM entity_types
     WHERE (novel_id IS NULL OR novel_id = ?) ${filterChar}
     ORDER BY sort_order ASC, name ASC`
  );
  stmt.bind([novelId]);
  const list: EntityType[] = [];
  while (stmt.step()) {
    list.push(rowToEntityType(stmt.getAsObject()));
  }
  stmt.free();
  return list;
}

export function createCustomEntityType(
  db: Database,
  novelId: string,
  input: { name: string; categoryGroup?: string }
): EntityType {
  const name = input.name.trim();
  if (!name) throw new Error('Category name cannot be empty.');
  const id = `custom-${crypto.randomUUID()}`;
  const slug = slugify(name) || id;
  const categoryGroup = input.categoryGroup?.trim() || 'Custom';
  const sortOrder = 100;

  const stmt = db.prepare(
    `INSERT INTO entity_types (id, novel_id, name, slug, category_group, is_system, sort_order)
     VALUES (?, ?, ?, ?, ?, 0, ?)`
  );
  stmt.run([id, novelId, name, slug, categoryGroup, sortOrder]);
  stmt.free();
  schedulePersist();

  return {
    id,
    novelId,
    name,
    slug,
    categoryGroup,
    isSystem: false,
    sortOrder,
  };
}

export function listAttributeDefinitions(
  db: Database,
  entityTypeId: string
): AttributeDefinition[] {
  const stmt = db.prepare(
    `SELECT * FROM attribute_definitions WHERE entity_type_id = ? ORDER BY sort_order ASC, name ASC`
  );
  stmt.bind([entityTypeId]);
  const defs: AttributeDefinition[] = [];
  while (stmt.step()) {
    defs.push(rowToAttributeDef(stmt.getAsObject()));
  }
  stmt.free();
  return defs;
}

export function createAttributeDefinition(
  db: Database,
  input: {
    entityTypeId: string;
    name: string;
    valueType?: AttributeValueType;
    options?: string[];
  }
): AttributeDefinition {
  const name = input.name.trim();
  if (!name) throw new Error('Attribute name cannot be empty.');
  const key = slugify(name).replace(/-/g, '_') || `attr_${Date.now()}`;
  const id = `attr-${crypto.randomUUID()}`;
  const valueType = input.valueType ?? 'text';
  const options = input.options ?? [];

  const stmt = db.prepare(
    `INSERT INTO attribute_definitions (id, entity_type_id, name, key, value_type, options_json, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, 50)`
  );
  stmt.run([id, input.entityTypeId, name, key, valueType, JSON.stringify(options)]);
  stmt.free();
  schedulePersist();

  return {
    id,
    entityTypeId: input.entityTypeId,
    name,
    key,
    valueType,
    options,
    sortOrder: 50,
  };
}

export function deleteAttributeDefinition(db: Database, attributeId: string): void {
  const stmt = db.prepare('DELETE FROM attribute_definitions WHERE id = ?');
  stmt.run([attributeId]);
  stmt.free();
  schedulePersist();
}

export function findDuplicateEntity(
  db: Database,
  novelId: string,
  entityTypeId: string,
  name: string,
  excludeId?: string
): EntityRecord | null {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return null;
  const sql = excludeId
    ? `SELECT e.*, et.name AS entity_type_name FROM entities e
       JOIN entity_types et ON et.id = e.entity_type_id
       WHERE e.novel_id = ? AND e.entity_type_id = ? AND lower(trim(e.name)) = ? AND e.id != ?`
    : `SELECT e.*, et.name AS entity_type_name FROM entities e
       JOIN entity_types et ON et.id = e.entity_type_id
       WHERE e.novel_id = ? AND e.entity_type_id = ? AND lower(trim(e.name)) = ?`;
  const stmt = db.prepare(sql);
  stmt.bind(
    excludeId
      ? [novelId, entityTypeId, normalized, excludeId]
      : [novelId, entityTypeId, normalized]
  );
  const found = stmt.step() ? rowToEntity(stmt.getAsObject()) : null;
  stmt.free();
  return found;
}

export function listEntities(
  db: Database,
  novelId: string,
  filters?: {
    entityTypeId?: string;
    excludeCharacter?: boolean;
    search?: string;
    status?: string;
  }
): EntityRecord[] {
  const clauses = ['e.novel_id = ?'];
  const params: SqlValue[] = [novelId];

  if (filters?.entityTypeId) {
    clauses.push('e.entity_type_id = ?');
    params.push(filters.entityTypeId);
  } else if (filters?.excludeCharacter) {
    clauses.push("e.entity_type_id != 'sys-character'");
  }

  if (filters?.status && filters.status !== 'ALL') {
    clauses.push('e.status = ?');
    params.push(filters.status);
  }

  const stmt = db.prepare(
    `SELECT e.*, et.name AS entity_type_name
     FROM entities e
     JOIN entity_types et ON et.id = e.entity_type_id
     WHERE ${clauses.join(' AND ')}
     ORDER BY e.name COLLATE NOCASE ASC`
  );
  stmt.bind(params);

  const q = filters?.search?.trim().toLowerCase() ?? '';
  const results: EntityRecord[] = [];
  while (stmt.step()) {
    const rec = rowToEntity(stmt.getAsObject());
    if (q) {
      const hay = `${rec.name} ${rec.aliases.join(' ')} ${rec.summary} ${rec.tags.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }
    results.push(rec);
  }
  stmt.free();
  return results;
}

export function getEntityById(db: Database, id: string): EntityRecord | null {
  const stmt = db.prepare(
    `SELECT e.*, et.name AS entity_type_name
     FROM entities e
     JOIN entity_types et ON et.id = e.entity_type_id
     WHERE e.id = ?`
  );
  stmt.bind([id]);
  const found = stmt.step() ? rowToEntity(stmt.getAsObject()) : null;
  stmt.free();
  return found;
}

export function createEntity(
  db: Database,
  input: CreateEntityInput,
  options?: { allowDuplicateName?: boolean }
): EntityRecord {
  const name = input.name.trim();
  if (!name) throw new Error('Entity name cannot be empty.');

  if (!options?.allowDuplicateName) {
    const dup = findDuplicateEntity(db, input.novelId, input.entityTypeId, name);
    if (dup) {
      throw new Error(`An entity named "${dup.name}" already exists in this category.`);
    }
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const entity: EntityRecord = {
    id,
    novelId: input.novelId,
    entityTypeId: input.entityTypeId,
    name,
    aliases: input.aliases ?? [],
    summary: input.summary?.trim() ?? '',
    status: input.status?.trim() || 'Active',
    tags: input.tags ?? [],
    imageData: null,
    createdAt: now,
    updatedAt: now,
  };

  const stmt = db.prepare(
    `INSERT INTO entities (
      id, novel_id, entity_type_id, name, aliases_json, summary, status, tags_json, image_data, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`
  );
  stmt.run([
    entity.id,
    entity.novelId,
    entity.entityTypeId,
    entity.name,
    JSON.stringify(entity.aliases),
    entity.summary,
    entity.status,
    JSON.stringify(entity.tags),
    entity.createdAt,
    entity.updatedAt,
  ]);
  stmt.free();
  schedulePersist();
  return getEntityById(db, id) ?? entity;
}

export function updateEntity(
  db: Database,
  id: string,
  input: UpdateEntityInput
): EntityRecord {
  const existing = getEntityById(db, id);
  if (!existing) throw new Error(`Entity not found: ${id}`);

  const nextName = input.name !== undefined ? input.name.trim() : existing.name;
  if (!nextName) throw new Error('Entity name cannot be empty.');

  const updated: EntityRecord = {
    ...existing,
    name: nextName,
    aliases: input.aliases !== undefined ? input.aliases : existing.aliases,
    summary: input.summary !== undefined ? input.summary : existing.summary,
    status: input.status !== undefined ? input.status : existing.status,
    tags: input.tags !== undefined ? input.tags : existing.tags,
    imageData: input.imageData !== undefined ? input.imageData : existing.imageData,
    updatedAt: new Date().toISOString(),
  };

  const stmt = db.prepare(
    `UPDATE entities SET
      name = ?, aliases_json = ?, summary = ?, status = ?, tags_json = ?, image_data = ?, updated_at = ?
     WHERE id = ?`
  );
  stmt.run([
    updated.name,
    JSON.stringify(updated.aliases),
    updated.summary,
    updated.status,
    JSON.stringify(updated.tags),
    updated.imageData,
    updated.updatedAt,
    id,
  ]);
  stmt.free();
  schedulePersist();
  return updated;
}

export function deleteEntity(db: Database, id: string): void {
  const stmt = db.prepare('DELETE FROM entities WHERE id = ?');
  stmt.run([id]);
  stmt.free();
  schedulePersist();
}

export function getEntityAttributeValues(
  db: Database,
  entityId: string
): Record<string, string> {
  const stmt = db.prepare(
    `SELECT attribute_id, value_text FROM entity_attribute_values WHERE entity_id = ?`
  );
  stmt.bind([entityId]);
  const map: Record<string, string> = {};
  while (stmt.step()) {
    const row = stmt.getAsObject();
    map[String(row.attribute_id)] = String(row.value_text ?? '');
  }
  stmt.free();
  return map;
}

export function setEntityAttributeValue(
  db: Database,
  entityId: string,
  attributeId: string,
  valueText: string
): void {
  const stmt = db.prepare(
    `INSERT INTO entity_attribute_values (entity_id, attribute_id, value_text)
     VALUES (?, ?, ?)
     ON CONFLICT(entity_id, attribute_id) DO UPDATE SET value_text = excluded.value_text`
  );
  stmt.run([entityId, attributeId, valueText]);
  stmt.free();
  schedulePersist();
}
