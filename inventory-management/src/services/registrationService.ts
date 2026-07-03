/**
 * خدمة التسجيل الذاتي
 * =======================
 * تتولى إنشاء حسابات تجريبية تلقائية مع عزل البيانات
 * وتوليد تراخيص مربوطة بقاعدة بيانات "متجر الأمل" التجريبية المشتركة.
 */

import { v4 as uuidv4 } from "uuid";
import { doc, setDoc, collection, query, where, getDocs } from "firebase/firestore";
import { centralDb } from "../firebase";
import {
  TRIAL_FIREBASE_CONFIG,
  TRIAL_DAYS,
  TRIAL_KEY_PREFIX,
  STORAGE_KEY_TENANT_ID,
} from "../config/trialConfig";
import { defaultSettings, sampleUsers } from "../types";
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// ==================== الأنواع ====================

/** بيانات التسجيل المطلوبة من المستخدم */
export interface RegistrationData {
  fullName: string;
  email: string;
  phone: string;
  countryCode: string;
  currency: string;
  storeName: string;
  storeDomain: string;
  password: string;
}

/** مستند التسجيل في Firestore */
export interface RegistrationDoc extends RegistrationData {
  id: string;
  licenseKey: string;
  tenantId: string;
  storeDomain: string;
  status: "trial" | "active" | "expired" | "converted";
  planId: string;
  registeredAt: string;
  trialExpiryDate: string;
  convertedAt?: string;
  notes?: string;
  passwordHash: string;
}

/** نتيجة عملية التسجيل */
export interface RegistrationResult {
  success: boolean;
  error?: string;
  licenseKey?: string;
  tenantId?: string;
}

// ==================== تشفير كلمة المرور ====================

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ==================== توليد مفتاح ترخيص ====================

function generateTrialLicenseKey(storeName: string): string {
  const key = uuidv4().split('-')[0].toUpperCase();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `${TRIAL_KEY_PREFIX}-${key}-${random}`;
}

// ==================== التحقق من التكرار ====================

async function isEmailRegistered(email: string): Promise<boolean> {
  try {
    const q = query(
      collection(centralDb, "registrations"),
      where("email", "==", email.toLowerCase().trim())
    );
    const snapshot = await getDocs(q);
    return !snapshot.empty;
  } catch {
    return false; // في حالة الخطأ، نسمح بالتسجيل
  }
}

async function isPhoneRegistered(phone: string): Promise<boolean> {
  try {
    const q = query(
      collection(centralDb, "registrations"),
      where("phone", "==", phone.trim())
    );
    const snapshot = await getDocs(q);
    return !snapshot.empty;
  } catch {
    return false;
  }
}

export async function isDomainRegistered(domain: string): Promise<boolean> {
  if (!domain) return false;
  try {
    const q = query(
      collection(centralDb, "licenses"),
      where("storeDomain", "==", domain.toLowerCase().trim())
    );
    const snapshot = await getDocs(q);
    return !snapshot.empty;
  } catch {
    return false;
  }
}

// ==================== التسجيل الرئيسي ====================

/**
 * تسجيل حساب تجريبي جديد
 * 1. التحقق من عدم تكرار البريد/الجوال
 * 2. إنشاء مستند تسجيل في centralDb > registrations
 * 3. إنشاء ترخيص تجريبي في centralDb > licenses
 * 4. حفظ الإعدادات في localStorage لدخول النظام فوراً
 */
