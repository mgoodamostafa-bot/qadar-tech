export interface Category {
  id: string;
  name: string;
  description: string;
  color?: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  quantity: number; // Stored in the smallest unit, or main unit? Let's keep it as main unit, and subQuantity for remaining? No, best practice: quantity is MAIN unit. Wait, no, easiest is to keep quantity as Main unit, but allow decimals, OR quantity is stored in sub-units. Let's add multiple fields.
  wholesalePrice: number; // Price for Main Unit
  retailPrice: number; // Price for Main Unit
  minimumPrice?: number; // Minimum selling price for Main Unit
  unit?: string; // e.g., 'كرتونة'
  subUnit?: string; // e.g., 'قطعة'
  conversionFactor?: number; // How many subUnits in one unit
  subUnitWholesalePrice?: number;
  subUnitRetailPrice?: number;
  subUnitMinimumPrice?: number; // Minimum selling price for Sub Unit
  reorderLevel: number;
  barcode: string;
  expiryDate?: string;
  createdAt: string;
  image?: string;
  storeBalances?: Record<string, number>; // Maps storeId to quantity
  reservedQuantity?: number; // Quantity reserved for pending orders
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  discount: number;
  unit?: string;
  selectedUnit?: string;
  isSubUnit?: boolean;
}

export interface Sale {
  id: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid: number;
  remaining: number;
  customerId?: string;
  customerName: string;
  paymentMethod: 'cash' | 'card' | 'transfer' | 'multiple';
  cashierId: string;
  cashierName: string;
  branchId?: string;
  representativeId?: string;
  representativeName?: string;
  representativeCommission?: number;
  notes?: string;
  createdAt: string;
  invoiceNumber?: number;
  previousBalance?: number;
  status?: "pending" | "delivered" | "cancelled";
}

export interface PurchaseItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  retailPrice?: number;
  unit?: string;
}

export interface Purchase {
  id: string;
  supplierId: string;
  supplierName: string;
  items: PurchaseItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid: number;
  remaining: number;
  paymentMethod: 'cash' | 'card' | 'transfer' | 'credit';
  notes?: string;
  createdAt: string;
  dueDate?: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address: string;
  balance: number;
  notes?: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address: string;
  customerType: 'retail' | 'wholesale' | 'vip';
  balance: number;
  loyaltyPoints: number;
  totalPurchases: number;
  visitCount: number;
  notes?: string;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  username: string;
  role: 'admin' | 'manager' | 'cashier' | 'representative';
  phone: string;
  password: string;
  active: boolean;
  permissions: string[];
  createdAt: string;
  lastLogin?: string;
  lastActive?: string; // Track user presence
  representativeId?: string;
}

export interface Representative {
  id: string;
  name: string;
  phone: string;
  commissionRate: number; // percentage
  balance: number; // what we owe them (commissions minus payments)
  transactions: RepresentativeTransaction[];
  notes?: string;
  createdAt: string;
}

export interface RepresentativeTransaction {
  id: string;
  type: 'commission' | 'payment';
  amount: number;
  date: string;
  description: string;
  saleId?: string;
}

export interface LoyaltyTransaction {
  id: string;
  customerId: string;
  type: 'earn' | 'redeem';
  points: number;
  description: string;
  saleId?: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  type: 'rent' | 'salary' | 'utilities' | 'maintenance' | 'supplies' | 'marketing' | 'other';
  amount: number;
  description: string;
  paidTo?: string;
  receipt?: string;
  date: string;
  createdBy: string;
}

export interface Debt {
  id: string;
  type: 'customer' | 'supplier';
  personId: string;
  personName: string;
  amount: number;
  paid: number;
  remaining: number;
  dueDate?: string;
  description: string;
  status: 'pending' | 'partial' | 'paid';
  transactions: DebtTransaction[];
  createdAt: string;
}

export interface DebtTransaction {
  id: string;
  amount: number;
  date: string;
  notes?: string;
}

