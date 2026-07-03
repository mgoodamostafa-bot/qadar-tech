import { useState, useEffect } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { centralDb } from "../firebase";

export const useSubdomain = () => {
  const [isCheckingSubdomain, setIsCheckingSubdomain] = useState(true);
  const [subdomainError, setSubdomainError] = useState("");

  useEffect(() => {
    const checkSubdomain = async () => {
      // 1. استخراج النطاق الفرعي (Subdomain) أو مسار الرابط المخصص (/s/store)
      const hostname = window.location.hostname;
      const pathname = window.location.pathname;
      let subdomain = "";
      
      if (pathname.startsWith("/s/")) {
        const parts = pathname.split("/");
        if (parts.length >= 3 && parts[2]) {
          subdomain = parts[2];
        }
      } else {
        // mystore.qedar.tech -> mystore
        if (hostname.includes("qedar.tech")) {
          const parts = hostname.split(".");
          if (parts.length >= 3 && parts[0] !== "www") {
            subdomain = parts[0];
          }
        } else if (hostname.includes("localhost")) {
          // للبيئة المحلية: mystore.localhost
          const parts = hostname.split(".");
          if (parts.length >= 2 && parts[0] !== "www") {
            subdomain = parts[0];
          }
        }
      }

      // إذا لم يكن هناك نطاق فرعي أو رابط مخصص، تخطى الفحص
      if (!subdomain) {
        setIsCheckingSubdomain(false);
        return;
      }

      // 2. التحقق مما إذا كان قد تم التفعيل مسبقاً (يوجد Config)
      const hasConfig = !!localStorage.getItem("qedar-db-config");
      const currentTenantId = localStorage.getItem("qedar-tenant-id");
      
      if (hasConfig) {
        // يمكننا فحص ما إذا كان النطاق يطابق الـ Config الحالي، لكن مبدئياً سنتجاهل لتسريع الدخول
        setIsCheckingSubdomain(false);
        return;
      }

      // 3. البحث في قاعدة البيانات عن المتجر صاحب هذا النطاق
      try {
        const q = query(
          collection(centralDb, "licenses"),
          where("storeDomain", "==", subdomain)
        );
        const snapshot = await getDocs(q);

        if (snapshot.empty) {
          setSubdomainError(`عذراً، لم يتم العثور على المتجر "${subdomain}". قد يكون غير مسجل أو محذوف.`);
          setIsCheckingSubdomain(false);
          return;
        }

        // 4. المتجر موجود! جلب البيانات وحفظها في المتصفح لعمل الدخول التلقائي
        const storeDoc = snapshot.docs[0];
        const data = storeDoc.data();
        const licenseKey = storeDoc.id;

        if (data.status !== "active") {
          setSubdomainError("هذا المتجر غير نشط حالياً. يرجى مراجعة الإدارة.");
          setIsCheckingSubdomain(false);
          return;
        }

        // تنظيف قديم
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k?.startsWith("qedar-")) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach(k => {
          if (k) localStorage.removeItem(k);
        });
        sessionStorage.clear();

        // حفظ بيانات الربط للمتجر
        localStorage.setItem("qedar-db-config", JSON.stringify(data.firebaseConfig));
        localStorage.setItem("qedar-license-key", licenseKey);
        localStorage.setItem("qedar-license-type", data.licenseType || "permanent");
        localStorage.setItem("qedar-license-expiry", data.expiryDate || "");
        localStorage.setItem("qedar-client-name", data.clientName || "");
        
        if (data.tenantId) {
          localStorage.setItem("qedar-tenant-id", data.tenantId);
        }

        // إعادة توجيه للصفحة الرئيسية إذا دخل من مسار الرابط المخصص أو إعادة تحميل الصفحة
        if (window.location.pathname.startsWith("/s/")) {
          window.location.href = "/";
        } else {
          window.location.reload();
        }

      } catch (err) {
        console.error("Error checking subdomain:", err);
        setSubdomainError("حدث خطأ أثناء فحص النطاق أو الرابط. يرجى المحاولة لاحقاً.");
        setIsCheckingSubdomain(false);
      }
    };

    checkSubdomain();
  }, []);

  return { isCheckingSubdomain, subdomainError };
};
