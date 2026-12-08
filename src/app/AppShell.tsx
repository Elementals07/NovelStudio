import {
  BookMarked,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Feather,
  FileText,
  GitFork,
  Globe,
  Layers,
  LayoutDashboard,
  Library,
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
    title: 'STUDIO',
    items: [
      { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={16} strokeWidth={1.9} /> },
    ],
  },
  {
    title: 'WORLDBUILDING',
    items: [
      { id: 'characters', label: 'Characters', icon: <Users size={16} strokeWidth={1.9} /> },
      { id: 'world', label: 'World & Lore', icon: <Globe size={16} strokeWidth={1.9} /> },
      { id: 'timeline', label: 'Timeline', icon: <CalendarClock size={16} strokeWidth={1.9} /> },
      { id: 'planning', label: 'Story Arcs', icon: <Layers size={16} strokeWidth={1.9} /> },
      { id: 'relationships', label: 'Relationships', icon: <GitFork size={16} strokeWidth={1.9} /> },
      { id: 'progression', label: 'Progression', icon: <TrendingUp size={16} strokeWidth={1.9} /> },
      { id: 'foreshadowing', label: 'Foreshadowing', icon: <Sparkles size={16} strokeWidth={1.9} /> },
    ],
  },
  {
    title: 'RESOURCES',
    items: [
      { id: 'documents', label: 'Documents', icon: <FileText size={16} strokeWidth={1.9} /> },
      { id: 'terms', label: 'Terms', icon: <BookMarked size={16} strokeWidth={1.9} /> },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

interface AppShellProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  onSwitchNovel?: () => void;
  onOpenSearch?: () => void;
  novelTitle: string;
  novelCoverTheme?: string;
  inspectorTitle?: string;
  inspectorContent?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  activeSection,
  onSelectSection,
  onSwitchNovel,
  onOpenSearch,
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
      {/* Compact Vertical Sidebar matching Reference */}
      {sidebarOpen && (
        <aside
          aria-label="Primary navigation"
          className="w-[240px] shrink-0 flex flex-col border-r border-[var(--border-default)] bg-[var(--bg-surface)] select-none"
        >
          {/* NovelStudio Brand Header */}
          <div className="px-4 pt-4 pb-3 flex items-start justify-between border-b border-[var(--border-default)]">
            <button
              type="button"
              onClick={() => {
                playTap();
                onSwitchNovel?.();
              }}
              title="Back to Bookshelf"
              className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
            >
              <span className="w-8 h-8 rounded-[9px] bg-[var(--accent-subtle)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                <Feather size={16} strokeWidth={2.1} />
              </span>
              <div className="min-w-0">
                <div className="font-editorial font-semibold text-[18px] leading-tight text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                  NovelStudio
                </div>
                <div className="text-[11px] text-[var(--text-muted)] truncate">
                  Your World. Your Stories.
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar (Ctrl+\)"
              className="p-1 rounded-[7px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
            >
              <ChevronLeft size={14} />
            </button>
          </div>

          <div className="px-3 pt-3 pb-1">
            <button
              type="button"
              onClick={() => {
                playTap();
                onOpenSearch?.();
              }}
              className="w-full h-9 px-3 flex items-center justify-between rounded-[9px] border border-[var(--border-default)] bg-[var(--bg-canvas)] text-[12.5px] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Search size={13} />
                Quick find...
              </span>
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-default)]">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-2.5 space-y-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="space-y-0.5">
                <div className="px-2.5 pb-1 text-[10.5px] font-bold uppercase tracking-[0.09em] text-[var(--text-muted)]">
                  {group.title}
                </div>
                {group.title === 'STUDIO' && (
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onSwitchNovel?.();
                    }}
                    className="w-full h-9 px-2.5 flex items-center gap-2.5 rounded-[9px] text-[13.5px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                  >
                    <Library size={16} strokeWidth={1.9} className="shrink-0 opacity-80" />
                    <span className="truncate">Bookshelf</span>
                  </button>
                )}
                {group.items.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`w-full h-9 px-2.5 flex items-center gap-2.5 rounded-[9px] text-[13.5px] cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                        isActive
                          ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] font-semibold'
                          : 'text-[var(--text-secondary)] font-medium hover:bg-[var(--bg-subtle)]/70 hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="shrink-0">{item.icon}</span>
                      <span className="truncate flex-1 text-left">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="p-3 border-t border-[var(--border-default)] flex items-center justify-between gap-1">
            <span className="text-[11.5px] text-[var(--text-muted)] truncate px-1">
              {novelTitle}
            </span>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={toggleSound}
                aria-label="Toggle studio sound"
                title={soundOn ? 'Mute studio sounds' : 'Enable subtle studio sounds'}
                className="h-8 w-8 flex items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
              >
                {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('settings')}
                aria-label="Novel Settings"
                title="Novel Settings"
                className={`h-8 w-8 flex items-center justify-center rounded-[8px] cursor-pointer transition-colors ${
                  activeSection === 'settings'
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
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
                className="h-8 w-8 flex items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
              >
                {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Main Content Canvas */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-13 px-6 flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-frosted)] backdrop-blur-md shrink-0 sticky top-0 z-10">
          <div className="flex items-center gap-2 min-w-0">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Expand sidebar"
                title="Expand sidebar (Ctrl+\)"
                className="p-1.5 rounded-[8px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <ChevronRight size={15} />
              </button>
            )}
            <button
              type="button"
              onClick={() => onSwitchNovel?.()}
              className="text-[12.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hidden sm:inline truncate cursor-pointer"
            >
              Bookshelf
            </button>
            <span className="text-[12px] text-[var(--text-muted)] hidden sm:inline">/</span>
            <span className="text-[12.5px] font-medium text-[var(--text-muted)] hidden sm:inline truncate">
              {novelTitle}
            </span>
            <span className="text-[12px] text-[var(--text-muted)] hidden sm:inline">/</span>
            <h1 className="font-editorial text-[19px] font-semibold text-[var(--text-primary)] m-0">
              {headerTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] text-[11.5px] font-medium text-[var(--text-secondary)]">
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

        <main key={activeSection} className="flex-1 overflow-y-auto px-6 md:px-8 py-6 animate-fade-up">
          {children}
        </main>
      </div>

      {/* Right Contextual Inspector Drawer */}
      {inspectorOpen && (
        <aside
          aria-label="Contextual inspector"
          className="w-[360px] shrink-0 flex flex-col border-l border-[var(--border-default)] bg-[var(--bg-surface)] animate-drawer-in"
        >
          <div className="h-13 px-4 flex items-center justify-between border-b border-[var(--border-default)]">
            <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              {inspectorTitle}
            </span>
            <button
              type="button"
              onClick={() => setInspectorOpen(false)}
              aria-label="Close inspector"
              className="p-1.5 rounded-[8px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <PanelRightClose size={14} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            {inspectorContent ?? (
              <p className="text-[13px] text-[var(--text-muted)] m-0">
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