export interface Damage {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  costPrice: number;
  reason: 'expired' | 'damaged' | 'lost';
  date: string;
  notes?: string;
  createdBy: string;
}

export interface User {
  id: string;
  name: string;
  username: string;
  role: 'admin' | 'manager' | 'cashier' | 'representative';
  phone: string;
  password: string;
  active: boolean;
  permissions: string[];
  createdAt: string;
  lastLogin?: string;
  representativeId?: string;
}

export interface Representative {
  id: string;
  name: string;
  phone: string;
  commissionRate: number; // percentage
  balance: number; // what we owe them (commissions minus payments)
  transactions: RepresentativeTransaction[];
  active: boolean;
  notes?: string;
  createdAt: string;
}

export interface RepresentativeTransaction {
  id: string;
  type: 'commission' | 'payment';
  amount: number;
  saleId?: string;
  date: string;
  notes?: string;
}

export interface Branch {
  id: string;
  name: string;
  address: string;
  phone: string;
  active: boolean;
}

export interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  userId: string;
  userName: string;
  createdAt: string;
}

export interface Store {
  id: string;
  name: string;
  address?: string;
  managerId?: string;
  isMain?: boolean;
  createdAt: string;
}

export interface StockTransfer {
  id: string;
  fromStoreId: string;
  toStoreId: string;
  productId: string;
  productName: string;
  quantity: number;
  date: string;
  status: 'pending' | 'completed' | 'cancelled';
  notes?: string;
  createdBy: string;
}

export interface Account {
  id: string;
  code: string;
  name: string;
  type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  parentId?: string; // For hierarchical chart of accounts
  balance: number;
  isSystem?: boolean; // System accounts like 'Cash', 'Sales', 'COGS' cannot be deleted
  createdAt: string;
}

export interface JournalEntryLine {
  accountId: string;
  accountName: string;
  debit: number;
  credit: number;
  description?: string;
  costCenterId?: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  description: string;
  referenceId?: string; // ID of the sale, purchase, or expense
  referenceType?: 'sale' | 'purchase' | 'expense' | 'manual';
  lines: JournalEntryLine[];
  totalDebit: number;
  totalCredit: number;
  createdBy: string;
}

export interface CostCenter {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
}

export interface CashierShift {
  id: string;
  cashierId: string;
  cashierName: string;
  startTime: string;
  endTime?: string;
  startingCash: number;
  totalSalesCash: number;
  totalExpensesCash: number;
  totalReturnsCash?: number;
  expectedCash: number;
  actualCash?: number;
  difference?: number;
  status: 'open' | 'closed';
  notes?: string;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  loginTime: string;
  logoutTime?: string;
  status: 'pending' | 'approved';
  approvedBy?: string;
  date: string; // YYYY-MM-DD
}

export interface Settings {
  geminiApiKey?: string;
  storeName: string;
  storeAddress: string;
  storePhone: string;
  storeEmail?: string;
  taxNumber?: string;
  logo?: string;
  receiptHeader: string;
  receiptFooter: string;
  currency: string;
  currencySymbol: string;
  enableTaxes?: boolean;
  taxRate: number;
  loyaltyPointsRate: number;
  loyaltyPointsValue: number;
  invoicePrefix: string;
  printInvoice: boolean;
  invoiceSize: '80mm' | '58mm' | 'A4-Dense';
  showStoreNameOnReceipt?: boolean;
  lastInvoiceNumber?: number;
  receiptTemplate?: 'classic' | 'modern' | 'compact';
  receiptColor?: 'slate' | 'blue' | 'emerald' | 'cyan' | 'purple';
  showCashierName?: boolean;
  showBarcode?: boolean;
  showCustomerBalance?: boolean;
  receiptNotes?: string;
  storeDomain?: string;
}

export interface ReturnItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number; // The price at which it was returned
  reason?: string;
}

export interface Return {
  id: string;
  type: 'sale' | 'purchase';
  originalInvoiceId?: string;
  date: string;
  items: ReturnItem[];
  totalAmount: number;
  returnMethod: 'cash' | 'credit';
  customerOrSupplierId?: string;
  customerOrSupplierName?: string;
  cashierId: string;
  cashierName: string;
  notes?: string;
}

