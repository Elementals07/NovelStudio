import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Database } from 'sql.js';
import { listEntities } from '../../db/repositories/entityRepo';
import {
  createForeshadowing,
  deleteForeshadowing,
  listForeshadowing,
  updateForeshadowingStatus,
} from '../../db/repositories/planningRepo';
import { Badge, Button, EmptyState, Input } from '../../design-system/primitives';
import { playSave, playTap } from '../../utils/sound';

interface ForeshadowingPageProps {
  db: Database;
  novelId: string;
}

const STATUSES = ['Planned', 'Planted', 'Paid Off', 'Abandoned'];

export function ForeshadowingPage({ db, novelId }: ForeshadowingPageProps) {
  const [revision, setRevision] = useState(0);
  const [unresolvedOnly, setUnresolvedOnly] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState('');
  const [initialClue, setInitialClue] = useState('');
  const [setupLocation, setSetupLocation] = useState('');
  const [expectedPayoff, setExpectedPayoff] = useState('');
  const [status, setStatus] = useState('Planned');
  const [notes, setNotes] = useState('');
  const [linkedEntityIds, setLinkedEntityIds] = useState<string[]>([]);

  const entries = useMemo(
    () => listForeshadowing(db, novelId, { unresolvedOnly }),
    [db, novelId, unresolvedOnly, revision]
  );

  const entities = useMemo(() => listEntities(db, novelId), [db, novelId, revision]);

  const entityNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const e of entities) map[e.id] = e.name;
    return map;
  }, [entities]);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    createForeshadowing(db, {
      novelId,
      name,
      initialClue,
      setupLocation,
      expectedPayoff,
      status,
      notes,
      linkedEntityIds,
    });
    playSave();
    setShowCreate(false);
    setName('');
    setInitialClue('');
    setSetupLocation('');
    setExpectedPayoff('');
    setStatus('Planned');
    setNotes('');
    setLinkedEntityIds([]);
    setRevision((r) => r + 1);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-[32px] font-semibold text-[var(--text-primary)] m-0 leading-tight">
            Foreshadowing & Setups
          </h1>
          <p className="text-[15px] text-[var(--text-secondary)] m-0 mt-1">
            Track planted clues, expected payoffs, linked entities, and unresolved threads.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <label className="inline-flex items-center gap-2 h-8 px-3 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] text-[12.5px] cursor-pointer">
            <input
              type="checkbox"
              checked={unresolvedOnly}
              onChange={(e) => {
                playTap();
                setUnresolvedOnly(e.target.checked);
              }}
            />
            Unresolved Clues Only
          </label>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              playTap();
              setShowCreate(true);
            }}
          >
            <Plus size={14} />
            New Clue
          </Button>
        </div>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          title={
            unresolvedOnly
              ? 'No unresolved clues'
              : 'No foreshadowing entries yet'
          }
          description="Plant subtle clues early and link them to characters, artifacts, or future payoffs."
          action={
            !unresolvedOnly ? (
              <Button variant="primary" onClick={() => setShowCreate(true)}>
                <Plus size={14} />
                Plant First Clue
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {entries.map((item, idx) => {
            const stripeColor =
              item.status === 'Paid Off'
                ? 'var(--mod-timeline)'
                : item.status === 'Planted'
                  ? 'var(--mod-foreshadowing)'
                  : item.status === 'Planned'
                    ? 'var(--mod-planning)'
                    : 'var(--border-strong)';

            return (
              <div
                key={item.id}
                style={{
                  boxShadow: 'var(--shadow-card)',
                  animationDelay: `${idx * 35}ms`,
                }}
                className="relative border border-[var(--border-default)] rounded-[16px] bg-[var(--bg-surface)] p-5 pl-6 space-y-3 studio-card-interactive animate-fade-up overflow-hidden"
              >
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: stripeColor }}
                  className="absolute left-0 top-0 bottom-0 w-1.5"
                />

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-editorial text-[21px] font-semibold text-[var(--text-primary)] m-0">
                      {item.name}
                    </h3>
                    {item.setupLocation && (
                      <p className="text-[12.5px] text-[var(--text-muted)] m-0 mt-0.5">
                        Setup: {item.setupLocation}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <select
                      value={item.status}
                      onChange={(e) => {
                        updateForeshadowingStatus(db, item.id, e.target.value);
                        playSave();
                        setRevision((r) => r + 1);
                      }}
                      className="h-8 px-3 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-[12.5px] font-medium"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        deleteForeshadowing(db, item.id);
                        setRevision((r) => r + 1);
                      }}
                      className="p-1.5 text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {item.initialClue && (
                  <div className="p-3 rounded-[10px] bg-[var(--bg-canvas)] border border-[var(--border-default)] text-[14px] text-[var(--text-secondary)]">
                    <span className="font-semibold text-[var(--mod-foreshadowing)]">Clue: </span>
                    {item.initialClue}
                  </div>
                )}

                {item.expectedPayoff && (
                  <div className="p-3 rounded-[10px] bg-[var(--bg-canvas)] border border-[var(--border-default)] text-[14px] text-[var(--text-secondary)]">
                    <span className="font-semibold text-[var(--mod-timeline)]">Payoff: </span>
                    {item.expectedPayoff}
                  </div>
                )}

                {item.linkedEntityIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.linkedEntityIds.map((eid) => (
                      <Badge key={eid} tone="violet">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 backdrop-blur-[2px] p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-lg space-y-3"
          >
            <h2 className="font-editorial text-[22px] font-medium m-0">
              New Foreshadowing Entry
            </h2>
            <Input
              label="Title *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. The Cracked Signet Ring"
              autoFocus
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Setup Location / Scene"
                value={setupLocation}
                onChange={(e) => setSetupLocation(e.target.value)}
                placeholder="e.g. Prologue Banquet"
              />
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <Input
              label="Initial Clue"
              value={initialClue}
              onChange={(e) => setInitialClue(e.target.value)}
              placeholder="What the reader notices early..."
            />
            <Input
              label="Expected Payoff"
              value={expectedPayoff}
              onChange={(e) => setExpectedPayoff(e.target.value)}
              placeholder="How it pays off later..."
            />
            <Input
              label="Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            {entities.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Linked Entities
                </label>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-canvas)]">
                  {entities.map((ent) => {
                    const selected = linkedEntityIds.includes(ent.id);
                    return (
                      <button
                        key={ent.id}
                        type="button"
                        onClick={() =>
                          setLinkedEntityIds((prev) =>
                            prev.includes(ent.id)
                              ? prev.filter((x) => x !== ent.id)
                              : [...prev, ent.id]
                          )
                        }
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
                Save Clue
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
