import { useMemo, useState } from 'react';
import { Plus, Clock, CheckCircle2, Trash2, X, ShoppingBag } from 'lucide-react';
import type { MenuItem, Order, PaymentMethod } from '../types/pos';
import { formatRs } from '../utils/currency';
import { formatTimeOnly } from '../utils/dateTime';
import { computeOrderTotals } from '../db/storage';
import { t, type AppLanguage } from '../utils/i18n';

interface OrderTabProps {
  menuItems: MenuItem[];
  orders: Order[];
  activeOrderId: string | null;
  currency: string;
  lang: AppLanguage;
  onSelectOrder: (id: string) => void;
  onCreateOrder: (label: string) => Promise<Order>;
  onUpdateOrder: (order: Order) => Promise<void>;
  onMarkPending: (orderId: string) => Promise<void>;
  onMarkPaid: (orderId: string, method: PaymentMethod) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onGoToMenu: () => void;
}

export function OrderTab({
  menuItems,
  orders,
  activeOrderId,
  currency,
  lang,
  onSelectOrder,
  onCreateOrder,
  onUpdateOrder,
  onMarkPending,
  onMarkPaid,
  onDeleteOrder,
  onGoToMenu,
}: OrderTabProps) {
  const [viewMode, setViewMode] = useState<'take' | 'pending'>('take');
  const [selectedCat, setSelectedCat] = useState('All');
  const [search, setSearch] = useState('');
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [showCheckout, setShowCheckout] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [payingOrder, setPayingOrder] = useState<Order | null>(null);

  const openOrders = useMemo(() => orders.filter((o) => o.status === 'open'), [orders]);
  const pendingOrders = useMemo(() => orders.filter((o) => o.status === 'pending'), [orders]);

  const activeOrder = useMemo(
    () => openOrders.find((o) => o.id === activeOrderId) ?? openOrders[0] ?? null,
    [openOrders, activeOrderId],
  );

  const availableMenu = useMemo(() => menuItems.filter((m) => m.available), [menuItems]);

  const quickPicks = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ord of orders) {
      if (ord.status === 'open') continue;
      for (const it of ord.items) {
        counts.set(it.menuItemId, (counts.get(it.menuItemId) ?? 0) + it.qty);
      }
    }
    return availableMenu
      .filter((m) => (counts.get(m.id) ?? 0) > 0)
      .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0))
      .slice(0, 5);
  }, [orders, availableMenu]);

  const categories = useMemo(() => {
    const set = new Set(availableMenu.map((m) => m.category || 'General'));
    return ['All', ...Array.from(set).sort()];
  }, [availableMenu]);

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return availableMenu.filter((m) => {
      if (selectedCat !== 'All' && m.category !== selectedCat) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [availableMenu, selectedCat, search]);

  function getQtyInOrder(menuItemId: string): number {
    return activeOrder?.items.find((i) => i.menuItemId === menuItemId)?.qty ?? 0;
  }

  async function adjustDishQty(dish: MenuItem, delta: number) {
    let targetOrder = activeOrder;
    if (!targetOrder) {
      targetOrder = await onCreateOrder('Walk-in');
    }
    const existing = targetOrder.items.find((i) => i.menuItemId === dish.id);
    let nextItems = [...targetOrder.items];
    if (existing) {
      const nextQty = existing.qty + delta;
      if (nextQty <= 0) {
        nextItems = nextItems.filter((i) => i.menuItemId !== dish.id);
      } else {
        nextItems = nextItems.map((i) =>
          i.menuItemId === dish.id ? { ...i, qty: nextQty } : i,
        );
      }
    } else if (delta > 0) {
      nextItems.push({
        menuItemId: dish.id,
        name: dish.name,
        price: dish.price,
        costPrice: dish.costPrice,
        qty: delta,
      });
    }
    await onUpdateOrder({ ...targetOrder, items: nextItems });
  }

  async function handleStartNewOrder(label: string) {
    const created = await onCreateOrder(label);
    onSelectOrder(created.id);
    setViewMode('take');
    setShowNewOrderModal(false);
    setNewLabel('');
  }

  const activeTotals = activeOrder
    ? computeOrderTotals(activeOrder.items, activeOrder.discount)
    : { subtotal: 0, discount: 0, total: 0, totalCost: 0 };

  const activeItemCount = activeOrder?.items.reduce((s, i) => s + i.qty, 0) ?? 0;

  return (
    <div className="stack">
      {/* Top Open Orders & Pending Switcher */}
      <div className="pill-row">
        <button className="pill active" onClick={() => setShowNewOrderModal(true)}>
          <Plus size={16} />
          <span>{t('newOrder', lang)}</span>
        </button>

        <button
          className={`pill pending-pill ${viewMode === 'pending' ? 'active' : ''}`}
          onClick={() => setViewMode(viewMode === 'pending' ? 'take' : 'pending')}
        >
          <Clock size={15} />
          <span>{t('pending', lang)} ({pendingOrders.length})</span>
        </button>

        {openOrders.map((ord) => (
          <button
            key={ord.id}
            className={`pill ${viewMode === 'take' && activeOrder?.id === ord.id ? 'active' : ''}`}
            onClick={() => {
              onSelectOrder(ord.id);
              setViewMode('take');
            }}
          >
            <span>{ord.label}</span>
            {ord.total > 0 && <span>• {formatRs(ord.total, currency)}</span>}
          </button>
        ))}
      </div>

      {viewMode === 'pending' ? (
        <div className="stack">
          <div className="row-between">
            <h2 style={{ margin: 0, fontSize: '1.05rem' }}>
              Pending Payments ({pendingOrders.length})
            </h2>
            <button className="btn-sm btn-outline" onClick={() => setViewMode('take')}>
              Back to Menu
            </button>
          </div>

          {pendingOrders.length === 0 ? (
            <div className="empty-state card">
              <p style={{ fontWeight: 700, marginBottom: 4 }}>No pending payments</p>
              <p className="muted" style={{ margin: 0 }}>
                Orders marked as <strong>Payment Pending</strong> will appear here until paid.
              </p>
            </div>
          ) : (
            pendingOrders.map((ord) => (
              <div key={ord.id} className="card stack">
                <div className="row-between">
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>
                      #{ord.orderNumber} • {ord.label}
                    </div>
                    <div className="muted">
                      Pending since {formatTimeOnly(ord.pendingAt ?? ord.createdAt)}
                    </div>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--warning)' }}>
                    {formatRs(ord.total, currency)}
                  </div>
                </div>

                <div className="muted">
                  {ord.items.map((it) => `${it.qty}× ${it.name}`).join(', ')}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 8 }}>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={async () => {
                      await onUpdateOrder({ ...ord, status: 'open' });
                      onSelectOrder(ord.id);
                      setViewMode('take');
                    }}
                  >
                    Edit Dishes
                  </button>
                  <button
                    className="btn btn-success btn-sm"
                    onClick={() => {
                      setPaymentMethod('Cash');
                      setPayingOrder(ord);
                    }}
                  >
                    <CheckCircle2 size={16} />
                    <span>{t('paymentDone', lang)}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <>
          {availableMenu.length === 0 ? (
            <div className="empty-state card">
              <p style={{ fontWeight: 700, marginBottom: 6 }}>Your menu is empty</p>
              <p className="muted" style={{ marginBottom: 14 }}>
                Add dishes manually or upload your PDF / Photo / Excel menu first.
              </p>
              <button className="btn btn-primary" onClick={onGoToMenu}>
                Go to Menu
              </button>
            </div>
          ) : (
            <>
              <input
                className="input"
                placeholder="Search dish..."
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

              {quickPicks.length > 0 && !search.trim() && (
                <div>
                  <div className="field-label">{t('quickPicks', lang)}</div>
                  <div className="pill-row">
                    {quickPicks.map((dish) => (
                      <button
                        key={dish.id}
                        className="pill"
                        style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
                        onClick={() => adjustDishQty(dish, 1)}
                      >
                        + {dish.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="dish-grid">
                {filteredMenu.map((dish) => {
                  const qty = getQtyInOrder(dish.id);
                  return (
                    <div
                      key={dish.id}
                      className={`dish-card ${qty > 0 ? 'in-cart' : ''}`}
                      onClick={() => adjustDishQty(dish, 1)}
                    >
                      <div>
                        <div className="dish-name">{dish.name}</div>
                        <div className="dish-cat">{dish.category}</div>
                      </div>
                      <div className="row-between">
                        <span className="dish-price">{formatRs(dish.price, currency)}</span>
                        {qty > 0 && (
                          <div
                            className="qty-stepper"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              className="qty-btn"
                              onClick={() => adjustDishQty(dish, -1)}
                              aria-label={`Remove ${dish.name}`}
                            >
                              -
                            </button>
                            <span style={{ fontWeight: 800, minWidth: 18, textAlign: 'center' }}>
                              {qty}
                            </span>
                            <button
                              className="qty-btn"
                              onClick={() => adjustDishQty(dish, 1)}
                              aria-label={`Add ${dish.name}`}
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}

      {/* Sticky Total Bar */}
      {viewMode === 'take' && activeOrder && activeItemCount > 0 && (
        <div className="sticky-order-bar" onClick={() => setShowCheckout(true)}>
          <div>
            <div style={{ fontSize: '0.78rem', opacity: 0.85 }}>
              {activeOrder.label} • {activeItemCount} items
            </div>
            <div style={{ fontSize: '1.2rem', fontWeight: 800 }}>
              Total: {formatRs(activeTotals.total, currency)}
            </div>
          </div>
          <button className="btn btn-success btn-sm" style={{ minHeight: 42 }}>
            <ShoppingBag size={17} />
            <span>{t('viewPay', lang)}</span>
          </button>
        </div>
      )}

      {/* New Order Modal */}
      {showNewOrderModal && (
        <div className="modal-backdrop" onClick={() => setShowNewOrderModal(false)}>
          <div className="modal-sheet stack" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Start New Order</h2>
              <button className="btn-sm btn-outline" onClick={() => setShowNewOrderModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="pill-row">
              {['Table 1', 'Table 2', 'Table 3', 'Takeaway', 'Delivery'].map((preset) => (
                <button
                  key={preset}
                  className="pill"
                  onClick={() => handleStartNewOrder(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div>
              <label className="field-label">Or enter Customer / Table Name</label>
              <input
                className="input"
                placeholder="e.g. Ali, Table 4, Family"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
              />
            </div>

            <button
              className="btn btn-primary"
              onClick={() => handleStartNewOrder(newLabel.trim() || `Order #${orders.length + 1}`)}
            >
              Start Order
            </button>
          </div>
        </div>
      )}

      {/* Order Summary / Checkout Sheet */}
      {showCheckout && activeOrder && (
        <div className="modal-backdrop" onClick={() => setShowCheckout(false)}>
          <div className="modal-sheet stack" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                #{activeOrder.orderNumber} • {activeOrder.label}
              </h2>
              <button className="btn-sm btn-outline" onClick={() => setShowCheckout(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="stack" style={{ maxHeight: '35dvh', overflowY: 'auto' }}>
              {activeOrder.items.map((it) => {
                const menuRef = menuItems.find((m) => m.id === it.menuItemId);
                return (
                  <div key={it.menuItemId} className="row-between card" style={{ padding: 10 }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{it.name}</div>
                      <div className="muted">
                        {formatRs(it.price, currency)} × {it.qty}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontWeight: 800 }}>
                        {formatRs(it.price * it.qty, currency)}
                      </span>
                      {menuRef && (
                        <div className="qty-stepper">
                          <button
                            className="qty-btn"
                            onClick={() => adjustDishQty(menuRef, -1)}
                          >
                            -
                          </button>
                          <button
                            className="qty-btn"
                            onClick={() => adjustDishQty(menuRef, 1)}
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="row-between">
              <label className="field-label" style={{ margin: 0 }}>Discount ({currency})</label>
              <input
                className="input"
                type="number"
                min={0}
                style={{ width: 120, minHeight: 38 }}
                value={activeOrder.discount || ''}
                placeholder="0"
                onChange={(e) =>
                  onUpdateOrder({
                    ...activeOrder,
                    discount: Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />
            </div>

            <div>
              <label className="field-label">Payment Method (when paid)</label>
              <div className="pill-row">
                {(['Cash', 'Online', 'Card'] as PaymentMethod[]).map((method) => (
                  <button
                    key={method}
                    className={`pill ${paymentMethod === method ? 'active' : ''}`}
                    onClick={() => setPaymentMethod(method)}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            <div className="card row-between" style={{ background: 'var(--surface-alt)' }}>
              <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>{t('totalToTell', lang)}</span>
              <span style={{ fontWeight: 900, fontSize: '1.35rem', color: 'var(--primary)' }}>
                {formatRs(activeTotals.total, currency)}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                className="btn btn-warning"
                onClick={async () => {
                  await onMarkPending(activeOrder.id);
                  setShowCheckout(false);
                }}
              >
                <Clock size={18} />
                <span>{t('paymentPending', lang)}</span>
              </button>
              <button
                className="btn btn-success"
                onClick={async () => {
                  await onMarkPaid(activeOrder.id, paymentMethod);
                  setShowCheckout(false);
                }}
              >
                <CheckCircle2 size={18} />
                <span>{t('paymentDone', lang)}</span>
              </button>
            </div>

            <button
              className="btn btn-outline btn-sm"
              style={{ color: 'var(--danger)', borderColor: 'var(--danger-light)' }}
              onClick={async () => {
                await onDeleteOrder(activeOrder.id);
                setShowCheckout(false);
              }}
            >
              <Trash2 size={16} />
              <span>Cancel / Delete Order</span>
            </button>
          </div>
        </div>
      )}

      {/* Quick Pay Modal for Pending Orders */}
      {payingOrder && (
        <div className="modal-backdrop" onClick={() => setPayingOrder(null)}>
          <div className="modal-sheet stack" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Complete Payment • #{payingOrder.orderNumber}</h2>
              <button className="btn-sm btn-outline" onClick={() => setPayingOrder(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="card row-between" style={{ background: 'var(--surface-alt)' }}>
              <span style={{ fontWeight: 700 }}>{payingOrder.label}</span>
              <span style={{ fontWeight: 900, fontSize: '1.25rem', color: 'var(--primary)' }}>
                {formatRs(payingOrder.total, currency)}
              </span>
            </div>

            <div className="pill-row">
              {(['Cash', 'Online', 'Card'] as PaymentMethod[]).map((method) => (
                <button
                  key={method}
                  className={`pill ${paymentMethod === method ? 'active' : ''}`}
                  onClick={() => setPaymentMethod(method)}
                >
                  {method}
                </button>
              ))}
            </div>

            <button
              className="btn btn-success"
              onClick={async () => {
                await onMarkPaid(payingOrder.id, paymentMethod);
                setPayingOrder(null);
              }}
            >
              <CheckCircle2 size={18} />
              <span>Confirm Payment Done</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
