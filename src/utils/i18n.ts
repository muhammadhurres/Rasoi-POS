export type AppLanguage = 'en' | 'ur';

const LABELS = {
  order: { en: 'Order', ur: 'آرڈر' },
  menu: { en: 'Menu', ur: 'مینیو' },
  history: { en: 'History', ur: 'ہسٹری' },
  finance: { en: 'Finance', ur: 'حساب' },
  newOrder: { en: 'New Order', ur: 'نیا آرڈر' },
  pending: { en: 'Pending', ur: 'باقی' },
  paymentDone: { en: 'Payment Done', ur: 'ادائیگی ہو گئی' },
  paymentPending: { en: 'Payment Pending', ur: 'ادائیگی باقی' },
  viewPay: { en: 'View / Pay', ur: 'بل / ادائیگی' },
  totalToTell: { en: 'Total to Tell Customer', ur: 'کل بل' },
  totalSales: { en: 'Total Sales', ur: 'کل فروخت' },
  netProfit: { en: 'Net Profit', ur: 'خالص منافع' },
  expenses: { en: 'Expenses', ur: 'اخراجات' },
  dishCosts: { en: 'Dish Costs', ur: 'لاگت' },
  addDish: { en: 'Add Dish', ur: 'ڈش شامل کریں' },
  importFile: { en: 'Import File', ur: 'فائل اپلوڈ' },
  addExpense: { en: 'Add Expense', ur: 'خرچ لکھیں' },
  quickPicks: { en: 'Quick Picks (Most Sold)', ur: 'زیادہ بکنے والی ڈشز' },
  installApp: { en: 'Install App', ur: 'ایپ انسٹال کریں' },
} as const;

export type LabelKey = keyof typeof LABELS;

export function t(key: LabelKey, lang: AppLanguage = 'en'): string {
  return LABELS[key][lang];
}
