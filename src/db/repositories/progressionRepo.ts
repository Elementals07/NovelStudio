import type { Database, SqlValue } from 'sql.js';
import type {
  CharacterProgressionTrack,
  ProgressionEvent,
  ProgressionRank,
  ProgressionSystem,
} from '../../models/progression';
import { schedulePersist } from '../database';

function parseJson<T>(raw: SqlValue | undefined, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function rowToSystem(row: Record<string, SqlValue>): ProgressionSystem {
  return {
    id: String(row.id),
    novelId: String(row.novel_id),
    name: String(row.name),
    description: String(row.description ?? ''),
    usesLevels: Number(row.uses_levels) === 1,
    usesSubStages: Number(row.uses_sub_stages) === 1,
    subStages: parseJson<string[]>(row.sub_stages_json, ['Early', 'Mid', 'Late', 'Peak']),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function rowToRank(row: Record<string, SqlValue>): ProgressionRank {
  return {
    id: String(row.id),
    systemId: String(row.system_id),
    sortOrder: Number(row.sort_order ?? 0),
    rankNumber: Number(row.rank_number ?? 1),
    name: String(row.name),
    description: String(row.description ?? ''),
    requirements: String(row.requirements ?? ''),
    breakthroughConditions: String(row.breakthrough_conditions ?? ''),
    benefits: String(row.benefits ?? ''),
    limitations: String(row.limitations ?? ''),
    unlockableAbilities: parseJson<string[]>(row.unlockable_abilities_json, []),
  };
}

function rowToTrack(row: Record<string, SqlValue>): CharacterProgressionTrack {
  return {
    id: String(row.id),
    characterId: String(row.character_id),
    characterName: row.character_name ? String(row.character_name) : undefined,
    systemId: String(row.system_id),
    systemName: row.system_name ? String(row.system_name) : undefined,
    currentRankId: row.current_rank_id ? String(row.current_rank_id) : null,
    currentRankName: row.current_rank_name ? String(row.current_rank_name) : null,
    currentRankSortOrder:
      row.current_rank_sort_order !== null && row.current_rank_sort_order !== undefined
        ? Number(row.current_rank_sort_order)
        : null,
    currentRankNumber:
      row.current_rank_number !== null && row.current_rank_number !== undefined
        ? Number(row.current_rank_number)
        : null,
    currentSubStage: String(row.current_sub_stage ?? ''),
    currentLevel:
      row.current_level !== null && row.current_level !== undefined
        ? Number(row.current_level)
        : null,
    notes: String(row.notes ?? ''),
  };
}

function rowToEvent(row: Record<string, SqlValue>): ProgressionEvent {
  return {
    id: String(row.id),
    trackId: String(row.track_id),
    previousRankId: row.previous_rank_id ? String(row.previous_rank_id) : null,
    previousRankName: row.previous_rank_name ? String(row.previous_rank_name) : null,
    newRankId: row.new_rank_id ? String(row.new_rank_id) : null,
    newRankName: row.new_rank_name ? String(row.new_rank_name) : null,
    previousLevel:
      row.previous_level !== null && row.previous_level !== undefined
        ? Number(row.previous_level)
        : null,
    newLevel:
      row.new_level !== null && row.new_level !== undefined ? Number(row.new_level) : null,
    eventDateOrArc: String(row.event_date_or_arc ?? ''),
    isFailedAttempt: Number(row.is_failed_attempt) === 1,
    requirementsFulfilled: String(row.requirements_fulfilled ?? ''),
    abilitiesUnlocked: String(row.abilities_unlocked ?? ''),
    attributeChanges: String(row.attribute_changes ?? ''),
    equipmentChanges: String(row.equipment_changes ?? ''),
    costsConsequences: String(row.costs_consequences ?? ''),
    notes: String(row.notes ?? ''),
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at),
  };
}

// ---------- Systems ----------

export function listProgressionSystems(
  db: Database,
  novelId: string
): ProgressionSystem[] {
  const stmt = db.prepare(
    `SELECT * FROM progression_systems WHERE novel_id = ? ORDER BY created_at ASC, name ASC`
  );
  stmt.bind([novelId]);
  const list: ProgressionSystem[] = [];
  while (stmt.step()) {
    list.push(rowToSystem(stmt.getAsObject()));
  }
  stmt.free();
  return list;
}

export function createProgressionSystem(
  db: Database,
  input: {
    novelId: string;
    name: string;
    description?: string;
    usesLevels?: boolean;
    usesSubStages?: boolean;
    subStages?: string[];
  }
): ProgressionSystem {
  const name = input.name.trim();
  if (!name) throw new Error('Progression system name cannot be empty.');
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const usesLevels = input.usesLevels ? 1 : 0;
  const usesSubStages = input.usesSubStages === false ? 0 : 1;
  const subStages =
    input.subStages && input.subStages.length > 0
      ? input.subStages
      : ['Early', 'Mid', 'Late', 'Peak'];

  const stmt = db.prepare(
    `INSERT INTO progression_systems (
      id, novel_id, name, description, uses_levels, uses_sub_stages, sub_stages_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run([
    id,
    input.novelId,
    name,
    input.description?.trim() ?? '',
    usesLevels,
    usesSubStages,
    JSON.stringify(subStages),
    now,
    now,
  ]);
  stmt.free();
  schedulePersist();

  return {
    id,
    novelId: input.novelId,
    name,
    description: input.description?.trim() ?? '',
    usesLevels: usesLevels === 1,
    usesSubStages: usesSubStages === 1,
    subStages,
    createdAt: now,
    updatedAt: now,
  };
}

export function updateProgressionSystem(
  db: Database,
  systemId: string,
  input: {
    name?: string;
    description?: string;
    usesLevels?: boolean;
    usesSubStages?: boolean;
    subStages?: string[];
  }
): void {
  const stmt = db.prepare(`SELECT * FROM progression_systems WHERE id = ?`);
  stmt.bind([systemId]);
  const existing = stmt.step() ? rowToSystem(stmt.getAsObject()) : null;
  stmt.free();
  if (!existing) throw new Error('Progression system not found.');

  const now = new Date().toISOString();
  const up = db.prepare(
    `UPDATE progression_systems
     SET name = ?, description = ?, uses_levels = ?, uses_sub_stages = ?, sub_stages_json = ?, updated_at = ?
     WHERE id = ?`
  );
  up.run([
    input.name?.trim() || existing.name,
    input.description !== undefined ? input.description : existing.description,
    (input.usesLevels ?? existing.usesLevels) ? 1 : 0,
    (input.usesSubStages ?? existing.usesSubStages) ? 1 : 0,
    JSON.stringify(input.subStages ?? existing.subStages),
    now,
    systemId,
  ]);
  up.free();
  schedulePersist();
}

export function deleteProgressionSystem(db: Database, systemId: string): void {
  const stmt = db.prepare(`DELETE FROM progression_systems WHERE id = ?`);
  stmt.run([systemId]);
  stmt.free();
  schedulePersist();
}

// ---------- Ranks (ALWAYS ORDER BY sort_order ASC, rank_number ASC) ----------

export function listProgressionRanks(
  db: Database,
  systemId: string
): ProgressionRank[] {
  const stmt = db.prepare(
    `SELECT * FROM progression_ranks
     WHERE system_id = ?
     ORDER BY sort_order ASC, rank_number ASC`
  );
  stmt.bind([systemId]);
  const list: ProgressionRank[] = [];
  while (stmt.step()) {
    list.push(rowToRank(stmt.getAsObject()));
  }
  stmt.free();
  return list;
}

export function createProgressionRank(
  db: Database,
  input: {
    systemId: string;
    name: string;
    rankNumber?: number;
    sortOrder?: number;
    description?: string;
    requirements?: string;
    breakthroughConditions?: string;
    benefits?: string;
    limitations?: string;
    unlockableAbilities?: string[];
  }
): ProgressionRank {
  const name = input.name.trim();
  if (!name) throw new Error('Rank name cannot be empty.');

  const existing = listProgressionRanks(db, input.systemId);
  const nextOrder =
    input.sortOrder ??
    (existing.length > 0 ? Math.max(...existing.map((r) => r.sortOrder)) + 1 : 1);
  const rankNumber =
    input.rankNumber ??
    (existing.length > 0 ? Math.max(...existing.map((r) => r.rankNumber)) + 1 : 1);

  const id = crypto.randomUUID();
  const abilities = input.unlockableAbilities ?? [];

  const stmt = db.prepare(
    `INSERT INTO progression_ranks (
      id, system_id, sort_order, rank_number, name, description,
      requirements, breakthrough_conditions, benefits, limitations, unlockable_abilities_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run([
    id,
    input.systemId,
    nextOrder,
    rankNumber,
    name,
    input.description ?? '',
    input.requirements ?? '',
    input.breakthroughConditions ?? '',
    input.benefits ?? '',
    input.limitations ?? '',
    JSON.stringify(abilities),
  ]);
  stmt.free();
  schedulePersist();

  return {
    id,
    systemId: input.systemId,
    sortOrder: nextOrder,
    rankNumber,
    name,
    description: input.description ?? '',
    requirements: input.requirements ?? '',
    breakthroughConditions: input.breakthroughConditions ?? '',
    benefits: input.benefits ?? '',
    limitations: input.limitations ?? '',
    unlockableAbilities: abilities,
  };
}

export function updateProgressionRank(
  db: Database,
  rankId: string,
  input: Partial<Omit<ProgressionRank, 'id' | 'systemId'>>
): void {
  const stmt = db.prepare(`SELECT * FROM progression_ranks WHERE id = ?`);
  stmt.bind([rankId]);
  const existing = stmt.step() ? rowToRank(stmt.getAsObject()) : null;
  stmt.free();
  if (!existing) throw new Error('Rank not found.');

  const up = db.prepare(
    `UPDATE progression_ranks
     SET sort_order = ?, rank_number = ?, name = ?, description = ?,
         requirements = ?, breakthrough_conditions = ?, benefits = ?, limitations = ?,
         unlockable_abilities_json = ?
     WHERE id = ?`
  );
  up.run([
    input.sortOrder ?? existing.sortOrder,
    input.rankNumber ?? existing.rankNumber,
    input.name?.trim() || existing.name,
    input.description ?? existing.description,
    input.requirements ?? existing.requirements,
    input.breakthroughConditions ?? existing.breakthroughConditions,
    input.benefits ?? existing.benefits,
    input.limitations ?? existing.limitations,
    JSON.stringify(input.unlockableAbilities ?? existing.unlockableAbilities),
    rankId,
  ]);
  up.free();
  schedulePersist();
}

export function reorderProgressionRanks(
  db: Database,
  systemId: string,
  orderedRankIds: string[]
): void {
  const stmt = db.prepare(
    `UPDATE progression_ranks SET sort_order = ? WHERE id = ? AND system_id = ?`
  );
  orderedRankIds.forEach((rankId, index) => {
    stmt.run([index + 1, rankId, systemId]);
  });
  stmt.free();
  schedulePersist();
}

export function deleteProgressionRank(db: Database, rankId: string): void {
  const stmt = db.prepare(`DELETE FROM progression_ranks WHERE id = ?`);
  stmt.run([rankId]);
  stmt.free();
  schedulePersist();
}

// ---------- Character Tracks ----------

export function listCharacterTracks(
  db: Database,
  characterId: string
): CharacterProgressionTrack[] {
  const stmt = db.prepare(
    `SELECT t.*,
            e.name AS character_name,
            s.name AS system_name,
            r.name AS current_rank_name,
            r.sort_order AS current_rank_sort_order,
            r.rank_number AS current_rank_number
     FROM character_progression_tracks t
     JOIN entities e ON e.id = t.character_id
     JOIN progression_systems s ON s.id = t.system_id
     LEFT JOIN progression_ranks r ON r.id = t.current_rank_id
     WHERE t.character_id = ?
     ORDER BY s.name ASC`
  );
  stmt.bind([characterId]);
  const list: CharacterProgressionTrack[] = [];
  while (stmt.step()) {
    list.push(rowToTrack(stmt.getAsObject()));
  }
  stmt.free();
  return list;
}

export function listNovelTracksBySystem(
  db: Database,
  systemId: string
): CharacterProgressionTrack[] {
  const stmt = db.prepare(
    `SELECT t.*,
            e.name AS character_name,
            s.name AS system_name,
            r.name AS current_rank_name,
            r.sort_order AS current_rank_sort_order,
            r.rank_number AS current_rank_number
     FROM character_progression_tracks t
     JOIN entities e ON e.id = t.character_id
     JOIN progression_systems s ON s.id = t.system_id
     LEFT JOIN progression_ranks r ON r.id = t.current_rank_id
     WHERE t.system_id = ?
     ORDER BY COALESCE(r.sort_order, -1) DESC, COALESCE(r.rank_number, -1) DESC, COALESCE(t.current_level, -1) DESC, e.name ASC`
  );
  stmt.bind([systemId]);
  const list: CharacterProgressionTrack[] = [];
  while (stmt.step()) {
    list.push(rowToTrack(stmt.getAsObject()));
  }
  stmt.free();
  return list;
}

export function assignCharacterTrack(
  db: Database,
  input: {
    characterId: string;
    systemId: string;
    currentRankId?: string | null;
    currentSubStage?: string;
    currentLevel?: number | null;
    notes?: string;
  }
): CharacterProgressionTrack {
  const id = crypto.randomUUID();
  const stmt = db.prepare(
    `INSERT INTO character_progression_tracks (
      id, character_id, system_id, current_rank_id, current_sub_stage, current_level, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run([
    id,
    input.characterId,
    input.systemId,
    input.currentRankId ?? null,
    input.currentSubStage ?? '',
    input.currentLevel ?? null,
    input.notes ?? '',
  ]);
  stmt.free();
  schedulePersist();

  return listCharacterTracks(db, input.characterId).find((t) => t.id === id)!;
}

export function updateCharacterTrack(
  db: Database,
  trackId: string,
  input: {
    currentRankId?: string | null;
    currentSubStage?: string;
    currentLevel?: number | null;
    notes?: string;
  }
): void {
  const stmt = db.prepare(`SELECT * FROM character_progression_tracks WHERE id = ?`);
  stmt.bind([trackId]);
  const row = stmt.step() ? stmt.getAsObject() : null;
  stmt.free();
  if (!row) throw new Error('Track not found.');

  const up = db.prepare(
    `UPDATE character_progression_tracks
     SET current_rank_id = ?, current_sub_stage = ?, current_level = ?, notes = ?
     WHERE id = ?`
  );
  up.run([
    input.currentRankId !== undefined
      ? input.currentRankId
      : (row.current_rank_id ? String(row.current_rank_id) : null),
    input.currentSubStage !== undefined
      ? input.currentSubStage
      : String(row.current_sub_stage ?? ''),
    input.currentLevel !== undefined
      ? input.currentLevel
      : (row.current_level !== null && row.current_level !== undefined
          ? Number(row.current_level)
          : null),
    input.notes !== undefined ? input.notes : String(row.notes ?? ''),
    trackId,
  ]);
  up.free();
  schedulePersist();
}

export function deleteCharacterTrack(db: Database, trackId: string): void {
  const stmt = db.prepare(`DELETE FROM character_progression_tracks WHERE id = ?`);
  stmt.run([trackId]);
  stmt.free();
  schedulePersist();
}

// ---------- Breakthrough & Failed-Attempt Logs ----------

export function listProgressionEvents(
  db: Database,
  trackId: string
): ProgressionEvent[] {
  const stmt = db.prepare(
    `SELECT ev.*,
            pr.name AS previous_rank_name,
            nr.name AS new_rank_name
     FROM progression_events ev
     LEFT JOIN progression_ranks pr ON pr.id = ev.previous_rank_id
     LEFT JOIN progression_ranks nr ON nr.id = ev.new_rank_id
     WHERE ev.track_id = ?
     ORDER BY ev.sort_order ASC, ev.created_at ASC`
  );
  stmt.bind([trackId]);
  const list: ProgressionEvent[] = [];
  while (stmt.step()) {
    list.push(rowToEvent(stmt.getAsObject()));
  }
  stmt.free();
  return list;
}

export function logProgressionEvent(
  db: Database,
  input: {
    trackId: string;
    previousRankId?: string | null;
    newRankId?: string | null;
    previousLevel?: number | null;
    newLevel?: number | null;
    eventDateOrArc?: string;
    isFailedAttempt?: boolean;
    requirementsFulfilled?: string;
    abilitiesUnlocked?: string;
    attributeChanges?: string;
    equipmentChanges?: string;
    costsConsequences?: string;
    notes?: string;
    updateTrackToNewState?: boolean;
  }
): ProgressionEvent {
  const existing = listProgressionEvents(db, input.trackId);
  const sortOrder =
    existing.length > 0 ? Math.max(...existing.map((e) => e.sortOrder)) + 1 : 1;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const isFailed = input.isFailedAttempt ? 1 : 0;

  const stmt = db.prepare(
    `INSERT INTO progression_events (
      id, track_id, previous_rank_id, new_rank_id, previous_level, new_level,
      event_date_or_arc, is_failed_attempt, requirements_fulfilled, abilities_unlocked,
      attribute_changes, equipment_changes, costs_consequences, notes, sort_order, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run([
    id,
    input.trackId,
    input.previousRankId ?? null,
    input.newRankId ?? null,
    input.previousLevel ?? null,
    input.newLevel ?? null,
    input.eventDateOrArc ?? '',
    isFailed,
    input.requirementsFulfilled ?? '',
    input.abilitiesUnlocked ?? '',
    input.attributeChanges ?? '',
    input.equipmentChanges ?? '',
    input.costsConsequences ?? '',
    input.notes ?? '',
    sortOrder,
    now,
  ]);
  stmt.free();

  if (input.updateTrackToNewState !== false && !input.isFailedAttempt) {
    if (input.newRankId !== undefined || input.newLevel !== undefined) {
      updateCharacterTrack(db, input.trackId, {
        currentRankId: input.newRankId,
        currentLevel: input.newLevel,
      });
    }
  }

  schedulePersist();
  return listProgressionEvents(db, input.trackId).find((e) => e.id === id)!;
}

export function deleteProgressionEvent(db: Database, eventId: string): void {
  const stmt = db.prepare(`DELETE FROM progression_events WHERE id = ?`);
  stmt.run([eventId]);
  stmt.free();
  schedulePersist();
}
