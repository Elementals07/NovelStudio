# Project Memory

## Current Status
- **Completed:**
  - Phase 1 Architecture & Design Plan
  - Step 1: Foundation, Design System (`tokens.css`, `primitives.tsx`), 3-zone `AppShell`, SQLite migration runner (`001_initial.ts`)
  - Step 2: Multi-novel Workspace (`WorkspacePage`), `OverviewPage`, `SettingsPage`, JSON/SQLite export & import (`backup.ts`)
  - Step 3: Typed Entity Engine & Worldbuilding (`entityRepo.ts`, `WorldPage`, `EntityDetailView`)
  - Step 4: Characters Module (`characterRepo.ts`, `CharactersPage`, `CharacterDetailView` with 6 progressive tabs & incomplete profile support)
  - Step 5: Progression & Level-Up History (`progressionRepo.ts`, `ProgressionPage`, `CharacterProgressionPanel` with `ORDER BY sort_order ASC, rank_number ASC`, drag/arrow reordering, multi-track assignments, breakthrough/failed logs, character comparison)
  - Step 6: Relationships, Graphs & Family Tree (`relationshipRepo.ts`, `RelationshipsPage`, `CharacterRelationshipsPanel` with single-edge directional links, computed inverses, `@xyflow/react` + `elkjs` graph, generational Family Tree)
  - Step 7: Planning, Timeline, Foreshadowing & Terms (`planningRepo.ts`, `PlanningPage`, `TimelinePage`, `ForeshadowingPage`, `TermsPage`)
  - Step 8: Documents, Global Search & Cross-Novel Sharing (`documentRepo.ts`, `DocumentsPage` with nested folders & `@mention` backlinks, `GlobalSearchModal` via `Cmd/Ctrl+K`, Universe Shared Library in `WorldPage`)
  - UI/UX Redesign: Reconstructed Bookshelf & Overview to match the warm ivory/lavender NovelStudio reference (`hero-landscape.svg` + genre fallback covers in `public/assets/covers/`, compact sidebar, full-card cover Bookshelf with sorting & 3-dot menu, Overview hero banner with 4 real-data stat cards, 3x3 Studio Workspace grid, and Recent Activity panel)
  - Theme Evolution: "Arcane Ink & Gold" visual system — warm parchment canvas, midnight-indigo structural panels, molten-gold signature accents (`--accent-gold*`), jewel module tints, Cinzel display font, parchment-grain texture, gold-foil text/glow/shimmer utilities; redesigned Bookshelf hero (drag-drop cover upload + gold-foil titles + cover menu) and Overview hero (gold-framed cover with hover "Change cover", jewel stat cards, chronicle panel). User-supplied cover images now replace generated SVG art everywhere.
- **Verified:** `npm run build` passes; `npm test` passes (`19/19` tests across 8 test files).
- **Next Step:** All core roadmap modules (Steps 1–8) are implemented and verified. Ready for polish, E2E browser testing, or additional features.

## Compact File Map
- `src/design-system/` — `tokens.css` (light/dark CSS vars + keyframes), `primitives.tsx` (`Button`, `Input`, `Badge`, `EmptyState`), `palettes.ts` (8 spine colors)
- `src/app/AppShell.tsx` — Collapsible sidebar, frosted breadcrumb header, right inspector drawer, sound & theme toggles
- `src/db/database.ts` — `sql.js` init, `PRAGMA foreign_keys = ON`, `idb-keyval` persistence
- `src/db/migrations/001_initial.ts` — Full 22-table SQLite schema
- `src/db/seed.ts` — Idempotent default `entity_types`, `relationship_types`, `attribute_definitions`
- `src/db/backup.ts` — Workspace/novel JSON export, preview, conflict-safe import, `.sqlite` export
- `src/db/repositories/` — `novelRepo.ts`, `entityRepo.ts`, `characterRepo.ts`, `progressionRepo.ts`, `relationshipRepo.ts`, `planningRepo.ts`, `documentRepo.ts`
- `src/modules/` — `workspace/WorkspacePage.tsx`, `overview/OverviewPage.tsx`, `settings/SettingsPage.tsx`, `world/WorldPage.tsx`, `world/EntityDetailView.tsx`, `characters/`, `progression/`, `relationships/`, `planning/`, `timeline/`, `foreshadowing/`, `terms/`, `documents/`, `search/`
- `src/utils/sound.ts` — Optional Web Audio `playTap()` and `playSave()`
- `src/tests/` — `database.test.ts`, `novelRepo.test.ts`, `entityRepo.test.ts`, `characterRepo.test.ts`, `progressionRepo.test.ts`, `relationshipRepo.test.ts`, `planningRepo.test.ts`, `documentRepo.test.ts`