export interface AppState {
  products: Product[];
  categories: Category[];
  sales: Sale[];
  purchases: Purchase[];
  suppliers: Supplier[];
  customers: Customer[];
  loyaltyTransactions: LoyaltyTransaction[];
  expenses: Expense[];
  debts: Debt[];
  damages: Damage[];
  representatives: Representative[];
  users: User[];
  branches: Branch[];
  stores: Store[];
  stockTransfers: StockTransfer[];
  accounts: Account[];
  journalEntries: JournalEntry[];
  costCenters: CostCenter[];
  cashierShifts: CashierShift[];
  returns: Return[];
  attendance: AttendanceRecord[];
  settings: Settings;
  auditLogs: AuditLog[];
  currentUser: User | null;
}


export const defaultSettings: Settings = {
  storeName: "قدر",
  storeAddress: "",
  storePhone: "",
  storeEmail: "",
  taxNumber: "",
  logo: "",
  receiptHeader: "قدر - لجميع مستلزماتكم",
  receiptFooter: "شكراً لزيارتكم",
  currency: "EGP",
  currencySymbol: "ج.م",
  taxRate: 0,
  loyaltyPointsRate: 1,
  loyaltyPointsValue: 1,
  invoicePrefix: "QADAR",
  printInvoice: true,
  invoiceSize: "80mm",
  showStoreNameOnReceipt: true,
  lastInvoiceNumber: 0,
  receiptTemplate: "classic",
  receiptColor: "slate",
  showCashierName: true,
  showBarcode: true,
  showCustomerBalance: true,
  receiptNotes: "",
};

export const defaultCategories: Category[] = [
  { id: "cat-1", name: "مستلزمات منزلية", description: "منتجات للاستخدام المنزلي", color: "#3b82f6" },
  { id: "cat-2", name: "مواد غذائية", description: "مأكولات ومشروبات", color: "#10b981" },
  { id: "cat-3", name: "منظفات", description: "مواد تنظيف وغسيل", color: "#f59e0b" },
  { id: "cat-4", name: "عناية شخصية", description: "منتجات العناية الشخصية", color: "#ec4899" },
  { id: "cat-5", name: "مأكولات جاهزة", description: "أطعمة معلبة وجافة", color: "#8b5cf6" },
  { id: "cat-6", name: "مشروبات", description: "عصائر ومياه", color: "#06b6d4" },
  { id: "cat-7", name: "حلويات", description: "حلويات وشوكولاتة", color: "#f97316" },
];

export const sampleProducts: Product[] = [
  {
    id: "prod-1",
    name: "أرز بسمتي 5 كيلو",
    category: "cat-5",
    quantity: 150,
    wholesalePrice: 85,
    retailPrice: 105,
    reorderLevel: 30,
    barcode: "6281000000001",
    createdAt: new Date().toISOString(),
  },
  {
    id: "prod-2",
    name: "زيت ذرة 1.5 لتر",
    category: "cat-2",
    quantity: 80,
    wholesalePrice: 45,
    retailPrice: 58,
    reorderLevel: 20,
    barcode: "6281000000002",
    createdAt: new Date().toISOString(),
  },
  {
    id: "prod-3",
    name: "صابون تايد 400 جرام",
    category: "cat-3",
    quantity: 12,
    wholesalePrice: 18,
    retailPrice: 25,
    reorderLevel: 25,
    barcode: "6281000000003",
    createdAt: new Date().toISOString(),
  },
  {
    id: "prod-4",
    name: "شاي ليبتون 100 كيس",
    category: "cat-2",
    quantity: 200,
    wholesalePrice: 35,
    retailPrice: 45,
    reorderLevel: 40,
    barcode: "6281000000004",
    createdAt: new Date().toISOString(),
  },
  {
    id: "prod-5",
    name: "مبيض أومو 750 مل",
    category: "cat-3",
    quantity: 45,
    wholesalePrice: 22,
    retailPrice: 32,
    reorderLevel: 15,
    barcode: "6281000000005",
    createdAt: new Date().toISOString(),
  },
  {
    id: "prod-6",
    name: "معجون أسنان كولجيت",
    category: "cat-4",
    quantity: 60,
    wholesalePrice: 12,
    retailPrice: 18,
    reorderLevel: 20,
    barcode: "6281000000006",
    createdAt: new Date().toISOString(),
  },
  {
    id: "prod-7",
    name: "ماء أكوا 1.5 لتر",
    category: "cat-6",
    quantity: 300,
    wholesalePrice: 4,
    retailPrice: 6,
    reorderLevel: 50,
    barcode: "6281000000007",
    createdAt: new Date().toISOString(),
  },
  {
    id: "prod-8",
    name: "شوكولاتة كيت كات",
    category: "cat-7",
    quantity: 100,
    wholesalePrice: 8,
    retailPrice: 12,
    reorderLevel: 20,
    barcode: "6281000000008",
    createdAt: new Date().toISOString(),
  },
];

