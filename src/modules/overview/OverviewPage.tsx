import {
  ArrowRight,
  BookMarked,
  CalendarClock,
  Check,
  Edit3,
  FileText,
  GitFork,
  Globe,
  Layers,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Database } from 'sql.js';
import type { NavSectionId } from '../../app/AppShell';
import {
  getNovelStats,
  getRecentEntities,
  updateNovel,
} from '../../db/repositories/novelRepo';
import { getCoverPalette } from '../../design-system/palettes';
import { Badge, Button } from '../../design-system/primitives';
import type { Novel } from '../../models/novel';
import { playSave, playTap } from '../../utils/sound';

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
  const [editingSynopsis, setEditingSynopsis] = useState(false);
  const [draftSynopsis, setDraftSynopsis] = useState(novel.synopsis);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (!savedToast) return;
    const timer = window.setTimeout(() => setSavedToast(false), 2200);
    return () => window.clearTimeout(timer);
  }, [savedToast]);

  const stats = getNovelStats(db, novel.id);
  const recentEntities = getRecentEntities(db, novel.id, 8);
  const palette = getCoverPalette(novel.customMetadata.coverTheme, 0);

  function saveSynopsis() {
    updateNovel(db, novel.id, { synopsis: draftSynopsis });
    playSave();
    setEditingSynopsis(false);
    setSavedToast(true);
    onNovelUpdated();
  }

  const pillars = [
    {
      section: 'characters' as NavSectionId,
      title: 'Cast & Characters',
      count: stats.characters,
      emptyPrompt: 'Shape your protagonist, rivals, and supporting cast.',
      accent: 'var(--mod-characters)',
      tint: 'rgba(255, 90, 95, 0.12)',
      badgeTone: 'coral' as const,
      icon: <Users size={18} strokeWidth={2} />,
    },
    {
      section: 'world' as NavSectionId,
      title: 'World & Lore',
      count: stats.worldEntities,
      emptyPrompt: 'Build kingdoms, factions, creatures, and artifacts.',
      accent: 'var(--mod-world)',
      tint: 'rgba(14, 165, 233, 0.12)',
      badgeTone: 'cyan' as const,
      icon: <Globe size={18} strokeWidth={2} />,
    },
    {
      section: 'progression' as NavSectionId,
      title: 'Power & Progression',
      count: stats.progressionSystems,
      emptyPrompt: 'Define ordered cultivation realms, magic ranks, or levels.',
      accent: 'var(--mod-progression)',
      tint: 'rgba(124, 58, 237, 0.12)',
      badgeTone: 'violet' as const,
      icon: <TrendingUp size={18} strokeWidth={2} />,
    },
    {
      section: 'planning' as NavSectionId,
      title: 'Story Arcs',
      count: stats.storyArcs,
      emptyPrompt: 'Map major conflicts and arcs without forced chapters.',
      accent: 'var(--mod-planning)',
      tint: 'rgba(245, 158, 11, 0.14)',
      badgeTone: 'amber' as const,
      icon: <Layers size={18} strokeWidth={2} />,
    },
  ];

  const quickTools = [
    {
      section: 'relationships' as NavSectionId,
      label: 'Relationships',
      accent: 'var(--mod-relationships)',
      icon: <GitFork size={13} />,
    },
    {
      section: 'timeline' as NavSectionId,
      label: 'Timeline',
      accent: 'var(--mod-timeline)',
      icon: <CalendarClock size={13} />,
    },
    {
      section: 'foreshadowing' as NavSectionId,
      label: 'Foreshadowing',
      accent: 'var(--mod-foreshadowing)',
      icon: <Sparkles size={13} />,
    },
    {
      section: 'terms' as NavSectionId,
      label: 'Terms',
      accent: 'var(--mod-terms)',
      icon: <BookMarked size={13} />,
    },
    {
      section: 'documents' as NavSectionId,
      label: 'Documents',
      accent: 'var(--mod-documents)',
      icon: <FileText size={13} />,
    },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-9">
      {/* Expressive Novel Identity Banner */}
      <section
        style={{ background: 'var(--bg-hero)', boxShadow: 'var(--shadow-card)' }}
        className="relative rounded-[20px] border border-[var(--border-default)] overflow-hidden"
      >
        <div
          style={{ background: palette.gradient }}
          className="h-2.5 w-full"
          aria-hidden="true"
        />

        <div className="p-7 md:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                style={{ background: palette.gradient }}
                className="w-3 h-3 rounded-full shadow-2xs"
              />
              <Badge tone="coral">{novel.status}</Badge>
              {novel.genre && <Badge tone="violet">{novel.genre}</Badge>}
              <span className="text-[12px] font-medium text-[var(--text-muted)] px-1">
                {novel.language}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              {savedToast && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[rgba(16,185,129,0.14)] text-[var(--status-success)] text-[11.5px] font-semibold animate-pop-in">
                  <Check size={12} strokeWidth={2.5} />
                  Premise saved
                </span>
              )}
              <span className="text-[11.5px] text-[var(--text-muted)] font-mono">
                Updated {novel.updatedAt.slice(0, 10)}
              </span>
            </div>
          </div>

          <h2 className="font-editorial text-[36px] md:text-[44px] font-semibold text-[var(--text-primary)] m-0 leading-[1.12]">
            {novel.title}
          </h2>

          <div>
            {editingSynopsis ? (
              <div className="space-y-3 max-w-2xl">
                <textarea
                  rows={4}
                  value={draftSynopsis}
                  onChange={(e) => setDraftSynopsis(e.target.value)}
                  autoFocus
                  className="w-full p-4 rounded-[12px] bg-[var(--bg-surface)] border border-[var(--border-strong)] font-editorial text-[16.5px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-subtle)] transition-all"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingSynopsis(false)}
                  >
                    <X size={13} />
                    Cancel
                  </Button>
                  <Button variant="primary" size="sm" onClick={saveSynopsis}>
                    <Check size={13} />
                    Save Premise
                  </Button>
                </div>
              </div>
            ) : (
              <div className="group flex items-start justify-between gap-4 max-w-3xl">
                <p className="font-editorial italic text-[18.5px] text-[var(--text-secondary)] m-0 whitespace-pre-wrap leading-relaxed">
                  {novel.synopsis ||
                    'Every great story begins with a spark. Click Edit to capture your premise.'}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="opacity-85 group-hover:opacity-100 shrink-0"
                  onClick={() => {
                    setDraftSynopsis(novel.synopsis);
                    setEditingSynopsis(true);
                  }}
                >
                  <Edit3 size={12} />
                  Edit
                </Button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Colour-Coded Studio Workspace Pillars */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)] m-0">
            Studio Workspace
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {pillars.map((p, idx) => (
            <button
              key={p.section}
              type="button"
              onClick={() => {
                playTap();
                onNavigate(p.section);
              }}
              style={{
                boxShadow: 'var(--shadow-card)',
                animationDelay: `${idx * 40}ms`,
              }}
              className="group relative p-5 text-left rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] studio-card-interactive animate-fade-up cursor-pointer flex items-start justify-between gap-4 overflow-hidden"
            >
              <span
                aria-hidden="true"
                style={{ backgroundColor: p.accent }}
                className="absolute left-0 top-0 bottom-0 w-1.5 opacity-85 group-hover:opacity-100 transition-opacity"
              />

              <div className="flex items-start gap-3.5 pl-1.5">
                <span
                  style={{ backgroundColor: p.tint, color: p.accent }}
                  className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform"
                >
                  {p.icon}
                </span>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[var(--text-primary)] font-semibold text-[15px]">
                    <span>{p.title}</span>
                    {p.count > 0 && <Badge tone={p.badgeTone}>{p.count}</Badge>}
                  </div>
                  <p className="text-[12.5px] text-[var(--text-secondary)] m-0 leading-relaxed">
                    {p.count > 0
                      ? `${p.count} ${p.count === 1 ? 'entry' : 'entries'} recorded in canon.`
                      : p.emptyPrompt}
                  </p>
                </div>
              </div>

              <ArrowRight
                size={16}
                className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-1 transition-all shrink-0 mt-1"
              />
            </button>
          ))}
        </div>

        {/* Quick-Access Creative Tools Strip */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {quickTools.map((tool) => (
            <button
              key={tool.section}
              type="button"
              onClick={() => {
                playTap();
                onNavigate(tool.section);
              }}
              className="inline-flex items-center gap-2 h-8.5 px-3.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] text-[12.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] cursor-pointer transition-all active:scale-[0.97]"
            >
              <span style={{ color: tool.accent }}>{tool.icon}</span>
              <span>{tool.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Recently Shaped Feed */}
      {recentEntities.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)] m-0">
            Recently Shaped
          </h3>
          <div
            style={{ boxShadow: 'var(--shadow-card)' }}
            className="rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] divide-y divide-[var(--border-default)] overflow-hidden"
          >
            {recentEntities.map((item) => (
              <div
                key={item.id}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[var(--bg-subtle)]/50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    style={{ background: palette.gradient }}
                    className="w-2 h-2 rounded-full shrink-0"
                  />
                  <span className="font-editorial text-[17px] font-semibold text-[var(--text-primary)] truncate">
                    {item.name}
                  </span>
                  <Badge tone="accent">{item.typeName}</Badge>
                </div>
                <span className="text-[11.5px] font-mono text-[var(--text-muted)] shrink-0">
                  {item.updatedAt.slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
