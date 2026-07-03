import { buildCollectionPath } from "../config/trialConfig";
import { v4 as uuidv4 } from "uuid";
import { doc, setDoc, WriteBatch } from "firebase/firestore";
import { db } from "../firebase";
import { AuditLog, User } from "../data/types";

/**
 * تسجيل نشاط في سجل المراجعة
 */
export const logActivity = async (
  action: string,
  entityType: string,
  entityId: string,
  details: string,
  currentUser: User | null
): Promise<void> => {
  if (!currentUser) return;
  const id = uuidv4();
  const logData: AuditLog = {
    id,
    action,
    entityType,
    entityId,
    details,
    userId: currentUser.id,
    userName: currentUser.name,
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(db, buildCollectionPath("auditLogs"), id), logData);
};

/**
 * إضافة سجل مراجعة داخل عملية دُفعة (batch)
 * يُستخدم عندما يكون التسجيل جزءاً من عملية أكبر
 */
export const addAuditLogToBatch = (
  batch: WriteBatch,
  action: string,
  entityType: string,
  entityId: string,
  details: string,
  currentUser: User | null
): void => {
  if (!currentUser) return;
  const logId = uuidv4();
  const logData: AuditLog = {
    id: logId,
    action,
    entityType,
    entityId,
    details,
    userId: currentUser.id,
    userName: currentUser.name,
    createdAt: new Date().toISOString(),
  };
  batch.set(doc(db, buildCollectionPath("auditLogs"), logId), logData);
};

/**
 * إضافة سجل مراجعة نظام (بدون مستخدم)
 * يُستخدم للعمليات التلقائية
 */
export const logSystemActivity = (
  batch: WriteBatch,
  action: string,
  entityType: string,
  entityId: string,
  details: string
): void => {
  const logId = uuidv4();
  batch.set(doc(db, buildCollectionPath("auditLogs"), logId), {
    id: logId,
    action,
    entityType,
    entityId,
    details,
    userId: "system",
    userName: "نظام إدارة المخزن",
    createdAt: new Date().toISOString(),
  });
};
