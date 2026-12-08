import { ArrowRight, Globe, Plus, Search } from 'lucide-react';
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
import { playSave, playTap } from '../../utils/sound';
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
    playTap();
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
      playSave();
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
    playSave();
    setCustomTypeName('');
    setShowNewType(false);
    setSelectedTypeId(created.id);
    setRevision((r) => r + 1);
  }

  const activeTypeName = selectedTypeId
    ? entityTypes.find((t) => t.id === selectedTypeId)?.name ?? 'Category'
    : 'All Worldbuilding';

  const shared = listSharedEntitiesForNovel(db, novelId);
  const otherEntities = listOtherNovelEntities(db, novelId).filter(
    (oe) => !shared.some((s) => s.id === oe.id)
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-[32px] font-semibold text-[var(--text-primary)] m-0 leading-tight">
            World & Lore Codex
          </h1>
          <p className="text-[15px] text-[var(--text-secondary)] m-0 mt-1">
            Organize kingdoms, factions, magic systems, artifacts, and custom lore categories.
          </p>
        </div>

        <Button variant="primary" size="sm" onClick={openNewEntityModal}>
          <Plus size={15} />
          New Entity
        </Button>
      </div>

      <div className="flex flex-col md:flex-row gap-6 items-start">
        {/* Codex Category Sidebar */}
        <aside
          style={{ boxShadow: 'var(--shadow-card)' }}
          className="w-full md:w-[244px] shrink-0 border border-[var(--border-default)] rounded-[16px] bg-[var(--bg-surface)] flex flex-col overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[var(--border-default)] flex items-center justify-between bg-[var(--bg-subtle)]/70">
            <span className="text-[13px] font-semibold text-[var(--text-primary)]">
              Codex Categories
            </span>
            <button
              type="button"
              onClick={() => {
                playTap();
                setShowNewType(true);
              }}
              title="Create custom category"
              className="text-[12.5px] font-semibold text-[var(--mod-world)] hover:underline cursor-pointer"
            >
              + Custom
            </button>
          </div>

          <div className="p-2.5 space-y-4 max-h-[540px] overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                playTap();
                setSelectedTypeId(null);
              }}
              className={`w-full px-3 py-2 rounded-[10px] flex items-center justify-between text-[14px] cursor-pointer transition-colors ${
                selectedTypeId === null
                  ? 'bg-[rgba(13,148,136,0.12)] text-[var(--mod-world)] font-semibold'
                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <span>All World</span>
              <span className="text-[12px] font-mono text-[var(--text-muted)]">
                {allWorldEntities.length}
              </span>
            </button>

            {Object.entries(groupedTypes).map(([group, types]) => (
              <div key={group} className="space-y-1">
                <div className="px-3 text-[11.5px] font-semibold text-[var(--text-muted)]">
                  {group}
                </div>
                {types.map((et) => (
                  <button
                    key={et.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      setSelectedTypeId(et.id);
                    }}
                    className={`w-full px-3 py-1.5 rounded-[10px] flex items-center justify-between text-[13.5px] cursor-pointer transition-colors ${
                      selectedTypeId === et.id
                        ? 'bg-[rgba(13,148,136,0.12)] text-[var(--mod-world)] font-semibold'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="truncate">{et.name}</span>
                    <span className="text-[12px] font-mono text-[var(--text-muted)]">
                      {countsByType[et.id] ?? 0}
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </aside>

        {/* Main Codex Grid */}
        <div className="flex-1 min-w-0 w-full space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-[10px] bg-[rgba(13,148,136,0.12)] text-[var(--mod-world)] flex items-center justify-center">
                <Globe size={16} />
              </span>
              <h2 className="font-editorial text-[24px] font-semibold m-0">
                {activeTypeName}
              </h2>
              <Badge tone="cyan">{filteredEntities.length}</Badge>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={14}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter codex entries..."
                className="w-full h-10 pl-9.5 pr-3.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-subtle)] transition-all"
              />
            </div>
          </div>

          {filteredEntities.length === 0 ? (
            <EmptyState
              title={`No ${activeTypeName.toLowerCase()} yet`}
              description="Create a structured worldbuilding record with customizable attributes and canonical links."
              action={
                <Button variant="primary" size="sm" onClick={openNewEntityModal}>
                  <Plus size={15} />
                  Create Entity
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredEntities.map((ent, idx) => (
                <button
                  key={ent.id}
                  type="button"
                  onClick={() => {
                    playTap();
                    setSelectedEntityId(ent.id);
                  }}
                  style={{
                    boxShadow: 'var(--shadow-card)',
                    animationDelay: `${idx * 30}ms`,
                  }}
                  className="group relative text-left p-5 rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] studio-card-interactive animate-fade-up cursor-pointer flex flex-col justify-between gap-3 overflow-hidden"
                >
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-0 bottom-0 w-1.5 bg-[var(--mod-world)] opacity-80 group-hover:opacity-100 transition-opacity"
                  />

                  <div className="pl-1.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-editorial text-[20px] font-semibold text-[var(--text-primary)] m-0 group-hover:text-[var(--mod-world)] transition-colors">
                        {ent.name}
                      </h3>
                      <Badge tone="cyan">{ent.entityTypeName}</Badge>
                    </div>

                    {ent.summary ? (
                      <p className="text-[14px] text-[var(--text-secondary)] m-0 line-clamp-2 leading-relaxed">
                        {ent.summary}
                      </p>
                    ) : (
                      <p className="text-[13.5px] italic text-[var(--text-muted)] m-0">
                        Add lore, attributes, and connections...
                      </p>
                    )}
                  </div>

                  <div className="pl-1.5 pt-2.5 border-t border-[var(--border-default)] flex items-center justify-between text-[12.5px]">
                    <Badge tone="neutral">{ent.status}</Badge>
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--mod-world)] opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                      Inspect
                      <ArrowRight size={13} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Universe Shared Library (Cross-Novel Sharing) */}
      {(shared.length > 0 || otherEntities.length > 0) && (
        <div
          style={{ boxShadow: 'var(--shadow-card)' }}
          className="border border-[var(--border-default)] rounded-[18px] bg-[var(--bg-surface)] p-5 space-y-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-editorial text-[20px] font-semibold m-0">
                Universe Shared Library
              </h3>
              <p className="text-[13.5px] text-[var(--text-secondary)] m-0 mt-0.5">
                Link canonical worldbuilding entities from other novels in your workspace.
              </p>
            </div>
            {otherEntities.length > 0 && (
              <select
                defaultValue=""
                onChange={(e) => {
                  if (!e.target.value) return;
                  shareEntityWithNovel(db, novelId, e.target.value);
                  playSave();
                  setRevision((r) => r + 1);
                  e.target.value = '';
                }}
                className="h-9.5 px-4 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-[13.5px]"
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
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[13.5px]"
                >
                  <span className="font-semibold">{ent.name}</span>
                  <span className="text-[12px] text-[var(--text-muted)]">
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
      )}

      {/* New Entity Modal */}
      {showNewEntity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-[20px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 space-y-4 shadow-2xl animate-modal-in">
            <h2 className="font-editorial text-[24px] font-semibold m-0">
              New Worldbuilding Entity
            </h2>
            <form onSubmit={handleCreateEntity} className="space-y-3.5">
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-[var(--text-secondary)]">
                  Category
                </label>
                <select
                  value={newTypeId}
                  onChange={(e) => setNewTypeId(e.target.value)}
                  className="h-10 px-3 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[14.5px]"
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
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-[var(--text-secondary)]">
                  Summary
                </label>
                <textarea
                  rows={3}
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="Brief description of this place, faction, or artifact..."
                  className="p-3 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[14.5px] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-subtle)]"
                />
              </div>
              {entityError && (
                <p className="text-[13px] text-[var(--status-danger)] m-0">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-[20px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 space-y-4 shadow-2xl animate-modal-in">
            <h2 className="font-editorial text-[24px] font-semibold m-0">
              New Custom Category
            </h2>
            <form onSubmit={handleCreateCustomType} className="space-y-3.5">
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
