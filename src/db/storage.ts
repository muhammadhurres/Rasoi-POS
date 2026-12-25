import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AppBackupData,
  AppSettings,
  Expense,
  MenuItem,
  Order,
  OrderItem,
  PaymentMethod,
} from '../types/pos';

interface RestaurantPosDB extends DBSchema {
  menuItems: {
    key: string;
    value: MenuItem;
    indexes: { 'by-category': string };
  };
  orders: {
    key: string;
    value: Order;
    indexes: { 'by-status': string; 'by-createdAt': number };
  };
  expenses: {
    key: string;
    value: Expense;
    indexes: { 'by-date': string };
  };
  settings: {
    key: string;
    value: AppSettings;
  };
}

const DB_NAME = 'restaurant_pos_private_db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<RestaurantPosDB>> | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isOptionalNonNegativeNumber(value: unknown): boolean {
  return value === undefined || isFiniteNonNegativeNumber(value);
}

function isBackupMenuItem(value: unknown): value is MenuItem {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.category === 'string' &&
    isFiniteNonNegativeNumber(value.price) &&
    isOptionalNonNegativeNumber(value.costPrice) &&
    typeof value.available === 'boolean' &&
    isFiniteNonNegativeNumber(value.createdAt) &&
    isFiniteNonNegativeNumber(value.updatedAt)
  );
}

function isBackupOrderItem(value: unknown): value is OrderItem {
  return (
    isRecord(value) &&
    typeof value.menuItemId === 'string' &&
    typeof value.name === 'string' &&
    isFiniteNonNegativeNumber(value.price) &&
    isOptionalNonNegativeNumber(value.costPrice) &&
    typeof value.qty === 'number' &&
    Number.isInteger(value.qty) &&
    value.qty > 0
  );
}

function isBackupOrder(value: unknown): value is Order {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.orderNumber === 'number' &&
    Number.isInteger(value.orderNumber) &&
    value.orderNumber > 0 &&
    typeof value.label === 'string' &&
    (value.status === 'open' || value.status === 'pending' || value.status === 'paid') &&
    Array.isArray(value.items) &&
    value.items.every(isBackupOrderItem) &&
    isFiniteNonNegativeNumber(value.discount) &&
    isFiniteNonNegativeNumber(value.subtotal) &&
    isFiniteNonNegativeNumber(value.total) &&
    isFiniteNonNegativeNumber(value.totalCost) &&
    (value.paymentMethod === undefined ||
      value.paymentMethod === 'Cash' ||
      value.paymentMethod === 'Online' ||
      value.paymentMethod === 'Card') &&
    isFiniteNonNegativeNumber(value.createdAt) &&
    isOptionalNonNegativeNumber(value.pendingAt) &&
    isOptionalNonNegativeNumber(value.paidAt)
  );
}

function isBackupExpense(value: unknown): value is Expense {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.category === 'string' &&
    isFiniteNonNegativeNumber(value.amount) &&
    typeof value.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value.date) &&
    (value.notes === undefined || typeof value.notes === 'string') &&
    isFiniteNonNegativeNumber(value.createdAt)
  );
}

function isAppBackupData(value: unknown): value is AppBackupData {
  if (!isRecord(value) || !isRecord(value.settings)) return false;
  const settings = value.settings;
  return (
    value.version === 1 &&
    isFiniteNonNegativeNumber(value.exportedAt) &&
    settings.id === 'main' &&
    typeof settings.restaurantName === 'string' &&
    typeof settings.currency === 'string' &&
    typeof settings.nextOrderNumber === 'number' &&
    Number.isInteger(settings.nextOrderNumber) &&
    settings.nextOrderNumber > 0 &&
    (settings.largeText === undefined || typeof settings.largeText === 'boolean') &&
    (settings.language === undefined || settings.language === 'en' || settings.language === 'ur') &&
    Array.isArray(value.menuItems) &&
    value.menuItems.every(isBackupMenuItem) &&
    Array.isArray(value.orders) &&
    value.orders.every(isBackupOrder) &&
    Array.isArray(value.expenses) &&
    value.expenses.every(isBackupExpense)
  );
}

