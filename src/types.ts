export type AppTab = 'today' | 'catalog' | 'credit' | 'profit' | 'guide' | 'settings';

export type LanguageCode = 'en' | 'es' | 'hi' | 'ar' | 'fr' | 'id' | 'pt' | 'sw';

export type PaymentStatus = 'paid' | 'partial' | 'unpaid';

export type PaymentMethod = 'cash' | 'transfer' | 'mobile' | 'card' | 'other';

export type ExpenseCategory =
  | 'supplies'
  | 'transport'
  | 'packaging'
  | 'rent'
  | 'staff'
  | 'marketing'
  | 'other';

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  method: PaymentMethod;
  date: string;
  note?: string;
}

export interface CurrencyInfo {
  code: string;
  symbol: string;
  name: string;
  locale: string;
  decimals: number;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  costPrice?: number;
  category: string;
  unit?: string;
  description?: string;
  stock: number | null;
  imageUrl?: string;
  active: boolean;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  note?: string;
  createdAt: string;
}

export interface SaleItem {
  productId?: string;
  name: string;
  unitPrice: number;
  unitCost?: number;
  quantity: number;
}

export interface PaymentEntry {
  id: string;
  amount: number;
  method: PaymentMethod;
  date: string;
  note?: string;
}

export interface Sale {
  id: string;
  receiptNumber: string;
  date: string;
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  taxPercent: number;
  taxAmount: number;
  total: number;
  amountPaid: number;
  payments: PaymentEntry[];
  note?: string;
}

export interface ShopSettings {
  shopName: string;
  ownerName: string;
  phone: string;
  location: string;
  currencyCode: string;
  language?: LanguageCode;
  defaultTaxPercent: number;
  paymentInstructions: string;
  receiptFooter: string;
  showAttribution: boolean;
}

export interface AppState {
  settings: ShopSettings;
  products: Product[];
  customers: Customer[];
  sales: Sale[];
  expenses?: Expense[];
  onboardingDone?: boolean;
  shopConfigured?: boolean;
  guideBannerDismissed?: boolean;
}

export interface SharedCatalogPayload {
  n: string; // shopName
  p: string; // phone
  l: string; // location
  c: string; // currencyCode
  i: string; // paymentInstructions
  items: Array<{
    id: string;
    name: string;
    price: number;
    category: string;
    unit?: string;
    desc?: string;
  }>;
}

export interface SharedOrderPayload {
  s?: string; // shopName
  n: string; // buyerName
  t?: string; // note / address
  c: string; // currencyCode
  items: Array<{
    id?: string;
    name: string;
    price: number;
    qty: number;
  }>;
}

