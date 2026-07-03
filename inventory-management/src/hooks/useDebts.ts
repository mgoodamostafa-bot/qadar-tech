import { buildCollectionPath } from "../config/trialConfig";
import {
  doc,
  setDoc,
  writeBatch,
  increment,
  arrayUnion,
} from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import { Debt, DebtTransaction } from "../data/types";

/**
 * إضافة دين جديد مع تحديث رصيد العميل/المورد
 */
export const addDebt = async (
  debt: Omit<Debt, "id" | "createdAt">
): Promise<string> => {
  const batch = writeBatch(db);
  const id = uuidv4();
  batch.set(doc(db, buildCollectionPath("debts"), id), {
    ...debt,
    id,
    createdAt: new Date().toISOString(),
  });

  // تحديث رصيد العميل أو المورد
  if (debt.type === "customer" && debt.personId) {
    batch.update(doc(db, buildCollectionPath("customers"), debt.personId), {
      balance: increment(debt.remaining),
    });
  } else if (debt.type === "supplier" && debt.personId) {
    batch.update(doc(db, buildCollectionPath("suppliers"), debt.personId), {
      balance: increment(debt.remaining),
    });
  }

  await batch.commit();
  return id;
};

/**
 * تحديث بيانات دين
 */
export const updateDebt = async (debt: Debt): Promise<void> => {
  await setDoc(doc(db, buildCollectionPath("debts"), debt.id), debt);
};

/**
 * حذف دين مع عكس رصيد العميل/المورد
 */
export const deleteDebt = async (
  id: string,
  debts: Debt[]
): Promise<void> => {
  const debt = debts.find((d) => d.id === id);
  const batch = writeBatch(db);
  batch.delete(doc(db, buildCollectionPath("debts"), id));

  if (debt && debt.remaining > 0) {
    if (debt.type === "customer" && debt.personId) {
      batch.update(doc(db, buildCollectionPath("customers"), debt.personId), {
        balance: increment(-debt.remaining),
      });
    } else if (debt.type === "supplier" && debt.personId) {
      batch.update(doc(db, buildCollectionPath("suppliers"), debt.personId), {
        balance: increment(-debt.remaining),
      });
    }
  }

  await batch.commit();
};

/**
 * إضافة معاملة سداد لدين مع تحديث رصيد العميل/المورد
 */
export const addDebtTransaction = async (
  debtId: string,
  transaction: Omit<DebtTransaction, "id">,
  debts: Debt[]
): Promise<void> => {
  const batch = writeBatch(db);
  const debtRef = doc(db, buildCollectionPath("debts"), debtId);
  const newTransaction = { ...transaction, id: uuidv4() };
  const debt = debts.find((d) => d.id === debtId);
  if (!debt) return;

  const newPaid = debt.paid + newTransaction.amount;
  const newRemaining = debt.remaining - newTransaction.amount;
  const newStatus =
    newRemaining <= 0 ? "paid" : newPaid > 0 ? "partial" : "pending";

  batch.set(
    debtRef,
    {
      paid: newPaid,
      remaining: newRemaining,
      status: newStatus,
      transactions: arrayUnion(newTransaction),
    },
    { merge: true }
  );

  // تحديث رصيد العميل/المورد
  if (debt.type === "customer" && debt.personId) {
    const custRef = doc(db, buildCollectionPath("customers"), debt.personId);
    batch.update(custRef, { balance: increment(-transaction.amount) });
  } else if (debt.type === "supplier" && debt.personId) {
    const supRef = doc(db, buildCollectionPath("suppliers"), debt.personId);
    batch.update(supRef, { balance: increment(-transaction.amount) });
  }

  await batch.commit();
};
