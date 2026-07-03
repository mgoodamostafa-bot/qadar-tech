import { buildCollectionPath } from "../config/trialConfig";
import { doc, setDoc, deleteDoc } from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import { Customer, User } from "../data/types";

/**
 * إضافة عميل جديد
 */
export const addCustomer = async (
  customer: Omit<Customer, "id" | "createdAt">
): Promise<string> => {
  const id = uuidv4();
  await setDoc(doc(db, buildCollectionPath("customers"), id), {
    ...customer,
    id,
    createdAt: new Date().toISOString(),
  });
  return id;
};

/**
 * تعديل بيانات عميل
 */
export const updateCustomer = async (customer: Customer): Promise<void> => {
  await setDoc(doc(db, buildCollectionPath("customers"), customer.id), customer);
};

/**
 * حذف عميل
 */
export const deleteCustomer = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, buildCollectionPath("customers"), id));
};
