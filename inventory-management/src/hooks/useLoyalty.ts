import { buildCollectionPath } from "../config/trialConfig";
import { doc, writeBatch, increment } from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import { LoyaltyTransaction } from "../data/types";

/**
 * إضافة معاملة ولاء جديدة وتحديث نقاط العميل
 */
export const addLoyaltyTransaction = async (
  transaction: Omit<LoyaltyTransaction, "id" | "createdAt">
): Promise<string> => {
  const batch = writeBatch(db);
  const id = uuidv4();
  const createdAt = new Date().toISOString();

  batch.set(doc(db, buildCollectionPath("loyaltyTransactions"), id), {
    ...transaction,
    id,
    createdAt,
  });

  const custRef = doc(db, buildCollectionPath("customers"), transaction.customerId);
  const pointsChange =
    transaction.type === "earn" ? transaction.points : -transaction.points;

  batch.update(custRef, {
    loyaltyPoints: increment(pointsChange),
  });

  await batch.commit();
  return id;
};
