import { useState } from 'react';
import { Upload, X, Check } from 'lucide-react';
import type { ParsedMenuCandidate } from '../types/pos';
import { importMenuFromFile } from '../utils/fileImporters';

interface MenuImportModalProps {
  currency: string;
  onClose: () => void;
  onImportConfirm: (items: Array<{ name: string; category: string; price: number; costPrice?: number }>) => Promise<void>;
}

export function MenuImportModal({ currency, onClose, onImportConfirm }: MenuImportModalProps) {
  const [status, setStatus] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [candidates, setCandidates] = useState<ParsedMenuCandidate[]>([]);
  const [saving, setSaving] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setLoading(true);
    setStatus('Starting import...');
    try {
      const result = await importMenuFromFile(file, (msg) => setStatus(msg));
      setCandidates(result.candidates);
      if (result.candidates.length === 0) {
        setError('No dishes with prices were detected. Try another file or add dishes manually.');
      } else {
        setStatus(`Found ${result.candidates.length} dishes. Review & edit below before saving.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read file.');
    } finally {
      setLoading(false);
    }
  }

  function updateCandidate(id: string, patch: Partial<ParsedMenuCandidate>) {
    setCandidates((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  async function handleSave() {
    const selected = candidates.filter((c) => c.selected && c.name.trim() && c.price > 0);
    if (selected.length === 0) return;
    setSaving(true);
    try {
      await onImportConfirm(
        selected.map((c) => ({
          name: c.name.trim(),
          category: c.category.trim() || 'General',
          price: c.price,
          costPrice: c.costPrice,
        })),
      );
      onClose();
    } finally {
      setSaving(false);
    }
  }

  const selectedCount = candidates.filter((c) => c.selected && c.name.trim() && c.price > 0).length;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Import Menu File</h2>
          <button className="btn-sm btn-outline" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <p className="muted" style={{ marginTop: 0 }}>
          Upload a <strong>PDF</strong>, <strong>Photo of printed menu</strong>, <strong>Excel (.xlsx/.csv)</strong>, or <strong>JSON/Text</strong> file. Everything stays on your phone.
        </p>

        <label
          className="btn btn-primary"
          style={{ width: '100%', cursor: 'pointer', marginBottom: 12 }}
        >
          <Upload size={18} />
          <span>{loading ? 'Reading file...' : 'Choose Menu File or Photo'}</span>
          <input
            type="file"
            accept=".pdf,.xlsx,.xls,.csv,.json,.txt,image/*"
            onChange={handleFileChange}
            disabled={loading}
            style={{ display: 'none' }}
          />
        </label>

        {status && <p className="muted" style={{ fontWeight: 600 }}>{status}</p>}
        {error && (
          <div className="card" style={{ borderColor: 'var(--danger)', color: 'var(--danger)', marginBottom: 10 }}>
            {error}
          </div>
        )}

        {candidates.length > 0 && (
          <>
            <div className="stack" style={{ maxHeight: '45dvh', overflowY: 'auto', marginBottom: 14 }}>
              {candidates.map((c) => (
                <div key={c.id} className="card" style={{ padding: 10 }}>
                  <div className="row-between" style={{ marginBottom: 8 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                      <input
                        type="checkbox"
                        checked={c.selected}
                        onChange={(e) => updateCandidate(c.id, { selected: e.target.checked })}
                        style={{ width: 20, height: 20 }}
                      />
                      <span>Include</span>
                    </label>
                    <input
                      className="input"
                      style={{ width: '55%', minHeight: 36, padding: '4px 8px' }}
                      value={c.category}
                      placeholder="Category"
                      onChange={(e) => updateCandidate(c.id, { category: e.target.value })}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 95px', gap: 8 }}>
                    <input
                      className="input"
                      style={{ minHeight: 38 }}
                      value={c.name}
                      placeholder="Dish name"
                      onChange={(e) => updateCandidate(c.id, { name: e.target.value })}
                    />
                    <input
                      className="input"
                      type="number"
                      style={{ minHeight: 38 }}
                      value={c.price}
                      placeholder={currency}
                      onChange={(e) => updateCandidate(c.id, { price: Number(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              className="btn btn-success"
              style={{ width: '100%' }}
              disabled={saving || selectedCount === 0}
              onClick={handleSave}
            >
              <Check size={18} />
              <span>{saving ? 'Saving...' : `Save ${selectedCount} Dishes to Menu`}</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
