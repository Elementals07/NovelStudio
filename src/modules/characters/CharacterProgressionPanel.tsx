import { AlertTriangle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Database } from 'sql.js';
import {
  assignCharacterTrack,
  deleteCharacterTrack,
  deleteProgressionEvent,
  listCharacterTracks,
  listProgressionEvents,
  listProgressionRanks,
  listProgressionSystems,
  logProgressionEvent,
  updateCharacterTrack,
} from '../../db/repositories/progressionRepo';
import { Badge, Button, Input } from '../../design-system/primitives';
import { playSave, playTap } from '../../utils/sound';

interface CharacterProgressionPanelProps {
  db: Database;
  novelId: string;
  characterId: string;
}

export function CharacterProgressionPanel({
  db,
  novelId,
  characterId,
}: CharacterProgressionPanelProps) {
  const [revision, setRevision] = useState(0);
  const [selectedSystemId, setSelectedSystemId] = useState('');
  const [expandedLogTrackId, setExpandedLogTrackId] = useState<string | null>(null);

  // Breakthrough log form state
  const [newRankId, setNewRankId] = useState('');
  const [newLevel, setNewLevel] = useState('');
  const [eventDateOrArc, setEventDateOrArc] = useState('');
  const [isFailed, setIsFailed] = useState(false);
  const [abilitiesUnlocked, setAbilitiesUnlocked] = useState('');
  const [costsConsequences, setCostsConsequences] = useState('');
  const [eventNotes, setEventNotes] = useState('');

  const systems = useMemo(
    () => listProgressionSystems(db, novelId),
    [db, novelId, revision]
  );

  const tracks = useMemo(
    () => listCharacterTracks(db, characterId),
    [db, characterId, revision]
  );

  const unassignedSystems = useMemo(
    () => systems.filter((s) => !tracks.some((t) => t.systemId === s.id)),
    [systems, tracks]
  );

  function handleAssignTrack() {
    const sysId = selectedSystemId || unassignedSystems[0]?.id;
    if (!sysId) return;
    const ranks = listProgressionRanks(db, sysId);
    const sys = systems.find((s) => s.id === sysId);
    assignCharacterTrack(db, {
      characterId,
      systemId: sysId,
      currentRankId: ranks[0]?.id ?? null,
      currentSubStage: sys?.usesSubStages ? sys.subStages[0] ?? 'Early' : '',
      currentLevel: sys?.usesLevels ? 1 : null,
    });
    playSave();
    setSelectedSystemId('');
    setRevision((r) => r + 1);
  }

  function handleLogEvent(
    e: React.FormEvent,
    trackId: string,
    previousRankId: string | null,
    previousLevel: number | null
  ) {
    e.preventDefault();
    logProgressionEvent(db, {
      trackId,
      previousRankId,
      newRankId: newRankId || previousRankId,
      previousLevel,
      newLevel: newLevel ? Number(newLevel) : previousLevel,
      eventDateOrArc,
      isFailedAttempt: isFailed,
      abilitiesUnlocked,
      costsConsequences,
      notes: eventNotes,
      updateTrackToNewState: !isFailed,
    });
    playSave();
    setExpandedLogTrackId(null);
    setNewRankId('');
    setNewLevel('');
    setEventDateOrArc('');
    setIsFailed(false);
    setAbilitiesUnlocked('');
    setCostsConsequences('');
    setEventNotes('');
    setRevision((r) => r + 1);
  }

  if (systems.length === 0) {
    return (
      <div className="border border-dashed border-[var(--border-strong)] rounded-[14px] bg-[var(--bg-surface)] p-8 text-center space-y-2">
        <h3 className="font-editorial text-[19px] font-medium m-0">
          No Progression Systems Defined Yet
        </h3>
        <p className="text-[13px] text-[var(--text-secondary)] max-w-md mx-auto m-0">
          Create a cultivation, magic, or leveling system in the Progression module first, then assign tracks to this character.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Assign new track */}
      {unassignedSystems.length > 0 && (
        <div className="flex flex-wrap items-center gap-2.5 p-4 rounded-[14px] border border-[var(--border-default)] bg-[var(--bg-surface)]">
          <select
            value={selectedSystemId || unassignedSystems[0].id}
            onChange={(e) => setSelectedSystemId(e.target.value)}
            className="h-9 px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px] text-[var(--text-primary)]"
          >
            {unassignedSystems.map((sys) => (
              <option key={sys.id} value={sys.id}>
                {sys.name}
              </option>
            ))}
          </select>
          <Button type="button" variant="primary" size="sm" onClick={handleAssignTrack}>
            <Plus size={14} />
            Assign Progression Track
          </Button>
        </div>
      )}

      {tracks.length === 0 ? (
        <div className="border border-dashed border-[var(--border-strong)] rounded-[14px] bg-[var(--bg-surface)] p-8 text-center">
          <p className="text-[13px] text-[var(--text-secondary)] m-0">
            This character is not assigned to any progression track yet.
          </p>
        </div>
      ) : (
        tracks.map((track) => {
          const sys = systems.find((s) => s.id === track.systemId);
          const ranks = listProgressionRanks(db, track.systemId);
          const events = listProgressionEvents(db, track.id);
          const isLogging = expandedLogTrackId === track.id;

          return (
            <div
              key={track.id}
              className="border border-[var(--border-default)] rounded-[14px] bg-[var(--bg-surface)] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)] pb-3">
                <div className="flex items-center gap-2">
                  <h3 className="font-editorial text-[19px] font-medium m-0">
                    {track.systemName}
                  </h3>
                  {track.currentRankName && (
                    <Badge tone="accent">
                      {track.currentRankName}
                      {track.currentSubStage ? ` · ${track.currentSubStage}` : ''}
                    </Badge>
                  )}
                  {sys?.usesLevels && track.currentLevel !== null && (
                    <Badge tone="warm">Lv. {track.currentLevel}</Badge>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      playTap();
                      setExpandedLogTrackId(isLogging ? null : track.id);
                      setNewRankId(track.currentRankId ?? '');
                      setNewLevel(
                        track.currentLevel !== null ? String(track.currentLevel) : ''
                      );
                    }}
                  >
                    <Plus size={13} />
                    Log Breakthrough
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteCharacterTrack(db, track.id);
                      setRevision((r) => r + 1);
                    }}
                    className="h-8 w-8 inline-flex items-center justify-center rounded-full text-[var(--text-muted)] hover:text-[var(--status-danger)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                    title="Remove track"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {/* Current State Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                    Current Rank
                  </label>
                  <select
                    value={track.currentRankId ?? ''}
                    onChange={(e) => {
                      updateCharacterTrack(db, track.id, {
                        currentRankId: e.target.value || null,
                      });
                      playSave();
                      setRevision((r) => r + 1);
                    }}
                    className="h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
                  >
                    <option value="">Unranked</option>
                    {ranks.map((r) => (
                      <option key={r.id} value={r.id}>
                        #{r.rankNumber} {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                {sys?.usesSubStages && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                      Sub-stage
                    </label>
                    <select
                      value={track.currentSubStage}
                      onChange={(e) => {
                        updateCharacterTrack(db, track.id, {
                          currentSubStage: e.target.value,
                        });
                        playSave();
                        setRevision((r) => r + 1);
                      }}
                      className="h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
                    >
                      <option value="">None</option>
                      {sys.subStages.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {sys?.usesLevels && (
                  <Input
                    label="Current Level"
                    type="number"
                    value={track.currentLevel ?? ''}
                    onChange={(e) => {
                      updateCharacterTrack(db, track.id, {
                        currentLevel: e.target.value ? Number(e.target.value) : null,
                      });
                      setRevision((r) => r + 1);
                    }}
                  />
                )}
              </div>

              {/* Log Breakthrough / Failed Attempt Form */}
              {isLogging && (
                <div className="p-4 rounded-[12px] bg-[var(--bg-subtle)] border border-[var(--border-default)] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-medium">
                      Log Breakthrough or Failed Attempt
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[12.5px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isFailed}
                        onChange={(e) => setIsFailed(e.target.checked)}
                      />
                      Failed Attempt
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                        Target / New Rank
                      </label>
                      <select
                        value={newRankId}
                        onChange={(e) => setNewRankId(e.target.value)}
                        className="h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
                      >
                        <option value="">Unchanged</option>
                        {ranks.map((r) => (
                          <option key={r.id} value={r.id}>
                            #{r.rankNumber} {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    {sys?.usesLevels && (
                      <Input
                        label="New Level"
                        type="number"
                        value={newLevel}
                        onChange={(e) => setNewLevel(e.target.value)}
                      />
                    )}
                    <Input
                      label="Date / Story Arc"
                      value={eventDateOrArc}
                      onChange={(e) => setEventDateOrArc(e.target.value)}
                      placeholder="e.g. Year 3, Crimson Trial"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Abilities Unlocked"
                      value={abilitiesUnlocked}
                      onChange={(e) => setAbilitiesUnlocked(e.target.value)}
                      placeholder="Optional"
                    />
                    <Input
                      label="Costs / Consequences"
                      value={costsConsequences}
                      onChange={(e) => setCostsConsequences(e.target.value)}
                      placeholder="Backlash, meridian damage, lifespan..."
                    />
                  </div>

                  <Input
                    label="Notes"
                    value={eventNotes}
                    onChange={(e) => setEventNotes(e.target.value)}
                    placeholder="What triggered or blocked this breakthrough?"
                  />

                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedLogTrackId(null)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={(e) =>
                        handleLogEvent(
                          e,
                          track.id,
                          track.currentRankId,
                          track.currentLevel
                        )
                      }
                    >
                      Save Log Entry
                    </Button>
                  </div>
                </div>
              )}

              {/* Chronological History */}
              {events.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="text-[12px] font-medium text-[var(--text-secondary)]">
                    Breakthrough History
                  </div>
                  <div className="space-y-2">
                    {events.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-start justify-between gap-3 p-3 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-canvas)] text-[12.5px]"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {ev.isFailedAttempt ? (
                              <Badge tone="danger">
                                <AlertTriangle size={11} className="mr-1" />
                                Failed Attempt
                              </Badge>
                            ) : (
                              <Badge tone="success">
                                <CheckCircle2 size={11} className="mr-1" />
                                Breakthrough
                              </Badge>
                            )}
                            <span className="font-medium text-[var(--text-primary)]">
                              {ev.previousRankName ?? 'Start'} →{' '}
                              {ev.newRankName ?? 'Same Rank'}
                            </span>
                            {ev.eventDateOrArc && (
                              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                                {ev.eventDateOrArc}
                              </span>
                            )}
                          </div>
                          {ev.abilitiesUnlocked && (
                            <p className="text-[var(--text-secondary)] m-0">
                              Unlocked: {ev.abilitiesUnlocked}
                            </p>
                          )}
                          {ev.costsConsequences && (
                            <p className="text-[var(--text-secondary)] m-0">
                              Cost: {ev.costsConsequences}
                            </p>
                          )}
                          {ev.notes && (
                            <p className="text-[var(--text-muted)] m-0">{ev.notes}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            deleteProgressionEvent(db, ev.id);
                            setRevision((r) => r + 1);
                          }}
                          className="text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer p-1"
                          title="Delete log entry"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
