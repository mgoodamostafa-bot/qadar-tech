import { buildCollectionPath } from "../config/trialConfig";
import { doc, setDoc, deleteDoc } from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import { Product, User } from "../data/types";
import { logActivity } from "../services/auditService";

/**
 * إضافة منتج جديد
 */
export const addProduct = async (
  product: Omit<Product, "id" | "createdAt">,
  currentUser: User | null
): Promise<string> => {
  const id = uuidv4();
  const productData = {
    ...product,
    id,
    storeBalances: product.storeBalances || { "store-main": product.quantity },
    createdAt: new Date().toISOString(),
  };

  await setDoc(doc(db, buildCollectionPath("products"), id), productData);
  await logActivity("add", "product", id, `إضافة منتج: ${product.name}`, currentUser);
  return id;
};

/**
 * تعديل منتج موجود
 */
export const updateProduct = async (
  product: Product,
  currentUser: User | null
): Promise<void> => {
  await setDoc(doc(db, buildCollectionPath("products"), product.id), product);
  await logActivity("update", "product", product.id, `تعديل منتج: ${product.name}`, currentUser);
};

/**
 * حذف منتج
 */
export const deleteProduct = async (
  id: string,
  products: Product[],
  currentUser: User | null
): Promise<void> => {
  const product = products.find((p) => p.id === id);
  await deleteDoc(doc(db, buildCollectionPath("products"), id));
  await logActivity("delete", "product", id, `حذف منتج: ${product?.name || id}`, currentUser);
};

/**
 * إضافة عدة منتجات دفعة واحدة (استيراد)
 */
import { writeBatch } from "firebase/firestore";

export const addBulkProducts = async (
  products: Omit<Product, "id" | "createdAt">[],
  currentUser: User | null
): Promise<void> => {
  const batch = writeBatch(db);
  
  // We process in chunks of 500 (Firestore batch limit)
  const chunkSize = 500;
  for (let i = 0; i < products.length; i += chunkSize) {
    const chunk = products.slice(i, i + chunkSize);
    const currentBatch = writeBatch(db);
    
    chunk.forEach((product) => {
      const id = uuidv4();
      const docRef = doc(db, buildCollectionPath("products"), id);
      currentBatch.set(docRef, {
        ...product,
        id,
        storeBalances: product.storeBalances || { "store-main": product.quantity },
        createdAt: new Date().toISOString(),
      });
    });
    
    await currentBatch.commit();
  }

  await logActivity("add", "product", "bulk", `استيراد ${products.length} منتج`, currentUser);
};
