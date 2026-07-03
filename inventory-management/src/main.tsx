import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import './index.css'
import App from './App.tsx'
import { isFirebaseConfigured, centralDb } from './firebase'
import DbSetup from './components/DbSetup'
import { doc, getDoc } from 'firebase/firestore'

const rootElement = document.getElementById('root')!;
const root = createRoot(rootElement);

// Hide the HTML inline loading screen once React takes over
function hideLoadingScreen() {
  const loader = document.getElementById('app-loading');
  if (loader) {
    loader.classList.add('hidden');
    setTimeout(() => loader.remove(), 500);
  }
}

const LoadingScreen = () => (
  <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-6 text-white font-sans" dir="rtl">
    <div className="w-12 h-12 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
  </div>
);

async function initApp() {
  // 1. محاولة جلب الإعدادات السحابية من الاستضافة المخصصة للعميل تلقائياً (Reserved Hosting Config)
  try {
    const controller = new AbortController();
    // Increased timeout from 400ms to 2000ms for mobile networks
    const timeoutId = setTimeout(() => controller.abort(), 2000);

    const response = await fetch("/__/firebase/init.json", { signal: controller.signal });
    clearTimeout(timeoutId);

    if (response.ok) {
      const centralConfig = await response.json();
      
      // لا نقوم بالتحويل التلقائي إذا كانت الاستضافة هي الاستضافة العامة لـ Qedar (m-gg-7c988)
      // لكي يتمكن المشتركون في الاستضافة العامة من استخدام مفاتيح التفعيل المخصصة
      if (centralConfig && centralConfig.projectId && centralConfig.projectId !== "m-gg-7c988") {
        const localConfigStr = localStorage.getItem("qedar-db-config");
        const centralConfigStr = JSON.stringify(centralConfig);
        
        try {
          const parsedLocal = localConfigStr ? JSON.parse(localConfigStr) : {};
          if (!localConfigStr || parsedLocal.projectId !== centralConfig.projectId) {
            console.log("Auto-Hosting: تم كشف مشروع استضافة مستقل. جاري ربط قاعدة البيانات تلقائياً...");
            localStorage.setItem("qedar-db-config", centralConfigStr);
            localStorage.setItem("qedar-license-key", `HOSTING-${centralConfig.projectId.toUpperCase()}`);
            sessionStorage.removeItem("inventory-auth");
            sessionStorage.removeItem("inventory-user-id");
            window.location.reload();
            return;
          }
        } catch (e) {
          localStorage.setItem("qedar-db-config", centralConfigStr);
          localStorage.setItem("qedar-license-key", `HOSTING-${centralConfig.projectId.toUpperCase()}`);
          window.location.reload();
          return;
        }
      }
    }
  } catch (err) {
    console.log("لم يتم كشف مسار الاستضافة المخصصة، أو يتم التشغيل محلياً. الانتقال لنظام التفعيل بالرخص.");
  }

  // 2. نظام التفعيل التقليدي بالرخصة
  const params = new URLSearchParams(window.location.search);
  const licenseParam = params.get("license") || params.get("l");
  const storedLicense = localStorage.getItem("qedar-license-key");

  if (licenseParam) {
    const key = licenseParam.trim();
    root.render(
      <StrictMode>
        <LoadingScreen />
      </StrictMode>
    );

    try {
      const docRef = doc(centralDb, "licenses", key);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.status === "active" && data.firebaseConfig) {
          localStorage.setItem("qedar-db-config", JSON.stringify(data.firebaseConfig));
          localStorage.setItem("qedar-license-key", key);
          sessionStorage.removeItem("inventory-auth");
          sessionStorage.removeItem("inventory-user-id");
          
          window.history.replaceState({}, document.title, window.location.pathname);
          window.location.reload();
          return;
        } else {
          alert("الترخيص غير نشط أو غير صالح.");
        }
      } else {
        alert("مفتاح التفعيل المرفق بالرابط غير صالح.");
      }
    } catch (err) {
      console.error("Error updating database config from link:", err);
      alert("حدث خطأ أثناء تحميل قاعدة البيانات للرابط الجديد.");
    }
    
    window.history.replaceState({}, document.title, window.location.pathname);
    window.location.reload();
    return;
  }

  root.render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>
  );

  // Hide the inline loading screen after React renders
  hideLoadingScreen();
}

initApp();


