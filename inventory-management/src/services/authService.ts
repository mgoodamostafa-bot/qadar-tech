/**
 * خدمة المصادقة والأمان
 * --------------------------------
 * تستبدل المقارنة المباشرة لكلمات المرور النصية بتشفير SHA-256 مع ملح (salt)
 * تستخدم Web Crypto API المتوفرة في جميع المتصفحات الحديثة
 */

import type { User } from '../data/types';

// ==================== ثوابت مفاتيح التخزين ====================

/** مفتاح حالة المصادقة في sessionStorage */
export const SESSION_AUTH_KEY = 'inventory-auth';

/** مفتاح معرّف المستخدم الحالي في sessionStorage */
export const SESSION_USER_ID_KEY = 'inventory-user-id';

/** مفتاح بصمة الجلسة في sessionStorage */
export const SESSION_FINGERPRINT_KEY = 'inventory-session-fp';

/** مفتاح وقت انتهاء الجلسة في sessionStorage */
export const SESSION_EXPIRY_KEY = 'inventory-session-expiry';

/** مدة صلاحية الجلسة بالمللي ثانية (8 ساعات) */
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

/** الفاصل المستخدم بين الملح والهاش في النص المخزّن */
const HASH_SEPARATOR = ':';

// ==================== توليد الملح ====================

/**
 * إنشاء ملح عشوائي آمن بطول 16 بايت
 * يُستخدم لتمليح كلمة المرور قبل التشفير لمنع هجمات جداول قوس قزح
 * @returns سلسلة نصية hex بطول 32 حرف
 */
export function generateSalt(): string {
  const buffer = new Uint8Array(16);
  crypto.getRandomValues(buffer);
  return Array.from(buffer)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// ==================== تشفير كلمة المرور ====================

/**
 * تشفير كلمة المرور باستخدام SHA-256 مع ملح
 * @param password كلمة المرور النصية
 * @param salt الملح العشوائي (إذا لم يُعطَ يُولّد تلقائياً)
 * @returns كائن يحتوي على الهاش والملح
 */
export async function hashPassword(
  password: string,
  salt?: string
): Promise<{ hash: string; salt: string }> {
  const actualSalt = salt || generateSalt();

  // دمج الملح مع كلمة المرور
  const saltedPassword = actualSalt + password;

  // تحويل النص إلى مصفوفة بايتات
  const encoder = new TextEncoder();
  const data = encoder.encode(saltedPassword);

  // تنفيذ SHA-256 عبر Web Crypto API
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);

  // تحويل النتيجة إلى سلسلة hex
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

  return { hash: hashHex, salt: actualSalt };
}

// ==================== التحقق من كلمة المرور ====================

/**
 * التحقق من صحة كلمة المرور بمقارنتها مع الهاش المخزّن
 * @param password كلمة المرور المُدخلة
 * @param storedHash الهاش المخزّن في قاعدة البيانات
 * @param salt الملح المخزّن في قاعدة البيانات
 * @returns true إذا تطابقت كلمة المرور
 */
export async function verifyPassword(
  password: string,
  storedHash: string,
  salt: string
): Promise<boolean> {
  const { hash } = await hashPassword(password, salt);
  return hash === storedHash;
}

// ==================== تحليل كلمة المرور المخزّنة ====================

/**
 * التحقق مما إذا كانت كلمة المرور مشفّرة (تحتوي على ملح:هاش) أو نصية
 * @param passwordField قيمة حقل كلمة المرور المخزّنة
 * @returns كائن يوضح إن كانت مشفّرة ويعيد الأجزاء
 */
export function parseStoredPassword(passwordField: string): {
  isHashed: boolean;
  hash: string;
  salt: string;
} {
  // كلمة المرور المشفّرة بصيغة: salt:hash
  // الملح = 32 حرف hex، الهاش = 64 حرف hex، المجموع مع الفاصل = 97 حرف
  if (passwordField.includes(HASH_SEPARATOR)) {
    const parts = passwordField.split(HASH_SEPARATOR);
    if (parts.length === 2 && parts[0].length === 32 && parts[1].length === 64) {
      return { isHashed: true, hash: parts[1], salt: parts[0] };
    }
  }
  // كلمة مرور نصية (غير مشفّرة — نظام قديم)
  return { isHashed: false, hash: '', salt: '' };
}

/**
 * تحويل كلمة المرور المشفّرة إلى صيغة التخزين: salt:hash
 */
export function formatHashedPassword(hash: string, salt: string): string {
  return `${salt}${HASH_SEPARATOR}${hash}`;
}

// ==================== تسجيل الدخول ====================

/**
 * التحقق من بيانات تسجيل الدخول
 * يدعم كلمات المرور النصية القديمة والمشفّرة الجديدة
 * @param username اسم المستخدم
 * @param password كلمة المرور المُدخلة
 * @param users قائمة المستخدمين من قاعدة البيانات
 * @returns بيانات المستخدم إذا نجح التحقق، أو null
 */
