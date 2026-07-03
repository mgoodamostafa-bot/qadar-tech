import { buildCollectionPath } from "../config/trialConfig";
import { doc, setDoc, deleteDoc } from "firebase/firestore";
import { v4 as uuidv4 } from "uuid";
import { db } from "../firebase";
import { User } from "../data/types";
import { logActivity } from "../services/auditService";
import { migratePassword, parseStoredPassword } from "../services/authService";

/**
 * إضافة مستخدم جديد
 */
export const addUser = async (
  user: Omit<User, "id" | "createdAt">,
  currentUser: User | null
): Promise<string> => {
  const id = uuidv4();
  
  let finalPassword = user.password;
  if (finalPassword) {
    const parsed = parseStoredPassword(finalPassword);
    if (!parsed.isHashed) {
      finalPassword = await migratePassword(finalPassword);
    }
  }

  await setDoc(doc(db, buildCollectionPath("users"), id), {
    ...user,
    password: finalPassword,
    id,
    createdAt: new Date().toISOString(),
  });
  await logActivity("add", "user", id, `إضافة مستخدم جديد: ${user.name}`, currentUser);
  return id;
};

/**
 * تعديل بيانات مستخدم
 */
export const updateUser = async (
  user: User,
  currentUser: User | null
): Promise<void> => {
  let finalPassword = user.password;
  if (finalPassword) {
    const parsed = parseStoredPassword(finalPassword);
    if (!parsed.isHashed) {
      finalPassword = await migratePassword(finalPassword);
    }
  }

  await setDoc(doc(db, buildCollectionPath("users"), user.id), { ...user, password: finalPassword });
  await logActivity("update", "user", user.id, `تعديل بيانات المستخدم: ${user.name}`, currentUser);
};

/**
 * حذف مستخدم
 */
export const deleteUser = async (
  id: string,
  users: User[],
  currentUser: User | null
): Promise<void> => {
  const user = users.find((u) => u.id === id);
  await deleteDoc(doc(db, buildCollectionPath("users"), id));
  await logActivity("delete", "user", id, `حذف المستخدم: ${user?.name || id}`, currentUser);
};