export const sampleSuppliers: Supplier[] = [
  { id: "sup-1", name: "شركة التوزيع الحديث", phone: "0501234567", address: "شارع الصناعية", balance: 0, createdAt: new Date().toISOString() },
  { id: "sup-2", name: "متجر الجملة الرئيسي", phone: "0509876543", address: "منطقة الأسواق", balance: 0, createdAt: new Date().toISOString() },
  { id: "sup-3", name: "شركة الأغذية المتحدة", phone: "0505551234", address: "حي الأعمال", balance: 0, createdAt: new Date().toISOString() },
];

export const sampleCustomers: Customer[] = [
  { id: "cust-1", name: "أحمد محمد", phone: "0112345678", address: "شارع الملك فهد", customerType: "retail", balance: 0, loyaltyPoints: 150, totalPurchases: 2500, visitCount: 12, createdAt: new Date().toISOString() },
  { id: "cust-2", name: "محمود علي", phone: "0109876543", address: "حي النور", customerType: "wholesale", balance: 500, loyaltyPoints: 500, totalPurchases: 15000, visitCount: 45, createdAt: new Date().toISOString() },
  { id: "cust-3", name: "فاطمة أحمد", phone: "0123456789", address: "شارع辛亥", customerType: "vip", balance: 0, loyaltyPoints: 2000, totalPurchases: 50000, visitCount: 120, createdAt: new Date().toISOString() },
];

export const sampleUsers: User[] = [
  { id: "user-1", name: "مدير النظام", username: "admin", role: "admin", phone: "0501234567", password: "admin123", active: true, permissions: ["all"], createdAt: new Date().toISOString() },
  { id: "user-2", name: "أمين الصندوق", username: "cashier", role: "cashier", phone: "0507654321", password: "cashier123", active: true, permissions: ["sales", "view_reports"], createdAt: new Date().toISOString() },
];

const generateSampleSales = (): Sale[] => {
  const sales: Sale[] = [];
  const now = new Date();
  const customerNames = ["أحمد محمد", "محمود علي", "عميل نقدي", "فاطمة أحمد", "عبدالله"];
  for (let i = 0; i < 25; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const itemCount = Math.floor(Math.random() * 4) + 1;
    const items: SaleItem[] = [];
    let subtotal = 0;
    for (let j = 0; j < itemCount; j++) {
      const product = sampleProducts[Math.floor(Math.random() * sampleProducts.length)];
      const quantity = Math.floor(Math.random() * 5) + 1;
      const price = product.retailPrice;
      const discount = Math.random() > 0.8 ? Math.floor(Math.random() * 10) : 0;
      items.push({
        productId: product.id,
        productName: product.name,
        quantity,
        price,
        discount,
      });
      subtotal += (price * quantity) * (1 - discount / 100);
    }
    const discount = Math.random() > 0.9 ? Math.floor(Math.random() * 20) : 0;
    const total = subtotal - discount;
    const paid = total;
    sales.push({
      id: `sale-${i + 1}`,
      items,
      subtotal,
      discount,
      tax: 0,
      total,
      paid,
      remaining: 0,
      customerName: customerNames[Math.floor(Math.random() * customerNames.length)],
      paymentMethod: Math.random() > 0.3 ? 'cash' : 'card',
      cashierId: 'user-1',
      cashierName: 'مدير النظام',
      createdAt: date.toISOString(),
    });
  }
  return sales;
};

