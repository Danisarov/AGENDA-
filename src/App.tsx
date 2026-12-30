import React, { useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  LayoutGrid,
  LayoutTemplate,
  Lock,
  LogOut,
  Menu,
  Moon,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { CanvasPageView } from './components/CanvasPageView';
import { CloudSyncBadge } from './components/CloudSyncBadge';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeBoardView } from './components/HomeBoardView';
import { MonthlyPlannerView } from './components/MonthlyPlannerView';
import { NotebookIcon } from './components/NotebookIcon';
import { NotebookSettingsModal } from './components/NotebookSettingsModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { RemindersView } from './components/RemindersView';
import { SearchFilterView } from './components/SearchFilterView';
import { SettingsModal, SettingsTab } from './components/SettingsModal';
import { TemplatesView } from './components/TemplatesView';
import { VelaLogo } from './components/VelaLogo';
import { WeeklyPlannerView } from './components/WeeklyPlannerView';
import { WelcomeScreen } from './components/WelcomeScreen';
import { AgendaProvider, useAgenda } from './context/AgendaContext';
import { DesignProvider } from './context/DesignContext';
import { SecurityProvider, useSecurity } from './context/SecurityContext';
import { todayKey } from './lib/dateUtils';
import { ActiveView, Folder, PaperTemplate, parseFolderStyle } from './types';

