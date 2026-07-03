import { buildCollectionPath } from "../config/trialConfig";
import {
  doc,
  writeBatch,
  increment,
} from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import {
  Return,
  Product,
  Customer,
  Supplier,
  CashierShift,
  User,
  Settings
} from "../types";
import { addAuditLogToBatch } from "../services/auditService";

/**
 * إضافة مرتجع جديد
 */
export const addReturn = async (
  returnData: Omit<Return, "id">,
  state: {
    settings: Settings;
    customers: Customer[];
    suppliers: Supplier[];
    products: Product[];
    cashierShifts: CashierShift[];
    currentUser: User | null;
  }
): Promise<string> => {
  const batch = writeBatch(db);
  const id = uuidv4();
  
  // إنشاء مستند المرتجع
  const newReturn = {
    ...returnData,
    id,
  };
  batch.set(doc(db, buildCollectionPath("returns"), id), newReturn);

  // تسجيل النشاط
  addAuditLogToBatch(
    batch,
    "add",
    "return",
    id,
    `عملية مرتجع (${returnData.type === 'sale' ? 'مبيعات' : 'مشتريات'}) بقيمة ${returnData.totalAmount}`,
    state.currentUser
  );

  // تحديث كميات المنتجات
  returnData.items.forEach((item) => {
    const productRef = doc(db, buildCollectionPath("products"), item.productId);
    
    // المرتجع من المبيعات يزيد المخزون، والمرتجع للمشتريات ينقص المخزون
    const quantityChange = returnData.type === 'sale' ? item.quantity : -item.quantity;

    batch.update(productRef, { 
      quantity: increment(quantityChange),
      "storeBalances.store-main": increment(quantityChange)
    });
  });

  // معالجة الأرصدة وطريقة الدفع
  if (returnData.type === 'sale') {
    if (returnData.returnMethod === 'credit' && returnData.customerOrSupplierId) {
      // إرجاع مبيعات آجل -> يقلل المديونية على العميل
      batch.update(
        doc(db, buildCollectionPath("customers"), returnData.customerOrSupplierId),
        { balance: increment(-returnData.totalAmount) }
      );
    } else if (returnData.returnMethod === 'cash') {
      // إرجاع نقدي -> يقلل نقدية الكاشير الحالي
      const activeShift = state.cashierShifts.find(
        (s) => s.cashierId === returnData.cashierId && s.status === 'open'
      );
      if (activeShift) {
        batch.update(doc(db, buildCollectionPath("cashierShifts"), activeShift.id), {
          totalReturnsCash: increment(returnData.totalAmount),
          expectedCash: increment(-returnData.totalAmount) // النقدية المتوقعة تقل
        });
      }
    }
  } else if (returnData.type === 'purchase') {
    if (returnData.returnMethod === 'credit' && returnData.customerOrSupplierId) {
      // إرجاع مشتريات آجل -> يقلل المديونية للمورد
      batch.update(
        doc(db, buildCollectionPath("suppliers"), returnData.customerOrSupplierId),
        { balance: increment(-returnData.totalAmount) }
      );
    } else if (returnData.returnMethod === 'cash') {
      // إرجاع نقدي -> المورد يعيد لنا المال، تزيد نقدية الكاشير
      const activeShift = state.cashierShifts.find(
        (s) => s.cashierId === returnData.cashierId && s.status === 'open'
      );
      if (activeShift) {
        batch.update(doc(db, buildCollectionPath("cashierShifts"), activeShift.id), {
          totalReturnsCash: increment(-returnData.totalAmount), // بالسالب لأنها أموال داخلة
          expectedCash: increment(returnData.totalAmount) // النقدية المتوقعة تزيد
        });
      }
    }
  }

  await batch.commit();
  return id;
};
