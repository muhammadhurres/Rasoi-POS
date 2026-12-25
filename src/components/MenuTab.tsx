import { useMemo, useState } from 'react';
import { Plus, Upload, Trash2, Edit3, X } from 'lucide-react';
import type { MenuItem } from '../types/pos';
import { formatRs } from '../utils/currency';
import { MenuImportModal } from './MenuImportModal';

interface MenuTabProps {
  menuItems: MenuItem[];
  currency: string;
  onSaveDish: (item: Omit<MenuItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  onBulkImport: (items: Array<{ name: string; category: string; price: number; costPrice?: number }>) => Promise<void>;
  onDeleteDish: (id: string) => Promise<void>;
}

export function MenuTab({
  menuItems,
  currency,
  onSaveDish,
  onBulkImport,
  onDeleteDish,
}: MenuTabProps) {
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('All');
  const [showImport, setShowImport] = useState(false);
  const [editing, setEditing] = useState<Partial<MenuItem> | null>(null);

  const categories = useMemo(() => {
    const set = new Set(menuItems.map((m) => m.category || 'General'));
    return ['All', ...Array.from(set).sort()];
  }, [menuItems]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedCat !== 'All' && item.category !== selectedCat) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [menuItems, selectedCat, search]);

  async function handleSubmitDish(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !editing.name?.trim()) return;
    await onSaveDish({
      id: editing.id,
      name: editing.name.trim(),
      category: editing.category?.trim() || 'Main',
      price: Number(editing.price) || 0,
      costPrice:
        editing.costPrice !== undefined && editing.costPrice !== null && String(editing.costPrice) !== ''
          ? Number(editing.costPrice)
          : undefined,
      available: editing.available ?? true,
    });
    setEditing(null);
  }

  return (
    <div className="stack">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <button
          className="btn btn-primary"
          onClick={() => setEditing({ name: '', category: 'Main', price: 0, available: true })}
        >
          <Plus size={18} />
          <span>Add Dish</span>
        </button>
        <button className="btn btn-outline" onClick={() => setShowImport(true)}>
          <Upload size={18} />
          <span>Import File</span>
        </button>
      </div>

      <input
        className="input"
        placeholder="Search dishes..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="pill-row">
        {categories.map((cat) => (
          <button
            key={cat}
            className={`pill ${selectedCat === cat ? 'active' : ''}`}
            onClick={() => setSelectedCat(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card">
          <p style={{ fontWeight: 700, marginBottom: 4 }}>No dishes yet</p>
          <p className="muted" style={{ margin: 0 }}>
            Tap <strong>Add Dish</strong> to add manually or <strong>Import File</strong> for PDF, Photo, Excel, or CSV.
          </p>
        </div>
      ) : (
        <div className="stack">
          {filtered.map((item) => (
            <div key={item.id} className="card row-between">
              <div>
                <div className="dish-name">
                  {item.name}{' '}
                  {!item.available && (
                    <span className="muted" style={{ fontWeight: 600 }}>(Unavailable)</span>
                  )}
                </div>
                <div className="dish-cat">
                  {item.category}
                  {item.costPrice !== undefined ? ` • Cost: ${formatRs(item.costPrice, currency)}` : ''}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="dish-price">{formatRs(item.price, currency)}</span>
                <button
                  className="btn-sm btn-outline"
                  onClick={() => setEditing(item)}
                  aria-label={`Edit ${item.name}`}
                >
                  <Edit3 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <form className="modal-sheet stack" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmitDish}>
            <div className="modal-header">
              <h2>{editing.id ? 'Edit Dish' : 'Add New Dish'}</h2>
              <button type="button" className="btn-sm btn-outline" onClick={() => setEditing(null)}>
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="field-label">Dish Name *</label>
              <input
                className="input"
                required
                placeholder="e.g. Chicken Biryani"
                value={editing.name || ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              />
            </div>

            <div>
              <label className="field-label">Category</label>
              <input
                className="input"
                placeholder="e.g. Rice, BBQ, Drinks"
                value={editing.category || ''}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label className="field-label">Selling Price ({currency}) *</label>
                <input
                  className="input"
                  type="number"
                  min={0}
                  required
                  value={editing.price ?? ''}
                  onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="field-label">Making Cost (Optional)</label>
                <input
                  className="input"
                  type="number"
                  min={0}
                  placeholder="Optional"
                  value={editing.costPrice ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      costPrice: e.target.value === '' ? undefined : Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={editing.available ?? true}
                onChange={(e) => setEditing({ ...editing, available: e.target.checked })}
                style={{ width: 20, height: 20 }}
              />
              <span>Available on Order screen</span>
            </label>

            <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
              {editing.id && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={async () => {
                    await onDeleteDish(editing.id!);
                    setEditing(null);
                  }}
                >
                  <Trash2 size={18} />
                </button>
              )}
              <button type="submit" className="btn btn-success" style={{ flex: 1 }}>
                Save Dish
              </button>
            </div>
          </form>
        </div>
      )}

      {showImport && (
        <MenuImportModal
          currency={currency}
          onClose={() => setShowImport(false)}
          onImportConfirm={onBulkImport}
        />
      )}
    </div>
  );
}
