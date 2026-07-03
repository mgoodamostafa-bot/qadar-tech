import { v4 as uuidv4 } from "uuid";
import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  Unsubscribe,
  DocumentData,
  WriteBatch,
} from "firebase/firestore";
import { db } from "../firebase";
import { buildCollectionPath } from "../config/trialConfig";

/**
 * وصف العملية في الدُفعة (Batch)
 */
export interface BatchOperation {
  type: "set" | "update" | "delete";
  collectionName: string;
  docId: string;
  data?: Record<string, any>;
  /** إذا كان true يُدمج البيانات بدلاً من استبدالها (merge) */
  merge?: boolean;
}

/**
 * بناء مسار المجموعة مع دعم عزل المستأجرين
 * للحسابات التجريبية: tenants/{tenantId}/{collectionName}
 * للحسابات المدفوعة: {collectionName} كما هو
 */
const resolvePath = (collectionName: string): string => {
  return buildCollectionPath(collectionName);
};

/**
 * جلب كل المستندات من مجموعة معينة
 */
export const getCollection = async <T = DocumentData>(
  collectionName: string
): Promise<T[]> => {
  const snapshot = await getDocs(collection(db, resolvePath(collectionName)));
  return snapshot.docs.map((d) => d.data() as T);
};

/**
 * إضافة مستند جديد مع معرّف uuid
 * يُرجع المعرّف المولّد
 */
export const addDocument = async <T extends Record<string, any>>(
  collectionName: string,
  data: T
): Promise<string> => {
  const id = uuidv4();
  const path = resolvePath(collectionName);
  await setDoc(doc(db, path, id), { ...data, id });
  return id;
};

/**
 * تحديث مستند موجود
 */
export const updateDocument = async <T extends Record<string, any>>(
  collectionName: string,
  id: string,
  data: T
): Promise<void> => {
  await setDoc(doc(db, resolvePath(collectionName), id), data);
};

/**
 * حذف مستند
 */
export const deleteDocument = async (
  collectionName: string,
  id: string
): Promise<void> => {
  await deleteDoc(doc(db, resolvePath(collectionName), id));
};

/**
 * الاشتراك بتحديثات مجموعة في الوقت الحقيقي (onSnapshot)
 * يُرجع دالة إلغاء الاشتراك
 */
export const subscribeToCollection = <T = DocumentData>(
  collectionName: string,
  callback: (data: T[]) => void,
  onError?: (error: Error) => void
): Unsubscribe => {
  return onSnapshot(
    collection(db, resolvePath(collectionName)),
    (snapshot) => {
      const data = snapshot.docs.map((d) => d.data() as T);
      callback(data);
    },
    (error) => {
      console.error(`خطأ في الاشتراك بمجموعة ${collectionName}:`, error);
      onError?.(error);
    }
  );
};

/**
 * الاشتراك بتحديثات مستند واحد في الوقت الحقيقي
 * @param path مسار المستند مثل "system/settings"
 */
export const subscribeToDocument = <T = DocumentData>(
  path: string,
  callback: (data: T | null) => void,
  onError?: (error: Error) => void
): Unsubscribe => {
  // path مثل "system/settings" → collection = "system", docId = "settings"
  const segments = path.split("/");
  const collectionName = segments.slice(0, -1).join("/");
  const docId = segments[segments.length - 1];
  const resolvedCollection = resolvePath(collectionName);

  return onSnapshot(
    doc(db, resolvedCollection, docId),
    (docSnap) => {
      if (docSnap.exists()) {
        callback(docSnap.data() as T);
      } else {
        callback(null);
      }
    },
    (error) => {
      console.error(`خطأ في الاشتراك بمستند ${path}:`, error);
      onError?.(error);
    }
  );
};

/**
 * تنفيذ عمليات دُفعة (batch) متعددة دفعة واحدة
 */
export const batchWrite = async (
  operations: BatchOperation[]
): Promise<void> => {
  const batch = writeBatch(db);

  operations.forEach((op) => {
    const ref = doc(db, resolvePath(op.collectionName), op.docId);
    switch (op.type) {
      case "set":
        if (op.merge) {
          batch.set(ref, op.data || {}, { merge: true });
        } else {
          batch.set(ref, op.data || {});
        }
        break;
      case "update":
        batch.update(ref, op.data || {});
        break;
      case "delete":
        batch.delete(ref);
        break;
    }
  });

  await batch.commit();
};

/**
 * إنشاء كائن WriteBatch خام للاستخدام المتقدم
 * (العمليات المعقدة التي تحتاج increment / arrayUnion)
 */
export const createBatch = (): WriteBatch => {
  return writeBatch(db);
};

/**
 * الحصول على مرجع مستند Firestore (مع دعم عزل المستأجرين)
 */
export const getDocRef = (collectionName: string, docId: string) => {
  return doc(db, resolvePath(collectionName), docId);
};

/**
 * توليد معرّف فريد
 */
export const generateId = (): string => {
  return uuidv4();
};
