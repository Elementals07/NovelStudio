import { Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Database } from 'sql.js';
import {
  createTerm,
  deleteTerm,
  listTerms,
} from '../../db/repositories/planningRepo';
import { Badge, Button, EmptyState, Input } from '../../design-system/primitives';
import { playSave, playTap } from '../../utils/sound';

interface TermsPageProps {
  db: Database;
  novelId: string;
}

export function TermsPage({ db, novelId }: TermsPageProps) {
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [term, setTerm] = useState('');
  const [category, setCategory] = useState('General');
  const [definition, setDefinition] = useState('');
  const [aliasesText, setAliasesText] = useState('');
  const [firstAppearance, setFirstAppearance] = useState('');
  const [sortOrder, setSortOrder] = useState('');

  const allTerms = useMemo(() => listTerms(db, novelId), [db, novelId, revision]);

  const categories = useMemo(() => {
    const set = new Set(allTerms.map((t) => t.category));
    return Array.from(set).sort();
  }, [allTerms]);

  const filtered = useMemo(
    () =>
      listTerms(db, novelId, {
        category: categoryFilter || undefined,
        search,
      }),
    [db, novelId, categoryFilter, search, revision]
  );

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!term.trim()) return;
    createTerm(db, {
      novelId,
      term,
      category,
      definition,
      aliases: aliasesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      firstAppearance,
      sortOrder: sortOrder ? Number(sortOrder) : null,
    });
    playSave();
    setShowCreate(false);
    setTerm('');
    setDefinition('');
    setAliasesText('');
    setFirstAppearance('');
    setSortOrder('');
    setRevision((r) => r + 1);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-[32px] font-semibold text-[var(--text-primary)] m-0 leading-tight">
            Terms & Encyclopedia
          </h1>
          <p className="text-[15px] text-[var(--text-secondary)] m-0 mt-1">
            In-world glossary, jargon, and ordered classifications (separate from Progression).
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
          New Term
        </Button>
      </div>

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
            placeholder="Search glossary terms, aliases, or definitions..."
            className="w-full h-9 pl-8 pr-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] text-[13px]"
          />
        </div>

        {categories.length > 0 && (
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
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No terms yet"
          description="Define in-world vocabulary, titles, or ordered artifact/monster grades."
          action={
            <Button variant="primary" onClick={() => setShowCreate(true)}>
              <Plus size={14} />
              Add First Term
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item, idx) => (
            <div
              key={item.id}
              style={{
                boxShadow: 'var(--shadow-card)',
                animationDelay: `${idx * 25}ms`,
              }}
              className="flex items-start justify-between gap-3 p-5 rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] studio-card-interactive animate-fade-up"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {item.sortOrder !== null && (
                    <span className="font-mono text-[12px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                      #{item.sortOrder}
                    </span>
                  )}
                  <h3 className="font-editorial text-[21px] font-semibold text-[var(--text-primary)] m-0">
                    {item.term}
                  </h3>
                  <Badge tone="cyan">{item.category}</Badge>
                  {item.aliases.length > 0 && (
                    <span className="text-[13px] text-[var(--text-muted)]">
                      aka {item.aliases.join(', ')}
                    </span>
                  )}
                </div>
                {item.definition && (
                  <p className="text-[14.5px] text-[var(--text-secondary)] m-0 leading-relaxed">
                    {item.definition}
                  </p>
                )}
                {item.firstAppearance && (
                  <p className="text-[12.5px] text-[var(--text-muted)] m-0">
                    First appearance: {item.firstAppearance}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  deleteTerm(db, item.id);
                  setRevision((r) => r + 1);
                }}
                className="text-[var(--text-muted)] hover:text-[var(--status-danger)] p-1.5 cursor-pointer"
                title="Delete term"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 backdrop-blur-[2px] p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-lg space-y-3"
          >
            <h2 className="font-editorial text-[22px] font-medium m-0">New Term</h2>
            <Input
              label="Term *"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="e.g. Spirit Stone, Saint-Grade"
              autoFocus
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Currency, Artifact Grade..."
              />
              <Input
                label="Classification Order (Optional)"
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                placeholder="1, 2, 3..."
              />
            </div>
            <Input
              label="Definition"
              value={definition}
              onChange={(e) => setDefinition(e.target.value)}
              placeholder="Clear explanation of the term..."
            />
            <Input
              label="Aliases (comma-separated)"
              value={aliasesText}
              onChange={(e) => setAliasesText(e.target.value)}
            />
            <Input
              label="First Appearance"
              value={firstAppearance}
              onChange={(e) => setFirstAppearance(e.target.value)}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save Term
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
