import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { initDatabase } from '../db/database';
import { createCharacter } from '../db/repositories/characterRepo';
import { createNovel } from '../db/repositories/novelRepo';
import {
  assignCharacterTrack,
  createProgressionRank,
  createProgressionSystem,
  listCharacterTracks,
  listProgressionEvents,
  listProgressionRanks,
  logProgressionEvent,
  reorderProgressionRanks,
} from '../db/repositories/progressionRepo';

const WASM_PATH = path.resolve(
  process.cwd(),
  'node_modules/sql.js/dist/sql-wasm.wasm'
);

describe('progressionRepo', () => {
  let db: Awaited<ReturnType<typeof initDatabase>>;
  let novelId: string;

  beforeEach(async () => {
    db = await initDatabase({ wasmPath: WASM_PATH, inMemoryOnly: true });
    novelId = createNovel(db, { title: 'Ascension' }).id;
  });

  it('orders ranks by sort_order ASC, rank_number ASC and never alphabetically', () => {
    const sys = createProgressionSystem(db, { novelId, name: 'Qi Path' });
    const r1 = createProgressionRank(db, { systemId: sys.id, name: 'Zeta Mortal', rankNumber: 1 });
    const r2 = createProgressionRank(db, { systemId: sys.id, name: 'Alpha Core', rankNumber: 2 });
    const r3 = createProgressionRank(db, { systemId: sys.id, name: 'Beta Nascent', rankNumber: 3 });

    expect(listProgressionRanks(db, sys.id).map((r) => r.name)).toEqual([
      'Zeta Mortal',
      'Alpha Core',
      'Beta Nascent',
    ]);

    reorderProgressionRanks(db, sys.id, [r3.id, r1.id, r2.id]);
    expect(listProgressionRanks(db, sys.id).map((r) => r.id)).toEqual([
      r3.id,
      r1.id,
      r2.id,
    ]);
  });

  it('supports multi-track assignments and breakthrough / failed-attempt logs', () => {
    const char = createCharacter(db, { novelId, name: 'Rin' });
    const sys1 = createProgressionSystem(db, { novelId, name: 'Body Refining' });
    const sys2 = createProgressionSystem(db, { novelId, name: 'Soul Arts', usesLevels: true });
    const r1 = createProgressionRank(db, { systemId: sys1.id, name: 'Iron Skin', rankNumber: 1 });
    const r2 = createProgressionRank(db, { systemId: sys1.id, name: 'Jade Bone', rankNumber: 2 });

    const t1 = assignCharacterTrack(db, {
      characterId: char.id,
      systemId: sys1.id,
      currentRankId: r1.id,
      currentSubStage: 'Peak',
    });
    assignCharacterTrack(db, {
      characterId: char.id,
      systemId: sys2.id,
      currentLevel: 3,
    });

    expect(listCharacterTracks(db, char.id)).toHaveLength(2);

    // Failed attempt should NOT advance currentRankId
    logProgressionEvent(db, {
      trackId: t1.id,
      previousRankId: r1.id,
      newRankId: r2.id,
      isFailedAttempt: true,
      costsConsequences: 'Qi deviation',
    });
    expect(listCharacterTracks(db, char.id).find((t) => t.id === t1.id)?.currentRankId).toBe(
      r1.id
    );

    // Successful breakthrough SHOULD advance currentRankId
    logProgressionEvent(db, {
      trackId: t1.id,
      previousRankId: r1.id,
      newRankId: r2.id,
      isFailedAttempt: false,
      abilitiesUnlocked: 'Bone Resonance',
    });
    expect(listCharacterTracks(db, char.id).find((t) => t.id === t1.id)?.currentRankId).toBe(
      r2.id
    );
    expect(listProgressionEvents(db, t1.id)).toHaveLength(2);
  });
});
