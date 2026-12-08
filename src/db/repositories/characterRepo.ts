import type { Database, SqlValue } from 'sql.js';
import type {
  CharacterProfile,
  CharacterRecord,
  CreateCharacterInput,
  UpdateCharacterInput,
} from '../../models/character';
import { schedulePersist } from '../database';
import { createEntity, deleteEntity, updateEntity } from './entityRepo';

const CHARACTER_TYPE_ID = 'sys-character';

function parseJson<T>(raw: SqlValue | undefined, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function emptyProfile(entityId: string): CharacterProfile {
  return {
    entityId,
    gender: '',
    age: '',
    species: '',
    appearance: '',
    background: '',
    biography: '',
    personalityTraits: '',
    behavior: '',
    strengths: '',
    weaknesses: '',
    motivations: '',
    fears: '',
    beliefs: '',
    personalGoals: '',
    storyRole: '',
    affiliation: '',
    firstAppearance: '',
    characterArc: '',
    secrets: '',
  };
}

function rowToCharacter(row: Record<string, SqlValue>): CharacterRecord {
  const id = String(row.id);
  return {
    id,
    novelId: String(row.novel_id),
    entityTypeId: String(row.entity_type_id),
    entityTypeName: 'Character',
    name: String(row.name),
    aliases: parseJson<string[]>(row.aliases_json, []),
    summary: String(row.summary ?? ''),
    status: String(row.status ?? 'Active'),
    tags: parseJson<string[]>(row.tags_json, []),
    imageData: row.image_data ? String(row.image_data) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    profile: {
      entityId: id,
      gender: String(row.gender ?? ''),
      age: String(row.age ?? ''),
      species: String(row.species ?? ''),
      appearance: String(row.appearance ?? ''),
      background: String(row.background ?? ''),
      biography: String(row.biography ?? ''),
      personalityTraits: String(row.personality_traits ?? ''),
      behavior: String(row.behavior ?? ''),
      strengths: String(row.strengths ?? ''),
      weaknesses: String(row.weaknesses ?? ''),
      motivations: String(row.motivations ?? ''),
      fears: String(row.fears ?? ''),
      beliefs: String(row.beliefs ?? ''),
      personalGoals: String(row.personal_goals ?? ''),
      storyRole: String(row.story_role ?? ''),
      affiliation: String(row.affiliation ?? ''),
      firstAppearance: String(row.first_appearance ?? ''),
      characterArc: String(row.character_arc ?? ''),
      secrets: String(row.secrets ?? ''),
    },
  };
}

export function listCharacters(
  db: Database,
  novelId: string,
  filters?: {
    search?: string;
    storyRole?: string;
    status?: string;
  }
): CharacterRecord[] {
  const clauses = ['e.novel_id = ?', 'e.entity_type_id = ?'];
  const params: SqlValue[] = [novelId, CHARACTER_TYPE_ID];

  if (filters?.storyRole) {
    clauses.push('LOWER(COALESCE(cp.story_role, \'\')) = LOWER(?)');
    params.push(filters.storyRole);
  }
  if (filters?.status) {
    clauses.push('LOWER(e.status) = LOWER(?)');
    params.push(filters.status);
  }
  if (filters?.search?.trim()) {
    const q = `%${filters.search.trim().toLowerCase()}%`;
    clauses.push(
      '(LOWER(e.name) LIKE ? OR LOWER(e.summary) LIKE ? OR LOWER(e.aliases_json) LIKE ? OR LOWER(COALESCE(cp.story_role, \'\')) LIKE ? OR LOWER(COALESCE(cp.affiliation, \'\')) LIKE ?)'
    );
    params.push(q, q, q, q, q);
  }

  const stmt = db.prepare(
    `SELECT e.*,
            cp.gender, cp.age, cp.species, cp.appearance, cp.background, cp.biography,
            cp.personality_traits, cp.behavior, cp.strengths, cp.weaknesses,
            cp.motivations, cp.fears, cp.beliefs, cp.personal_goals,
            cp.story_role, cp.affiliation, cp.first_appearance, cp.character_arc, cp.secrets
     FROM entities e
     LEFT JOIN character_profiles cp ON cp.entity_id = e.id
     WHERE ${clauses.join(' AND ')}
     ORDER BY e.updated_at DESC, e.name ASC`
  );
  stmt.bind(params);
  const rows: CharacterRecord[] = [];
  while (stmt.step()) {
    rows.push(rowToCharacter(stmt.getAsObject()));
  }
  stmt.free();
  return rows;
}

export function getCharacterById(db: Database, entityId: string): CharacterRecord | null {
  const stmt = db.prepare(
    `SELECT e.*,
            cp.gender, cp.age, cp.species, cp.appearance, cp.background, cp.biography,
            cp.personality_traits, cp.behavior, cp.strengths, cp.weaknesses,
            cp.motivations, cp.fears, cp.beliefs, cp.personal_goals,
            cp.story_role, cp.affiliation, cp.first_appearance, cp.character_arc, cp.secrets
     FROM entities e
     LEFT JOIN character_profiles cp ON cp.entity_id = e.id
     WHERE e.id = ? AND e.entity_type_id = ?`
  );
  stmt.bind([entityId, CHARACTER_TYPE_ID]);
  const found = stmt.step() ? rowToCharacter(stmt.getAsObject()) : null;
  stmt.free();
  return found;
}

export function createCharacter(
  db: Database,
  input: CreateCharacterInput
): CharacterRecord {
  const entity = createEntity(db, {
    novelId: input.novelId,
    entityTypeId: CHARACTER_TYPE_ID,
    name: input.name,
    aliases: input.aliases,
    summary: input.summary,
    status: input.status,
    tags: input.tags,
  });

  if (input.imageData !== undefined) {
    updateEntity(db, entity.id, { imageData: input.imageData });
    entity.imageData = input.imageData;
  }

  const p = { ...emptyProfile(entity.id), ...(input.profile ?? {}) };
  const stmt = db.prepare(
    `INSERT INTO character_profiles (
      entity_id, gender, age, species, appearance, background, biography,
      personality_traits, behavior, strengths, weaknesses,
      motivations, fears, beliefs, personal_goals,
      story_role, affiliation, first_appearance, character_arc, secrets
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run([
    entity.id,
    p.gender,
    p.age,
    p.species,
    p.appearance,
    p.background,
    p.biography,
    p.personalityTraits,
    p.behavior,
    p.strengths,
    p.weaknesses,
    p.motivations,
    p.fears,
    p.beliefs,
    p.personalGoals,
    p.storyRole,
    p.affiliation,
    p.firstAppearance,
    p.characterArc,
    p.secrets,
  ]);
  stmt.free();
  schedulePersist();

  return {
    ...entity,
    entityTypeName: 'Character',
    profile: p,
  };
}

export function updateCharacter(
  db: Database,
  entityId: string,
  input: UpdateCharacterInput
): CharacterRecord {
  const existing = getCharacterById(db, entityId);
  if (!existing) {
    throw new Error('Character not found.');
  }

  updateEntity(db, entityId, {
    name: input.name,
    aliases: input.aliases,
    summary: input.summary,
    status: input.status,
    tags: input.tags,
    imageData: input.imageData,
  });

  if (input.profile) {
    const merged: CharacterProfile = { ...existing.profile, ...input.profile, entityId };
    const stmt = db.prepare(
      `INSERT INTO character_profiles (
        entity_id, gender, age, species, appearance, background, biography,
        personality_traits, behavior, strengths, weaknesses,
        motivations, fears, beliefs, personal_goals,
        story_role, affiliation, first_appearance, character_arc, secrets
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(entity_id) DO UPDATE SET
        gender = excluded.gender,
        age = excluded.age,
        species = excluded.species,
        appearance = excluded.appearance,
        background = excluded.background,
        biography = excluded.biography,
        personality_traits = excluded.personality_traits,
        behavior = excluded.behavior,
        strengths = excluded.strengths,
        weaknesses = excluded.weaknesses,
        motivations = excluded.motivations,
        fears = excluded.fears,
        beliefs = excluded.beliefs,
        personal_goals = excluded.personal_goals,
        story_role = excluded.story_role,
        affiliation = excluded.affiliation,
        first_appearance = excluded.first_appearance,
        character_arc = excluded.character_arc,
        secrets = excluded.secrets`
    );
    stmt.run([
      entityId,
      merged.gender,
      merged.age,
      merged.species,
      merged.appearance,
      merged.background,
      merged.biography,
      merged.personalityTraits,
      merged.behavior,
      merged.strengths,
      merged.weaknesses,
      merged.motivations,
      merged.fears,
      merged.beliefs,
      merged.personalGoals,
      merged.storyRole,
      merged.affiliation,
      merged.firstAppearance,
      merged.characterArc,
      merged.secrets,
    ]);
    stmt.free();
    schedulePersist();
  }

  return getCharacterById(db, entityId)!;
}

export function deleteCharacter(db: Database, entityId: string): void {
  deleteEntity(db, entityId);
}
