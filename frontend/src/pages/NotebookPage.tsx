import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  FileText,
  Heading1,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Plus,
  Search,
  Trash2,
  Type,
  Underline,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/Modal';
import { useApp } from '../context/AppContext';
import type { NotebookPage as NotebookPageType } from '../types/tracker';
import { formatMonthDay } from '../utils/date';

export const NotebookPage: React.FC = () => {
  const {
    state,
    selectNotebookPage,
    addNotebookPage,
    updateNotebookPage,
    deleteNotebookPage,
  } = useApp();

  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<NotebookPageType | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  const activePage =
    state.notebookPages.find((p) => p.id === state.selectedNotebookPageId) ??
    state.notebookPages[0];

  const filteredPages = state.notebookPages.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.contentHtml.toLowerCase().includes(q)
    );
  });

  // Sync editor DOM only when switching pages
  useEffect(() => {
    if (editorRef.current && activePage) {
      if (editorRef.current.innerHTML !== activePage.contentHtml) {
        editorRef.current.innerHTML = activePage.contentHtml;
      }
    }
  }, [activePage?.id]);

  const execFormat = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    if (activePage && editorRef.current) {
      updateNotebookPage(activePage.id, {
        contentHtml: editorRef.current.innerHTML,
        updatedAt: state.selectedDate,
      });
    }
  };

  const handleEditorInput = () => {
    if (!activePage || !editorRef.current) return;
    updateNotebookPage(activePage.id, {
      contentHtml: editorRef.current.innerHTML,
      updatedAt: state.selectedDate,
    });
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left Sidebar: Pages matching Frame 00:08 */}
      <Card className="flex flex-col lg:col-span-4 xl:col-span-3">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Pages</h2>
          <button
            type="button"
            onClick={() => addNotebookPage('Untitled')}
            aria-label="New page"
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <Plus size={13} /> New
          </button>
        </div>

        <div className="relative mb-3">
          <Search
            size={13}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pages..."
            className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none"
          />
        </div>

        {filteredPages.length === 0 ? (
          <p className="py-6 text-center text-xs text-[var(--text-muted)]">
            No matching pages.
          </p>
        ) : (
          <div className="space-y-2">
            {filteredPages.map((page) => {
              const active = activePage?.id === page.id;
              return (
                <div
                  key={page.id}
                  onClick={() => selectNotebookPage(page.id)}
                  className={`group flex items-start justify-between gap-2 rounded-2xl border p-3 transition-all cursor-pointer ${
                    active
                      ? 'border-[var(--text-primary)] bg-[var(--bg-card-elevated)] shadow-xs'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-input)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <FileText size={13} className="shrink-0 text-[var(--text-secondary)]" />
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {page.title || 'Untitled'}
                      </p>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {formatMonthDay(page.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(page);
                    }}
                    aria-label={`Delete ${page.title || 'Untitled'}`}
                    className="opacity-0 group-hover:opacity-100 rounded-full p-1 text-[var(--text-muted)] hover:text-rose-500 transition-opacity cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Right Main Writing Area matching Frame 00:08 */}
      <Card padding="none" className="flex min-h-[540px] flex-col overflow-hidden lg:col-span-8 xl:col-span-9">
        {!activePage ? (
          <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
            <FileText size={28} className="mb-2 text-[var(--text-muted)]" />
            <p className="text-sm text-[var(--text-secondary)]">
              Create a new page to start writing.
            </p>
            <button
              type="button"
              onClick={() => addNotebookPage('Untitled')}
              className="mt-3 rounded-full bg-[var(--pill-active-bg)] px-4 py-2 text-xs font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              + New page
            </button>
          </div>
        ) : (
          <>
            {/* Formatting Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-input)] px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => execFormat('formatBlock', 'H1')}
                  title="Heading 1"
                  aria-label="Heading 1"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <Heading1 size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('formatBlock', 'H2')}
                  title="Heading 2"
                  aria-label="Heading 2"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <Heading2 size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('formatBlock', 'P')}
                  title="Normal text"
                  className="inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <Type size={14} /> Normal
                </button>

                <span className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />

                <button
                  type="button"
                  onClick={() => execFormat('bold')}
                  title="Bold"
                  aria-label="Bold"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <Bold size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('italic')}
                  title="Italic"
                  aria-label="Italic"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <Italic size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('underline')}
                  title="Underline"
                  aria-label="Underline"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <Underline size={14} />
                </button>

                <span className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />

                <button
                  type="button"
                  onClick={() => execFormat('insertUnorderedList')}
                  title="Bullet list"
                  aria-label="Bullet list"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <List size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('insertOrderedList')}
                  title="Numbered list"
                  aria-label="Numbered list"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <ListOrdered size={14} />
                </button>

                <span className="mx-1 h-4 w-px bg-[var(--border-subtle)]" />

                <button
                  type="button"
                  onClick={() => execFormat('justifyLeft')}
                  title="Align left"
                  aria-label="Align left"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <AlignLeft size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('justifyCenter')}
                  title="Align center"
                  aria-label="Align center"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <AlignCenter size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => execFormat('justifyRight')}
                  title="Align right"
                  aria-label="Align right"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <AlignRight size={14} />
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <span>Saved automatically</span>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(activePage)}
                  aria-label="Delete current page"
                  className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {/* Editable Title + Rich Text Body */}
            <div className="flex flex-1 flex-col p-6 sm:p-8">
              <input
                type="text"
                value={activePage.title}
                onChange={(e) =>
                  updateNotebookPage(activePage.id, {
                    title: e.target.value,
                    updatedAt: state.selectedDate,
                  })
                }
                placeholder="Untitled"
                className="mb-4 w-full bg-transparent text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
              />

              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                onInput={handleEditorInput}
                data-placeholder="Start writing..."
                className="notebook-editor flex-1 text-sm sm:text-[15px] leading-relaxed text-[var(--text-primary)] outline-none"
              />
            </div>
          </>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete page"
        message={`Delete "${deleteTarget?.title || 'Untitled'}" permanently?`}
        onConfirm={() => deleteTarget && deleteNotebookPage(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
