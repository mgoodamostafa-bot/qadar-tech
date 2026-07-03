import { buildCollectionPath } from "../config/trialConfig";
import {
  doc,
  writeBatch,
  increment,
  arrayUnion,
} from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import {
  Sale,
  Product,
  Customer,
  Representative,
  Debt,
  Settings,
  User,
  Account,
  CashierShift,
} from "../types";
import { addAuditLogToBatch } from "../services/auditService";
import { addJournalEntryToBatch } from "./useAccounting";

/**
 * إضافة عملية بيع جديدة
 * تشمل: إنشاء الفاتورة، خصم المخزون، تحديث العميل، العمولات، الديون
 */
export const addSale = async (
  saleData: Omit<Sale, "id" | "createdAt">,
  state: {
    settings: Settings;
    customers: Customer[];
    products: Product[];
    accounts: Account[];
    cashierShifts: CashierShift[];
    currentUser: User | null;
  }
): Promise<string> => {
  const batch = writeBatch(db);
  const id = uuidv4();
  const createdAt = new Date().toISOString();

  // ترقيم الفاتورة
  const newInvoiceNumber = (state.settings.lastInvoiceNumber || 0) + 1;

  // رصيد العميل السابق
  const customer = saleData.customerId
    ? state.customers.find((c) => c.id === saleData.customerId)
    : null;
  const previousBalance = customer ? customer.balance : 0;

  // إنشاء مستند البيع
  const newSale = {
    ...saleData,
    id,
    createdAt,
    invoiceNumber: newInvoiceNumber,
    previousBalance,
  };
  batch.set(doc(db, buildCollectionPath("sales"), id), newSale);

  // تحديث رقم الفاتورة في الإعدادات
  batch.update(doc(db, buildCollectionPath("system"), "settings"), {
    lastInvoiceNumber: increment(1),
  });

  // تسجيل النشاط
  addAuditLogToBatch(
    batch,
    "add",
    "sale",
    id,
    `عملية بيع رقم ${newInvoiceNumber} للعميل: ${saleData.customerName}`,
    state.currentUser
  );

  // تحديث كميات المنتجات وحساب التكلفة (COGS)
  let totalCOGS = 0;
  saleData.items.forEach((item) => {
    const productRef = doc(db, buildCollectionPath("products"), item.productId);
    const product = state.products.find((p) => p.id === item.productId);

    let deductedQuantity = item.quantity;
    let costPrice = 0;

    if (product) {
      if (item.isSubUnit && product.conversionFactor && product.conversionFactor > 0) {
        deductedQuantity = item.quantity / product.conversionFactor;
        costPrice = (product.subUnitWholesalePrice || product.wholesalePrice / product.conversionFactor) * item.quantity;
      } else {
        costPrice = product.wholesalePrice * item.quantity;
      }
      totalCOGS += costPrice;
    }

    batch.update(productRef, { 
      quantity: increment(-deductedQuantity),
      "storeBalances.store-main": increment(-deductedQuantity)
    });
  });

  // إضافة قيد يومية تلقائي
  if (state.accounts && state.accounts.length > 0) {
    const cashAcc = state.accounts.find(a => a.id === "acc-cash");
    const salesAcc = state.accounts.find(a => a.id === "acc-sales");
    const cogsAcc = state.accounts.find(a => a.id === "acc-cogs");
    const invAcc = state.accounts.find(a => a.id === "acc-inventory");

    if (cashAcc && salesAcc && cogsAcc && invAcc) {
      addJournalEntryToBatch(
        batch,
        {
          date: createdAt,
          description: `فاتورة مبيعات رقم ${newInvoiceNumber} - العميل: ${saleData.customerName}`,
          referenceId: id,
          referenceType: 'sale',
          createdBy: state.currentUser?.id || 'system',
          lines: [
            { accountId: cashAcc.id, accountName: cashAcc.name, debit: saleData.total, credit: 0 },
            { accountId: salesAcc.id, accountName: salesAcc.name, debit: 0, credit: saleData.total },
            { accountId: cogsAcc.id, accountName: cogsAcc.name, debit: totalCOGS, credit: 0 },
            { accountId: invAcc.id, accountName: invAcc.name, debit: 0, credit: totalCOGS },
          ]
        },
        state.accounts,
        state.currentUser
      );
    }
  }

  // تحديث المندوب وعمولته
  if (saleData.representativeId && saleData.representativeCommission) {
    const repRef = doc(db, buildCollectionPath("representatives"), saleData.representativeId);
    const newTransaction = {
      id: uuidv4(),
      type: "commission",
      amount: saleData.representativeCommission,
      saleId: id,
      date: createdAt,
      notes: `عمولة فاتورة مبيعات ${id.slice(0, 6)}`,
    };
    batch.update(repRef, {
      balance: increment(saleData.representativeCommission),
      transactions: arrayUnion(newTransaction),
    });
  }

  // تحديث رصيد العميل وإنشاء دين إذا وُجد متبقي
  if (saleData.customerId) {
    const custRef = doc(db, buildCollectionPath("customers"), saleData.customerId);
    const cust = state.customers.find((c) => c.id === saleData.customerId);
    if (cust) {
      batch.update(custRef, {
        balance: increment(saleData.remaining || 0),
        totalPurchases: increment(saleData.total),
        visitCount: increment(1),
      });
    }

    if ((saleData.remaining || 0) > 0) {
      const debtId = uuidv4();
      batch.set(doc(db, buildCollectionPath("debts"), debtId), {
        id: debtId,
        type: "customer",
        personId: saleData.customerId,
        personName: saleData.customerName,
        amount: saleData.total,
        paid: saleData.paid,
        remaining: saleData.remaining,
        description: `متبقي فاتورة مبيعات #${id.slice(-6).toUpperCase()}`,
        status: "partial",
        createdAt,
        dueDate: "",
        transactions: [
          {
            id: uuidv4(),
            type: "payment",
            amount: saleData.paid,
            date: createdAt,
            notes: "دفعة مقدمة عند البيع",
          },
        ],
      });
    }
  }

  // تحديث شيفت الكاشير المفتوح (إن وجد)
  if (state.currentUser && state.cashierShifts && saleData.paid > 0 && (saleData.paymentMethod === 'cash' || saleData.paymentMethod === 'multiple')) {
    const activeShift = state.cashierShifts.find(s => s.status === 'open' && s.cashierId === state.currentUser?.id);
    if (activeShift) {
      batch.update(doc(db, buildCollectionPath("cashierShifts"), activeShift.id), {
        totalSalesCash: increment(saleData.paid),
        expectedCash: increment(saleData.paid)
      });
    }
  }

  await batch.commit();
  return id;
};

