export type OrderStatus = 'open' | 'pending' | 'paid';

export type PaymentMethod = 'Cash' | 'Online' | 'Card';

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  costPrice?: number;
  available: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  costPrice?: number;
  qty: number;
}

export interface Order {
  id: string;
  orderNumber: number;
  label: string; // e.g., "Table 1", "Takeaway", "Ali"
  status: OrderStatus;
  items: OrderItem[];
  discount: number;
  subtotal: number;
  total: number;
  totalCost: number;
  paymentMethod?: PaymentMethod;
  createdAt: number;
  pendingAt?: number;
  paidAt?: number;
}

export interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string; // YYYY-MM-DD
  notes?: string;
  createdAt: number;
}

export interface AppSettings {
  id: 'main';
  restaurantName: string;
  currency: string;
  nextOrderNumber: number;
  largeText?: boolean;
  language?: 'en' | 'ur';
}

export interface ParsedMenuCandidate {
  id: string;
  name: string;
  category: string;
  price: number;
  costPrice?: number;
  selected: boolean;
}

export interface AppBackupData {
  version: 1;
  exportedAt: number;
  settings: AppSettings;
  menuItems: MenuItem[];
  orders: Order[];
  expenses: Expense[];
}
