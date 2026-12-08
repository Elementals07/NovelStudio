import {
  Background,
  Controls,
  type Edge,
  MarkerType,
  type Node,
  ReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import ELK from 'elkjs/lib/elk.bundled.js';
import { GitFork, List, Network, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Database } from 'sql.js';
import { listEntities } from '../../db/repositories/entityRepo';
import {
  createRelationship,
  createRelationshipType,
  deleteRelationship,
  listRelationships,
  listRelationshipTypes,
} from '../../db/repositories/relationshipRepo';
import { Badge, Button, EmptyState, Input } from '../../design-system/primitives';
import { playSave, playTap } from '../../utils/sound';

interface RelationshipsPageProps {
  db: Database;
  novelId: string;
}

type ViewTab = 'graph' | 'family' | 'list';

const elk = new ELK();

export function RelationshipsPage({ db, novelId }: RelationshipsPageProps) {
  const [tab, setTab] = useState<ViewTab>('graph');
  const [revision, setRevision] = useState(0);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [focusEntityId, setFocusEntityId] = useState('');
  const [nodeSearch, setNodeSearch] = useState('');

  // Create Relationship Modal
  const [showCreate, setShowCreate] = useState(false);
  const [sourceId, setSourceId] = useState('');
  const [targetId, setTargetId] = useState('');
  const [relTypeId, setRelTypeId] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  // Custom Relationship Type Modal
  const [showNewType, setShowNewType] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [newForward, setNewForward] = useState('');
  const [newInverse, setNewInverse] = useState('');
  const [newSymmetric, setNewSymmetric] = useState(false);
  const [newCategory, setNewCategory] = useState('General');

  const entities = useMemo(() => listEntities(db, novelId), [db, novelId, revision]);
  const relTypes = useMemo(
    () => listRelationshipTypes(db, novelId),
    [db, novelId, revision]
  );

  const allRelationships = useMemo(
    () => listRelationships(db, novelId),
    [db, novelId, revision]
  );

  const categories = useMemo(() => {
    const set = new Set(relTypes.map((rt) => rt.category));
    return Array.from(set).sort();
  }, [relTypes]);

  const filteredRelationships = useMemo(() => {
    return allRelationships.filter((r) => {
      if (tab === 'family' && r.category.toLowerCase() !== 'family') return false;
      if (tab !== 'family') {
        if (categoryFilter && r.category !== categoryFilter) return false;
        if (typeFilter && r.relationshipTypeId !== typeFilter) return false;
      }
      if (
        focusEntityId &&
        r.sourceEntityId !== focusEntityId &&
        r.targetEntityId !== focusEntityId
      ) {
        return false;
      }
      if (nodeSearch.trim()) {
        const q = nodeSearch.trim().toLowerCase();
        const hit =
          r.sourceEntityName.toLowerCase().includes(q) ||
          r.targetEntityName.toLowerCase().includes(q) ||
          r.forwardLabel.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [allRelationships, tab, categoryFilter, typeFilter, focusEntityId, nodeSearch]);

  const [layoutNodes, setLayoutNodes] = useState<Node[]>([]);
  const [layoutEdges, setLayoutEdges] = useState<Edge[]>([]);

  useEffect(() => {
    if (tab === 'list') return;

    const connectedIds = new Set<string>();
    for (const rel of filteredRelationships) {
      connectedIds.add(rel.sourceEntityId);
      connectedIds.add(rel.targetEntityId);
    }

    const activeEntities = entities.filter((e) => {
      if (connectedIds.has(e.id)) return true;
      if (tab === 'graph' && !focusEntityId && !categoryFilter && !typeFilter) {
        if (nodeSearch.trim()) {
          return e.name.toLowerCase().includes(nodeSearch.trim().toLowerCase());
        }
        return entities.length <= 24;
      }
      return false;
    });

    if (activeEntities.length === 0) {
      setLayoutNodes([]);
      setLayoutEdges([]);
      return;
    }

    const elkGraph = {
      id: 'root',
      layoutOptions: {
        'elk.algorithm': 'layered',
        'elk.direction': tab === 'family' ? 'DOWN' : 'RIGHT',
        'elk.spacing.nodeNode': '48',
        'elk.layered.spacing.nodeNodeBetweenLayers': '88',
      },
      children: activeEntities.map((ent) => ({
        id: ent.id,
        width: 170,
        height: 54,
      })),
      edges: filteredRelationships.map((rel) => ({
        id: rel.id,
        sources: [rel.sourceEntityId],
        targets: [rel.targetEntityId],
      })),
    };

    let cancelled = false;
    elk
      .layout(elkGraph)
      .then((res) => {
        if (cancelled) return;
        const nodes: Node[] = (res.children ?? []).map((child) => {
          const ent = activeEntities.find((e) => e.id === child.id)!;
          const isFocused = focusEntityId === ent.id;
          return {
            id: ent.id,
            position: { x: child.x ?? 0, y: child.y ?? 0 },
            data: {
              label: (
                <div className="text-left space-y-0.5">
                  <div className="font-editorial text-[16px] font-semibold text-[var(--text-primary)] truncate">
                    {ent.name}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)] truncate">
                    <span
                      style={{
                        backgroundColor:
                          ent.entityTypeId === 'sys-character'
                            ? 'var(--mod-characters)'
                            : 'var(--mod-world)',
                      }}
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                    />
                    <span className="truncate">{ent.entityTypeName ?? 'Entity'}</span>
                  </div>
                </div>
              ),
            },
            style: {
              width: 185,
              padding: '10px 14px',
              borderRadius: '14px',
              background: isFocused ? 'var(--accent-subtle)' : 'var(--bg-surface)',
              border: isFocused
                ? '2px solid var(--accent-primary)'
                : '1px solid var(--border-strong)',
              boxShadow: isFocused
                ? '0 8px 20px rgba(91, 79, 233, 0.22)'
                : 'var(--shadow-card)',
              transition: 'all 180ms ease',
            },
          };
        });

        const edges: Edge[] = filteredRelationships.map((rel) => {
          const isHighlighted =
            Boolean(focusEntityId) &&
            (rel.sourceEntityId === focusEntityId || rel.targetEntityId === focusEntityId);
          return {
            id: rel.id,
            source: rel.sourceEntityId,
            target: rel.targetEntityId,
            label: rel.forwardLabel,
            type: 'smoothstep',
            animated: isHighlighted,
            markerEnd: rel.isSymmetric
              ? undefined
              : {
                  type: MarkerType.ArrowClosed,
                  width: 16,
                  height: 16,
                  color: isHighlighted ? 'var(--mod-relationships)' : undefined,
                },
            style: {
              stroke: isHighlighted ? 'var(--mod-relationships)' : 'var(--border-strong)',
              strokeWidth: isHighlighted ? 2.2 : 1.6,
            },
            labelStyle: {
              fontSize: 12,
              fontWeight: 600,
              fill: isHighlighted ? 'var(--mod-relationships)' : 'var(--text-secondary)',
              fontFamily: 'var(--font-sans)',
            },
            labelBgStyle: {
              fill: 'var(--bg-surface)',
              fillOpacity: 0.94,
            },
          };
        });

        setLayoutNodes(nodes);
        setLayoutEdges(edges);
      })
      .catch(() => {
        // Fallback if layout fails
      });

    return () => {
      cancelled = true;
    };
  }, [tab, entities, filteredRelationships, focusEntityId, categoryFilter, typeFilter, nodeSearch]);

  function handleCreateRelationship(e: React.FormEvent) {
    e.preventDefault();
    const src = sourceId || entities[0]?.id;
    const tgt = targetId || entities[1]?.id || entities[0]?.id;
    const rt = relTypeId || relTypes[0]?.id;
    if (!src || !tgt || !rt) return;

    try {
      createRelationship(db, {
        novelId,
        sourceEntityId: src,
        targetEntityId: tgt,
        relationshipTypeId: rt,
        description,
      });
      playSave();
      setShowCreate(false);
      setDescription('');
      setError('');
      setRevision((r) => r + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  function handleCreateType(e: React.FormEvent) {
    e.preventDefault();
    if (!newTypeName.trim() || !newForward.trim()) return;
    createRelationshipType(db, {
      novelId,
      name: newTypeName,
      forwardLabel: newForward,
      inverseLabel: newInverse || newForward,
      isSymmetric: newSymmetric,
      category: newCategory,
    });
    playSave();
    setShowNewType(false);
    setNewTypeName('');
    setNewForward('');
    setNewInverse('');
    setRevision((r) => r + 1);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-[32px] font-semibold text-[var(--text-primary)] m-0 leading-tight">
            Relationships & Family Tree
          </h1>
          <p className="text-[15px] text-[var(--text-secondary)] m-0 mt-1">
            Single-edge directional links with automatic inverse labels and interactive graphs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center p-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => {
                playTap();
                setTab('graph');
              }}
              className={`h-8 px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                tab === 'graph'
                  ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Network size={14} />
              Graph
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                setTab('family');
              }}
              className={`h-8 px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                tab === 'family'
                  ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <GitFork size={14} />
              Family Tree
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                setTab('list');
              }}
              className={`h-8 px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                tab === 'list'
                  ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <List size={14} />
              List
            </button>
          </div>

          <Button size="sm" onClick={() => setShowNewType(true)}>
            + Custom Type
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={entities.length < 2}
            onClick={() => {
              setError('');
              setSourceId(entities[0]?.id ?? '');
              setTargetId(entities[1]?.id ?? '');
              setRelTypeId(relTypes[0]?.id ?? '');
              setShowCreate(true);
            }}
          >
            <Plus size={14} />
            Add Link
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="search"
            value={nodeSearch}
            onChange={(e) => setNodeSearch(e.target.value)}
            placeholder="Search node or relationship label..."
            className="w-full h-9 pl-8 pr-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] text-[13px]"
          />
        </div>

        <select
          value={focusEntityId}
          onChange={(e) => setFocusEntityId(e.target.value)}
          className="h-9 px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] text-[12.5px]"
        >
          <option value="">All Nodes (No Focus)</option>
          {entities.map((ent) => (
            <option key={ent.id} value={ent.id}>
              Focus: {ent.name}
            </option>
          ))}
        </select>

        {tab !== 'family' && (
          <>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] text-[12.5px]"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-9 px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] text-[12.5px]"
            >
              <option value="">All Types</option>
              {relTypes.map((rt) => (
                <option key={rt.id} value={rt.id}>
                  {rt.name}
                </option>
              ))}
            </select>
          </>
        )}
      </div>

      {/* Content */}
      {entities.length < 2 ? (
        <EmptyState
          title="Need at least two entities"
          description="Create characters or worldbuilding entries first, then connect them here."
        />
      ) : tab === 'list' ? (
        filteredRelationships.length === 0 ? (
          <EmptyState
            title="No relationships yet"
            description="Add a directional link between two characters, factions, or locations."
            action={
              <Button variant="primary" onClick={() => setShowCreate(true)}>
                <Plus size={14} />
                Add First Relationship
              </Button>
            }
          />
        ) : (
          <div className="border border-[var(--border-default)] rounded-[14px] bg-[var(--bg-surface)] overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-default)] text-[11.5px] font-medium text-[var(--text-secondary)]">
                  <th className="py-2.5 px-4">Source</th>
                  <th className="py-2.5 px-4">Relationship</th>
                  <th className="py-2.5 px-4">Target</th>
                  <th className="py-2.5 px-4">Inverse</th>
                  <th className="py-2.5 px-4">Notes</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)] text-[13px]">
                {filteredRelationships.map((rel) => (
                  <tr key={rel.id}>
                    <td className="py-2.5 px-4 font-medium">{rel.sourceEntityName}</td>
                    <td className="py-2.5 px-4">
                      <Badge tone="accent">{rel.forwardLabel}</Badge>
                    </td>
                    <td className="py-2.5 px-4 font-medium">{rel.targetEntityName}</td>
                    <td className="py-2.5 px-4 text-[var(--text-secondary)]">
                      {rel.inverseLabel}
                    </td>
                    <td className="py-2.5 px-4 text-[var(--text-secondary)]">
                      {rel.description || '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          deleteRelationship(db, rel.id);
                          setRevision((r) => r + 1);
                        }}
                        className="text-[var(--text-muted)] hover:text-[var(--status-danger)] p-1 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : layoutNodes.length === 0 ? (
        <EmptyState
          title={
            tab === 'family'
              ? 'No family relationships yet'
              : 'No relationships match the current filter'
          }
          description={
            tab === 'family'
              ? 'Link characters with Family types (Parent, Sibling, Spouse) to generate the generational tree.'
              : 'Add a relationship link or clear your active filters.'
          }
        />
      ) : (
        <div className="h-[540px] w-full rounded-[14px] border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden">
          <ReactFlow
            nodes={layoutNodes}
            edges={layoutEdges}
            fitView
            onNodeClick={(_, node) => {
              setFocusEntityId((prev) => (prev === node.id ? '' : node.id));
            }}
          >
            <Background gap={20} size={1} />
            <Controls />
          </ReactFlow>
        </div>
      )}

      {/* Create Relationship Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 backdrop-blur-[2px] p-4">
          <form
            onSubmit={handleCreateRelationship}
            className="w-full max-w-md rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-lg space-y-3.5"
          >
            <h2 className="font-editorial text-[22px] font-medium m-0">
              Link Entities
            </h2>
            {error && (
              <p className="text-[12.5px] text-[var(--status-danger)] m-0">{error}</p>
            )}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                Source Entity
              </label>
              <select
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                className="h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
              >
                {entities.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                Relationship Type
              </label>
              <select
                value={relTypeId}
                onChange={(e) => setRelTypeId(e.target.value)}
                className="h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
              >
                {relTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.forwardLabel} → (inverse: {rt.inverseLabel}) [{rt.category}]
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                Target Entity
              </label>
              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px]"
              >
                {entities.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Description / Notes"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional context..."
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Create Link
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Custom Relationship Type Modal */}
      {showNewType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 backdrop-blur-[2px] p-4">
          <form
            onSubmit={handleCreateType}
            className="w-full max-w-md rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-lg space-y-3.5"
          >
            <h2 className="font-editorial text-[22px] font-medium m-0">
              Custom Relationship Type
            </h2>
            <Input
              label="Type Name *"
              value={newTypeName}
              onChange={(e) => setNewTypeName(e.target.value)}
              placeholder="e.g. Blood Oath"
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Forward Label *"
                value={newForward}
                onChange={(e) => setNewForward(e.target.value)}
                placeholder="e.g. Sworn Liege"
                required
              />
              <Input
                label="Inverse Label"
                value={newInverse}
                onChange={(e) => setNewInverse(e.target.value)}
                placeholder="e.g. Sworn Vassal"
              />
            </div>
            <Input
              label="Category"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="General, Family, Political, Martial..."
            />
            <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
              <input
                type="checkbox"
                checked={newSymmetric}
                onChange={(e) => setNewSymmetric(e.target.checked)}
              />
              Symmetric (blocks duplicate reverse arrow)
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setShowNewType(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save Type
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
