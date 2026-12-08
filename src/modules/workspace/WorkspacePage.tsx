import {
  ArrowRight,
  BookOpen,
  Check,
  Download,
  LayoutGrid,
  List,
  Moon,
  Plus,
  Search,
  Sparkles,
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

function getStatusBadgeTone(status: NovelStatus) {
  switch (status) {
    case 'Drafting':
      return 'coral' as const;
    case 'Planning':
      return 'violet' as const;
    case 'Revising':
      return 'amber' as const;
    case 'Completed':
      return 'mint' as const;
    default:
      return 'neutral' as const;
  }
}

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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowCreateModal(false);
        setImportState(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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

  const selectedPalette = getCoverPalette(coverTheme, 0);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      {/* Frosted Creative Studio Top Bar */}
      <header className="h-15 px-6 md:px-8 flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-frosted)] backdrop-blur-md sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <span
            style={{
              background: 'linear-gradient(135deg, #7c3aed 0%, #ff5a5f 100%)',
            }}
            className="w-8 h-8 rounded-[10px] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(124,58,237,0.28)]"
          >
            <BookOpen size={16} strokeWidth={2.2} />
          </span>
          <span className="font-editorial text-[22px] font-semibold tracking-tight">
            novelstudio
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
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
            <span className="hidden sm:inline">Import</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={handleExportWorkspace}>
            <Download size={14} />
            <span className="hidden sm:inline">Backup</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={handleExportSqlite}>
            <Download size={14} />
            <span className="hidden md:inline">SQLite</span>
          </Button>
          <button
            type="button"
            onClick={toggleSound}
            aria-label="Toggle studio sound"
            title={soundOn ? 'Mute studio sounds' : 'Enable subtle studio sounds'}
            className="h-8 w-8 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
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
            className="h-8 w-8 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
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

      {/* Prism Storybook Hero */}
      <section
        style={{ background: 'var(--bg-hero)' }}
        className="border-b border-[var(--border-default)] px-6 md:px-8 py-9 md:py-11"
      >
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-surface)]/80 border border-[var(--border-default)] text-[11.5px] font-semibold text-[var(--accent-primary)] shadow-2xs">
                <Sparkles size={12} />
                Creative Worldbuilding Studio
              </div>
              <h1 className="font-editorial italic text-[36px] md:text-[44px] font-semibold text-[var(--text-primary)] m-0 leading-[1.12]">
                Every universe begins with a spark.
              </h1>
              <p className="text-[14.5px] text-[var(--text-secondary)] m-0 max-w-xl leading-relaxed">
                Shape unforgettable characters, power systems, kingdoms, and sprawling story
                arcs—stored privately in your local studio.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search titles, genres, tags..."
                  className="w-full h-9.5 pl-9.5 pr-3.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-subtle)] transition-all"
                />
              </div>

              <div className="flex items-center border border-[var(--border-strong)] rounded-full bg-[var(--bg-surface)] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setViewMode('shelf');
                  }}
                  aria-label="Bookshelf view"
                  className={`p-1.5 rounded-full cursor-pointer transition-colors ${
                    viewMode === 'shelf'
                      ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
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
                  className={`p-1.5 rounded-full cursor-pointer transition-colors ${
                    viewMode === 'list'
                      ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <List size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playTap();
                setStatusFilter('ALL');
              }}
              className={`h-7.5 px-3.5 rounded-full text-[12px] font-semibold border cursor-pointer transition-all active:scale-[0.97] ${
                statusFilter === 'ALL'
                  ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-xs'
                  : 'bg-[var(--bg-surface)]/80 text-[var(--text-secondary)] border-[var(--border-default)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              All Worlds ({novels.length})
            </button>
            {STATUS_OPTIONS.map((s) => {
              const active = statusFilter === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    playTap();
                    setStatusFilter(s);
                  }}
                  className={`h-7.5 px-3.5 rounded-full text-[12px] font-semibold border cursor-pointer transition-all active:scale-[0.97] ${
                    active
                      ? 'bg-[var(--accent-primary)] text-white border-transparent shadow-xs'
                      : 'bg-[var(--bg-surface)]/80 text-[var(--text-secondary)] border-[var(--border-default)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bookshelf Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 md:px-8 py-9 animate-fade-up">
        {filteredNovels.length === 0 && novels.length > 0 ? (
          <EmptyState
            title="No matching stories"
            description="Try adjusting your search query or selecting a different status filter."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('ALL');
                }}
              >
                Reset Filters
              </Button>
            }
          />
        ) : viewMode === 'shelf' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {/* Create / Import Book Slot */}
            <div
              style={{ boxShadow: 'var(--shadow-card)' }}
              className="rounded-[18px] border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/70 aspect-[3/4] p-6 flex flex-col items-center justify-center gap-5 text-center hover:border-[var(--accent-primary)]/50 transition-colors"
            >
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setShowCreateModal(true);
                }}
                className="flex flex-col items-center gap-3 group cursor-pointer"
              >
                <span
                  style={{
                    background: 'linear-gradient(135deg, #7c3aed 0%, #ff5a5f 100%)',
                  }}
                  className="w-13 h-13 rounded-full text-white flex items-center justify-center shadow-[0_8px_22px_rgba(124,58,237,0.3)] group-hover:scale-110 transition-transform duration-200"
                >
                  <Plus size={22} />
                </span>
                <div className="space-y-0.5">
                  <span className="block font-editorial text-[18px] font-semibold text-[var(--text-primary)]">
                    Create a new world
                  </span>
                  <span className="block text-[12px] text-[var(--text-muted)]">
                    Start a fresh novel studio
                  </span>
                </div>
              </button>

              <div className="w-20 h-px bg-[var(--border-default)]" />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-medium text-[var(--text-secondary)] bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
              >
                <Upload size={13} />
                <span>Import backup</span>
              </button>
            </div>

            {/* Expressive Book-Cover Cards */}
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
                    animationDelay: `${idx * 45}ms`,
                  }}
                  className="group relative text-left rounded-[18px] border border-[var(--border-default)] bg-[var(--bg-surface)] aspect-[3/4] flex flex-col justify-between overflow-hidden cursor-pointer studio-card-interactive animate-fade-up"
                >
                  {/* Illustrated Gradient Cover Band */}
                  <div
                    style={{ background: palette.gradient }}
                    className="relative h-[38%] w-full p-4 pl-5 flex flex-col justify-between overflow-hidden shrink-0"
                  >
                    {/* Subtle Book Spine Crease */}
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-0 bottom-0 w-2.5 bg-black/15"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-white/15 blur-xl group-hover:scale-125 transition-transform duration-300"
                    />

                    <div className="relative flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-black/20 backdrop-blur-xs text-[10.5px] font-semibold text-white/95 truncate max-w-[130px]">
                        {novel.genre || 'Fiction'}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-white/90 text-[10.5px] font-bold text-[#17152b] shadow-2xs shrink-0">
                        {novel.status}
                      </span>
                    </div>

                    <div className="relative font-editorial italic text-[13px] text-white/85 truncate">
                      {novel.language}
                    </div>
                  </div>

                  {/* Book Body */}
                  <div className="flex-1 p-5 pl-6 flex flex-col justify-between relative">
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: palette.accent }}
                      className="absolute left-0 top-0 bottom-0 w-1.5 opacity-85"
                    />

                    <div className="space-y-2">
                      <h2 className="font-editorial text-[21px] font-semibold text-[var(--text-primary)] m-0 leading-snug line-clamp-2 group-hover:text-[var(--accent-primary)] transition-colors">
                        {novel.title}
                      </h2>

                      {novel.synopsis ? (
                        <p className="text-[12.5px] text-[var(--text-secondary)] m-0 line-clamp-3 leading-relaxed">
                          {novel.synopsis}
                        </p>
                      ) : (
                        <p className="text-[12px] italic text-[var(--text-muted)] m-0">
                          Ready for its opening premise...
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[var(--border-default)] flex items-center justify-between text-[11.5px]">
                      <span className="text-[var(--text-muted)] font-medium">
                        {totalLore === 0
                          ? 'Fresh world'
                          : `${stats?.characters ?? 0} chars · ${stats?.worldEntities ?? 0} lore`}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                        Enter
                        <ArrowRight size={12} />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="border border-[var(--border-default)] rounded-[16px] bg-[var(--bg-surface)] overflow-hidden shadow-[var(--shadow-card)]">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  <th className="py-3.5 px-5">Title</th>
                  <th className="py-3.5 px-4">Genre</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Modified</th>
                </tr>
              </thead>
              <tbody>
                {filteredNovels.map((novel, idx) => {
                  const palette = getCoverPalette(novel.customMetadata.coverTheme, idx);
                  return (
                    <tr
                      key={novel.id}
                      onClick={() => {
                        playTap();
                        onSelectNovel(novel.id);
                      }}
                      className="border-b last:border-b-0 border-[var(--border-default)] hover:bg-[var(--bg-subtle)]/70 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <span
                            style={{ background: palette.gradient }}
                            className="w-3.5 h-8 rounded-[4px] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-editorial text-[18px] font-semibold text-[var(--text-primary)]">
                              {novel.title}
                            </div>
                            {novel.synopsis && (
                              <div className="text-[12px] text-[var(--text-muted)] truncate max-w-md">
                                {novel.synopsis}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[13px] text-[var(--text-secondary)]">
                        {novel.genre || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge tone={getStatusBadgeTone(novel.status)}>
                          {novel.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-5 text-right text-[12px] text-[var(--text-muted)] font-mono">
                        {novel.updatedAt.slice(0, 10)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Create Novel Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-[20px] border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden animate-modal-in shadow-2xl">
            <div
              style={{ background: selectedPalette.gradient }}
              className="px-6 py-4 flex items-center justify-between text-white"
            >
              <div>
                <h2 className="font-editorial text-[24px] font-semibold m-0 leading-tight">
                  Create New Novel
                </h2>
                <p className="text-[12px] text-white/85 m-0">
                  Choose a cover palette and name your world
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-2.5 py-1 rounded-full bg-black/20 text-[11px] font-semibold text-white hover:bg-black/30 cursor-pointer"
              >
                Esc
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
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
                    className="text-[12px] font-semibold text-[var(--text-secondary)]"
                  >
                    Status
                  </label>
                  <select
                    id="novel-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as NovelStatus)}
                    className="h-9.5 px-3 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                  Cover Palette —{' '}
                  <span className="text-[var(--text-primary)]">{selectedPalette.name}</span>
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  {COVER_PALETTES.map((p) => {
                    const selected = coverTheme === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        title={p.name}
                        onClick={() => {
                          playTap();
                          setCoverTheme(p.id);
                        }}
                        style={{ background: p.gradient }}
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-white cursor-pointer transition-transform ${
                          selected
                            ? 'ring-2 ring-offset-2 ring-[var(--accent-primary)] scale-110'
                            : 'opacity-80 hover:opacity-100 hover:scale-105'
                        }`}
                      >
                        {selected && <Check size={13} strokeWidth={3} />}
                      </button>
                    );
                  })}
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
                  className="text-[12px] font-semibold text-[var(--text-secondary)]"
                >
                  Premise / Synopsis
                </label>
                <textarea
                  id="novel-synopsis"
                  rows={3}
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  placeholder="What is the heart of this story?"
                  className="p-3 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-subtle)] resize-y transition-all"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-[20px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 space-y-4 animate-modal-in shadow-2xl">
            <h2 className="font-editorial text-[24px] font-semibold m-0">
              Import Backup Preview
            </h2>

            {!importState.preview.valid ? (
              <p className="text-[13px] text-[var(--status-danger)] m-0">
                {importState.preview.error}
              </p>
            ) : (
              <div className="space-y-3 text-[13px]">
                <div className="p-4 rounded-[12px] bg-[var(--bg-subtle)] border border-[var(--border-default)] space-y-1.5">
                  <div>
                    <span className="text-[var(--text-secondary)]">Scope: </span>
                    <span className="font-semibold">{importState.preview.scope}</span>
                  </div>
                  <div>
                    <span className="text-[var(--text-secondary)]">Novels: </span>
                    <span className="font-semibold">
                      {importState.preview.novelCount} (
                      {importState.preview.novelTitles.join(', ') || 'None'})
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--text-secondary)]">Entities: </span>
                    <span className="font-semibold">{importState.preview.entityCount}</span>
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
                      className="w-full h-9.5 px-3 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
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
