# NovelStudio — Agent & Developer Guide

## Quick Context
**NovelStudio** is a local-first, offline-capable Novel Management Studio built with **React 19, TypeScript, Vite, Tailwind CSS v4, SQLite (`sql.js` WASM), and IndexedDB (`idb-keyval`)**.

## Token-Efficiency Protocol
1. **Read before scanning:** Read `AGENTS.md` and [docs/PROJECT_MEMORY.md](docs/PROJECT_MEMORY.md) first instead of listing or reading the entire codebase.
2. **Check past pitfalls:** Consult [docs/LESSONS_LEARNED.md](docs/LESSONS_LEARNED.md) before editing DB, Vite/WASM, PowerShell commands, or UI tokens.
3. **Update on every milestone:** Keep `docs/PROJECT_MEMORY.md` and `docs/LESSONS_LEARNED.md` concise and updated after every completed step.

## Non-Negotiable Architecture Rules
- **Single Source of Truth:** All characters and worldbuilding entries share `entities` (`entity_id`). Never duplicate canonical bios/ranks inside Documents or other modules.
- **Explicit Progression Order:** Always order ranks by `sort_order ASC, rank_number ASC`—never alphabetically.
- **Single-Edge Relationships:** Store one directional row per relationship (`source -> target`); compute inverse labels in the inspector.
- **No Forced Chapters:** Keep Planning (major arcs, conflicts, incidents) separate from optional manual Writing.
- **Incremental Delivery:** Explain what will be built → list affected files → implement → run `npm run build` and `npm test` → update memory files.

## UI/UX Direction
- **Aesthetic:** Airy, warm light editorial studio (inspired by Novelcrafter's home/sign-in pages and Reedsy's bookshelf). **Never** use dark/cramped panels by default or empty `0`-counter stat boxes.
- **Typography:** `Newsreader` (serif display/titles) + `Plus Jakarta Sans` (UI) + `JetBrains Mono` (dates/codes).
- **Controls:** Pill buttons (`rounded-full`), soft warm borders, subtle Craft-style `180ms` motion, optional Web Audio micro-sounds (`src/utils/sound.ts`).
