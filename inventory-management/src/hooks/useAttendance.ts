import { writeBatch, doc } from "firebase/firestore";
import { db } from "../firebase";
import { buildCollectionPath } from "../config/trialConfig";
import { AttendanceRecord, User } from "../types";
import { addAuditLogToBatch } from "../services/auditService";

export const addAttendanceRecord = async (
  userId: string,
  userName: string,
  loginTime: string
): Promise<string> => {
  const batch = writeBatch(db);
  const attendancePath = buildCollectionPath("attendance");
  
  const id = `att-${Date.now()}`;
  const today = new Date(loginTime).toISOString().split('T')[0];
  
  const newRecord: AttendanceRecord = {
    id,
    userId,
    userName,
    loginTime,
    status: 'pending',
    date: today,
  };

  batch.set(doc(db, attendancePath, id), newRecord);

  // We can add an audit log if we want, but logging in might be too noisy.
  // We'll skip audit log for just logging in to avoid spamming the log.
  
  await batch.commit();
  return id;
};

export const updateLogoutTime = async (
  recordId: string,
  logoutTime: string
) => {
  const batch = writeBatch(db);
  const attendancePath = buildCollectionPath("attendance");
  
  batch.update(doc(db, attendancePath, recordId), {
    logoutTime
  });

  await batch.commit();
};

export const approveAttendance = async (
  recordId: string,
  currentUser: User | null
) => {
  const batch = writeBatch(db);
  const attendancePath = buildCollectionPath("attendance");
  
  batch.update(doc(db, attendancePath, recordId), {
    status: 'approved',
    approvedBy: currentUser?.name || 'system'
  });

  addAuditLogToBatch(
    batch,
    "update",
    "attendance",
    recordId,
    `تأكيد مصداقية الحضور للسجل ${recordId}`,
    currentUser
  );

  await batch.commit();
};
