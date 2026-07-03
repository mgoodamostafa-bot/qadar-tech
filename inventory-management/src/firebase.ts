import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, getFirestore, Firestore } from "firebase/firestore";

// 1. إعدادات قاعدة البيانات المركزية لترخيص Qedar Tech (التحكم بالعملاء والتراخيص)
const centralConfig = {
  apiKey: "AIzaSyA2sALFxYTpLi7iEA-YmlmdSNa52YeuZVg",
  authDomain: "m-gg-7c988.firebaseapp.com",
  projectId: "m-gg-7c988",
  storageBucket: "m-gg-7c988.firebasestorage.app",
  messagingSenderId: "540105266126",
  appId: "1:540105266126:web:61e1c402912c731bf7919f"
};

// تهيئة الاتصال المركزي باسم فريد لتجنب التداخل
export const centralApp = getApps().find(a => a.name === "central") || initializeApp(centralConfig, "central");
export const centralAuth = getAuth(centralApp);

// تهيئة آمنة لقاعدة البيانات المركزية لتجنب الانهيار في المتصفحات غير المتوافقة مع الكاش المحلي
let centralDbInstance: Firestore;
try {
  centralDbInstance = initializeFirestore(centralApp, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
  });
} catch (e) {
  console.warn("Central Firestore persistence initialization failed, falling back to default:", e);
  centralDbInstance = getFirestore(centralApp);
}
export const centralDb = centralDbInstance;

// 2. إعدادات قاعدة البيانات الخاصة بالعميل (تُقرأ وتُهيأ ديناميكياً)
const getClientConfig = () => {
  const stored = localStorage.getItem("qedar-db-config");
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch (e) {
    return null;
  }
};

const clientConfig = getClientConfig();

export const isFirebaseConfigured = () => !!clientConfig;

// تهيئة الاتصال الخاص بالعميل كـ Default App إذا توفرت الإعدادات
export const app = clientConfig 
  ? (getApps().find(a => a.name === "[DEFAULT]") || initializeApp(clientConfig)) 
  : null;

// تهيئة آمنة لقاعدة بيانات العميل لتجنب الانهيار في المتصفحات غير المتوافقة مع الكاش المحلي
let dbInstance: Firestore = null as unknown as Firestore;
if (app) {
  try {
    dbInstance = initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
    });
  } catch (e) {
    console.warn("Client Firestore persistence initialization failed, falling back to default:", e);
    dbInstance = getFirestore(app);
  }
}
export const db = dbInstance;