/**
 * حذف عملية بيع مع إرجاع المخزون وعكس جميع العمليات المرتبطة
 */
export const deleteSale = async (
  id: string,
  state: {
    sales: Sale[];
    products: Product[];
    representatives: Representative[];
    debts: Debt[];
    currentUser: User | null;
  }
): Promise<boolean> => {
  const sale = state.sales.find((s) => s.id === id);
  if (!sale) return false;

  const batch = writeBatch(db);

  // 1. إرجاع كميات المنتجات
  sale.items.forEach((item) => {
    const productRef = doc(db, buildCollectionPath("products"), item.productId);
    const product = state.products.find((p) => p.id === item.productId);

    let restoredQuantity = item.quantity;
    if (
      item.isSubUnit &&
      product &&
      product.conversionFactor &&
      product.conversionFactor > 0
    ) {
      restoredQuantity = item.quantity / product.conversionFactor;
    }

    batch.update(productRef, { 
      quantity: increment(restoredQuantity),
      "storeBalances.store-main": increment(restoredQuantity)
    });
  });

  // 2. عكس رصيد العميل
  if (sale.customerId) {
    const custRef = doc(db, buildCollectionPath("customers"), sale.customerId);
    batch.update(custRef, {
      balance: increment(-(sale.remaining || 0)),
      totalPurchases: increment(-sale.total),
      visitCount: increment(-1),
    });
  }

  // 3. عكس عمولة المندوب
  if (sale.representativeId && sale.representativeCommission) {
    const repRef = doc(db, buildCollectionPath("representatives"), sale.representativeId);
    const rep = state.representatives.find(
      (r) => r.id === sale.representativeId
    );
    if (rep) {
      const updatedTransactions = rep.transactions.filter(
        (t) => (t as any).saleId !== id
      );
      batch.update(repRef, {
        balance: increment(-sale.representativeCommission),
        transactions: updatedTransactions,
      });
    }
  }

  // 4. حذف مستند البيع
  batch.delete(doc(db, buildCollectionPath("sales"), id));

  // 5. حذف الدين المرتبط إن وُجد
  const debtDescription = `متبقي فاتورة مبيعات #${id
    .slice(-6)
    .toUpperCase()}`;
  const debt = state.debts.find((d) => d.description === debtDescription);
  if (debt) {
    batch.delete(doc(db, buildCollectionPath("debts"), debt.id));
  }

  // 6. تسجيل النشاط
  addAuditLogToBatch(
    batch,
    "delete",
    "sale",
    id,
    `حذف فاتورة مبيعات رقم ${sale.invoiceNumber || id.slice(0, 6)} للعميل: ${sale.customerName}`,
    state.currentUser
  );

  await batch.commit();
  return true;
};

