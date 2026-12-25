import { beforeEach, describe, expect, it } from 'vitest';
import 'fake-indexeddb/auto';
import {
  createOrder,
  exportBackupJson,
  getAllMenuItems,
  getAllOrders,
  importBackupJson,
  markOrderPaid,
  markOrderPending,
  resetDbCacheForTests,
  saveExpense,
  saveMenuItem,
  updateOrder,
} from '../db/storage';

describe('IndexedDB private storage', () => {
  beforeEach(() => {
    resetDbCacheForTests();
  });

  it('supports menu CRUD, open -> pending -> paid order lifecycle, and backup/restore', async () => {
    const dish = await saveMenuItem({
      name: 'Chicken Karahi',
      category: 'Karahi',
      price: 1800,
      costPrice: 1000,
      available: true,
    });

    const items = await getAllMenuItems();
    expect(items.some((i) => i.id === dish.id)).toBe(true);
    await expect(importBackupJson({ version: 1 })).rejects.toThrow('Invalid backup file format.');
    expect(await getAllMenuItems()).toEqual([dish]);

    const order = await createOrder('Table 1');
    await updateOrder({
      ...order,
      items: [{ menuItemId: dish.id, name: dish.name, price: dish.price, costPrice: dish.costPrice, qty: 2 }],
    });

    const pending = await markOrderPending(order.id);
    expect(pending?.status).toBe('pending');
    expect(pending?.total).toBe(3600);

    const paid = await markOrderPaid(order.id, 'Cash');
    expect(paid?.status).toBe('paid');
    expect(paid?.paymentMethod).toBe('Cash');

    await saveExpense({
      title: 'Tomatoes',
      category: 'Groceries',
      amount: 400,
      date: '2026-12-25',
    });

    const backup = await exportBackupJson();
    expect(backup.orders.length).toBeGreaterThanOrEqual(1);
    expect(backup.expenses.length).toBeGreaterThanOrEqual(1);

    await importBackupJson(backup);
    const restoredOrders = await getAllOrders();
    expect(restoredOrders.some((o) => o.id === order.id && o.status === 'paid')).toBe(true);
  });
});
