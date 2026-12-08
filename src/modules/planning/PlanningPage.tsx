import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Database } from 'sql.js';
import { listEntities } from '../../db/repositories/entityRepo';
import {
  createStoryArc,
  deleteStoryArc,
  listStoryArcs,
  updateStoryArc,
} from '../../db/repositories/planningRepo';
import { Badge, Button, EmptyState, Input } from '../../design-system/primitives';
import { playSave, playTap } from '../../utils/sound';

interface PlanningPageProps {
  db: Database;
  novelId: string;
}

const ARC_STATUSES = ['Planned', 'Active', 'Completed', 'Paused'];

export function PlanningPage({ db, novelId }: PlanningPageProps) {
  const [revision, setRevision] = useState(0);
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState('');
  const [parentArcId, setParentArcId] = useState('');
  const [summary, setSummary] = useState('');
  const [centralConflict, setCentralConflict] = useState('');
  const [mainObjective, setMainObjective] = useState('');
  const [beginningConditions, setBeginningConditions] = useState('');
  const [expectedOutcome, setExpectedOutcome] = useState('');
  const [consequences, setConsequences] = useState('');
  const [status, setStatus] = useState('Planned');
  const [selectedEntityIds, setSelectedEntityIds] = useState<string[]>([]);

  const arcs = useMemo(() => listStoryArcs(db, novelId), [db, novelId, revision]);
  const entities = useMemo(() => listEntities(db, novelId), [db, novelId, revision]);

  function toggleEntity(id: string) {
    setSelectedEntityIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    createStoryArc(db, {
      novelId,
      name,
      parentArcId: parentArcId || null,
      summary,
      centralConflict,
      mainObjective,
      beginningConditions,
      expectedOutcome,
      consequences,
      status,
      linkedEntityIds: selectedEntityIds,
    });
    playSave();
    setShowCreate(false);
    setName('');
    setParentArcId('');
    setSummary('');
    setCentralConflict('');
    setMainObjective('');
    setBeginningConditions('');
    setExpectedOutcome('');
    setConsequences('');
    setSelectedEntityIds([]);
    setRevision((r) => r + 1);
  }

  const entityNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const e of entities) map[e.id] = e.name;
    return map;
  }, [entities]);

  const arcNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const a of arcs) map[a.id] = a.name;
    return map;
  }, [arcs]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-[32px] font-semibold text-[var(--text-primary)] m-0 leading-tight">
            Story Planning & Arcs
          </h1>
          <p className="text-[15px] text-[var(--text-secondary)] m-0 mt-1">
            High-level arcs, conflicts, objectives, and consequences—kept separate from manual writing.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            playTap();
            setShowCreate(true);
          }}
        >
          <Plus size={14} />
          New Story Arc
        </Button>
      </div>

      {arcs.length === 0 ? (
        <EmptyState
          title="No story arcs yet"
          description="Outline major arcs, sub-arcs, central conflicts, and turning points without forcing chapters."
          action={
            <Button variant="primary" onClick={() => setShowCreate(true)}>
              <Plus size={14} />
              Create First Arc
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {arcs.map((arc, idx) => {
            const stripeColor =
              arc.status === 'Active'
                ? 'var(--mod-characters)'
                : arc.status === 'Completed'
                  ? 'var(--mod-timeline)'
                  : arc.status === 'Planned'
                    ? 'var(--mod-planning)'
                    : 'var(--border-strong)';
            const statusTone =
              arc.status === 'Active'
                ? ('coral' as const)
                : arc.status === 'Completed'
                  ? ('mint' as const)
                  : arc.status === 'Planned'
                    ? ('amber' as const)
                    : ('neutral' as const);

            return (
              <div
                key={arc.id}
                style={{
                  boxShadow: 'var(--shadow-card)',
                  animationDelay: `${idx * 35}ms`,
                }}
                className="relative border border-[var(--border-default)] rounded-[18px] bg-[var(--bg-surface)] p-6 pl-7 space-y-4 studio-card-interactive animate-fade-up overflow-hidden"
              >
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: stripeColor }}
                  className="absolute left-0 top-0 bottom-0 w-1.5"
                />

                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-editorial text-[23px] font-semibold text-[var(--text-primary)] m-0">
                        {arc.name}
                      </h2>
                      <Badge tone={statusTone}>{arc.status}</Badge>
                      {arc.parentArcId && arcNameById[arc.parentArcId] && (
                        <Badge tone="violet">
                          Sub-arc of {arcNameById[arc.parentArcId]}
                        </Badge>
                      )}
                    </div>
                    {arc.summary && (
                      <p className="text-[14.5px] text-[var(--text-secondary)] m-0 leading-relaxed">
                        {arc.summary}
                      </p>
                    )}
                  </div>

                <div className="flex items-center gap-2">
                  <select
                    value={arc.status}
                    onChange={(e) => {
                      updateStoryArc(db, arc.id, { status: e.target.value });
                      playSave();
                      setRevision((r) => r + 1);
                    }}
                    className="h-8 px-2.5 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-default)] text-[12px]"
                  >
                    {ARC_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      deleteStoryArc(db, arc.id);
                      setRevision((r) => r + 1);
                    }}
                    className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                    title="Delete arc"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[14px]">
                {arc.centralConflict && (
                  <div className="p-3.5 rounded-[12px] bg-[var(--bg-canvas)] border border-[var(--border-default)]">
                    <div className="text-[12px] font-semibold text-[var(--mod-planning)]">
                      Central Conflict
                    </div>
                    <p className="m-0 mt-1 text-[var(--text-primary)] leading-relaxed">
                      {arc.centralConflict}
                    </p>
                  </div>
                )}
                {arc.mainObjective && (
                  <div className="p-3.5 rounded-[12px] bg-[var(--bg-canvas)] border border-[var(--border-default)]">
                    <div className="text-[12px] font-semibold text-[var(--accent-primary)]">
                      Main Objective
                    </div>
                    <p className="m-0 mt-1 text-[var(--text-primary)] leading-relaxed">
                      {arc.mainObjective}
                    </p>
                  </div>
                )}
                {arc.beginningConditions && (
                  <div className="p-3.5 rounded-[12px] bg-[var(--bg-canvas)] border border-[var(--border-default)]">
                    <div className="text-[12px] font-semibold text-[var(--text-muted)]">
                      Beginning Conditions
                    </div>
                    <p className="m-0 mt-1 text-[var(--text-primary)] leading-relaxed">
                      {arc.beginningConditions}
                    </p>
                  </div>
                )}
                {(arc.expectedOutcome || arc.consequences) && (
                  <div className="p-3.5 rounded-[12px] bg-[var(--bg-canvas)] border border-[var(--border-default)]">
                    <div className="text-[12px] font-semibold text-[var(--mod-timeline)]">
                      Outcome & Consequences
                    </div>
                    <p className="m-0 mt-1 text-[var(--text-primary)] leading-relaxed">
                      {[arc.expectedOutcome, arc.consequences].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                )}
              </div>

              {arc.linkedEntityIds.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {arc.linkedEntityIds.map((eid) => (
                    <Badge key={eid} tone="warm">
                      {entityNameById[eid] ?? eid}
                    </Badge>
                  ))}
                </div>
              )}
              </div>
            );
          })}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 backdrop-blur-[2px] p-4 overflow-y-auto">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-lg space-y-3"
          >
            <h2 className="font-editorial text-[22px] font-medium m-0">
              New Story Arc
            </h2>
            <Input
              label="Arc Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. The Shattered Concord"
              autoFocus
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Parent Arc (Optional)
                </label>
                <select
                  value={parentArcId}
                  onChange={(e) => setParentArcId(e.target.value)}
                  className="h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
                >
                  <option value="">Top-Level Arc</option>
                  {arcs.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
                >
                  {ARC_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <Input
              label="Summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="High-level premise of this arc..."
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Central Conflict"
                value={centralConflict}
                onChange={(e) => setCentralConflict(e.target.value)}
              />
              <Input
                label="Main Objective"
                value={mainObjective}
                onChange={(e) => setMainObjective(e.target.value)}
              />
              <Input
                label="Beginning Conditions"
                value={beginningConditions}
                onChange={(e) => setBeginningConditions(e.target.value)}
              />
              <Input
                label="Expected Outcome"
                value={expectedOutcome}
                onChange={(e) => setExpectedOutcome(e.target.value)}
              />
            </div>
            <Input
              label="Consequences"
              value={consequences}
              onChange={(e) => setConsequences(e.target.value)}
            />
            {entities.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Involved Characters / Factions / Locations
                </label>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-canvas)]">
                  {entities.map((ent) => {
                    const selected = selectedEntityIds.includes(ent.id);
                    return (
                      <button
                        key={ent.id}
                        type="button"
                        onClick={() => toggleEntity(ent.id)}
                        className={`px-2.5 py-0.5 rounded-full text-[11.5px] border cursor-pointer ${
                          selected
                            ? 'bg-[var(--accent-primary)] text-[var(--bg-surface)] border-transparent'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-default)]'
                        }`}
                      >
                        {ent.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Create Arc
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
