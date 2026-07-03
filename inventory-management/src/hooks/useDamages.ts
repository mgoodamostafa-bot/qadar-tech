import { buildCollectionPath } from "../config/trialConfig";
import {
  doc,
  writeBatch,
  increment,
} from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import { Damage } from "../data/types";

/**
 * إضافة تلف/هالك جديد مع خصم الكمية من المنتج
 */
export const addDamage = async (
  damage: Omit<Damage, "id" | "date">
): Promise<string> => {
  const batch = writeBatch(db);
  const id = uuidv4();

  batch.set(doc(db, buildCollectionPath("damages"), id), {
    ...damage,
    id,
    date: new Date().toISOString(),
  });

  // خصم الكمية من المنتج
  const productRef = doc(db, buildCollectionPath("products"), damage.productId);
  batch.update(productRef, { quantity: increment(-damage.quantity) });

  await batch.commit();
  return id;
};

/**
 * حذف تلف/هالك مع إرجاع الكمية للمنتج
 */
export const deleteDamage = async (
  id: string,
  damages: Damage[]
): Promise<void> => {
  const damage = damages.find((d) => d.id === id);
  const batch = writeBatch(db);

  batch.delete(doc(db, buildCollectionPath("damages"), id));

  if (damage) {
    batch.update(doc(db, buildCollectionPath("products"), damage.productId), {
      quantity: increment(damage.quantity),
    });
  }

  await batch.commit();
};
