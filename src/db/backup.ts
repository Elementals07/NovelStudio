import type { Database, SqlValue } from 'sql.js';
import { schedulePersist } from './database';

export const BACKUP_FORMAT_VERSION = 1;

export interface NovelStudioBackup {
  format: 'novelstudio-backup';
  version: number;
  exportedAt: string;
  scope: 'workspace' | 'novel';
  tables: Record<string, Record<string, SqlValue>[]>;
}

const NOVEL_SCOPED_TABLES = [
  'novels',
  'entity_types',
  'attribute_definitions',
  'entities',
  'entity_attribute_values',
  'character_profiles',
  'progression_systems',
  'progression_ranks',
  'character_progression_tracks',
  'progression_events',
  'relationship_types',
  'relationships',
  'story_arcs',
  'arc_entities',
  'timeline_events',
  'timeline_event_entities',
  'foreshadowing_entries',
  'foreshadowing_links',
  'terms',
  'document_folders',
  'documents',
  'document_entity_links',
  'novel_shared_entities',
] as const;

function selectRows(
  db: Database,
  sql: string,
  params: SqlValue[] = []
): Record<string, SqlValue>[] {
  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  const rows: Record<string, SqlValue>[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

export function exportWorkspaceBackup(db: Database): NovelStudioBackup {
  const tables: Record<string, Record<string, SqlValue>[]> = {};
  for (const table of NOVEL_SCOPED_TABLES) {
    tables[table] = selectRows(db, `SELECT * FROM ${table}`);
  }
  return {
    format: 'novelstudio-backup',
    version: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    scope: 'workspace',
    tables,
  };
}

export function exportNovelBackup(db: Database, novelId: string): NovelStudioBackup {
  const tables: Record<string, Record<string, SqlValue>[]> = {
    novels: selectRows(db, 'SELECT * FROM novels WHERE id = ?', [novelId]),
    entity_types: selectRows(
      db,
      'SELECT * FROM entity_types WHERE novel_id = ? OR novel_id IS NULL',
      [novelId]
    ),
    attribute_definitions: selectRows(
      db,
      `SELECT ad.* FROM attribute_definitions ad
       JOIN entity_types et ON et.id = ad.entity_type_id
       WHERE et.novel_id = ? OR et.novel_id IS NULL`,
      [novelId]
    ),
    entities: selectRows(db, 'SELECT * FROM entities WHERE novel_id = ?', [novelId]),
    entity_attribute_values: selectRows(
      db,
      `SELECT eav.* FROM entity_attribute_values eav
       JOIN entities e ON e.id = eav.entity_id
       WHERE e.novel_id = ?`,
      [novelId]
    ),
    character_profiles: selectRows(
      db,
      `SELECT cp.* FROM character_profiles cp
       JOIN entities e ON e.id = cp.entity_id
       WHERE e.novel_id = ?`,
      [novelId]
    ),
    progression_systems: selectRows(
      db,
      'SELECT * FROM progression_systems WHERE novel_id = ?',
      [novelId]
    ),
    progression_ranks: selectRows(
      db,
      `SELECT pr.* FROM progression_ranks pr
       JOIN progression_systems ps ON ps.id = pr.system_id
       WHERE ps.novel_id = ?`,
      [novelId]
    ),
    character_progression_tracks: selectRows(
      db,
      `SELECT cpt.* FROM character_progression_tracks cpt
       JOIN entities e ON e.id = cpt.character_id
       WHERE e.novel_id = ?`,
      [novelId]
    ),
    progression_events: selectRows(
      db,
      `SELECT pe.* FROM progression_events pe
       JOIN character_progression_tracks cpt ON cpt.id = pe.track_id
       JOIN entities e ON e.id = cpt.character_id
       WHERE e.novel_id = ?`,
      [novelId]
    ),
    relationship_types: selectRows(
      db,
      'SELECT * FROM relationship_types WHERE novel_id = ? OR novel_id IS NULL',
      [novelId]
    ),
    relationships: selectRows(
      db,
      'SELECT * FROM relationships WHERE novel_id = ?',
      [novelId]
    ),
    story_arcs: selectRows(
      db,
      'SELECT * FROM story_arcs WHERE novel_id = ?',
      [novelId]
    ),
    arc_entities: selectRows(
      db,
      `SELECT ae.* FROM arc_entities ae
       JOIN story_arcs sa ON sa.id = ae.arc_id
       WHERE sa.novel_id = ?`,
      [novelId]
    ),
    timeline_events: selectRows(
      db,
      'SELECT * FROM timeline_events WHERE novel_id = ?',
      [novelId]
    ),
    timeline_event_entities: selectRows(
      db,
      `SELECT tee.* FROM timeline_event_entities tee
       JOIN timeline_events te ON te.id = tee.event_id
       WHERE te.novel_id = ?`,
      [novelId]
    ),
    foreshadowing_entries: selectRows(
      db,
      'SELECT * FROM foreshadowing_entries WHERE novel_id = ?',
      [novelId]
    ),
    foreshadowing_links: selectRows(
      db,
      `SELECT fl.* FROM foreshadowing_links fl
       JOIN foreshadowing_entries fe ON fe.id = fl.foreshadowing_id
       WHERE fe.novel_id = ?`,
      [novelId]
    ),
    terms: selectRows(db, 'SELECT * FROM terms WHERE novel_id = ?', [novelId]),
    document_folders: selectRows(
      db,
      'SELECT * FROM document_folders WHERE novel_id = ?',
      [novelId]
    ),
    documents: selectRows(db, 'SELECT * FROM documents WHERE novel_id = ?', [novelId]),
    document_entity_links: selectRows(
      db,
      `SELECT del.* FROM document_entity_links del
       JOIN documents d ON d.id = del.document_id
       WHERE d.novel_id = ?`,
      [novelId]
    ),
    novel_shared_entities: selectRows(
      db,
      'SELECT * FROM novel_shared_entities WHERE novel_id = ?',
      [novelId]
    ),
  };

  return {
    format: 'novelstudio-backup',
    version: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    scope: 'novel',
    tables,
  };
}

export interface BackupPreview {
  valid: boolean;
  error?: string;
  scope?: 'workspace' | 'novel';
  exportedAt?: string;
  novelCount: number;
  entityCount: number;
  novelTitles: string[];
  conflictingNovelIds: string[];
}

export function previewBackup(db: Database, rawJson: string): {
  preview: BackupPreview;
  parsed: NovelStudioBackup | null;
} {
  let data: unknown;
  try {
    data = JSON.parse(rawJson);
  } catch {
    return {
      preview: {
        valid: false,
        error: 'Invalid JSON file.',
        novelCount: 0,
        entityCount: 0,
        novelTitles: [],
        conflictingNovelIds: [],
      },
      parsed: null,
    };
  }

  if (
    !data ||
    typeof data !== 'object' ||
    (data as NovelStudioBackup).format !== 'novelstudio-backup' ||
    typeof (data as NovelStudioBackup).tables !== 'object'
  ) {
    return {
      preview: {
        valid: false,
        error: 'Unrecognized backup format.',
        novelCount: 0,
        entityCount: 0,
        novelTitles: [],
        conflictingNovelIds: [],
      },
      parsed: null,
    };
  }

  const backup = data as NovelStudioBackup;
  const novels = backup.tables.novels ?? [];
  const entities = backup.tables.entities ?? [];
  const existingIds = new Set(
    selectRows(db, 'SELECT id FROM novels').map((r) => String(r.id))
  );

  const novelTitles = novels.map((n) => String(n.title ?? 'Untitled'));
  const conflictingNovelIds = novels
    .map((n) => String(n.id))
    .filter((id) => existingIds.has(id));

  return {
    preview: {
      valid: true,
      scope: backup.scope,
      exportedAt: backup.exportedAt,
      novelCount: novels.length,
      entityCount: entities.length,
      novelTitles,
      conflictingNovelIds,
    },
    parsed: backup,
  };
}

export function importBackup(
  db: Database,
  backup: NovelStudioBackup,
  onConflict: 'skip' | 'replace' = 'skip'
): { importedNovels: number } {
  const incomingNovels = backup.tables.novels ?? [];
  const existingIds = new Set(
    selectRows(db, 'SELECT id FROM novels').map((r) => String(r.id))
  );

  db.run('BEGIN TRANSACTION;');
  try {
    if (onConflict === 'replace') {
      for (const n of incomingNovels) {
        const id = String(n.id);
        if (existingIds.has(id)) {
          db.run('DELETE FROM novels WHERE id = ?', [id]);
        }
      }
    }

    for (const table of NOVEL_SCOPED_TABLES) {
      const rows = backup.tables[table];
      if (!rows || rows.length === 0) continue;

      for (const row of rows) {
        const cols = Object.keys(row);
        if (cols.length === 0) continue;
        const placeholders = cols.map(() => '?').join(', ');
        const sql = `INSERT OR IGNORE INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`;
        const stmt = db.prepare(sql);
        stmt.run(cols.map((c) => row[c]));
        stmt.free();
      }
    }

    db.run('COMMIT;');
    schedulePersist();
  } catch (err) {
    db.run('ROLLBACK;');
    throw err;
  }

  const count =
    onConflict === 'replace'
      ? incomingNovels.length
      : incomingNovels.filter((n) => !existingIds.has(String(n.id))).length;

  return { importedNovels: count };
}

export function triggerFileDownload(
  filename: string,
  content: string | Uint8Array,
  mimeType: string
): void {
  const blobPart: BlobPart =
    typeof content === 'string'
      ? content
      : new Uint8Array(content.buffer as ArrayBuffer, content.byteOffset, content.byteLength);
  const blob = new Blob([blobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
