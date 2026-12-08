import { useCallback, useEffect, useState } from 'react';
import type { Database } from 'sql.js';
import { AppShell, type NavSectionId } from './app/AppShell';
import { initDatabase } from './db/database';
import { getNovelById, listNovels } from './db/repositories/novelRepo';
import type { Novel } from './models/novel';
import { OverviewPage } from './modules/overview/OverviewPage';
import { CharactersPage } from './modules/characters/CharactersPage';
import { DocumentsPage } from './modules/documents/DocumentsPage';
import { ForeshadowingPage } from './modules/foreshadowing/ForeshadowingPage';
import { PlanningPage } from './modules/planning/PlanningPage';
import { ProgressionPage } from './modules/progression/ProgressionPage';
import { RelationshipsPage } from './modules/relationships/RelationshipsPage';
import { GlobalSearchModal } from './modules/search/GlobalSearchModal';
import { SettingsPage } from './modules/settings/SettingsPage';
import { TermsPage } from './modules/terms/TermsPage';
import { TimelinePage } from './modules/timeline/TimelinePage';
import { WorldPage } from './modules/world/WorldPage';
import { WorkspacePage } from './modules/workspace/WorkspacePage';

const ACTIVE_NOVEL_STORAGE_KEY = 'novelstudio-active-novel-id';

export function App() {
  const [db, setDb] = useState<Database | null>(null);
  const [dbError, setDbError] = useState('');
  const [novels, setNovels] = useState<Novel[]>([]);
  const [activeNovelId, setActiveNovelId] = useState<string | null>(() =>
    localStorage.getItem(ACTIVE_NOVEL_STORAGE_KEY)
  );
  const [activeSection, setActiveSection] = useState<NavSectionId>('overview');
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const refreshNovels = useCallback((database: Database) => {
    const all = listNovels(database);
    setNovels(all);
  }, []);

  useEffect(() => {
    let active = true;
    initDatabase()
      .then((database) => {
        if (!active) return;
        setDb(database);
        const all = listNovels(database);
        setNovels(all);

        const storedId = localStorage.getItem(ACTIVE_NOVEL_STORAGE_KEY);
        if (storedId && !getNovelById(database, storedId)) {
          localStorage.removeItem(ACTIVE_NOVEL_STORAGE_KEY);
          setActiveNovelId(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setDbError(err instanceof Error ? err.message : String(err));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  function handleSelectNovel(novelId: string) {
    localStorage.setItem(ACTIVE_NOVEL_STORAGE_KEY, novelId);
    setActiveNovelId(novelId);
    setActiveSection('overview');
  }

  function handleSwitchNovel() {
    localStorage.removeItem(ACTIVE_NOVEL_STORAGE_KEY);
    setActiveNovelId(null);
  }

  if (dbError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-canvas)] text-[var(--status-danger)]">
        Database initialization failed: {dbError}
      </div>
    );
  }

  if (!db) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-canvas)] text-[var(--text-secondary)]">
        Initializing local SQLite workspace...
      </div>
    );
  }

  const activeNovel = activeNovelId
    ? novels.find((n) => n.id === activeNovelId) ?? null
    : null;

  if (!activeNovel) {
    return (
      <WorkspacePage
        db={db}
        novels={novels}
        onSelectNovel={handleSelectNovel}
        onNovelsChanged={() => refreshNovels(db)}
      />
    );
  }

  return (
    <AppShell
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      onSwitchNovel={handleSwitchNovel}
      onOpenSearch={() => setSearchOpen(true)}
      novelTitle={activeNovel.title}
      novelCoverTheme={activeNovel.customMetadata.coverTheme}
    >
      {activeSection === 'overview' && (
        <OverviewPage
          db={db}
          novel={activeNovel}
          onNovelUpdated={() => refreshNovels(db)}
          onNavigate={setActiveSection}
        />
      )}

      {activeSection === 'settings' && (
        <SettingsPage
          key={activeNovel.id}
          db={db}
          novel={activeNovel}
          onNovelUpdated={() => refreshNovels(db)}
          onNovelDeleted={() => {
            refreshNovels(db);
            handleSwitchNovel();
          }}
        />
      )}

      {activeSection === 'world' && (
        <WorldPage key={activeNovel.id} db={db} novelId={activeNovel.id} />
      )}

      {activeSection === 'characters' && (
        <CharactersPage key={activeNovel.id} db={db} novelId={activeNovel.id} />
      )}

      {activeSection === 'progression' && (
        <ProgressionPage key={activeNovel.id} db={db} novelId={activeNovel.id} />
      )}

      {activeSection === 'relationships' && (
        <RelationshipsPage key={activeNovel.id} db={db} novelId={activeNovel.id} />
      )}

      {activeSection === 'planning' && (
        <PlanningPage key={activeNovel.id} db={db} novelId={activeNovel.id} />
      )}

      {activeSection === 'timeline' && (
        <TimelinePage key={activeNovel.id} db={db} novelId={activeNovel.id} />
      )}

      {activeSection === 'foreshadowing' && (
        <ForeshadowingPage key={activeNovel.id} db={db} novelId={activeNovel.id} />
      )}

      {activeSection === 'terms' && (
        <TermsPage key={activeNovel.id} db={db} novelId={activeNovel.id} />
      )}

      {activeSection === 'documents' && (
        <DocumentsPage key={activeNovel.id} db={db} novelId={activeNovel.id} />
      )}

      {searchOpen && (
        <GlobalSearchModal
          db={db}
          activeNovelId={activeNovel.id}
          onClose={() => setSearchOpen(false)}
          onNavigateResult={(res) => {
            if (res.novelId !== activeNovel.id) {
              localStorage.setItem(ACTIVE_NOVEL_STORAGE_KEY, res.novelId);
              setActiveNovelId(res.novelId);
            }
            setActiveSection(res.section);
          }}
        />
      )}
    </AppShell>
  );
}

export default App;
