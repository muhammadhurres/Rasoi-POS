import { useMemo, useState } from 'react';
import { Filter, X, Receipt } from 'lucide-react';
import type { Order } from '../types/pos';
import { formatRs } from '../utils/currency';
import { formatFullDateTime, matchesHistoryFilters, type HistoryFilters } from '../utils/dateTime';

interface HistoryTabProps {
  orders: Order[];
  currency: string;
}

const MONTH_OPTIONS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAY_OPTIONS = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];

export function HistoryTab({ orders, currency }: HistoryTabProps) {
  const [filters, setFilters] = useState<HistoryFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const paidOrders = useMemo(
    () =>
      orders
        .filter((o) => o.status === 'paid')
        .sort((a, b) => (b.paidAt ?? b.createdAt) - (a.paidAt ?? a.createdAt)),
    [orders],
  );

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const o of paidOrders) {
      years.add(String(new Date(o.paidAt ?? o.createdAt).getFullYear()));
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [paidOrders]);

  const filtered = useMemo(() => {
    return paidOrders.filter((o) => {
      const ts = o.paidAt ?? o.createdAt;
      const searchText = [
        `#${o.orderNumber}`,
        o.label,
        o.paymentMethod || '',
        ...o.items.map((i) => i.name),
      ].join(' ');
      return matchesHistoryFilters(ts, searchText, filters);
    });
  }, [paidOrders, filters]);

  const filteredTotal = useMemo(
    () => filtered.reduce((sum, o) => sum + o.total, 0),
    [filtered],
  );

  const hasActiveFilter = Boolean(
    filters.year ||
      filters.month ||
      filters.date ||
      filters.dayOfWeek ||
      filters.timeFrom ||
      filters.timeTo ||
      filters.query,
  );

  return (
    <div className="stack">
      <div className="row-between">
        <input
          className="input"
          placeholder="Search order #, customer, dish..."
          value={filters.query || ''}
          onChange={(e) => setFilters({ ...filters, query: e.target.value })}
        />
        <button
          className={`btn btn-sm ${showFilters || hasActiveFilter ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setShowFilters((s) => !s)}
          style={{ flexShrink: 0 }}
        >
          <Filter size={16} />
          <span>Filter</span>
        </button>
      </div>

      {showFilters && (
        <div className="card stack">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <label className="field-label">Year</label>
              <select
                className="select"
                value={filters.year || ''}
                onChange={(e) => setFilters({ ...filters, year: e.target.value || undefined })}
              >
                <option value="">All Years</option>
                {availableYears.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Month</label>
              <select
                className="select"
                value={filters.month ?? ''}
                onChange={(e) => setFilters({ ...filters, month: e.target.value || undefined })}
              >
                <option value="">All Months</option>
                {MONTH_OPTIONS.map((m, idx) => (
                  <option key={m} value={String(idx)}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <label className="field-label">Exact Date</label>
              <input
                className="input"
                type="date"
                value={filters.date || ''}
                onChange={(e) => setFilters({ ...filters, date: e.target.value || undefined })}
              />
            </div>
            <div>
              <label className="field-label">Day of Week</label>
              <select
                className="select"
                value={filters.dayOfWeek ?? ''}
                onChange={(e) => setFilters({ ...filters, dayOfWeek: e.target.value || undefined })}
              >
                <option value="">All Days</option>
                {DAY_OPTIONS.map((d, idx) => (
                  <option key={d} value={String(idx)}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <label className="field-label">From Time (Hr:Min)</label>
              <input
                className="input"
                type="time"
                value={filters.timeFrom || ''}
                onChange={(e) => setFilters({ ...filters, timeFrom: e.target.value || undefined })}
              />
            </div>
            <div>
              <label className="field-label">To Time (Hr:Min)</label>
              <input
                className="input"
                type="time"
                value={filters.timeTo || ''}
                onChange={(e) => setFilters({ ...filters, timeTo: e.target.value || undefined })}
              />
            </div>
          </div>

          {hasActiveFilter && (
            <button className="btn btn-outline btn-sm" onClick={() => setFilters({})}>
              Clear All Filters
            </button>
          )}
        </div>
      )}

      <div className="card row-between" style={{ background: 'var(--surface-alt)', padding: '10px 14px' }}>
        <span style={{ fontWeight: 700 }}>{filtered.length} Paid Orders</span>
        <span style={{ fontWeight: 800, color: 'var(--success)' }}>
          Total: {formatRs(filteredTotal, currency)}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card">
          <p style={{ fontWeight: 700, marginBottom: 4 }}>No matching orders</p>
          <p className="muted" style={{ margin: 0 }}>
            Completed orders appear here with full date, day, and minute-by-minute time.
          </p>
        </div>
      ) : (
        <div className="stack">
          {filtered.map((ord) => (
            <button
              key={ord.id}
              className="card stack"
              style={{ textAlign: 'left', gap: 6 }}
              onClick={() => setSelectedOrder(ord)}
            >
              <div className="row-between">
                <span style={{ fontWeight: 800 }}>
                  #{ord.orderNumber} • {ord.label}
                </span>
                <span style={{ fontWeight: 800, color: 'var(--success)' }}>
                  {formatRs(ord.total, currency)}
                </span>
              </div>
              <div className="muted">
                {formatFullDateTime(ord.paidAt ?? ord.createdAt)} • {ord.paymentMethod || 'Cash'}
              </div>
              <div className="muted" style={{ fontSize: '0.82rem' }}>
                {ord.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
              </div>
            </button>
          ))}
        </div>
      )}

      {selectedOrder && (
        <div className="modal-backdrop" onClick={() => setSelectedOrder(null)}>
          <div className="modal-sheet stack" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Receipt size={20} />
                <span>Order #{selectedOrder.orderNumber}</span>
              </h2>
              <button className="btn-sm btn-outline" onClick={() => setSelectedOrder(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="muted">
              <div><strong>Customer/Table:</strong> {selectedOrder.label}</div>
              <div><strong>Paid At:</strong> {formatFullDateTime(selectedOrder.paidAt ?? selectedOrder.createdAt)}</div>
              <div><strong>Method:</strong> {selectedOrder.paymentMethod || 'Cash'}</div>
            </div>

            <div className="card stack" style={{ gap: 8 }}>
              {selectedOrder.items.map((it) => (
                <div key={it.menuItemId} className="row-between">
                  <span>
                    {it.qty}× {it.name}
                  </span>
                  <span style={{ fontWeight: 700 }}>
                    {formatRs(it.price * it.qty, currency)}
                  </span>
                </div>
              ))}
              {selectedOrder.discount > 0 && (
                <div className="row-between muted">
                  <span>Discount</span>
                  <span>-{formatRs(selectedOrder.discount, currency)}</span>
                </div>
              )}
              <hr style={{ border: 0, borderTop: '1px solid var(--border)', margin: '4px 0' }} />
              <div className="row-between" style={{ fontWeight: 800, fontSize: '1.1rem' }}>
                <span>Total Paid</span>
                <span style={{ color: 'var(--success)' }}>
                  {formatRs(selectedOrder.total, currency)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
