import { doc, writeBatch, getDoc } from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import { buildCollectionPath } from "../config/trialConfig";
import { StockTransfer, User, Product } from "../types";
import { addAuditLogToBatch } from "../services/auditService";

export const addStockTransfer = async (
  transfer: Omit<StockTransfer, "id" | "createdAt">,
  products: Product[],
  currentUser: User | null
): Promise<string> => {
  const batch = writeBatch(db);
  const transfersPath = buildCollectionPath("stockTransfers");
  const productsPath = buildCollectionPath("products");
  
  const id = uuidv4();
  const newTransfer: StockTransfer = {
    ...transfer,
    id,
    date: new Date().toISOString(),
  };

  batch.set(doc(db, transfersPath, id), newTransfer);

  if (newTransfer.status === "completed") {
    const product = products.find(p => p.id === newTransfer.productId);
    if (!product) throw new Error("المنتج غير موجود");

    const storeBalances = { ...(product.storeBalances || {}) };
    
    const fromBalance = storeBalances[newTransfer.fromStoreId] || 0;
    if (fromBalance < newTransfer.quantity) {
      throw new Error(`الرصيد في المخزن المحول منه لا يكفي (المتاح: ${fromBalance})`);
    }

    storeBalances[newTransfer.fromStoreId] = fromBalance - newTransfer.quantity;
    storeBalances[newTransfer.toStoreId] = (storeBalances[newTransfer.toStoreId] || 0) + newTransfer.quantity;

    batch.update(doc(db, productsPath, product.id), { storeBalances });
  }

  addAuditLogToBatch(
    batch,
    "add",
    "stockTransfer",
    id,
    `طلب تحويل مخزون: ${transfer.productName} (الكمية: ${transfer.quantity})`,
    currentUser
  );

  await batch.commit();
  return id;
};

export const updateStockTransferStatus = async (
  transferId: string,
  newStatus: 'completed' | 'cancelled',
  transfers: StockTransfer[],
  products: Product[],
  currentUser: User | null
): Promise<void> => {
  const transfer = transfers.find(t => t.id === transferId);
  if (!transfer) throw new Error("طلب التحويل غير موجود");
  if (transfer.status !== 'pending') throw new Error("لا يمكن تعديل طلب تم اكتماله أو إلغاؤه مسبقاً");

  const batch = writeBatch(db);
  const transfersPath = buildCollectionPath("stockTransfers");
  const productsPath = buildCollectionPath("products");

  batch.update(doc(db, transfersPath, transferId), { status: newStatus });

  if (newStatus === "completed") {
    const product = products.find(p => p.id === transfer.productId);
    if (!product) throw new Error("المنتج غير موجود");

    const storeBalances = { ...(product.storeBalances || {}) };
    
    const fromBalance = storeBalances[transfer.fromStoreId] || 0;
    if (fromBalance < transfer.quantity) {
      throw new Error(`الرصيد في المخزن المحول منه لا يكفي (المتاح: ${fromBalance})`);
    }

    storeBalances[transfer.fromStoreId] = fromBalance - transfer.quantity;
    storeBalances[transfer.toStoreId] = (storeBalances[transfer.toStoreId] || 0) + transfer.quantity;

    batch.update(doc(db, productsPath, product.id), { storeBalances });
  }

  addAuditLogToBatch(
    batch,
    "update",
    "stockTransfer",
    transferId,
    `تحديث حالة تحويل المخزون إلى ${newStatus}`,
    currentUser
  );

  await batch.commit();
};

export const deleteStockTransfer = async (
  id: string,
  transfers: StockTransfer[],
  products: Product[],
  currentUser: User | null
): Promise<void> => {
  const transfer = transfers.find(t => t.id === id);
  if (!transfer) throw new Error("طلب التحويل غير موجود");
  
  const batch = writeBatch(db);
  const transfersPath = buildCollectionPath("stockTransfers");
  const productsPath = buildCollectionPath("products");

  // إذا كان مكتملاً، يجب إعادة الكميات
  if (transfer.status === "completed") {
    const product = products.find(p => p.id === transfer.productId);
    if (product) {
      const storeBalances = { ...(product.storeBalances || {}) };
      storeBalances[transfer.fromStoreId] = (storeBalances[transfer.fromStoreId] || 0) + transfer.quantity;
      storeBalances[transfer.toStoreId] = Math.max(0, (storeBalances[transfer.toStoreId] || 0) - transfer.quantity);
      batch.update(doc(db, productsPath, product.id), { storeBalances });
    }
  }

  batch.delete(doc(db, transfersPath, id));
  addAuditLogToBatch(
    batch,
    "delete",
    "stockTransfer",
    id,
    `حذف طلب تحويل مخزون`,
    currentUser
  );

  await batch.commit();
};
