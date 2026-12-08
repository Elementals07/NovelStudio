# Lessons Learned & Pitfalls to Avoid

## 1. Windows PowerShell 5.1 Command Chaining
- **Mistake:** Using `&&` in `run_command` fails in Windows PowerShell 5.1 (`InvalidEndOfLine`).
- **Rule:** Always use `;` or `if ($LASTEXITCODE -eq 0) { ... }`, e.g.:
  `npm run build; if ($LASTEXITCODE -eq 0) { npm test }`

## 2. `sql.js` Browser WASM Filename
- **Mistake:** Only copying `sql-wasm.wasm` to `public/` caused `CompileError: expected magic word 00 61 73 6d, found 3c 21 64 6f` in the browser because `sql.js@1.17.0` requests `/sql-wasm-browser.wasm`, which fell back to Vite's `index.html`.
- **Rule:** Keep **both** `public/sql-wasm.wasm` and `public/sql-wasm-browser.wasm` in sync with `node_modules/sql.js/dist/`.

## 3. Seed Data vs. Unit Tests
- **Mistake:** Inserting `'rt-parent'` in a test threw `UNIQUE constraint failed` because `initDatabase()` automatically runs `seedDefaults(db)`.
- **Rule:** Tests should reuse seeded system IDs (`sys-character`, `rt-parent`, etc.) or use unique test IDs.

## 4. TypeScript Config for Vitest Node Imports
- **Mistake:** `tsc -b` failed on `node:path` and `process` in `src/tests/` when `tsconfig.app.json` only had `"types": ["vite/client"]`.
- **Rule:** Keep `"types": ["vite/client", "node"]` in `tsconfig.app.json`.

## 5. UI/UX Anti-Patterns Rejected by User
- **Avoid:** Cold gray SaaS tables, dark/cramped Novelcrafter-workspace styling, and empty `0`-counter dashboard stat grids.
- **Prefer:** Airy warm alabaster/blush-rose light editorial theme, `Newsreader` + `Plus Jakarta Sans`, vertical `3:4` book-cover cards, and high-information-efficiency cards (name + role pills + summary).
