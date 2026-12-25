import { useMemo, useState } from 'react';
import { Plus, Trash2, Download, Upload, X } from 'lucide-react';
import type { AppSettings, Expense, Order } from '../types/pos';
import { formatRs } from '../utils/currency';
import { toYMD } from '../utils/dateTime';
import { calculateFinanceSummary, type FinancePeriod } from '../utils/financeCalc';
import { exportBackupJson, importBackupJson } from '../db/storage';
import { t } from '../utils/i18n';

interface FinanceTabProps {
  orders: Order[];
  expenses: Expense[];
  currency: string;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<Omit<AppSettings, 'id'>>) => Promise<void>;
  onSaveExpense: (exp: Omit<Expense, 'id' | 'createdAt'> & { id?: string }) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
  onDataRestored: () => Promise<void>;
}

const EXPENSE_CATEGORIES = ['Groceries', 'Gas / Fuel', 'Rent', 'Staff', 'Packaging', 'Utilities', 'Other'];

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function FinanceTab({
  orders,
  expenses,
  currency,
  settings,
  onUpdateSettings,
  onSaveExpense,
  onDeleteExpense,
  onDataRestored,
}: FinanceTabProps) {
  const lang = settings.language ?? 'en';
  const [period, setPeriod] = useState<FinancePeriod>('today');
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState('Groceries');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(toYMD(Date.now()));
  const [expNotes, setExpNotes] = useState('');
  const [backupMsg, setBackupMsg] = useState('');

  const summary = useMemo(
    () => calculateFinanceSummary(orders, expenses, period),
    [orders, expenses, period],
  );

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!expTitle.trim() || !expAmount) return;
    await onSaveExpense({
      title: expTitle.trim(),
      category: expCategory,
      amount: Number(expAmount) || 0,
      date: expDate || toYMD(Date.now()),
      notes: expNotes.trim() || undefined,
    });
    setExpTitle('');
    setExpAmount('');
    setExpNotes('');
    setShowAddExpense(false);
  }

  async function handleExportJson() {
    const data = await exportBackupJson();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `restaurant-pos-backup-${toYMD(Date.now())}.json`);
    setBackupMsg('Backup JSON downloaded.');
  }

  function handleExportOrdersCsv() {
    const paid = orders.filter((o) => o.status === 'paid');
    const lines = ['OrderNumber,Label,Date,Method,Subtotal,Discount,Total,Cost'];
    for (const o of paid) {
      const dt = new Date(o.paidAt ?? o.createdAt).toISOString();
      lines.push(
        [
          o.orderNumber,
          `"${o.label.replace(/"/g, '""')}"`,
          dt,
          o.paymentMethod || 'Cash',
          o.subtotal,
          o.discount,
          o.total,
          o.totalCost,
        ].join(','),
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    downloadBlob(blob, `orders-${toYMD(Date.now())}.csv`);
    setBackupMsg('Orders CSV downloaded.');
  }

  async function handleRestoreJson(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = e.target.files?.[0];
    if (!file) return;
    input.value = '';
    if (!window.confirm('Restoring this backup will replace all current menu items, orders, expenses, and settings. Continue?')) {
      return;
    }
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      await importBackupJson(parsed);
      await onDataRestored();
      setBackupMsg('Backup restored successfully!');
    } catch (error) {
      console.error('Failed to restore backup', error);
      setBackupMsg(error instanceof Error ? `Restore failed: ${error.message}` : 'Restore failed.');
    }
  }

  return (
    <div className="stack">
      <div className="pill-row">
        {([
          ['today', 'Today'],
          ['week', 'This Week'],
          ['month', 'This Month'],
          ['all', 'All Time'],
        ] as Array<[FinancePeriod, string]>).map(([key, label]) => (
          <button
            key={key}
            className={`pill ${period === key ? 'active' : ''}`}
            onClick={() => setPeriod(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Profit & Sales Cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="muted">{t('totalSales', lang)}</div>
          <div className="stat-value" style={{ color: 'var(--primary)' }}>
            {formatRs(summary.totalSales, currency)}
          </div>
          <div className="muted">{summary.paidOrderCount} paid orders</div>
        </div>

        <div className="stat-card">
          <div className="muted">{t('netProfit', lang)}</div>
          <div
            className="stat-value"
            style={{ color: summary.netProfit >= 0 ? 'var(--success)' : 'var(--danger)' }}
          >
            {formatRs(summary.netProfit, currency)}
          </div>
          <div className="muted">
            {summary.hasDishCosts || summary.hasExpenses
              ? 'Sales − Costs − Expenses'
              : 'Sales (no costs added yet)'}
          </div>
        </div>

        <div className="stat-card">
          <div className="muted">{t('dishCosts', lang)}</div>
          <div className="stat-value">{formatRs(summary.totalDishCost, currency)}</div>
          <div className="muted">Optional per dish</div>
        </div>

        <div className="stat-card">
          <div className="muted">{t('expenses', lang)}</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>
            {formatRs(summary.totalExpenses, currency)}
          </div>
          <div className="muted">
            Pending: {summary.pendingOrderCount} ({formatRs(summary.pendingAmount, currency)})
          </div>
        </div>
      </div>

      {/* Cash vs Online vs Card Breakdown */}
      <div className="card stack" style={{ gap: 8 }}>
        <h3 style={{ margin: 0, fontSize: '1rem' }}>Payment Breakdown</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center' }}>
          <div className="stat-card" style={{ padding: 10 }}>
            <div className="muted">Cash</div>
            <div style={{ fontWeight: 800 }}>{formatRs(summary.cashSales, currency)}</div>
          </div>
          <div className="stat-card" style={{ padding: 10 }}>
            <div className="muted">Online</div>
            <div style={{ fontWeight: 800 }}>{formatRs(summary.onlineSales, currency)}</div>
          </div>
          <div className="stat-card" style={{ padding: 10 }}>
            <div className="muted">Card</div>
            <div style={{ fontWeight: 800 }}>{formatRs(summary.cardSales, currency)}</div>
          </div>
        </div>
      </div>

      {/* Top Dishes */}
      {summary.topDishes.length > 0 && (
        <div className="card stack">
          <h3 style={{ margin: 0, fontSize: '1rem' }}>Top Selling Dishes</h3>
          {summary.topDishes.map((d) => (
            <div key={d.name} className="row-between">
              <span>
                <strong>{d.qty}×</strong> {d.name}
              </span>
              <span style={{ fontWeight: 700 }}>{formatRs(d.revenue, currency)}</span>
            </div>
          ))}
        </div>
      )}

      {/* Expenses Section */}
      <div className="card stack">
        <div className="row-between">
          <h3 style={{ margin: 0, fontSize: '1rem' }}>Expenses (Optional)</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowAddExpense(true)}>
            <Plus size={16} />
            <span>Add Expense</span>
          </button>
        </div>

        {expenses.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Add groceries, gas, rent, or staff costs anytime — or leave empty if you only want sales tracking.
          </p>
        ) : (
          <div className="stack" style={{ gap: 8 }}>
            {expenses.slice(0, 15).map((exp) => (
              <div key={exp.id} className="row-between" style={{ borderTop: '1px solid var(--border)', paddingTop: 8 }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{exp.title}</div>
                  <div className="muted">
                    {exp.category} • {exp.date}
                    {exp.notes ? ` • ${exp.notes}` : ''}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 800, color: 'var(--danger)' }}>
                    -{formatRs(exp.amount, currency)}
                  </span>
                  <button
                    className="btn-sm btn-outline"
                    onClick={() => onDeleteExpense(exp.id)}
                    aria-label={`Delete ${exp.title}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Display & Language Preferences */}
      <div className="card stack">
        <h3 style={{ margin: 0, fontSize: '1rem' }}>Display &amp; Language</h3>
        <div className="row-between">
          <span style={{ fontWeight: 600 }}>Language</span>
          <div className="pill-row" style={{ paddingBottom: 0 }}>
            <button
              className={`pill ${lang === 'en' ? 'active' : ''}`}
              onClick={() => onUpdateSettings({ language: 'en' })}
            >
              English
            </button>
            <button
              className={`pill ${lang === 'ur' ? 'active' : ''}`}
              onClick={() => onUpdateSettings({ language: 'ur' })}
            >
              اردو
            </button>
          </div>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 600 }}>
          <span>Extra Large Buttons &amp; Text</span>
          <input
            type="checkbox"
            checked={Boolean(settings.largeText)}
            onChange={(e) => onUpdateSettings({ largeText: e.target.checked })}
            style={{ width: 22, height: 22 }}
          />
        </label>
      </div>

      {/* Private Device Storage & Optional Backup */}
      <div className="card stack">
        <h3 style={{ margin: 0, fontSize: '1rem' }}>Private Device Storage & Backup</h3>
        <p className="muted" style={{ margin: 0 }}>
          All data is saved privately inside this app on your phone. Uninstalling the app deletes its data.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button className="btn btn-outline btn-sm" onClick={handleExportJson}>
            <Download size={16} />
            <span>Backup JSON</span>
          </button>
          <button className="btn btn-outline btn-sm" onClick={handleExportOrdersCsv}>
            <Download size={16} />
            <span>Orders CSV</span>
          </button>
        </div>
        <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
          <Upload size={16} />
          <span>Restore from Backup JSON</span>
          <input type="file" accept=".json" onChange={handleRestoreJson} style={{ display: 'none' }} />
        </label>
        {backupMsg && <p className="muted" style={{ margin: 0, fontWeight: 700 }}>{backupMsg}</p>}
      </div>

      {showAddExpense && (
        <div className="modal-backdrop" onClick={() => setShowAddExpense(false)}>
          <form className="modal-sheet stack" onClick={(e) => e.stopPropagation()} onSubmit={handleAddExpense}>
            <div className="modal-header">
              <h2>Add Expense</h2>
              <button type="button" className="btn-sm btn-outline" onClick={() => setShowAddExpense(false)}>
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="field-label">Expense Name *</label>
              <input
                className="input"
                required
                placeholder="e.g. Chicken & Vegetables, Gas Cylinder"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label className="field-label">Category</label>
                <select
                  className="select"
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label">Amount ({currency}) *</label>
                <input
                  className="input"
                  type="number"
                  min={1}
                  required
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="field-label">Date</label>
              <input
                className="input"
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
              />
            </div>

            <div>
              <label className="field-label">Notes (Optional)</label>
              <input
                className="input"
                placeholder="Optional note"
                value={expNotes}
                onChange={(e) => setExpNotes(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-success">
              Save Expense
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
