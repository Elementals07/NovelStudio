import type { Database, SqlValue } from 'sql.js';
import type {
  CreateNovelInput,
  Novel,
  NovelStats,
  NovelStatus,
  RecentEntityItem,
  UpdateNovelInput,
} from '../../models/novel';
import { schedulePersist } from '../database';

function parseJson<T>(raw: SqlValue | undefined, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function rowToNovel(row: Record<string, SqlValue>): Novel {
  return {
    id: String(row.id),
    title: String(row.title),
    synopsis: String(row.synopsis ?? ''),
    genre: String(row.genre ?? ''),
    status: (String(row.status ?? 'Planning') as NovelStatus),
    language: String(row.language ?? 'English'),
    targetAudience: String(row.target_audience ?? ''),
    tags: parseJson<string[]>(row.tags_json, []),
    customMetadata: parseJson<Record<string, string>>(row.custom_metadata_json, {}),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function queryScalar(db: Database, sql: string, params: SqlValue[]): number {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  let count = 0;
  if (stmt.step()) {
    const val = stmt.get()[0];
    count = typeof val === 'number' ? val : Number(val ?? 0);
  }
  stmt.free();
  return count;
}

export function listNovels(db: Database): Novel[] {
  const stmt = db.prepare('SELECT * FROM novels ORDER BY updated_at DESC');
  const results: Novel[] = [];
  while (stmt.step()) {
    results.push(rowToNovel(stmt.getAsObject()));
  }
  stmt.free();
  return results;
}

export function getNovelById(db: Database, id: string): Novel | null {
  const stmt = db.prepare('SELECT * FROM novels WHERE id = ?');
  stmt.bind([id]);
  const found = stmt.step() ? rowToNovel(stmt.getAsObject()) : null;
  stmt.free();
  return found;
}

export function createNovel(db: Database, input: CreateNovelInput): Novel {
  const title = input.title.trim();
  if (!title) {
    throw new Error('Novel title cannot be empty.');
  }
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const novel: Novel = {
    id,
    title,
    synopsis: input.synopsis?.trim() ?? '',
    genre: input.genre?.trim() ?? '',
    status: input.status ?? 'Planning',
    language: input.language?.trim() || 'English',
    targetAudience: input.targetAudience?.trim() ?? '',
    tags: input.tags ?? [],
    customMetadata: {},
    createdAt: now,
    updatedAt: now,
  };

  const stmt = db.prepare(
    `INSERT INTO novels (
      id, title, synopsis, genre, status, language, target_audience,
      tags_json, custom_metadata_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run([
    novel.id,
    novel.title,
    novel.synopsis,
    novel.genre,
    novel.status,
    novel.language,
    novel.targetAudience,
    JSON.stringify(novel.tags),
    JSON.stringify(novel.customMetadata),
    novel.createdAt,
    novel.updatedAt,
  ]);
  stmt.free();
  schedulePersist();
  return novel;
}

export function updateNovel(db: Database, id: string, input: UpdateNovelInput): Novel {
  const existing = getNovelById(db, id);
  if (!existing) {
    throw new Error(`Novel not found: ${id}`);
  }
  const nextTitle = input.title !== undefined ? input.title.trim() : existing.title;
  if (!nextTitle) {
    throw new Error('Novel title cannot be empty.');
  }

  const updated: Novel = {
    ...existing,
    title: nextTitle,
    synopsis: input.synopsis !== undefined ? input.synopsis : existing.synopsis,
    genre: input.genre !== undefined ? input.genre : existing.genre,
    status: input.status !== undefined ? input.status : existing.status,
    language: input.language !== undefined ? input.language : existing.language,
    targetAudience:
      input.targetAudience !== undefined ? input.targetAudience : existing.targetAudience,
    tags: input.tags !== undefined ? input.tags : existing.tags,
    customMetadata:
      input.customMetadata !== undefined ? input.customMetadata : existing.customMetadata,
    updatedAt: new Date().toISOString(),
  };

  const stmt = db.prepare(
    `UPDATE novels SET
      title = ?, synopsis = ?, genre = ?, status = ?, language = ?,
      target_audience = ?, tags_json = ?, custom_metadata_json = ?, updated_at = ?
     WHERE id = ?`
  );
  stmt.run([
    updated.title,
    updated.synopsis,
    updated.genre,
    updated.status,
    updated.language,
    updated.targetAudience,
    JSON.stringify(updated.tags),
    JSON.stringify(updated.customMetadata),
    updated.updatedAt,
    id,
  ]);
  stmt.free();
  schedulePersist();
  return updated;
}

export function deleteNovel(db: Database, id: string): void {
  const stmt = db.prepare('DELETE FROM novels WHERE id = ?');
  stmt.run([id]);
  stmt.free();
  schedulePersist();
}

export function getNovelStats(db: Database, novelId: string): NovelStats {
  return {
    characters: queryScalar(
      db,
      `SELECT COUNT(*) FROM entities WHERE novel_id = ? AND entity_type_id = 'sys-character'`,
      [novelId]
    ),
    worldEntities: queryScalar(
      db,
      `SELECT COUNT(*) FROM entities WHERE novel_id = ? AND entity_type_id != 'sys-character'`,
      [novelId]
    ),
    progressionSystems: queryScalar(
      db,
      `SELECT COUNT(*) FROM progression_systems WHERE novel_id = ?`,
      [novelId]
    ),
    relationships: queryScalar(
      db,
      `SELECT COUNT(*) FROM relationships WHERE novel_id = ?`,
      [novelId]
    ),
    storyArcs: queryScalar(
      db,
      `SELECT COUNT(*) FROM story_arcs WHERE novel_id = ?`,
      [novelId]
    ),
    timelineEvents: queryScalar(
      db,
      `SELECT COUNT(*) FROM timeline_events WHERE novel_id = ?`,
      [novelId]
    ),
    unresolvedForeshadowing: queryScalar(
      db,
      `SELECT COUNT(*) FROM foreshadowing_entries WHERE novel_id = ? AND status NOT IN ('Paid off', 'Abandoned')`,
      [novelId]
    ),
    documents: queryScalar(
      db,
      `SELECT COUNT(*) FROM documents WHERE novel_id = ?`,
      [novelId]
    ),
  };
}

export function getRecentEntities(
  db: Database,
  novelId: string,
  limit = 8
): RecentEntityItem[] {
  const stmt = db.prepare(
    `SELECT e.id, e.name, et.name AS type_name, e.updated_at
     FROM entities e
     JOIN entity_types et ON et.id = e.entity_type_id
     WHERE e.novel_id = ?
     ORDER BY e.updated_at DESC
     LIMIT ?`
  );
  stmt.bind([novelId, limit]);
  const items: RecentEntityItem[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    items.push({
      id: String(row.id),
      name: String(row.name),
      typeName: String(row.type_name),
      updatedAt: String(row.updated_at),
    });
  }
  stmt.free();
  return items;
}
