/**
 * وحدة سجل المراجعة - تصدير أنواع ودوال مساعدة
 * البيانات تُقرأ عبر الاشتراك الحقيقي في AppContext
 * هذا الملف يوفر دوال مساعدة للتصفية والبحث في السجلات
 */

import { AuditLog } from "../data/types";

/**
 * تصفية سجلات المراجعة حسب نوع الكيان
 */
export const filterByEntityType = (
  logs: AuditLog[],
  entityType: string
): AuditLog[] => {
  return logs.filter((log) => log.entityType === entityType);
};

/**
 * تصفية سجلات المراجعة حسب المستخدم
 */
export const filterByUser = (
  logs: AuditLog[],
  userId: string
): AuditLog[] => {
  return logs.filter((log) => log.userId === userId);
};

/**
 * تصفية سجلات المراجعة حسب نوع الإجراء
 */
export const filterByAction = (
  logs: AuditLog[],
  action: string
): AuditLog[] => {
  return logs.filter((log) => log.action === action);
};

/**
 * تصفية سجلات المراجعة حسب نطاق زمني
 */
export const filterByDateRange = (
  logs: AuditLog[],
  startDate: string,
  endDate: string
): AuditLog[] => {
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();
  return logs.filter((log) => {
    const logTime = new Date(log.createdAt).getTime();
    return logTime >= start && logTime <= end;
  });
};

/**
 * البحث في سجلات المراجعة بكلمة مفتاحية
 */
export const searchLogs = (
  logs: AuditLog[],
  keyword: string
): AuditLog[] => {
  const lowerKeyword = keyword.toLowerCase();
  return logs.filter(
    (log) =>
      log.details.toLowerCase().includes(lowerKeyword) ||
      log.userName.toLowerCase().includes(lowerKeyword) ||
      log.entityType.toLowerCase().includes(lowerKeyword) ||
      log.action.toLowerCase().includes(lowerKeyword)
  );
};
