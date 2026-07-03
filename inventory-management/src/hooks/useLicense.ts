import { useState, useEffect, useCallback } from "react";
import {
  verifyLicense as serviceVerifyLicense,
  getCachedLicenseInfo,
  disconnectLicense as serviceDisconnectLicense,
  getTrialDaysRemaining,
  getSubscriptionDaysRemaining,
  hasLocalLicenseKey,
  LicenseStatus,
  LicenseInfo,
} from "../services/licenseService";

/**
 * Hook لإدارة حالة الترخيص والاشتراك
 */
export const useLicense = () => {
  const [status, setStatus] = useState<LicenseStatus>(() => {
    return hasLocalLicenseKey() ? "valid" : "loading";
  });
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [trialDaysLeft, setTrialDaysLeft] = useState<number | null>(() => {
    return getTrialDaysRemaining();
  });
  const [subscriptionDaysLeft, setSubscriptionDaysLeft] = useState<number | null>(() => {
    return getSubscriptionDaysRemaining();
  });
  const [info, setInfo] = useState<LicenseInfo | null>(() => {
    return getCachedLicenseInfo();
  });

  const checkLicense = useCallback(async () => {
    setStatus("loading");
    const result = await serviceVerifyLicense();
    setStatus(result.status);
    setErrorMessage(result.errorMessage);
    setTrialDaysLeft(result.trialDaysLeft);
    setSubscriptionDaysLeft(result.subscriptionDaysLeft);
    setInfo(getCachedLicenseInfo());

    if (result.requiresReload) {
      window.location.reload();
    }
  }, []);

  const disconnect = useCallback(() => {
    serviceDisconnectLicense();
    setStatus("invalid");
    setErrorMessage("تم إلغاء تفعيل الترخيص.");
    setTrialDaysLeft(null);
    setSubscriptionDaysLeft(null);
    setInfo(null);
    window.location.reload();
  }, []);

  // إجراء فحص الترخيص في الخلفية عند التحميل
  useEffect(() => {
    checkLicense();
  }, [checkLicense]);

  return {
    status,
    errorMessage,
    trialDaysLeft,
    subscriptionDaysLeft,
    info,
    hasLocalKey: hasLocalLicenseKey(),
    checkLicense,
    disconnect,
  };
};