export async function login(
  username: string,
  password: string,
  users: User[]
): Promise<{
  user: User;
  needsPasswordMigration: boolean;
} | null> {
  const normalizedUsername = username.trim().toLowerCase();
  // البحث عن كل المستخدمين بنفس الاسم (في حال وجود تكرار بالخطأ)
  const matchedUsers = users.filter(
    (u) => (u.username || '').trim().toLowerCase() === normalizedUsername && u.active
  );

  if (matchedUsers.length === 0) return null;

  for (const user of matchedUsers) {
    const parsed = parseStoredPassword(user.password);

    if (parsed.isHashed) {
      // كلمة مرور مشفّرة — التحقق عبر الهاش
      const isValid = await verifyPassword(password, parsed.hash, parsed.salt);
      if (isValid) return { user, needsPasswordMigration: false };
    } else {
      // كلمة مرور نصية قديمة — مقارنة مباشرة
      if (user.password === password) {
        return { user, needsPasswordMigration: true };
      }
    }
  }

  return null;
}

// ==================== إدارة الجلسة ====================

/**
 * إنشاء بصمة بسيطة للمتصفح لربطها بالجلسة
 * تمنع استخدام الجلسة من متصفح أو جهاز آخر
 */
function generateBrowserFingerprint(): string {
  const parts = [
    navigator.userAgent,
    navigator.language,
    screen.width.toString(),
    screen.height.toString(),
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  ];
  // هاش بسيط — ليس أمنياً بالكامل لكنه يضيف طبقة حماية
  let hash = 0;
  const combined = parts.join('|');
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // تحويل إلى عدد صحيح 32-بت
  }
  return hash.toString(36);
}

/**
 * حفظ بيانات الجلسة بعد تسجيل الدخول بنجاح
 * @param userId معرّف المستخدم
 */
export function createSession(userId: string): void {
  const expiry = Date.now() + SESSION_DURATION_MS;
  const fingerprint = generateBrowserFingerprint();

  sessionStorage.setItem(SESSION_AUTH_KEY, 'true');
  sessionStorage.setItem(SESSION_USER_ID_KEY, userId);
  sessionStorage.setItem(SESSION_FINGERPRINT_KEY, fingerprint);
  sessionStorage.setItem(SESSION_EXPIRY_KEY, expiry.toString());
}

/**
 * التحقق من صلاحية الجلسة الحالية
 * يتحقق من: وجود الجلسة، عدم انتهاء الصلاحية، وتطابق بصمة المتصفح
 * @returns true إذا كانت الجلسة صالحة
 */
export function validateSession(): boolean {
  const auth = sessionStorage.getItem(SESSION_AUTH_KEY);
  const userId = sessionStorage.getItem(SESSION_USER_ID_KEY);
  const expiry = sessionStorage.getItem(SESSION_EXPIRY_KEY);
  const storedFingerprint = sessionStorage.getItem(SESSION_FINGERPRINT_KEY);

  // التحقق من وجود جميع بيانات الجلسة
  if (auth !== 'true' || !userId || !expiry) {
    return false;
  }

  // التحقق من عدم انتهاء صلاحية الجلسة
  const expiryTime = parseInt(expiry, 10);
  if (isNaN(expiryTime) || Date.now() > expiryTime) {
    // الجلسة منتهية — تنظيف تلقائي
    logout();
    return false;
  }

  // التحقق من بصمة المتصفح (إن وجدت)
  if (storedFingerprint) {
    const currentFingerprint = generateBrowserFingerprint();
    if (storedFingerprint !== currentFingerprint) {
      // بصمة المتصفح لا تتطابق — جلسة مشبوهة
      logout();
      return false;
    }
  }

  return true;
}

/**
 * تجديد صلاحية الجلسة (تمديد المهلة)
 * يُستدعى عند كل تفاعل من المستخدم لمنع انتهاء الجلسة أثناء الاستخدام
 */
export function refreshSession(): void {
  if (validateSession()) {
    const newExpiry = Date.now() + SESSION_DURATION_MS;
    sessionStorage.setItem(SESSION_EXPIRY_KEY, newExpiry.toString());
  }
}

/**
 * الحصول على معرّف المستخدم الحالي من الجلسة
 * @returns معرّف المستخدم أو null إذا لم تكن هناك جلسة صالحة
 */
export function getSessionUserId(): string | null {
  if (!validateSession()) return null;
  return sessionStorage.getItem(SESSION_USER_ID_KEY);
}

/**
 * تسجيل الخروج وتنظيف جميع بيانات الجلسة
 */
export function logout(): void {
  sessionStorage.removeItem(SESSION_AUTH_KEY);
  sessionStorage.removeItem(SESSION_USER_ID_KEY);
  sessionStorage.removeItem(SESSION_FINGERPRINT_KEY);
  sessionStorage.removeItem(SESSION_EXPIRY_KEY);
}

// ==================== ترحيل كلمات المرور ====================

/**
 * تشفير كلمة مرور نصية وإرجاع الصيغة الجاهزة للتخزين
 * يُستخدم عند ترحيل مستخدم من النظام القديم
 * @param plainPassword كلمة المرور النصية
 * @returns كلمة المرور المشفّرة بصيغة salt:hash
 */
export async function migratePassword(plainPassword: string): Promise<string> {
  const { hash, salt } = await hashPassword(plainPassword);
  return formatHashedPassword(hash, salt);
}

/**
 * التحقق مما إذا كان المستخدم يحتاج ترحيل كلمة مروره
 * @param user بيانات المستخدم
 * @returns true إذا كانت كلمة المرور نصية وتحتاج تشفير
 */
export function needsMigration(user: User): boolean {
  const parsed = parseStoredPassword(user.password);
  return !parsed.isHashed;
}
