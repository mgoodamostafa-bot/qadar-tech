import { doc, writeBatch } from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import { buildCollectionPath } from "../config/trialConfig";
import { Store, User } from "../types";
import { addAuditLogToBatch } from "../services/auditService";

export const addStore = async (store: Omit<Store, "id" | "createdAt">, currentUser: User | null): Promise<string> => {
  const batch = writeBatch(db);
  const storesPath = buildCollectionPath("stores");
  
  const id = uuidv4();
  const newStore: Store = {
    ...store,
    id,
    createdAt: new Date().toISOString(),
  };

  batch.set(doc(db, storesPath, id), newStore);
  addAuditLogToBatch(
    batch,
    "add",
    "store",
    id,
    `إضافة مخزن جديد: ${store.name}`,
    currentUser
  );

  await batch.commit();
  return id;
};

export const updateStore = async (store: Store, currentUser: User | null): Promise<void> => {
  const batch = writeBatch(db);
  const storesPath = buildCollectionPath("stores");

  batch.set(doc(db, storesPath, store.id), store);
  addAuditLogToBatch(
    batch,
    "update",
    "store",
    store.id,
    `تعديل بيانات المخزن: ${store.name}`,
    currentUser
  );

  await batch.commit();
};

export const deleteStore = async (id: string, currentUser: User | null): Promise<void> => {
  const batch = writeBatch(db);
  const storesPath = buildCollectionPath("stores");

  batch.delete(doc(db, storesPath, id));
  addAuditLogToBatch(
    batch,
    "delete",
    "store",
    id,
    `حذف المخزن`,
    currentUser
  );

  await batch.commit();
};
