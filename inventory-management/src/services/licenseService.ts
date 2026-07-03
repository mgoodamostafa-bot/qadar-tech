/**
 * خدمة التراخيص والاشتراكات
 * --------------------------------
 * مسؤولة عن التحقق من صلاحية الترخيص، التخزين المحلي المؤقت،
 * والمزامنة التلقائية مع قاعدة البيانات المركزية
 * تم استخراجها من App.tsx لفصل المنطق عن واجهة المستخدم
 */

import { collection, getDocs, doc, getDoc, query, where } from 'firebase/firestore';
import { centralDb } from '../firebase';

// ==================== الأنواع ====================

/** حالة الترخيص */
export type LicenseStatus = 'loading' | 'valid' | 'invalid';

/** معلومات الترخيص المخزّنة محلياً */
export interface LicenseInfo {
  /** مفتاح الترخيص */
  key: string;
  /** نوع الترخيص */
  type: 'permanent' | 'trial' | 'subscription';
  /** تاريخ انتهاء الصلاحية (للتجريبي والاشتراكات) */
  expiryDate: string | null;
  /** اسم العميل */
  clientName: string;
  /** حالة الترخيص */
  status: string;
  /** الحصص والقيود */
  quotas: Record<string, unknown>;
  /** الصلاحيات الإضافية (مثل واتساب وتليجرام) */
  permissions: {
    whatsapp?: boolean;
    telegram?: boolean;
    pdfExport?: boolean;
    advancedReports?: boolean;
    loyaltySystem?: boolean;
    customSubdomain?: boolean;
  };
}

/** نتيجة التحقق من الترخيص */
export interface LicenseVerificationResult {
  /** حالة الترخيص بعد التحقق */
  status: LicenseStatus;
  /** رسالة الخطأ (في حالة عدم الصلاحية) */
  errorMessage: string;
  /** عدد الأيام المتبقية (للنسخة التجريبية فقط) */
  trialDaysLeft: number | null;
  /** عدد الأيام المتبقية (للاشتراكات المدفوعة فقط) */
  subscriptionDaysLeft: number | null;
  /** هل يجب إعادة تحميل الصفحة (تم تحديث إعدادات قاعدة البيانات) */
  requiresReload: boolean;
}

// ==================== مفاتيح التخزين المحلي ====================

/** مفتاح ترخيص النظام */
const STORAGE_KEY_LICENSE = 'qedar-license-key';
/** إعدادات قاعدة بيانات العميل */
const STORAGE_KEY_DB_CONFIG = 'qedar-db-config';
/** نوع الترخيص */
const STORAGE_KEY_LICENSE_TYPE = 'qedar-license-type';
/** تاريخ انتهاء الصلاحية */
const STORAGE_KEY_LICENSE_EXPIRY = 'qedar-license-expiry';
/** اسم العميل */
const STORAGE_KEY_CLIENT_NAME = 'qedar-client-name';
/** الحصص والقيود */
const STORAGE_KEY_QUOTAS = 'qedar-license-quotas';
/** الصلاحيات الإضافية */
const STORAGE_KEY_PERMISSIONS = 'qedar-license-permissions';
/** حالة الترخيص المخزّنة */
const STORAGE_KEY_LICENSE_STATUS = 'qedar-license-status';

// ==================== الدوال المساعدة ====================

/**
 * حساب عدد الأيام المتبقية حتى تاريخ معين
 * @param expiryDateStr تاريخ الانتهاء كنص
 * @returns عدد الأيام المتبقية أو null إذا انتهت الصلاحية
 */
function calculateDaysRemaining(expiryDateStr: string): number | null {
  const expiry = new Date(expiryDateStr);
  const now = new Date();
  if (now > expiry) return null; // منتهية الصلاحية

  const diffTime = expiry.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 0;
}

// ==================== التحقق من الترخيص ====================

/**
 * التحقق من صلاحية الترخيص من قاعدة البيانات المركزية
 * يبحث أولاً بمعرّف المشروع، ثم بمفتاح الترخيص المباشر
 * يدعم العمل في وضع عدم الاتصال باستخدام البيانات المخزّنة محلياً
 *
 * @returns نتيجة التحقق الشاملة
 */
