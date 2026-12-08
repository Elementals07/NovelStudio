import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { initDatabase } from '../db/database';

const WASM_PATH = path.resolve(
  process.cwd(),
  'node_modules/sql.js/dist/sql-wasm.wasm'
);

describe('SQLite foundation & schema integrity', () => {
  it('runs initial migration and enforces foreign keys', async () => {
    const db = await initDatabase({ wasmPath: WASM_PATH, inMemoryOnly: true });

    const tablesRes = db.exec(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    );
    const tableNames = tablesRes[0]?.values.map((row) => String(row[0])) ?? [];

    expect(tableNames).toContain('novels');
    expect(tableNames).toContain('entities');
    expect(tableNames).toContain('character_profiles');
    expect(tableNames).toContain('progression_systems');
    expect(tableNames).toContain('progression_ranks');
    expect(tableNames).toContain('relationships');
    expect(tableNames).toContain('story_arcs');
    expect(tableNames).toContain('timeline_events');
    expect(tableNames).toContain('foreshadowing_entries');
    expect(tableNames).toContain('terms');
    expect(tableNames).toContain('documents');

    // Foreign key check: entity with missing novel_id must fail
    expect(() => {
      db.run(
        `INSERT INTO entities (id, novel_id, entity_type_id, name, created_at, updated_at)
         VALUES ('e1', 'missing-novel', 't1', 'Orphan', '2026-01-01', '2026-01-01')`
      );
    }).toThrow();

    db.close();
  });

  it('enforces single-edge relationship uniqueness and rejects self-loops', async () => {
    const db = await initDatabase({ wasmPath: WASM_PATH, inMemoryOnly: true });
    const now = '2026-01-01T00:00:00.000Z';

    db.run(
      `INSERT INTO novels (id, title, created_at, updated_at) VALUES ('n1', 'Test Novel', '${now}', '${now}')`
    );
    db.run(
      `INSERT INTO entity_types (id, novel_id, name, slug, category_group, is_system)
       VALUES ('type-char', NULL, 'Character', 'character', 'Character', 1)`
    );
    db.run(
      `INSERT INTO entities (id, novel_id, entity_type_id, name, created_at, updated_at)
       VALUES ('c1', 'n1', 'type-char', 'Garrick', '${now}', '${now}'),
              ('c2', 'n1', 'type-char', 'Tavin', '${now}', '${now}')`
    );
    // 'rt-parent' is already seeded by seedDefaults()

    // Self-loop must fail
    expect(() => {
      db.run(
        `INSERT INTO relationships (id, novel_id, source_entity_id, target_entity_id, relationship_type_id, created_at)
         VALUES ('r-self', 'n1', 'c1', 'c1', 'rt-parent', '${now}')`
      );
    }).toThrow();

    // First valid edge succeeds
    db.run(
      `INSERT INTO relationships (id, novel_id, source_entity_id, target_entity_id, relationship_type_id, created_at)
       VALUES ('r1', 'n1', 'c1', 'c2', 'rt-parent', '${now}')`
    );

    // Duplicate edge (same source, target, type) must fail
    expect(() => {
      db.run(
        `INSERT INTO relationships (id, novel_id, source_entity_id, target_entity_id, relationship_type_id, created_at)
         VALUES ('r2', 'n1', 'c1', 'c2', 'rt-parent', '${now}')`
      );
    }).toThrow();

    db.close();
  });

  it('orders progression ranks strictly by sort_order rather than alphabetically', async () => {
    const db = await initDatabase({ wasmPath: WASM_PATH, inMemoryOnly: true });
    const now = '2026-01-01T00:00:00.000Z';

    db.run(
      `INSERT INTO novels (id, title, created_at, updated_at) VALUES ('n1', 'Test Novel', '${now}', '${now}')`
    );
    db.run(
      `INSERT INTO progression_systems (id, novel_id, name, created_at, updated_at)
       VALUES ('sys1', 'n1', 'Cultivation', '${now}', '${now}')`
    );
    db.run(
      `INSERT INTO progression_ranks (id, system_id, sort_order, rank_number, name)
       VALUES ('r3', 'sys1', 3, 3, 'Core Formation'),
              ('r1', 'sys1', 1, 1, 'Mortal Body'),
              ('r2', 'sys1', 2, 2, 'Qi Condensation')`
    );

    const res = db.exec(
      `SELECT name FROM progression_ranks WHERE system_id = 'sys1' ORDER BY sort_order ASC, rank_number ASC`
    );
    const orderedNames = res[0]?.values.map((row) => String(row[0])) ?? [];
    expect(orderedNames).toEqual(['Mortal Body', 'Qi Condensation', 'Core Formation']);

    db.close();
  });
});
