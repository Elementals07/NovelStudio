import {
  ArrowRight,
  BookMarked,
  CalendarClock,
  Check,
  Clock,
  Edit3,
  FileText,
  GitFork,
  Globe,
  ImagePlus,
  Layers,
  MapPin,
  Sparkles,
  TrendingUp,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Database } from 'sql.js';
import type { NavSectionId } from '../../app/AppShell';
import { listEntities } from '../../db/repositories/entityRepo';
import {
  getNovelStats,
  getRecentEntities,
  updateNovel,
} from '../../db/repositories/novelRepo';
import { listForeshadowing, listTerms } from '../../db/repositories/planningRepo';
import { getFallbackCoverUrl } from '../../design-system/palettes';
import { Badge, Button, Input } from '../../design-system/primitives';
import type { Novel, NovelStatus } from '../../models/novel';
import { playSave, playTap } from '../../utils/sound';

const STATUS_OPTIONS: NovelStatus[] = [
  'Planning',
  'Drafting',
  'Revising',
  'On Hold',
  'Completed',
];

function formatRelativeTime(isoDate: string): string {
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return isoDate.slice(0, 10);
  const diffMs = Date.now() - ts;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days}d ago`;
  return isoDate.slice(0, 10);
}

interface OverviewPageProps {
  db: Database;
  novel: Novel;
  onNovelUpdated: () => void;
  onNavigate: (section: NavSectionId) => void;
}

export function OverviewPage({
  db,
  novel,
  onNovelUpdated,
  onNavigate,
}: OverviewPageProps) {
  const [editingDetails, setEditingDetails] = useState(false);
  const [draftTitle, setDraftTitle] = useState(novel.title);
  const [draftGenre, setDraftGenre] = useState(novel.genre);
  const [draftStatus, setDraftStatus] = useState<NovelStatus>(novel.status);
  const [draftSynopsis, setDraftSynopsis] = useState(novel.synopsis);
  const [draftCoverImage, setDraftCoverImage] = useState(
    novel.customMetadata.coverImage ?? ''
  );
  const [savedToast, setSavedToast] = useState(false);
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const [coverError, setCoverError] = useState('');

  useEffect(() => {
    if (!savedToast) return;
    const timer = window.setTimeout(() => setSavedToast(false), 2200);
    return () => window.clearTimeout(timer);
  }, [savedToast]);

  const stats = getNovelStats(db, novel.id);
  const locationsCount = listEntities(db, novel.id, {
    entityTypeId: 'sys-location',
  }).length;
  const foreshadowingCount = listForeshadowing(db, novel.id).length;
  const termsCount = listTerms(db, novel.id).length;
  const recentEntities = getRecentEntities(db, novel.id, 6);

  const coverSrc =
    novel.customMetadata.coverImage || getFallbackCoverUrl(novel.genre, 0);

  function openEditor() {
    setDraftTitle(novel.title);
    setDraftGenre(novel.genre);
    setDraftStatus(novel.status);
    setDraftSynopsis(novel.synopsis);
    setDraftCoverImage(novel.customMetadata.coverImage ?? '');
    setEditingDetails(true);
  }

  function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftCoverImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleQuickCoverFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCoverError('');
    if (!file.type.startsWith('image/')) {
      setCoverError('Please choose an image file (PNG, JPG, WEBP, SVG).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setCoverError('Image is too large. Please use one under 8 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      updateNovel(db, novel.id, {
        customMetadata: { ...novel.customMetadata, coverImage: reader.result },
      });
      playSave();
      setSavedToast(true);
      onNovelUpdated();
    };
    reader.readAsDataURL(file);
  }

  function saveDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    const nextMeta = { ...novel.customMetadata };
    if (draftCoverImage) {
      nextMeta.coverImage = draftCoverImage;
    } else {
      delete nextMeta.coverImage;
    }
    updateNovel(db, novel.id, {
      title: draftTitle.trim(),
      genre: draftGenre.trim(),
      status: draftStatus,
      synopsis: draftSynopsis,
      customMetadata: nextMeta,
    });
    playSave();
    setEditingDetails(false);
    setSavedToast(true);
    onNovelUpdated();
  }

  const heroStatCards = [
    {
      label: 'Characters',
      count: stats.characters,
      section: 'characters' as NavSectionId,
      iconBg: 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]',
      icon: <Users size={17} />,
    },
    {
      label: 'Locations',
      count: locationsCount,
      section: 'world' as NavSectionId,
      iconBg: 'bg-[rgba(22,163,74,0.12)] text-[var(--mod-world)]',
      icon: <MapPin size={17} />,
    },
    {
      label: 'Story Arcs',
      count: stats.storyArcs,
      section: 'planning' as NavSectionId,
      iconBg: 'bg-[rgba(217,119,6,0.12)] text-[var(--mod-planning)]',
      icon: <Layers size={17} />,
    },
    {
      label: 'Timeline Events',
      count: stats.timelineEvents,
      section: 'timeline' as NavSectionId,
      iconBg: 'bg-[rgba(2,132,199,0.12)] text-[var(--mod-timeline)]',
      icon: <CalendarClock size={17} />,
    },
  ];

  const workspaceTiles = [
    {
      section: 'characters' as NavSectionId,
      title: 'Characters',
      countText: `${stats.characters} ${stats.characters === 1 ? 'character' : 'characters'}`,
      cta: 'View dossiers',
      iconBg: 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]',
      icon: <Users size={17} />,
    },
    {
      section: 'world' as NavSectionId,
      title: 'World & Lore',
      countText: `${stats.worldEntities} ${stats.worldEntities === 1 ? 'entry' : 'entries'}`,
      cta: 'Explore world',
      iconBg: 'bg-[rgba(22,163,74,0.12)] text-[var(--mod-world)]',
      icon: <Globe size={17} />,
    },
    {
      section: 'planning' as NavSectionId,
      title: 'Story Arcs',
      countText: `${stats.storyArcs} ${stats.storyArcs === 1 ? 'arc' : 'arcs'}`,
      cta: 'Plan stories',
      iconBg: 'bg-[rgba(217,119,6,0.12)] text-[var(--mod-planning)]',
      icon: <Layers size={17} />,
    },
    {
      section: 'timeline' as NavSectionId,
      title: 'Timeline',
      countText: `${stats.timelineEvents} ${stats.timelineEvents === 1 ? 'event' : 'events'}`,
      cta: 'View timeline',
      iconBg: 'bg-[rgba(2,132,199,0.12)] text-[var(--mod-timeline)]',
      icon: <CalendarClock size={17} />,
    },
    {
      section: 'relationships' as NavSectionId,
      title: 'Relationships',
      countText: `${stats.relationships} ${stats.relationships === 1 ? 'connection' : 'connections'}`,
      cta: 'View graph',
      iconBg: 'bg-[rgba(219,39,119,0.12)] text-[var(--mod-relationships)]',
      icon: <GitFork size={17} />,
    },
    {
      section: 'progression' as NavSectionId,
      title: 'Progression',
      countText: `${stats.progressionSystems} ${stats.progressionSystems === 1 ? 'system' : 'systems'}`,
      cta: 'View systems',
      iconBg: 'bg-[rgba(124,58,237,0.12)] text-[var(--mod-progression)]',
      icon: <TrendingUp size={17} />,
    },
    {
      section: 'foreshadowing' as NavSectionId,
      title: 'Foreshadowing',
      countText: `${foreshadowingCount} ${foreshadowingCount === 1 ? 'thread' : 'threads'}`,
      cta: 'View threads',
      iconBg: 'bg-[rgba(126,34,206,0.12)] text-[var(--mod-foreshadowing)]',
      icon: <Sparkles size={17} />,
    },
    {
      section: 'documents' as NavSectionId,
      title: 'Documents',
      countText: `${stats.documents} ${stats.documents === 1 ? 'document' : 'documents'}`,
      cta: 'Open library',
      iconBg: 'bg-[rgba(79,70,229,0.12)] text-[var(--mod-documents)]',
      icon: <FileText size={17} />,
    },
    {
      section: 'terms' as NavSectionId,
      title: 'Terms',
      countText: `${termsCount} ${termsCount === 1 ? 'term' : 'terms'}`,
      cta: 'View terms',
      iconBg: 'bg-[var(--bg-subtle)] text-[var(--mod-terms)]',
      icon: <BookMarked size={17} />,
    },
  ];

  return (
    <div className="max-w-[1400px] mx-auto space-y-7">
      {/* 1. Wide Illustrated Novel Hero Banner */}
      <section
        style={{ boxShadow: 'var(--shadow-card)' }}
        className="relative rounded-[18px] border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden"
      >
        <img
          src="/assets/hero-landscape.svg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-95 dark:opacity-25 pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[var(--bg-surface)]/95 via-[var(--bg-surface)]/55 to-transparent pointer-events-none"
        />

        <div className="relative p-6 md:p-7 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          {/* Left + Middle: Portrait Cover & Novel Identity */}
          <div className="flex flex-col sm:flex-row items-start gap-6 flex-1 min-w-0">
            <div className="relative shrink-0 group">
              <img
                src={coverSrc}
                alt={novel.title}
                className="w-[126px] sm:w-[140px] aspect-[3/4] rounded-[12px] object-cover border border-[var(--border-gold)] shadow-md ring-1 ring-[var(--accent-gold)]/20"
              />
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="absolute inset-x-1.5 bottom-1.5 h-7 rounded-[7px] bg-[#241a4a]/82 backdrop-blur-sm text-[var(--text-on-dark)] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
              >
                <ImagePlus size={12} />
                Change cover
              </button>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                onChange={handleQuickCoverFile}
                className="hidden"
              />
            </div>

            <div className="flex-1 min-w-0 space-y-3">
              <div className="font-display text-[10.5px] uppercase tracking-[0.22em] text-[var(--accent-gold-strong)]">
                {novel.genre || 'Fiction'} · {novel.language}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={novel.status === 'Completed' ? 'success' : 'gold'}>
                  {novel.status}
                </Badge>
                {savedToast && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[rgba(15,122,61,0.14)] text-[var(--status-success)] text-[12px] font-semibold animate-pop-in">
                    <Check size={12} strokeWidth={2.5} />
                    Saved
                  </span>
                )}
              </div>

              {coverError && (
                <p className="text-[12.5px] text-[var(--status-danger)] m-0">
                  {coverError}
                </p>
              )}

              <div className="flex items-center gap-2.5">
                <h2 className="font-editorial text-[30px] md:text-[38px] font-semibold text-[var(--text-primary)] m-0 leading-[1.12] truncate">
                  {novel.title}
                </h2>
                <button
                  type="button"
                  onClick={openEditor}
                  aria-label="Edit world details"
                  className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--accent-gold-strong)] hover:bg-[var(--accent-gold-soft)] cursor-pointer transition-colors shrink-0"
                >
                  <Edit3 size={15} />
                </button>
              </div>
              <div className="gold-rule w-24" />

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[var(--text-secondary)]">
                <span>{novel.genre || 'Fiction'}</span>
                <span>·</span>
                <span>{novel.language}</span>
                <span>·</span>
                <span>
                  {stats.documents} {stats.documents === 1 ? 'document' : 'documents'}
                </span>
                <span>·</span>
                <span className="font-mono text-[12px] text-[var(--text-muted)]">
                  Updated {novel.updatedAt.slice(0, 10)}
                </span>
              </div>

              <p className="text-[14px] text-[var(--text-secondary)] m-0 max-w-2xl leading-relaxed line-clamp-3">
                {novel.synopsis && novel.synopsis.trim().toLowerCase() !== 'none'
                  ? novel.synopsis
                  : 'Every great story begins with a single spark. Add a premise to anchor your world.'}
              </p>

              <div className="pt-1">
                <Button variant="secondary" size="sm" onClick={openEditor}>
                  <Edit3 size={13} />
                  Edit World Details
                </Button>
              </div>
            </div>
          </div>

          {/* Right: 4 Compact Real-Data Statistics Cards (2x2) */}
          <div className="grid grid-cols-2 gap-3 w-full xl:w-[370px] shrink-0">
            {heroStatCards.map((card) => (
              <button
                key={card.label}
                type="button"
                onClick={() => {
                  playTap();
                  onNavigate(card.section);
                }}
                style={{ boxShadow: 'var(--shadow-card)' }}
                className="group p-3.5 rounded-[14px] border border-[var(--border-default)] bg-[var(--bg-surface)]/85 backdrop-blur-xs hover:bg-[var(--bg-surface)] hover:border-[var(--accent-gold)]/50 text-left cursor-pointer studio-card-interactive card-glow-gold flex flex-col justify-between gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[12px] font-medium text-[var(--text-secondary)]">
                      {card.label}
                    </div>
                    <div className="font-editorial text-[26px] font-semibold text-[var(--text-primary)] leading-tight mt-0.5">
                      {card.count}
                    </div>
                  </div>
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${card.iconBg}`}
                  >
                    {card.icon}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-gold-strong)] group-hover:translate-x-0.5 transition-transform">
                  View all
                  <ArrowRight size={12} />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Studio Workspace (3-column grid) + 3. Recent Activity (right panel) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Studio Workspace: 3x3 Grid */}
        <section className="lg:col-span-8 space-y-4">
          <div>
            <div className="font-display text-[10.5px] uppercase tracking-[0.22em] text-[var(--accent-gold-strong)]">
              The Realm
            </div>
            <h3 className="font-editorial text-[22px] font-semibold text-[var(--text-primary)] m-0 mt-1">
              Studio Workspace
            </h3>
            <p className="text-[13.5px] text-[var(--text-secondary)] m-0 mt-0.5">
              Build and organize every element of your world.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {workspaceTiles.map((tile, idx) => (
              <button
                key={tile.section}
                type="button"
                onClick={() => {
                  playTap();
                  onNavigate(tile.section);
                }}
                style={{
                  boxShadow: 'var(--shadow-card)',
                  animationDelay: `${Math.min(idx * 25, 200)}ms`,
                }}
                className="group p-4 rounded-[14px] border border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-[var(--accent-gold)]/50 text-left cursor-pointer studio-card-interactive card-glow-gold animate-fade-up flex items-start gap-3.5"
              >
                <span
                  className={`w-10 h-10 rounded-[11px] flex items-center justify-center shrink-0 ${tile.iconBg}`}
                >
                  {tile.icon}
                </span>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="font-semibold text-[14.5px] text-[var(--text-primary)] truncate">
                    {tile.title}
                  </div>
                  <div className="text-[12.5px] text-[var(--text-muted)]">
                    {tile.countText}
                  </div>
                  <div className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--accent-gold-strong)] pt-0.5 group-hover:translate-x-0.5 transition-transform">
                    {tile.cta}
                    <ArrowRight size={12} />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Recent Activity Panel */}
        <aside className="lg:col-span-4 space-y-4">
          <div>
            <div className="font-display text-[10.5px] uppercase tracking-[0.22em] text-[var(--accent-gold-strong)]">
              The Chronicle
            </div>
            <h3 className="font-editorial text-[22px] font-semibold text-[var(--text-primary)] m-0 mt-1">
              Recent Activity
            </h3>
          </div>

          <div
            style={{ boxShadow: 'var(--shadow-card)' }}
            className="rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4"
          >
            {recentEntities.length === 0 ? (
              <div className="py-8 px-3 text-center space-y-2">
                <Clock size={22} className="mx-auto text-[var(--text-muted)] opacity-60" />
                <p className="text-[13.5px] font-medium text-[var(--text-secondary)] m-0">
                  No recent activity yet
                </p>
                <p className="text-[12.5px] text-[var(--text-muted)] m-0">
                  Create characters or world entries to track updates here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-default)]">
                {recentEntities.map((item) => {
                  const isChar = item.typeName.toLowerCase() === 'character';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        playTap();
                        onNavigate(isChar ? 'characters' : 'world');
                      }}
                      className="w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-subtle)]/50 px-2 -mx-2 rounded-[8px] cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                            isChar
                              ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
                              : 'bg-[rgba(22,163,74,0.12)] text-[var(--mod-world)]'
                          }`}
                        >
                          {isChar ? <Users size={13} /> : <Globe size={13} />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[var(--text-primary)] truncate">
                            {item.name}
                          </div>
                          <div className="text-[12px] text-[var(--text-muted)] truncate">
                            {item.typeName}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11.5px] text-[var(--text-muted)] shrink-0">
                        {formatRelativeTime(item.updatedAt)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Edit World Details Modal */}
      {editingDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <form
            onSubmit={saveDetails}
            className="w-full max-w-lg rounded-[20px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 space-y-4 shadow-2xl animate-modal-in"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-[24px] font-semibold m-0">
                Edit World Details
              </h2>
              <button
                type="button"
                onClick={() => setEditingDetails(false)}
                className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <Input
              label="Title *"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              required
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Genre"
                value={draftGenre}
                onChange={(e) => setDraftGenre(e.target.value)}
                placeholder="e.g. Epic Fantasy"
              />
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-[var(--text-secondary)]">
                  Status
                </label>
                <select
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value as NovelStatus)}
                  className="h-10 px-3 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[14px] text-[var(--text-primary)]"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[13px] font-medium hover:bg-[var(--bg-subtle)] cursor-pointer">
                <Upload size={13} />
                {draftCoverImage ? 'Change Cover Image' : 'Upload Cover Image'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="hidden"
                />
              </label>
              {draftCoverImage && (
                <button
                  type="button"
                  onClick={() => setDraftCoverImage('')}
                  className="text-[12.5px] text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                >
                  Use genre fallback
                </button>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-semibold text-[var(--text-secondary)]">
                Premise / Description
              </label>
              <textarea
                rows={4}
                value={draftSynopsis}
                onChange={(e) => setDraftSynopsis(e.target.value)}
                className="w-full p-3.5 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[14.5px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditingDetails(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                <Check size={14} />
                Save Changes
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
