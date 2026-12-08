import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Database } from 'sql.js';
import { listEntities } from '../../db/repositories/entityRepo';
import {
  createRelationship,
  deleteRelationship,
  listRelationshipsForEntity,
  listRelationshipTypes,
} from '../../db/repositories/relationshipRepo';
import { Badge, Button, Input } from '../../design-system/primitives';
import { playSave, playTap } from '../../utils/sound';

interface CharacterRelationshipsPanelProps {
  db: Database;
  novelId: string;
  entityId: string;
}

export function CharacterRelationshipsPanel({
  db,
  novelId,
  entityId,
}: CharacterRelationshipsPanelProps) {
  const [revision, setRevision] = useState(0);
  const [targetId, setTargetId] = useState('');
  const [typeId, setTypeId] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const links = useMemo(
    () => listRelationshipsForEntity(db, entityId),
    [db, entityId, revision]
  );

  const relTypes = useMemo(
    () => listRelationshipTypes(db, novelId),
    [db, novelId, revision]
  );

  const otherEntities = useMemo(
    () => listEntities(db, novelId).filter((e) => e.id !== entityId),
    [db, novelId, entityId, revision]
  );

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const resolvedTarget = targetId || otherEntities[0]?.id;
    const resolvedType = typeId || relTypes[0]?.id;
    if (!resolvedTarget || !resolvedType) return;
    try {
      createRelationship(db, {
        novelId,
        sourceEntityId: entityId,
        targetEntityId: resolvedTarget,
        relationshipTypeId: resolvedType,
        description,
      });
      playSave();
      setDescription('');
      setError('');
      setRevision((r) => r + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="space-y-4">
      <div className="border border-[var(--border-default)] rounded-[14px] bg-[var(--bg-surface)] p-5 space-y-3">
        <h3 className="font-editorial text-[18px] font-medium m-0">
          Add Relationship
        </h3>
        {otherEntities.length === 0 ? (
          <p className="text-[13px] text-[var(--text-muted)] m-0">
            Create another character or worldbuilding entity first to link relationships.
          </p>
        ) : (
          <form onSubmit={handleAdd} className="space-y-3">
            {error && (
              <p className="text-[12.5px] text-[var(--status-danger)] m-0">{error}</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Relationship Type
                </label>
                <select
                  value={typeId || relTypes[0]?.id || ''}
                  onChange={(e) => setTypeId(e.target.value)}
                  className="h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
                >
                  {relTypes.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.forwardLabel} ({rt.category})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Target Entity
                </label>
                <select
                  value={targetId || otherEntities[0]?.id || ''}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
                >
                  {otherEntities.map((ent) => (
                    <option key={ent.id} value={ent.id}>
                      {ent.name} ({ent.entityTypeName})
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="Notes"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Context or bond details..."
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" size="sm">
                <Plus size={13} />
                Link Relationship
              </Button>
            </div>
          </form>
        )}
      </div>

      <div className="border border-[var(--border-default)] rounded-[14px] bg-[var(--bg-surface)] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-editorial text-[18px] font-medium m-0">
            Connected Entities
          </h3>
          <span className="text-[12px] text-[var(--text-muted)]">
            Inverse labels are computed automatically from single-edge links
          </span>
        </div>

        {links.length === 0 ? (
          <p className="text-[13px] text-[var(--text-muted)] m-0">
            No relationships recorded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {links.map((item) => (
              <div
                key={item.relationship.id}
                className="flex items-center justify-between gap-3 p-3 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-canvas)]"
              >
                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                  <Badge tone={item.direction === 'outgoing' ? 'accent' : 'warm'}>
                    {item.displayLabel}
                  </Badge>
                  <span className="font-medium text-[var(--text-primary)]">
                    {item.otherEntityName}
                  </span>
                  {item.relationship.description && (
                    <span className="text-[var(--text-secondary)]">
                      — {item.relationship.description}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    deleteRelationship(db, item.relationship.id);
                    setRevision((r) => r + 1);
                  }}
                  className="text-[var(--text-muted)] hover:text-[var(--status-danger)] p-1 cursor-pointer"
                  title="Remove relationship"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
