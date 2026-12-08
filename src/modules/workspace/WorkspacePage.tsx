import {
  BookOpen,
  Download,
  LayoutGrid,
  List,
  Moon,
  Plus,
  Search,
  Sun,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Database } from 'sql.js';
import {
  exportWorkspaceBackup,
  importBackup,
  previewBackup,
  triggerFileDownload,
  type BackupPreview,
  type NovelStudioBackup,
} from '../../db/backup';
import { createNovel, getNovelStats, updateNovel } from '../../db/repositories/novelRepo';
import { COVER_PALETTES, getCoverPalette } from '../../design-system/palettes';
import { Badge, Button, EmptyState, Input } from '../../design-system/primitives';
import type { Novel, NovelStatus } from '../../models/novel';
import { isSoundEnabled, playSave, playTap, setSoundEnabled } from '../../utils/sound';

const STATUS_OPTIONS: NovelStatus[] = [
  'Planning',
  'Drafting',
  'Revising',
  'On Hold',
  'Completed',
];

interface WorkspacePageProps {
  db: Database;
  novels: Novel[];
  onSelectNovel: (novelId: string) => void;
  onNovelsChanged: () => void;
}

export function WorkspacePage({
  db,
  novels,
  onSelectNovel,
  onNovelsChanged,
}: WorkspacePageProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'shelf' | 'list'>('shelf');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('novelstudio-theme', theme);
  }, [theme]);

  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('');
  const [status, setStatus] = useState<NovelStatus>('Planning');
  const [language, setLanguage] = useState('English');
  const [synopsis, setSynopsis] = useState('');
  const [coverTheme, setCoverTheme] = useState(COVER_PALETTES[0].id);
  const [formError, setFormError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importState, setImportState] = useState<{
    preview: BackupPreview;
    parsed: NovelStudioBackup | null;
  } | null>(null);
  const [conflictMode, setConflictMode] = useState<'skip' | 'replace'>('skip');

  const filteredNovels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return novels.filter((n) => {
      if (statusFilter !== 'ALL' && n.status !== statusFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.genre.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [novels, query, statusFilter]);

  const statsByNovel = useMemo(() => {
    const map: Record<string, ReturnType<typeof getNovelStats>> = {};
    for (const n of novels) {
      map[n.id] = getNovelStats(db, n.id);
    }
    return map;
  }, [db, novels]);

  function toggleSound() {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) playTap();
  }

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = createNovel(db, {
        title,
        genre,
        status,
        language,
        synopsis,
      });
      updateNovel(db, created.id, {
        customMetadata: { coverTheme },
      });
      playSave();
      setTitle('');
      setGenre('');
      setSynopsis('');
      setFormError('');
      setShowCreateModal(false);
      onNovelsChanged();
      onSelectNovel(created.id);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : String(err));
    }
  }

  function handleExportWorkspace() {
    const backup = exportWorkspaceBackup(db);
    const dateStr = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      `novelstudio-workspace-${dateStr}.json`,
      JSON.stringify(backup, null, 2),
      'application/json'
    );
    playSave();
  }

  function handleExportSqlite() {
    const bytes = db.export();
    const dateStr = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      `novelstudio-${dateStr}.sqlite`,
      bytes,
      'application/x-sqlite3'
    );
    playSave();
  }

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setImportState(previewBackup(db, text));
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function handleConfirmImport() {
    if (!importState?.parsed) return;
    importBackup(db, importState.parsed, conflictMode);
    playSave();
    setImportState(null);
    onNovelsChanged();
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      {/* Crisp White / Frosted Navigation Bar */}
      <header className="h-15 px-8 flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-frosted)] backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-2.5">
          <BookOpen size={18} strokeWidth={2} className="text-[var(--text-primary)]" />
          <span className="font-editorial text-[21px] font-semibold tracking-tight">
            novelstudio
          </span>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileSelected}
            className="hidden"
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={14} />
            Import
          </Button>
          <Button variant="ghost" size="sm" onClick={handleExportWorkspace}>
            <Download size={14} />
            Backup
          </Button>
          <Button variant="ghost" size="sm" onClick={handleExportSqlite}>
            <Download size={14} />
            SQLite
          </Button>
          <button
            type="button"
            onClick={toggleSound}
            aria-label="Toggle studio sound"
            title={soundOn ? 'Mute studio sounds' : 'Enable subtle studio sounds'}
            className="h-8 w-8 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
          <button
            type="button"
            onClick={() => {
              playTap();
              setTheme((t) => (t === 'light' ? 'dark' : 'light'));
            }}
            aria-label="Toggle theme"
            className="h-8 w-8 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
          </button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              playTap();
              setShowCreateModal(true);
            }}
          >
            <Plus size={14} />
            New Novel
          </Button>
        </div>
      </header>

      {/* Novelcrafter-Inspired Soft Warm-Blush Editorial Hero */}
      <section
        style={{ background: 'var(--bg-hero)' }}
        className="border-b border-[var(--border-default)] px-8 py-10"
      >
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="text-[13px] tracking-[0.35em] text-[var(--text-muted)] select-none">
              * * *
            </div>
            <h1 className="font-editorial italic text-[38px] font-medium text-[var(--text-primary)] m-0 leading-tight">
              Write, without restriction.
            </h1>
            <p className="text-[14px] text-[var(--text-secondary)] m-0">
              Your private, local-first bookshelf for crafting characters, power systems,
              worlds, and sprawling story arcs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-56">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search bookshelf..."
                className="w-full h-9 pl-9 pr-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-3.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[12.5px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="ALL">All Statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <div className="flex items-center border border-[var(--border-strong)] rounded-full bg-[var(--bg-surface)] p-0.5">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setViewMode('shelf');
                }}
                aria-label="Bookshelf view"
                className={`p-1.5 rounded-full cursor-pointer ${
                  viewMode === 'shelf'
                    ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <LayoutGrid size={14} />
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setViewMode('list');
                }}
                aria-label="List view"
                className={`p-1.5 rounded-full cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <List size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Bookshelf Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-8 py-10 animate-fade-up">
        {filteredNovels.length === 0 && novels.length > 0 ? (
          <EmptyState
            title="No matching stories"
            description="Try adjusting your search query or status filter."
          />
        ) : viewMode === 'shelf' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
            {/* Reedsy-style Create / Import Book Slot */}
            <div
              style={{ boxShadow: 'var(--shadow-card)' }}
              className="rounded-[12px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] aspect-[3/4] p-5 flex flex-col items-center justify-center gap-4 text-center"
            >
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setShowCreateModal(true);
                }}
                className="flex flex-col items-center gap-2 group cursor-pointer"
              >
                <span className="w-11 h-11 rounded-full bg-[var(--accent-primary)] text-[var(--bg-surface)] flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Plus size={18} />
                </span>
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Create novel
                </span>
              </button>

              <div className="w-16 h-px bg-[var(--border-default)]" />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Upload size={15} />
                <span className="text-[12px]">Import backup</span>
              </button>
            </div>

            {/* Vertical Book-Cover Cards */}
            {filteredNovels.map((novel, idx) => {
              const palette = getCoverPalette(novel.customMetadata.coverTheme, idx);
              const stats = statsByNovel[novel.id];
              const totalLore =
                (stats?.characters ?? 0) +
                (stats?.worldEntities ?? 0) +
                (stats?.storyArcs ?? 0);

              return (
                <button
                  key={novel.id}
                  type="button"
                  onClick={() => {
                    playTap();
                    onSelectNovel(novel.id);
                  }}
                  style={{
                    boxShadow: 'var(--shadow-card)',
                    animationDelay: `${idx * 40}ms`,
                  }}
                  className="group relative text-left rounded-[12px] border border-[var(--border-default)] bg-[var(--bg-surface)] aspect-[3/4] p-5 pl-6 flex flex-col justify-between overflow-hidden cursor-pointer studio-card-interactive animate-fade-up"
                >
                  {/* Realistic Book Spine Crease */}
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: palette.accent }}
                    className="absolute left-0 top-0 bottom-0 w-2 opacity-90"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute left-2 top-0 bottom-0 w-px bg-black/5"
                  />

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-[var(--text-muted)] truncate">
                        {novel.genre || 'Fiction'}
                      </span>
                      <Badge tone={novel.status === 'Drafting' ? 'warm' : 'neutral'}>
                        {novel.status}
                      </Badge>
                    </div>

                    <h2 className="font-editorial text-[22px] font-medium text-[var(--text-primary)] group-hover:underline underline-offset-4 decoration-[var(--border-strong)] m-0 leading-snug">
                      {novel.title}
                    </h2>

                    {novel.synopsis && (
                      <p className="text-[12px] text-[var(--text-secondary)] m-0 line-clamp-3 leading-relaxed">
                        {novel.synopsis}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[var(--border-default)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>
                      {totalLore === 0
                        ? 'Fresh world'
                        : `${stats?.characters ?? 0} chars · ${stats?.worldEntities ?? 0} lore`}
                    </span>
                    <span className="font-mono">{novel.updatedAt.slice(5, 10)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="border border-[var(--border-default)] rounded-[12px] bg-[var(--bg-surface)] overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Genre</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Modified</th>
                </tr>
              </thead>
              <tbody>
                {filteredNovels.map((novel) => (
                  <tr
                    key={novel.id}
                    onClick={() => {
                      playTap();
                      onSelectNovel(novel.id);
                    }}
                    className="border-b last:border-b-0 border-[var(--border-default)] hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-editorial text-[17px] font-medium text-[var(--text-primary)]">
                        {novel.title}
                      </div>
                      {novel.synopsis && (
                        <div className="text-[12px] text-[var(--text-muted)] truncate max-w-md">
                          {novel.synopsis}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-[13px] text-[var(--text-secondary)]">
                      {novel.genre || '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge tone={novel.status === 'Drafting' ? 'warm' : 'neutral'}>
                        {novel.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right text-[12px] text-[var(--text-muted)] font-mono">
                      {novel.updatedAt.slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Create Novel Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[3px] p-4">
          <div className="w-full max-w-md rounded-[14px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 space-y-4 animate-modal-in shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-[24px] font-medium m-0">
                Create New Novel
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-[12px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Esc
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3.5">
              <Input
                id="novel-title"
                label="Title *"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Ashes of the Crown"
                autoFocus
                required
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  id="novel-genre"
                  label="Genre"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  placeholder="e.g. Progression Fantasy"
                />
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="novel-status"
                    className="text-[12px] font-medium text-[var(--text-secondary)]"
                  >
                    Status
                  </label>
                  <select
                    id="novel-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as NovelStatus)}
                    className="h-9 px-2.5 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px] text-[var(--text-primary)]"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Book Spine Color
                </span>
                <div className="flex items-center gap-2">
                  {COVER_PALETTES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      title={p.name}
                      onClick={() => setCoverTheme(p.id)}
                      style={{ backgroundColor: p.accent }}
                      className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                        coverTheme === p.id
                          ? 'ring-2 ring-offset-2 ring-[var(--text-primary)] scale-110'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <Input
                id="novel-language"
                label="Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              />

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="novel-synopsis"
                  className="text-[12px] font-medium text-[var(--text-secondary)]"
                >
                  Premise / Synopsis
                </label>
                <textarea
                  id="novel-synopsis"
                  rows={3}
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  placeholder="What is the heart of this story?"
                  className="p-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] resize-y"
                />
              </div>

              {formError && (
                <p className="text-[12px] text-[var(--status-danger)] m-0">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Open Studio
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Import Preview Modal */}
      {importState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[3px] p-4">
          <div className="w-full max-w-md rounded-[14px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 space-y-4 animate-modal-in shadow-xl">
            <h2 className="font-editorial text-[22px] font-medium m-0">
              Import Backup Preview
            </h2>

            {!importState.preview.valid ? (
              <p className="text-[13px] text-[var(--status-danger)] m-0">
                {importState.preview.error}
              </p>
            ) : (
              <div className="space-y-3 text-[13px]">
                <div className="p-3.5 rounded-[10px] bg-[var(--bg-subtle)] border border-[var(--border-default)] space-y-1">
                  <div>
                    <span className="text-[var(--text-secondary)]">Scope: </span>
                    <span className="font-medium">{importState.preview.scope}</span>
                  </div>
                  <div>
                    <span className="text-[var(--text-secondary)]">Novels: </span>
                    <span className="font-medium">
                      {importState.preview.novelCount} (
                      {importState.preview.novelTitles.join(', ') || 'None'})
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--text-secondary)]">Entities: </span>
                    <span className="font-medium">{importState.preview.entityCount}</span>
                  </div>
                </div>

                {importState.preview.conflictingNovelIds.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[12px] text-[var(--status-warning)] m-0">
                      {importState.preview.conflictingNovelIds.length} novel(s) already
                      exist in this workspace.
                    </p>
                    <select
                      value={conflictMode}
                      onChange={(e) =>
                        setConflictMode(e.target.value as 'skip' | 'replace')
                      }
                      className="w-full h-9 px-2.5 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
                    >
                      <option value="skip">Skip existing novels</option>
                      <option value="replace">Replace existing novels</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setImportState(null)}>
                Cancel
              </Button>
              {importState.preview.valid && (
                <Button variant="primary" onClick={handleConfirmImport}>
                  Import Backup
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
