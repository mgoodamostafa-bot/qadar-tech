import { writeBatch, doc } from "firebase/firestore";
import { db } from "../firebase";
import { buildCollectionPath } from "../config/trialConfig";
import { CashierShift, User } from "../types";
import { addAuditLogToBatch } from "../services/auditService";

export const openCashierShift = async (
  shift: Omit<CashierShift, "id" | "status" | "totalSalesCash" | "totalExpensesCash" | "expectedCash">,
  currentUser: User | null
): Promise<string> => {
  const batch = writeBatch(db);
  const shiftsPath = buildCollectionPath("cashierShifts");
  
  const id = `shift-${Date.now()}`;
  
  const newShift: CashierShift = {
    ...shift,
    id,
    status: 'open',
    totalSalesCash: 0,
    totalExpensesCash: 0,
    expectedCash: shift.startingCash,
  };

  batch.set(doc(db, shiftsPath, id), newShift);

  addAuditLogToBatch(
    batch,
    "add",
    "cashierShift",
    id,
    `بدء شيفت جديد بواسطة ${shift.cashierName} بمبلغ ${shift.startingCash}`,
    currentUser
  );

  await batch.commit();
  return id;
};

export const closeCashierShift = async (
  shiftId: string,
  actualCash: number,
  notes: string,
  currentUser: User | null,
  currentShiftData: CashierShift
) => {
  const batch = writeBatch(db);
  const shiftsPath = buildCollectionPath("cashierShifts");
  
  const expectedCash = currentShiftData.expectedCash;
  const difference = actualCash - expectedCash;

  batch.update(doc(db, shiftsPath, shiftId), {
    status: 'closed',
    endTime: new Date().toISOString(),
    actualCash,
    difference,
    notes: currentShiftData.notes ? `${currentShiftData.notes} | ${notes}` : notes
  });

  addAuditLogToBatch(
    batch,
    "update",
    "cashierShift",
    shiftId,
    `إغلاق الشيفت بمبلغ فعلي ${actualCash} (الفرق: ${difference})`,
    currentUser
  );

  // If there's a difference, maybe we should auto-generate a journal entry for cash shortage/overage? 
  // We'll leave that manual or for advanced accounting later.

  await batch.commit();
};