export async function verifyLicense(): Promise<LicenseVerificationResult> {
  const key = localStorage.getItem(STORAGE_KEY_LICENSE);

  // لا يوجد مفتاح ترخيص محلياً
  if (!key) {
    return {
      status: 'invalid',
      errorMessage: 'مفتاح التفعيل غير موجود محلياً. يرجى تفعيل النظام.',
      trialDaysLeft: null,
      subscriptionDaysLeft: null,
      requiresReload: false,
    };
  }

  // قراءة إعدادات قاعدة بيانات العميل
  const configStr = localStorage.getItem(STORAGE_KEY_DB_CONFIG);
  let projectId = '';
  if (configStr) {
    try {
      projectId = JSON.parse(configStr).projectId || '';
    } catch (e) {
      console.warn('خطأ في تحليل إعدادات قاعدة البيانات المحلية:', e);
    }
  }

  try {
    // =============== البحث عن الترخيص في قاعدة البيانات المركزية ===============
    let licenseData: Record<string, any> | null = null;
    let _actualKey = key;

    // المحاولة الأولى: البحث بمعرّف المشروع (تخطي ذلك للحسابات التجريبية المشتركة لأن لديهم نفس المعرّف)
    if (projectId && projectId !== 'test-968ef') {
      try {
        const q = query(
          collection(centralDb, 'licenses'),
          where('firebaseConfig.projectId', '==', projectId)
        );
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          const matchedDoc = querySnapshot.docs[0];
          licenseData = matchedDoc.data();
          _actualKey = matchedDoc.id;
        }
      } catch (qErr) {
        console.warn('فشل البحث عن الترخيص بمعرّف المشروع، سيتم المحاولة بالمفتاح المباشر:', qErr);
      }
    }

    // المحاولة الثانية: البحث المباشر بمفتاح الترخيص (إذا لم يكن HOSTING-)
    if (!licenseData && !key.startsWith('HOSTING-')) {
      const docRef = doc(centralDb, 'licenses', key);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        licenseData = docSnap.data();
      }
    }

    // لم يُعثر على الترخيص
    if (!licenseData) {
      if (key.startsWith('HOSTING-')) {
        return {
          status: 'invalid',
          errorMessage: 'هذا المشروع غير مسجل في نظام تراخيص Qedar Tech. يرجى تفعيل الاشتراك.',
          trialDaysLeft: null,
          subscriptionDaysLeft: null,
          requiresReload: false,
        };
      }
      return {
        status: 'invalid',
        errorMessage: 'مفتاح التفعيل هذا غير صالح أو تم إلغاؤه من الإدارة.',
        trialDaysLeft: null,
        subscriptionDaysLeft: null,
        requiresReload: false,
      };
    }

    // التحقق من أن الترخيص نشط
    if (licenseData.status !== 'active') {
      return {
        status: 'invalid',
        errorMessage: 'هذا الاشتراك غير نشط حالياً. يرجى التواصل مع الإدارة للتفعيل.',
        trialDaysLeft: null,
        subscriptionDaysLeft: null,
        requiresReload: false,
      };
    }

    // =============== تخزين بيانات الترخيص محلياً ===============
    _cacheLicenseData(licenseData);

    // =============== التحقق من الفترة التجريبية والاشتراكات ===============
    let trialDaysLeft: number | null = null;
    let subscriptionDaysLeft: number | null = null;
    
    if ((licenseData.licenseType === 'trial' || licenseData.licenseType === 'subscription') && licenseData.expiryDate) {
      const remaining = calculateDaysRemaining(licenseData.expiryDate);
      if (remaining === null) {
        return {
          status: 'invalid',
          errorMessage: licenseData.licenseType === 'trial' ? 'عذراً، انتهت الفترة التجريبية المخصصة لهذا المتجر.' : 'لقد انتهت فترة الاشتراك الخاصة بك. يرجى تجديد الاشتراك.',
          trialDaysLeft: null,
          subscriptionDaysLeft: null,
          requiresReload: false,
        };
      }
      if (licenseData.licenseType === 'trial') {
        trialDaysLeft = remaining;
      } else {
        subscriptionDaysLeft = remaining;
      }
    }

    // =============== المزامنة التلقائية لإعدادات قاعدة البيانات (Auto-Healing) ===============
    if (licenseData.firebaseConfig) {
      const centralConfigStr = JSON.stringify(licenseData.firebaseConfig);
      try {
        const parsedLocal = configStr ? JSON.parse(configStr) : {};
        if (!configStr || parsedLocal.projectId !== licenseData.firebaseConfig.projectId) {
          console.log('تم كشف اختلاف في إعدادات الربط السحابي، جاري التحديث التلقائي للمتصفح...');
          localStorage.setItem(STORAGE_KEY_DB_CONFIG, centralConfigStr);
          sessionStorage.removeItem('inventory-auth');
          sessionStorage.removeItem('inventory-user-id');
          return {
            status: 'valid',
            errorMessage: '',
            trialDaysLeft,
            subscriptionDaysLeft,
            requiresReload: true, // يجب إعادة تحميل الصفحة
          };
        }
      } catch (e) {
        localStorage.setItem(STORAGE_KEY_DB_CONFIG, centralConfigStr);
        return {
          status: 'valid',
          errorMessage: '',
          trialDaysLeft,
          subscriptionDaysLeft,
          requiresReload: true,
        };
      }
    }

    return {
      status: 'valid',
      errorMessage: '',
      trialDaysLeft,
      subscriptionDaysLeft,
      requiresReload: false,
    };
  } catch (err) {
    // =============== وضع عدم الاتصال — العمل من البيانات المحلية المؤقتة ===============
    console.warn('فشل التحقق من الترخيص سحابياً، سيتم التشغيل في الوضع المحلي المؤقت', err);
    return _verifyFromCache(key);
  }
}

