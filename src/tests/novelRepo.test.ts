import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { exportNovelBackup, importBackup, previewBackup } from '../db/backup';
import { initDatabase } from '../db/database';
import {
  createNovel,
  deleteNovel,
  getNovelById,
  getNovelStats,
  listNovels,
  updateNovel,
} from '../db/repositories/novelRepo';

const WASM_PATH = path.resolve(
  process.cwd(),
  'node_modules/sql.js/dist/sql-wasm.wasm'
);

describe('Novel repository, seeding, isolation & backup', () => {
  it('seeds default entity_types and relationship_types idempotently', async () => {
    const db = await initDatabase({ wasmPath: WASM_PATH, inMemoryOnly: true });

    const etCount = db.exec('SELECT COUNT(*) FROM entity_types WHERE is_system = 1');
    expect(Number(etCount[0]?.values[0]?.[0])).toBeGreaterThanOrEqual(15);

    const rtCount = db.exec('SELECT COUNT(*) FROM relationship_types');
    expect(Number(rtCount[0]?.values[0]?.[0])).toBeGreaterThanOrEqual(10);

    db.close();
  });

  it('supports novel CRUD and strict workspace isolation', async () => {
    const db = await initDatabase({ wasmPath: WASM_PATH, inMemoryOnly: true });

    const novelA = createNovel(db, {
      title: 'Ashes of the Crown',
      genre: 'Progression Fantasy',
      status: 'Drafting',
    });
    const novelB = createNovel(db, {
      title: 'Glass Orbit',
      genre: 'Sci-Fi',
    });

    expect(listNovels(db).map((n) => n.title)).toContain('Ashes of the Crown');
    expect(listNovels(db).map((n) => n.title)).toContain('Glass Orbit');

    const now = new Date().toISOString();
    db.run(
      `INSERT INTO entities (id, novel_id, entity_type_id, name, created_at, updated_at)
       VALUES ('char-a', ?, 'sys-character', 'Kaelen', ?, ?)`,
      [novelA.id, now, now]
    );

    expect(getNovelStats(db, novelA.id).characters).toBe(1);
    expect(getNovelStats(db, novelB.id).characters).toBe(0);

    const updatedA = updateNovel(db, novelA.id, {
      synopsis: 'A fallen heir rebuilds.',
      tags: ['cultivation', 'politics'],
    });
    expect(updatedA.synopsis).toBe('A fallen heir rebuilds.');
    expect(updatedA.tags).toEqual(['cultivation', 'politics']);

    deleteNovel(db, novelB.id);
    expect(getNovelById(db, novelB.id)).toBeNull();

    db.close();
  });

  it('exports and imports a novel backup JSON with conflict handling', async () => {
    const db1 = await initDatabase({ wasmPath: WASM_PATH, inMemoryOnly: true });
    const novel = createNovel(db1, {
      title: 'Crimson Sect',
      genre: 'Cultivation',
    });

    const now = new Date().toISOString();
    db1.run(
      `INSERT INTO entities (id, novel_id, entity_type_id, name, created_at, updated_at)
       VALUES ('char-1', ?, 'sys-character', 'Lin Feng', ?, ?)`,
      [novel.id, now, now]
    );

    const backup = exportNovelBackup(db1, novel.id);
    const json = JSON.stringify(backup);
    db1.close();

    // Import into a fresh database
    const db2 = await initDatabase({ wasmPath: WASM_PATH, inMemoryOnly: true });
    const { preview, parsed } = previewBackup(db2, json);
    expect(preview.valid).toBe(true);
    expect(preview.novelCount).toBe(1);
    expect(preview.entityCount).toBe(1);
    expect(preview.conflictingNovelIds).toEqual([]);

    const res1 = importBackup(db2, parsed!, 'skip');
    expect(res1.importedNovels).toBe(1);
    expect(getNovelById(db2, novel.id)?.title).toBe('Crimson Sect');
    expect(getNovelStats(db2, novel.id).characters).toBe(1);

    // Re-preview detects conflict
    const secondPreview = previewBackup(db2, json);
    expect(secondPreview.preview.conflictingNovelIds).toEqual([novel.id]);

    const resSkip = importBackup(db2, secondPreview.parsed!, 'skip');
    expect(resSkip.importedNovels).toBe(0);

    db2.close();
  });
});
