import { describe, expect, it } from 'vitest';
import { calculateFinanceSummary } from '../utils/financeCalc';
import type { Expense, Order } from '../types/pos';

const NOW = new Date(2026, 11, 25, 14, 0, 0).getTime();

const sampleOrders: Order[] = [
  {
    id: 'o1',
    orderNumber: 1,
    label: 'Table 1',
    status: 'paid',
    items: [{ menuItemId: 'm1', name: 'Biryani', price: 500, costPrice: 250, qty: 2 }],
    discount: 0,
    subtotal: 1000,
    total: 1000,
    totalCost: 500,
    paymentMethod: 'Cash',
    createdAt: NOW - 3600_000,
    paidAt: NOW - 1800_000,
  },
  {
    id: 'o2',
    orderNumber: 2,
    label: 'Takeaway',
    status: 'pending',
    items: [{ menuItemId: 'm2', name: 'Karahi', price: 1500, qty: 1 }],
    discount: 0,
    subtotal: 1500,
    total: 1500,
    totalCost: 0,
    createdAt: NOW - 900_000,
    pendingAt: NOW - 600_000,
  },
];

const sampleExpenses: Expense[] = [
  {
    id: 'e1',
    title: 'Gas Cylinder',
    category: 'Gas / Fuel',
    amount: 200,
    date: '2026-12-25',
    createdAt: NOW,
  },
];

describe('calculateFinanceSummary', () => {
  it('computes sales, cash/online/card breakdown, dish costs, expenses, net profit, and pending totals', () => {
    const summary = calculateFinanceSummary(sampleOrders, sampleExpenses, 'today', NOW);
    expect(summary.totalSales).toBe(1000);
    expect(summary.cashSales).toBe(1000);
    expect(summary.onlineSales).toBe(0);
    expect(summary.cardSales).toBe(0);
    expect(summary.totalDishCost).toBe(500);
    expect(summary.totalExpenses).toBe(200);
    expect(summary.netProfit).toBe(300);
    expect(summary.paidOrderCount).toBe(1);
    expect(summary.pendingOrderCount).toBe(1);
    expect(summary.pendingAmount).toBe(1500);
    expect(summary.topDishes[0]).toEqual({ name: 'Biryani', qty: 2, revenue: 1000 });
  });

  it('works cleanly when no dish costs or expenses are entered', () => {
    const noCostOrder: Order = { ...sampleOrders[0], totalCost: 0 };
    const summary = calculateFinanceSummary([noCostOrder], [], 'today', NOW);
    expect(summary.hasDishCosts).toBe(false);
    expect(summary.hasExpenses).toBe(false);
    expect(summary.netProfit).toBe(1000);
  });
});
