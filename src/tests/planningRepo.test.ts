import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { initDatabase } from '../db/database';
import { createCharacter } from '../db/repositories/characterRepo';
import { createNovel } from '../db/repositories/novelRepo';
import {
  createForeshadowing,
  createStoryArc,
  createTerm,
  createTimelineEvent,
  listForeshadowing,
  listStoryArcs,
  listTerms,
  listTimelineEvents,
  updateForeshadowingStatus,
} from '../db/repositories/planningRepo';

const WASM_PATH = path.resolve(
  process.cwd(),
  'node_modules/sql.js/dist/sql-wasm.wasm'
);

describe('planningRepo', () => {
  let db: Awaited<ReturnType<typeof initDatabase>>;
  let novelId: string;

  beforeEach(async () => {
    db = await initDatabase({ wasmPath: WASM_PATH, inMemoryOnly: true });
    novelId = createNovel(db, { title: 'Chronicles' }).id;
  });

  it('creates story arcs and timeline events with approximate dates and linked entities', () => {
    const hero = createCharacter(db, { novelId, name: 'Vael' });
    const arc = createStoryArc(db, {
      novelId,
      name: 'Siege of Oakhaven',
      centralConflict: 'Supply lines cut off',
      linkedEntityIds: [hero.id],
    });

    const ev = createTimelineEvent(db, {
      novelId,
      title: 'Gate Falls',
      dateLabel: 'Year 102',
      isApproximate: true,
      arcId: arc.id,
      linkedEntityIds: [hero.id],
    });

    expect(listStoryArcs(db, novelId)).toHaveLength(1);
    const events = listTimelineEvents(db, novelId);
    expect(events).toHaveLength(1);
    expect(events[0].isApproximate).toBe(true);
    expect(events[0].arcId).toBe(arc.id);
    expect(events[0].id).toBe(ev.id);
  });

  it('filters unresolved foreshadowing and orders terms by sortOrder', () => {
    const f1 = createForeshadowing(db, { novelId, name: 'Broken Compass', status: 'Planted' });
    const f2 = createForeshadowing(db, { novelId, name: 'Silver Key', status: 'Paid Off' });
    expect(listForeshadowing(db, novelId, { unresolvedOnly: true }).map((f) => f.id)).toEqual([
      f1.id,
    ]);
    updateForeshadowingStatus(db, f1.id, 'Paid Off');
    expect(listForeshadowing(db, novelId, { unresolvedOnly: true })).toHaveLength(0);
    expect(f2.status).toBe('Paid Off');

    createTerm(db, { novelId, term: 'Z-Rank', category: 'Grades', sortOrder: 1 });
    createTerm(db, { novelId, term: 'A-Rank', category: 'Grades', sortOrder: 2 });
    expect(listTerms(db, novelId).map((t) => t.term)).toEqual(['Z-Rank', 'A-Rank']);
  });
});
