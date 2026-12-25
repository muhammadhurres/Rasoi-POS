import { useCallback, useEffect, useState } from 'react';
import { UtensilsCrossed, BookOpen, History, BarChart3, Download } from 'lucide-react';
import type { AppSettings, Expense, MenuItem, Order, PaymentMethod } from './types/pos';
import { t } from './utils/i18n';
import {
  bulkImportMenuItems,
  createOrder,
  deleteExpense,
  deleteMenuItem,
  deleteOrder,
  getAllExpenses,
  getAllMenuItems,
  getAllOrders,
  getSettings,
  markOrderPaid,
  markOrderPending,
  saveExpense,
  saveMenuItem,
  updateOrder,
  updateSettings,
} from './db/storage';
import { OrderTab } from './components/OrderTab';
import { MenuTab } from './components/MenuTab';
import { HistoryTab } from './components/HistoryTab';
import { FinanceTab } from './components/FinanceTab';

type Tab = 'order' | 'menu' | 'history' | 'finance';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [tab, setTab] = useState<Tab>('order');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [settings, setSettings] = useState<AppSettings>({
    id: 'main',
    restaurantName: 'Rasoi POS',
    currency: 'Rs',
    nextOrderNumber: 1,
  });
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [s, m, o, e] = await Promise.all([
        getSettings(),
        getAllMenuItems(),
        getAllOrders(),
        getAllExpenses(),
      ]);
      setSettings(s);
      setMenuItems(m);
      setOrders(o);
      setExpenses(e);
      setLoadError(null);
    } catch (error) {
      console.error('Failed to load restaurant data', error);
      setLoadError('Could not load saved restaurant data on this device. Retry before continuing.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const lang = settings.language ?? 'en';
  const pendingCount = orders.filter((o) => o.status === 'pending').length;

  return (
    <div className={`app-shell ${settings.largeText ? 'large-ui' : ''}`}>
      <header className="top-header">
        <h1>{settings.restaurantName || 'Rasoi POS'}</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {installPrompt && (
            <button
              className="install-btn"
              onClick={async () => {
                await installPrompt.prompt();
                setInstallPrompt(null);
              }}
            >
              <Download size={13} />
              <span>{t('installApp', lang)}</span>
            </button>
          )}
          <a
            href="./"
            target="_blank"
            rel="noopener noreferrer"
            className="muted"
            style={{ fontSize: '0.78rem', fontWeight: 700, textDecoration: 'none' }}
          >
            About
          </a>
          <span className="badge-private">Device Private</span>
        </div>
      </header>

      <main className="main-content">
        {loading ? (
          <div className="empty-state">Loading your restaurant data...</div>
        ) : loadError ? (
          <div className="empty-state card" role="alert">
            <p style={{ fontWeight: 700, marginBottom: 8 }}>{loadError}</p>
            <button
              className="btn btn-primary"
              onClick={() => {
                setLoading(true);
                void loadAll();
              }}
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {tab === 'order' && (
              <OrderTab
                menuItems={menuItems}
                orders={orders}
                activeOrderId={activeOrderId}
                currency={settings.currency}
                lang={lang}
                onSelectOrder={setActiveOrderId}
                onCreateOrder={async (label) => {
                  const created = await createOrder(label);
                  await loadAll();
                  setActiveOrderId(created.id);
                  return created;
                }}
                onUpdateOrder={async (order) => {
                  await updateOrder(order);
                  await loadAll();
                }}
                onMarkPending={async (orderId) => {
                  await markOrderPending(orderId);
                  setActiveOrderId(null);
                  await loadAll();
                }}
                onMarkPaid={async (orderId, method: PaymentMethod) => {
                  await markOrderPaid(orderId, method);
                  setActiveOrderId(null);
                  await loadAll();
                }}
                onDeleteOrder={async (orderId) => {
                  await deleteOrder(orderId);
                  setActiveOrderId(null);
                  await loadAll();
                }}
                onGoToMenu={() => setTab('menu')}
              />
            )}

            {tab === 'menu' && (
              <MenuTab
                menuItems={menuItems}
                currency={settings.currency}
                onSaveDish={async (item) => {
                  await saveMenuItem(item);
                  await loadAll();
                }}
                onBulkImport={async (items) => {
                  await bulkImportMenuItems(items);
                  await loadAll();
                }}
                onDeleteDish={async (id) => {
                  await deleteMenuItem(id);
                  await loadAll();
                }}
              />
            )}

            {tab === 'history' && (
              <HistoryTab orders={orders} currency={settings.currency} />
            )}

            {tab === 'finance' && (
              <FinanceTab
                orders={orders}
                expenses={expenses}
                currency={settings.currency}
                settings={settings}
                onUpdateSettings={async (patch) => {
                  await updateSettings(patch);
                  await loadAll();
                }}
                onSaveExpense={async (exp) => {
                  await saveExpense(exp);
                  await loadAll();
                }}
                onDeleteExpense={async (id) => {
                  await deleteExpense(id);
                  await loadAll();
                }}
                onDataRestored={loadAll}
              />
            )}
          </>
        )}
      </main>

      <nav className="bottom-nav">
        <button
          className={`nav-btn ${tab === 'order' ? 'active' : ''}`}
          onClick={() => setTab('order')}
        >
          <UtensilsCrossed size={20} />
          <span>{t('order', lang)}</span>
          {pendingCount > 0 && <span className="nav-badge">{pendingCount}</span>}
        </button>

        <button
          className={`nav-btn ${tab === 'menu' ? 'active' : ''}`}
          onClick={() => setTab('menu')}
        >
          <BookOpen size={20} />
          <span>{t('menu', lang)}</span>
        </button>

        <button
          className={`nav-btn ${tab === 'history' ? 'active' : ''}`}
          onClick={() => setTab('history')}
        >
          <History size={20} />
          <span>{t('history', lang)}</span>
        </button>

        <button
          className={`nav-btn ${tab === 'finance' ? 'active' : ''}`}
          onClick={() => setTab('finance')}
        >
          <BarChart3 size={20} />
          <span>{t('finance', lang)}</span>
        </button>
      </nav>
    </div>
  );
}

export default App;