const generateSamplePurchases = (): Purchase[] => {
  const purchases: Purchase[] = [];
  const now = new Date();
  for (let i = 0; i < 15; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const supplier = sampleSuppliers[Math.floor(Math.random() * sampleSuppliers.length)];
    const itemCount = Math.floor(Math.random() * 3) + 1;
    const items: PurchaseItem[] = [];
    let total = 0;
    for (let j = 0; j < itemCount; j++) {
      const product = sampleProducts[Math.floor(Math.random() * sampleProducts.length)];
      const quantity = Math.floor(Math.random() * 20) + 10;
      const price = product.wholesalePrice;
      items.push({
        productId: product.id,
        productName: product.name,
        quantity,
        price,
      });
      total += price * quantity;
    }
    purchases.push({
      id: `purchase-${i + 1}`,
      supplierId: supplier.id,
      supplierName: supplier.name,
      items,
      subtotal: total,
      discount: 0,
      tax: 0,
      total,
      paid: total,
      remaining: 0,
      paymentMethod: 'cash',
      createdAt: date.toISOString(),
    });
  }
  return purchases;
};

const generateSampleExpenses = (): Expense[] => {
  const expenses: Expense[] = [];
  const now = new Date();
  const expenseTypes: Expense['type'][] = ['rent', 'salary', 'utilities', 'maintenance', 'supplies'];
  const descriptions = ['إيجار المحل', 'رواتب الموظفين', 'فواتير الكهرباء', 'صيانة设备', 'مستلزمات مكتبية'];

  for (let i = 0; i < 10; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - i * 3);
    const typeIndex = Math.floor(Math.random() * expenseTypes.length);
    expenses.push({
      id: `expense-${i + 1}`,
      type: expenseTypes[typeIndex],
      amount: Math.floor(Math.random() * 5000) + 500,
      description: descriptions[typeIndex],
      date: date.toISOString(),
      createdBy: 'user-1',
    });
  }
  return expenses;
};

export const getInitialState = (): AppState => {
  const savedState = localStorage.getItem("inventory-app-state-v2");
  if (savedState) {
    try {
      const parsed = JSON.parse(savedState);
      return {
        ...parsed,
        damages: parsed.damages || [],
        representatives: parsed.representatives || [],
        stores: parsed.stores || [{ id: "store-main", name: "المخزن الرئيسي", isMain: true, createdAt: new Date().toISOString() }],
        stockTransfers: parsed.stockTransfers || [],
        attendance: parsed.attendance || [],
        returns: parsed.returns || [],
      };
    } catch {
      // Fall through to default state
    }
  }
  return {
    products: sampleProducts,
    categories: defaultCategories,
    sales: generateSampleSales(),
    purchases: generateSamplePurchases(),
    suppliers: sampleSuppliers,
    customers: sampleCustomers,
    loyaltyTransactions: [],
    expenses: generateSampleExpenses(),
    debts: [],
    damages: [],
    representatives: [],
    users: sampleUsers,
    branches: [{ id: 'branch-1', name: 'المحل الرئيسي', address: '', phone: '', active: true }],
    stores: [{ id: "store-main", name: "المخزن الرئيسي", isMain: true, createdAt: new Date().toISOString() }],
    stockTransfers: [],
    accounts: [],
    journalEntries: [],
    costCenters: [],
    cashierShifts: [],
    returns: [],
    attendance: [],
    settings: defaultSettings,
    auditLogs: [],
    currentUser: sampleUsers[0],
  };
};
