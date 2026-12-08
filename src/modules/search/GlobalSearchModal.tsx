import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Database } from 'sql.js';
import type { NavSectionId } from '../../app/AppShell';
import { globalSearch } from '../../db/repositories/documentRepo';
import { Badge } from '../../design-system/primitives';
import type { GlobalSearchResult } from '../../models/document';

interface GlobalSearchModalProps {
  db: Database;
  activeNovelId: string;
  onClose: () => void;
  onNavigateResult: (result: GlobalSearchResult) => void;
}

export function GlobalSearchModal({
  db,
  activeNovelId,
  onClose,
  onNavigateResult,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [crossNovel, setCrossNovel] = useState(false);

  const results = useMemo(
    () =>
      globalSearch(db, query, {
        novelId: crossNovel ? undefined : activeNovelId,
      }),
    [db, query, crossNovel, activeNovelId]
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-black/30 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-[16px] border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--border-default)]">
          <Search size={16} className="text-[var(--text-muted)] shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search characters, world, documents, arcs, events, terms..."
            autoFocus
            className="flex-1 bg-transparent border-none outline-none text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          <label className="inline-flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)] cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={crossNovel}
              onChange={(e) => setCrossNovel(e.target.checked)}
            />
            All Novels
          </label>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto divide-y divide-[var(--border-default)]">
          {!query.trim() ? (
            <div className="p-6 text-center text-[13px] text-[var(--text-muted)]">
              Type to search across your entire novel{crossNovel ? 's' : ''}...
            </div>
          ) : results.length === 0 ? (
            <div className="p-6 text-center text-[13px] text-[var(--text-muted)]">
              No matches found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((res) => (
              <button
                key={`${res.kind}-${res.id}`}
                type="button"
                onClick={() => {
                  onNavigateResult(res);
                  onClose();
                }}
                className="w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-[13.5px] font-medium text-[var(--text-primary)] truncate">
                    {res.title}
                  </div>
                  <div className="text-[12px] text-[var(--text-secondary)] truncate">
                    {res.subtitle}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {crossNovel && (
                    <Badge tone="neutral">{res.novelTitle}</Badge>
                  )}
                  <Badge tone="accent">{res.kind}</Badge>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export type { NavSectionId };