// ==================== التحقق من الترخيص المؤقت (وضع عدم الاتصال) ====================

/**
 * التحقق من الترخيص باستخدام البيانات المخزّنة محلياً
 * يُستخدم عند فشل الاتصال بقاعدة البيانات المركزية
 */
function _verifyFromCache(key: string): LicenseVerificationResult {
  const cachedStatus = localStorage.getItem(STORAGE_KEY_LICENSE_STATUS) || 'active';
  if (cachedStatus !== 'active') {
    return {
      status: 'invalid',
      errorMessage: 'هذا الاشتراك غير نشط حالياً. يرجى التواصل مع الإدارة للتفعيل.',
      trialDaysLeft: null,
      subscriptionDaysLeft: null,
      requiresReload: false,
    };
  }

  const cachedType =
    localStorage.getItem(STORAGE_KEY_LICENSE_TYPE) ||
    (key.startsWith('HOSTING-') ? 'trial' : 'permanent');
  const cachedExpiry = localStorage.getItem(STORAGE_KEY_LICENSE_EXPIRY);

  let trialDaysLeft: number | null = null;
  let subscriptionDaysLeft: number | null = null;
  
  if ((cachedType === 'trial' || cachedType === 'subscription') && cachedExpiry) {
    const remaining = calculateDaysRemaining(cachedExpiry);
    if (remaining === null) {
      return {
        status: 'invalid',
        errorMessage: cachedType === 'trial' ? 'عذراً، انتهت الفترة التجريبية المخصصة لهذا المتجر.' : 'لقد انتهت فترة الاشتراك الخاصة بك. يرجى تجديد الاشتراك.',
        trialDaysLeft: null,
        subscriptionDaysLeft: null,
        requiresReload: false,
      };
    }
    if (cachedType === 'trial') {
      trialDaysLeft = remaining;
    } else {
      subscriptionDaysLeft = remaining;
    }
  }

  return {
    status: 'valid',
    errorMessage: '',
    trialDaysLeft,
    subscriptionDaysLeft,
    requiresReload: false,
  };
}

// ==================== تخزين بيانات الترخيص محلياً ====================

/**
 * حفظ بيانات الترخيص في التخزين المحلي للاستخدام في وضع عدم الاتصال
 */
