import { buildCollectionPath } from "../config/trialConfig";
import { doc, writeBatch, deleteDoc, increment } from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import { Expense, Account, User, CashierShift } from "../types";
import { addAuditLogToBatch } from "../services/auditService";
import { addJournalEntryToBatch } from "./useAccounting";

/**
 * إضافة مصروف جديد
 */
export const addExpense = async (
  expense: Omit<Expense, "id">,
  state: {
    accounts: Account[];
    cashierShifts: CashierShift[];
    currentUser: User | null;
  }
): Promise<string> => {
  const batch = writeBatch(db);
  const id = uuidv4();
  
  batch.set(doc(db, buildCollectionPath("expenses"), id), { ...expense, id });

  // إضافة قيد يومية للمصروف
  if (state.accounts && state.accounts.length > 0) {
    const cashAcc = state.accounts.find(a => a.id === "acc-cash");
    const expAcc = state.accounts.find(a => a.id === "acc-expenses");

    if (cashAcc && expAcc) {
      addJournalEntryToBatch(
        batch,
        {
          date: expense.date,
          description: `تسجيل مصروف: ${expense.description}`,
          referenceId: id,
          referenceType: 'expense',
          createdBy: state.currentUser?.id || 'system',
          lines: [
            { accountId: expAcc.id, accountName: expAcc.name, debit: expense.amount, credit: 0 },
            { accountId: cashAcc.id, accountName: cashAcc.name, debit: 0, credit: expense.amount }
          ]
        },
        state.accounts,
        state.currentUser
      );
    }
  }

  // تحديث شيفت الكاشير المفتوح (إن وجد)
  if (state.currentUser && state.cashierShifts) {
    const activeShift = state.cashierShifts.find(s => s.status === 'open' && s.cashierId === state.currentUser?.id);
    if (activeShift) {
      batch.update(doc(db, buildCollectionPath("cashierShifts"), activeShift.id), {
        totalExpensesCash: increment(expense.amount),
        expectedCash: increment(-expense.amount)
      });
    }
  }

  addAuditLogToBatch(
    batch,
    "add",
    "expense",
    id,
    `إضافة مصروف بقيمة ${expense.amount}: ${expense.description}`,
    state.currentUser
  );

  await batch.commit();
  return id;
};

/**
 * تعديل مصروف موجود
 */
export const updateExpense = async (
  expense: Expense,
  currentUser: User | null
): Promise<void> => {
  const batch = writeBatch(db);
  batch.set(doc(db, buildCollectionPath("expenses"), expense.id), expense);
  
  addAuditLogToBatch(
    batch,
    "update",
    "expense",
    expense.id,
    `تعديل مصروف: ${expense.description}`,
    currentUser
  );

  await batch.commit();
};

/**
 * حذف مصروف
 */
export const deleteExpense = async (
  id: string,
  currentUser: User | null
): Promise<void> => {
  const batch = writeBatch(db);
  batch.delete(doc(db, buildCollectionPath("expenses"), id));
  
  addAuditLogToBatch(
    batch,
    "delete",
    "expense",
    id,
    `حذف مصروف`,
    currentUser
  );

  await batch.commit();
};
