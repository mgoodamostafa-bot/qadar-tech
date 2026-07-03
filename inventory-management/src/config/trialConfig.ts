/**
 * إعدادات قاعدة البيانات التجريبية المشتركة
 * ============================================
 * تُستخدم لجميع الحسابات التجريبية الذاتية التسجيل.
 * كل مستخدم تجريبي يحصل على مساحة بيانات منفصلة (tenant isolation)
 * عبر sub-collections تحت مستند المستأجر في مشروع Firebase واحد.
 */

/** إعدادات Firebase للمشروع التجريبي المشترك (متجر الأمل) */
export const TRIAL_FIREBASE_CONFIG = {
  apiKey: "AIzaSyACJv5Fg7NxiPGs2HCxeFb8QWdTj1JvkYg",
  authDomain: "test-968ef.firebaseapp.com",
  projectId: "test-968ef",
  storageBucket: "test-968ef.firebasestorage.app",
  messagingSenderId: "1086605501340",
  appId: "1:1086605501340:web:26369f55449eef3045de59",
};

/** عدد أيام الفترة التجريبية المجانية */
export const TRIAL_DAYS = 14;

/** اسم المتجر التجريبي الافتراضي */
export const TRIAL_STORE_NAME = "متجر الأمل (تجريبي)";

/** بادئة مفتاح الترخيص للتسجيل الذاتي */
export const TRIAL_KEY_PREFIX = "TRIAL-AUTO";

/** مفتاح localStorage لمعرف المستأجر (tenant) */
export const STORAGE_KEY_TENANT_ID = "qedar-tenant-id";

/** التحقق مما إذا كان الحساب الحالي تجريبي مشترك (يحتاج tenant isolation) */
export function isSharedTrialAccount(): boolean {
  const config = localStorage.getItem("qedar-db-config");
  const tenantId = localStorage.getItem(STORAGE_KEY_TENANT_ID);
  if (!config || !tenantId) return false;
  try {
    const parsed = JSON.parse(config);
    return parsed.projectId === TRIAL_FIREBASE_CONFIG.projectId;
  } catch {
    return false;
  }
}

/** جلب معرف المستأجر الحالي (أو null إذا لم يكن تجريبي مشترك) */
export function getCurrentTenantId(): string | null {
  if (!isSharedTrialAccount()) return null;
  return localStorage.getItem(STORAGE_KEY_TENANT_ID);
}

/** بناء مسار المجموعة مع دعم tenant isolation */
export function buildCollectionPath(baseName: string): string {
  const tenantId = getCurrentTenantId();
  if (tenantId) {
    return `tenants/${tenantId}/${baseName}`;
  }
  return baseName;
}

/** بناء مسار مستند مع دعم tenant isolation */
export function buildDocPath(baseName: string, docId: string): string {
  const tenantId = getCurrentTenantId();
  if (tenantId) {
    return `tenants/${tenantId}/${baseName}/${docId}`;
  }
  return `${baseName}/${docId}`;
}

/** الدول المدعومة مع أكواد الاتصال والعملات */
export const SUPPORTED_COUNTRIES = [
  { code: "EG", name: "مصر", dialCode: "+20", currency: "EGP", flag: "🇪🇬" },
  { code: "SA", name: "السعودية", dialCode: "+966", currency: "SAR", flag: "🇸🇦" },
  { code: "AE", name: "الإمارات", dialCode: "+971", currency: "AED", flag: "🇦🇪" },
  { code: "KW", name: "الكويت", dialCode: "+965", currency: "KWD", flag: "🇰🇼" },
  { code: "QA", name: "قطر", dialCode: "+974", currency: "QAR", flag: "🇶🇦" },
  { code: "BH", name: "البحرين", dialCode: "+973", currency: "BHD", flag: "🇧🇭" },
  { code: "OM", name: "عُمان", dialCode: "+968", currency: "OMR", flag: "🇴🇲" },
  { code: "JO", name: "الأردن", dialCode: "+962", currency: "JOD", flag: "🇯🇴" },
  { code: "IQ", name: "العراق", dialCode: "+964", currency: "IQD", flag: "🇮🇶" },
  { code: "LB", name: "لبنان", dialCode: "+961", currency: "LBP", flag: "🇱🇧" },
  { code: "PS", name: "فلسطين", dialCode: "+970", currency: "ILS", flag: "🇵🇸" },
  { code: "SD", name: "السودان", dialCode: "+249", currency: "SDG", flag: "🇸🇩" },
  { code: "LY", name: "ليبيا", dialCode: "+218", currency: "LYD", flag: "🇱🇾" },
  { code: "TN", name: "تونس", dialCode: "+216", currency: "TND", flag: "🇹🇳" },
  { code: "DZ", name: "الجزائر", dialCode: "+213", currency: "DZD", flag: "🇩🇿" },
  { code: "MA", name: "المغرب", dialCode: "+212", currency: "MAD", flag: "🇲🇦" },
  { code: "YE", name: "اليمن", dialCode: "+967", currency: "YER", flag: "🇾🇪" },
  { code: "SY", name: "سوريا", dialCode: "+963", currency: "SYP", flag: "🇸🇾" },
];