/**
 * تحديث حالة الفاتورة وتسجيل الدفعات (لطلبات التوصيل والآجل)
 */
export const updateSalePaymentAndStatus = async (
  saleId: string,
  newStatus: "pending" | "delivered" | "cancelled",
  paymentAmount: number,
  state: {
    sales: Sale[];
    customers: Customer[];
    debts: Debt[];
    cashierShifts: CashierShift[];
    currentUser: User | null;
  }
): Promise<boolean> => {
  const sale = state.sales.find((s) => s.id === saleId);
  if (!sale) return false;

  const batch = writeBatch(db);
  const dateStr = new Date().toISOString();

  // 1. Update Sale
  const newTotalPaid = sale.paid + paymentAmount;
  const newRemaining = sale.total - newTotalPaid;
  
  batch.update(doc(db, buildCollectionPath("sales"), saleId), {
    status: newStatus,
    paid: newTotalPaid,
    remaining: newRemaining
  });

  // 2. Handle Payment logic if paymentAmount !== 0
  if (paymentAmount !== 0) {
    // A. Reduce customer balance
    if (sale.customerId) {
      batch.update(doc(db, buildCollectionPath("customers"), sale.customerId), {
        balance: increment(-paymentAmount)
      });
    }

    // B. Add transaction to the associated Debt
    if (sale.customerId) {
      const debtDescription = `متبقي فاتورة مبيعات #${sale.invoiceNumber || saleId.slice(-6).toUpperCase()}`;
      const debt = state.debts.find(d => d.description === debtDescription);
      if (debt) {
        const newDebtPaid = debt.paid + paymentAmount;
        const newDebtRemaining = debt.remaining - paymentAmount;
        const newDebtStatus = newDebtRemaining <= 0 ? "paid" : "partial";
        
        batch.update(doc(db, buildCollectionPath("debts"), debt.id), {
          paid: newDebtPaid,
          remaining: newDebtRemaining,
          status: newDebtStatus,
          transactions: arrayUnion({
            id: uuidv4(),
            amount: paymentAmount,
            date: dateStr,
            notes: `تعديل الدفعة عند تغيير الفاتورة`
          })
        });
      }
    }

    // C. Update Cashier Shift
    if (state.currentUser && state.cashierShifts) {
      const activeShift = state.cashierShifts.find(s => s.status === "open" && s.cashierId === state.currentUser?.id);
      if (activeShift) {
        batch.update(doc(db, buildCollectionPath("cashierShifts"), activeShift.id), {
          totalSalesCash: increment(paymentAmount),
          expectedCash: increment(paymentAmount)
        });
      }
    }
  }

  // 3. Add audit log
  addAuditLogToBatch(
    batch,
    "update",
    "sale",
    saleId,
    `تحديث الفاتورة رقم ${sale.invoiceNumber || saleId.slice(0, 6)}: الحالة ${newStatus}${paymentAmount !== 0 ? `, تعديل دفع: ${paymentAmount}` : ''}`,
    state.currentUser
  );

  await batch.commit();
  return true;
};
