import React, { createContext, useContext, useEffect, useState } from "react";
import { collection, doc, onSnapshot, writeBatch, setDoc, deleteDoc, updateDoc } from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import { migrateDataToFirebase } from "../services/firebaseMigration";
import { buildCollectionPath } from "../config/trialConfig";
import { showToast } from "../components/Toast";
import {
  Product,
  Category,
  Sale,
  Purchase,
  Supplier,
  Customer,
  LoyaltyTransaction,
  Expense,
  Debt,
  DebtTransaction,
  Damage,
  Representative,
  RepresentativeTransaction,
  User,
  Settings,
  defaultSettings,
  AppState,
  sampleUsers,
  Store,
  StockTransfer,
  Account,
  JournalEntry,
  CostCenter,
  CashierShift,
  Return
} from "../types";

// استيراد طبقة خطافات النطاق (Domain Hooks) المرفوعة حديثاً
import * as productsHook from "../hooks/useProducts";
import * as salesHook from "../hooks/useSales";
import * as purchasesHook from "../hooks/usePurchases";
import * as customersHook from "../hooks/useCustomers";
import * as suppliersHook from "../hooks/useSuppliers";
import * as usersHook from "../hooks/useUsers";
import * as expensesHook from "../hooks/useExpenses";
import * as debtsHook from "../hooks/useDebts";
import * as loyaltyHook from "../hooks/useLoyalty";
import * as categoriesHook from "../hooks/useCategories";
import * as damagesHook from "../hooks/useDamages";
import * as representativesHook from "../hooks/useRepresentatives";
import * as settingsHook from "../hooks/useSettings";
import * as storesHook from "../hooks/useStores";
import * as stockTransfersHook from "../hooks/useStockTransfers";
import * as accountingHook from "../hooks/useAccounting";
import * as cashierShiftsHook from "../hooks/useCashierShifts";
import * as attendanceHook from "../hooks/useAttendance";
import * as returnsHook from "../hooks/useReturns";

export const AppContext = createContext<{
  state: AppState;
  loading: boolean;
  dispatch: React.Dispatch<any>;
  addProduct: (product: Omit<Product, "id" | "createdAt">) => Promise<string>;
  addBulkProducts: (products: Omit<Product, "id" | "createdAt">[]) => Promise<void>;
  updateProduct: (product: Product) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  addSale: (sale: Omit<Sale, "id" | "createdAt">) => Promise<string>;
  updateSalePaymentAndStatus: (saleId: string, newStatus: "pending" | "delivered" | "cancelled", paymentAmount: number) => Promise<boolean>;
  deleteSale: (id: string) => Promise<void>;
  addPurchase: (purchase: Omit<Purchase, "id" | "createdAt">) => Promise<string>;
  deletePurchase: (id: string) => Promise<void>;
  addSupplier: (supplier: Omit<Supplier, "id">) => Promise<string>;
  updateSupplier: (supplier: Supplier) => Promise<void>;
  deleteSupplier: (id: string) => Promise<void>;
  addCustomer: (customer: Omit<Customer, "id" | "createdAt">) => Promise<string>;
  updateCustomer: (customer: Customer) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;
  addUser: (user: Omit<User, "id" | "createdAt">) => Promise<string>;
  updateUser: (user: User) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  addExpense: (expense: Omit<Expense, "id">) => Promise<string>;
  updateExpense: (expense: Expense) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  addDebt: (debt: Omit<Debt, "id" | "createdAt">) => Promise<string>;
  updateDebt: (debt: Debt) => Promise<void>;
  deleteDebt: (id: string) => Promise<void>;
  addDebtTransaction: (
    debtId: string,
    transaction: Omit<DebtTransaction, "id">
  ) => Promise<void>;
  addLoyaltyTransaction: (
    transaction: Omit<LoyaltyTransaction, "id" | "createdAt">
  ) => Promise<string>;
  addCategory: (category: Omit<Category, "id">) => Promise<string>;
  deleteCategory: (id: string) => Promise<void>;
  addDamage: (damage: Omit<Damage, "id" | "date">) => Promise<string>;
  deleteDamage: (id: string) => Promise<void>;
  addRepresentative: (
    representative: Omit<
      Representative,
      "id" | "createdAt" | "balance" | "transactions"
    >
  ) => Promise<string>;
  updateRepresentative: (representative: Representative) => Promise<void>;
  deleteRepresentative: (id: string) => Promise<void>;
  addRepresentativeTransaction: (
    representativeId: string,
    transaction: Omit<RepresentativeTransaction, "id">
  ) => Promise<void>;
  updateSettings: (settings: Partial<Settings>) => Promise<void>;
  getCategoryName: (id: string) => string;
  getLowStockProducts: () => Product[];
  getTotalInventoryValue: () => number;
  getTodaySales: () => number;
  getTodayPurchases: () => number;
  setCurrentUser: (user: User | null) => void;
  migrateOldSales: () => Promise<void>;
  addStore: (store: Omit<Store, "id" | "createdAt">) => Promise<string>;
  updateStore: (store: Store) => Promise<void>;
  deleteStore: (id: string) => Promise<void>;
  addStockTransfer: (transfer: Omit<StockTransfer, "id" | "createdAt">) => Promise<string>;
  updateStockTransferStatus: (transferId: string, status: 'completed' | 'cancelled') => Promise<void>;
  deleteStockTransfer: (id: string) => Promise<void>;
  addReturn: (returnData: Omit<Return, "id">) => Promise<string>;
  addJournalEntry: (entry: Omit<JournalEntry, 'id' | 'totalDebit' | 'totalCredit'>) => Promise<string>;
  addAccount: (account: Omit<Account, 'id' | 'createdAt' | 'balance'>) => Promise<void>;
  initializeAccounts: () => Promise<void>;
  openCashierShift: (shift: Omit<CashierShift, 'id' | 'status' | 'totalSalesCash' | 'totalExpensesCash' | 'expectedCash'>) => Promise<string>;
  closeCashierShift: (shiftId: string, actualCash: number, notes: string, currentShiftData: CashierShift) => Promise<void>;
  addAttendanceRecord: (userId: string, userName: string, loginTime: string) => Promise<string>;
  updateLogoutTime: (recordId: string, logoutTime: string) => Promise<void>;
  approveAttendance: (recordId: string) => Promise<void>;
}>({} as any);

