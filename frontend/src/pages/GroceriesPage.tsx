import React, { useState } from 'react';
import { Pencil, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { CheckCircle } from '../components/ui/CheckCircle';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { useApp } from '../context/AppContext';
import type { GroceryItem, GroceryList } from '../types/tracker';
import { formatCurrency, formatMonthDay, formatShortListDate } from '../utils/date';

const COMMON_UNITS = ['', 'pcs', 'kg', 'g', 'L', 'ml', 'pack', 'bunches'];

export const GroceriesPage: React.FC = () => {
  const {
    state,
    selectGroceryList,
    addGroceryList,
    deleteGroceryList,
    addGroceryItem,
    purchaseGroceryItem,
    updateGroceryItemDetails,
    revertGroceryItemToPending,
    deleteGroceryItem,
  } = useApp();

  const selectedList =
    state.groceryLists.find((l) => l.id === state.selectedGroceryListId) ??
    state.groceryLists[0];

  const sym = state.currencySymbol || '₹';

  // Add item form (no price here — price entered on purchase!)
  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('1');
  const [itemUnit, setItemUnit] = useState('pcs');
  const [itemError, setItemError] = useState('');

  // New list modal
  const [newListOpen, setNewListOpen] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');
  const [newListDate, setNewListDate] = useState(state.selectedDate);
  const [deleteListTarget, setDeleteListTarget] = useState<GroceryList | null>(null);

  // Purchase confirmation modal
  const [purchaseTarget, setPurchaseTarget] = useState<GroceryItem | null>(null);
  const [purchasePrice, setPurchasePrice] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(state.selectedDate);
  const [purchaseError, setPurchaseError] = useState('');

  // Edit grocery item modal
  const [editTarget, setEditTarget] = useState<GroceryItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editQty, setEditQty] = useState('');
  const [editUnit, setEditUnit] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editPurchaseDate, setEditPurchaseDate] = useState('');
  const [editError, setEditError] = useState('');

  // Revert to pending confirmation
  const [revertTarget, setRevertTarget] = useState<GroceryItem | null>(null);

  // Delete grocery item confirmation (preserves Money record by default!)
  const [deleteItemTarget, setDeleteItemTarget] = useState<GroceryItem | null>(null);
  const [alsoDeleteExpense, setAlsoDeleteExpense] = useState(false);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedList) return;
    if (!itemName.trim()) {
      setItemError('Enter an item name.');
      return;
    }
    addGroceryItem(
      selectedList.id,
      itemName.trim(),
      itemQty.trim() || '1',
      itemUnit.trim()
    );
    setItemName('');
    setItemQty('1');
    setItemError('');
  };

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newListTitle.trim() || formatShortListDate(newListDate);
    addGroceryList(title, newListDate);
    setNewListTitle('');
    setNewListOpen(false);
  };

  const handleCheckboxClick = (item: GroceryItem) => {
    if (!item.completed) {
      // Open purchase confirmation modal
      setPurchaseTarget(item);
      setPurchasePrice(item.price !== undefined ? String(item.price) : '');
      setPurchaseDate(state.selectedDate);
      setPurchaseError('');
    } else {
      // Ask confirmation before reverting purchased -> pending
      setRevertTarget(item);
    }
  };

  const handleConfirmPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedList || !purchaseTarget) return;
    const priceNum = Number(purchasePrice);
    if (!purchasePrice || Number.isNaN(priceNum) || priceNum < 0) {
      setPurchaseError('Enter the valid purchase price paid.');
      return;
    }
    purchaseGroceryItem(
      selectedList.id,
      purchaseTarget.id,
      priceNum,
      purchaseDate || state.selectedDate
    );
    setPurchaseTarget(null);
  };

  const openEditItem = (item: GroceryItem) => {
    setEditTarget(item);
    setEditName(item.name);
    setEditQty(item.quantity);
    setEditUnit(item.unit || '');
    setEditPrice(item.price !== undefined ? String(item.price) : '');
    setEditPurchaseDate(item.purchaseDate || state.selectedDate);
    setEditError('');
  };

  const handleSaveEditItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedList || !editTarget) return;
    if (!editName.trim()) {
      setEditError('Item name is required.');
      return;
    }
    let priceVal = editTarget.price;
    if (editTarget.completed) {
      const parsed = Number(editPrice);
      if (!editPrice || Number.isNaN(parsed) || parsed < 0) {
        setEditError('Enter a valid price for this purchased item.');
        return;
      }
      priceVal = parsed;
    }
    updateGroceryItemDetails(selectedList.id, editTarget.id, {
      name: editName.trim(),
      quantity: editQty.trim() || '1',
      unit: editUnit.trim(),
      price: priceVal,
      purchaseDate: editTarget.completed ? editPurchaseDate : undefined,
    });
    setEditTarget(null);
  };

  const selectedDone = selectedList
    ? selectedList.items.filter((i) => i.completed).length
    : 0;
  const selectedTotal = selectedList ? selectedList.items.length : 0;
  const selectedSpent = selectedList
    ? selectedList.items
        .filter((i) => i.completed && typeof i.price === 'number')
        .reduce((sum, i) => sum + (i.price || 0), 0)
    : 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Lists panel */}
        <Card className="lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">Lists</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Shopping lists &amp; Money sync
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setNewListTitle('');
                setNewListDate(state.selectedDate);
                setNewListOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <Plus size={13} /> New list
            </button>
          </div>

          {state.groceryLists.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--text-muted)]">
              No grocery lists yet.
            </p>
          ) : (
            <div className="space-y-2">
              {state.groceryLists.map((list) => {
                const active = selectedList?.id === list.id;
                const done = list.items.filter((i) => i.completed).length;
                const listTotal = list.items
                  .filter((i) => i.completed && typeof i.price === 'number')
                  .reduce((s, i) => s + (i.price || 0), 0);

                return (
                  <div
                    key={list.id}
                    onClick={() => selectGroceryList(list.id)}
                    className={`group flex items-center justify-between gap-2 rounded-2xl border p-3 transition-all cursor-pointer ${
                      active
                        ? 'border-[var(--text-primary)] bg-[var(--bg-card-elevated)] shadow-xs'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-input)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {list.title}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {formatMonthDay(list.date)}
                        {listTotal > 0 ? ` · ${formatCurrency(listTotal, sym)}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                        {done}/{list.items.length}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteListTarget(list);
                        }}
                        aria-label={`Delete list ${list.title}`}
                        className="opacity-0 group-hover:opacity-100 rounded-full p-1 text-[var(--text-muted)] hover:text-rose-500 transition-opacity cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Right: Selected Grocery List with Price Tracking */}
        <Card className="lg:col-span-8">
          {!selectedList ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <ShoppingBag size={26} className="mb-2 text-[var(--text-muted)]" />
              <p className="text-sm text-[var(--text-secondary)]">
                Select or create a grocery list to start adding items.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-lg font-semibold text-[var(--text-primary)]">
                    {selectedList.title}
                  </h1>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {selectedDone} of {selectedTotal} purchased · Total spent:{' '}
                    <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                      {formatCurrency(selectedSpent, sym)}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[var(--accent-green-soft)] px-3 py-1 text-xs font-medium text-[var(--accent-green-text)]">
                    Auto-syncs to Money
                  </span>
                  <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium tabular-nums text-[var(--text-primary)]">
                    {selectedDone}/{selectedTotal}
                  </span>
                </div>
              </div>

              {/* Add item bar (Name + Qty + Unit) */}
              <form
                onSubmit={handleAddItem}
                className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center"
              >
                <input
                  type="text"
                  value={itemName}
                  onChange={(e) => {
                    setItemName(e.target.value);
                    if (itemError) setItemError('');
                  }}
                  placeholder="Grocery item (e.g. Milk, Rice)"
                  className="flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
                />
                <input
                  type="text"
                  value={itemQty}
                  onChange={(e) => setItemQty(e.target.value)}
                  placeholder="Qty"
                  aria-label="Quantity"
                  className="w-full sm:w-20 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
                />
                <select
                  value={itemUnit}
                  onChange={(e) => setItemUnit(e.target.value)}
                  aria-label="Unit"
                  className="w-full sm:w-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
                >
                  {COMMON_UNITS.map((u) => (
                    <option key={u || 'none'} value={u}>
                      {u || 'Unit'}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="rounded-2xl bg-[var(--pill-active-bg)] px-5 py-2.5 text-sm font-medium text-[var(--pill-active-text)] hover:opacity-90 cursor-pointer"
                >
                  Add
                </button>
              </form>
              {itemError && <p className="-mt-3 mb-3 text-xs text-rose-500">{itemError}</p>}

              {selectedList.items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] py-10 text-center">
                  <p className="text-sm text-[var(--text-secondary)]">
                    This list is empty — add groceries above, then check an item off when purchased to log its price.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                        <th className="pb-2.5 pr-3">Item</th>
                        <th className="pb-2.5 pr-3">Quantity</th>
                        <th className="pb-2.5 pr-3">Price</th>
                        <th className="pb-2.5 pr-3">Status</th>
                        <th className="pb-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]/60">
                      {selectedList.items.map((item) => {
                        const qtyDisplay = [item.quantity, item.unit]
                          .filter(Boolean)
                          .join(' ');

                        return (
                          <tr key={item.id} className="group">
                            <td className="py-3 pr-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <CheckCircle
                                  checked={item.completed}
                                  onChange={() => handleCheckboxClick(item)}
                                  label={`Purchase ${item.name}`}
                                />
                                <div className="min-w-0">
                                  <span
                                    className={`block truncate font-medium ${
                                      item.completed
                                        ? 'text-[var(--text-muted)] line-through'
                                        : 'text-[var(--text-primary)]'
                                    }`}
                                  >
                                    {item.name}
                                  </span>
                                  {item.completed && item.purchaseDate && (
                                    <span className="text-[11px] text-[var(--text-secondary)]">
                                      Bought {formatMonthDay(item.purchaseDate)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-3 pr-3">
                              <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs text-[var(--text-secondary)]">
                                {qtyDisplay}
                              </span>
                            </td>
                            <td className="py-3 pr-3 text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                              {item.completed && typeof item.price === 'number'
                                ? formatCurrency(item.price, sym)
                                : '—'}
                            </td>
                            <td className="py-3 pr-3">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                  item.completed
                                    ? 'bg-[var(--accent-green-soft)] text-[var(--accent-green-text)]'
                                    : 'bg-[var(--accent-orange-soft)] text-[var(--accent-orange-text)]'
                                }`}
                              >
                                {item.completed ? 'Purchased' : 'Pending'}
                              </span>
                            </td>
                            <td className="py-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openEditItem(item)}
                                aria-label={`Edit ${item.name}`}
                                className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setAlsoDeleteExpense(false);
                                  setDeleteItemTarget(item);
                                }}
                                aria-label={`Delete ${item.name}`}
                                className="ml-1 rounded-full p-1.5 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                              >
                                <Trash2 size={13} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      {/* Purchase Confirmation Modal */}
      <Modal
        open={Boolean(purchaseTarget)}
        onClose={() => setPurchaseTarget(null)}
        title="Confirm grocery purchase"
        maxWidth="max-w-sm"
      >
        {purchaseTarget && (
          <form onSubmit={handleConfirmPurchase} className="space-y-4">
            <div className="rounded-2xl bg-[var(--bg-input)] p-3 text-sm">
              <p className="font-semibold text-[var(--text-primary)]">
                {purchaseTarget.name}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Quantity: {[purchaseTarget.quantity, purchaseTarget.unit].filter(Boolean).join(' ')}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Actual amount paid ({sym})
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[var(--text-muted)]">
                  {sym}
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={purchasePrice}
                  onChange={(e) => {
                    setPurchasePrice(e.target.value);
                    if (purchaseError) setPurchaseError('');
                  }}
                  placeholder="60"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] py-2 pl-7 pr-3 text-sm tabular-nums text-[var(--text-primary)] outline-none"
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Purchase date
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>

            <p className="text-[11px] text-[var(--text-secondary)]">
              This will automatically record a <strong>Groceries</strong> expense in the Money section.
            </p>

            {purchaseError && <p className="text-xs text-rose-500">{purchaseError}</p>}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPurchaseTarget(null)}
                className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
              >
                Confirm purchase
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Grocery Item Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit grocery item"
        maxWidth="max-w-sm"
      >
        {editTarget && (
          <form onSubmit={handleSaveEditItem} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Item name
              </label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Quantity
                </label>
                <input
                  type="text"
                  value={editQty}
                  onChange={(e) => setEditQty(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Unit
                </label>
                <select
                  value={editUnit}
                  onChange={(e) => setEditUnit(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                >
                  {COMMON_UNITS.map((u) => (
                    <option key={u || 'none'} value={u}>
                      {u || 'None'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {editTarget.completed && (
              <div className="grid grid-cols-2 gap-3 border-t border-[var(--border-subtle)] pt-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Price paid ({sym})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm tabular-nums text-[var(--text-primary)] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Purchase date
                  </label>
                  <input
                    type="date"
                    value={editPurchaseDate}
                    onChange={(e) => setEditPurchaseDate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                  />
                </div>
                <p className="col-span-2 text-[11px] text-[var(--text-secondary)]">
                  Updating price or quantity automatically updates the linked expense in Money.
                </p>
              </div>
            )}

            {editError && <p className="text-xs text-rose-500">{editError}</p>}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
              >
                Save changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Revert Purchased -> Pending Confirmation */}
      <ConfirmDialog
        open={Boolean(revertTarget)}
        title="Revert to pending"
        message={`Mark "${revertTarget?.name}" back as pending and remove its linked ${revertTarget?.price !== undefined ? formatCurrency(revertTarget.price, sym) : ''} expense from Money?`}
        confirmLabel="Revert & remove expense"
        onConfirm={() => {
          if (selectedList && revertTarget) {
            revertGroceryItemToPending(selectedList.id, revertTarget.id, true);
          }
        }}
        onCancel={() => setRevertTarget(null)}
      />

      {/* Delete Grocery Item Confirmation (does not silently delete Money expense) */}
      <Modal
        open={Boolean(deleteItemTarget)}
        onClose={() => setDeleteItemTarget(null)}
        title="Delete grocery item"
        maxWidth="max-w-sm"
      >
        {deleteItemTarget && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">
              Remove <strong>{deleteItemTarget.name}</strong> from this grocery list?
              {deleteItemTarget.completed && deleteItemTarget.purchaseId && (
                <span>
                  {' '}
                  Its linked Money expense (
                  {formatCurrency(deleteItemTarget.price || 0, sym)}) will be preserved by default.
                </span>
              )}
            </p>
            {deleteItemTarget.completed && deleteItemTarget.purchaseId && (
              <label className="flex items-center gap-2 rounded-xl bg-[var(--bg-input)] p-2.5 text-xs text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={alsoDeleteExpense}
                  onChange={(e) => setAlsoDeleteExpense(e.target.checked)}
                  className="h-4 w-4 rounded accent-rose-600"
                />
                Also delete the linked expense from Money
              </label>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteItemTarget(null)}
                className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (selectedList && deleteItemTarget) {
                    deleteGroceryItem(
                      selectedList.id,
                      deleteItemTarget.id,
                      alsoDeleteExpense
                    );
                  }
                  setDeleteItemTarget(null);
                }}
                className="rounded-full bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* New List Modal */}
      <Modal
        open={newListOpen}
        onClose={() => setNewListOpen(false)}
        title="New grocery list"
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleCreateList} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              List title
            </label>
            <input
              type="text"
              value={newListTitle}
              onChange={(e) => setNewListTitle(e.target.value)}
              placeholder="e.g. Weekend Costco Run"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Date
            </label>
            <input
              type="date"
              value={newListDate}
              onChange={(e) => setNewListDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setNewListOpen(false)}
              className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              Create list
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteListTarget)}
        title="Delete grocery list"
        message={`Delete "${deleteListTarget?.title}"? Linked Money expenses will stay intact.`}
        onConfirm={() => deleteListTarget && deleteGroceryList(deleteListTarget.id)}
        onCancel={() => setDeleteListTarget(null)}
      />
    </div>
  );
};
