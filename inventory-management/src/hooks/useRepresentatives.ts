import { buildCollectionPath } from "../config/trialConfig";
import {
  doc,
  setDoc,
  deleteDoc,
  increment,
  arrayUnion,
} from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import { Representative, RepresentativeTransaction } from "../data/types";

/**
 * إضافة مندوب جديد
 */
export const addRepresentative = async (
  representative: Omit<Representative, "id" | "createdAt" | "balance" | "transactions">
): Promise<string> => {
  const id = uuidv4();
  await setDoc(doc(db, buildCollectionPath("representatives"), id), {
    ...representative,
    id,
    createdAt: new Date().toISOString(),
    balance: 0,
    transactions: [],
  });
  return id;
};

/**
 * تعديل بيانات مندوب
 */
export const updateRepresentative = async (
  representative: Representative
): Promise<void> => {
  await setDoc(doc(db, buildCollectionPath("representatives"), representative.id), representative);
};

/**
 * حذف مندوب
 */
export const deleteRepresentative = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, buildCollectionPath("representatives"), id));
};

/**
 * إضافة معاملة للمندوب (عمولة أو سداد) مع تحديث رصيده
 */
export const addRepresentativeTransaction = async (
  representativeId: string,
  transaction: Omit<RepresentativeTransaction, "id">
): Promise<void> => {
  const repRef = doc(db, buildCollectionPath("representatives"), representativeId);
  const newTransaction = { ...transaction, id: uuidv4() };

  // العمولة تزيد الرصيد (ما ندين به) والسداد ينقصه
  const amountChange =
    newTransaction.type === "payment"
      ? -newTransaction.amount
      : newTransaction.amount;

  await setDoc(
    repRef,
    {
      balance: increment(amountChange),
      transactions: arrayUnion(newTransaction),
    },
    { merge: true }
  );
};
