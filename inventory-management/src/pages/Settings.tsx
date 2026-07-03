import { useState, useEffect } from "react";
import {
  Cog6ToothIcon,
  BuildingStorefrontIcon,
  ArchiveBoxIcon,
  DocumentTextIcon,
  PhotoIcon,
  LockClosedIcon,
  ClipboardDocumentListIcon,
  PlusIcon,
  TrashIcon,
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  ArrowPathIcon,
  MagnifyingGlassIcon,
  SparklesIcon,
  ChatBubbleLeftRightIcon,
} from "@heroicons/react/24/outline";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { AuditLog } from "../data/types";
import {
  doc,
  getDoc,
  collection,
  getDocs,
  query,
  where,
  updateDoc,
  writeBatch,
  setDoc,
  deleteDoc,
} from "firebase/firestore";
import { db, centralDb } from "../firebase";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Button,
  Input,
  Select,
  Badge,
} from "../components/ui";
import Modal from "../components/Modal";

export default function Settings() {
  const {
    state,
    updateSettings,
    addCategory,
    deleteCategory,
    updateUser,
    migrateOldSales,
  } = useApp();

  const activeProjectId = (() => {
    const configStr = localStorage.getItem("qedar-db-config");
    if (!configStr) return "غير متصل";
    try {
      const config = JSON.parse(configStr);
      return config.projectId || "غير محدد";
    } catch {
      return "خطأ في التهيئة";
    }
  })();

  const [activeTab, setActiveTab] = useState("store"); // store | finance | invoice | data | security | ai
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [showAuditLogs, setShowAuditLogs] = useState(false);
  const [auditSearchTerm, setAuditSearchTerm] = useState("");
  const [auditFilterAction, setAuditFilterAction] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // License and Subscription info
  const [licenseInfo, setLicenseInfo] = useState<{
    licenseKey: string;
    clientName: string;
    licenseType: string;
    expiryDate: string;
    status: string;
    storeDomain?: string;
  } | null>(null);
  const [licenseLoading, setLicenseLoading] = useState(true);

  useEffect(() => {
    const fetchLicenseInfo = async () => {
      const key = localStorage.getItem("qedar-license-key");
      if (!key) {
        setLicenseLoading(false);
        return;
      }

      try {
        let licenseData: any = null;
        let actualKey = key;

        if (
          activeProjectId &&
          activeProjectId !== "غير متصل" &&
          activeProjectId !== "غير محدد" &&
          activeProjectId !== "خطأ في التهيئة" &&
          activeProjectId !== "test-968ef"
        ) {
          try {
            const q = query(
              collection(centralDb, "licenses"),
              where("firebaseConfig.projectId", "==", activeProjectId)
            );
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
              const matchedDoc = querySnapshot.docs[0];
              licenseData = matchedDoc.data();
              actualKey = matchedDoc.id;
            }
          } catch (qErr) {
            console.warn(
              "Failed to query licenses by projectId, trying direct fetch:",
              qErr
            );
          }
        }

        if (!licenseData && !key.startsWith("HOSTING-")) {
          const docRef = doc(centralDb, "licenses", key);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            licenseData = docSnap.data();
          }
        }

        if (licenseData) {
          localStorage.setItem("qedar-license-type", licenseData.licenseType || "permanent");
          localStorage.setItem("qedar-license-expiry", licenseData.expiryDate || "");
          localStorage.setItem("qedar-client-name", licenseData.clientName || "");

          setLicenseInfo({
            licenseKey: licenseData.licenseKey || actualKey,
            clientName:
              licenseData.clientName ||
              state.settings.storeName ||
              "استضافة مخصصة مستقلة",
            licenseType: licenseData.licenseType || "permanent",
            expiryDate:
              licenseData.expiryDate ||
              new Date(2099, 11, 31).toISOString(),
            status: licenseData.status || "active",
            storeDomain: licenseData.storeDomain || "",
          });
          
          setSettingsForm(prev => ({
             ...prev,
             storeDomain: licenseData.storeDomain || prev.storeDomain
          }));
        } else {
          const cachedType =
            localStorage.getItem("qedar-license-type") ||
            (key.startsWith("HOSTING-") ? "trial" : "permanent");
          const cachedExpiry =
            localStorage.getItem("qedar-license-expiry") ||
            (key.startsWith("HOSTING-")
              ? new Date().toISOString()
              : new Date(2099, 11, 31).toISOString());
          const cachedClientName =
            localStorage.getItem("qedar-client-name") ||
            state.settings.storeName ||
            "استضافة مخصصة مستقلة";

          setLicenseInfo({
            licenseKey: key,
            clientName: cachedClientName,
            licenseType: cachedType,
            expiryDate: cachedExpiry,
            status: key.startsWith("HOSTING-") ? "expired" : "active",
            storeDomain: "",
          });
        }
      } catch (err) {
        console.warn("فشل جلب بيانات الترخيص من السيرفر المركزي:", err);
        const cachedType =
          localStorage.getItem("qedar-license-type") ||
          (key.startsWith("HOSTING-") ? "trial" : "permanent");
        const cachedExpiry =
          localStorage.getItem("qedar-license-expiry") ||
          (key.startsWith("HOSTING-")
            ? new Date().toISOString()
            : new Date(2099, 11, 31).toISOString());
        const cachedClientName =
          localStorage.getItem("qedar-client-name") ||
          state.settings.storeName ||
          "استضافة مخصصة مستقلة";

        setLicenseInfo({
          licenseKey: key,
          clientName: cachedClientName,
          licenseType: cachedType,
          expiryDate: cachedExpiry,
          status: "active",
          storeDomain: "",
        });
      } finally {
        setLicenseLoading(false);
      }
    };
    fetchLicenseInfo();
  }, [activeProjectId, state.settings.storeName]);

  const [settingsForm, setSettingsForm] = useState({
    storeName: state.settings.storeName || "",
    storeAddress: state.settings.storeAddress || "",
    storePhone: state.settings.storePhone || "",
    storeEmail: state.settings.storeEmail || "",
    taxNumber: state.settings.taxNumber || "",
    logo: state.settings.logo || "",
    receiptHeader: state.settings.receiptHeader || "",
    receiptFooter: state.settings.receiptFooter || "",
    currency: state.settings.currency || "EGP",
    currencySymbol: state.settings.currencySymbol || "ج.م",
    enableTaxes: state.settings.enableTaxes ?? true,
    taxRate: state.settings.taxRate || 0,
    loyaltyPointsRate: state.settings.loyaltyPointsRate || 1,
    loyaltyPointsValue: state.settings.loyaltyPointsValue || 1,
    invoicePrefix: state.settings.invoicePrefix || "",
    printInvoice: state.settings.printInvoice ?? true,
    invoiceSize: state.settings.invoiceSize || "80mm",
    showStoreNameOnReceipt: state.settings.showStoreNameOnReceipt ?? false,
    receiptTemplate: state.settings.receiptTemplate || "classic",
    receiptColor: state.settings.receiptColor || "slate",
    showCashierName: state.settings.showCashierName ?? true,
    showBarcode: state.settings.showBarcode ?? true,
    showCustomerBalance: state.settings.showCustomerBalance ?? true,
    receiptNotes: state.settings.receiptNotes || "",
    storeDomain: state.settings.storeDomain || "",
    geminiApiKey: state.settings.geminiApiKey || "",
  });

  useEffect(() => {
    if (state.settings) {
      setSettingsForm({
        storeName: state.settings.storeName || "",
        storeAddress: state.settings.storeAddress || "",
        storePhone: state.settings.storePhone || "",
        storeEmail: state.settings.storeEmail || "",
        taxNumber: state.settings.taxNumber || "",
        logo: state.settings.logo || "",
        receiptHeader: state.settings.receiptHeader || "",
        receiptFooter: state.settings.receiptFooter || "",
        currency: state.settings.currency || "EGP",
        currencySymbol: state.settings.currencySymbol || "ج.م",
        enableTaxes: state.settings.enableTaxes ?? true,
        taxRate: state.settings.taxRate || 0,
        loyaltyPointsRate: state.settings.loyaltyPointsRate || 1,
        loyaltyPointsValue: state.settings.loyaltyPointsValue || 1,
        invoicePrefix: state.settings.invoicePrefix || "",
        printInvoice: state.settings.printInvoice ?? true,
        invoiceSize: state.settings.invoiceSize || "80mm",
        showStoreNameOnReceipt: state.settings.showStoreNameOnReceipt ?? false,
        receiptTemplate: state.settings.receiptTemplate || "classic",
        receiptColor: state.settings.receiptColor || "slate",
        showCashierName: state.settings.showCashierName ?? true,
        showBarcode: state.settings.showBarcode ?? true,
        showCustomerBalance: state.settings.showCustomerBalance ?? true,
        receiptNotes: state.settings.receiptNotes || "",
        storeDomain: state.settings.storeDomain || settingsForm.storeDomain,
        geminiApiKey: state.settings.geminiApiKey || settingsForm.geminiApiKey,
      });
    }
  }, [state.settings]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const key = localStorage.getItem("qedar-license-key");
      let domainUpdated = false;

      // التحقق من النطاق الفرعي إذا تم تغييره
      if (settingsForm.storeDomain && settingsForm.storeDomain !== licenseInfo?.storeDomain) {
        if (licenseInfo?.storeDomain) {
           showToast("error", "لا يمكن تغيير رابط المتجر (Subdomain) بعد حفطه مسبقاً.");
           setIsSaving(false);
           return;
        }

        const domainStr = settingsForm.storeDomain.toLowerCase().trim();
        if (!/^[a-z0-9-]+$/.test(domainStr)) {
          showToast("error", "رابط المتجر (Subdomain) يجب أن يحتوي على حروف إنجليزية صغيرة وأرقام وعلامة (-) فقط.");
          setIsSaving(false);
          return;
        }

        if (key) {
           const q = query(collection(centralDb, "licenses"), where("storeDomain", "==", domainStr));
           const snap = await getDocs(q);
           if (!snap.empty) {
               showToast("error", `الرابط '${domainStr}' محجوز لمتجر آخر، يرجى اختيار رابط مختلف.`);
               setIsSaving(false);
               return;
           }
        }
        
        settingsForm.storeDomain = domainStr;
        domainUpdated = true;
      } else if (settingsForm.storeDomain === "" && licenseInfo?.storeDomain) {
          domainUpdated = true;
      }

      await updateSettings(settingsForm);

      if (key) {
        try {
          const docRef = doc(centralDb, "licenses", key);
          const updateData: any = {
            clientName: settingsForm.storeName,
          };
          if (domainUpdated) {
             updateData.storeDomain = settingsForm.storeDomain;
          }
          await updateDoc(docRef, updateData);
          setLicenseInfo((prev) =>
            prev ? { ...prev, clientName: settingsForm.storeName, storeDomain: settingsForm.storeDomain } : null
          );
        } catch (centralErr) {
          console.warn("فشل تحديث الاسم أو الرابط في السيرفر المركزي:", centralErr);
        }
      }

      showToast("success", "تم حفظ الإعدادات بنجاح");
    } catch (err: any) {
      console.error("فشل حفظ الإعدادات:", err);
      showToast(
        "error",
        "فشل حفظ الإعدادات: " + (err.message || "حدث خطأ غير معروف")
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCategoryName.trim()) {
      addCategory({ name: newCategoryName.trim(), description: "" });
      showToast("success", "تم إضافة التصنيف بنجاح");
      setNewCategoryName("");
      setIsAddCategoryOpen(false);
    }
  };

  const handleDeleteCategory = (id: string) => {
    const hasProducts = state.products.some((p) => p.category === id);
    if (hasProducts) {
      showToast("error", "لا يمكن حذف التصنيف لأنه يحتوي على منتجات");
      return;
    }
    deleteCategory(id);
    showToast("success", "تم حذف التصنيف بنجاح");
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showToast("error", "حجم الصورة يجب أن يكون أقل من 2MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Str = reader.result as string;

        const img = new Image();
        img.src = base64Str;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 250;
          const MAX_HEIGHT = 250;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height = Math.round((height * MAX_WIDTH) / width);
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width = Math.round((width * MAX_HEIGHT) / height);
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressedBase64 = canvas.toDataURL("image/png");
            setSettingsForm((prev) => ({ ...prev, logo: compressedBase64 }));
          } else {
            setSettingsForm((prev) => ({ ...prev, logo: base64Str }));
          }
        };
        img.onerror = () => {
          setSettingsForm((prev) => ({ ...prev, logo: base64Str }));
        };
      };
      reader.readAsDataURL(file);
    }
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!state.currentUser) {
      showToast("error", "لا يوجد مستخدم مسجل الدخول");
      return;
    }
    if (passwordForm.currentPassword !== state.currentUser.password) {
      showToast("error", "كلمة السر الحالية غير صحيحة");
      return;
    }
    if (passwordForm.newPassword.length < 4) {
      showToast("error", "كلمة السر الجديدة يجب أن تكون 4 أحرف على الأقل");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast("error", "كلمة السر الجديدة غير متطابقة");
      return;
    }
    const updatedUser = {
      ...state.currentUser,
      password: passwordForm.newPassword,
    };
    updateUser(updatedUser);
    setPasswordForm({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
    showToast("success", "تم تغيير كلمة السر بنجاح");
  };

  // Import Backup Logic
  const handleImportBackup = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const importedState = JSON.parse(e.target?.result as string);

          if (!importedState || typeof importedState !== "object") {
            throw new Error("ملف النسخة الاحتياطية غير صالح.");
          }

          const collectionsToImport = [
            "categories",
            "products",
            "customers",
            "suppliers",
            "sales",
            "purchases",
            "expenses",
            "debts",
            "damages",
            "representatives",
            "users",
            "auditLogs",
          ];

          const confirmMsg = `⚠️ تنبيه هام: سيتم استيراد كافة البيانات ودمجها مع البيانات الحالية على السيرفر.
سيتم تعديل العناصر التي تحمل نفس المعرف (ID) وإضافة العناصر الجديدة.
هل أنت متأكد تماماً من الاستمرار؟`;

          if (!confirm(confirmMsg)) {
            event.target.value = "";
            return;
          }

          setIsImporting(true);
          let totalImported = 0;

          for (const colName of collectionsToImport) {
            const items = importedState[colName];
            if (Array.isArray(items) && items.length > 0) {
              const batchSize = 400;
              for (let i = 0; i < items.length; i += batchSize) {
                const batch = writeBatch(db);
                const chunk = items.slice(i, i + batchSize);
                chunk.forEach((item: any) => {
                  if (item && item.id) {
                    const docRef = doc(db, colName, item.id);
                    batch.set(docRef, item, { merge: true });
                  }
                });
                await batch.commit();
              }
              totalImported += items.length;
            }
          }

          if (
            importedState.settings &&
            typeof importedState.settings === "object"
          ) {
            await setDoc(
              doc(db, "system", "settings"),
              importedState.settings,
              { merge: true }
            );
            totalImported += 1;
          }

          showToast(
            "success",
            `تم استيراد النسخة الاحتياطية بنجاح! تم تحديث/إضافة ${totalImported} عنصر.`
          );
          event.target.value = "";
        } catch (err: any) {
          console.error("خطأ أثناء قراءة ملف النسخة الاحتياطية:", err);
          showToast(
            "error",
            `فشل استيراد النسخة الاحتياطية: ${err.message || err}`
          );
        } finally {
          setIsImporting(false);
        }
      };
      reader.readAsText(file);
    } catch (err: any) {
      showToast("error", `فشل قراءة الملف: ${err.message || err}`);
    }
  };

  // Reset/Delete Backup Database Logic
  const handleResetData = async () => {
    const confirm1 = confirm(
      "⚠️ تحذير شديد الخطورة: سيقوم هذا الإجراء بمسح كافة البيانات (المنتجات، المبيعات، المشتريات، الموردين، العملاء، المصروفات، الهوالك، الديون، سجلات النظام) بالكامل ونهائياً من السيرفر. هل أنت متأكد وتريد المتابعة؟"
    );
    if (!confirm1) return;

    const confirm2 = confirm(
      "⚠️ تأكيد أخير وأكيد: لا يمكن استرجاع هذه البيانات بعد حذفها أبداً. هل أنت متأكد تماماً وتريد تصفير قاعدة البيانات والبدء من جديد بقاعدة فارغة؟"
    );
    if (!confirm2) return;

    setIsResetting(true);
    try {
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
        "auditLogs",
      ];

      let totalDeleted = 0;
      for (const colName of collectionsToClear) {
        const snapshot = await getDocs(collection(db, colName));
        const batch = writeBatch(db);
        snapshot.docs.forEach((docSnap) => {
          batch.delete(doc(db, colName, docSnap.id));
          totalDeleted++;
        });
        await batch.commit();
      }

      showToast(
        "success",
        `تم تصفير قاعدة البيانات ومسح ${totalDeleted} عنصر بنجاح! سيتم إعادة تحميل الصفحة...`
      );
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: any) {
      console.error("خطأ أثناء تصفير قاعدة البيانات:", err);
      showToast(
        "error",
        `فشل تصفير قاعدة البيانات: ${err.message || err}`
      );
    } finally {
      setIsResetting(false);
    }
  };

  if (state.currentUser?.role !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-xl shadow-sm border border-slate-200 text-center max-w-2xl mx-auto my-10 animate-fade-in dark:bg-slate-900 dark:border-slate-800">
        <div className="p-4 bg-rose-50 rounded-full mb-4 dark:bg-rose-950/30">
          <LockClosedIcon className="w-12 h-12 text-rose-600 dark:text-rose-400" />
        </div>
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-2">
          عذراً، الوصول غير مصرح به
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-6">
          تعديل إعدادات المتجر، والتحكم بالضرائب، والعملات، والنسخ الاحتياطي،
          والتراخيص هي صلاحيات حصرية لمدير النظام (Admin) فقط لحماية بيانات العمل.
        </p>
        <Button onClick={() => window.history.back()} variant="secondary">
          الرجوع للخلف
        </Button>
      </div>
    );
  }

  const tabs = [
    { id: "store", name: "بيانات المتجر", icon: BuildingStorefrontIcon },
    { id: "finance", name: "الضريبة ونظام الولاء", icon: Cog6ToothIcon },
    { id: "invoice", name: "تصميم الفاتورة", icon: DocumentTextIcon },
    { id: "data", name: "إدارة البيانات والتصنيفات", icon: ArchiveBoxIcon },
    { id: "ai", name: "الذكاء الاصطناعي", icon: SparklesIcon },
    { id: "security", name: "الأمان والترخيص", icon: LockClosedIcon },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            الإعدادات
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            تخصيص هوية المتجر، وإدارة الفواتير، ونظام الحماية، والنسخ الاحتياطي
          </p>
        </div>
        <Button
          onClick={handleSave}
          isLoading={isSaving}
          loadingText="جاري الحفظ..."
          startIcon={<ArchiveBoxIcon />}
          size="md"
        >
          حفظ الإعدادات
        </Button>
      </div>

      {/* Main Container */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar Nav (Sticky) */}
        <Card className="w-full lg:w-64 shrink-0 overflow-hidden lg:sticky lg:top-6 z-10" padding="none">
          <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
            <span className="text-xs font-bold text-slate-450 tracking-wider uppercase block px-3 py-1">
              أقسام الإعدادات
            </span>
          </div>
          <nav className="flex flex-row lg:flex-col overflow-x-auto lg:overflow-x-visible divide-x divide-x-reverse lg:divide-x-0 lg:divide-y divide-slate-150 dark:divide-slate-800">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-3 px-4 py-3.5 text-sm font-semibold whitespace-nowrap transition-all duration-150 flex-1 lg:flex-initial text-right justify-start ${
                    isActive
                      ? "bg-cyan-50 text-cyan-600 border-r-4 border-cyan-500 dark:bg-cyan-950/20 dark:text-cyan-400 dark:border-cyan-400"
                      : "text-slate-650 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-450 dark:hover:bg-slate-850 dark:hover:text-slate-200"
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? "text-cyan-500" : "text-slate-400"}`} />
                  <span>{tab.name}</span>
                </button>
              );
            })}
          </nav>
        </Card>

        {/* Active Tab Panel */}
        <div className="flex-1 w-full space-y-6">
          {/* TAB 1: STORE INFO */}
          {activeTab === "store" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Store details form */}
              <Card className="md:col-span-2" padding="md">
                <CardHeader className="p-0 mb-6">
                  <CardTitle>بيانات المؤسسة</CardTitle>
                  <CardDescription>
                    المعلومات الأساسية لمتجرك والتي ستظهر في النظام والتقارير.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0 space-y-4">
                  <Input
                    label="اسم المتجر / الشركة"
                    value={settingsForm.storeName}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, storeName: e.target.value })
                    }
                  />
                  <Input
                    label="عنوان النشاط التجاري"
                    value={settingsForm.storeAddress}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, storeAddress: e.target.value })
                    }
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="رقم الهاتف"
                      dir="ltr"
                      className="text-left"
                      value={settingsForm.storePhone}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, storePhone: e.target.value })
                      }
                    />
                    <Input
                      label="البريد الإلكتروني"
                      type="email"
                      dir="ltr"
                      className="text-left"
                      value={settingsForm.storeEmail}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, storeEmail: e.target.value })
                      }
                    />
                  </div>
                  <Input
                    label="الرقم الضريبي"
                    dir="ltr"
                    className="text-left"
                    value={settingsForm.taxNumber}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, taxNumber: e.target.value })
                    }
                  />

                  {/* SUBDOMAIN SETTINGS */}
                  {(() => {
                     const hasExistingDomain = Boolean(licenseInfo?.storeDomain);
                     const domainSlug = settingsForm.storeDomain || "";
                     const subdomainUrl = `https://${domainSlug}.qedar.tech`;
                     const pathUrl = `https://qedar.tech/s/${domainSlug}`;
                     
                     const handleCopyLink = (url: string) => {
                       navigator.clipboard.writeText(url).then(() => {
                         showToast("success", "تم نسخ الرابط بنجاح!");
                       }).catch(() => {
                         // fallback for older browsers
                         const input = document.createElement("input");
                         input.value = url;
                         document.body.appendChild(input);
                         input.select();
                         document.execCommand("copy");
                         document.body.removeChild(input);
                         showToast("success", "تم نسخ الرابط بنجاح!");
                       });
                     };
                     
                     return (
                        <div className="flex flex-col gap-1.5 p-5 mt-4 border border-cyan-100 dark:border-cyan-900/50 bg-cyan-50/40 dark:bg-cyan-900/10 rounded-2xl">
                           <div className="flex items-center gap-2 mb-1">
                             <BuildingStorefrontIcon className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                             <label className="text-sm font-bold text-cyan-900 dark:text-cyan-300">
                                رابط المتجر المخصص (Subdomain)
                             </label>
                           </div>
                           <p className="text-xs text-slate-500 mb-3 leading-relaxed">
                              {hasExistingDomain 
                                 ? "تم حجز رابط متجرك المخصص بنجاح. شارك الرابط مع عملائك للدخول المباشر!" 
                                 : "اختر اسم فريد لمتجرك — سيصبح رابطك المخصص مثل: mystore.qedar.tech (حروف إنجليزية صغيرة وأرقام و \"-\" فقط)"}
                           </p>
                           
                           {/* حقل الإدخال */}
                           <div className="flex shadow-sm rounded-lg" dir="ltr">
                              <input
                                 type="text"
                                 value={domainSlug}
                                 onChange={(e) => setSettingsForm({ ...settingsForm, storeDomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
                                 disabled={hasExistingDomain}
                                 className={`flex-1 block w-full rounded-l-lg border border-r-0 border-slate-300 dark:border-slate-700 px-3 py-2.5 outline-none font-mono text-sm ${hasExistingDomain ? 'bg-slate-100 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 cursor-not-allowed' : 'bg-white dark:bg-slate-900 focus:ring-2 focus:ring-cyan-500 text-slate-800 dark:text-slate-100'}`}
                                 placeholder="mystore"
                              />
                              <span className={`inline-flex items-center px-4 rounded-r-lg border border-l-0 border-slate-300 dark:border-slate-700 text-sm font-semibold select-none ${hasExistingDomain ? 'bg-slate-200 dark:bg-slate-800/80 text-slate-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                                  .qedar.tech
                              </span>
                           </div>

                           {/* معاينة الرابط أثناء الكتابة */}
                           {!hasExistingDomain && domainSlug && (
                              <div className="mt-2 p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl" dir="ltr">
                                 <p className="text-[11px] text-slate-400 mb-1 font-medium">معاينة الرابط:</p>
                                 <p className="text-sm font-mono text-cyan-600 dark:text-cyan-400 font-bold">{domainSlug}.qedar.tech</p>
                              </div>
                           )}

                           {hasExistingDomain ? (
                              <div className="mt-4 space-y-3" dir="rtl">
                                 <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-900/30 px-3 py-1.5 rounded-lg">
                                    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
                                    تم تفعيل رابط المتجر المخصص
                                 </span>
                                 
                                 {/* بطاقة الرابط الرئيسي (Subdomain) */}
                                 <div className="p-4 bg-gradient-to-r from-cyan-500/5 to-blue-500/5 dark:from-cyan-500/10 dark:to-blue-500/10 border border-cyan-200/50 dark:border-cyan-800/50 rounded-xl" dir="ltr">
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                       <span className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">الرابط الرئيسي (Subdomain)</span>
                                       <span className="text-[9px] bg-cyan-100 dark:bg-cyan-900/50 text-cyan-700 dark:text-cyan-300 px-1.5 py-0.5 rounded font-bold">مُوصى به</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                       <p className="text-base font-mono font-bold text-slate-800 dark:text-slate-100 flex-1">{domainSlug}.qedar.tech</p>
                                       <button onClick={() => handleCopyLink(subdomainUrl)} className="p-1.5 hover:bg-cyan-100 dark:hover:bg-cyan-900/40 rounded-lg transition-colors group" title="نسخ الرابط">
                                          <svg className="w-4 h-4 text-slate-400 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                                       </button>
                                       <a href={subdomainUrl} target="_blank" rel="noreferrer" className="p-1.5 hover:bg-cyan-100 dark:hover:bg-cyan-900/40 rounded-lg transition-colors group" title="فتح الرابط">
                                          <svg className="w-4 h-4 text-slate-400 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                                       </a>
                                    </div>
                                 </div>
                                 
                                 {/* رابط بديل (Path) */}
                                 <div className="p-3 bg-slate-50/80 dark:bg-slate-800/30 border border-slate-200/50 dark:border-slate-700/50 rounded-xl" dir="ltr">
                                    <div className="flex items-center justify-between gap-2">
                                       <div>
                                          <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block mb-0.5">رابط بديل</span>
                                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">qedar.tech/s/{domainSlug}</p>
                                       </div>
                                       <button onClick={() => handleCopyLink(pathUrl)} className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors group" title="نسخ الرابط">
                                          <svg className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                                       </button>
                                    </div>
                                 </div>
                              </div>
                           ) : (
                              <div className="mt-4 flex justify-end" dir="rtl">
                                 <Button onClick={handleSave} isLoading={isSaving} size="sm" startIcon={<ArchiveBoxIcon />}>
                                    حجز الرابط وتأكيده نهائياً
                                 </Button>
                              </div>
                           )}
                        </div>
                     );
                  })()}
                </CardContent>
              </Card>

              {/* Logo upload */}
              <Card padding="md">
                <CardHeader className="p-0 mb-6">
                  <CardTitle>شعار المتجر</CardTitle>
                  <CardDescription>
                    سيظهر على الفواتير المطبوعة والإيصالات الحرارية.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0 flex flex-col items-center gap-6">
                  {settingsForm.logo ? (
                    <div className="relative group">
                      <img
                        src={settingsForm.logo}
                        alt="Store Logo"
                        className="w-40 h-40 rounded-xl object-contain border border-slate-200 dark:border-slate-800 p-2 bg-slate-50 dark:bg-slate-900"
                      />
                      <button
                        onClick={() => setSettingsForm({ ...settingsForm, logo: "" })}
                        className="absolute -top-2 -left-2 w-7 h-7 bg-rose-500 text-white rounded-full flex items-center justify-center font-bold shadow-md hover:bg-rose-600 transition-colors"
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <div className="w-40 h-40 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-400">
                      <PhotoIcon className="w-12 h-12 stroke-1 mb-2 text-slate-300" />
                      <span className="text-xs">لا يوجد شعار</span>
                    </div>
                  )}
                  <div className="w-full text-center">
                    <label className="cursor-pointer inline-block w-full">
                      <span className="w-full py-2.5 px-4 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors text-sm font-semibold inline-block shadow-sm">
                        اختر شعار المتجر
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </label>
                    <p className="text-xs text-slate-400 mt-2">
                      يفضل استخدام صورة مربعة شفافة PNG أقل من 1MB
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* TAB 2: FINANCE & LOYALTY */}
          {activeTab === "finance" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Tax & Currency settings */}
              <Card padding="md">
                <CardHeader className="p-0 mb-6">
                  <CardTitle>الضريبة والعملة</CardTitle>
                  <CardDescription>
                    تحديد معدلات الضرائب الافتراضية والرموز النقدية.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0 space-y-4">
                  <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-150 dark:border-slate-800">
                    <input
                      type="checkbox"
                      id="enableTaxes"
                      checked={settingsForm.enableTaxes}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          enableTaxes: e.target.checked,
                        })
                      }
                      className="w-4 h-4 text-cyan-600 bg-slate-100 border-slate-300 rounded focus:ring-cyan-500"
                    />
                    <label
                      htmlFor="enableTaxes"
                      className="text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      تفعيل نظام الضرائب في المتجر
                    </label>
                  </div>
                  
                  {settingsForm.enableTaxes && (
                    <Input
                      label="نسبة الضريبة الافتراضية (%)"
                      type="number"
                      min="0"
                      max="100"
                      value={settingsForm.taxRate}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          taxRate: Number(e.target.value),
                        })
                      }
                    />
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="اسم العملة"
                      value={settingsForm.currency}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, currency: e.target.value })
                      }
                    />
                    <Input
                      label="رمز العملة"
                      value={settingsForm.currencySymbol}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          currencySymbol: e.target.value,
                        })
                      }
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Loyalty Program */}
              <Card padding="md">
                <CardHeader className="p-0 mb-6">
                  <CardTitle>نظام النقاط والولاء</CardTitle>
                  <CardDescription>
                    تحفيز العملاء عن طريق إرجاع نقاط مكافأة قابلة للاستبدال ماليًا.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label={`نقاط لكل ${settingsForm.currency}`}
                      type="number"
                      min="1"
                      value={settingsForm.loyaltyPointsRate}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          loyaltyPointsRate: Number(e.target.value),
                        })
                      }
                    />
                    <Input
                      label={`قيمة النقطة (${settingsForm.currencySymbol})`}
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={settingsForm.loyaltyPointsValue}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          loyaltyPointsValue: Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-100 dark:border-cyan-900 rounded-xl p-4 text-sm text-cyan-700 dark:text-cyan-300">
                    <p className="font-semibold mb-1">المعادلة الحسابية الحالية:</p>
                    <p>
                      كل {settingsForm.loyaltyPointsRate} {settingsForm.currency} شراء تعادل{" "}
                      <span className="font-bold">1 نقطة</span> في حساب العميل.
                    </p>
                    <p className="mt-1">
                      كل <span className="font-bold">نقطة</span> تساوي{" "}
                      {settingsForm.loyaltyPointsValue} {settingsForm.currencySymbol} خصم عند السداد.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* TAB 3: RECEIPT DESIGN */}
          {activeTab === "invoice" && (
            <Card padding="md">
              <CardHeader className="p-0 mb-6">
                <CardTitle>إعدادات وتصميم الفواتير</CardTitle>
                <CardDescription>
                  تخصيص شكل وحجم الفاتورة والبيانات المطبوعة للعميل.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0 space-y-6">
                {/* Form grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="بادئة الفاتورة"
                    value={settingsForm.invoicePrefix}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        invoicePrefix: e.target.value,
                      })
                    }
                    placeholder="مثال: INV-"
                  />

                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      حجم الفاتورة الافتراضي
                    </label>
                    <select
                      value={settingsForm.invoiceSize}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          invoiceSize: e.target.value as any,
                        })
                      }
                      className="w-full h-10 px-4 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm text-slate-800 dark:text-slate-100"
                    >
                      <option value="80mm">80mm (حراري عريض)</option>
                      <option value="58mm">58mm (حراري ضيق)</option>
                      <option value="A4-Dense">A4 مكثف (مخازن وجملة)</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      شكل وتصميم الفاتورة
                    </label>
                    <select
                      value={settingsForm.receiptTemplate}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          receiptTemplate: e.target.value as any,
                        })
                      }
                      className="w-full h-10 px-4 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm text-slate-800 dark:text-slate-100"
                    >
                      <option value="classic">كلاسيكي (رسمي أسود وأبيض)</option>
                      <option value="modern">حديث (تصميم ملون ومعاصر)</option>
                      <option value="compact">مختصر (مدمج وموفر للورق)</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      اللون المميز للفاتورة
                    </label>
                    <select
                      disabled={
                        settingsForm.receiptTemplate !== "modern" &&
                        settingsForm.invoiceSize !== "A4-Dense"
                      }
                      value={settingsForm.receiptColor}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          receiptColor: e.target.value as any,
                        })
                      }
                      className="w-full h-10 px-4 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm text-slate-800 dark:text-slate-100 disabled:opacity-50 disabled:bg-slate-50 dark:disabled:bg-slate-800"
                    >
                      <option value="slate">رمادي داكن / أسود</option>
                      <option value="blue">أزرق احترافي</option>
                      <option value="emerald">أخضر زمردي</option>
                      <option value="cyan">سماوي جذاب</option>
                      <option value="purple">بنفسجي فاخر</option>
                    </select>
                  </div>
                </div>

                {/* Checkboxes */}
                <div className="space-y-3 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-150 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="showStoreNameOnReceipt"
                      checked={settingsForm.showStoreNameOnReceipt}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          showStoreNameOnReceipt: e.target.checked,
                        })
                      }
                      className="w-4.5 h-4.5 text-cyan-600 rounded border-slate-300 focus:ring-cyan-500"
                    />
                    <label
                      htmlFor="showStoreNameOnReceipt"
                      className="text-sm font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      إظهار اسم المتجر أسفل الشعار في الفاتورة
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="showCashierName"
                      checked={settingsForm.showCashierName}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          showCashierName: e.target.checked,
                        })
                      }
                      className="w-4.5 h-4.5 text-cyan-600 rounded border-slate-300 focus:ring-cyan-500"
                    />
                    <label
                      htmlFor="showCashierName"
                      className="text-sm font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      إظهار اسم الكاشير / البائع المسؤول
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="showBarcode"
                      checked={settingsForm.showBarcode}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          showBarcode: e.target.checked,
                        })
                      }
                      className="w-4.5 h-4.5 text-cyan-600 rounded border-slate-300 focus:ring-cyan-500"
                    />
                    <label
                      htmlFor="showBarcode"
                      className="text-sm font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      إظهار الباركود والتوقيع الرقمي في نهاية الفاتورة
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="showCustomerBalance"
                      checked={settingsForm.showCustomerBalance}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          showCustomerBalance: e.target.checked,
                        })
                      }
                      className="w-4.5 h-4.5 text-cyan-600 rounded border-slate-300 focus:ring-cyan-500"
                    />
                    <label
                      htmlFor="showCustomerBalance"
                      className="text-sm font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      إظهار تفاصيل ديون العميل وحسابه السابق
                    </label>
                  </div>
                </div>

                {/* Headers and Footers */}
                <div className="space-y-4">
                  <Input
                    label="رأس الفاتورة (النص العلوي)"
                    value={settingsForm.receiptHeader}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        receiptHeader: e.target.value,
                      })
                    }
                    placeholder="مثل: أهلاً بكم في متجرنا"
                  />
                  <Input
                    label="تذييل الفاتورة (النص السفلي)"
                    value={settingsForm.receiptFooter}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        receiptFooter: e.target.value,
                      })
                    }
                    placeholder="مثل: الأسعار تشمل ضريبة القيمة المضافة"
                  />
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      ملاحظات وشروط الفاتورة (سياسة الاستبدال والاسترجاع)
                    </label>
                    <textarea
                      rows={3}
                      value={settingsForm.receiptNotes}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          receiptNotes: e.target.value,
                        })
                      }
                      className="w-full px-4 py-2.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-cyan-500/20"
                      placeholder="مثل: البضاعة المباعة تستبدل خلال 14 يوماً..."
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
        )}

        {/* AI Settings Tab */}
        {activeTab === "ai" && (
          <div className="space-y-6 animate-fade-in">
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400 font-black">
                    <SparklesIcon className="w-5 h-5" />
                  </span>
                  إعدادات الذكاء الاصطناعي
                </CardTitle>
                <CardDescription>
                  إعدادات القارئ الذكي للفواتير والخدمات المعتمدة على الذكاء الاصطناعي.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-slate-300 mb-2">
                    مفتاح Google Gemini API
                  </label>
                  <Input
                    type="password"
                    value={settingsForm.geminiApiKey}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        geminiApiKey: e.target.value,
                      })
                    }
                    placeholder="AIzaSy..."
                    className="bg-slate-950 border-slate-800 font-mono"
                    dir="ltr"
                  />
                  <p className="text-xs text-slate-500 mt-2">
                    تحتاج إلى مفتاح API من <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline">Google AI Studio</a> لتشغيل القارئ الذكي للفواتير.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 4: DATA & CATEGORIES */}
        {activeTab === "data" && (
            <div className="space-y-6">
              {/* Categories block */}
              <Card padding="md">
                <CardHeader className="p-0 mb-6 flex flex-row items-center justify-between gap-4">
                  <div>
                    <CardTitle>التصنيفات</CardTitle>
                    <CardDescription>
                      إدارة تصنيفات المنتجات الحالية لتسهيل عملية الفلترة والبحث.
                    </CardDescription>
                  </div>
                  <Button
                    onClick={() => setIsAddCategoryOpen(true)}
                    startIcon={<PlusIcon />}
                    size="sm"
                  >
                    إضافة تصنيف
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-64 overflow-y-auto p-1">
                    {state.categories.map((category) => (
                      <div
                        key={category.id}
                        className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-150 dark:border-slate-800 hover:shadow-sm transition-all"
                      >
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {category.name}
                        </span>
                        <button
                          onClick={() => handleDeleteCategory(category.id)}
                          className="p-1.5 hover:bg-rose-100 dark:hover:bg-rose-950/50 rounded-lg transition-colors text-rose-600 dark:text-rose-400"
                        >
                          <TrashIcon className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    ))}
                    {state.categories.length === 0 && (
                      <div className="col-span-full py-8 text-center text-slate-400">
                        لا توجد تصنيفات معرفة بعد.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Data Import & Export Management */}
              <Card padding="md">
                <CardHeader className="p-0 mb-6">
                  <CardTitle>النسخ الاحتياطي وإدارة البيانات</CardTitle>
                  <CardDescription>
                    تصدير نسخة كاملة من بيانات النظام أو استيراد نسخة محفوظة مسبقاً أو تصفير البيانات.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0 space-y-6">
                  {/* Database statistics */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-150 dark:border-slate-800 text-center">
                      <p className="text-3xl font-extrabold text-cyan-600 dark:text-cyan-400">
                        {state.products.length}
                      </p>
                      <p className="text-xs font-bold text-slate-500 mt-1">المنتجات</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-150 dark:border-slate-800 text-center">
                      <p className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                        {state.sales.length}
                      </p>
                      <p className="text-xs font-bold text-slate-500 mt-1">المبيعات</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-150 dark:border-slate-800 text-center">
                      <p className="text-3xl font-extrabold text-amber-600 dark:text-amber-400">
                        {state.purchases.length}
                      </p>
                      <p className="text-xs font-bold text-slate-500 mt-1">المشتريات</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-150 dark:border-slate-800 text-center">
                      <p className="text-3xl font-extrabold text-purple-600 dark:text-purple-400">
                        {state.customers.length}
                      </p>
                      <p className="text-xs font-bold text-slate-500 mt-1">العملاء</p>
                    </div>
                  </div>

                  {/* Actions Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                    {/* Export Card */}
                    <div className="p-4 bg-cyan-50/40 dark:bg-cyan-950/10 rounded-xl border border-cyan-100/40 dark:border-cyan-900/30 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-cyan-800 dark:text-cyan-300 font-bold mb-1">
                          <ArrowDownTrayIcon className="w-5 h-5" />
                          <span>تصدير النسخة الاحتياطية</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          تحميل نسخة كاملة من جميع المنتجات، المبيعات، الحسابات والعملاء كملف JSON آمن ومحفوظ محلياً.
                        </p>
                      </div>
                      <Button
                        onClick={() => {
                          const dataStr = JSON.stringify(state, null, 2);
                          const blob = new Blob([dataStr], { type: "application/json" });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `inventory-backup-${
                            new Date().toISOString().split("T")[0]
                          }.json`;
                          a.click();
                          showToast("success", "تم تحميل النسخة الاحتياطية بنجاح");
                        }}
                        variant="primary"
                        className="w-full bg-cyan-600 hover:bg-cyan-700 text-white"
                      >
                        تصدير ملف الاحتياط
                      </Button>
                    </div>

                    {/* Import Card */}
                    <div className="p-4 bg-purple-50/40 dark:bg-purple-950/10 rounded-xl border border-purple-100/40 dark:border-purple-900/30 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-purple-800 dark:text-purple-300 font-bold mb-1">
                          <ArrowUpTrayIcon className="w-5 h-5" />
                          <span>استيراد النسخة الاحتياطية</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          رفع ملف JSON تم تصديره مسبقاً لإعادة بناء قاعدة البيانات السحابية بالكامل وتنزيل البيانات للمتجر.
                        </p>
                      </div>
                      <label className="w-full">
                        <span
                          className={`w-full py-2.5 px-4 rounded-lg transition-colors text-sm font-semibold inline-block text-center cursor-pointer shadow-sm ${
                            isImporting
                              ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                              : "bg-purple-600 text-white hover:bg-purple-700"
                          }`}
                        >
                          {isImporting ? "جاري الاستيراد..." : "اختر ملفاً للاستيراد"}
                        </span>
                        <input
                          type="file"
                          accept=".json"
                          disabled={isImporting}
                          onChange={handleImportBackup}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* Reset Card */}
                    <div className="p-4 bg-rose-50/40 dark:bg-rose-950/10 rounded-xl border border-rose-100/40 dark:border-rose-900/30 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300 font-bold mb-1">
                          <TrashIcon className="w-5 h-5" />
                          <span>حذف وتصفير البيانات</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          ⚠️ تحذير: سيقوم هذا الإجراء بحذف كافة المنتجات والمبيعات والمشتريات نهائياً للبدء بقاعدة بيانات فارغة.
                        </p>
                      </div>
                      <Button
                        onClick={handleResetData}
                        isLoading={isResetting}
                        loadingText="جاري التصفير..."
                        variant="danger"
                        className="w-full bg-rose-600 hover:bg-rose-700 text-white"
                      >
                        تصفير قاعدة البيانات
                      </Button>
                    </div>
                  </div>

                  {/* Migrate/Refactor old invoices */}
                  <div className="p-4 bg-amber-50/50 dark:bg-amber-950/10 rounded-xl border border-amber-100/50 dark:border-amber-900/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-amber-800 dark:text-amber-300 mb-1">
                        ترتيب أرقام الفواتير القديمة
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        سيقوم هذا الإجراء بإعطاء أرقام مسلسلة (1، 2، 3...) لجميع الفواتير القديمة التي تحتوي على أرقام عشوائية.
                      </p>
                    </div>
                    <Button
                      onClick={async () => {
                        if (
                          confirm(
                            "هل أنت متأكد من رغبتك في إعادة ترتيب أرقام جميع الفواتير؟"
                          )
                        ) {
                          await migrateOldSales();
                        }
                      }}
                      variant="outline"
                      className="border-amber-300 text-amber-800 hover:bg-amber-50 shrink-0"
                    >
                      ترتيب الفواتير القديمة
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* TAB 5: SECURITY, AUDIT & LICENSE */}
          {activeTab === "security" && (
            <div className="space-y-6">
              {/* License display */}
              <Card padding="md">
                <CardHeader className="p-0 mb-6">
                  <CardTitle>ترخيص النظام وقاعدة البيانات</CardTitle>
                  <CardDescription>
                    تفاصيل الاشتراك الفعال وقاعدة البيانات النشطة حالياً.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  {licenseLoading ? (
                    <div className="flex justify-center py-6">
                      <div className="w-6 h-6 border-2 border-cyan-600 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                  ) : licenseInfo ? (
                    <div className="space-y-3 bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-sm">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200/60 dark:border-slate-850">
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          اسم المتجر / العميل:
                        </span>
                        <span className="text-slate-800 dark:text-slate-200 font-bold">
                          {licenseInfo.clientName}
                        </span>
                      </div>
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200/60 dark:border-slate-850">
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          مفتاح الترخيص:
                        </span>
                        <span className="text-mono font-bold text-cyan-600 dark:text-cyan-400 select-all">
                          {licenseInfo.licenseKey}
                        </span>
                      </div>
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200/60 dark:border-slate-850">
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          قاعدة البيانات النشطة (Project ID):
                        </span>
                        <span className="text-mono font-bold text-slate-700 dark:text-slate-350 select-all">
                          {activeProjectId}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          نوع الاشتراك:
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            licenseInfo.licenseType === "permanent"
                              ? "bg-purple-100 text-purple-700 dark:bg-purple-950/35 dark:text-purple-300"
                              : "bg-blue-100 text-blue-700 dark:bg-blue-950/35 dark:text-blue-300"
                          }`}
                        >
                          {licenseInfo.licenseType === "permanent"
                            ? "دائم مدى الحياة"
                            : "فترة تجريبية"}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-6 text-slate-500 text-sm">
                      لا توجد معلومات ترخيص نشطة محلياً.
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Password Change form */}
              <Card padding="md">
                <CardHeader className="p-0 mb-6">
                  <CardTitle>تغيير كلمة السر</CardTitle>
                  <CardDescription>
                    تحديث كلمة السر للمستخدم الحالي لضمان خصوصية حسابك.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <form onSubmit={handleChangePassword} className="space-y-4">
                    <Input
                      label="كلمة السر الحالية"
                      type={showPasswords.current ? "text" : "password"}
                      value={passwordForm.currentPassword}
                      onChange={(e) =>
                        setPasswordForm({
                          ...passwordForm,
                          currentPassword: e.target.value,
                        })
                      }
                      endAddon={
                        <button
                          type="button"
                          onClick={() =>
                            setShowPasswords({
                              ...showPasswords,
                              current: !showPasswords.current,
                            })
                          }
                          className="text-slate-400 hover:text-slate-600 focus:outline-none"
                        >
                          {showPasswords.current ? "إخفاء" : "عرض"}
                        </button>
                      }
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Input
                        label="كلمة السر الجديدة"
                        type={showPasswords.new ? "text" : "password"}
                        value={passwordForm.newPassword}
                        onChange={(e) =>
                          setPasswordForm({
                            ...passwordForm,
                            newPassword: e.target.value,
                          })
                        }
                        endAddon={
                          <button
                            type="button"
                            onClick={() =>
                              setShowPasswords({
                                ...showPasswords,
                                new: !showPasswords.new,
                              })
                            }
                            className="text-slate-400 hover:text-slate-600 focus:outline-none"
                          >
                            {showPasswords.new ? "إخفاء" : "عرض"}
                          </button>
                        }
                      />
                      <Input
                        label="تأكيد كلمة السر الجديدة"
                        type={showPasswords.confirm ? "text" : "password"}
                        value={passwordForm.confirmPassword}
                        onChange={(e) =>
                          setPasswordForm({
                            ...passwordForm,
                            confirmPassword: e.target.value,
                          })
                        }
                        endAddon={
                          <button
                            type="button"
                            onClick={() =>
                              setShowPasswords({
                                ...showPasswords,
                                confirm: !showPasswords.confirm,
                              })
                            }
                            className="text-slate-400 hover:text-slate-600 focus:outline-none"
                          >
                            {showPasswords.confirm ? "إخفاء" : "عرض"}
                          </button>
                        }
                      />
                    </div>
                    <div className="pt-2">
                      <Button type="submit" variant="secondary">
                        تغيير كلمة السر
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>

              {/* Audit Logs */}
              <Card padding="md">
                <CardHeader className="p-0 mb-6 flex flex-row items-center justify-between gap-4">
                  <div>
                    <CardTitle>سجل نشاطات النظام</CardTitle>
                    <CardDescription>
                      مراقبة جميع الحركات والتعديلات التي تتم على المخزن والمبيعات.
                    </CardDescription>
                  </div>
                  <Button
                    onClick={() => setShowAuditLogs(!showAuditLogs)}
                    variant="outline"
                    size="sm"
                  >
                    {showAuditLogs ? "إخفاء السجل" : "عرض السجل"}
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  {showAuditLogs && (
                    <div className="space-y-4 animate-fade-in">
                      <div className="flex flex-col sm:flex-row gap-3">
                        <div className="flex-1 relative">
                          <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                          <input
                            type="text"
                            placeholder="بحث في السجل..."
                            value={auditSearchTerm}
                            onChange={(e) => setAuditSearchTerm(e.target.value)}
                            className="w-full pr-10 pl-4 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm outline-none focus:ring-2 focus:ring-cyan-500/20 text-slate-800 dark:text-slate-100"
                          />
                        </div>
                        <select
                          value={auditFilterAction}
                          onChange={(e) => setAuditFilterAction(e.target.value)}
                          className="px-4 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-sm text-slate-800 dark:text-slate-100"
                        >
                          <option value="">جميع العمليات</option>
                          <option value="add">إضافة</option>
                          <option value="update">تعديل</option>
                          <option value="delete">حذف</option>
                        </select>
                      </div>

                      <div className="max-h-90 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                        <table className="w-full text-sm text-right">
                          <thead className="bg-slate-50 dark:bg-slate-900 sticky top-0 border-b border-slate-200 dark:border-slate-800">
                            <tr>
                              <th className="p-3 font-semibold text-slate-600 dark:text-slate-400">الوقت</th>
                              <th className="p-3 font-semibold text-slate-600 dark:text-slate-400">المستخدم</th>
                              <th className="p-3 font-semibold text-slate-600 dark:text-slate-400">العملية</th>
                              <th className="p-3 font-semibold text-slate-600 dark:text-slate-400">التفاصيل</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {(state.auditLogs || [])
                              .filter((log: AuditLog) => {
                                const matchesSearch =
                                  log.details
                                    .toLowerCase()
                                    .includes(auditSearchTerm.toLowerCase()) ||
                                  log.userName
                                    .toLowerCase()
                                    .includes(auditSearchTerm.toLowerCase());
                                const matchesAction =
                                  !auditFilterAction ||
                                  log.action === auditFilterAction;
                                return matchesSearch && matchesAction;
                              })
                              .slice(0, 50)
                              .map((log: AuditLog) => (
                                <tr
                                  key={log.id}
                                  className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 text-slate-800 dark:text-slate-200"
                                >
                                  <td className="p-3">
                                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                                      {new Date(log.createdAt).toLocaleDateString(
                                        "ar-EG"
                                      )}
                                    </p>
                                    <p className="text-xs text-slate-400 dark:text-slate-500">
                                      {new Date(log.createdAt).toLocaleTimeString(
                                        "ar-EG"
                                      )}
                                    </p>
                                  </td>
                                  <td className="p-3 font-medium">{log.userName}</td>
                                  <td className="p-3">
                                    {log.action === "add" && (
                                      <Badge variant="success">إضافة</Badge>
                                    )}
                                    {log.action === "update" && (
                                      <Badge variant="info">تعديل</Badge>
                                    )}
                                    {log.action === "delete" && (
                                      <Badge variant="danger">حذف</Badge>
                                    )}
                                  </td>
                                  <td className="p-3 text-xs leading-relaxed max-w-xs truncate">
                                    {log.details}
                                  </td>
                                </tr>
                              ))}
                            {(state.auditLogs || []).length === 0 && (
                              <tr>
                                <td
                                  colSpan={4}
                                  className="p-8 text-center text-slate-400 dark:text-slate-500"
                                >
                                  لا يوجد نشاطات مسجلة بعد
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>

      {/* Add Category Modal */}
      <Modal
        isOpen={isAddCategoryOpen}
        onClose={() => setIsAddCategoryOpen(false)}
        title="إضافة تصنيف جديد"
        size="sm"
      >
        <form onSubmit={handleAddCategory} className="space-y-4">
          <Input
            label="اسم التصنيف"
            required
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="مثال: مواد غذائية"
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddCategoryOpen(false)}
            >
              إلغاء
            </Button>
            <Button type="submit">إضافة</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
