import { Clock, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Database } from 'sql.js';
import { listEntities } from '../../db/repositories/entityRepo';
import {
  createTimelineEvent,
  deleteTimelineEvent,
  listStoryArcs,
  listTimelineEvents,
} from '../../db/repositories/planningRepo';
import { Badge, Button, EmptyState, Input } from '../../design-system/primitives';
import { playSave, playTap } from '../../utils/sound';

interface TimelinePageProps {
  db: Database;
  novelId: string;
}

export function TimelinePage({ db, novelId }: TimelinePageProps) {
  const [revision, setRevision] = useState(0);
  const [arcFilter, setArcFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [dateLabel, setDateLabel] = useState('');
  const [isApproximate, setIsApproximate] = useState(false);
  const [duration, setDuration] = useState('');
  const [arcId, setArcId] = useState('');
  const [locationId, setLocationId] = useState('');
  const [description, setDescription] = useState('');
  const [consequences, setConsequences] = useState('');
  const [linkedEntityIds, setLinkedEntityIds] = useState<string[]>([]);

  const events = useMemo(
    () => listTimelineEvents(db, novelId),
    [db, novelId, revision]
  );
  const arcs = useMemo(() => listStoryArcs(db, novelId), [db, novelId, revision]);
  const entities = useMemo(() => listEntities(db, novelId), [db, novelId, revision]);

  const filtered = useMemo(() => {
    return events.filter((ev) => {
      if (arcFilter && ev.arcId !== arcFilter) return false;
      if (
        entityFilter &&
        !ev.linkedEntityIds.includes(entityFilter) &&
        ev.locationEntityId !== entityFilter
      ) {
        return false;
      }
      return true;
    });
  }, [events, arcFilter, entityFilter]);

  const entityNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const e of entities) map[e.id] = e.name;
    return map;
  }, [entities]);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    createTimelineEvent(db, {
      novelId,
      title,
      dateLabel,
      isApproximate,
      duration,
      arcId: arcId || null,
      locationEntityId: locationId || null,
      description,
      consequences,
      linkedEntityIds,
    });
    playSave();
    setShowCreate(false);
    setTitle('');
    setDateLabel('');
    setIsApproximate(false);
    setDuration('');
    setArcId('');
    setLocationId('');
    setDescription('');
    setConsequences('');
    setLinkedEntityIds([]);
    setRevision((r) => r + 1);
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-[32px] font-semibold text-[var(--text-primary)] m-0 leading-tight">
            Timeline
          </h1>
          <p className="text-[15px] text-[var(--text-secondary)] m-0 mt-1">
            Track eras, exact or approximate dates, linked arcs, and historical consequences.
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
          Add Event
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <select
          value={arcFilter}
          onChange={(e) => setArcFilter(e.target.value)}
          className="h-9 px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] text-[12.5px]"
        >
          <option value="">All Story Arcs</option>
          {arcs.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>

        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="h-9 px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] text-[12.5px]"
        >
          <option value="">All Characters / Factions / Locations</option>
          {entities.map((ent) => (
            <option key={ent.id} value={ent.id}>
              {ent.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No timeline events yet"
          description="Record eras, turning points, or uncertain historical dates."
          action={
            <Button variant="primary" onClick={() => setShowCreate(true)}>
              <Plus size={14} />
              Create First Event
            </Button>
          }
        />
      ) : (
        <div className="relative pl-7 border-l-2 border-[var(--mod-timeline)]/35 space-y-5">
          {filtered.map((ev, idx) => (
            <div
              key={ev.id}
              style={{
                boxShadow: 'var(--shadow-card)',
                animationDelay: `${idx * 35}ms`,
              }}
              className="relative border border-[var(--border-default)] rounded-[16px] bg-[var(--bg-surface)] p-5 space-y-2.5 studio-card-interactive animate-fade-up"
            >
              <span className="absolute -left-[35px] top-6 w-3.5 h-3.5 rounded-full bg-[var(--mod-timeline)] ring-4 ring-[var(--bg-canvas)]" />

              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {ev.dateLabel && (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-semibold px-3 py-1 rounded-full bg-[rgba(5,150,105,0.12)] text-[var(--mod-timeline)]">
                        <Clock size={12} />
                        {ev.isApproximate ? `~${ev.dateLabel}` : ev.dateLabel}
                      </span>
                    )}
                    {ev.isApproximate && <Badge tone="amber">Approximate</Badge>}
                    {ev.arcName && <Badge tone="violet">{ev.arcName}</Badge>}
                    {ev.locationName && <Badge tone="cyan">{ev.locationName}</Badge>}
                  </div>
                  <h3 className="font-editorial text-[21px] font-semibold text-[var(--text-primary)] m-0">
                    {ev.title}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    deleteTimelineEvent(db, ev.id);
                    setRevision((r) => r + 1);
                  }}
                  className="text-[var(--text-muted)] hover:text-[var(--status-danger)] p-1.5 cursor-pointer"
                  title="Delete event"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              {ev.description && (
                <p className="text-[14.5px] text-[var(--text-secondary)] m-0 leading-relaxed">
                  {ev.description}
                </p>
              )}
              {ev.consequences && (
                <p className="text-[13.5px] text-[var(--text-muted)] m-0">
                  <span className="font-semibold text-[var(--text-secondary)]">Consequences:</span>{' '}
                  {ev.consequences}
                </p>
              )}

              {ev.linkedEntityIds.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {ev.linkedEntityIds.map((eid) => (
                    <Badge key={eid} tone="neutral">
                      {entityNameById[eid] ?? eid}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 backdrop-blur-[2px] p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-lg space-y-3"
          >
            <h2 className="font-editorial text-[22px] font-medium m-0">
              New Timeline Event
            </h2>
            <Input
              label="Event Title *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Fall of the Obsidian Spire"
              autoFocus
              required
            />
            <div className="grid grid-cols-2 gap-3 items-end">
              <Input
                label="Date / Era Label"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                placeholder="e.g. Third Age, Year 412"
              />
              <label className="h-9 inline-flex items-center gap-2 text-[13px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isApproximate}
                  onChange={(e) => setIsApproximate(e.target.checked)}
                />
                Approximate / Uncertain Date
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Story Arc
                </label>
                <select
                  value={arcId}
                  onChange={(e) => setArcId(e.target.value)}
                  className="h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
                >
                  <option value="">None</option>
                  {arcs.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Location
                </label>
                <select
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value)}
                  className="h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
                >
                  <option value="">None</option>
                  {entities.map((ent) => (
                    <option key={ent.id} value={ent.id}>
                      {ent.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <Input
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <Input
              label="Consequences"
              value={consequences}
              onChange={(e) => setConsequences(e.target.value)}
            />
            {entities.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Involved Entities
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
                Add Event
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