export function resetDbCacheForTests(): void {
  dbPromise = null;
}

export async function getDB(): Promise<IDBPDatabase<RestaurantPosDB>> {
  if (!dbPromise) {
    dbPromise = openDB<RestaurantPosDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('menuItems')) {
          const menuStore = db.createObjectStore('menuItems', { keyPath: 'id' });
          menuStore.createIndex('by-category', 'category');
        }
        if (!db.objectStoreNames.contains('orders')) {
          const orderStore = db.createObjectStore('orders', { keyPath: 'id' });
          orderStore.createIndex('by-status', 'status');
          orderStore.createIndex('by-createdAt', 'createdAt');
        }
        if (!db.objectStoreNames.contains('expenses')) {
          const expenseStore = db.createObjectStore('expenses', { keyPath: 'id' });
          expenseStore.createIndex('by-date', 'date');
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

// --- Settings ---
export async function getSettings(): Promise<AppSettings> {
  const db = await getDB();
  const existing = await db.get('settings', 'main');
  if (existing) return existing;
  const initial: AppSettings = {
    id: 'main',
    restaurantName: 'My Restaurant',
    currency: 'Rs',
    nextOrderNumber: 1,
  };
  await db.put('settings', initial);
  return initial;
}

export async function updateSettings(patch: Partial<Omit<AppSettings, 'id'>>): Promise<AppSettings> {
  const db = await getDB();
  const current = await getSettings();
  const updated: AppSettings = { ...current, ...patch, id: 'main' };
  await db.put('settings', updated);
  return updated;
}

// --- Menu Items ---
export async function getAllMenuItems(): Promise<MenuItem[]> {
  const db = await getDB();
  const items = await db.getAll('menuItems');
  return items.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
}

export async function saveMenuItem(
  input: Omit<MenuItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
): Promise<MenuItem> {
  const db = await getDB();
  const now = Date.now();
  const existing = input.id ? await db.get('menuItems', input.id) : undefined;
  const item: MenuItem = {
    id: input.id || createId('dish'),
    name: input.name.trim(),
    category: input.category.trim() || 'Main',
    price: Math.max(0, Number(input.price) || 0),
    costPrice:
      input.costPrice !== undefined && input.costPrice !== null && !Number.isNaN(Number(input.costPrice))
        ? Math.max(0, Number(input.costPrice))
        : undefined,
    available: input.available ?? true,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await db.put('menuItems', item);
  return item;
}

export async function bulkImportMenuItems(
  items: Array<{ name: string; category: string; price: number; costPrice?: number }>,
): Promise<MenuItem[]> {
  const db = await getDB();
  const tx = db.transaction('menuItems', 'readwrite');
  const now = Date.now();
  const saved: MenuItem[] = [];
  for (const raw of items) {
    const item: MenuItem = {
      id: createId('dish'),
      name: raw.name.trim(),
      category: raw.category.trim() || 'Imported',
      price: Math.max(0, Number(raw.price) || 0),
      costPrice:
        raw.costPrice !== undefined && !Number.isNaN(Number(raw.costPrice))
          ? Math.max(0, Number(raw.costPrice))
          : undefined,
      available: true,
      createdAt: now,
      updatedAt: now,
    };
    await tx.store.put(item);
    saved.push(item);
  }
  await tx.done;
  return saved;
}

export async function deleteMenuItem(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('menuItems', id);
}

// --- Orders ---
export function computeOrderTotals(items: OrderItem[], discount = 0) {
  const subtotal = items.reduce((sum, it) => sum + it.price * it.qty, 0);
  const totalCost = items.reduce((sum, it) => sum + (it.costPrice ?? 0) * it.qty, 0);
  const safeDiscount = Math.max(0, Math.min(subtotal, discount));
  const total = Math.max(0, subtotal - safeDiscount);
  return { subtotal, discount: safeDiscount, total, totalCost };
}

export async function getAllOrders(): Promise<Order[]> {
  const db = await getDB();
  const orders = await db.getAll('orders');
  return orders.sort((a, b) => b.createdAt - a.createdAt);
}

export async function createOrder(label: string): Promise<Order> {
  const db = await getDB();
  const settings = await getSettings();
  const orderNumber = settings.nextOrderNumber;
  await updateSettings({ nextOrderNumber: orderNumber + 1 });

  const order: Order = {
    id: createId('ord'),
    orderNumber,
    label: label.trim() || `Order #${orderNumber}`,
    status: 'open',
    items: [],
    discount: 0,
    subtotal: 0,
    total: 0,
    totalCost: 0,
    createdAt: Date.now(),
  };
  await db.put('orders', order);
  return order;
}

export async function updateOrder(order: Order): Promise<Order> {
  const db = await getDB();
  const totals = computeOrderTotals(order.items, order.discount);
  const updated: Order = { ...order, ...totals };
  await db.put('orders', updated);
  return updated;
}

export async function markOrderPending(orderId: string): Promise<Order | undefined> {
  const db = await getDB();
  const order = await db.get('orders', orderId);
  if (!order) return undefined;
  const updated: Order = {
    ...order,
    status: 'pending',
    pendingAt: order.pendingAt ?? Date.now(),
  };
  await db.put('orders', updated);
  return updated;
}

export async function markOrderPaid(
  orderId: string,
  paymentMethod: PaymentMethod = 'Cash',
): Promise<Order | undefined> {
  const db = await getDB();
  const order = await db.get('orders', orderId);
  if (!order) return undefined;
  const updated: Order = {
    ...order,
    status: 'paid',
    paymentMethod,
    paidAt: Date.now(),
  };
  await db.put('orders', updated);
  return updated;
}

export async function deleteOrder(orderId: string): Promise<void> {
  const db = await getDB();
  await db.delete('orders', orderId);
}

// --- Expenses ---
export async function getAllExpenses(): Promise<Expense[]> {
  const db = await getDB();
  const expenses = await db.getAll('expenses');
  return expenses.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

export async function saveExpense(
  input: Omit<Expense, 'id' | 'createdAt'> & { id?: string },
): Promise<Expense> {
  const db = await getDB();
  const existing = input.id ? await db.get('expenses', input.id) : undefined;
  const expense: Expense = {
    id: input.id || createId('exp'),
    title: input.title.trim(),
    category: input.category.trim() || 'Other',
    amount: Math.max(0, Number(input.amount) || 0),
    date: input.date,
    notes: input.notes?.trim() || undefined,
    createdAt: existing?.createdAt ?? Date.now(),
  };
  await db.put('expenses', expense);
  return expense;
}

export async function deleteExpense(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('expenses', id);
}

// --- Backup & Restore ---
export async function exportBackupJson(): Promise<AppBackupData> {
  const [settings, menuItems, orders, expenses] = await Promise.all([
    getSettings(),
    getAllMenuItems(),
    getAllOrders(),
    getAllExpenses(),
  ]);
  return {
    version: 1,
    exportedAt: Date.now(),
    settings,
    menuItems,
    orders,
    expenses,
  };
}

export async function importBackupJson(data: unknown): Promise<void> {
  if (!isAppBackupData(data)) {
    throw new Error('Invalid backup file format.');
  }
  const db = await getDB();
  const tx = db.transaction(['settings', 'menuItems', 'orders', 'expenses'], 'readwrite');
  await Promise.all([
    tx.objectStore('settings').clear(),
    tx.objectStore('menuItems').clear(),
    tx.objectStore('orders').clear(),
    tx.objectStore('expenses').clear(),
  ]);
  if (data.settings) {
    await tx.objectStore('settings').put({ ...data.settings, id: 'main' });
  }
  for (const item of data.menuItems || []) {
    await tx.objectStore('menuItems').put(item);
  }
  for (const order of data.orders || []) {
    await tx.objectStore('orders').put(order);
  }
  for (const exp of data.expenses || []) {
    await tx.objectStore('expenses').put(exp);
  }
  await tx.done;
}
