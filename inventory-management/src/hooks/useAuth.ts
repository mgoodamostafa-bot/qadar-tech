import { useState, useEffect, useCallback } from "react";
import { User } from "../data/types";
import {
  login as authServiceLogin,
  logout as authServiceLogout,
  createSession,
  validateSession,
  getSessionUserId,
  refreshSession,
} from "../services/authService";

/**
 * Hook لإدارة حالة المصادقة وجلسة المستخدم
 */
export const useAuth = (
  users: User[],
  currentUser: User | null,
  setCurrentUser: (user: User | null) => void,
  addAttendanceRecord?: (userId: string, userName: string, loginTime: string) => Promise<string>,
  updateLogoutTime?: (recordId: string, logoutTime: string) => Promise<void>
) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return validateSession();
  });

  // التحقق من صلاحية الجلسة عند التحميل وأي تغيير في المستخدمين
  useEffect(() => {
    const isValid = validateSession();
    if (isValid) {
      const userId = getSessionUserId();
      if (userId) {
        const matchedUser = users.find((u) => u.id === userId);
        if (matchedUser && matchedUser.id !== currentUser?.id) {
          setCurrentUser(matchedUser);
          setIsAuthenticated(true);
        }
      }
    } else {
      if (isAuthenticated) {
        setIsAuthenticated(false);
        setCurrentUser(null);
      }
    }
  }, [users, currentUser?.id, isAuthenticated, setCurrentUser]);

  // تحديث الجلسة لمنع انتهاء الصلاحية أثناء الاستخدام النشط
  const triggerActivity = useCallback(() => {
    refreshSession();
  }, []);

  const login = useCallback(
    async (username: string, password: string): Promise<boolean> => {
      const result = await authServiceLogin(username, password, users);
      if (result) {
        const { user } = result;
        createSession(user.id);
        setCurrentUser(user);
        setIsAuthenticated(true);
        if (addAttendanceRecord) {
          try {
            const recordId = await addAttendanceRecord(user.id, user.name, new Date().toISOString());
            sessionStorage.setItem("inventory-attendance-id", recordId);
          } catch (e) {
            console.warn("Failed to add attendance record", e);
          }
        }
        return true;
      }
      return false;
    },
    [users, setCurrentUser]
  );

  const logout = useCallback(() => {
    const recordId = sessionStorage.getItem("inventory-attendance-id");
    if (recordId && updateLogoutTime) {
      updateLogoutTime(recordId, new Date().toISOString()).catch(console.warn);
      sessionStorage.removeItem("inventory-attendance-id");
    }
    authServiceLogout();
    setCurrentUser(null);
    setIsAuthenticated(false);
  }, [setCurrentUser, updateLogoutTime]);

  return {
    isAuthenticated,
    currentUser,
    login,
    logout,
    triggerActivity,
  };
};
