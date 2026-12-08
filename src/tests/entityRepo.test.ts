import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { initDatabase } from '../db/database';
import {
  createAttributeDefinition,
  createCustomEntityType,
  createEntity,
  deleteEntity,
  getEntityAttributeValues,
  listEntities,
  setEntityAttributeValue,
} from '../db/repositories/entityRepo';
import { createNovel } from '../db/repositories/novelRepo';

const WASM_PATH = path.resolve(
  process.cwd(),
  'node_modules/sql.js/dist/sql-wasm.wasm'
);

describe('Typed Entity Engine & Worldbuilding', () => {
  it('supports custom categories, custom attributes, and attribute value persistence', async () => {
    const db = await initDatabase({ wasmPath: WASM_PATH, inMemoryOnly: true });
    const novel = createNovel(db, { title: 'Starlight Archive' });

    const starshipType = createCustomEntityType(db, novel.id, {
      name: 'Starship',
      categoryGroup: 'Sci-Fi',
    });

    const attrClass = createAttributeDefinition(db, {
      entityTypeId: starshipType.id,
      name: 'Hull Class',
      valueType: 'text',
    });

    const ship = createEntity(db, {
      novelId: novel.id,
      entityTypeId: starshipType.id,
      name: 'ISS Dawnbreaker',
      summary: 'Light reconnaissance frigate.',
    });

    setEntityAttributeValue(db, ship.id, attrClass.id, 'Frigate');
    const values = getEntityAttributeValues(db, ship.id);
    expect(values[attrClass.id]).toBe('Frigate');

    // Deleting entity cascades attribute values
    deleteEntity(db, ship.id);
    expect(listEntities(db, novel.id, { excludeCharacter: true })).toHaveLength(0);
    expect(getEntityAttributeValues(db, ship.id)).toEqual({});

    db.close();
  });

  it('prevents duplicate entity names within the same novel and category', async () => {
    const db = await initDatabase({ wasmPath: WASM_PATH, inMemoryOnly: true });
    const novel = createNovel(db, { title: 'Iron Crown' });

    createEntity(db, {
      novelId: novel.id,
      entityTypeId: 'sys-kingdom',
      name: 'Valoria',
    });

    expect(() => {
      createEntity(db, {
        novelId: novel.id,
        entityTypeId: 'sys-kingdom',
        name: '  valoria ',
      });
    }).toThrow(/already exists/i);

    // Same name in a different category is allowed
    const city = createEntity(db, {
      novelId: novel.id,
      entityTypeId: 'sys-city',
      name: 'Valoria',
    });
    expect(city.name).toBe('Valoria');

    db.close();
  });
});
