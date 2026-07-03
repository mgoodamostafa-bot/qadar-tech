import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect, lazy, Suspense } from "react";
import { collection, getDocs, deleteDoc, doc, getDoc } from "firebase/firestore";
import { db, centralDb } from "./firebase";
import { AppProvider, useApp } from "./context/AppContext";
import Sidebar from "./components/Sidebar";
import ToastContainer, { showToast } from "./components/Toast";
import PaymentRejectionAlert from "./components/PaymentRejectionAlert";
import AnnouncementsBanner from "./components/AnnouncementsBanner";
import Login from "./components/Login";
import CommandPalette from "./components/CommandPalette";

import { useAuth } from "./hooks/useAuth";
import { useLicense } from "./hooks/useLicense";
import { useSubdomain } from "./hooks/useSubdomain";

import {
  TrashIcon,
  LockClosedIcon,
  ArrowRightOnRectangleIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import LandingPage from "./components/LandingPage";
import DbSetup from "./components/DbSetup";
import PaymentRequestModal from "./components/PaymentRequestModal";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const OwnerDashboardPage = lazy(() => import("./pages/OwnerDashboardPage"));
const Products = lazy(() => import("./pages/Products"));
const Sales = lazy(() => import("./pages/Sales"));
const NewSale = lazy(() => import("./pages/NewSale"));
const Purchases = lazy(() => import("./pages/Purchases"));
const NewPurchase = lazy(() => import("./pages/NewPurchase"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const Customers = lazy(() => import("./pages/Customers"));
const Suppliers = lazy(() => import("./pages/Suppliers"));
const Expenses = lazy(() => import("./pages/Expenses"));
const Debts = lazy(() => import("./pages/Debts"));
const Returns = lazy(() => import("./pages/Returns"));
const NewReturn = lazy(() => import("./pages/NewReturn"));
const Reports = lazy(() => import("./pages/Reports"));
const Damages = lazy(() => import("./pages/Damages"));
const Representatives = lazy(() => import("./pages/Representatives"));
const Users = lazy(() => import("./pages/Users"));
const Settings = lazy(() => import("./pages/Settings"));
const AuditLogs = lazy(() => import("./pages/AuditLogs"));
const Alerts = lazy(() => import("./pages/Alerts"));
const NewProduct = lazy(() => import("./pages/NewProduct"));
const NewCustomer = lazy(() => import("./pages/NewCustomer"));
const NewSupplier = lazy(() => import("./pages/NewSupplier"));
const NewExpense = lazy(() => import("./pages/NewExpense"));
const NewRepresentative = lazy(() => import("./pages/NewRepresentative"));
const NewUser = lazy(() => import("./pages/NewUser"));
const NewDamage = lazy(() => import("./pages/NewDamage"));
const Stores = lazy(() => import("./pages/Stores"));
const StoreTransfers = lazy(() => import("./pages/StoreTransfers"));
const AccountingPage = lazy(() => import("./pages/AccountingPage"));
const CashierShiftsPage = lazy(() => import("./pages/CashierShiftsPage"));
const AttendancePage = lazy(() => import("./pages/AttendancePage"));
const BotPage = lazy(() => import("./pages/BotPage"));

function AppContent() {
  const { state, setCurrentUser, loading: appLoading, addAttendanceRecord, updateLogoutTime } = useApp();
  const [showResetModal, setShowResetModal] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // استخدام هوك التراخيص المنفصل
  const license = useLicense();

  // استخدام هوك المصادقة المنفصل
  const auth = useAuth(state.users, state.currentUser, setCurrentUser, addAttendanceRecord, updateLogoutTime);

  // التحقق من النطاق الفرعي (Subdomain)
  const { isCheckingSubdomain, subdomainError } = useSubdomain();

  const [showLanding, setShowLanding] = useState(
    () => !sessionStorage.getItem("inventory-auth")
  );
  const [showActivation, setShowActivation] = useState(false);
  const [adminWhatsapp, setAdminWhatsapp] = useState("201026040854");
  const [adminVodafoneCash, setAdminVodafoneCash] = useState("");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [hideTrialBanner, setHideTrialBanner] = useState(false);

  useEffect(() => {
    const fetchAdminContact = async () => {
      try {
        const contactRef = doc(centralDb, "config", "contact");
        const contactSnap = await getDoc(contactRef);
        if (contactSnap.exists()) {
          setAdminWhatsapp(contactSnap.data().whatsapp || "201026040854");
          setAdminVodafoneCash(contactSnap.data().vodafoneCash || "");
        }
      } catch (err) {
        console.warn("Failed to fetch admin contact", err);
      }
    };
    fetchAdminContact();
  }, []);

  const isCentralDb = (() => {
    const hostname = window.location.hostname;
    return (
      hostname === "qedar.tech" ||
      hostname === "www.qedar.tech" ||
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname.endsWith(".web.app") ||
      hostname.endsWith(".firebaseapp.com")
    );
  })();

  const handleDisconnectLicense = () => {
    if (
      confirm(
        "هل أنت متأكد من فك الارتباط؟ سيتم مسح الإعدادات وإعادة تشغيل التطبيق لإدخال مفتاح جديد."
      )
    ) {
      license.disconnect();
    }
  };

  const handleEnterStore = () => {
    const isConfigured = !!localStorage.getItem("qedar-db-config");
    if (isConfigured) {
      setShowLanding(false);
      setShowActivation(false);
    } else {
      setShowLanding(false);
      setShowActivation(true);
    }
  };

  const handleBackToLanding = () => {
    setShowLanding(true);
    setShowActivation(false);
  };

  useEffect(() => {
    document.title = state.settings.storeName || "نظام إدارة المخزون";
  }, [state.settings.storeName]);

  // إشعار بالمنتجات التي أوشكت على النفاد
  useEffect(() => {
    const lowStock = state.products.filter(
      (p) => p.quantity < 5 || p.quantity <= p.reorderLevel
    );
    if (lowStock.length > 0) {
      const lastAlert = sessionStorage.getItem("last-low-stock-alert");
      const now = new Date().getTime();
      // التنبيه مرة كل 10 دقائق لتجنب الإزعاج
      if (!lastAlert || now - parseInt(lastAlert) > 10 * 60 * 1000) {
        showToast(
          "warning",
          `هناك ${lowStock.length} منتجات أوشكت على النفاذ! تفقد صفحة التنبيهات.`
        );
        sessionStorage.setItem("last-low-stock-alert", now.toString());
      }
    }
  }, [state.products.length]);

  const handleResetData = async () => {
    const collectionsToClear = [
      "products",
      "categories",
      "sales",
      "purchases",
      "suppliers",
      "customers",
      "expenses",
      "debts",
      "damages",
      "representatives",
    ];

    for (const colName of collectionsToClear) {
      const snapshot = await getDocs(collection(db, colName));
      for (const docSnap of snapshot.docs) {
        await deleteDoc(doc(db, colName, docSnap.id));
      }
    }

    auth.logout();
    setShowResetModal(false);
    window.location.reload();
  };

  const hasPermission = (perms: string | string[]) => {
    if (!state.currentUser) return true;
    if (state.currentUser.permissions?.includes("all")) return true;
    const requiredPerms = Array.isArray(perms) ? perms : [perms];
    return requiredPerms.some((p) =>
      state.currentUser.permissions?.includes(p)
    );
  };

  // عرض شاشة خطأ النطاق الفرعي إن وجد
  if (subdomainError) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-6 text-white font-sans" dir="rtl">
        <div className="w-full max-w-md bg-slate-900 border border-rose-500/30 p-8 rounded-3xl shadow-2xl text-center">
          <div className="w-16 h-16 mx-auto mb-5 bg-rose-500/10 rounded-2xl flex items-center justify-center border border-rose-500/20">
            <ExclamationTriangleIcon className="w-8 h-8 text-rose-500" />
          </div>
          <h3 className="text-xl font-black text-white mb-2">النطاق غير صحيح</h3>
          <p className="text-slate-400 text-sm">{subdomainError}</p>
        </div>
      </div>
    );
  }

  // عرض صفحة الهبوط في حال لم يكن مسجلاً للدخول وطلبها (فقط للرابط الرئيسي للنظام، وليس للروابط الفرعية)
  if (showLanding && !auth.isAuthenticated && !isCheckingSubdomain && isCentralDb) {
    const isConfigured = !!localStorage.getItem("qedar-db-config");
    return (
      <LandingPage
        onEnterStore={handleEnterStore}
        isActivated={isConfigured}
      />
    );
  }

  // عرض شاشة التهيئة وقاعدة البيانات
  if (showActivation && !auth.isAuthenticated) {
    return <DbSetup onBack={handleBackToLanding} />;
  }

  // شاشة التحميل عند بدء التطبيق أو فحص الترخيص أو فحص النطاق
  if (license.status === "loading" || appLoading || isCheckingSubdomain) {
    return (
      <div
        className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-6 text-white font-sans"
        dir="rtl"
      >
        <div className="w-12 h-12 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 text-sm mt-4 font-medium animate-pulse">
          {isCheckingSubdomain ? "جاري تجهيز بيانات متجرك الخاص..." : "جاري تحميل قواعد البيانات السحابية..."}
        </p>
      </div>
    );
  }

  // شاشة خطأ الترخيص والاشتراك غير الصالح
  if (license.status === "invalid") {
    return (
      <div
        className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-6 text-white font-sans"
        dir="rtl"
      >
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 p-8 rounded-3xl shadow-2xl text-center relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-red-500 to-rose-600"></div>
          <div className="w-16 h-16 mx-auto mb-5 bg-red-500/10 rounded-2xl flex items-center justify-center border border-red-500/20">
            <LockClosedIcon className="w-8 h-8 text-red-500" />
          </div>
          <h3 className="text-xl font-black text-white mb-2">
            النظام مقفل أو غير نشط
          </h3>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            {license.errorMessage ||
              "عذراً، هذا الاشتراك غير نشط حالياً أو انتهت الفترة التجريبية. يرجى التواصل مع إدارة Qedar Tech للتفعيل."}
          </p>

          <div className="space-y-3">
            <button
              onClick={() => setShowPaymentModal(true)}
              className="w-full py-3 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-emerald-500/20"
            >
              تجديد / ترقية الاشتراك عبر فودافون كاش
            </button>
            <button
              onClick={handleDisconnectLicense}
              className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <ArrowRightOnRectangleIcon className="w-4 h-4" />
              تسجيل الخروج وفك ارتباط المتجر
            </button>
          </div>
        </div>
        
        <PaymentRequestModal 
          show={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          vodafoneCashNumber={adminVodafoneCash}
          licenseKey={localStorage.getItem("qedar-license-key")}
          storeName={state.settings.storeName}
        />
      </div>
    );
  }

  // شاشة تسجيل الدخول
  if (!auth.isAuthenticated) {
    return <Login onLogin={auth.login} onDisconnect={handleDisconnectLicense} />;
  }

  // التطبيق بعد المصادقة والتحقق الناجح
  return (
    <div
      className="min-h-screen bg-slate-100"
      dir="rtl"
      onMouseMove={auth.triggerActivity}
      onKeyDown={auth.triggerActivity}
    >
      <Sidebar
        onLogout={auth.logout}
        onResetData={() => setShowResetModal(true)}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
      />
      <CommandPalette />
      <main
        className={`${
          isSidebarCollapsed ? "lg:mr-20" : "lg:mr-72"
        } relative min-h-screen pt-16 lg:pt-0 pb-28 px-4 sm:px-6 transition-all duration-300 overflow-y-auto`}
      >
        {/* شريط الإشعار للنسخة التجريبية */}
        {!hideTrialBanner && license.trialDaysLeft !== null && state.currentUser?.role === 'admin' && (
          <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2.5 flex items-center justify-between text-amber-800 dark:text-amber-400 text-xs font-medium max-w-7xl mx-auto mt-4 rounded-xl relative">
            <div className="flex items-center gap-2 pr-6">
              <ExclamationTriangleIcon className="w-5 h-5 text-amber-500 shrink-0 animate-pulse" />
              <span>
                نسخة تجريبية نشطة: متبقي لديك{" "}
                <strong>{license.trialDaysLeft} يوم</strong> على انتهاء صلاحية استخدام النظام.
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowPaymentModal(true)}
                className="px-4 py-1.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:from-amber-600 hover:to-orange-600 rounded-lg text-xs font-bold shadow-md transition-all duration-300 hover:scale-105"
              >
                شراء النسخة الكاملة
              </button>
              <button
                onClick={() => setHideTrialBanner(true)}
                className="text-amber-600 hover:bg-amber-500/20 rounded-full p-1 transition-colors"
                title="إخفاء"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* شريط الإشعار للاشتراك المدفوع قبل الانتهاء بـ 5 أيام */}
        {!hideTrialBanner && license.subscriptionDaysLeft !== null && license.subscriptionDaysLeft <= 5 && state.currentUser?.role === 'admin' && (
          <div className="bg-rose-500/10 border-b border-rose-500/20 px-4 py-2.5 flex items-center justify-between text-rose-800 dark:text-rose-400 text-xs font-medium max-w-7xl mx-auto mt-4 rounded-xl relative animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-2 pr-6">
              <ExclamationTriangleIcon className="w-5 h-5 text-rose-500 shrink-0 animate-pulse" />
              <span>
                تنبيه هام: اشتراكك الحالي سينتهي خلال{" "}
                <strong>{license.subscriptionDaysLeft} يوم</strong>. يرجى تجديد الاشتراك لتجنب توقف النظام.
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowPaymentModal(true)}
                className="px-4 py-1.5 bg-gradient-to-r from-rose-500 to-red-500 text-white hover:from-rose-600 hover:to-red-600 rounded-lg text-xs font-bold shadow-md transition-all duration-300 hover:scale-105"
              >
                تجديد الاشتراك
              </button>
              <button
                onClick={() => setHideTrialBanner(true)}
                className="text-rose-600 hover:bg-rose-500/20 rounded-full p-1 transition-colors"
                title="إخفاء"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        )}

        <div className="max-w-7xl mx-auto py-6">
          <Suspense
            fallback={
              <div className="flex justify-center items-center h-[50vh]">
                <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Dashboard />} />

              {/* مسارات حماية الصلاحيات */}
              {hasPermission("products") && (
                <>
                  <Route path="/products" element={<Products />} />
                  <Route path="/products/new" element={<NewProduct />} />
                  <Route path="/products/edit/:id" element={<NewProduct />} />
                  <Route path="/transfers" element={<StoreTransfers />} />
                </>
              )}

              {hasPermission("sales") && (
                <>
                  <Route path="/sales" element={<Sales />} />
                  <Route path="/sales/new" element={<NewSale />} />
                  <Route path="/returns" element={<Returns />} />
                  <Route path="/returns/new" element={<NewReturn />} />
                </>
              )}

              {hasPermission("purchases") && (
                <>
                  <Route path="/purchases" element={<Purchases />} />
                  <Route path="/purchases/new" element={<NewPurchase />} />
                </>
              )}

              <Route path="/alerts" element={<Alerts />} />

              {hasPermission("customers") && (
                <>
                  <Route path="/customers" element={<Customers />} />
                  <Route path="/customers/new" element={<NewCustomer />} />
                  <Route path="/customers/edit/:id" element={<NewCustomer />} />
                </>
              )}

              {hasPermission("suppliers") && (
                <>
                  <Route path="/suppliers" element={<Suppliers />} />
                  <Route path="/suppliers/new" element={<NewSupplier />} />
                  <Route path="/suppliers/edit/:id" element={<NewSupplier />} />
                </>
              )}

              {hasPermission("expenses") && (
                <>
                  <Route path="/expenses" element={<Expenses />} />
                  <Route path="/expenses/new" element={<NewExpense />} />
                  <Route path="/expenses/edit/:id" element={<NewExpense />} />
                </>
              )}

              {hasPermission("debts") && (
                <Route path="/debts" element={<Debts />} />
              )}

              {hasPermission(["reports", "view_reports"]) && (
                <Route path="/reports" element={<Reports />} />
              )}

              {hasPermission("settings") && (
                <>
                  <Route path="/damages" element={<Damages />} />
                  <Route path="/damages/new" element={<NewDamage />} />
                  <Route path="/representatives" element={<Representatives />} />
                  <Route
                    path="/representatives/new"
                    element={<NewRepresentative />}
                  />
                  <Route
                    path="/representatives/edit/:id"
                    element={<NewRepresentative />}
                  />
                  <Route path="/users" element={<Users />} />
                  <Route path="/users/new" element={<NewUser />} />
                  <Route path="/users/edit/:id" element={<NewUser />} />
                  <Route path="/attendance" element={<AttendancePage />} />
                  <Route path="/audit-logs" element={<AuditLogs />} />
                  <Route path="/stores" element={<Stores />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/accounting" element={<AccountingPage />} />
                  <Route path="/bot" element={<BotPage />} />
                </>
              )}

              {hasPermission(["sales", "expenses"]) && (
                <Route path="/shifts" element={<CashierShiftsPage />} />
              )}

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </div>
      </main>
      <ToastContainer />
      <PaymentRejectionAlert />
      <AnnouncementsBanner />

      <PaymentRequestModal 
        show={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        vodafoneCashNumber={adminVodafoneCash}
        licenseKey={localStorage.getItem("qedar-license-key")}
        storeName={state.settings.storeName}
      />

      {/* مودال تأكيد تصفير البيانات */}
      {showResetModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-700">
            <div className="text-center mb-6">
              <div className="w-16 h-16 mx-auto mb-4 bg-red-500/10 rounded-full flex items-center justify-center">
                <TrashIcon className="w-8 h-8 text-red-500" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">
                مسح جميع البيانات
              </h3>
              <p className="text-slate-400">
                سيتم حذف جميع الحركات والبيانات الحالية ليكون النظام فارغاً وجاهزاً
                لاستقبال بياناتك الحقيقية. لن يتم حذف حسابات المستخدمين أو إعدادات
                المتجر. هل أنت متأكد؟
              </p>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 mb-6">
              <p className="text-amber-400 text-sm text-center">
                ⚠️ هذا الإجراء لا يمكن التراجع عنه
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowResetModal(false)}
                className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-xl transition-colors"
              >
                إلغاء
              </button>
              <button
                onClick={handleResetData}
                className="flex-1 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-medium rounded-xl transition-all"
              >
                نعم، مسح البيانات
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/owner-dashboard"
            element={
              <Suspense
                fallback={
                  <div className="min-h-screen bg-slate-900 flex justify-center items-center">
                    <div className="w-12 h-12 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                }
              >
                <OwnerDashboardPage />
              </Suspense>
            }
          />
          <Route
            path="/register"
            element={
              <Suspense
                fallback={
                  <div className="min-h-screen bg-slate-950 flex justify-center items-center">
                    <div className="w-12 h-12 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                }
              >
                <RegisterPage />
              </Suspense>
            }
          />
          <Route path="/*" element={<AppContent />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
