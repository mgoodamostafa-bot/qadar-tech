import { buildCollectionPath } from "../config/trialConfig";
import { doc, setDoc, deleteDoc } from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import { Category } from "../data/types";

/**
 * إضافة تصنيف جديد
 */
export const addCategory = async (
  category: Omit<Category, "id">
): Promise<string> => {
  const id = uuidv4();
  await setDoc(doc(db, buildCollectionPath("categories"), id), { ...category, id });
  return id;
};

/**
 * حذف تصنيف
 */
export const deleteCategory = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, buildCollectionPath("categories"), id));
};
