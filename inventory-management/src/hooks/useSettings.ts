import { doc, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { Settings } from "../data/types";
import { buildCollectionPath } from "../config/trialConfig";

/**
 * تحديث إعدادات المتجر (دمج جزئي)
 */
export const updateSettings = async (
  settings: Partial<Settings>
): Promise<void> => {
  const settingsPath = buildCollectionPath("system");
  await setDoc(doc(db, settingsPath, "settings"), settings, { merge: true });
};
