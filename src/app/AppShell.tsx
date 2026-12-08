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
import { getCoverPalette } from '../design-system/palettes';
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
  accent: string;
  icon: ReactNode;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'Story',
    items: [
      { id: 'overview', label: 'Overview', accent: 'var(--accent-primary)', icon: <LayoutDashboard size={15} strokeWidth={2} /> },
      { id: 'planning', label: 'Planning', accent: 'var(--mod-planning)', icon: <Layers size={15} strokeWidth={2} /> },
      { id: 'timeline', label: 'Timeline', accent: 'var(--mod-timeline)', icon: <CalendarClock size={15} strokeWidth={2} /> },
      { id: 'foreshadowing', label: 'Foreshadowing', accent: 'var(--mod-foreshadowing)', icon: <Sparkles size={15} strokeWidth={2} /> },
    ],
  },
  {
    title: 'World & Cast',
    items: [
      { id: 'characters', label: 'Characters', accent: 'var(--mod-characters)', icon: <Users size={15} strokeWidth={2} /> },
      { id: 'world', label: 'World', accent: 'var(--mod-world)', icon: <Globe size={15} strokeWidth={2} /> },
      { id: 'progression', label: 'Progression', accent: 'var(--mod-progression)', icon: <TrendingUp size={15} strokeWidth={2} /> },
      { id: 'relationships', label: 'Relationships', accent: 'var(--mod-relationships)', icon: <GitFork size={15} strokeWidth={2} /> },
    ],
  },
  {
    title: 'Reference',
    items: [
      { id: 'terms', label: 'Terms', accent: 'var(--mod-terms)', icon: <BookMarked size={15} strokeWidth={2} /> },
      { id: 'documents', label: 'Documents', accent: 'var(--mod-documents)', icon: <FileText size={15} strokeWidth={2} /> },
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
  novelCoverTheme,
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
  const headerAccent = currentNav?.accent ?? 'var(--accent-primary)';
  const coverPalette = getCoverPalette(novelCoverTheme, 0);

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
          className="w-[244px] shrink-0 flex flex-col border-r border-[var(--border-default)] bg-[var(--bg-surface)] select-none"
        >
          <div className="h-14 px-3.5 flex items-center justify-between border-b border-[var(--border-default)]">
            <button
              type="button"
              onClick={() => {
                playTap();
                onSwitchNovel?.();
              }}
              title="Back to Bookshelf"
              className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
            >
              <span
                style={{ background: coverPalette.gradient }}
                className="w-7 h-7 rounded-[9px] text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform"
              >
                <BookOpen size={14} strokeWidth={2.2} />
              </span>
              <span className="font-editorial font-semibold text-[16px] truncate group-hover:text-[var(--accent-primary)] transition-colors">
                {novelTitle}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar (Ctrl+\)"
              className="p-1.5 rounded-[8px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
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
              className="w-full h-9 px-3 flex items-center justify-between rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[12px] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Search size={13} />
                Quick find...
              </span>
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded-[5px] bg-[var(--bg-surface)] border border-[var(--border-default)]">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="space-y-1">
                <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  {group.title}
                </div>
                {group.items.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`group w-full h-9 px-2.5 flex items-center gap-2.5 rounded-[10px] text-[13px] cursor-pointer transition-all duration-150 ${
                        isActive
                          ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)] font-semibold shadow-2xs border border-[var(--border-strong)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/70 hover:text-[var(--text-primary)] border border-transparent'
                      }`}
                    >
                      <span
                        style={{
                          color: item.accent,
                          backgroundColor: isActive ? 'var(--bg-surface)' : 'transparent',
                        }}
                        className="w-6 h-6 rounded-[7px] flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                      >
                        {item.icon}
                      </span>
                      <span className="truncate flex-1 text-left">{item.label}</span>
                      {isActive && (
                        <span
                          style={{ backgroundColor: item.accent }}
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                        />
                      )}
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
              className="h-8 px-2.5 flex items-center gap-1.5 rounded-[8px] text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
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
                    ? 'bg-[var(--bg-subtle)] text-[var(--accent-primary)] border border-[var(--border-strong)]'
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
        <header className="h-14 px-7 flex items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-frosted)] backdrop-blur-md shrink-0 sticky top-0 z-10">
          <div className="flex items-center gap-2.5 min-w-0">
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
            <span className="text-[12px] font-medium text-[var(--text-muted)] hidden sm:inline truncate">
              {novelTitle}
            </span>
            <span className="text-[12px] text-[var(--text-muted)] hidden sm:inline">/</span>
            <span
              style={{ backgroundColor: headerAccent }}
              className="w-2 h-2 rounded-full shrink-0"
            />
            <h1 className="font-editorial text-[20px] font-semibold text-[var(--text-primary)] m-0">
              {headerTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] text-[11px] font-medium text-[var(--text-secondary)]">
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
          <div className="h-14 px-4 flex items-center justify-between border-b border-[var(--border-default)]">
            <span className="text-[13px] font-semibold text-[var(--text-primary)]">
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
