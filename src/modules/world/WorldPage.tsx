import { Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Database } from 'sql.js';
import {
  createCustomEntityType,
  createEntity,
  listEntities,
  listEntityTypes,
} from '../../db/repositories/entityRepo';
import {
  listOtherNovelEntities,
  listSharedEntitiesForNovel,
  shareEntityWithNovel,
  unshareEntityFromNovel,
} from '../../db/repositories/documentRepo';
import { Badge, Button, EmptyState, Input } from '../../design-system/primitives';
import type { EntityRecord } from '../../models/entity';
import { EntityDetailView } from './EntityDetailView';

interface WorldPageProps {
  db: Database;
  novelId: string;
}

export function WorldPage({ db, novelId }: WorldPageProps) {
  const [selectedTypeId, setSelectedTypeId] = useState<string | null>(null);
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [revision, setRevision] = useState(0);

  // Create Entity modal
  const [showNewEntity, setShowNewEntity] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTypeId, setNewTypeId] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [entityError, setEntityError] = useState('');

  // Create Custom Category modal
  const [showNewType, setShowNewType] = useState(false);
  const [customTypeName, setCustomTypeName] = useState('');
  const [customTypeGroup, setCustomTypeGroup] = useState('Custom');

  const entityTypes = useMemo(
    () => listEntityTypes(db, novelId, { excludeCharacter: true }),
    [db, novelId, revision]
  );

  const allWorldEntities = useMemo(
    () => listEntities(db, novelId, { excludeCharacter: true }),
    [db, novelId, revision]
  );

  const countsByType = useMemo(() => {
    const map: Record<string, number> = {};
    for (const ent of allWorldEntities) {
      map[ent.entityTypeId] = (map[ent.entityTypeId] ?? 0) + 1;
    }
    return map;
  }, [allWorldEntities]);

  const groupedTypes = useMemo(() => {
    const groups: Record<string, typeof entityTypes> = {};
    for (const et of entityTypes) {
      if (!groups[et.categoryGroup]) groups[et.categoryGroup] = [];
      groups[et.categoryGroup].push(et);
    }
    return groups;
  }, [entityTypes]);

  const filteredEntities = useMemo(() => {
    return listEntities(db, novelId, {
      entityTypeId: selectedTypeId ?? undefined,
      excludeCharacter: true,
      search: query,
    });
  }, [db, novelId, selectedTypeId, query, revision]);

  const activeEntity: EntityRecord | null = useMemo(() => {
    if (!selectedEntityId) return null;
    return allWorldEntities.find((e) => e.id === selectedEntityId) ?? null;
  }, [allWorldEntities, selectedEntityId]);

  if (activeEntity) {
    return (
      <EntityDetailView
        key={activeEntity.id}
        db={db}
        entity={activeEntity}
        onBack={() => setSelectedEntityId(null)}
        onChanged={() => setRevision((r) => r + 1)}
      />
    );
  }

  function openNewEntityModal() {
    setNewTypeId(selectedTypeId ?? entityTypes[0]?.id ?? 'sys-location');
    setNewName('');
    setNewSummary('');
    setEntityError('');
    setShowNewEntity(true);
  }

  function handleCreateEntity(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = createEntity(db, {
        novelId,
        entityTypeId: newTypeId,
        name: newName,
        summary: newSummary,
      });
      setShowNewEntity(false);
      setRevision((r) => r + 1);
      setSelectedEntityId(created.id);
    } catch (err) {
      setEntityError(err instanceof Error ? err.message : String(err));
    }
  }

  function handleCreateCustomType(e: React.FormEvent) {
    e.preventDefault();
    if (!customTypeName.trim()) return;
    const created = createCustomEntityType(db, novelId, {
      name: customTypeName,
      categoryGroup: customTypeGroup,
    });
    setCustomTypeName('');
    setShowNewType(false);
    setSelectedTypeId(created.id);
    setRevision((r) => r + 1);
  }

  const activeTypeName = selectedTypeId
    ? entityTypes.find((t) => t.id === selectedTypeId)?.name ?? 'Category'
    : 'All World Entities';

  return (
    <div className="flex gap-5 h-full min-h-[480px]">
      {/* Category Sidebar */}
      <aside className="w-[210px] shrink-0 border border-[var(--border-default)] rounded-[6px] bg-[var(--bg-surface)] flex flex-col overflow-hidden">
        <div className="px-3 py-2 border-b border-[var(--border-default)] flex items-center justify-between bg-[var(--bg-subtle)]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Categories
          </span>
          <button
            type="button"
            onClick={() => setShowNewType(true)}
            title="Create custom category"
            className="text-[11px] text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            + Custom
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-1.5 space-y-3">
          <button
            type="button"
            onClick={() => setSelectedTypeId(null)}
            className={`w-full px-2 py-1 rounded-[4px] flex items-center justify-between text-[12px] cursor-pointer ${
              selectedTypeId === null
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-medium'
                : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            <span>All World</span>
            <span className="text-[11px] font-mono text-[var(--text-muted)]">
              {allWorldEntities.length}
            </span>
          </button>

          {Object.entries(groupedTypes).map(([group, types]) => (
            <div key={group} className="space-y-0.5">
              <div className="px-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {group}
              </div>
              {types.map((et) => (
                <button
                  key={et.id}
                  type="button"
                  onClick={() => setSelectedTypeId(et.id)}
                  className={`w-full px-2 py-1 rounded-[4px] flex items-center justify-between text-[12px] cursor-pointer ${
                    selectedTypeId === et.id
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-medium'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="truncate">{et.name}</span>
                  <span className="text-[11px] font-mono text-[var(--text-muted)]">
                    {countsByType[et.id] ?? 0}
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </aside>

      {/* Main Entity Table */}
      <div className="flex-1 min-w-0 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="font-editorial text-[22px] font-medium m-0">{activeTypeName}</h2>
            <Badge tone="neutral">{filteredEntities.length}</Badge>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative w-60">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter entities..."
                className="w-full h-8 pl-8 pr-2.5 rounded-[4px] bg-[var(--bg-surface)] border border-[var(--border-default)] text-[13px] focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>
            <Button variant="primary" size="sm" onClick={openNewEntityModal}>
              <Plus size={14} />
              New Entity
            </Button>
          </div>
        </div>

        {filteredEntities.length === 0 ? (
          <EmptyState
            title={`No ${activeTypeName.toLowerCase()} yet`}
            description="Create a structured worldbuilding record with customizable attributes and canonical links."
            action={
              <Button variant="primary" size="sm" onClick={openNewEntityModal}>
                <Plus size={14} />
                Create Entity
              </Button>
            }
          />
        ) : (
          <div className="border border-[var(--border-default)] rounded-[6px] bg-[var(--bg-surface)] overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                  <th className="py-2 px-3">Name</th>
                  <th className="py-2 px-3">Category</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Summary</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntities.map((ent) => (
                  <tr
                    key={ent.id}
                    onClick={() => setSelectedEntityId(ent.id)}
                    className="border-b last:border-b-0 border-[var(--border-default)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    <td className="py-2 px-3 font-medium text-[13px]">{ent.name}</td>
                    <td className="py-2 px-3 text-[12px] text-[var(--text-secondary)]">
                      {ent.entityTypeName}
                    </td>
                    <td className="py-2 px-3">
                      <Badge tone="neutral">{ent.status}</Badge>
                    </td>
                    <td className="py-2 px-3 text-[12px] text-[var(--text-muted)] truncate max-w-md">
                      {ent.summary || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Universe Shared Library (Cross-Novel Sharing) */}
      {(() => {
        const shared = listSharedEntitiesForNovel(db, novelId);
        const otherEntities = listOtherNovelEntities(db, novelId).filter(
          (oe) => !shared.some((s) => s.id === oe.id)
        );
        if (shared.length === 0 && otherEntities.length === 0) return null;
        return (
          <div className="border border-[var(--border-default)] rounded-[14px] bg-[var(--bg-surface)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-editorial text-[18px] font-medium m-0">
                  Universe Shared Library
                </h3>
                <p className="text-[12px] text-[var(--text-secondary)] m-0">
                  Explicitly link canonical worldbuilding entities from other novels in your workspace.
                </p>
              </div>
              {otherEntities.length > 0 && (
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (!e.target.value) return;
                    shareEntityWithNovel(db, novelId, e.target.value);
                    setRevision((r) => r + 1);
                    e.target.value = '';
                  }}
                  className="h-8 px-3 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-default)] text-[12px]"
                >
                  <option value="">+ Share entity from another novel...</option>
                  {otherEntities.map((oe) => (
                    <option key={oe.id} value={oe.id}>
                      {oe.name} ({oe.typeName} · {oe.novelTitle})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {shared.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {shared.map((ent) => (
                  <div
                    key={ent.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-canvas)] text-[12.5px]"
                  >
                    <span className="font-medium">{ent.name}</span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {ent.entityTypeName} · from {ent.sourceNovelTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        unshareEntityFromNovel(db, novelId, ent.id);
                        setRevision((r) => r + 1);
                      }}
                      className="text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer ml-1"
                      title="Remove shared link"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* New Entity Modal */}
      {showNewEntity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-[6px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 space-y-4">
            <h2 className="text-[15px] font-semibold m-0">New Worldbuilding Entity</h2>
            <form onSubmit={handleCreateEntity} className="space-y-3">
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Category
                </label>
                <select
                  value={newTypeId}
                  onChange={(e) => setNewTypeId(e.target.value)}
                  className="h-8 px-2.5 rounded-[4px] bg-[var(--bg-surface)] border border-[var(--border-default)] text-[13px]"
                >
                  {entityTypes.map((et) => (
                    <option key={et.id} value={et.id}>
                      {et.categoryGroup} — {et.name}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                id="new-ent-name"
                label="Name *"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Ironspire"
                autoFocus
                required
              />
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Summary
                </label>
                <textarea
                  rows={3}
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  className="p-2.5 rounded-[4px] bg-[var(--bg-surface)] border border-[var(--border-default)] text-[13px]"
                />
              </div>
              {entityError && (
                <p className="text-[12px] text-[var(--status-danger)] m-0">
                  {entityError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowNewEntity(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Create
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Custom Category Modal */}
      {showNewType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-[6px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 space-y-4">
            <h2 className="text-[15px] font-semibold m-0">New Custom Category</h2>
            <form onSubmit={handleCreateCustomType} className="space-y-3">
              <Input
                id="custom-type-name"
                label="Category Name *"
                value={customTypeName}
                onChange={(e) => setCustomTypeName(e.target.value)}
                placeholder="e.g. Starship, Guild, Spell"
                autoFocus
                required
              />
              <Input
                id="custom-type-group"
                label="Group"
                value={customTypeGroup}
                onChange={(e) => setCustomTypeGroup(e.target.value)}
                placeholder="e.g. Custom, Sci-Fi"
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowNewType(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Create Category
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
