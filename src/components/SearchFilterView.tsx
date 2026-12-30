import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, History, Search, Trash2, X } from 'lucide-react';
import { useAgenda } from '../context/AgendaContext';
import { formatShortDateEs } from '../lib/dateUtils';
import { AgendaPage } from '../types';

interface SearchFilterViewProps {
  onOpenPage: (pageId: string, kind: 'daily' | 'weekly' | 'monthly' | 'note', dateKey: string) => void;
}

const RECENT_SEARCHES_KEY = 'vela-recent-searches';

export const SearchFilterView: React.FC<SearchFilterViewProps> = ({ onOpenPage }) => {
  const { pages, blocks, reminders, folders, deletePage, deleteBlock } = useAgenda();
  const [keyword, setKeyword] = useState('');
  const [dayFilter, setDayFilter] = useState('');
  const [folderFilter, setFolderFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');
  const [pendingDeletePage, setPendingDeletePage] = useState<AgendaPage | null>(null);

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string').slice(0, 12) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(recentSearches));
    } catch {
      // ignore storage errors
    }
  }, [recentSearches]);

  const saveSearchTerm = (rawTerm: string) => {
    const clean = rawTerm.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 12));
  };

  const removeSearchTerm = (term: string) => {
    setRecentSearches((prev) => prev.filter((t) => t !== term));
  };

  const clearAllFilters = () => {
    setKeyword('');
    setDayFilter('');
    setFolderFilter('all');
    setTagFilter('all');
  };

  const hasActiveFilters =
    keyword.trim().length > 0 || dayFilter !== '' || folderFilter !== 'all' || tagFilter !== 'all';

  const allTags = useMemo(() => {
    const set = new Set<string>();
    pages.forEach((p) => p.tags.forEach((t) => set.add(t)));
    reminders.forEach((r) => r.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [pages, reminders]);

  const kw = keyword.trim().toLowerCase();

  const matchedPages = useMemo(() => {
    return pages.filter((p) => {
      if (folderFilter !== 'all' && p.folderId !== folderFilter) return false;
      if (tagFilter !== 'all' && !p.tags.includes(tagFilter)) return false;
      if (dayFilter && p.dateKey !== dayFilter) return false;
      if (!kw) return true;
      const pageText = [
        p.title,
        p.contentText,
        p.tags.join(' '),
        ...blocks
          .filter((b) => b.pageId === p.id && b.type !== 'image')
          .map((b) => `${b.title} ${b.content}`),
      ]
        .join(' ')
        .toLowerCase();
      return pageText.includes(kw);
    });
  }, [pages, blocks, folderFilter, tagFilter, dayFilter, kw]);

  const matchedReminders = useMemo(() => {
    if (folderFilter !== 'all') return [];
    return reminders.filter((r) => {
      if (tagFilter !== 'all' && !r.tags.includes(tagFilter)) return false;
      if (dayFilter && r.dueDate !== dayFilter) return false;
      if (!kw) return true;
      return `${r.title} ${r.notes} ${r.tags.join(' ')}`.toLowerCase().includes(kw);
    });
  }, [reminders, folderFilter, tagFilter, dayFilter, kw]);

  const matchedBlocks = useMemo(() => {
    if (!kw && !dayFilter) return [];
    return blocks.filter((b) => {
      if (b.type === 'sticker' || b.type === 'image') return false;
      if (dayFilter && b.dateKey !== dayFilter) return false;
      if (!kw) return true;
      return `${b.title} ${b.content}`.toLowerCase().includes(kw);
    });
  }, [blocks, kw, dayFilter]);

  const folderMap = useMemo(() => {
    const m: Record<string, string> = {};
    folders.forEach((f) => {
      m[f.id] = f.name;
    });
    return m;
  }, [folders]);

  const handleConfirmDeletePage = async () => {
    if (!pendingDeletePage) return;
    const targetId = pendingDeletePage.id;
    setPendingDeletePage(null);

    const pageBlocks = blocks.filter((b) => b.pageId === targetId);
    if (pageBlocks.length > 0) await Promise.all(pageBlocks.map((b) => deleteBlock(b.id)));
    await deletePage(targetId);
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1400px] mx-auto">
      <div>
        <p className="text-xs text-[var(--text-muted)]">
          Encuentra o elimina páginas y búsquedas por fecha, carpeta, etiqueta o palabra clave
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] mt-0.5">
          Buscar y filtrar
        </h1>
      </div>

      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-4 space-y-3 shadow-sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveSearchTerm(keyword);
          }}
          className="flex items-center gap-3"
        >
          <Search className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Buscar palabra clave en notas, listas, enlaces o recordatorios..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
          />
          {keyword && (
            <button
              type="button"
              onClick={() => setKeyword('')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-[var(--text-muted)] hover:text-[#A85858] hover:bg-[var(--surface-subtle)] cursor-pointer"
              aria-label="Borrar búsqueda"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Borrar</span>
            </button>
          )}
        </form>

        {/* Recent searches with individual & bulk delete */}
        {recentSearches.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-[var(--border-hairline)]/60">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] mr-1">
              <History className="w-3 h-3" />
              Recientes:
            </span>
            {recentSearches.map((term) => (
              <span
                key={term}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-2 py-1 text-xs text-[var(--text-primary)]"
              >
                <button
                  type="button"
                  onClick={() => setKeyword(term)}
                  className="hover:text-[var(--accent)] cursor-pointer"
                >
                  {term}
                </button>
                <button
                  type="button"
                  onClick={() => removeSearchTerm(term)}
                  aria-label={`Eliminar búsqueda ${term}`}
                  className="text-[var(--text-muted)] hover:text-[#A85858] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={() => setRecentSearches([])}
              className="ml-auto inline-flex items-center gap-1 text-[11px] font-medium text-[#A85858] hover:underline cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Borrar historial</span>
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[var(--border-hairline)]/70 text-xs">
          <label className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <Calendar className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Día:</span>
            <input
              type="date"
              value={dayFilter}
              onChange={(e) => setDayFilter(e.target.value)}
              className="bg-transparent outline-none tabular-nums text-[var(--text-primary)]"
            />
          </label>
          {dayFilter && (
            <button
              type="button"
              onClick={() => setDayFilter('')}
              className="text-[var(--accent)] font-semibold hover:underline cursor-pointer"
            >
              Quitar fecha
            </button>
          )}

          <select
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            className="bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-lg px-2 py-1 text-[var(--text-primary)] outline-none cursor-pointer"
          >
            <option value="all">Todas las carpetas</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>

          <select
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-lg px-2 py-1 text-[var(--text-primary)] outline-none cursor-pointer"
          >
            <option value="all">Todas las etiquetas</option>
            {allTags.map((t) => (
              <option key={t} value={t}>
                #{t}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#A85858]/40 text-[#A85858] font-medium hover:bg-[#A85858]/10 cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>Limpiar filtros</span>
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="space-y-6">
        <section>
          <h3 className="font-display text-xl font-bold text-[var(--text-primary)] border-b border-[var(--border-hairline)] pb-1.5">
            Páginas ({matchedPages.length})
          </h3>
          {matchedPages.length === 0 ? (
            <p className="mt-3 text-xs text-[var(--text-muted)]">No se encontraron páginas con estos filtros.</p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]/60">
              {matchedPages.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 py-2.5 hover:bg-[var(--surface-subtle)] px-2 -mx-2 rounded-lg transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (keyword.trim()) saveSearchTerm(keyword);
                      onOpenPage(p.id, p.kind, p.dateKey);
                    }}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{p.title}</p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)] line-clamp-1">
                      {folderMap[p.folderId] || 'Agenda'} · {formatShortDateEs(p.dateKey)}
                      {p.tags.length > 0 ? ` · ${p.tags.map((t) => `#${t}`).join(' ')}` : ''}
                    </p>
                  </button>
                  {p.id !== 'home-corkboard' && (
                    <button
                      type="button"
                      onClick={() => setPendingDeletePage(p)}
                      title={`Eliminar página "${p.title}"`}
                      aria-label={`Eliminar página ${p.title}`}
                      className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[#A85858] hover:bg-[#A85858]/10 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {matchedBlocks.length > 0 && (
          <section>
            <h3 className="font-display text-xl font-bold text-[var(--text-primary)] border-b border-[var(--border-hairline)] pb-1.5">
              Bloques de notas y enlaces ({matchedBlocks.length})
            </h3>
            <div className="divide-y divide-[var(--border-hairline)]/60">
              {matchedBlocks.map((b) => (
                <div key={b.id} className="py-3">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {b.title || (b.type === 'link' ? 'Enlace guardado' : 'Nota')}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)] line-clamp-2">
                    {b.content}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                    {formatShortDateEs(b.dateKey)} · {b.type}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h3 className="font-display text-xl font-bold text-[var(--text-primary)] border-b border-[var(--border-hairline)] pb-1.5">
            Recordatorios ({matchedReminders.length})
          </h3>
          {matchedReminders.length === 0 ? (
            <p className="mt-3 text-xs text-[var(--text-muted)]">No hay recordatorios que coincidan.</p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]/60">
              {matchedReminders.map((r) => (
                <div key={r.id} className="py-3">
                  <p
                    className={`text-sm ${
                      r.completed
                        ? 'line-through text-[var(--text-muted)]'
                        : 'font-semibold text-[var(--text-primary)]'
                    }`}
                  >
                    {r.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
                    {formatShortDateEs(r.dueDate)} {r.dueTime ? `· ${r.dueTime}` : ''}
                    {r.tags.length > 0 ? ` · ${r.tags.map((t) => `#${t}`).join(' ')}` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {pendingDeletePage && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setPendingDeletePage(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-5 shadow-2xl space-y-4"
          >
            <div className="space-y-1.5">
              <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                ¿Eliminar «{pendingDeletePage.title}»?
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Se borrará la página junto con sus trazos y notas fijadas. Esta acción no se puede deshacer.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingDeletePage(null)}
                className="px-4 py-2 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeletePage}
                className="px-4 py-2 rounded-lg bg-[#A85858] hover:bg-[#8E4646] text-white text-xs font-semibold cursor-pointer"
              >
                Eliminar página
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
