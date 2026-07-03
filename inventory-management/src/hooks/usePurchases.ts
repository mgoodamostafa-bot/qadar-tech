import { buildCollectionPath } from "../config/trialConfig";
import {
  doc,
  writeBatch,
  increment,
} from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import {
  Purchase,
  Product,
  Supplier,
  Debt,
  User,
  Account,
} from "../types";
import { addAuditLogToBatch } from "../services/auditService";
import { addJournalEntryToBatch } from "./useAccounting";

/**
 * إضافة عملية شراء جديدة
 * تشمل: إنشاء إذن الشراء، زيادة المخزون، تحديث المورد، إنشاء دين إذا وُجد متبقي
 */
export const addPurchase = async (
  purchaseData: Omit<Purchase, "id" | "createdAt">,
  state: {
    products: Product[];
    suppliers: Supplier[];
    accounts: Account[];
    currentUser: User | null;
  }
): Promise<string> => {
  const batch = writeBatch(db);
  const id = uuidv4();
  const createdAt = new Date().toISOString();

  // إنشاء مستند الشراء
  batch.set(doc(db, buildCollectionPath("purchases"), id), { ...purchaseData, id, createdAt });

  // تحديث كميات وأسعار المنتجات
  purchaseData.items.forEach((item) => {
    const productRef = doc(db, buildCollectionPath("products"), item.productId);
    const product = state.products.find((p) => p.id === item.productId);
    
    // Always update even if not in local state yet (new products created just before this)
    batch.update(productRef, {
      quantity: increment(item.quantity),
      "storeBalances.store-main": increment(item.quantity),
      wholesalePrice: item.price,
      retailPrice: item.retailPrice ?? (product?.retailPrice || 0),
    });
  });

  // تحديث رصيد المورد وإنشاء دين إذا وُجد متبقي
  if (purchaseData.supplierId) {
    const suppRef = doc(db, buildCollectionPath("suppliers"), purchaseData.supplierId);
    const supplier = state.suppliers.find(
      (s) => s.id === purchaseData.supplierId
    );
    if (supplier) {
      batch.update(suppRef, {
        balance: increment(purchaseData.remaining || 0),
      });
    }

    if ((purchaseData.remaining || 0) > 0) {
      const debtId = uuidv4();
      batch.set(doc(db, buildCollectionPath("debts"), debtId), {
        id: debtId,
        type: "supplier",
        personId: purchaseData.supplierId,
        personName: purchaseData.supplierName,
        amount: purchaseData.total,
        paid: purchaseData.paid,
        remaining: purchaseData.remaining,
        description: `متبقي إذن شراء #${id.slice(-6).toUpperCase()}`,
        status: "partial",
        createdAt,
        dueDate: purchaseData.dueDate || "",
        transactions: [
          {
            id: uuidv4(),
            type: "payment",
            amount: purchaseData.paid,
            date: createdAt,
            notes: "دفعة مقدمة عند الشراء",
          },
        ],
      });
    }
  }

  // إضافة قيد يومية لعملية الشراء
  if (state.accounts && state.accounts.length > 0) {
    const cashAcc = state.accounts.find(a => a.id === "acc-cash");
    const invAcc = state.accounts.find(a => a.id === "acc-inventory");
    const apAcc = state.accounts.find(a => a.id === "acc-ap");

    if (cashAcc && invAcc && apAcc) {
      const lines = [];
      
      // مدين: المخزون بإجمالي الشراء
      lines.push({ accountId: invAcc.id, accountName: invAcc.name, debit: purchaseData.total, credit: 0 });
      
      // دائن: الصندوق بالمبلغ المدفوع
      if (purchaseData.paid > 0) {
        lines.push({ accountId: cashAcc.id, accountName: cashAcc.name, debit: 0, credit: purchaseData.paid });
      }
      
      // دائن: الموردين بالمبلغ المتبقي
      if (purchaseData.remaining > 0) {
        lines.push({ accountId: apAcc.id, accountName: apAcc.name, debit: 0, credit: purchaseData.remaining });
      }

      addJournalEntryToBatch(
        batch,
        {
          date: createdAt,
          description: `إذن شراء #${id.slice(-6).toUpperCase()} - المورد: ${purchaseData.supplierName}`,
          referenceId: id,
          referenceType: 'purchase',
          createdBy: state.currentUser?.id || 'system',
          lines
        },
        state.accounts,
        state.currentUser
      );
    }
  }

  // تسجيل النشاط
  addAuditLogToBatch(
    batch,
    "add",
    "purchase",
    id,
    `إذن شراء جديد #${id.slice(-6).toUpperCase()} من המورد: ${purchaseData.supplierName}`,
    state.currentUser
  );

  await batch.commit();
  return id;
};

/**
 * حذف عملية شراء مع عكس المخزون ورصيد المورد
 */
export const deletePurchase = async (
  id: string,
  state: {
    purchases: Purchase[];
    products: Product[];
    debts: Debt[];
    currentUser: User | null;
  }
): Promise<boolean> => {
  const purchase = state.purchases.find((p) => p.id === id);
  if (!purchase) return false;

  const batch = writeBatch(db);

  // عكس كميات المنتجات فقط إذا كانت ما تزال موجودة
  purchase.items.forEach((item) => {
    const productExists = state.products.some(p => p.id === item.productId);
    if (productExists) {
      const productRef = doc(db, buildCollectionPath("products"), item.productId);
      batch.update(productRef, { 
        quantity: increment(-item.quantity),
        "storeBalances.store-main": increment(-item.quantity)
      });
    }
  });

  // عكس رصيد المورد
  if (purchase.supplierId) {
    const suppRef = doc(db, buildCollectionPath("suppliers"), purchase.supplierId);
    batch.update(suppRef, {
      balance: increment(-(purchase.remaining || 0)),
    });
  }

  // حذف الدين المرتبط إن وُجد
  const debtDescription = `متبقي إذن شراء #${id.slice(-6).toUpperCase()}`;
  const debt = state.debts.find((d) => d.description === debtDescription);
  if (debt) {
    batch.delete(doc(db, buildCollectionPath("debts"), debt.id));
  }

  // حذف مستند الشراء
  batch.delete(doc(db, buildCollectionPath("purchases"), id));

  // تسجيل النشاط
  addAuditLogToBatch(
    batch,
    "delete",
    "purchase",
    id,
    `حذف إذن شراء من المورد: ${purchase.supplierName}`,
    state.currentUser
  );

  await batch.commit();
  return true;
};
