import { getDocs, collection, setDoc, doc, writeBatch, query, where, limit, updateDoc, getFirestore } from "firebase/firestore";
import { initializeApp, getApps } from "firebase/app";
import { centralDb } from "../firebase";
import { TRIAL_FIREBASE_CONFIG } from "../config/trialConfig";

const COLLECTIONS_TO_MIGRATE = [
  "products",
  "categories",
  "users",
  "sales",
  "purchases",
  "suppliers",
  "customers",
  "expenses",
  "debts",
  "damages",
  "invoices",
  "returns",
  "representatives",
  "attendance",
  "cashierShifts",
  "system",
  "loyaltyTransactions",
  "branches",
  "auditLogs"
];

export async function assignAndMigrateDatabase(
  licenseKey: string,
  clientName: string,
  tenantId: string,
  onProgress?: (msg: string) => void
): Promise<any> { // returns the new firebase config
  if (onProgress) onProgress("جاري البحث عن قاعدة بيانات متاحة في المخزون...");
  
  // 1. Get a waiting config
  const q = query(collection(centralDb, "dbPool"), where("status", "==", "waiting"), limit(1));
  const poolSnap = await getDocs(q);
  
  if (poolSnap.empty) {
    throw new Error("لا توجد قواعد بيانات متاحة في المخزون. يرجى إضافة مشاريع Firebase جديدة أولاً.");
  }
  
  const poolDoc = poolSnap.docs[0];
  const newConfig = poolDoc.data().config;
  
  // 2. Mark it as used
  if (onProgress) onProgress("تم إيجاد قاعدة بيانات. جاري التخصيص...");
  await updateDoc(doc(centralDb, "dbPool", poolDoc.id), {
    status: "used",
    assignedTo: clientName,
    assignedToLicenseKey: licenseKey,
    assignedAt: new Date().toISOString()
  });

  // 3. Migrate Data
  if (onProgress) onProgress("بدء ترحيل البيانات من القاعدة المشتركة إلى المستقلة...");
  
  // Setup Trial DB
  const trialAppName = `migration-trial-${tenantId}`;
  const trialApp = getApps().find(a => a.name === trialAppName) || initializeApp(TRIAL_FIREBASE_CONFIG, trialAppName);
  const trialDb = getFirestore(trialApp);

  // Setup New DB
  const newAppName = `migration-new-${poolDoc.id}`;
  const newApp = getApps().find(a => a.name === newAppName) || initializeApp(newConfig, newAppName);
  const newDb = getFirestore(newApp);

  // Copy each collection
  for (const colName of COLLECTIONS_TO_MIGRATE) {
    if (onProgress) onProgress(`جاري نقل جدول: ${colName}`);
    
    try {
      const trialColPath = `tenants/${tenantId}/${colName}`;
      const snap = await getDocs(collection(trialDb, trialColPath));
      
      if (!snap.empty) {
        // Write in batches of 500
        let batch = writeBatch(newDb);
        let count = 0;
        
        for (const docSnap of snap.docs) {
          const newDocRef = doc(newDb, colName, docSnap.id);
          batch.set(newDocRef, docSnap.data());
          count++;
          
          if (count % 500 === 0) {
            await batch.commit();
            batch = writeBatch(newDb);
          }
        }
        
        if (count % 500 !== 0) {
          await batch.commit();
        }
      }
    } catch (err) {
      console.error(`Error migrating collection ${colName}:`, err);
    }
  }

  if (onProgress) onProgress("تم الانتهاء من الترحيل وتخصيص قاعدة البيانات بنجاح!");
  
  return newConfig;
}
