import { ArrowRight, LayoutGrid, List, Plus, Search, Sparkles, User } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Database } from 'sql.js';
import {
  createCharacter,
  listCharacters,
} from '../../db/repositories/characterRepo';
import { Badge, Button, EmptyState, Input } from '../../design-system/primitives';
import { playSave, playTap } from '../../utils/sound';
import { CharacterDetailView } from './CharacterDetailView';

interface CharactersPageProps {
  db: Database;
  novelId: string;
  initialCharacterId?: string | null;
}

type ViewMode = 'cards' | 'table';

export function CharactersPage({
  db,
  novelId,
  initialCharacterId = null,
}: CharactersPageProps) {
  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>(
    initialCharacterId
  );
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [revision, setRevision] = useState(0);

  // Quick-create modal
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newStatus, setNewStatus] = useState('Active');
  const [newSummary, setNewSummary] = useState('');
  const [createError, setCreateError] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowCreate(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const allCharacters = useMemo(
    () => listCharacters(db, novelId),
    [db, novelId, revision]
  );

  const distinctRoles = useMemo(() => {
    const set = new Set<string>();
    for (const c of allCharacters) {
      if (c.profile.storyRole.trim()) set.add(c.profile.storyRole.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allCharacters]);

  const distinctStatuses = useMemo(() => {
    const set = new Set<string>();
    for (const c of allCharacters) {
      if (c.status.trim()) set.add(c.status.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allCharacters]);

  const filteredCharacters = useMemo(
    () =>
      listCharacters(db, novelId, {
        search,
        storyRole: roleFilter || undefined,
        status: statusFilter || undefined,
      }),
    [db, novelId, search, roleFilter, statusFilter, revision]
  );

  const activeCharacter = useMemo(
    () => allCharacters.find((c) => c.id === selectedCharacterId) ?? null,
    [allCharacters, selectedCharacterId]
  );

  if (activeCharacter) {
    return (
      <CharacterDetailView
        key={activeCharacter.id}
        db={db}
        character={activeCharacter}
        onBack={() => setSelectedCharacterId(null)}
        onChanged={() => setRevision((r) => r + 1)}
      />
    );
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = createCharacter(db, {
        novelId,
        name: newName,
        status: newStatus || 'Active',
        summary: newSummary,
        profile: {
          storyRole: newRole,
        },
      });
      playSave();
      setShowCreate(false);
      setNewName('');
      setNewRole('');
      setNewStatus('Active');
      setNewSummary('');
      setCreateError('');
      setRevision((r) => r + 1);
      setSelectedCharacterId(created.id);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : String(err));
    }
  }

  const hasActiveFilters = Boolean(search.trim() || roleFilter || statusFilter);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Studio Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[rgba(232,93,74,0.10)] text-[var(--mod-characters)] text-[12.5px] font-semibold">
            <Sparkles size={13} />
            Cast & Dossiers
          </div>
          <h1 className="font-editorial text-[34px] md:text-[38px] font-semibold text-[var(--text-primary)] m-0 leading-tight">
            Characters
          </h1>
          <p className="text-[15.5px] text-[var(--text-secondary)] m-0 max-w-2xl">
            Canonical character dossiers—start with just a name and expand personalities,
            affiliations, and story arcs as your world grows.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            playTap();
            setCreateError('');
            setShowCreate(true);
          }}
        >
          <Plus size={16} />
          New Character
        </Button>
      </div>

      {/* Coherent Unified Toolbar */}
      <div
        style={{ boxShadow: 'var(--shadow-card)' }}
        className="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)]"
      >
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, alias, role, or affiliation..."
              className="w-full h-10 pl-10 pr-4 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-default)] text-[14.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-subtle)] transition-all"
            />
          </div>

          {distinctRoles.length > 0 && (
            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-10 px-4 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-default)] text-[13.5px] font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="">All Roles</option>
              {distinctRoles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          )}

          {distinctStatuses.length > 1 && (
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 px-4 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-default)] text-[13.5px] font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
            >
              <option value="">All Statuses</option>
              {distinctStatuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                playTap();
                setSearch('');
                setRoleFilter('');
                setStatusFilter('');
              }}
              className="h-9 px-3 rounded-full text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
            >
              Clear
            </button>
          )}
        </div>

        <div className="inline-flex items-center p-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-canvas)]">
          <button
            type="button"
            onClick={() => {
              playTap();
              setViewMode('cards');
            }}
            className={`h-8 px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              viewMode === 'cards'
                ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <LayoutGrid size={14} />
            Dossiers
          </button>
          <button
            type="button"
            onClick={() => {
              playTap();
              setViewMode('table');
            }}
            className={`h-8 px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              viewMode === 'table'
                ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <List size={14} />
            Table
          </button>
        </div>
      </div>

      {/* Dossier Grid / Table */}
      {filteredCharacters.length === 0 ? (
        <EmptyState
          title={
            allCharacters.length === 0
              ? 'No characters yet'
              : 'No matching characters'
          }
          description={
            allCharacters.length === 0
              ? 'Start with just a name—you can leave appearance, personality, and arc blank until you need them.'
              : 'Try clearing your search or role filter.'
          }
          action={
            allCharacters.length === 0 ? (
              <Button variant="primary" onClick={() => setShowCreate(true)}>
                <Plus size={15} />
                Create First Character
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === 'cards' ? (
        <div
          key="cards-view"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 animate-fade-up"
        >
          {filteredCharacters.map((char, idx) => {
            const initials = char.name
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((p) => p[0]?.toUpperCase() ?? '')
              .join('');

            const previewText =
              char.summary.trim() || char.profile.personalityTraits.trim();
            const isActiveStatus = char.status.toLowerCase() === 'active';

            return (
              <button
                key={char.id}
                type="button"
                onClick={() => {
                  playTap();
                  setSelectedCharacterId(char.id);
                }}
                style={{
                  boxShadow: 'var(--shadow-card)',
                  animationDelay: `${Math.min(idx * 35, 280)}ms`,
                }}
                className="group relative text-left rounded-[18px] border border-[var(--border-default)] bg-[var(--bg-surface)] studio-card-interactive animate-fade-up cursor-pointer flex flex-col justify-between overflow-hidden min-h-[250px]"
              >
                {/* Cohesive Warm-Coral Dossier Accent Bar */}
                <span
                  aria-hidden="true"
                  className="h-1.5 w-full bg-[var(--mod-characters)]/85 group-hover:bg-[var(--mod-characters)] transition-colors shrink-0"
                />

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3.5">
                    {/* Identity Crest + Name + Aliases */}
                    <div className="flex items-start gap-3.5">
                      <div className="w-13 h-13 rounded-[14px] overflow-hidden border border-[rgba(232,93,74,0.24)] bg-[rgba(232,93,74,0.11)] flex items-center justify-center shrink-0">
                        {char.imageData ? (
                          <img
                            src={char.imageData}
                            alt={char.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-editorial text-[19px] font-semibold text-[var(--mod-characters)]">
                            {initials || <User size={18} />}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="font-editorial text-[22px] font-semibold text-[var(--text-primary)] m-0 leading-snug truncate group-hover:text-[var(--mod-characters)] transition-colors">
                          {char.name}
                        </h3>

                        {char.aliases.length > 0 && (
                          <p className="text-[13px] italic text-[var(--text-muted)] m-0 mt-0.5 truncate">
                            Aliases: {char.aliases.join(', ')}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Role & Status Pills */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {char.profile.storyRole && (
                        <Badge tone="coral">{char.profile.storyRole}</Badge>
                      )}
                      <Badge tone={isActiveStatus ? 'mint' : 'neutral'}>
                        {char.status}
                      </Badge>
                    </div>

                    {/* Species & Affiliation Metadata */}
                    {(char.profile.species || char.profile.affiliation) && (
                      <div className="px-3 py-2 rounded-[10px] bg-[var(--bg-canvas)] border border-[var(--border-default)] text-[13px] text-[var(--text-secondary)] truncate">
                        {[char.profile.species, char.profile.affiliation]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}

                    {/* Description / Personality Preview */}
                    {previewText ? (
                      <p className="text-[14.5px] text-[var(--text-secondary)] m-0 line-clamp-3 leading-relaxed">
                        {previewText}
                      </p>
                    ) : (
                      <p className="text-[14px] italic text-[var(--text-muted)] m-0 leading-relaxed">
                        Draft dossier — open to shape personality, background, and arc.
                      </p>
                    )}
                  </div>

                  {/* Consistent Dossier Footer */}
                  <div className="pt-3 border-t border-[var(--border-default)] flex items-center justify-between text-[13px]">
                    <span className="font-mono text-[12px] text-[var(--text-muted)]">
                      {char.updatedAt.slice(0, 10)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--mod-characters)] opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                      Open Dossier
                      <ArrowRight size={14} />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}

          {/* Intentional Create Dossier Slot (keeps 1-2 character casts balanced) */}
          {!hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                playTap();
                setCreateError('');
                setShowCreate(true);
              }}
              className="group rounded-[18px] border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/60 hover:bg-[var(--bg-surface)] hover:border-[var(--mod-characters)]/50 p-6 flex flex-col items-center justify-center gap-3 text-center min-h-[250px] cursor-pointer transition-all"
            >
              <span className="w-12 h-12 rounded-full bg-[rgba(232,93,74,0.12)] text-[var(--mod-characters)] flex items-center justify-center group-hover:scale-110 group-hover:bg-[var(--mod-characters)] group-hover:text-white transition-all duration-200">
                <Plus size={20} />
              </span>
              <div className="space-y-1">
                <span className="block font-editorial text-[19px] font-semibold text-[var(--text-primary)]">
                  Add Character
                </span>
                <span className="block text-[13.5px] text-[var(--text-muted)]">
                  Start a new dossier with just a name
                </span>
              </div>
            </button>
          )}
        </div>
      ) : (
        <div
          key="table-view"
          style={{ boxShadow: 'var(--shadow-card)' }}
          className="border border-[var(--border-default)] rounded-[18px] bg-[var(--bg-surface)] overflow-hidden animate-fade-up"
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--text-secondary)]">
                <th className="py-3.5 px-5">Name</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Affiliation</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-default)] text-[14.5px]">
              {filteredCharacters.map((char) => (
                <tr
                  key={char.id}
                  onClick={() => {
                    playTap();
                    setSelectedCharacterId(char.id);
                  }}
                  className="hover:bg-[var(--bg-subtle)]/70 cursor-pointer transition-colors"
                >
                  <td className="py-3.5 px-5">
                    <div className="font-editorial text-[18px] font-semibold text-[var(--text-primary)]">
                      {char.name}
                    </div>
                    {char.aliases.length > 0 && (
                      <div className="text-[12.5px] italic text-[var(--text-muted)]">
                        {char.aliases.join(', ')}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    {char.profile.storyRole ? (
                      <Badge tone="coral">{char.profile.storyRole}</Badge>
                    ) : (
                      <span className="text-[var(--text-muted)]">—</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-[var(--text-secondary)]">
                    {char.profile.affiliation || '—'}
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge
                      tone={char.status.toLowerCase() === 'active' ? 'mint' : 'neutral'}
                    >
                      {char.status}
                    </Badge>
                  </td>
                  <td className="py-3.5 px-5 text-[var(--text-secondary)] max-w-sm truncate">
                    {char.summary || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Quick Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-[20px] border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden shadow-2xl animate-modal-in"
          >
            <div className="h-2 w-full bg-[var(--mod-characters)]" />
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-[26px] font-semibold m-0">
                    New Character
                  </h2>
                  <p className="text-[14px] text-[var(--text-secondary)] m-0 mt-1">
                    Only a name is required. Everything else can be filled in later.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] text-[12px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Esc
                </button>
              </div>

              {createError && (
                <p className="text-[13.5px] text-[var(--status-danger)] m-0">
                  {createError}
                </p>
              )}

              <Input
                label="Name *"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Lyra Vance"
                autoFocus
                required
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Story Role"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  placeholder="Protagonist, Mentor..."
                />
                <Input
                  label="Status"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  placeholder="Active"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-[var(--text-secondary)]">
                  Summary
                </label>
                <textarea
                  rows={3}
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="Optional one-line hook..."
                  className="w-full px-3.5 py-2.5 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[14.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-subtle)] transition-all"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Create Character
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