function _cacheLicenseData(licenseData: Record<string, any>): void {
  localStorage.setItem(STORAGE_KEY_LICENSE_TYPE, licenseData.licenseType || 'permanent');
  localStorage.setItem(STORAGE_KEY_LICENSE_EXPIRY, licenseData.expiryDate || '');
  localStorage.setItem(STORAGE_KEY_CLIENT_NAME, licenseData.clientName || '');
  localStorage.setItem(STORAGE_KEY_QUOTAS, JSON.stringify(licenseData.quotas || {}));
  localStorage.setItem(STORAGE_KEY_PERMISSIONS, JSON.stringify(licenseData.permissions || {}));
  localStorage.setItem(STORAGE_KEY_LICENSE_STATUS, licenseData.status || 'active');
}

// ==================== معلومات الترخيص المخزّنة ====================

/**
 * جلب معلومات الترخيص المخزّنة محلياً
 * @returns بيانات الترخيص المحلية أو null إذا لم تكن موجودة
 */
export function getCachedLicenseInfo(): LicenseInfo | null {
  const key = localStorage.getItem(STORAGE_KEY_LICENSE);
  if (!key) return null;

  return {
    key,
    type: (localStorage.getItem(STORAGE_KEY_LICENSE_TYPE) as 'permanent' | 'trial' | 'subscription') || 'permanent',
    expiryDate: localStorage.getItem(STORAGE_KEY_LICENSE_EXPIRY) || null,
    clientName: localStorage.getItem(STORAGE_KEY_CLIENT_NAME) || '',
    status: localStorage.getItem(STORAGE_KEY_LICENSE_STATUS) || 'active',
    quotas: (() => {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY_QUOTAS) || '{}');
      } catch {
        return {};
      }
    })(),
    permissions: (() => {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY_PERMISSIONS) || '{}');
      } catch {
        return {};
      }
    })(),
  };
}

// ==================== فك ارتباط الترخيص ====================

/**
 * فك ارتباط الترخيص الحالي ومسح جميع البيانات المحلية المتعلقة به
 * يُستخدم عند رغبة المستخدم في تغيير المتجر أو إعادة التفعيل
 */
export function disconnectLicense(): void {
  localStorage.removeItem(STORAGE_KEY_DB_CONFIG);
  localStorage.removeItem(STORAGE_KEY_LICENSE);
  localStorage.removeItem(STORAGE_KEY_LICENSE_TYPE);
  localStorage.removeItem(STORAGE_KEY_LICENSE_EXPIRY);
  localStorage.removeItem(STORAGE_KEY_CLIENT_NAME);
  localStorage.removeItem(STORAGE_KEY_QUOTAS);
  localStorage.removeItem(STORAGE_KEY_PERMISSIONS);
  localStorage.removeItem(STORAGE_KEY_LICENSE_STATUS);
  sessionStorage.removeItem('inventory-auth');
}

// ==================== الأيام المتبقية للتجريبي ====================

/**
 * حساب عدد الأيام المتبقية للنسخة التجريبية من البيانات المحلية
 * @returns عدد الأيام المتبقية أو null إذا كان الترخيص دائماً
 */
export function getTrialDaysRemaining(): number | null {
  const licenseType = localStorage.getItem(STORAGE_KEY_LICENSE_TYPE);
  const expiryDate = localStorage.getItem(STORAGE_KEY_LICENSE_EXPIRY);

  if (licenseType !== 'trial' || !expiryDate) return null;

  return calculateDaysRemaining(expiryDate);
}

export function getSubscriptionDaysRemaining(): number | null {
  const licenseType = localStorage.getItem(STORAGE_KEY_LICENSE_TYPE);
  const expiryDate = localStorage.getItem(STORAGE_KEY_LICENSE_EXPIRY);

  if (licenseType !== 'subscription' || !expiryDate) return null;

  return calculateDaysRemaining(expiryDate);
}

// ==================== التحقق السريع (بدون اتصال) ====================

/**
 * تحقق سريع مما إذا كان هناك مفتاح ترخيص مخزّن
 * لا يتصل بقاعدة البيانات المركزية — للعرض المبدئي فقط
 * @returns true إذا وجد مفتاح ترخيص محلي
 */
export function hasLocalLicenseKey(): boolean {
  return !!localStorage.getItem(STORAGE_KEY_LICENSE);
}
