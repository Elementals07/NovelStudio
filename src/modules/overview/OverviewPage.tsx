import { ArrowRight, Check, Edit3, Globe, Layers, TrendingUp, Users, X } from 'lucide-react';
import { useState } from 'react';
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

  const stats = getNovelStats(db, novel.id);
  const recentEntities = getRecentEntities(db, novel.id, 8);
  const palette = getCoverPalette(novel.customMetadata.coverTheme, 0);

  function saveSynopsis() {
    updateNovel(db, novel.id, { synopsis: draftSynopsis });
    playSave();
    setEditingSynopsis(false);
    onNovelUpdated();
  }

  const pillars = [
    {
      section: 'characters' as NavSectionId,
      title: 'Cast & Characters',
      count: stats.characters,
      emptyPrompt: 'Shape your protagonist, rivals, and supporting cast.',
      icon: <Users size={16} strokeWidth={1.75} />,
    },
    {
      section: 'world' as NavSectionId,
      title: 'World & Lore',
      count: stats.worldEntities,
      emptyPrompt: 'Build kingdoms, factions, creatures, and artifacts.',
      icon: <Globe size={16} strokeWidth={1.75} />,
    },
    {
      section: 'progression' as NavSectionId,
      title: 'Power & Progression',
      count: stats.progressionSystems,
      emptyPrompt: 'Define ordered cultivation realms, magic ranks, or levels.',
      icon: <TrendingUp size={16} strokeWidth={1.75} />,
    },
    {
      section: 'planning' as NavSectionId,
      title: 'Story Arcs',
      count: stats.storyArcs,
      emptyPrompt: 'Map major conflicts and arcs without forced chapters.',
      icon: <Layers size={16} strokeWidth={1.75} />,
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-10">
      {/* Airy Editorial Cover Banner */}
      <section
        style={{ background: 'var(--bg-hero)' }}
        className="rounded-[16px] border border-[var(--border-default)] p-8 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              style={{ backgroundColor: palette.accent }}
              className="w-2.5 h-2.5 rounded-full"
            />
            <Badge tone="warm">{novel.status}</Badge>
            {novel.genre && <Badge tone="neutral">{novel.genre}</Badge>}
            <span className="text-[12px] text-[var(--text-muted)]">
              {novel.language}
            </span>
          </div>
          <span className="text-[11.5px] text-[var(--text-muted)] font-mono">
            Updated {novel.updatedAt.slice(0, 10)}
          </span>
        </div>

        <h2 className="font-editorial text-[40px] font-medium text-[var(--text-primary)] m-0 leading-tight">
          {novel.title}
        </h2>

        <div>
          {editingSynopsis ? (
            <div className="space-y-2.5 max-w-2xl">
              <textarea
                rows={4}
                value={draftSynopsis}
                onChange={(e) => setDraftSynopsis(e.target.value)}
                autoFocus
                className="w-full p-3.5 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-strong)] font-editorial text-[16px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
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
            <div className="group flex items-start justify-between gap-4 max-w-2xl">
              <p className="font-editorial italic text-[18px] text-[var(--text-secondary)] m-0 whitespace-pre-wrap leading-relaxed">
                {novel.synopsis ||
                  'Every great story begins with a spark. Click Edit to capture your premise.'}
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="opacity-80 group-hover:opacity-100 shrink-0"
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
      </section>

      {/* Story Pillars (No empty 0-boxes — inviting creative cards) */}
      <section className="space-y-3">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)] m-0">
          Studio Workspace
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {pillars.map((p) => (
            <button
              key={p.section}
              type="button"
              onClick={() => {
                playTap();
                onNavigate(p.section);
              }}
              style={{ boxShadow: 'var(--shadow-card)' }}
              className="group p-5 text-left rounded-[12px] border border-[var(--border-default)] bg-[var(--bg-surface)] studio-card-interactive cursor-pointer flex items-start justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[var(--text-primary)] font-medium text-[14px]">
                  <span className="text-[var(--accent-warm)]">{p.icon}</span>
                  <span>{p.title}</span>
                  {p.count > 0 && (
                    <Badge tone="neutral">{p.count}</Badge>
                  )}
                </div>
                <p className="text-[12.5px] text-[var(--text-secondary)] m-0 leading-relaxed">
                  {p.count > 0
                    ? `${p.count} ${p.count === 1 ? 'entry' : 'entries'} recorded in canon.`
                    : p.emptyPrompt}
                </p>
              </div>
              <ArrowRight
                size={15}
                className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all shrink-0 mt-1"
              />
            </button>
          ))}
        </div>
      </section>

      {/* Recently Shaped Timeline Feed */}
      {recentEntities.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)] m-0">
            Recently Shaped
          </h3>
          <div className="divide-y divide-[var(--border-default)] border-t border-b border-[var(--border-default)]">
            {recentEntities.map((item) => (
              <div
                key={item.id}
                className="py-3 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-warm)] shrink-0" />
                  <span className="font-editorial text-[16px] font-medium truncate">
                    {item.name}
                  </span>
                  <Badge tone="neutral">{item.typeName}</Badge>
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