const AgendaWorkspace: React.FC = () => {
  const {
    user,
    authReady,
    dataLoading,
    folders,
    pages,
    reminders,
    theme,
    toggleTheme,
    logout,
    createFolder,
    updateFolder,
    deleteFolder,
    ensurePage,
    createNotePage,
  } = useAgenda();
  const { isPageLockedSetting, userPrefs } = useSecurity();

  const [view, setView] = useState<ActiveView>('board');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey());
  const [activeDailyPageId, setActiveDailyPageId] = useState<string | null>(null);
  const [activeNotePageId, setActiveNotePageId] = useState<string>('note-bienvenida');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab | null>(null);

  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    'folder-laboral': true,
    'folder-personal': true,
    'folder-proyectos': true,
    'folder-bienestar': true,
  });

  const [notebookModal, setNotebookModal] = useState<{
    mode: 'create' | 'edit';
    folder?: Folder;
  } | null>(null);

  const pendingRemindersCount = useMemo(() => {
    const t = todayKey();
    return reminders.filter((r) => !r.completed && r.dueDate <= t).length;
  }, [reminders]);

  const notePages = useMemo(
    () => pages.filter((p) => p.kind === 'note' && p.id !== 'home-corkboard'),
    [pages]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--surface-canvas)]">
        <VelaLogo size="lg" />
      </div>
    );
  }

  if (!user) {
    return <WelcomeScreen />;
  }

  const openDaily = (dateKey: string) => {
    setSelectedDateKey(dateKey);
    setActiveDailyPageId(`day-${dateKey}`);
    setView('daily');
    setSidebarOpen(false);
  };

  const openNote = (pageId: string) => {
    setActiveNotePageId(pageId);
    setView('notebook');
    setSidebarOpen(false);
  };

  const handleCreateNoteInFolder = async (folderId: string) => {
    const folder = folders.find((f) => f.id === folderId);
    const style = parseFolderStyle(folder?.styleJson);
    const created = await createNotePage('Nueva página', folderId, style.template || 'ruled');
    if (created) {
      setExpandedFolders((prev) => ({ ...prev, [folderId]: true }));
      openNote(created.id);
    }
  };

  const handleUseTemplate = async (template: PaperTemplate, title: string) => {
    const targetFolder = folders[0]?.id || 'folder-personal';
    const created = await createNotePage(title, targetFolder, template);
    if (created) openNote(created.id);
  };

  const navItems: { id: ActiveView; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'board', label: 'Pizarra', icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'daily', label: 'Hoy', icon: <NotebookPen className="w-4 h-4" /> },
    { id: 'weekly', label: 'Semana', icon: <CalendarDays className="w-4 h-4" /> },
    { id: 'monthly', label: 'Mes', icon: <Calendar className="w-4 h-4" /> },
    {
      id: 'reminders',
      label: 'Recordatorios',
      icon: <Bell className="w-4 h-4" />,
      badge: pendingRemindersCount,
    },
    { id: 'search', label: 'Buscar', icon: <Search className="w-4 h-4" /> },
    { id: 'templates', label: 'Plantillas', icon: <LayoutTemplate className="w-4 h-4" /> },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[var(--surface-sidebar)] border-r border-[var(--border-hairline)]">
      {/* Brand header + collapse button */}
      <div className="px-4 pt-5 pb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            setView('board');
            setSidebarOpen(false);
          }}
          className="cursor-pointer focus:outline-none"
          aria-label="Ir a Pizarra de Vela Studio"
        >
          <VelaLogo size="md" />
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSidebarCollapsed(true)}
            title="Contraer panel lateral"
            aria-label="Contraer panel lateral"
            className="hidden lg:inline-flex p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Primary planner links */}
      <nav className="px-2.5 space-y-0.5">
        {navItems.map((item) => {
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setView(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className={`text-[11px] tabular-nums font-semibold ${active ? 'text-white' : 'text-[var(--accent)]'}`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Notebooks (Cuadernos) Tree */}
      <div className="mt-5 px-2.5 flex-1 overflow-y-auto space-y-2">
        <div className="px-2 flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-[var(--text-muted)]">
            Cuadernos
          </span>
          <button
            type="button"
            onClick={() => setNotebookModal({ mode: 'create' })}
            title="Crear cuaderno"
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold text-[var(--accent)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Crear</span>
          </button>
        </div>

        <div className="space-y-1 pb-4">
          {folders.map((folder) => {
            const folderPages = notePages.filter((p) => p.folderId === folder.id);
            const expanded = expandedFolders[folder.id] ?? false;
            const style = parseFolderStyle(folder.styleJson);

            return (
              <div key={folder.id}>
                <div className="flex items-center justify-between group px-2 py-1.5 rounded-lg hover:bg-[var(--surface-subtle)]">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedFolders((prev) => ({ ...prev, [folder.id]: !expanded }))
                    }
                    className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    {expanded ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                    )}
                    <NotebookIcon
                      iconId={style.icon}
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: folder.color }}
                    />
                    <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {folder.name}
                    </span>
                  </button>
                  <div className="flex items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => handleCreateNoteInFolder(folder.id)}
                      title="Nueva página"
                      className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotebookModal({ mode: 'edit', folder })}
                      title="Personalizar cuaderno"
                      className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="pl-6 pr-1 space-y-0.5 mt-0.5">
                    {folderPages.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => handleCreateNoteInFolder(folder.id)}
                        className="w-full text-left px-2 py-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
                      >
                        + Primera página
                      </button>
                    ) : (
                      folderPages.map((p) => {
                        const isActive = view === 'notebook' && activeNotePageId === p.id;
                        const locked = isPageLockedSetting(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => openNote(p.id)}
                            className={`w-full flex items-center justify-between gap-1.5 text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <span className="truncate">{p.title}</span>
                            {locked && <Lock className="w-3 h-3 text-[var(--accent)] shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom utilities */}
      <div className="p-3 border-t border-[var(--border-hairline)] space-y-2">
        <CloudSyncBadge
          onClick={() => {
            setSettingsTab('account');
            setSidebarOpen(false);
          }}
        />

        <button
          type="button"
          onClick={() => {
            setSettingsTab('design');
            setSidebarOpen(false);
          }}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>Configuración</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSettingsTab('tutorial');
            setSidebarOpen(false);
          }}
          className="w-full inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border border-[var(--border-hairline)]/80 bg-[var(--surface-panel)]/70 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
        >
          <HelpCircle className="w-3 h-3" />
          <span>Tutorial</span>
        </button>

        <PWAInstallButton />

        <div className="flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}</span>
          </button>
          <button
            type="button"
            onClick={logout}
            title="Cerrar sesión"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[#A85858] cursor-pointer"
            aria-label="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
          <button
            type="button"
            onClick={() => {
              setSettingsTab('account');
              setSidebarOpen(false);
            }}
            className="min-w-0 truncate text-left text-[11px] text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
          >
            {userPrefs.alias || user.displayName || user.email}
          </button>
          <button
            type="button"
            onClick={() => {
              setSettingsTab('about');
              setSidebarOpen(false);
            }}
            title="Acerca de Vela"
            className="shrink-0 text-[9.5px] leading-none text-[var(--text-muted)] opacity-55 hover:opacity-100 hover:text-[var(--accent)] transition-opacity cursor-pointer"
          >
            Daniela Roa V. · Dic 2026
          </button>
        </div>
      </div>
    </div>
  );

  const toggleFullscreen = () => setIsFullscreen((v) => !v);

  const activeNotePage = notePages.find((p) => p.id === activeNotePageId);
  const siblingNotePages = activeNotePage
    ? notePages.filter((p) => p.folderId === activeNotePage.folderId)
    : notePages;
  const activeNoteIdx = siblingNotePages.findIndex((p) => p.id === activeNotePageId);
  const prevNotePage = activeNoteIdx > 0 ? siblingNotePages[activeNoteIdx - 1] : undefined;
  const nextNotePage =
    activeNoteIdx >= 0 && activeNoteIdx < siblingNotePages.length - 1
      ? siblingNotePages[activeNoteIdx + 1]
      : undefined;

  const dailySheetsForDate = pages
    .filter((p) => p.kind === 'daily' && p.dateKey === selectedDateKey)
    .sort((a, b) => a.id.localeCompare(b.id));
  const dailySheetIds = [
    `day-${selectedDateKey}`,
    ...dailySheetsForDate
      .map((p) => p.id)
      .filter((id) => id !== `day-${selectedDateKey}`),
  ];
  const currentDailyId =
    activeDailyPageId && dailySheetIds.includes(activeDailyPageId)
      ? activeDailyPageId
      : dailySheetIds[0];
  const dailyIdx = dailySheetIds.indexOf(currentDailyId);
  const prevDailySheetId = dailyIdx > 0 ? dailySheetIds[dailyIdx - 1] : undefined;
  const nextDailySheetId =
    dailyIdx >= 0 && dailyIdx < dailySheetIds.length - 1 ? dailySheetIds[dailyIdx + 1] : undefined;

  const handleAddDailyContinuation = async () => {
    const nextNum = dailySheetIds.length + 1;
    const newId = `day-${selectedDateKey}-p${nextNum}`;
    const created = await ensurePage({
      id: newId,
      title: `Hoja ${nextNum} · ${selectedDateKey}`,
      kind: 'daily',
      dateKey: selectedDateKey,
      template: 'ruled',
    });
    setActiveDailyPageId(created?.id || newId);
  };

  const isViewportLocked =
    view === 'daily' || view === 'notebook' || view === 'weekly' || view === 'monthly';

  return (
    <div
      className={`relative w-full overflow-x-hidden flex text-[var(--text-primary)] ${
        isViewportLocked ? 'h-[100dvh] overflow-hidden overscroll-none' : 'min-h-screen'
      }`}
    >
      {/* Collapsible Desktop / iPad Landscape Sidebar */}
      {!isFullscreen && !sidebarCollapsed && (
        <aside className="print-hide hidden lg:block w-[248px] xl:w-[260px] shrink-0 h-[100dvh] sticky top-0 z-20">
          {sidebarContent}
        </aside>
      )}

      {/* Mobile / Portrait iPad Drawer */}
      {sidebarOpen && !isFullscreen && (
        <div
          className="print-hide fixed inset-0 z-50 lg:hidden flex bg-black/50 backdrop-blur-xs"
          onClick={() => setSidebarOpen(false)}
        >
          <div className="w-[272px] max-w-[85vw] h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`relative z-10 flex-1 min-w-0 flex flex-col ${
          isViewportLocked ? 'h-[100dvh] overflow-hidden min-h-0' : 'min-h-screen'
        }`}
      >
        {/* Compact mobile / portrait iPad top bar */}
        {!isFullscreen && (
          <header className="print-hide lg:hidden sticky top-0 z-30 h-12 px-3 sm:px-4 flex items-center justify-between glass-surface border-b border-[var(--border-hairline)] shrink-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="p-2 -ml-1 rounded-lg text-[var(--text-primary)] cursor-pointer"
              aria-label="Abrir cuadernos y menú"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setView('board')}
              className="cursor-pointer"
              aria-label="Vela Studio"
            >
              <VelaLogo size="sm" />
            </button>
            <div className="flex items-center gap-1 -mr-1">
              <CloudSyncBadge compact onClick={() => setSettingsTab('account')} />
              <button
                type="button"
                onClick={() => setSettingsTab('design')}
                className="p-2 rounded-lg text-[var(--accent)] cursor-pointer"
                aria-label="Configuración"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-lg text-[var(--text-secondary)] cursor-pointer"
                aria-label="Cambiar tema"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </header>
        )}

        {/* Expand sidebar pill button when collapsed on desktop */}
        {!isFullscreen && sidebarCollapsed && (
          <div className="print-hide hidden lg:flex items-center gap-2 px-3 pt-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              title="Mostrar panel lateral"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4" />
              <span>Menú</span>
            </button>
            <button
              type="button"
              onClick={() => setSettingsTab('design')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Configuración</span>
            </button>
            <div className="w-44">
              <CloudSyncBadge onClick={() => setSettingsTab('account')} />
            </div>
          </div>
        )}

        <main
          className={`flex-1 w-full min-w-0 flex flex-col min-h-0 ${
            isFullscreen
              ? 'p-1.5 sm:p-2 lg:p-2.5 h-[100dvh] overflow-hidden'
              : isViewportLocked
              ? 'p-2 sm:p-2.5 lg:p-3.5 pb-16 lg:pb-3 overflow-hidden'
              : 'p-2.5 sm:p-4 lg:p-5 pb-20 lg:pb-5'
          }`}
        >
          {dataLoading && pages.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-sm text-[var(--text-muted)]">Cargando tu escritorio...</p>
            </div>
          ) : view === 'board' ? (
            <HomeBoardView
              onOpenDaily={openDaily}
              onOpenWeekly={() => setView('weekly')}
              onOpenMonthly={() => setView('monthly')}
              onOpenNote={openNote}
              onOpenReminders={() => setView('reminders')}
              onOpenSettings={(tab = 'design') => setSettingsTab(tab)}
            />
          ) : view === 'daily' ? (
            <CanvasPageView
              pageId={currentDailyId}
              dateKey={selectedDateKey}
              isDaily
              isFullscreen={isFullscreen}
              onToggleFullscreen={toggleFullscreen}
              onChangeDay={(next) => {
                setSelectedDateKey(next);
                setActiveDailyPageId(`day-${next}`);
              }}
              onPrevPage={prevDailySheetId ? () => setActiveDailyPageId(prevDailySheetId) : undefined}
              onNextPage={nextDailySheetId ? () => setActiveDailyPageId(nextDailySheetId) : undefined}
              onAddContinuationPage={handleAddDailyContinuation}
              pagePositionLabel={
                dailySheetIds.length > 1 ? `Hoja ${dailyIdx + 1}/${dailySheetIds.length}` : undefined
              }
              canDeletePage={dailySheetIds.length > 1}
              onDeleted={() => {
                setActiveDailyPageId(prevDailySheetId || nextDailySheetId || `day-${selectedDateKey}`);
              }}
            />
          ) : view === 'notebook' ? (
            <CanvasPageView
              pageId={activeNotePageId}
              dateKey={activeNotePage?.dateKey || selectedDateKey}
              isFullscreen={isFullscreen}
              onToggleFullscreen={toggleFullscreen}
              onPrevPage={prevNotePage ? () => setActiveNotePageId(prevNotePage.id) : undefined}
              onNextPage={nextNotePage ? () => setActiveNotePageId(nextNotePage.id) : undefined}
              onAddContinuationPage={async () => {
                const targetFolder = activeNotePage?.folderId || folders[0]?.id || 'folder-personal';
                const created = await createNotePage(
                  `${activeNotePage?.title || 'Página'} (${siblingNotePages.length + 1})`,
                  targetFolder,
                  activeNotePage?.template || 'ruled'
                );
                if (created) openNote(created.id);
              }}
              pagePositionLabel={
                siblingNotePages.length > 1 && activeNoteIdx >= 0
                  ? `Hoja ${activeNoteIdx + 1}/${siblingNotePages.length}`
                  : undefined
              }
              canDeletePage
              onDeleted={() => {
                const fallback = prevNotePage || nextNotePage;
                if (fallback) setActiveNotePageId(fallback.id);
                else setView('board');
              }}
            />
          ) : view === 'monthly' ? (
            <MonthlyPlannerView
              selectedDateKey={selectedDateKey}
              isFullscreen={isFullscreen}
              onToggleFullscreen={toggleFullscreen}
              onSelectDay={setSelectedDateKey}
              onOpenDailyPage={openDaily}
            />
          ) : view === 'weekly' ? (
            <WeeklyPlannerView
              selectedDateKey={selectedDateKey}
              isFullscreen={isFullscreen}
              onToggleFullscreen={toggleFullscreen}
              onSelectDay={setSelectedDateKey}
              onOpenDailyPage={openDaily}
            />
          ) : view === 'reminders' ? (
            <RemindersView />
          ) : view === 'search' ? (
            <SearchFilterView
              onOpenPage={(id, kind, dk) => {
                if (kind === 'daily') openDaily(dk || todayKey());
                else if (kind === 'monthly') setView('monthly');
                else if (kind === 'weekly') setView('weekly');
                else openNote(id);
              }}
            />
          ) : (
            <TemplatesView onUseTemplate={handleUseTemplate} />
          )}
        </main>
      </div>

      {/* Mobile / Portrait iPad Bottom Tab Bar */}
      {!isFullscreen && (
        <nav className="print-hide lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 pb-safe glass-surface border-t border-[var(--border-hairline)] grid grid-cols-5 items-center">
          {[
            { id: 'board' as ActiveView, label: 'Pizarra', icon: <LayoutGrid className="w-5 h-5" /> },
            { id: 'daily' as ActiveView, label: 'Hoy', icon: <NotebookPen className="w-5 h-5" /> },
            { id: 'weekly' as ActiveView, label: 'Semana', icon: <CalendarDays className="w-5 h-5" /> },
            { id: 'monthly' as ActiveView, label: 'Mes', icon: <Calendar className="w-5 h-5" /> },
            { id: 'reminders' as ActiveView, label: 'Alertas', icon: <Bell className="w-5 h-5" /> },
          ].map((tab) => {
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
                  active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {tab.icon}
                <span className="text-[10px] font-medium">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {settingsTab && (
        <SettingsModal initialTab={settingsTab} onClose={() => setSettingsTab(null)} />
      )}
      {notebookModal && (
        <NotebookSettingsModal
          mode={notebookModal.mode}
          folder={notebookModal.folder}
          onClose={() => setNotebookModal(null)}
          onSave={async ({ name, color, styleJson }) => {
            if (notebookModal.mode === 'create') {
              const created = await createFolder(name, color, 'custom', styleJson);
              if (created) {
                const parsed = parseFolderStyle(styleJson);
                setExpandedFolders((prev) => ({ ...prev, [created.id]: true }));
                const first = await createNotePage(
                  `Inicio · ${created.name}`,
                  created.id,
                  parsed.template || 'ruled'
                );
                if (first) openNote(first.id);
              }
            } else if (notebookModal.folder) {
              await updateFolder(notebookModal.folder.id, { name, color, styleJson });
            }
          }}
          onDelete={async (folderId) => {
            await deleteFolder(folderId);
          }}
        />
      )}
      <OfflineIndicator />
    </div>
  );
};

const RootWithProviders: React.FC = () => {
  const { theme, setThemeMode, profile, saveDesignPreferences } = useAgenda();
  return (
    <DesignProvider
      theme={theme}
      remoteDesignJson={profile?.designJson}
      onSaveRemoteDesign={saveDesignPreferences}
      onSyncRemoteTheme={(m) => {
        if (m !== theme) void setThemeMode(m);
      }}
    >
      <SecurityProvider>
        <AgendaWorkspace />
      </SecurityProvider>
    </DesignProvider>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AgendaProvider>
        <RootWithProviders />
      </AgendaProvider>
    </ErrorBoundary>
  );
}
