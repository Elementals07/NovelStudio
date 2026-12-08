import { LayoutGrid, List, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Database } from 'sql.js';
import {
  createCharacter,
  listCharacters,
} from '../../db/repositories/characterRepo';
import { Badge, Button, EmptyState, Input } from '../../design-system/primitives';
import { playTap } from '../../utils/sound';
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

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Editorial Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-[28px] font-medium m-0">Characters</h1>
          <p className="text-[13px] text-[var(--text-secondary)] m-0 mt-0.5">
            Canonical character dossiers—create with just a name and expand as the story grows.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center p-0.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => {
                playTap();
                setViewMode('cards');
              }}
              className={`h-7 px-3 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                viewMode === 'cards'
                  ? 'bg-[var(--accent-subtle)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <LayoutGrid size={13} />
              Dossiers
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                setViewMode('table');
              }}
              className={`h-7 px-3 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                viewMode === 'table'
                  ? 'bg-[var(--accent-subtle)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <List size={13} />
              Table
            </button>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              playTap();
              setCreateError('');
              setShowCreate(true);
            }}
          >
            <Plus size={14} />
            New Character
          </Button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, alias, role, or affiliation..."
            className="w-full h-9 pl-8 pr-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
          />
        </div>

        {distinctRoles.length > 0 && (
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-9 px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] text-[12.5px] text-[var(--text-primary)]"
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
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] text-[12.5px] text-[var(--text-primary)]"
          >
            <option value="">All Statuses</option>
            {distinctStatuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* List / Cards */}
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
                <Plus size={14} />
                Create First Character
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredCharacters.map((char) => {
            const initials = char.name
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((p) => p[0]?.toUpperCase() ?? '')
              .join('');

            return (
              <button
                key={char.id}
                type="button"
                onClick={() => {
                  playTap();
                  setSelectedCharacterId(char.id);
                }}
                className="text-left p-4 rounded-[14px] border border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] hover:shadow-xs transition-all duration-150 cursor-pointer flex flex-col gap-2.5"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-[var(--border-default)] bg-[var(--accent-subtle)] flex items-center justify-center shrink-0">
                    {char.imageData ? (
                      <img
                        src={char.imageData}
                        alt={char.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-editorial text-[14px] font-medium text-[var(--text-primary)]">
                        {initials || '?'}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-editorial text-[17px] font-medium text-[var(--text-primary)] m-0 truncate">
                      {char.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      {char.profile.storyRole && (
                        <Badge tone="accent">{char.profile.storyRole}</Badge>
                      )}
                      <Badge tone="neutral">{char.status}</Badge>
                    </div>
                  </div>
                </div>

                {(char.profile.affiliation || char.profile.species) && (
                  <p className="text-[12px] text-[var(--text-muted)] m-0 truncate">
                    {[char.profile.species, char.profile.affiliation]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}

                {char.summary ? (
                  <p className="text-[12.5px] text-[var(--text-secondary)] m-0 line-clamp-2 leading-relaxed">
                    {char.summary}
                  </p>
                ) : (
                  <p className="text-[12px] italic text-[var(--text-muted)] m-0">
                    Draft dossier — click to expand
                  </p>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="border border-[var(--border-default)] rounded-[14px] bg-[var(--bg-surface)] overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-[11.5px] font-medium text-[var(--text-secondary)]">
                <th className="py-2.5 px-4">Name</th>
                <th className="py-2.5 px-4">Role</th>
                <th className="py-2.5 px-4">Affiliation</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-default)] text-[13px]">
              {filteredCharacters.map((char) => (
                <tr
                  key={char.id}
                  onClick={() => {
                    playTap();
                    setSelectedCharacterId(char.id);
                  }}
                  className="hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
                >
                  <td className="py-2.5 px-4 font-medium text-[var(--text-primary)]">
                    {char.name}
                  </td>
                  <td className="py-2.5 px-4">
                    {char.profile.storyRole ? (
                      <Badge tone="accent">{char.profile.storyRole}</Badge>
                    ) : (
                      <span className="text-[var(--text-muted)]">—</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-[var(--text-secondary)]">
                    {char.profile.affiliation || '—'}
                  </td>
                  <td className="py-2.5 px-4">
                    <Badge tone="neutral">{char.status}</Badge>
                  </td>
                  <td className="py-2.5 px-4 text-[var(--text-secondary)] max-w-xs truncate">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 backdrop-blur-[2px] p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-lg space-y-3.5"
          >
            <h2 className="font-editorial text-[22px] font-medium m-0">
              New Character
            </h2>
            <p className="text-[12.5px] text-[var(--text-secondary)] m-0">
              Only a name is required. Everything else can be filled in later.
            </p>

            {createError && (
              <p className="text-[12.5px] text-[var(--status-danger)] m-0">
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
              <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                Summary
              </label>
              <textarea
                rows={2}
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder="Optional one-line hook..."
                className="w-full px-3 py-2 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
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
          </form>
        </div>
      )}
    </div>
  );
}
