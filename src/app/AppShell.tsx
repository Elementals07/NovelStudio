import {
  ArrowLeftRight,
  BookMarked,
  BookOpen,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  FileText,
  GitFork,
  Globe,
  Layers,
  LayoutDashboard,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Settings,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '../design-system/primitives';
import { isSoundEnabled, playTap, setSoundEnabled } from '../utils/sound';

export type NavSectionId =
  | 'overview'
  | 'planning'
  | 'world'
  | 'characters'
  | 'progression'
  | 'relationships'
  | 'timeline'
  | 'foreshadowing'
  | 'terms'
  | 'documents'
  | 'settings';

interface NavItem {
  id: NavSectionId;
  label: string;
  icon: ReactNode;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'Story',
    items: [
      { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={15} strokeWidth={1.75} /> },
      { id: 'planning', label: 'Planning', icon: <Layers size={15} strokeWidth={1.75} /> },
      { id: 'timeline', label: 'Timeline', icon: <CalendarClock size={15} strokeWidth={1.75} /> },
      { id: 'foreshadowing', label: 'Foreshadowing', icon: <Sparkles size={15} strokeWidth={1.75} /> },
    ],
  },
  {
    title: 'World & Cast',
    items: [
      { id: 'characters', label: 'Characters', icon: <Users size={15} strokeWidth={1.75} /> },
      { id: 'world', label: 'World', icon: <Globe size={15} strokeWidth={1.75} /> },
      { id: 'progression', label: 'Progression', icon: <TrendingUp size={15} strokeWidth={1.75} /> },
      { id: 'relationships', label: 'Relationships', icon: <GitFork size={15} strokeWidth={1.75} /> },
    ],
  },
  {
    title: 'Reference',
    items: [
      { id: 'terms', label: 'Terms', icon: <BookMarked size={15} strokeWidth={1.75} /> },
      { id: 'documents', label: 'Documents', icon: <FileText size={15} strokeWidth={1.75} /> },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

interface AppShellProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  onSwitchNovel?: () => void;
  novelTitle: string;
  inspectorTitle?: string;
  inspectorContent?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  activeSection,
  onSelectSection,
  onSwitchNovel,
  novelTitle,
  inspectorTitle = 'Inspector',
  inspectorContent,
  children,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const current = document.documentElement.getAttribute('data-theme');
    return current === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('novelstudio-theme', theme);
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault();
        setSidebarOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key === ']') {
        e.preventDefault();
        setInspectorOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentNav = ALL_NAV_ITEMS.find((n) => n.id === activeSection);
  const headerTitle =
    activeSection === 'settings' ? 'Novel Settings' : (currentNav?.label ?? 'Workspace');

  function handleNavClick(id: NavSectionId) {
    playTap();
    onSelectSection(id);
  }

  function toggleSound() {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) playTap();
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Left Studio Rail */}
      {sidebarOpen && (
        <aside
          aria-label="Primary navigation"
          className="w-[236px] shrink-0 flex flex-col border-r border-[var(--border-default)] bg-[var(--bg-subtle)] select-none"
        >
          <div className="h-12 px-3.5 flex items-center justify-between border-b border-[var(--border-default)]">
            <button
              type="button"
              onClick={() => {
                playTap();
                onSwitchNovel?.();
              }}
              title="Back to Bookshelf"
              className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
            >
              <span className="w-6 h-6 rounded-[6px] bg-[var(--accent-subtle)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                <BookOpen size={13} strokeWidth={2} />
              </span>
              <span className="font-editorial font-medium text-[15.5px] truncate group-hover:text-[var(--accent-primary)] transition-colors">
                {novelTitle}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar (Ctrl+\)"
              className="p-1 rounded-[6px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <ChevronLeft size={14} />
            </button>
          </div>

          <div className="px-3 pt-3 pb-1">
            <button
              type="button"
              className="w-full h-8 px-2.5 flex items-center justify-between rounded-[6px] border border-[var(--border-default)] bg-[var(--bg-surface)] text-[12px] text-[var(--text-muted)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Search size={13} />
                Quick find...
              </span>
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border-default)]">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="space-y-0.5">
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
                  {group.title}
                </div>
                {group.items.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`w-full h-8 px-2.5 flex items-center gap-2.5 rounded-[6px] text-[13px] cursor-pointer transition-all duration-150 ${
                        isActive
                          ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] font-medium shadow-xs border border-[var(--border-default)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] border border-transparent'
                      }`}
                    >
                      <span className="shrink-0 opacity-85">{item.icon}</span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="p-2.5 border-t border-[var(--border-default)] flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={() => {
                playTap();
                onSwitchNovel?.();
              }}
              title="Switch Novel"
              className="h-7 px-2 flex items-center gap-1.5 rounded-[6px] text-[12px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ArrowLeftRight size={13} />
              <span>Bookshelf</span>
            </button>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={toggleSound}
                aria-label="Toggle studio sound"
                title={soundOn ? 'Mute studio sounds' : 'Enable subtle studio sounds'}
                className="h-7 w-7 flex items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('settings')}
                aria-label="Novel Settings"
                title="Novel Settings"
                className={`h-7 w-7 flex items-center justify-center rounded-[6px] cursor-pointer ${
                  activeSection === 'settings'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] border border-[var(--border-default)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Settings size={14} />
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setTheme((t) => (t === 'light' ? 'dark' : 'light'));
                }}
                aria-label="Toggle color theme"
                title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
                className="h-7 w-7 flex items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Main Content Canvas */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-12 px-7 flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-frosted)] backdrop-blur-md shrink-0 sticky top-0 z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Expand sidebar"
                title="Expand sidebar (Ctrl+\)"
                className="p-1.5 rounded-[6px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <ChevronRight size={15} />
              </button>
            )}
            <span className="text-[12px] text-[var(--text-muted)] hidden sm:inline truncate">
              {novelTitle}
            </span>
            <span className="text-[12px] text-[var(--text-muted)] hidden sm:inline">/</span>
            <h1 className="font-editorial text-[19px] font-medium text-[var(--text-primary)] m-0">
              {headerTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-success)]" />
              Saved locally
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                playTap();
                setInspectorOpen((prev) => !prev);
              }}
              aria-label="Toggle inspector"
              title="Toggle inspector (Ctrl+])"
            >
              {inspectorOpen ? (
                <PanelRightClose size={15} />
              ) : (
                <PanelRightOpen size={15} />
              )}
              <span className="hidden sm:inline">Inspector</span>
            </Button>
          </div>
        </header>

        <main key={activeSection} className="flex-1 overflow-y-auto px-7 py-7 animate-fade-up">
          {children}
        </main>
      </div>

      {/* Right Contextual Inspector Drawer */}
      {inspectorOpen && (
        <aside
          aria-label="Contextual inspector"
          className="w-[360px] shrink-0 flex flex-col border-l border-[var(--border-default)] bg-[var(--bg-surface)] animate-drawer-in"
        >
          <div className="h-12 px-4 flex items-center justify-between border-b border-[var(--border-default)]">
            <span className="text-[13px] font-semibold text-[var(--text-primary)]">
              {inspectorTitle}
            </span>
            <button
              type="button"
              onClick={() => setInspectorOpen(false)}
              aria-label="Close inspector"
              className="p-1 rounded-[6px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <PanelRightClose size={14} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            {inspectorContent ?? (
              <p className="text-[12.5px] text-[var(--text-muted)] m-0">
                Select an entity, rank, relationship, or document to inspect its details
                and backlinks.
              </p>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
