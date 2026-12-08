import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { initDatabase } from '../db/database';
import { createCharacter } from '../db/repositories/characterRepo';
import {
  createDocument,
  createDocumentFolder,
  globalSearch,
  listDocumentFolders,
  listDocumentsMentioningEntity,
  listSharedEntitiesForNovel,
  shareEntityWithNovel,
} from '../db/repositories/documentRepo';
import { createEntity } from '../db/repositories/entityRepo';
import { createNovel } from '../db/repositories/novelRepo';

const WASM_PATH = path.resolve(
  process.cwd(),
  'node_modules/sql.js/dist/sql-wasm.wasm'
);

describe('documentRepo & cross-novel sharing', () => {
  let db: Awaited<ReturnType<typeof initDatabase>>;
  let novelA: string;
  let novelB: string;

  beforeEach(async () => {
    db = await initDatabase({ wasmPath: WASM_PATH, inMemoryOnly: true });
    novelA = createNovel(db, { title: 'Book One' }).id;
    novelB = createNovel(db, { title: 'Book Two' }).id;
  });

  it('supports nested folders, @mention canonical links, and automatic backlinks', () => {
    const parent = createDocumentFolder(db, { novelId: novelA, name: 'World Notes' });
    const child = createDocumentFolder(db, {
      novelId: novelA,
      name: 'Cities',
      parentFolderId: parent.id,
    });
    expect(listDocumentFolders(db, novelA)).toHaveLength(2);
    expect(child.parentFolderId).toBe(parent.id);

    const lyra = createCharacter(db, { novelId: novelA, name: 'Lyra Vance' });
    const doc = createDocument(db, {
      novelId: novelA,
      folderId: child.id,
      title: 'Council Scene',
      contentMarkdown: 'In the hall, @Lyra Vance spoke first.',
    });

    expect(doc.linkedEntityIds).toEqual([lyra.id]);
    const backlinks = listDocumentsMentioningEntity(db, lyra.id);
    expect(backlinks).toHaveLength(1);
    expect(backlinks[0].title).toBe('Council Scene');
  });

  it('supports single-novel and cross-novel globalSearch and Universe Shared Library', () => {
    createCharacter(db, { novelId: novelA, name: 'Solaris Knight' });
    const relic = createEntity(db, {
      novelId: novelB,
      entityTypeId: 'sys-item',
      name: 'Solaris Crown',
    });

    expect(globalSearch(db, 'Solaris', { novelId: novelA })).toHaveLength(1);
    expect(globalSearch(db, 'Solaris')).toHaveLength(2);

    shareEntityWithNovel(db, novelA, relic.id);
    const shared = listSharedEntitiesForNovel(db, novelA);
    expect(shared).toHaveLength(1);
    expect(shared[0].name).toBe('Solaris Crown');
    expect(shared[0].sourceNovelTitle).toBe('Book Two');
  });
});