export async function registerTrialAccount(
  data: RegistrationData
): Promise<RegistrationResult> {
  // التحقق من الحقول المطلوبة
  if (!data.fullName.trim() || !data.email.trim() || !data.phone.trim() || !data.storeName.trim() || !data.password.trim() || !data.storeDomain.trim()) {
    return { success: false, error: "يرجى ملء جميع الحقول المطلوبة." };
  }

  // التحقق من صحة البريد الإلكتروني
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(data.email.trim())) {
    return { success: false, error: "البريد الإلكتروني غير صالح." };
  }

  // التحقق من طول كلمة المرور
  if (data.password.length < 8) {
    return { success: false, error: "كلمة المرور يجب أن تكون 8 أحرف على الأقل." };
  }

  // التحقق من تكرار البريد
  const emailExists = await isEmailRegistered(data.email);
  if (emailExists) {
    return { success: false, error: "هذا البريد الإلكتروني مسجل بالفعل. يرجى تسجيل الدخول." };
  }

  // التحقق من تكرار رقم الجوال
  const phoneExists = await isPhoneRegistered(data.phone);
  if (phoneExists) {
    return { success: false, error: "رقم الجوال هذا مسجل بالفعل." };
  }

  // التحقق من تكرار النطاق الفرعي
  if (data.storeDomain) {
    const domainExists = await isDomainRegistered(data.storeDomain);
    if (domainExists) {
      return { success: false, error: "اسم النطاق الفرعي (الرابط) مستخدم بالفعل، يرجى اختيار اسم آخر." };
    }
  }

  try {
    const registrationId = uuidv4();
    const tenantId = uuidv4().replace(/-/g, "").slice(0, 12); // معرف مستأجر قصير
    const licenseKey = generateTrialLicenseKey(data.storeName);
    const passwordHash = await hashPassword(data.password);

    const now = new Date();
    const expiryDate = new Date();
    expiryDate.setDate(now.getDate() + TRIAL_DAYS);

    // ===== 1. حفظ مستند التسجيل =====
    const registrationDoc: RegistrationDoc = {
      id: registrationId,
      fullName: data.fullName.trim(),
      email: data.email.toLowerCase().trim(),
      phone: data.phone.trim(),
      countryCode: data.countryCode,
      currency: data.currency,
      storeName: data.storeName.trim(),
      storeDomain: data.storeDomain.trim(),
      password: "", // لا نحفظ كلمة المرور بشكل نصي
      passwordHash,
      licenseKey,
      tenantId,
      status: "trial",
      planId: "basic",
      registeredAt: now.toISOString(),
      trialExpiryDate: expiryDate.toISOString(),
    };

    await setDoc(doc(centralDb, "registrations", registrationId), registrationDoc);

    // ===== 2. إنشاء ترخيص تجريبي =====
    const licenseData = {
      licenseKey,
      clientName: data.storeName.trim(),
      licenseType: "trial",
      trialDays: TRIAL_DAYS,
      createdAt: now.toISOString(),
      expiryDate: expiryDate.toISOString(),
      status: "active",
      firebaseConfig: TRIAL_FIREBASE_CONFIG,
      planId: "basic",
      registrationId, // ربط بالتسجيل
      tenantId, // معرف عزل البيانات
      isAutoTrial: true, // تمييز أنه تسجيل ذاتي
      source: "self-registration",
      quotas: {
        maxUsers: 2,
        maxWarehouses: 1,
        maxProducts: 500,
      },
    };

    await setDoc(doc(centralDb, "licenses", licenseKey), licenseData);

    // ===== 3. إنشاء إعدادات المتجر وتخزين اسم المتجر والساب دومين =====
    const trialAppName = `trial-${tenantId}`;
    const trialApp = initializeApp(TRIAL_FIREBASE_CONFIG, trialAppName);
    const trialDb = getFirestore(trialApp);
    
    await setDoc(doc(trialDb, `tenants/${tenantId}/system/settings`), {
      ...defaultSettings,
      storeName: data.storeName.trim(),
      storeDomain: data.storeDomain.trim()
    });

    // ===== 4. إنشاء المستخدم الافتراضي بكلمة المرور المختارة =====
    const adminUser = sampleUsers[0];
    await setDoc(doc(trialDb, `tenants/${tenantId}/users/${adminUser.id}`), {
      ...adminUser,
      password: data.password.trim(),
      createdAt: new Date().toISOString(),
    });

    // تنظيف البيانات القديمة لمنع تداخل الجلسات
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("qedar-") || key === STORAGE_KEY_TENANT_ID) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(k => {
      if (k) localStorage.removeItem(k);
    });
    sessionStorage.clear();

    // ===== 3. حفظ في localStorage =====
    localStorage.setItem("qedar-db-config", JSON.stringify(TRIAL_FIREBASE_CONFIG));
    localStorage.setItem("qedar-license-key", licenseKey);
    localStorage.setItem("qedar-license-type", "trial");
    localStorage.setItem("qedar-license-expiry", expiryDate.toISOString());
    localStorage.setItem("qedar-client-name", data.storeName.trim());
    localStorage.setItem("qedar-license-status", "active");
    localStorage.setItem("qedar-license-quotas", JSON.stringify(licenseData.quotas));
    localStorage.setItem(STORAGE_KEY_TENANT_ID, tenantId);

    return {
      success: true,
      licenseKey,
      tenantId,
    };
  } catch (err: any) {
    console.error("فشل التسجيل:", err);
    return {
      success: false,
      error: `حدث خطأ أثناء التسجيل: ${err.message || err}`,
    };
  }
}
