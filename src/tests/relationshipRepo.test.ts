import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { initDatabase } from '../db/database';
import { createCharacter } from '../db/repositories/characterRepo';
import { createNovel } from '../db/repositories/novelRepo';
import {
  createRelationship,
  listRelationships,
  listRelationshipsForEntity,
} from '../db/repositories/relationshipRepo';

const WASM_PATH = path.resolve(
  process.cwd(),
  'node_modules/sql.js/dist/sql-wasm.wasm'
);

describe('relationshipRepo', () => {
  let db: Awaited<ReturnType<typeof initDatabase>>;
  let novelId: string;

  beforeEach(async () => {
    db = await initDatabase({ wasmPath: WASM_PATH, inMemoryOnly: true });
    novelId = createNovel(db, { title: 'Dynasty' }).id;
  });

  it('stores a single directional row and computes inverse labels for target', () => {
    const parent = createCharacter(db, { novelId, name: 'Alden' });
    const child = createCharacter(db, { novelId, name: 'Mira' });

    createRelationship(db, {
      novelId,
      sourceEntityId: parent.id,
      targetEntityId: child.id,
      relationshipTypeId: 'rt-parent',
    });

    expect(listRelationships(db, novelId)).toHaveLength(1);

    const parentView = listRelationshipsForEntity(db, parent.id);
    expect(parentView).toHaveLength(1);
    expect(parentView[0].direction).toBe('outgoing');
    expect(parentView[0].displayLabel).toBe('Parent of');

    const childView = listRelationshipsForEntity(db, child.id);
    expect(childView).toHaveLength(1);
    expect(childView[0].direction).toBe('incoming');
    expect(childView[0].displayLabel).toBe('Child of');
  });

  it('prevents duplicate reverse arrows on symmetric relationships', () => {
    const a = createCharacter(db, { novelId, name: 'Kael' });
    const b = createCharacter(db, { novelId, name: 'Sera' });

    createRelationship(db, {
      novelId,
      sourceEntityId: a.id,
      targetEntityId: b.id,
      relationshipTypeId: 'rt-sibling',
    });

    expect(() =>
      createRelationship(db, {
        novelId,
        sourceEntityId: b.id,
        targetEntityId: a.id,
        relationshipTypeId: 'rt-sibling',
      })
    ).toThrow(/symmetric/i);
  });
});
