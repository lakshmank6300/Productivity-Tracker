import React, { useMemo, useState } from 'react';
import { Pencil, Plus, ScrollText, Search, Trash2 } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { useApp } from '../context/AppContext';
import type { RuleCategory, RuleEntry } from '../types/tracker';

const RULE_CATEGORIES: RuleCategory[] = [
  'Morning',
  'Focus & Work',
  'Health & Fitness',
  'Money',
  'Mindset',
];

const CAT_BADGE: Record<RuleCategory, string> = {
  Morning: 'bg-[var(--accent-yellow-soft)] text-[var(--accent-yellow-text)]',
  'Focus & Work': 'bg-[var(--accent-orange-soft)] text-[var(--accent-orange-text)]',
  'Health & Fitness': 'bg-[var(--accent-green-soft)] text-[var(--accent-green-text)]',
  Money: 'bg-[var(--accent-blue-soft)] text-[var(--accent-blue-text)]',
  Mindset: 'bg-[var(--accent-purple-soft)] text-[var(--accent-purple-text)]',
};

export const RulesPage: React.FC = () => {
  const { state, addRule, updateRule, deleteRule, toggleRuleActive } = useApp();

  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RuleEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RuleEntry | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<RuleCategory>('Morning');
  const [active, setActive] = useState(true);

  const filteredRules = useMemo(() => {
    return state.rules.filter((r) => {
      if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
      if (statusFilter === 'active' && !r.active) return false;
      if (statusFilter === 'inactive' && r.active) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !r.title.toLowerCase().includes(q) &&
          !(r.description || '').toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [state.rules, categoryFilter, statusFilter, search]);

  const activeCount = state.rules.filter((r) => r.active).length;

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setCategory('Morning');
    setActive(true);
    setModalOpen(true);
  };

  const openEdit = (r: RuleEntry) => {
    setEditing(r);
    setTitle(r.title);
    setDescription(r.description || '');
    setCategory(r.category);
    setActive(r.active);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editing) {
      updateRule(editing.id, {
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        active,
      });
    } else {
      addRule({
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        active,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">
              Personal rules &amp; guidelines
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {activeCount} active rule{activeCount === 1 ? '' : 's'} ·{' '}
              {state.rules.length} total principles guiding your daily system
            </p>
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pill-active-bg)] px-4 py-2 text-xs sm:text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
          >
            <Plus size={15} /> Add rule
          </button>
        </div>

        {/* Filters */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', ...RULE_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                    : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                size={13}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search rules..."
                className="w-44 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')
              }
              aria-label="Filter by status"
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] outline-none"
            >
              <option value="all">All rules</option>
              <option value="active">Active only</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Rules Grid */}
      {filteredRules.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <ScrollText size={26} className="mb-2 text-[var(--text-muted)]" />
            <p className="text-sm text-[var(--text-secondary)]">
              No personal rules match your filter.
            </p>
            <button
              type="button"
              onClick={openAdd}
              className="mt-3 rounded-full bg-[var(--pill-active-bg)] px-4 py-1.5 text-xs font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              Create a rule
            </button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredRules.map((rule) => (
            <Card
              key={rule.id}
              className={`flex flex-col justify-between transition-opacity ${
                rule.active ? '' : 'opacity-65'
              }`}
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      CAT_BADGE[rule.category]
                    }`}
                  >
                    {rule.category}
                  </span>

                  {/* Active/Inactive Switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.active}
                    onClick={() => toggleRuleActive(rule.id)}
                    className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      rule.active
                        ? 'bg-[var(--accent-green-soft)] text-[var(--accent-green-text)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        rule.active ? 'bg-[var(--accent-green)]' : 'bg-[var(--text-muted)]'
                      }`}
                    />
                    {rule.active ? 'Active' : 'Paused'}
                  </button>
                </div>

                <h2 className="text-base font-semibold text-[var(--text-primary)] leading-snug">
                  {rule.title}
                </h2>
                {rule.description && (
                  <p className="mt-1.5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {rule.description}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-end gap-1.5 border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(rule)}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Pencil size={12} /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(rule)}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit rule' : 'New personal rule'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Rule title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. No screens 45 mins before sleep"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              autoFocus
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Why / guidelines (optional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain why this rule matters or how to apply it..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 items-end">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RuleCategory)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              >
                {RULE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 rounded accent-[var(--text-primary)]"
              />
              Active rule
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              {editing ? 'Save rule' : 'Create rule'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete rule"
        message={`Delete "${deleteTarget?.title}"?`}
        onConfirm={() => deleteTarget && deleteRule(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
