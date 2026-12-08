import type { Database, SqlValue } from 'sql.js';
import type {
  DocumentFolder,
  DocumentRecord,
  GlobalSearchResult,
} from '../../models/document';
import type { EntityRecord } from '../../models/entity';
import { schedulePersist } from '../database';
import { listEntities } from './entityRepo';

function parseJson<T>(raw: SqlValue | undefined, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

// ---------- Folders ----------

export function listDocumentFolders(db: Database, novelId: string): DocumentFolder[] {
  const stmt = db.prepare(
    `SELECT * FROM document_folders WHERE novel_id = ? ORDER BY sort_order ASC, name ASC`
  );
  stmt.bind([novelId]);
  const list: DocumentFolder[] = [];
  while (stmt.step()) {
    const r = stmt.getAsObject();
    list.push({
      id: String(r.id),
      novelId: String(r.novel_id),
      parentFolderId: r.parent_folder_id ? String(r.parent_folder_id) : null,
      name: String(r.name),
      sortOrder: Number(r.sort_order ?? 0),
    });
  }
  stmt.free();
  return list;
}

export function createDocumentFolder(
  db: Database,
  input: { novelId: string; name: string; parentFolderId?: string | null }
): DocumentFolder {
  const name = input.name.trim();
  if (!name) throw new Error('Folder name cannot be empty.');
  const id = crypto.randomUUID();
  const stmt = db.prepare(
    `INSERT INTO document_folders (id, novel_id, parent_folder_id, name, sort_order)
     VALUES (?, ?, ?, ?, 0)`
  );
  stmt.run([id, input.novelId, input.parentFolderId ?? null, name]);
  stmt.free();
  schedulePersist();
  return {
    id,
    novelId: input.novelId,
    parentFolderId: input.parentFolderId ?? null,
    name,
    sortOrder: 0,
  };
}

export function deleteDocumentFolder(db: Database, folderId: string): void {
  const stmt = db.prepare(`DELETE FROM document_folders WHERE id = ?`);
  stmt.run([folderId]);
  stmt.free();
  schedulePersist();
}

// ---------- Documents & @mention Backlinks ----------

function getDocumentLinkedEntityIds(db: Database, documentId: string): string[] {
  const stmt = db.prepare(
    `SELECT entity_id FROM document_entity_links WHERE document_id = ?`
  );
  stmt.bind([documentId]);
  const ids: string[] = [];
  while (stmt.step()) {
    ids.push(String(stmt.getAsObject().entity_id));
  }
  stmt.free();
  return ids;
}

export function syncDocumentMentions(
  db: Database,
  novelId: string,
  documentId: string,
  contentMarkdown: string
): string[] {
  const entities = listEntities(db, novelId);
  const lower = contentMarkdown.toLowerCase();
  const matchedIds = entities
    .filter((ent) => {
      const token = `@${ent.name.toLowerCase()}`;
      return lower.includes(token);
    })
    .map((e) => e.id);

  const del = db.prepare(`DELETE FROM document_entity_links WHERE document_id = ?`);
  del.run([documentId]);
  del.free();

  const ins = db.prepare(
    `INSERT OR IGNORE INTO document_entity_links (document_id, entity_id) VALUES (?, ?)`
  );
  for (const eid of matchedIds) {
    ins.run([documentId, eid]);
  }
  ins.free();
  return matchedIds;
}

export function listDocuments(db: Database, novelId: string): DocumentRecord[] {
  const stmt = db.prepare(
    `SELECT * FROM documents WHERE novel_id = ? ORDER BY updated_at DESC, title ASC`
  );
  stmt.bind([novelId]);
  const list: DocumentRecord[] = [];
  while (stmt.step()) {
    const r = stmt.getAsObject();
    const id = String(r.id);
    list.push({
      id,
      novelId: String(r.novel_id),
      folderId: r.folder_id ? String(r.folder_id) : null,
      title: String(r.title),
      contentMarkdown: String(r.content_markdown ?? ''),
      tags: parseJson<string[]>(r.tags_json, []),
      linkedEntityIds: getDocumentLinkedEntityIds(db, id),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    });
  }
  stmt.free();
  return list;
}

export function listDocumentsMentioningEntity(
  db: Database,
  entityId: string
): Array<{ id: string; title: string; updatedAt: string }> {
  const stmt = db.prepare(
    `SELECT d.id, d.title, d.updated_at
     FROM documents d
     JOIN document_entity_links del ON del.document_id = d.id
     WHERE del.entity_id = ?
     ORDER BY d.updated_at DESC`
  );
  stmt.bind([entityId]);
  const list: Array<{ id: string; title: string; updatedAt: string }> = [];
  while (stmt.step()) {
    const r = stmt.getAsObject();
    list.push({
      id: String(r.id),
      title: String(r.title),
      updatedAt: String(r.updated_at),
    });
  }
  stmt.free();
  return list;
}

export function createDocument(
  db: Database,
  input: {
    novelId: string;
    title: string;
    folderId?: string | null;
    contentMarkdown?: string;
    tags?: string[];
  }
): DocumentRecord {
  const title = input.title.trim();
  if (!title) throw new Error('Document title cannot be empty.');
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const content = input.contentMarkdown ?? '';

  const stmt = db.prepare(
    `INSERT INTO documents (id, novel_id, folder_id, title, content_markdown, tags_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run([
    id,
    input.novelId,
    input.folderId ?? null,
    title,
    content,
    JSON.stringify(input.tags ?? []),
    now,
    now,
  ]);
  stmt.free();

  const linkedEntityIds = syncDocumentMentions(db, input.novelId, id, content);
  schedulePersist();
  return {
    id,
    novelId: input.novelId,
    folderId: input.folderId ?? null,
    title,
    contentMarkdown: content,
    tags: input.tags ?? [],
    linkedEntityIds,
    createdAt: now,
    updatedAt: now,
  };
}

export function updateDocument(
  db: Database,
  documentId: string,
  input: {
    title?: string;
    folderId?: string | null;
    contentMarkdown?: string;
    tags?: string[];
  }
): DocumentRecord {
  const stmt = db.prepare(`SELECT * FROM documents WHERE id = ?`);
  stmt.bind([documentId]);
  const r = stmt.step() ? stmt.getAsObject() : null;
  stmt.free();
  if (!r) throw new Error('Document not found.');

  const novelId = String(r.novel_id);
  const title = input.title?.trim() || String(r.title);
  const folderId =
    input.folderId !== undefined
      ? input.folderId
      : (r.folder_id ? String(r.folder_id) : null);
  const contentMarkdown =
    input.contentMarkdown !== undefined
      ? input.contentMarkdown
      : String(r.content_markdown ?? '');
  const tags = input.tags ?? parseJson<string[]>(r.tags_json, []);
  const now = new Date().toISOString();

  const up = db.prepare(
    `UPDATE documents SET title = ?, folder_id = ?, content_markdown = ?, tags_json = ?, updated_at = ? WHERE id = ?`
  );
  up.run([title, folderId, contentMarkdown, JSON.stringify(tags), now, documentId]);
  up.free();

  const linkedEntityIds = syncDocumentMentions(db, novelId, documentId, contentMarkdown);
  schedulePersist();
  return {
    id: documentId,
    novelId,
    folderId,
    title,
    contentMarkdown,
    tags,
    linkedEntityIds,
    createdAt: String(r.created_at),
    updatedAt: now,
  };
}

export function deleteDocument(db: Database, documentId: string): void {
  const stmt = db.prepare(`DELETE FROM documents WHERE id = ?`);
  stmt.run([documentId]);
  stmt.free();
  schedulePersist();
}

// ---------- Global Search (with cross-novel toggle) ----------

export function globalSearch(
  db: Database,
  query: string,
  options?: { novelId?: string }
): GlobalSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const like = `%${q}%`;
  const novelClause = options?.novelId ? 'AND t.novel_id = ?' : '';
  const novelParam = options?.novelId ? [options.novelId] : [];
  const results: GlobalSearchResult[] = [];

  // 1. Entities & Characters
  const entStmt = db.prepare(
    `SELECT t.id, t.novel_id, n.title AS novel_title, t.entity_type_id, t.name, t.summary, et.name AS type_name
     FROM entities t
     JOIN novels n ON n.id = t.novel_id
     JOIN entity_types et ON et.id = t.entity_type_id
     WHERE (LOWER(t.name) LIKE ? OR LOWER(t.summary) LIKE ? OR LOWER(t.aliases_json) LIKE ?) ${novelClause}
     LIMIT 20`
  );
  entStmt.bind([like, like, like, ...novelParam]);
  while (entStmt.step()) {
    const r = entStmt.getAsObject();
    const isChar = String(r.entity_type_id) === 'sys-character';
    results.push({
      id: String(r.id),
      novelId: String(r.novel_id),
      novelTitle: String(r.novel_title),
      kind: isChar ? 'character' : 'entity',
      title: String(r.name),
      subtitle: String(r.summary || r.type_name),
      section: isChar ? 'characters' : 'world',
    });
  }
  entStmt.free();

  // 2. Documents
  const docStmt = db.prepare(
    `SELECT t.id, t.novel_id, n.title AS novel_title, t.title
     FROM documents t
     JOIN novels n ON n.id = t.novel_id
     WHERE (LOWER(t.title) LIKE ? OR LOWER(t.content_markdown) LIKE ?) ${novelClause}
     LIMIT 15`
  );
  docStmt.bind([like, like, ...novelParam]);
  while (docStmt.step()) {
    const r = docStmt.getAsObject();
    results.push({
      id: String(r.id),
      novelId: String(r.novel_id),
      novelTitle: String(r.novel_title),
      kind: 'document',
      title: String(r.title),
      subtitle: 'Document',
      section: 'documents',
    });
  }
  docStmt.free();

  // 3. Story Arcs
  const arcStmt = db.prepare(
    `SELECT t.id, t.novel_id, n.title AS novel_title, t.name, t.summary
     FROM story_arcs t
     JOIN novels n ON n.id = t.novel_id
     WHERE (LOWER(t.name) LIKE ? OR LOWER(t.summary) LIKE ? OR LOWER(t.central_conflict) LIKE ?) ${novelClause}
     LIMIT 10`
  );
  arcStmt.bind([like, like, like, ...novelParam]);
  while (arcStmt.step()) {
    const r = arcStmt.getAsObject();
    results.push({
      id: String(r.id),
      novelId: String(r.novel_id),
      novelTitle: String(r.novel_title),
      kind: 'arc',
      title: String(r.name),
      subtitle: String(r.summary || 'Story Arc'),
      section: 'planning',
    });
  }
  arcStmt.free();

  // 4. Timeline Events
  const evStmt = db.prepare(
    `SELECT t.id, t.novel_id, n.title AS novel_title, t.title, t.date_label
     FROM timeline_events t
     JOIN novels n ON n.id = t.novel_id
     WHERE (LOWER(t.title) LIKE ? OR LOWER(t.description) LIKE ?) ${novelClause}
     LIMIT 10`
  );
  evStmt.bind([like, like, ...novelParam]);
  while (evStmt.step()) {
    const r = evStmt.getAsObject();
    results.push({
      id: String(r.id),
      novelId: String(r.novel_id),
      novelTitle: String(r.novel_title),
      kind: 'event',
      title: String(r.title),
      subtitle: String(r.date_label || 'Timeline Event'),
      section: 'timeline',
    });
  }
  evStmt.free();

  // 5. Terms
  const termStmt = db.prepare(
    `SELECT t.id, t.novel_id, n.title AS novel_title, t.term, t.category
     FROM terms t
     JOIN novels n ON n.id = t.novel_id
     WHERE (LOWER(t.term) LIKE ? OR LOWER(t.definition) LIKE ?) ${novelClause}
     LIMIT 10`
  );
  termStmt.bind([like, like, ...novelParam]);
  while (termStmt.step()) {
    const r = termStmt.getAsObject();
    results.push({
      id: String(r.id),
      novelId: String(r.novel_id),
      novelTitle: String(r.novel_title),
      kind: 'term',
      title: String(r.term),
      subtitle: String(r.category || 'Term'),
      section: 'terms',
    });
  }
  termStmt.free();

  return results;
}

// ---------- Universe Shared Library (Cross-Novel Entity Sharing) ----------

export function shareEntityWithNovel(
  db: Database,
  targetNovelId: string,
  entityId: string
): void {
  const now = new Date().toISOString();
  const stmt = db.prepare(
    `INSERT OR IGNORE INTO novel_shared_entities (novel_id, entity_id, shared_at) VALUES (?, ?, ?)`
  );
  stmt.run([targetNovelId, entityId, now]);
  stmt.free();
  schedulePersist();
}

export function unshareEntityFromNovel(
  db: Database,
  targetNovelId: string,
  entityId: string
): void {
  const stmt = db.prepare(
    `DELETE FROM novel_shared_entities WHERE novel_id = ? AND entity_id = ?`
  );
  stmt.run([targetNovelId, entityId]);
  stmt.free();
  schedulePersist();
}

export function listSharedEntitiesForNovel(
  db: Database,
  targetNovelId: string
): Array<EntityRecord & { sourceNovelTitle: string }> {
  const stmt = db.prepare(
    `SELECT e.*, et.name AS entity_type_name, n.title AS source_novel_title
     FROM novel_shared_entities nse
     JOIN entities e ON e.id = nse.entity_id
     JOIN entity_types et ON et.id = e.entity_type_id
     JOIN novels n ON n.id = e.novel_id
     WHERE nse.novel_id = ?
     ORDER BY e.name COLLATE NOCASE ASC`
  );
  stmt.bind([targetNovelId]);
  const list: Array<EntityRecord & { sourceNovelTitle: string }> = [];
  while (stmt.step()) {
    const r = stmt.getAsObject();
    list.push({
      id: String(r.id),
      novelId: String(r.novel_id),
      entityTypeId: String(r.entity_type_id),
      entityTypeName: String(r.entity_type_name ?? ''),
      name: String(r.name),
      aliases: parseJson<string[]>(r.aliases_json, []),
      summary: String(r.summary ?? ''),
      status: String(r.status ?? 'Active'),
      tags: parseJson<string[]>(r.tags_json, []),
      imageData: r.image_data ? String(r.image_data) : null,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
      sourceNovelTitle: String(r.source_novel_title ?? ''),
    });
  }
  stmt.free();
  return list;
}

export function listOtherNovelEntities(
  db: Database,
  currentNovelId: string
): Array<{ id: string; name: string; typeName: string; novelTitle: string }> {
  const stmt = db.prepare(
    `SELECT e.id, e.name, et.name AS type_name, n.title AS novel_title
     FROM entities e
     JOIN entity_types et ON et.id = e.entity_type_id
     JOIN novels n ON n.id = e.novel_id
     WHERE e.novel_id != ?
     ORDER BY n.title ASC, e.name COLLATE NOCASE ASC`
  );
  stmt.bind([currentNovelId]);
  const list: Array<{ id: string; name: string; typeName: string; novelTitle: string }> = [];
  while (stmt.step()) {
    const r = stmt.getAsObject();
    list.push({
      id: String(r.id),
      name: String(r.name),
      typeName: String(r.type_name),
      novelTitle: String(r.novel_title),
    });
  }
  stmt.free();
  return list;
}
