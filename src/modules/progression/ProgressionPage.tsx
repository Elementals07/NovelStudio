import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Database } from 'sql.js';
import {
  createProgressionRank,
  createProgressionSystem,
  deleteProgressionRank,
  deleteProgressionSystem,
  listNovelTracksBySystem,
  listProgressionRanks,
  listProgressionSystems,
  reorderProgressionRanks,
  updateProgressionRank,
} from '../../db/repositories/progressionRepo';
import { Badge, Button, EmptyState, Input } from '../../design-system/primitives';
import { playSave, playTap } from '../../utils/sound';

interface ProgressionPageProps {
  db: Database;
  novelId: string;
}

export function ProgressionPage({ db, novelId }: ProgressionPageProps) {
  const [tab, setTab] = useState<'systems' | 'comparison'>('systems');
  const [revision, setRevision] = useState(0);
  const [selectedSystemId, setSelectedSystemId] = useState<string | null>(null);
  const [dragRankId, setDragRankId] = useState<string | null>(null);

  // Create System Modal
  const [showNewSystem, setShowNewSystem] = useState(false);
  const [sysName, setSysName] = useState('');
  const [sysDesc, setSysDesc] = useState('');
  const [sysUsesLevels, setSysUsesLevels] = useState(false);
  const [sysUsesSubStages, setSysUsesSubStages] = useState(true);
  const [sysSubStages, setSysSubStages] = useState('Early, Mid, Late, Peak');

  // Create Rank form
  const [rankName, setRankName] = useState('');
  const [rankNum, setRankNum] = useState('');
  const [rankDesc, setRankDesc] = useState('');
  const [rankReq, setRankReq] = useState('');
  const [rankBreakthrough, setRankBreakthrough] = useState('');
  const [rankBenefits, setRankBenefits] = useState('');

  const systems = useMemo(
    () => listProgressionSystems(db, novelId),
    [db, novelId, revision]
  );

  const activeSystem = useMemo(() => {
    if (selectedSystemId) {
      return systems.find((s) => s.id === selectedSystemId) ?? systems[0] ?? null;
    }
    return systems[0] ?? null;
  }, [systems, selectedSystemId]);

  const ranks = useMemo(
    () => (activeSystem ? listProgressionRanks(db, activeSystem.id) : []),
    [db, activeSystem, revision]
  );

  const comparisonTracks = useMemo(
    () => (activeSystem ? listNovelTracksBySystem(db, activeSystem.id) : []),
    [db, activeSystem, revision]
  );

  function handleCreateSystem(e: React.FormEvent) {
    e.preventDefault();
    if (!sysName.trim()) return;
    const created = createProgressionSystem(db, {
      novelId,
      name: sysName,
      description: sysDesc,
      usesLevels: sysUsesLevels,
      usesSubStages: sysUsesSubStages,
      subStages: sysSubStages
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    playSave();
    setShowNewSystem(false);
    setSysName('');
    setSysDesc('');
    setSelectedSystemId(created.id);
    setRevision((r) => r + 1);
  }

  function handleAddRank(e: React.FormEvent) {
    e.preventDefault();
    if (!activeSystem || !rankName.trim()) return;
    createProgressionRank(db, {
      systemId: activeSystem.id,
      name: rankName,
      rankNumber: rankNum ? Number(rankNum) : undefined,
      description: rankDesc,
      requirements: rankReq,
      breakthroughConditions: rankBreakthrough,
      benefits: rankBenefits,
    });
    playSave();
    setRankName('');
    setRankNum('');
    setRankDesc('');
    setRankReq('');
    setRankBreakthrough('');
    setRankBenefits('');
    setRevision((r) => r + 1);
  }

  function moveRank(rankId: string, direction: -1 | 1) {
    if (!activeSystem) return;
    const idx = ranks.findIndex((r) => r.id === rankId);
    const nextIdx = idx + direction;
    if (idx < 0 || nextIdx < 0 || nextIdx >= ranks.length) return;
    const ids = ranks.map((r) => r.id);
    const [moved] = ids.splice(idx, 1);
    ids.splice(nextIdx, 0, moved);
    reorderProgressionRanks(db, activeSystem.id, ids);
    playTap();
    setRevision((r) => r + 1);
  }

  function handleDropRank(targetRankId: string) {
    if (!activeSystem || !dragRankId || dragRankId === targetRankId) return;
    const ids = ranks.map((r) => r.id);
    const fromIdx = ids.indexOf(dragRankId);
    const toIdx = ids.indexOf(targetRankId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    reorderProgressionRanks(db, activeSystem.id, ids);
    setDragRankId(null);
    playTap();
    setRevision((r) => r + 1);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-[32px] font-semibold text-[var(--text-primary)] m-0 leading-tight">
            Progression Archive
          </h1>
          <p className="text-[15px] text-[var(--text-secondary)] m-0 mt-1">
            Define explicitly ordered tiers, sub-stages, and compare character advancement.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center p-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => {
                playTap();
                setTab('systems');
              }}
              className={`h-8 px-4 rounded-full text-[13px] font-semibold cursor-pointer transition-colors ${
                tab === 'systems'
                  ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Systems & Ranks
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                setTab('comparison');
              }}
              className={`h-8 px-4 rounded-full text-[13px] font-semibold cursor-pointer transition-colors ${
                tab === 'comparison'
                  ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Character Comparison
            </button>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              playTap();
              setShowNewSystem(true);
            }}
          >
            <Plus size={14} />
            New System
          </Button>
        </div>
      </div>

      {systems.length === 0 ? (
        <EmptyState
          title="No progression systems yet"
          description="Create a cultivation realm ladder, magic circle hierarchy, or LitRPG class tier system."
          action={
            <Button variant="primary" onClick={() => setShowNewSystem(true)}>
              <Plus size={14} />
              Create First System
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-5 items-start">
          {/* System Selector Sidebar */}
          <div className="border border-[var(--border-default)] rounded-[14px] bg-[var(--bg-surface)] p-3 space-y-1.5">
            <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Systems
            </div>
            {systems.map((sys) => {
              const active = activeSystem?.id === sys.id;
              return (
                <div
                  key={sys.id}
                  className={`flex items-center justify-between gap-1 px-2.5 py-2 rounded-[10px] text-[13px] cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--accent-subtle)] text-[var(--text-primary)] font-medium'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                  onClick={() => {
                    playTap();
                    setSelectedSystemId(sys.id);
                  }}
                >
                  <span className="truncate">{sys.name}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteProgressionSystem(db, sys.id);
                      setSelectedSystemId(null);
                      setRevision((r) => r + 1);
                    }}
                    className="text-[var(--text-muted)] hover:text-[var(--status-danger)] p-1 cursor-pointer"
                    title="Delete system"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Main Area */}
          {activeSystem && tab === 'systems' && (
            <div className="space-y-4">
              <div className="border border-[var(--border-default)] rounded-[14px] bg-[var(--bg-surface)] p-5 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-editorial text-[22px] font-medium m-0">
                    {activeSystem.name}
                  </h2>
                  {activeSystem.usesSubStages && (
                    <Badge tone="accent">
                      Sub-stages: {activeSystem.subStages.join(' · ')}
                    </Badge>
                  )}
                  {activeSystem.usesLevels && <Badge tone="warm">Numeric Levels</Badge>}
                </div>
                {activeSystem.description && (
                  <p className="text-[13px] text-[var(--text-secondary)] m-0">
                    {activeSystem.description}
                  </p>
                )}
              </div>

              {/* Ordered Ranks List */}
              <div className="border border-[var(--border-default)] rounded-[14px] bg-[var(--bg-surface)] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-editorial text-[18px] font-medium m-0">
                    Ordered Ranks
                  </h3>
                  <span className="text-[12px] text-[var(--text-muted)]">
                    Drag rows or use arrows to reorder (never sorted alphabetically)
                  </span>
                </div>

                {ranks.length === 0 ? (
                  <p className="text-[13px] text-[var(--text-muted)] m-0">
                    No ranks added yet. Add your lowest tier first below.
                  </p>
                ) : (
                  <div className="relative space-y-3 pl-4 before:content-[''] before:absolute before:left-1.5 before:top-4 before:bottom-4 before:w-0.5 before:bg-[var(--accent-primary)]/25">
                    {ranks.map((rank, index) => (
                      <div
                        key={rank.id}
                        draggable
                        onDragStart={() => setDragRankId(rank.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropRank(rank.id)}
                        className="relative flex items-start justify-between gap-3 p-4 rounded-[14px] border border-[var(--border-default)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)]/50 transition-colors"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute -left-[15px] top-6 w-2.5 h-2.5 rounded-full bg-[var(--accent-primary)] ring-4 ring-[var(--bg-surface)]"
                        />
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <GripVertical
                            size={16}
                            className="mt-1.5 text-[var(--text-muted)] cursor-grab shrink-0"
                          />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <input
                                type="number"
                                value={rank.rankNumber}
                                onChange={(e) => {
                                  const val = Number(e.target.value);
                                  if (!Number.isNaN(val)) {
                                    updateProgressionRank(db, rank.id, {
                                      rankNumber: val,
                                    });
                                    setRevision((r) => r + 1);
                                  }
                                }}
                                className="w-14 h-8 px-2 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-surface)] font-mono text-[13px] font-semibold text-center"
                                title="Manual Rank Number"
                              />
                              <span className="font-editorial text-[19px] font-semibold text-[var(--text-primary)]">
                                {rank.name}
                              </span>
                            </div>
                            {rank.description && (
                              <p className="text-[14px] text-[var(--text-secondary)] m-0 leading-relaxed">
                                {rank.description}
                              </p>
                            )}
                            {(rank.requirements || rank.breakthroughConditions || rank.benefits) && (
                              <div className="flex flex-wrap gap-2 pt-1">
                                {rank.requirements && (
                                  <Badge tone="neutral">Req: {rank.requirements}</Badge>
                                )}
                                {rank.breakthroughConditions && (
                                  <Badge tone="amber">Breakthrough: {rank.breakthroughConditions}</Badge>
                                )}
                                {rank.benefits && (
                                  <Badge tone="violet">Benefits: {rank.benefits}</Badge>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => moveRank(rank.id, -1)}
                            className="p-1.5 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 cursor-pointer"
                            title="Move up"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            disabled={index === ranks.length - 1}
                            onClick={() => moveRank(rank.id, 1)}
                            className="p-1.5 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 cursor-pointer"
                            title="Move down"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteProgressionRank(db, rank.id);
                              setRevision((r) => r + 1);
                            }}
                            className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--status-danger)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                            title="Delete rank"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add Rank Form */}
                <form
                  onSubmit={handleAddRank}
                  className="pt-3 border-t border-[var(--border-default)] space-y-3"
                >
                  <div className="text-[12.5px] font-medium text-[var(--text-primary)]">
                    Add New Rank
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[90px_1fr_1fr] gap-2.5">
                    <Input
                      label="Rank #"
                      type="number"
                      value={rankNum}
                      onChange={(e) => setRankNum(e.target.value)}
                      placeholder={String(ranks.length + 1)}
                    />
                    <Input
                      label="Rank Name *"
                      value={rankName}
                      onChange={(e) => setRankName(e.target.value)}
                      placeholder="e.g. Foundation Establishment"
                      required
                    />
                    <Input
                      label="Description"
                      value={rankDesc}
                      onChange={(e) => setRankDesc(e.target.value)}
                      placeholder="Brief tier overview"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <Input
                      label="Requirements"
                      value={rankReq}
                      onChange={(e) => setRankReq(e.target.value)}
                      placeholder="Optional"
                    />
                    <Input
                      label="Breakthrough Conditions"
                      value={rankBreakthrough}
                      onChange={(e) => setRankBreakthrough(e.target.value)}
                      placeholder="Optional"
                    />
                    <Input
                      label="Benefits"
                      value={rankBenefits}
                      onChange={(e) => setRankBenefits(e.target.value)}
                      placeholder="Optional"
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" variant="primary" size="sm">
                      <Plus size={13} />
                      Add Rank
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {activeSystem && tab === 'comparison' && (
            <div className="border border-[var(--border-default)] rounded-[14px] bg-[var(--bg-surface)] p-5 space-y-4">
              <div>
                <h2 className="font-editorial text-[20px] font-medium m-0">
                  {activeSystem.name} — Character Comparison
                </h2>
                <p className="text-[12.5px] text-[var(--text-secondary)] m-0 mt-0.5">
                  Characters ordered by their current rank in this system.
                </p>
              </div>

              {comparisonTracks.length === 0 ? (
                <p className="text-[13px] text-[var(--text-muted)] m-0">
                  No characters are assigned to {activeSystem.name} yet. Assign tracks inside any Character&apos;s Progression tab.
                </p>
              ) : (
                <div className="overflow-hidden border border-[var(--border-default)] rounded-[12px]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-default)] text-[11.5px] font-medium text-[var(--text-secondary)]">
                        <th className="py-2.5 px-4">Character</th>
                        <th className="py-2.5 px-4">Rank #</th>
                        <th className="py-2.5 px-4">Current Rank</th>
                        {activeSystem.usesSubStages && (
                          <th className="py-2.5 px-4">Sub-stage</th>
                        )}
                        {activeSystem.usesLevels && <th className="py-2.5 px-4">Level</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-default)] text-[13px]">
                      {comparisonTracks.map((t) => (
                        <tr key={t.id}>
                          <td className="py-2.5 px-4 font-medium text-[var(--text-primary)]">
                            {t.characterName}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-[12px] text-[var(--text-muted)]">
                            {t.currentRankNumber ?? '—'}
                          </td>
                          <td className="py-2.5 px-4">
                            {t.currentRankName ? (
                              <Badge tone="accent">{t.currentRankName}</Badge>
                            ) : (
                              'Unranked'
                            )}
                          </td>
                          {activeSystem.usesSubStages && (
                            <td className="py-2.5 px-4 text-[var(--text-secondary)]">
                              {t.currentSubStage || '—'}
                            </td>
                          )}
                          {activeSystem.usesLevels && (
                            <td className="py-2.5 px-4 font-mono text-[12.5px]">
                              {t.currentLevel ?? '—'}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* New System Modal */}
      {showNewSystem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 backdrop-blur-[2px] p-4">
          <form
            onSubmit={handleCreateSystem}
            className="w-full max-w-md rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-lg space-y-3.5"
          >
            <h2 className="font-editorial text-[22px] font-medium m-0">
              New Progression System
            </h2>
            <Input
              label="System Name *"
              value={sysName}
              onChange={(e) => setSysName(e.target.value)}
              placeholder="e.g. Qi Cultivation, Arcane Circles"
              autoFocus
              required
            />
            <Input
              label="Description"
              value={sysDesc}
              onChange={(e) => setSysDesc(e.target.value)}
              placeholder="How advancement works in this world..."
            />
            <div className="flex items-center gap-4 text-[13px]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sysUsesSubStages}
                  onChange={(e) => setSysUsesSubStages(e.target.checked)}
                />
                Use Sub-stages
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sysUsesLevels}
                  onChange={(e) => setSysUsesLevels(e.target.checked)}
                />
                Use Numeric Levels
              </label>
            </div>
            {sysUsesSubStages && (
              <Input
                label="Sub-stages (comma-separated)"
                value={sysSubStages}
                onChange={(e) => setSysSubStages(e.target.value)}
              />
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setShowNewSystem(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Create System
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
