import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { initDatabase } from '../db/database';
import {
  createCharacter,
  deleteCharacter,
  getCharacterById,
  listCharacters,
  updateCharacter,
} from '../db/repositories/characterRepo';
import { createNovel } from '../db/repositories/novelRepo';

const WASM_PATH = path.resolve(
  process.cwd(),
  'node_modules/sql.js/dist/sql-wasm.wasm'
);

describe('characterRepo', () => {
  let db: Awaited<ReturnType<typeof initDatabase>>;
  let novelId: string;

  beforeEach(async () => {
    db = await initDatabase({ wasmPath: WASM_PATH, inMemoryOnly: true });
    const novel = createNovel(db, { title: 'Test Novel' });
    novelId = novel.id;
  });

  it('creates an incomplete character with only a name', () => {
    const created = createCharacter(db, { novelId, name: 'Kaelen' });
    expect(created.name).toBe('Kaelen');
    expect(created.entityTypeId).toBe('sys-character');
    expect(created.profile.storyRole).toBe('');
    expect(created.profile.biography).toBe('');

    const fetched = getCharacterById(db, created.id);
    expect(fetched).not.toBeNull();
    expect(fetched?.name).toBe('Kaelen');
  });

  it('updates partial profile fields without overwriting others', () => {
    const created = createCharacter(db, {
      novelId,
      name: 'Lyra',
      profile: { storyRole: 'Protagonist', species: 'Human' },
    });

    const updated = updateCharacter(db, created.id, {
      summary: 'A reluctant archivist.',
      profile: { motivations: 'Uncover the lost archive', fears: 'Forgetting' },
    });

    expect(updated.summary).toBe('A reluctant archivist.');
    expect(updated.profile.storyRole).toBe('Protagonist');
    expect(updated.profile.species).toBe('Human');
    expect(updated.profile.motivations).toBe('Uncover the lost archive');
    expect(updated.profile.fears).toBe('Forgetting');
  });

  it('filters characters by search, role, and status, and deletes cleanly', () => {
    const a = createCharacter(db, {
      novelId,
      name: 'Soren',
      status: 'Active',
      profile: { storyRole: 'Mentor', affiliation: 'Silver Order' },
    });
    createCharacter(db, {
      novelId,
      name: 'Vesper',
      status: 'Deceased',
      profile: { storyRole: 'Antagonist' },
    });

    expect(listCharacters(db, novelId, { storyRole: 'Mentor' })).toHaveLength(1);
    expect(listCharacters(db, novelId, { status: 'Deceased' })).toHaveLength(1);
    expect(listCharacters(db, novelId, { search: 'Silver' })).toHaveLength(1);

    deleteCharacter(db, a.id);
    expect(getCharacterById(db, a.id)).toBeNull();
    expect(listCharacters(db, novelId)).toHaveLength(1);
  });
});