const initialState: AppState = {
  products: [],
  categories: [],
  sales: [],
  purchases: [],
  suppliers: [],
  customers: [],
  loyaltyTransactions: [],
  expenses: [],
  debts: [],
  damages: [],
  representatives: [],
  users: [],
  branches: [],
  settings: defaultSettings,
  auditLogs: [],
  stores: [],
  stockTransfers: [],
  accounts: [],
  journalEntries: [],
  costCenters: [],
  cashierShifts: [],
  returns: [],
  attendance: [],
  currentUser: null,
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(initialState);
  const [loading, setLoading] = useState(true);

  // دالة وسيطة لإجراء العمليات السحابية والتقاط الأخطاء فوراً وتنبيه المستخدم
  async function handleWrite<T>(
    operation: () => Promise<T>,
    errorMessage: string
  ): Promise<T> {
    try {
      return await operation();
    } catch (err: any) {
      console.error(errorMessage, err);
      showToast("error", `${errorMessage}: ${err.message || err}`);
      throw err;
    }
  }

  useEffect(() => {
    const unsubs: any[] = [];

    const init = async () => {
      if (!db) {
        setLoading(false);
        return;
      }

      await migrateDataToFirebase();

      const collectionsList = [
        "products",
        "categories",
        "sales",
        "purchases",
        "suppliers",
        "customers",
        "expenses",
        "debts",
        "damages",
        "representatives",
        "users",
        "auditLogs",
        "stores",
        "stockTransfers",
        "accounts",
        "journalEntries",
        "costCenters",
        "cashierShifts",
        "attendance",
        "returns",
      ];

      let loadedCount = 0;
      const totalToLoad = collectionsList.length + 1;

      const checkLoaded = () => {
        loadedCount++;
        if (loadedCount >= totalToLoad) {
          setLoading(false);
        }
      };

      collectionsList.forEach((colName) => {
        let isFirst = true;
        const resolvedCol = buildCollectionPath(colName);
        const unsub = onSnapshot(
          collection(db, resolvedCol),
          (snapshot) => {
            const data = snapshot.docs.map((doc) => doc.data());
            // ترتيب البيانات حسب تاريخ الإنشاء إن وجد
            data.sort((a: any, b: any) => {
              const getVal = (x: any) => {
                const val = x.createdAt || x.date || "";
                if (!val) return 0;
                if (typeof val.toMillis === "function") return val.toMillis();
                if (val instanceof Date) return val.getTime();
                if (typeof val === "string") return new Date(val).getTime() || 0;
                if (typeof val === "number") return val;
                return 0;
              };
              return getVal(b) - getVal(a);
            });
            setState((prev) => ({ ...prev, [colName]: data }));

            // إنشاء مستخدم افتراضي إذا كانت المجموعة فارغة
            if (colName === "users" && data.length === 0) {
              const adminUser = sampleUsers[0];
              setDoc(doc(db, resolvedCol, adminUser.id), {
                ...adminUser,
                createdAt: new Date().toISOString(),
              });
            }

            // تنظيف الحساب الذي أضيف بالخطأ في المنتجات (Self-Healing)
            if (colName === "products" && data.some((p: any) => p.id === "user-1")) {
              deleteDoc(doc(db, resolvedCol, "user-1"));
            }

            if (isFirst) {
              isFirst = false;
              checkLoaded();
            }
          },
          (error) => {
            console.error(`Error loading collection ${colName}:`, error);
            showToast("error", `فشل قراءة بيانات ${colName} سحابياً: ${error.message}`);
            if (isFirst) {
              isFirst = false;
              checkLoaded();
            }
          }
        );
        unsubs.push(unsub);
      });

      let isSettingsFirst = true;
      const settingsPath = buildCollectionPath("system");
      const unsubSettings = onSnapshot(
        doc(db, settingsPath, "settings"),
        (docSnap) => {
          if (docSnap.exists()) {
            setState((prev) => ({
              ...prev,
              settings: docSnap.data() as Settings,
            }));
          }
          if (isSettingsFirst) {
            isSettingsFirst = false;
            checkLoaded();
          }
        },
        (error) => {
          console.error("Error loading settings:", error);
          showToast("error", `فشل قراءة الإعدادات سحابياً: ${error.message}`);
          if (isSettingsFirst) {
            isSettingsFirst = false;
            checkLoaded();
          }
        }
      );
      unsubs.push(unsubSettings);
    };

    init();

    return () => unsubs.forEach((u) => u());
  }, []);

  useEffect(() => {
    const savedUserId = sessionStorage.getItem("inventory-user-id");
    if (savedUserId && state.users.length > 0) {
      const user = state.users.find((u) => u.id === savedUserId);
      if (user && user.id !== state.currentUser?.id) {
        setState((prev) => ({ ...prev, currentUser: user }));
      }
    }
  }, [state.users, state.currentUser?.id]);

  // فحص انتهاء صلاحية المنتجات تلقائياً
  const checkExpiredProducts = async () => {
    const today = new Date().toISOString().split("T")[0];
    const expiredProducts = state.products.filter(
      (p) => p.expiryDate && p.expiryDate < today && p.quantity > 0
    );

    if (expiredProducts.length > 0) {
      const batch = writeBatch(db);
      const damagesPath = buildCollectionPath("damages");
      const productsPath = buildCollectionPath("products");
      const logsPath = buildCollectionPath("auditLogs");
      expiredProducts.forEach((product) => {
        const damageId = uuidv4();
        batch.set(doc(db, damagesPath, damageId), {
          id: damageId,
          productId: product.id,
          productName: product.name,
          quantity: product.quantity,
          costPrice: product.wholesalePrice,
          reason: "expired",
          date: new Date().toISOString(),
          createdBy: state.currentUser?.name || "النظام",
        });
        batch.update(doc(db, productsPath, product.id), { quantity: 0 });

        const logId = uuidv4();
        batch.set(doc(db, logsPath, logId), {
          id: logId,
          action: "add",
          entityType: "damage",
          entityId: damageId,
          details: `نقل تلقائي للمنتج منتهي الصلاحية: ${product.name}`,
          userId: "system",
          userName: "نظام إدارة المخزن",
          createdAt: new Date().toISOString(),
        });
      });
      await batch.commit();
    }
  };

  useEffect(() => {
    if (!loading && state.products.length > 0) {
      checkExpiredProducts();
    }
  }, [loading]);

  // تحديث حالة الاتصال للمستخدم النشط
  useEffect(() => {
    if (!state.currentUser?.id) return;

    const updatePresence = async () => {
      try {
        const userRef = doc(db, buildCollectionPath("users"), state.currentUser!.id);
        await updateDoc(userRef, {
          lastActive: new Date().toISOString()
        });
      } catch (e) {
        console.error("Failed to update user presence", e);
      }
    };

    // Update presence immediately when user logs in/loads
    updatePresence();

    // Update presence every 2 minutes
    const interval = setInterval(updatePresence, 2 * 60 * 1000);

    return () => clearInterval(interval);
  }, [state.currentUser?.id]);

  // ==================== عمليات التنفيذ عبر قواعد البيانات ====================

  const addProduct = async (product: Omit<Product, "id" | "createdAt">) => {
    return handleWrite(
      () => productsHook.addProduct(product, state.currentUser),
      "فشل إضافة المنتج في قاعدة البيانات"
    );
  };

  const addBulkProducts = async (products: Omit<Product, "id" | "createdAt">[]) => {
    return handleWrite(
      () => productsHook.addBulkProducts(products, state.currentUser),
      "فشل استيراد المنتجات"
    );
  };

  const updateProduct = async (product: Product) => {
    return handleWrite(
      () => productsHook.updateProduct(product, state.currentUser),
      "فشل تعديل المنتج في قاعدة البيانات"
    );
  };

  const deleteProduct = async (id: string) => {
    return handleWrite(
      () => productsHook.deleteProduct(id, state.products, state.currentUser),
      "فشل حذف المنتج من قاعدة البيانات"
    );
  };

  const addSale = async (sale: Omit<Sale, "id" | "createdAt">) => {
    return handleWrite(
      () =>
        salesHook.addSale(sale, {
          settings: state.settings,
          customers: state.customers,
          products: state.products,
          accounts: state.accounts,
          cashierShifts: state.cashierShifts,
          currentUser: state.currentUser,
        }),
      "فشل في إضافة المبيعات"
    );
  };

  const addReturn = async (returnData: Omit<Return, "id">) => {
    return handleWrite(
      () =>
        returnsHook.addReturn(returnData, {
          settings: state.settings,
          customers: state.customers,
          suppliers: state.suppliers,
          products: state.products,
          cashierShifts: state.cashierShifts,
          currentUser: state.currentUser,
        }),
      "فشل في إضافة المرتجع"
    );
  };

  const updateSalePaymentAndStatus = async (saleId: string, newStatus: "pending" | "delivered" | "cancelled", paymentAmount: number) => {
    return handleWrite(
      () =>
        salesHook.updateSalePaymentAndStatus(saleId, newStatus, paymentAmount, {
          sales: state.sales,
          customers: state.customers,
          debts: state.debts,
          cashierShifts: state.cashierShifts,
          currentUser: state.currentUser,
        }),
      "فشل تحديث حالة الفاتورة أو الدفعة"
    );
  };

  const deleteSale = async (id: string) => {
    return handleWrite(
      async () => {
        const success = await salesHook.deleteSale(id, {
          sales: state.sales,
          products: state.products,
          representatives: state.representatives,
          debts: state.debts,
          currentUser: state.currentUser,
        });
        if (!success) throw new Error("لم يتم العثور على الفاتورة");
      },
      "فشل حذف الفاتورة وإعادة المخزن"
    );
  };

  const addPurchase = async (purchase: Omit<Purchase, "id" | "createdAt">) => {
    return handleWrite(
      () =>
        purchasesHook.addPurchase(purchase, {
          products: state.products,
          suppliers: state.suppliers,
          accounts: state.accounts,
          currentUser: state.currentUser,
        }),
      "فشل تسجيل إذن الشراء وزيادة المخزن"
    );
  };

  const deletePurchase = async (id: string) => {
    return handleWrite(
      async () => {
        const success = await purchasesHook.deletePurchase(id, {
          purchases: state.purchases,
          products: state.products,
          debts: state.debts,
          currentUser: state.currentUser,
        });
        if (!success) throw new Error("لم يتم العثور على إذن الشراء");
      },
      "فشل حذف إذن الشراء وتعديل المخزن"
    );
  };

  const addSupplier = async (supplier: Omit<Supplier, "id">) => {
    return handleWrite(
      () => suppliersHook.addSupplier(supplier),
      "فشل إضافة المورد"
    );
  };

  const updateSupplier = async (supplier: Supplier) => {
    return handleWrite(
      () => suppliersHook.updateSupplier(supplier),
      "فشل تعديل المورد"
    );
  };

  const deleteSupplier = async (id: string) => {
    return handleWrite(
      () => suppliersHook.deleteSupplier(id),
      "فشل حذف المورد"
    );
  };

  const addCustomer = async (customer: Omit<Customer, "id" | "createdAt">) => {
    return handleWrite(
      () => customersHook.addCustomer(customer),
      "فشل إضافة العميل"
    );
  };

  const updateCustomer = async (customer: Customer) => {
    return handleWrite(
      () => customersHook.updateCustomer(customer),
      "فشل تعديل العميل"
    );
  };

  const deleteCustomer = async (id: string) => {
    return handleWrite(
      () => customersHook.deleteCustomer(id),
      "فشل حذف العميل"
    );
  };

  const addUser = async (user: Omit<User, "id" | "createdAt">) => {
    return handleWrite(
      () => usersHook.addUser(user, state.currentUser),
      "فشل إضافة المستخدم"
    );
  };

  const updateUser = async (user: User) => {
    return handleWrite(
      () => usersHook.updateUser(user, state.currentUser),
      "فشل تعديل بيانات المستخدم"
    );
  };

  const deleteUser = async (id: string) => {
    return handleWrite(
      () => usersHook.deleteUser(id, state.users, state.currentUser),
      "فشل حذف المستخدم"
    );
  };

  const addExpense = async (expense: Omit<Expense, "id">) => {
    return handleWrite(
      () => expensesHook.addExpense(expense, {
        accounts: state.accounts,
        cashierShifts: state.cashierShifts,
        currentUser: state.currentUser,
      }),
      "فشل إضافة المصروف"
    );
  };

  const updateExpense = async (expense: Expense) => {
    return handleWrite(
      () => expensesHook.updateExpense(expense, state.currentUser),
      "فشل تعديل المصروف"
    );
  };

  const deleteExpense = async (id: string) => {
    return handleWrite(
      () => expensesHook.deleteExpense(id, state.currentUser),
      "فشل حذف المصروف"
    );
  };

  const addDebt = async (debt: Omit<Debt, "id" | "createdAt">) => {
    return handleWrite(
      () => debtsHook.addDebt(debt),
      "فشل إضافة الدين"
    );
  };

  const updateDebt = async (debt: Debt) => {
    return handleWrite(
      () => debtsHook.updateDebt(debt),
      "فشل تعديل الدين"
    );
  };

  const deleteDebt = async (id: string) => {
    return handleWrite(
      () => debtsHook.deleteDebt(id, state.debts),
      "فشل حذف الدين وتعديل رصيد الحساب"
    );
  };

  const addDebtTransaction = async (
    debtId: string,
    transaction: Omit<DebtTransaction, "id">
  ) => {
    return handleWrite(
      () => debtsHook.addDebtTransaction(debtId, transaction, state.debts),
      "فشل تسجيل حركة السداد وتعديل الرصيد"
    );
  };

  const addLoyaltyTransaction = async (
    transaction: Omit<LoyaltyTransaction, "id" | "createdAt">
  ) => {
    return handleWrite(
      () => loyaltyHook.addLoyaltyTransaction(transaction),
      "فشل تحديث نقاط الولاء للعميل"
    );
  };

  const addCategory = async (category: Omit<Category, "id">) => {
    return handleWrite(
      () => categoriesHook.addCategory(category),
      "فشل إضافة التصنيف"
    );
  };

  const deleteCategory = async (id: string) => {
    return handleWrite(
      () => categoriesHook.deleteCategory(id),
      "فشل حذف التصنيف"
    );
  };

  const addDamage = async (damage: Omit<Damage, "id" | "date">) => {
    return handleWrite(
      () => damagesHook.addDamage(damage),
      "فشل تسجيل الهالك وخصم المخزن"
    );
  };

  const deleteDamage = async (id: string) => {
    return handleWrite(
      () => damagesHook.deleteDamage(id, state.damages),
      "فشل حذف الهالك وإعادة كمية المخزن"
    );
  };

  const addRepresentative = async (
    representative: Omit<
      Representative,
      "id" | "createdAt" | "balance" | "transactions"
    >
  ) => {
    return handleWrite(
      () => representativesHook.addRepresentative(representative),
      "فشل إضافة المندوب"
    );
  };

  const updateRepresentative = async (representative: Representative) => {
    return handleWrite(
      () => representativesHook.updateRepresentative(representative),
      "فشل تعديل المندوب"
    );
  };

  const deleteRepresentative = async (id: string) => {
    return handleWrite(
      () => representativesHook.deleteRepresentative(id),
      "فشل حذف المندوب"
    );
  };

  const addRepresentativeTransaction = async (
    representativeId: string,
    transaction: Omit<RepresentativeTransaction, "id">
  ) => {
    return handleWrite(
      () =>
        representativesHook.addRepresentativeTransaction(
          representativeId,
          transaction
        ),
      "فشل إضافة حركة المندوب المالية"
    );
  };

  const updateSettings = async (settings: Partial<Settings>) => {
    return handleWrite(
      () => settingsHook.updateSettings(settings),
      "فشل تعديل إعدادات المتجر في قاعدة البيانات"
    );
  };

  const addStore = async (store: Omit<Store, "id" | "createdAt">) => {
    return handleWrite(
      () => storesHook.addStore(store, state.currentUser),
      "فشل إضافة المخزن"
    );
  };

  const updateStore = async (store: Store) => {
    return handleWrite(
      () => storesHook.updateStore(store, state.currentUser),
      "فشل تعديل المخزن"
    );
  };

  const deleteStore = async (id: string) => {
    return handleWrite(
      () => storesHook.deleteStore(id, state.currentUser),
      "فشل حذف المخزن"
    );
  };

  const addStockTransfer = async (transfer: Omit<StockTransfer, "id" | "createdAt">) => {
    return handleWrite(
      () => stockTransfersHook.addStockTransfer(transfer, state.products, state.currentUser),
      "فشل إضافة طلب التحويل"
    );
  };

  const updateStockTransferStatus = async (transferId: string, status: 'completed' | 'cancelled') => {
    return handleWrite(
      () => stockTransfersHook.updateStockTransferStatus(transferId, status, state.stockTransfers, state.products, state.currentUser),
      "فشل تعديل حالة التحويل"
    );
  };

  const deleteStockTransfer = async (id: string) => {
    return handleWrite(
      () => stockTransfersHook.deleteStockTransfer(id, state.stockTransfers, state.products, state.currentUser),
      "فشل حذف طلب التحويل"
    );
  };

  const addJournalEntry = async (entry: Omit<JournalEntry, 'id' | 'totalDebit' | 'totalCredit'>) => {
    return handleWrite(
      () => accountingHook.addJournalEntry(entry, state.accounts, state.currentUser),
      "فشل إضافة قيد اليومية"
    );
  };

  const addAccount = async (account: Omit<Account, 'id' | 'createdAt' | 'balance'>) => {
    return handleWrite(
      () => accountingHook.addAccount(account, state.currentUser),
      "فشل إضافة الحساب"
    );
  };

  const initializeAccounts = async () =>
    handleWrite(() => accountingHook.initializeAccounts(state.currentUser), "فشل تهيئة الدليل المحاسبي");

  const openCashierShift = async (shift: Omit<CashierShift, 'id' | 'status' | 'totalSalesCash' | 'totalExpensesCash' | 'expectedCash'>) =>
    handleWrite(() => cashierShiftsHook.openCashierShift(shift, state.currentUser), "فشل فتح شيفت الكاشير");

  const closeCashierShift = async (shiftId: string, actualCash: number, notes: string, currentShiftData: CashierShift) =>
    handleWrite(() => cashierShiftsHook.closeCashierShift(shiftId, actualCash, notes, state.currentUser, currentShiftData), "فشل إغلاق شيفت الكاشير");

  const addAttendanceRecord = async (userId: string, userName: string, loginTime: string) =>
    handleWrite(() => attendanceHook.addAttendanceRecord(userId, userName, loginTime), "فشل تسجيل الدخول");

  const updateLogoutTime = async (recordId: string, logoutTime: string) =>
    handleWrite(() => attendanceHook.updateLogoutTime(recordId, logoutTime), "فشل تسجيل الانصراف");

  const approveAttendance = async (recordId: string) =>
    handleWrite(() => attendanceHook.approveAttendance(recordId, state.currentUser), "فشل تأكيد المصداقية");

  // Helper functions

  // ==================== المحددات (Selectors) والتقارير ====================

  const getCategoryName = (id: string) => {
    const category = state.categories.find((c) => c.id === id);
    return category?.name || "غير مصنف";
  };

  const getLowStockProducts = () => {
    return state.products.filter(
      (p) => p.quantity <= p.reorderLevel || p.quantity < 5
    );
  };

  const getTotalInventoryValue = () => {
    return state.products.reduce(
      (sum, p) => sum + p.wholesalePrice * p.quantity,
      0
    );
  };

  const getTodaySales = () => {
    const today = new Date().toDateString();
    return state.sales
      .filter((s) => new Date(s.createdAt).toDateString() === today)
      .reduce((sum, s) => sum + s.total, 0);
  };

  const getTodayPurchases = () => {
    const today = new Date().toDateString();
    return state.purchases
      .filter((p) => new Date(p.createdAt).toDateString() === today)
      .reduce((sum, p) => sum + p.total, 0);
  };

  const setCurrentUser = (user: User | null) => {
    setState((prev) => ({ ...prev, currentUser: user }));
    if (user) {
      sessionStorage.setItem("inventory-user-id", user.id);
    } else {
      sessionStorage.removeItem("inventory-user-id");
    }
  };

  const migrateOldSales = async () => {
    const sortedSales = [...state.sales].sort((a, b) => {
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

    const batchSize = 500;
    for (let i = 0; i < sortedSales.length; i += batchSize) {
      const batch = writeBatch(db);
      const chunk = sortedSales.slice(i, i + batchSize);
      const salesPath = buildCollectionPath("sales");

      chunk.forEach((sale, index) => {
        const invoiceNumber = i + index + 1;
        batch.update(doc(db, salesPath, sale.id), { invoiceNumber });
      });

      await batch.commit();
    }

    await updateSettings({ lastInvoiceNumber: sortedSales.length });
    showToast("success", "تم تحديث أرقام الفواتير القديمة بنجاح");
  };

  return (
    <AppContext.Provider
      value={{
        state,
        loading,
        dispatch: () => {},
        addProduct,
        addBulkProducts,
        updateProduct,
        deleteProduct,
        addSale,
        updateSalePaymentAndStatus,
        addPurchase,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        addUser,
        updateUser,
        deleteUser,
        addExpense,
        updateExpense,
        deleteExpense,
        addDebt,
        updateDebt,
        deleteDebt,
        addDebtTransaction,
        addLoyaltyTransaction,
        addCategory,
        deleteCategory,
        addDamage,
        deleteDamage,
        addRepresentative,
        updateRepresentative,
        deleteRepresentative,
        addRepresentativeTransaction,
        updateSettings,
        getCategoryName,
        getLowStockProducts,
        getTotalInventoryValue,
        getTodaySales,
        getTodayPurchases,
        setCurrentUser,
        migrateOldSales,
        deleteSale,
        deletePurchase,
        addStore,
        updateStore,
        deleteStore,
        addStockTransfer,
        updateStockTransferStatus,
        deleteStockTransfer,
        addReturn,
        addJournalEntry,
        addAccount,
        initializeAccounts,
        openCashierShift,
        closeCashierShift,
        addAttendanceRecord,
        updateLogoutTime,
        approveAttendance,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within AppProvider");
  }
  return context;
}
