import { buildCollectionPath } from "../config/trialConfig";
import { doc, setDoc, deleteDoc } from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import { Supplier } from "../data/types";

/**
 * إضافة مورد جديد
 */
export const addSupplier = async (
  supplier: Omit<Supplier, "id">
): Promise<string> => {
  const id = uuidv4();
  await setDoc(doc(db, buildCollectionPath("suppliers"), id), { ...supplier, id });
  return id;
};

/**
 * تعديل بيانات مورد
 */
export const updateSupplier = async (supplier: Supplier): Promise<void> => {
  await setDoc(doc(db, buildCollectionPath("suppliers"), supplier.id), supplier);
};

/**
 * حذف مورد
 */
export const deleteSupplier = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, buildCollectionPath("suppliers"), id));
};
