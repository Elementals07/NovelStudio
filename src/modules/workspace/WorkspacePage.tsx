import {
  BookMarked,
  CalendarClock,
  Check,
  Download,
  Feather,
  FileText,
  GitFork,
  Globe,
  ImagePlus,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Library,
  List,
  Moon,
  MoreVertical,
  Plus,
  Search,
  Sparkles,
  Sun,
  Trash2,
  TrendingUp,
  Upload,
  Users,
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
import {
  createNovel,
  deleteNovel,
  getNovelStats,
  updateNovel,
} from '../../db/repositories/novelRepo';
import {
  COVER_PALETTES,
  getFallbackCoverUrl,
} from '../../design-system/palettes';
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

type SortBy = 'updated' | 'title' | 'status';

function getStatusPillClass(status: NovelStatus): string {
  switch (status) {
    case 'Drafting':
      return 'bg-[#c2593f]/90 text-white';
    case 'Planning':
      return 'bg-[#6d4aff]/90 text-white';
    case 'Revising':
      return 'bg-[#b45309]/90 text-white';
    case 'Completed':
      return 'bg-[#15803d]/90 text-white';
    default:
      return 'bg-black/60 text-white';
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
  const [sortBy, setSortBy] = useState<SortBy>('updated');
  const [viewMode, setViewMode] = useState<'shelf' | 'list'>('shelf');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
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
  const [coverImageData, setCoverImageData] = useState<string>('');
  const [formError, setFormError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const createCoverInputRef = useRef<HTMLInputElement | null>(null);
  const replaceCoverInputRef = useRef<HTMLInputElement | null>(null);
  const [coverTargetId, setCoverTargetId] = useState<string | null>(null);
  const [coverNotice, setCoverNotice] = useState('');
  const [isCoverDragOver, setIsCoverDragOver] = useState(false);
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
        setOpenMenuId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredNovels = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = novels.filter((n) => {
      if (statusFilter !== 'ALL' && n.status !== statusFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.genre.toLowerCase().includes(q) ||
        n.synopsis.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [novels, query, statusFilter, sortBy]);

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

  function readCoverFile(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        reject(new Error('Please choose an image file (PNG, JPG, WEBP, SVG).'));
        return;
      }
      if (file.size > 8 * 1024 * 1024) {
        reject(new Error('Image is too large. Please use one under 8 MB.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('Could not read that image.'));
      };
      reader.onerror = () => reject(new Error('Could not read that image.'));
      reader.readAsDataURL(file);
    });
  }

  function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    readCoverFile(file)
      .then((dataUrl) => {
        setCoverImageData(dataUrl);
        setFormError('');
        playSave();
      })
      .catch((err) => setFormError(err instanceof Error ? err.message : String(err)));
  }

  function handleCreateCoverDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsCoverDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    readCoverFile(file)
      .then((dataUrl) => {
        setCoverImageData(dataUrl);
        setFormError('');
        playSave();
      })
      .catch((err) => setFormError(err instanceof Error ? err.message : String(err)));
  }

  function requestCoverChange(novelId: string) {
    setCoverTargetId(novelId);
    setCoverNotice('');
    setOpenMenuId(null);
    playTap();
    replaceCoverInputRef.current?.click();
  }

  function handleReplaceCoverFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !coverTargetId) return;
    const target = novels.find((n) => n.id === coverTargetId);
    if (!target) return;
    readCoverFile(file)
      .then((dataUrl) => {
        updateNovel(db, coverTargetId, {
          customMetadata: { ...target.customMetadata, coverImage: dataUrl },
        });
        playSave();
        setCoverNotice(`New cover saved for “${target.title}”.`);
        onNovelsChanged();
      })
      .catch((err) =>
        setCoverNotice(err instanceof Error ? err.message : String(err))
      )
      .finally(() => setCoverTargetId(null));
  }

  function handleRemoveCover(novelId: string) {
    const target = novels.find((n) => n.id === novelId);
    if (!target) return;
    const nextMeta = { ...target.customMetadata };
    delete nextMeta.coverImage;
    updateNovel(db, novelId, { customMetadata: nextMeta });
    setOpenMenuId(null);
    setCoverNotice(`Removed custom cover for “${target.title}”. Using genre art instead.`);
    onNovelsChanged();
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
      const meta: Record<string, string> = { coverTheme };
      if (coverImageData) meta.coverImage = coverImageData;
      updateNovel(db, created.id, { customMetadata: meta });
      playSave();
      setTitle('');
      setGenre('');
      setSynopsis('');
      setCoverImageData('');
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

  function handleDeleteNovel(novelId: string) {
    deleteNovel(db, novelId);
    setOpenMenuId(null);
    onNovelsChanged();
  }

  const latestNovelId = novels[0]?.id ?? null;

  return (
    <div
      className="flex h-screen w-screen overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]"
      onClick={() => {
        if (openMenuId) setOpenMenuId(null);
      }}
    >
      {/* Compact Vertical Sidebar matching Reference */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:flex w-[240px] shrink-0 flex-col border-r border-[var(--border-default)] bg-[var(--bg-surface)] select-none"
      >
        <div className="px-4 pt-4 pb-3 flex items-center gap-2.5 border-b border-[var(--border-default)]">
          <span className="w-8 h-8 rounded-[9px] bg-[var(--accent-subtle)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
            <Feather size={16} strokeWidth={2.1} />
          </span>
          <div className="min-w-0">
            <div className="font-editorial font-semibold text-[18px] leading-tight text-[var(--text-primary)]">
              NovelStudio
            </div>
            <div className="text-[11px] text-[var(--text-muted)] truncate">
              Your World. Your Stories.
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          <div className="space-y-0.5">
            <div className="px-2.5 pb-1 text-[10.5px] font-bold uppercase tracking-[0.09em] text-[var(--text-muted)]">
              STUDIO
            </div>
            <button
              type="button"
              className="w-full h-9 px-2.5 flex items-center gap-2.5 rounded-[9px] text-[13.5px] bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-semibold cursor-pointer"
            >
              <Library size={16} strokeWidth={2} />
              <span>Bookshelf</span>
            </button>
            <button
              type="button"
              disabled={!latestNovelId}
              onClick={() => latestNovelId && onSelectNovel(latestNovelId)}
              title={latestNovelId ? 'Open latest novel overview' : 'Create a novel first'}
              className="w-full h-9 px-2.5 flex items-center gap-2.5 rounded-[9px] text-[13.5px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <LayoutDashboard size={16} strokeWidth={1.9} />
              <span>Overview</span>
            </button>
          </div>

          <div className="space-y-0.5">
            <div className="px-2.5 pb-1 text-[10.5px] font-bold uppercase tracking-[0.09em] text-[var(--text-muted)]">
              WORLDBUILDING
            </div>
            {[
              { label: 'Characters', icon: <Users size={15} /> },
              { label: 'World & Lore', icon: <Globe size={15} /> },
              { label: 'Timeline', icon: <CalendarClock size={15} /> },
              { label: 'Story Arcs', icon: <Layers size={15} /> },
              { label: 'Relationships', icon: <GitFork size={15} /> },
              { label: 'Progression', icon: <TrendingUp size={15} /> },
              { label: 'Foreshadowing', icon: <Sparkles size={15} /> },
            ].map((item) => (
              <div
                key={item.label}
                title="Select a novel from the Bookshelf to open this module"
                className="w-full h-8.5 px-2.5 flex items-center gap-2.5 rounded-[9px] text-[13px] text-[var(--text-muted)] opacity-70"
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </div>
            ))}
          </div>

          <div className="space-y-0.5">
            <div className="px-2.5 pb-1 text-[10.5px] font-bold uppercase tracking-[0.09em] text-[var(--text-muted)]">
              RESOURCES
            </div>
            {[
              { label: 'Documents', icon: <FileText size={15} /> },
              { label: 'Terms', icon: <BookMarked size={15} /> },
            ].map((item) => (
              <div
                key={item.label}
                title="Select a novel from the Bookshelf to open this module"
                className="w-full h-8.5 px-2.5 flex items-center gap-2.5 rounded-[9px] text-[13px] text-[var(--text-muted)] opacity-70"
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </div>
            ))}
          </div>
        </nav>

        <div className="p-3 border-t border-[var(--border-default)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleExportWorkspace}
              title="Export JSON Backup"
              className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-[8px] text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              <Download size={13} />
              <span>Backup</span>
            </button>
            <button
              type="button"
              onClick={handleExportSqlite}
              title="Export SQLite Database"
              className="h-8 px-2 inline-flex items-center rounded-[8px] text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              <span>.sqlite</span>
            </button>
          </div>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={toggleSound}
              aria-label="Toggle studio sound"
              className="h-8 w-8 flex items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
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
              className="h-8 w-8 flex items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Bookshelf Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileSelected}
          className="hidden"
        />
        <input
          ref={replaceCoverInputRef}
          type="file"
          accept="image/*"
          onChange={handleReplaceCoverFile}
          className="hidden"
        />

        {/* Illustrated Fantasy Landscape Hero */}
        <section className="relative border-b border-[var(--border-default)] overflow-hidden shrink-0">
          <img
            src="/assets/hero-landscape.svg"
            alt=""
            aria-hidden="true"
            className={`absolute inset-0 w-full h-full object-cover object-right pointer-events-none select-none ${
              theme === 'dark' ? 'opacity-30' : 'opacity-100'
            }`}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[var(--bg-canvas)]/95 via-[var(--bg-canvas)]/35 to-transparent pointer-events-none"
          />

          <div className="relative max-w-[1440px] mx-auto px-6 md:px-9 py-8 md:py-10 space-y-6">
            {/* Mobile top utility bar */}
            <div className="flex md:hidden items-center justify-between">
              <div className="flex items-center gap-2">
                <Feather size={17} className="text-[var(--accent-primary)]" />
                <span className="font-editorial font-semibold text-[18px]">NovelStudio</span>
              </div>
              <button
                type="button"
                onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
                aria-label="Toggle theme"
                className="h-8 w-8 flex items-center justify-center rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)]"
              >
                {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
              </button>
            </div>

            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-gold-soft)] border border-[var(--border-gold)]">
                <Feather size={13} className="text-[var(--accent-gold-strong)]" />
                <span className="font-display text-[10.5px] uppercase tracking-[0.22em] text-[var(--accent-gold-strong)]">
                  The Scribe's Desk
                </span>
              </div>
              <h1 className="font-editorial text-[36px] md:text-[48px] font-semibold text-[var(--text-primary)] m-0 leading-[1.08]">
                Forge your next <span className="gold-foil-text">legend.</span>
              </h1>
              <p className="text-[15.5px] text-[var(--text-secondary)] m-0 max-w-lg">
                Shape worlds, summon characters, and turn a single spark into a saga.
              </p>
            </div>

            {/* Action Bar + Search/Filter/View Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant="primary"
                  onClick={() => {
                    playTap();
                    setShowCreateModal(true);
                  }}
                >
                  <Plus size={15} />
                  New Novel
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={14} />
                  Import
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative w-64 sm:w-72">
                  <Search
                    size={14}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search worlds, characters, arcs..."
                    className="w-full h-9.5 pl-9.5 pr-3.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>

                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-9.5 px-3.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px] font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                >
                  <option value="ALL">All Status</option>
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
                    aria-label="Bookshelf grid view"
                    className={`p-1.5 rounded-full cursor-pointer transition-colors ${
                      viewMode === 'shelf'
                        ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <LayoutGrid size={15} />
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
                        ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <List size={15} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* My Worlds Collection */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 md:px-9 py-7 space-y-5 animate-fade-up">
          {coverNotice && (
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-[12px] border border-[var(--border-gold)] bg-[var(--accent-gold-soft)] text-[13px] text-[var(--text-secondary)] animate-fade-up">
              <span className="inline-flex items-center gap-2">
                <ImagePlus size={14} className="text-[var(--accent-gold-strong)]" />
                {coverNotice}
              </span>
              <button
                type="button"
                onClick={() => setCoverNotice('')}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Dismiss"
              >
                ×
              </button>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h2 className="font-editorial text-[22px] font-semibold text-[var(--text-primary)] m-0">
                My Worlds
              </h2>
              <span className="inline-flex items-center justify-center min-w-6 h-6 px-2 rounded-full bg-[var(--bg-subtle)] text-[12px] font-semibold text-[var(--text-secondary)]">
                {filteredNovels.length}
              </span>
            </div>

            <div className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)]">
              <span>Sort by:</span>
              <select
                aria-label="Sort novels"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortBy)}
                className="h-8.5 px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] text-[13px] font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              >
                <option value="updated">Updated</option>
                <option value="title">Title</option>
                <option value="status">Status</option>
              </select>
            </div>
          </div>

          {filteredNovels.length === 0 && novels.length > 0 ? (
            <EmptyState
              title="No matching worlds"
              description="Try adjusting your search query or status filter."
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
          ) : filteredNovels.length === 0 ? (
            <EmptyState
              title="Your bookshelf is ready"
              description="Create your first novel to start building characters, worlds, progression systems, and story arcs."
              action={
                <Button variant="primary" onClick={() => setShowCreateModal(true)}>
                  <Plus size={15} />
                  Create First Novel
                </Button>
              }
            />
          ) : viewMode === 'shelf' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5">
              {filteredNovels.map((novel, idx) => {
                const stats = statsByNovel[novel.id];
                const coverSrc =
                  novel.customMetadata.coverImage ||
                  getFallbackCoverUrl(novel.genre, idx);
                const menuOpen = openMenuId === novel.id;

                return (
                  <div
                    key={novel.id}
                    style={{
                      boxShadow: 'var(--shadow-card)',
                      animationDelay: `${Math.min(idx * 40, 240)}ms`,
                    }}
                    className="group relative rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-panel)] aspect-[3/4] overflow-hidden studio-card-interactive card-glow-gold animate-fade-up"
                  >
                    {/* Full-card Cover Artwork */}
                    <img
                      src={coverSrc}
                      alt={novel.title}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />

                    {/* Top & Bottom Dark Vignettes for Crisp Readability */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-b from-[#0d0b18]/75 via-[#0d0b18]/15 to-[#0d0b18]/92"
                    />

                    {/* Three-dot Contextual Menu */}
                    <div
                      className="absolute top-3.5 right-3.5 z-20"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        aria-label={`Actions for ${novel.title}`}
                        onClick={() => {
                          playTap();
                          setOpenMenuId(menuOpen ? null : novel.id);
                        }}
                        className="w-8 h-8 rounded-full bg-black/35 hover:bg-black/60 text-white flex items-center justify-center cursor-pointer transition-colors focus:outline-none"
                      >
                        <MoreVertical size={15} />
                      </button>

                      {menuOpen && (
                        <div className="absolute right-0 mt-1.5 w-52 rounded-[12px] border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xl py-1 z-30 animate-modal-in">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              onSelectNovel(novel.id);
                            }}
                            className="w-full px-3.5 py-2 text-left text-[13px] font-medium hover:bg-[var(--bg-subtle)] cursor-pointer"
                          >
                            Open Studio
                          </button>
                          <button
                            type="button"
                            onClick={() => requestCoverChange(novel.id)}
                            className="w-full px-3.5 py-2 text-left text-[13px] font-medium hover:bg-[var(--bg-subtle)] flex items-center gap-1.5 cursor-pointer"
                          >
                            <ImagePlus size={13} className="text-[var(--accent-gold-strong)]" />
                            {novel.customMetadata.coverImage ? 'Replace cover image' : 'Add cover image'}
                          </button>
                          {novel.customMetadata.coverImage && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCover(novel.id)}
                              className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                            >
                              Reset to genre art
                            </button>
                          )}
                          <div className="my-1 h-px bg-[var(--border-default)]" />
                          <button
                            type="button"
                            onClick={() => handleDeleteNovel(novel.id)}
                            className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-[var(--status-danger)] hover:bg-[var(--bg-subtle)] flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 size={13} />
                            Delete Novel
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Clickable Card Body matching Reference Hierarchy */}
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        onSelectNovel(novel.id);
                      }}
                      className="relative z-10 w-full h-full p-5 flex flex-col justify-between text-left cursor-pointer focus:outline-none"
                    >
                      {/* Top-Left Title & Genre */}
                      <div className="pr-9 space-y-1">
                        <h3 className="font-editorial text-[25px] font-semibold gold-foil-text m-0 leading-[1.15] line-clamp-2 drop-shadow-xs">
                          {novel.title}
                        </h3>
                        <p className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-gold-bright)]/90 m-0 truncate">
                          {novel.genre || 'Fiction'}
                        </p>
                      </div>

                      {/* Bottom Status Badge & Compact Stats */}
                      <div className="space-y-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide shadow-xs ${getStatusPillClass(
                            novel.status
                          )}`}
                        >
                          {novel.status}
                        </span>

                        <div className="pt-2.5 border-t border-white/15 flex items-center justify-between text-[12px] text-white/85">
                          <span className="truncate">
                            {stats?.characters ?? 0} chars · {stats?.worldEntities ?? 0} lore ·{' '}
                            {stats?.storyArcs ?? 0} arcs
                          </span>
                          <span className="font-mono text-[11px] text-white/70 shrink-0 ml-2">
                            {novel.updatedAt.slice(5, 10)}
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>
                );
              })}

              {/* Subtle Create New World Slot (balances 1-3 novel shelves) */}
              {!query.trim() && statusFilter === 'ALL' && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setShowCreateModal(true);
                  }}
                  className="group rounded-[16px] border-2 border-dashed border-[var(--border-gold)] bg-[var(--bg-surface)]/75 hover:bg-[var(--bg-surface)] hover:border-[var(--accent-gold)] aspect-[3/4] p-6 flex flex-col items-center justify-center gap-3.5 text-center cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
                >
                  <span className="w-12 h-12 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold-strong)] flex items-center justify-center group-hover:scale-110 group-hover:bg-[var(--accent-gold)] group-hover:text-[#241a08] transition-all duration-200">
                    <Plus size={20} />
                  </span>
                  <div className="space-y-1">
                    <span className="block font-editorial text-[20px] font-semibold text-[var(--text-primary)]">
                      Create New World
                    </span>
                    <span className="block text-[13px] text-[var(--text-muted)]">
                      Begin a new story studio
                    </span>
                  </div>
                </button>
              )}
            </div>
          ) : (
            <div
              style={{ boxShadow: 'var(--shadow-card)' }}
              className="border border-[var(--border-default)] rounded-[16px] bg-[var(--bg-surface)] overflow-hidden"
            >
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-[12px] font-semibold text-[var(--text-secondary)]">
                    <th className="py-3.5 px-5">Title</th>
                    <th className="py-3.5 px-4">Genre</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Canon</th>
                    <th className="py-3.5 px-5 text-right">Modified</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-default)] text-[14px]">
                  {filteredNovels.map((novel, idx) => {
                    const stats = statsByNovel[novel.id];
                    const coverSrc =
                      novel.customMetadata.coverImage ||
                      getFallbackCoverUrl(novel.genre, idx);
                    return (
                      <tr
                        key={novel.id}
                        onClick={() => {
                          playTap();
                          onSelectNovel(novel.id);
                        }}
                        className="hover:bg-[var(--bg-subtle)]/70 cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <img
                              src={coverSrc}
                              alt=""
                              className="w-9 h-12 rounded-[6px] object-cover shrink-0 border border-[var(--border-default)]"
                            />
                            <div className="min-w-0">
                              <div className="font-editorial text-[18px] font-semibold text-[var(--text-primary)]">
                                {novel.title}
                              </div>
                              {novel.synopsis && (
                                <div className="text-[12.5px] text-[var(--text-muted)] truncate max-w-md">
                                  {novel.synopsis}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[var(--text-secondary)]">
                          {novel.genre || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge tone="accent">{novel.status}</Badge>
                        </td>
                        <td className="py-3.5 px-4 text-[13px] text-[var(--text-secondary)]">
                          {stats?.characters ?? 0} chars · {stats?.worldEntities ?? 0} lore
                        </td>
                        <td className="py-3.5 px-5 text-right text-[12.5px] text-[var(--text-muted)] font-mono">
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
      </div>

      {/* Create Novel Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-[20px] border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden animate-modal-in shadow-2xl">
            <div className="px-6 py-4 border-b border-[var(--border-default)] bg-[var(--bg-subtle)] flex items-center justify-between">
              <div>
                <h2 className="font-editorial text-[24px] font-semibold m-0 leading-tight">
                  Create New Novel
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)] m-0">
                  Name your world and choose a cover or palette
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-2.5 py-1 rounded-full bg-[var(--bg-surface)] text-[11.5px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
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
                placeholder="e.g. Eclipsed Thrones"
                autoFocus
                required
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  id="novel-genre"
                  label="Genre"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  placeholder="e.g. Epic Fantasy"
                />
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="novel-status"
                    className="text-[13px] font-semibold text-[var(--text-secondary)]"
                  >
                    Status
                  </label>
                  <select
                    id="novel-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as NovelStatus)}
                    className="h-10 px-3 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[14px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
                  Cover artwork
                </span>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => createCoverInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      createCoverInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsCoverDragOver(true);
                  }}
                  onDragLeave={() => setIsCoverDragOver(false)}
                  onDrop={handleCreateCoverDrop}
                  className={`relative flex items-center gap-4 p-3 rounded-[14px] border-2 border-dashed cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] ${
                    isCoverDragOver
                      ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:border-[var(--accent-gold)]'
                  }`}
                >
                  {coverImageData ? (
                    <img
                      src={coverImageData}
                      alt="Selected cover preview"
                      className="w-14 aspect-[3/4] rounded-[6px] object-cover border border-[var(--border-gold)] shrink-0"
                    />
                  ) : (
                    <span className="w-14 aspect-[3/4] rounded-[6px] bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--accent-gold-strong)] shrink-0">
                      <ImagePlus size={20} />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                      {coverImageData ? 'Your cover is ready' : 'Drop your own cover artwork'}
                    </div>
                    <div className="text-[12.5px] text-[var(--text-muted)]">
                      {coverImageData
                        ? 'Click or drop a new image to replace it.'
                        : 'Click to browse or drag & drop · PNG, JPG, WEBP, SVG · up to 8 MB'}
                    </div>
                  </div>
                  {coverImageData && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCoverImageData('');
                      }}
                      className="shrink-0 text-[12px] font-semibold text-[var(--status-danger)] hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                  <input
                    ref={createCoverInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                </div>

                <div className="flex flex-col gap-1.5 pt-1">
                  <span className="text-[12.5px] font-semibold text-[var(--text-secondary)]">
                    …or pick an accent palette for the placeholder cover
                  </span>
                  <div className="flex items-center gap-2">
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
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-white cursor-pointer transition-transform ${
                            selected
                              ? 'ring-2 ring-offset-2 ring-[var(--accent-gold)] scale-110'
                              : 'opacity-80 hover:opacity-100'
                          }`}
                        >
                          {selected && <Check size={12} strokeWidth={3} />}
                        </button>
                      );
                    })}
                  </div>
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
                  className="text-[13px] font-semibold text-[var(--text-secondary)]"
                >
                  Premise / Synopsis
                </label>
                <textarea
                  id="novel-synopsis"
                  rows={3}
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  placeholder="What is the heart of this story?"
                  className="p-3 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] resize-y"
                />
              </div>

              {formError && (
                <p className="text-[13px] text-[var(--status-danger)] m-0">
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
              <p className="text-[13.5px] text-[var(--status-danger)] m-0">
                {importState.preview.error}
              </p>
            ) : (
              <div className="space-y-3 text-[13.5px]">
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
                    <p className="text-[12.5px] text-[var(--status-warning)] m-0">
                      {importState.preview.conflictingNovelIds.length} novel(s) already
                      exist in this workspace.
                    </p>
                    <select
                      value={conflictMode}
                      onChange={(e) =>
                        setConflictMode(e.target.value as 'skip' | 'replace')
                      }
                      className="w-full h-10 px-3 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[14px]"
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
