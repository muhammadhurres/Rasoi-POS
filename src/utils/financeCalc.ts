import type { Expense, Order } from '../types/pos';
import { toYMD } from './dateTime';

export type FinancePeriod = 'today' | 'week' | 'month' | 'all';

export interface TopDishStat {
  name: string;
  qty: number;
  revenue: number;
}

export interface FinanceSummary {
  totalSales: number;
  cashSales: number;
  onlineSales: number;
  cardSales: number;
  totalDiscounts: number;
  totalDishCost: number;
  totalExpenses: number;
  netProfit: number;
  paidOrderCount: number;
  pendingOrderCount: number;
  pendingAmount: number;
  hasDishCosts: boolean;
  hasExpenses: boolean;
  topDishes: TopDishStat[];
}

export function isWithinPeriod(ts: number, period: FinancePeriod, now = Date.now()): boolean {
  if (period === 'all') return true;
  const target = new Date(ts);
  const ref = new Date(now);

  if (period === 'today') {
    return toYMD(ts) === toYMD(now);
  }
  if (period === 'week') {
    const startOfToday = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate()).getTime();
    const sevenDaysAgo = startOfToday - 6 * 24 * 60 * 60 * 1000;
    return ts >= sevenDaysAgo && ts <= now;
  }
  if (period === 'month') {
    return target.getFullYear() === ref.getFullYear() && target.getMonth() === ref.getMonth();
  }
  return true;
}

export function isExpenseWithinPeriod(dateStr: string, period: FinancePeriod, now = Date.now()): boolean {
  if (period === 'all') return true;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return false;
  const ts = new Date(y, m - 1, d, 12, 0, 0).getTime();
  return isWithinPeriod(ts, period, now);
}

export function calculateFinanceSummary(
  orders: Order[],
  expenses: Expense[],
  period: FinancePeriod,
  now = Date.now(),
): FinanceSummary {
  const paidOrders = orders.filter(
    (o) => o.status === 'paid' && isWithinPeriod(o.paidAt ?? o.createdAt, period, now),
  );
  const pendingOrders = orders.filter((o) => o.status === 'pending');

  const periodExpenses = expenses.filter((e) => isExpenseWithinPeriod(e.date, period, now));

  let totalSales = 0;
  let cashSales = 0;
  let onlineSales = 0;
  let cardSales = 0;
  let totalDiscounts = 0;
  let totalDishCost = 0;
  let hasDishCosts = false;

  const dishMap = new Map<string, TopDishStat>();

  for (const order of paidOrders) {
    totalSales += order.total;
    if (order.paymentMethod === 'Online') {
      onlineSales += order.total;
    } else if (order.paymentMethod === 'Card') {
      cardSales += order.total;
    } else {
      cashSales += order.total;
    }
    totalDiscounts += order.discount || 0;
    if (order.totalCost > 0) {
      hasDishCosts = true;
      totalDishCost += order.totalCost;
    }
    for (const item of order.items) {
      const existing = dishMap.get(item.name) ?? { name: item.name, qty: 0, revenue: 0 };
      existing.qty += item.qty;
      existing.revenue += item.price * item.qty;
      dishMap.set(item.name, existing);
    }
  }

  const totalExpenses = periodExpenses.reduce((sum, e) => sum + e.amount, 0);
  const hasExpenses = periodExpenses.length > 0;
  const netProfit = totalSales - totalDishCost - totalExpenses;
  const pendingAmount = pendingOrders.reduce((sum, o) => sum + o.total, 0);

  const topDishes = Array.from(dishMap.values())
    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
    .slice(0, 5);

  return {
    totalSales,
    cashSales,
    onlineSales,
    cardSales,
    totalDiscounts,
    totalDishCost,
    totalExpenses,
    netProfit,
    paidOrderCount: paidOrders.length,
    pendingOrderCount: pendingOrders.length,
    pendingAmount,
    hasDishCosts,
    hasExpenses,
    topDishes,
  };
}
