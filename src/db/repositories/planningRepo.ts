import type { Database, SqlValue } from 'sql.js';
import type {
  ForeshadowingEntry,
  StoryArc,
  TermEntry,
  TimelineEvent,
} from '../../models/planning';
import { schedulePersist } from '../database';

function parseJson<T>(raw: SqlValue | undefined, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getLinkedIds(db: Database, table: string, keyCol: string, keyId: string): string[] {
  const stmt = db.prepare(`SELECT entity_id FROM ${table} WHERE ${keyCol} = ?`);
  stmt.bind([keyId]);
  const ids: string[] = [];
  while (stmt.step()) {
    ids.push(String(stmt.getAsObject().entity_id));
  }
  stmt.free();
  return ids;
}

function syncLinkedIds(
  db: Database,
  table: string,
  keyCol: string,
  keyId: string,
  entityIds: string[]
): void {
  const del = db.prepare(`DELETE FROM ${table} WHERE ${keyCol} = ?`);
  del.run([keyId]);
  del.free();
  const ins = db.prepare(
    `INSERT OR IGNORE INTO ${table} (${keyCol}, entity_id) VALUES (?, ?)`
  );
  for (const eid of entityIds) {
    ins.run([keyId, eid]);
  }
  ins.free();
}

// ---------- Story Arcs ----------

export function listStoryArcs(db: Database, novelId: string): StoryArc[] {
  const stmt = db.prepare(
    `SELECT * FROM story_arcs WHERE novel_id = ? ORDER BY sort_order ASC, created_at ASC`
  );
  stmt.bind([novelId]);
  const list: StoryArc[] = [];
  while (stmt.step()) {
    const r = stmt.getAsObject();
    const id = String(r.id);
    list.push({
      id,
      novelId: String(r.novel_id),
      parentArcId: r.parent_arc_id ? String(r.parent_arc_id) : null,
      name: String(r.name),
      summary: String(r.summary ?? ''),
      centralConflict: String(r.central_conflict ?? ''),
      mainObjective: String(r.main_objective ?? ''),
      beginningConditions: String(r.beginning_conditions ?? ''),
      expectedOutcome: String(r.expected_outcome ?? ''),
      consequences: String(r.consequences ?? ''),
      status: String(r.status ?? 'Planned'),
      estimatedChapterRange: String(r.estimated_chapter_range ?? ''),
      sortOrder: Number(r.sort_order ?? 0),
      linkedEntityIds: getLinkedIds(db, 'arc_entities', 'arc_id', id),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    });
  }
  stmt.free();
  return list;
}

export function createStoryArc(
  db: Database,
  input: {
    novelId: string;
    name: string;
    parentArcId?: string | null;
    summary?: string;
    centralConflict?: string;
    mainObjective?: string;
    beginningConditions?: string;
    expectedOutcome?: string;
    consequences?: string;
    status?: string;
    estimatedChapterRange?: string;
    linkedEntityIds?: string[];
  }
): StoryArc {
  const name = input.name.trim();
  if (!name) throw new Error('Arc name cannot be empty.');
  const existing = listStoryArcs(db, input.novelId);
  const sortOrder =
    existing.length > 0 ? Math.max(...existing.map((a) => a.sortOrder)) + 1 : 1;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = db.prepare(
    `INSERT INTO story_arcs (
      id, novel_id, parent_arc_id, name, summary, central_conflict, main_objective,
      beginning_conditions, expected_outcome, consequences, status, estimated_chapter_range,
      sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run([
    id,
    input.novelId,
    input.parentArcId ?? null,
    name,
    input.summary ?? '',
    input.centralConflict ?? '',
    input.mainObjective ?? '',
    input.beginningConditions ?? '',
    input.expectedOutcome ?? '',
    input.consequences ?? '',
    input.status ?? 'Planned',
    input.estimatedChapterRange ?? '',
    sortOrder,
    now,
    now,
  ]);
  stmt.free();

  if (input.linkedEntityIds?.length) {
    syncLinkedIds(db, 'arc_entities', 'arc_id', id, input.linkedEntityIds);
  }
  schedulePersist();
  return listStoryArcs(db, input.novelId).find((a) => a.id === id)!;
}

export function updateStoryArc(
  db: Database,
  arcId: string,
  input: Partial<Omit<StoryArc, 'id' | 'novelId' | 'createdAt' | 'updatedAt'>>
): void {
  const stmt = db.prepare(`SELECT * FROM story_arcs WHERE id = ?`);
  stmt.bind([arcId]);
  const r = stmt.step() ? stmt.getAsObject() : null;
  stmt.free();
  if (!r) throw new Error('Story arc not found.');

  const now = new Date().toISOString();
  const up = db.prepare(
    `UPDATE story_arcs SET
      parent_arc_id = ?, name = ?, summary = ?, central_conflict = ?, main_objective = ?,
      beginning_conditions = ?, expected_outcome = ?, consequences = ?, status = ?,
      estimated_chapter_range = ?, sort_order = ?, updated_at = ?
     WHERE id = ?`
  );
  up.run([
    input.parentArcId !== undefined
      ? input.parentArcId
      : (r.parent_arc_id ? String(r.parent_arc_id) : null),
    input.name?.trim() || String(r.name),
    input.summary ?? String(r.summary ?? ''),
    input.centralConflict ?? String(r.central_conflict ?? ''),
    input.mainObjective ?? String(r.main_objective ?? ''),
    input.beginningConditions ?? String(r.beginning_conditions ?? ''),
    input.expectedOutcome ?? String(r.expected_outcome ?? ''),
    input.consequences ?? String(r.consequences ?? ''),
    input.status ?? String(r.status ?? 'Planned'),
    input.estimatedChapterRange ?? String(r.estimated_chapter_range ?? ''),
    input.sortOrder ?? Number(r.sort_order ?? 0),
    now,
    arcId,
  ]);
  up.free();

  if (input.linkedEntityIds !== undefined) {
    syncLinkedIds(db, 'arc_entities', 'arc_id', arcId, input.linkedEntityIds);
  }
  schedulePersist();
}

export function deleteStoryArc(db: Database, arcId: string): void {
  const stmt = db.prepare(`DELETE FROM story_arcs WHERE id = ?`);
  stmt.run([arcId]);
  stmt.free();
  schedulePersist();
}

// ---------- Timeline Events ----------

export function listTimelineEvents(db: Database, novelId: string): TimelineEvent[] {
  const stmt = db.prepare(
    `SELECT te.*, le.name AS location_name, sa.name AS arc_name
     FROM timeline_events te
     LEFT JOIN entities le ON le.id = te.location_entity_id
     LEFT JOIN story_arcs sa ON sa.id = te.arc_id
     WHERE te.novel_id = ?
     ORDER BY te.sort_order ASC, te.created_at ASC`
  );
  stmt.bind([novelId]);
  const list: TimelineEvent[] = [];
  while (stmt.step()) {
    const r = stmt.getAsObject();
    const id = String(r.id);
    list.push({
      id,
      novelId: String(r.novel_id),
      title: String(r.title),
      description: String(r.description ?? ''),
      dateLabel: String(r.date_label ?? ''),
      isApproximate: Number(r.is_approximate) === 1,
      duration: String(r.duration ?? ''),
      locationEntityId: r.location_entity_id ? String(r.location_entity_id) : null,
      locationName: r.location_name ? String(r.location_name) : null,
      arcId: r.arc_id ? String(r.arc_id) : null,
      arcName: r.arc_name ? String(r.arc_name) : null,
      consequences: String(r.consequences ?? ''),
      sortOrder: Number(r.sort_order ?? 0),
      linkedEntityIds: getLinkedIds(db, 'timeline_event_entities', 'event_id', id),
      createdAt: String(r.created_at),
    });
  }
  stmt.free();
  return list;
}

export function createTimelineEvent(
  db: Database,
  input: {
    novelId: string;
    title: string;
    description?: string;
    dateLabel?: string;
    isApproximate?: boolean;
    duration?: string;
    locationEntityId?: string | null;
    arcId?: string | null;
    consequences?: string;
    sortOrder?: number;
    linkedEntityIds?: string[];
  }
): TimelineEvent {
  const title = input.title.trim();
  if (!title) throw new Error('Event title cannot be empty.');
  const existing = listTimelineEvents(db, input.novelId);
  const sortOrder =
    input.sortOrder ??
    (existing.length > 0 ? Math.max(...existing.map((e) => e.sortOrder)) + 1 : 1);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = db.prepare(
    `INSERT INTO timeline_events (
      id, novel_id, title, description, date_label, is_approximate, duration,
      location_entity_id, arc_id, consequences, sort_order, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run([
    id,
    input.novelId,
    title,
    input.description ?? '',
    input.dateLabel ?? '',
    input.isApproximate ? 1 : 0,
    input.duration ?? '',
    input.locationEntityId ?? null,
    input.arcId ?? null,
    input.consequences ?? '',
    sortOrder,
    now,
  ]);
  stmt.free();

  if (input.linkedEntityIds?.length) {
    syncLinkedIds(db, 'timeline_event_entities', 'event_id', id, input.linkedEntityIds);
  }
  schedulePersist();
  return listTimelineEvents(db, input.novelId).find((e) => e.id === id)!;
}

export function deleteTimelineEvent(db: Database, eventId: string): void {
  const stmt = db.prepare(`DELETE FROM timeline_events WHERE id = ?`);
  stmt.run([eventId]);
  stmt.free();
  schedulePersist();
}

// ---------- Foreshadowing ----------

export function listForeshadowing(
  db: Database,
  novelId: string,
  options?: { unresolvedOnly?: boolean }
): ForeshadowingEntry[] {
  const unresolvedClause = options?.unresolvedOnly
    ? "AND status IN ('Planned', 'Planted')"
    : '';
  const stmt = db.prepare(
    `SELECT * FROM foreshadowing_entries
     WHERE novel_id = ? ${unresolvedClause}
     ORDER BY updated_at DESC`
  );
  stmt.bind([novelId]);
  const list: ForeshadowingEntry[] = [];
  while (stmt.step()) {
    const r = stmt.getAsObject();
    const id = String(r.id);
    list.push({
      id,
      novelId: String(r.novel_id),
      name: String(r.name),
      initialClue: String(r.initial_clue ?? ''),
      setupLocation: String(r.setup_location ?? ''),
      setupEventId: r.setup_event_id ? String(r.setup_event_id) : null,
      expectedPayoff: String(r.expected_payoff ?? ''),
      payoffEventId: r.payoff_event_id ? String(r.payoff_event_id) : null,
      status: String(r.status ?? 'Planned'),
      notes: String(r.notes ?? ''),
      linkedEntityIds: getLinkedIds(db, 'foreshadowing_links', 'foreshadowing_id', id),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    });
  }
  stmt.free();
  return list;
}

export function createForeshadowing(
  db: Database,
  input: {
    novelId: string;
    name: string;
    initialClue?: string;
    setupLocation?: string;
    setupEventId?: string | null;
    expectedPayoff?: string;
    payoffEventId?: string | null;
    status?: string;
    notes?: string;
    linkedEntityIds?: string[];
  }
): ForeshadowingEntry {
  const name = input.name.trim();
  if (!name) throw new Error('Foreshadowing title cannot be empty.');
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = db.prepare(
    `INSERT INTO foreshadowing_entries (
      id, novel_id, name, initial_clue, setup_location, setup_event_id,
      expected_payoff, payoff_event_id, status, notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run([
    id,
    input.novelId,
    name,
    input.initialClue ?? '',
    input.setupLocation ?? '',
    input.setupEventId ?? null,
    input.expectedPayoff ?? '',
    input.payoffEventId ?? null,
    input.status ?? 'Planned',
    input.notes ?? '',
    now,
    now,
  ]);
  stmt.free();

  if (input.linkedEntityIds?.length) {
    syncLinkedIds(db, 'foreshadowing_links', 'foreshadowing_id', id, input.linkedEntityIds);
  }
  schedulePersist();
  return listForeshadowing(db, input.novelId).find((f) => f.id === id)!;
}

export function updateForeshadowingStatus(
  db: Database,
  id: string,
  status: string
): void {
  const now = new Date().toISOString();
  const stmt = db.prepare(
    `UPDATE foreshadowing_entries SET status = ?, updated_at = ? WHERE id = ?`
  );
  stmt.run([status, now, id]);
  stmt.free();
  schedulePersist();
}

export function deleteForeshadowing(db: Database, id: string): void {
  const stmt = db.prepare(`DELETE FROM foreshadowing_entries WHERE id = ?`);
  stmt.run([id]);
  stmt.free();
  schedulePersist();
}

// ---------- Terms & Ordered Classifications ----------

export function listTerms(
  db: Database,
  novelId: string,
  options?: { category?: string; search?: string }
): TermEntry[] {
  const clauses = ['novel_id = ?'];
  const params: SqlValue[] = [novelId];

  if (options?.category) {
    clauses.push('category = ?');
    params.push(options.category);
  }
  if (options?.search?.trim()) {
    const q = `%${options.search.trim().toLowerCase()}%`;
    clauses.push('(LOWER(term) LIKE ? OR LOWER(definition) LIKE ? OR LOWER(aliases_json) LIKE ?)');
    params.push(q, q, q);
  }

  const stmt = db.prepare(
    `SELECT * FROM terms
     WHERE ${clauses.join(' AND ')}
     ORDER BY CASE WHEN sort_order IS NULL THEN 1 ELSE 0 END ASC, sort_order ASC, term COLLATE NOCASE ASC`
  );
  stmt.bind(params);
  const list: TermEntry[] = [];
  while (stmt.step()) {
    const r = stmt.getAsObject();
    list.push({
      id: String(r.id),
      novelId: String(r.novel_id),
      term: String(r.term),
      definition: String(r.definition ?? ''),
      category: String(r.category ?? 'General'),
      aliases: parseJson<string[]>(r.aliases_json, []),
      firstAppearance: String(r.first_appearance ?? ''),
      sortOrder:
        r.sort_order !== null && r.sort_order !== undefined
          ? Number(r.sort_order)
          : null,
      notes: String(r.notes ?? ''),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    });
  }
  stmt.free();
  return list;
}

export function createTerm(
  db: Database,
  input: {
    novelId: string;
    term: string;
    definition?: string;
    category?: string;
    aliases?: string[];
    firstAppearance?: string;
    sortOrder?: number | null;
    notes?: string;
  }
): TermEntry {
  const term = input.term.trim();
  if (!term) throw new Error('Term cannot be empty.');
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const stmt = db.prepare(
    `INSERT INTO terms (
      id, novel_id, term, definition, category, aliases_json, first_appearance, sort_order, notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run([
    id,
    input.novelId,
    term,
    input.definition ?? '',
    input.category?.trim() || 'General',
    JSON.stringify(input.aliases ?? []),
    input.firstAppearance ?? '',
    input.sortOrder ?? null,
    input.notes ?? '',
    now,
    now,
  ]);
  stmt.free();
  schedulePersist();

  return listTerms(db, input.novelId).find((t) => t.id === id)!;
}

export function deleteTerm(db: Database, id: string): void {
  const stmt = db.prepare(`DELETE FROM terms WHERE id = ?`);
  stmt.run([id]);
  stmt.free();
  schedulePersist();
}
