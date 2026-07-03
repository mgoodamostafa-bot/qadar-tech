import { useState, useEffect } from "react";
import { collection, getDocs, setDoc, doc, deleteDoc, getDoc, updateDoc, query, where } from "firebase/firestore";
import { centralDb } from "../firebase";

import OwnerAuth from "../components/owner/OwnerAuth";
import OwnerHeader from "../components/owner/OwnerHeader";
import OwnerStats from "../components/owner/OwnerStats";
import OwnerTabs from "../components/owner/OwnerTabs";
import LicenseTable from "../components/owner/LicenseTable";
import LicenseCards from "../components/owner/LicenseCards";
import LicenseEditModal from "../components/owner/LicenseEditModal";
import AddLicenseForm from "../components/owner/AddLicenseForm";
import RegistrationsTable from "../components/owner/RegistrationsTable";
import PlansManager from "../components/owner/PlansManager";
import ContactLinksForm from "../components/owner/ContactLinksForm";
import MasterPasswordForm from "../components/owner/MasterPasswordForm";
import PaymentRequestsTab from "../components/owner/PaymentRequestsTab";
import AnnouncementsTab from "../components/owner/AnnouncementsTab";
import DbPoolTab from "../components/owner/DbPoolTab";
import { isDomainRegistered } from "../services/registrationService";

const sha256 = async (message: string): Promise<string> => {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

const defaultPlans = [
  {
    id: "basic", name: "الباقة الأساسية", description: "للمتاجر الصغيرة والبداية",
    priceMonth: 150, priceYear: 1500, priceLifetime: 4000,
    features: ["مستخدم واحد", "إدارة المخزون", "نقاط البيع والفواتير", "تقارير أساسية", "دعم فني واتساب"],
    gradient: "from-slate-500 to-slate-600", popular: false, visible: true, status: "active",
  },
  {
    id: "pro", name: "الباقة الاحترافية", description: "للأعمال المتنامية",
    priceMonth: 300, priceYear: 3000, priceLifetime: 8000,
    features: ["كل مميزات الأساسية +", "حتى 5 مستخدمين", "تصدير Excel و PDF", "إرسال الفواتير واتساب", "تقارير متقدمة وذكاء أعمال", "نظام ولاء العملاء"],
    gradient: "from-cyan-500 to-blue-600", popular: true, visible: true, status: "active",
  },
  {
    id: "enterprise", name: "الباقة المتقدمة", description: "للشركات والفروع المتعددة",
    priceMonth: 500, priceYear: 5000, priceLifetime: 12000,
    features: ["كل مميزات الاحترافية +", "مستخدمين غير محدود", "إدارة فروع متعددة", "متجر إلكتروني مدمج", "API للربط مع أنظمة أخرى", "دعم فني VIP أولوية"],
    gradient: "from-violet-500 to-purple-600", popular: false, visible: true, status: "active",
  }
];

export default function OwnerDashboardPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminError, setAdminError] = useState("");
  const [loading, setLoading] = useState(false);
  
  // Licenses list
  const [licenses, setLicenses] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [deployingId, setDeployingId] = useState<string | null>(null);

  // Registrations state
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [paymentRequests, setPaymentRequests] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"licenses" | "registrations" | "payments" | "announcements" | "db_pool">("licenses");

  // Add License Form States
  const [showAddForm, setShowAddForm] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newStoreDomain, setNewStoreDomain] = useState("");
  const [newLicenseKey, setNewLicenseKey] = useState("");
  const [newLicenseType, setNewLicenseType] = useState("trial"); // trial | permanent
  const [newTrialDays, setNewTrialDays] = useState(14);
  const [newFirebaseConfig, setNewFirebaseConfig] = useState("");
  const [newPlanId, setNewPlanId] = useState("basic");

  // Master Password States
  const [masterPasswordHash, setMasterPasswordHash] = useState("6a190ba4a61e074f25bbd414cf4d1b2ea707186433a1499bbb38b1c65e22cb90");
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  // Central Contacts Form States
  const [whatsappLink, setWhatsappLink] = useState("");
  const [facebookLink, setFacebookLink] = useState("");
  const [vodafoneCashNumber, setVodafoneCashNumber] = useState("");
  const [showContactForm, setShowContactForm] = useState(false);
  const [contactLoading, setContactLoading] = useState(false);

  // Pricing Plans States
  const [plans, setPlans] = useState<any[]>([]);
  const [showPlansForm, setShowPlansForm] = useState(false);
  const [plansLoading, setPlansLoading] = useState(false);
  const [editingPlan, setEditingPlan] = useState<any | null>(null);
  const [showPricingSection, setShowPricingSection] = useState(true);

  // Edit License Modal States
  const [showEditModal, setShowEditModal] = useState(false);
  const [editLicense, setEditLicense] = useState<any>(null);
  const [editClientName, setEditClientName] = useState("");
  const [editStoreDomain, setEditStoreDomain] = useState("");
  const [editLicenseType, setEditLicenseType] = useState("permanent");
  const [editExpiryDate, setEditExpiryDate] = useState("");
  const [editPlanId, setEditPlanId] = useState("basic");
  const [editFirebaseConfig, setEditFirebaseConfig] = useState("");
  const [editStatus, setEditStatus] = useState("active");
  const [editMaxUsers, setEditMaxUsers] = useState(10);
  const [editMaxWarehouses, setEditMaxWarehouses] = useState(5);
  const [editMaxProducts, setEditMaxProducts] = useState(5000);
  const [editPermissions, setEditPermissions] = useState({
    whatsapp: true,
    telegram: false,
    pdfExport: true,
    advancedReports: false,
    loyaltySystem: true,
    customSubdomain: false
  });
  const [editWhatsappLimit, setEditWhatsappLimit] = useState(100);
  const [editTelegramLimit, setEditTelegramLimit] = useState(100);

  // Plan editing form fields
  const [planName, setPlanName] = useState("");
  const [planDesc, setPlanDesc] = useState("");
  const [planPriceMonth, setPlanPriceMonth] = useState(0);
  const [planPriceYear, setPlanPriceYear] = useState(0);
  const [planPriceLifetime, setPlanPriceLifetime] = useState(0);
  const [planFeaturesText, setPlanFeaturesText] = useState("");
  const [planPopular, setPlanPopular] = useState(false);
  const [planVisible, setPlanVisible] = useState(true);
  const [planStatus, setPlanStatus] = useState("active");
  const [planGradient, setPlanGradient] = useState("from-slate-500 to-slate-600");

  const fetchMasterPasswordAndContacts = async () => {
    try {
      const docRef = doc(centralDb, "config", "admin");
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.passwordHash) {
          setMasterPasswordHash(data.passwordHash);
        } else if (data.password) {
          const hash = await sha256(data.password);
          setMasterPasswordHash(hash);
        }
      }
    } catch (err) {
      console.warn("Failed to fetch master password from central database, using default");
    }

    try {
      const contactRef = doc(centralDb, "config", "contact");
      const contactSnap = await getDoc(contactRef);
      if (contactSnap.exists()) {
        setWhatsappLink(contactSnap.data().whatsapp || "");
        setFacebookLink(contactSnap.data().facebook || "");
        setVodafoneCashNumber(contactSnap.data().vodafoneCash || "");
      }
    } catch (err) {
      console.warn("Failed to fetch central contact links");
    }
  };

  useEffect(() => {
    fetchMasterPasswordAndContacts();
  }, []);

  useEffect(() => {
    const fetchPaymentRequests = async () => {
      try {
        const snapshot = await getDocs(collection(centralDb, "paymentRequests"));
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setPaymentRequests(list.filter((req: any) => req.status === "pending"));
      } catch (err) {
        console.error("Failed to load payment requests:", err);
      }
    };

    if (isAuthenticated) {
      loadLicenses();
      loadPlans();
      loadRegistrations();
      fetchPaymentRequests();
    }
  }, [isAuthenticated]);

  const loadRegistrations = async () => {
    try {
      const snapshot = await getDocs(collection(centralDb, "registrations"));
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRegistrations(list.sort((a: any, b: any) => new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime()));
    } catch (err) {
      console.error("Failed to load registrations:", err);
    }
  };

  const loadPlans = async () => {
    setPlansLoading(true);
    try {
      const snapshot = await getDocs(collection(centralDb, "plans"));
      if (snapshot.empty) {
        for (const p of defaultPlans) {
          await setDoc(doc(centralDb, "plans", p.id), p);
        }
        setPlans(defaultPlans);
      } else {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setPlans(list);
      }

      try {
        const landingConfigRef = doc(centralDb, "config", "landing");
        const landingConfigSnap = await getDoc(landingConfigRef);
        if (landingConfigSnap.exists()) {
          setShowPricingSection(landingConfigSnap.data().showPricingSection !== false);
        } else {
          setShowPricingSection(true);
        }
      } catch (err) {
        console.error("Error fetching landing config:", err);
      }
    } catch (err) {
      console.error("Error fetching plans:", err);
      setPlans(defaultPlans);
    } finally {
      setPlansLoading(false);
    }
  };

  const loadLicenses = async () => {
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(centralDb, "licenses"));
      if (snapshot.empty) {
        setLicenses([]);
      } else {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setLicenses(list);
      }
    } catch (err: any) {
      console.error("Firebase fetch failed:", err);
      setAdminError("فشل تحميل التراخيص من السيرفر. يرجى التحقق من الاتصال.");
      setLicenses([]);
    }
    setLoading(false);
  };

  // ---------------- Handlers ----------------

  const handleAutoDeploy = async (lic: any) => {
    const projectId = lic.firebaseConfig?.projectId;
    if (!projectId) {
      alert("⚠️ لا يمكن الرفع التلقائي لعدم وجود معرف مشروع (Project ID) مخصص في إعدادات الترخيص لهذا العميل.");
      return;
    }
    if (!confirm(`هل تريد البدء في رفع ملفات النظام وتحديث استضافة العميل (${lic.clientName}) سحابياً؟`)) {
      return;
    }
    setDeployingId(lic.id || lic.licenseKey);
    try {
      const response = await fetch(`http://localhost:5005/deploy?projectId=${projectId}`);
      if (response.ok) {
        alert(`✓ تم رفع وتحديث موقع العميل بنجاح!\nالرابط: https://${projectId}.web.app`);
      } else {
        const errData = await response.json();
        alert(`❌ فشل الرفع: ${errData.error || "خطأ غير معروف"}`);
      }
    } catch (err) {
      alert(`❌ فشل الاتصال بخادم المساعد المحلي (deploy-server.cjs).\n\nيرجى فتح Terminal في مجلد المشروع وتشغيل الخادم أولاً بالأمر التالي:\nnode deploy-server.cjs`);
    } finally {
      setDeployingId(null);
    }
  };

  const handleSaveContactLinks = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactLoading(true);
    try {
      await setDoc(doc(centralDb, "config", "contact"), {
        whatsapp: whatsappLink.trim(),
        facebook: facebookLink.trim(),
        vodafoneCash: vodafoneCashNumber.trim()
      });
      alert("تم حفظ روابط التواصل بنجاح سحابياً!");
      setShowContactForm(false);
    } catch (err) {
      alert("حدث خطأ أثناء حفظ الروابط.");
    }
    setContactLoading(false);
  };

  const handleUpdateMasterPassword = async (newPass: string) => {
    if (!newPass.trim()) return;
    setLoading(true);
    try {
      const hash = await sha256(newPass.trim());
      await setDoc(doc(centralDb, "config", "admin"), { passwordHash: hash });
      setMasterPasswordHash(hash);
      setShowPasswordForm(false);
      alert("تم تحديث كلمة المرور الرئيسية للمسؤول سحابياً بنجاح!");
    } catch (err) {
      alert("فشل تحديث كلمة المرور سحابياً.");
    }
    setLoading(false);
  };

  const generateKey = () => {
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    const clientSlug = newStoreDomain || newClientName.substring(0, 4);
    setNewLicenseKey(`QEDAR-${clientSlug.toUpperCase() || "CLIENT"}-${random}`);
  };

  const handleAddLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName || !newLicenseKey || !newFirebaseConfig) {
      alert("يرجى ملء جميع الحقول المطلوبة.");
      return;
    }
    setLoading(true);
    try {
      let parsedConfig;
      try {
        parsedConfig = JSON.parse(newFirebaseConfig.trim());
      } catch (err) {
        const cleanJS = newFirebaseConfig
          .replace(/const\s+\w+\s*=\s*/, "")
          .replace(/const\s+firebaseConfig\s*=\s*/, "")
          .replace(/let\s+firebaseConfig\s*=\s*/, "")
          .replace(/var\s+firebaseConfig\s*=\s*/, "")
          .replace(/;/g, "")
          .trim();
        const fn = new Function(`return ${cleanJS};`);
        parsedConfig = fn();
      }
      if (!parsedConfig || !parsedConfig.projectId || !parsedConfig.apiKey) {
        throw new Error("تنسيق Firebase Config غير صالح.");
      }

      if (newStoreDomain) {
        const domainExists = await isDomainRegistered(newStoreDomain);
        if (domainExists) {
          throw new Error("اسم النطاق الفرعي (الرابط) مستخدم بالفعل لمتجر آخر. يرجى اختيار اسم آخر.");
        }
      }

      const created = new Date();
      const expiry = new Date();
        if (newLicenseType === "trial" || newLicenseType === "subscription") {
          expiry.setDate(created.getDate() + Number(newTrialDays));
        } else {
          expiry.setFullYear(2099);
        }
      const licenseData = {
        licenseKey: newLicenseKey.trim(),
        clientName: newClientName.trim(),
        storeDomain: newStoreDomain.trim().toLowerCase(),
        licenseType: newLicenseType,
        trialDays: (newLicenseType === "trial" || newLicenseType === "subscription") ? Number(newTrialDays) : 0,
        createdAt: created.toISOString(),
        expiryDate: expiry.toISOString(),
        status: "active",
        firebaseConfig: parsedConfig,
        planId: newPlanId,
        quotas: {
          maxUsers: newPlanId === "basic" ? 2 : newPlanId === "pro" ? 10 : 100,
          maxWarehouses: newPlanId === "basic" ? 1 : newPlanId === "pro" ? 5 : 20,
          maxProducts: newPlanId === "basic" ? 500 : newPlanId === "pro" ? 5000 : 50000,
          whatsappLimit: newPlanId === "basic" ? 0 : newPlanId === "pro" ? 100 : 1000,
          telegramLimit: newPlanId === "basic" ? 0 : newPlanId === "pro" ? 100 : 1000
        },
        permissions: {
          whatsapp: newPlanId !== "basic",
          telegram: newPlanId !== "basic",
          pdfExport: true,
          advancedReports: newPlanId === "enterprise",
          loyaltySystem: newPlanId !== "basic",
          customSubdomain: newPlanId === "enterprise"
        }
      };
      await setDoc(doc(centralDb, "licenses", newLicenseKey.trim()), licenseData);
      
      setShowAddForm(false);
      setNewClientName(""); setNewStoreDomain(""); setNewLicenseKey(""); setNewFirebaseConfig(""); setNewPlanId("basic");
      loadLicenses();
      alert("تمت إضافة المشترك بنجاح وتوليد الرابط!");

      if (parsedConfig.projectId) {
        fetch(`http://localhost:5005/deploy?projectId=${parsedConfig.projectId}`)
          .then(async (res) => {
            if (res.ok) alert(`✓ تم رفع وتحديث الاستضافة تلقائياً في الخلفية!`);
          })
          .catch(() => {});
      }
    } catch (err: any) {
      alert(`خطأ في الإدخال: تأكد من صحة كود Firebase Config. (${err.message})`);
    }
    setLoading(false);
  };

  const handleToggleStatus = async (license: any) => {
    const newStatus = license.status === "active" ? "inactive" : "active";
    try {
      await updateDoc(doc(centralDb, "licenses", license.id), { status: newStatus });
      loadLicenses();
    } catch (err) { alert("فشل تحديث حالة الترخيص."); }
  };

  const handleExtendTrial = async (license: any, days: number) => {
    try {
      const currentExpiry = new Date(license.expiryDate);
      const now = new Date();
      const baseDate = currentExpiry > now ? currentExpiry : now;
      baseDate.setDate(baseDate.getDate() + days);
      await updateDoc(doc(centralDb, "licenses", license.id), { 
        expiryDate: baseDate.toISOString(), status: "active", licenseType: "trial"
      });
      loadLicenses();
      alert(`تم تمديد التجريبي لـ ${license.clientName} بقيمة ${days} أيام.`);
    } catch (err) { alert("فشل تمديد الترخيص."); }
  };

  const handleMakePermanent = async (license: any) => {
    try {
      const expiry = new Date();
      expiry.setFullYear(2099);
      await updateDoc(doc(centralDb, "licenses", license.id), { 
        licenseType: "permanent", expiryDate: expiry.toISOString(), status: "active"
      });
      loadLicenses();
      alert(`تم ترقية ${license.clientName} إلى نسخة دائمة مدى الحياة.`);
    } catch (err) { alert("فشل ترقية الترخيص."); }
  };

  const handleDeleteLicense = async (id: string, name: string) => {
    if (!confirm(`هل أنت متأكد من حذف ترخيص العميل "${name}" نهائياً؟`)) return;
    try {
      await deleteDoc(doc(centralDb, "licenses", id));
      
      // Return assigned DB back to the pool
      try {
        const q = query(collection(centralDb, "dbPool"), where("assignedToLicenseKey", "==", id));
        const snap = await getDocs(q);
        snap.forEach(async (d) => {
          await updateDoc(doc(centralDb, "dbPool", d.id), {
            status: "waiting",
            assignedTo: null,
            assignedToLicenseKey: null,
            assignedAt: null
          });
        });
      } catch (poolErr) {
        console.error("Error returning DB to pool:", poolErr);
      }

      loadLicenses();
    } catch (err) { alert("فشل حذف الترخيص."); }
  };

  const handleEditClick = (license: any) => {
    setEditLicense(license);
    setEditClientName(license.clientName || "");
    setEditStoreDomain(license.storeDomain || "");
    setEditLicenseType(license.licenseType || "permanent");
    setEditExpiryDate(license.expiryDate ? new Date(license.expiryDate).toISOString().split('T')[0] : "");
    setEditPlanId(license.planId || "basic");
    setEditFirebaseConfig(license.firebaseConfig ? JSON.stringify(license.firebaseConfig, null, 2) : "");
    setEditStatus(license.status || "active");
    setEditMaxUsers(license.quotas?.maxUsers ?? (license.planId === "basic" ? 2 : license.planId === "pro" ? 10 : 100));
    setEditMaxWarehouses(license.quotas?.maxWarehouses ?? (license.planId === "basic" ? 1 : license.planId === "pro" ? 5 : 20));
    setEditMaxProducts(license.quotas?.maxProducts ?? (license.planId === "basic" ? 500 : license.planId === "pro" ? 5000 : 50000));
    setEditWhatsappLimit(license.quotas?.whatsappLimit ?? (license.planId === "basic" ? 0 : license.planId === "pro" ? 100 : 1000));
    setEditTelegramLimit(license.quotas?.telegramLimit ?? (license.planId === "basic" ? 0 : license.planId === "pro" ? 100 : 1000));
    const defaultPerms = {
      whatsapp: license.planId !== "basic",
      telegram: license.planId !== "basic",
      pdfExport: true,
      advancedReports: license.planId === "enterprise",
      loyaltySystem: license.planId !== "basic",
      customSubdomain: license.planId === "enterprise"
    };
    setEditPermissions({ ...defaultPerms, ...(license.permissions || {}) });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editLicense) return;
    setLoading(true);
    try {
      let parsedConfig = editLicense.firebaseConfig;
      if (editFirebaseConfig.trim()) {
        try {
          parsedConfig = JSON.parse(editFirebaseConfig.trim());
        } catch (err) {
          const cleanJS = editFirebaseConfig.replace(/const\s+\w+\s*=\s*/, "").replace(/;/g, "").trim();
          const fn = new Function(`return ${cleanJS};`);
          parsedConfig = fn();
        }
      }
      let expiryStr = editLicense.expiryDate;
      if (editLicenseType === "permanent") {
        expiryStr = new Date("2099-12-31T23:59:59.999Z").toISOString();
      } else if (editExpiryDate) {
        const dateObj = new Date(editExpiryDate);
        dateObj.setHours(23, 59, 59, 999);
        expiryStr = dateObj.toISOString();
      }
      const updateData = {
        clientName: editClientName.trim(),
        storeDomain: editStoreDomain.trim().toLowerCase(),
        licenseType: editLicenseType,
        expiryDate: expiryStr,
        status: editStatus,
        planId: editPlanId,
        firebaseConfig: parsedConfig,
        quotas: {
          maxUsers: Number(editMaxUsers),
          maxWarehouses: Number(editMaxWarehouses),
          maxProducts: Number(editMaxProducts),
          whatsappLimit: Number(editWhatsappLimit),
          telegramLimit: Number(editTelegramLimit)
        },
        permissions: editPermissions
      };
      await updateDoc(doc(centralDb, "licenses", editLicense.id), updateData);
      setEditLicense(null);
      loadLicenses();
      alert("تم حفظ تعديلات بيانات العميل بنجاح!");
    } catch (err: any) {
      alert(`فشل الحفظ: ${err.message}`);
    } finally { setLoading(false); }
  };

  const copyClientLink = (lic: any) => {
    const projectId = lic.firebaseConfig?.projectId;
    const hostingLink = projectId ? `https://${projectId}.web.app` : null;
    const subdomainLink = lic.storeDomain ? `https://${lic.storeDomain}.qedar.tech` : null;
    const activationLink = `${window.location.origin}/?license=${lic.licenseKey}`;
    
    // الأولوية: subdomain → hosting → activation
    if (subdomainLink) {
      if (confirm(`نسخ رابط المتجر المخصص (Subdomain)?\n${subdomainLink}\n\nاضغط إلغاء لنسخ رابط الاستضافة المباشر.`)) {
        navigator.clipboard.writeText(subdomainLink);
      } else if (hostingLink) {
        navigator.clipboard.writeText(hostingLink);
      } else {
        navigator.clipboard.writeText(activationLink);
      }
    } else if (hostingLink && confirm(`هل تريد نسخ رابط الاستضافة المستقلة المباشر?\n${hostingLink}\n\nاضغط إلغاء لنسخ رابط التفعيل المشترك.`)) {
      navigator.clipboard.writeText(hostingLink);
    } else {
      navigator.clipboard.writeText(activationLink);
    }
    alert("تم النسخ بنجاح!");
  };

  const handleChangePlan = async (license: any, newPlanId: string) => {
    try {
      await updateDoc(doc(centralDb, "licenses", license.id), { planId: newPlanId });
      loadLicenses();
    } catch (e) { alert("فشل تغيير الباقة."); }
  };

  const handleTogglePricingSection = async (val: boolean) => {
    setShowPricingSection(val);
    try {
      await setDoc(doc(centralDb, "config", "landing"), { showPricingSection: val }, { merge: true });
    } catch (err) { alert("فشل تحديث إعدادات صفحة الهبوط."); }
  };

  const handleEditPlanClick = (plan: any) => {
    if (plan) {
      setEditingPlan(plan);
      setPlanName(plan.name); setPlanDesc(plan.description || "");
      setPlanPriceMonth(plan.priceMonth); setPlanPriceYear(plan.priceYear); setPlanPriceLifetime(plan.priceLifetime || 0);
      setPlanFeaturesText(plan.features ? plan.features.join("\n") : "");
      setPlanPopular(plan.popular || false); setPlanVisible(plan.visible !== false);
      setPlanStatus(plan.status || "active"); setPlanGradient(plan.gradient || "from-slate-500 to-slate-600");
    } else {
      setEditingPlan(null);
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    setLoading(true);
    try {
      const updatedPlan = {
        name: planName.trim(), description: planDesc.trim(),
        priceMonth: Number(planPriceMonth), priceYear: Number(planPriceYear), priceLifetime: Number(planPriceLifetime),
        features: planFeaturesText.split("\n").map(f => f.trim()).filter(Boolean),
        popular: planPopular, visible: planVisible, status: planStatus, gradient: planGradient,
      };
      await setDoc(doc(centralDb, "plans", editingPlan.id), updatedPlan, { merge: true });
      alert("تم تحديث الباقة بنجاح!");
      setEditingPlan(null);
      loadPlans();
    } catch (err) { alert("فشل التحديث."); } finally { setLoading(false); }
  };

  const getRemainingDays = (license: any) => {
    if (license.licenseType === "permanent") return "دائم";
    const expiry = new Date(license.expiryDate);
    const now = new Date();
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? `${diffDays} يوم` : "منتهي";
  };

  const handleUpgradeSelfReg = async (reg: any) => {
    setNewClientName(reg.storeName || reg.fullName);
    setNewLicenseKey(reg.licenseKey);
    setNewLicenseType("trial");
    setNewTrialDays(14);
    setShowAddForm(true);
    setActiveTab("licenses");
  };

  // ---------------- Derived state & render ----------------

  const activeLicensesCount = licenses.filter(l => l.status === "active" && (l.licenseType === "permanent" || new Date(l.expiryDate) > new Date())).length;
  const expiredLicensesCount = licenses.length - activeLicensesCount;

  return (
    <div className="min-h-screen bg-[#020617] font-sans text-white flex flex-col relative overflow-hidden" dir="rtl">
      {/* Background gradients */}
      <div className="absolute inset-0 grid-pattern opacity-10 pointer-events-none z-0"></div>
      <div className="absolute -top-[10%] -right-[5%] w-96 h-96 bg-cyan-600/10 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute top-[40%] -left-[10%] w-96 h-96 bg-blue-600/10 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="relative z-10 flex flex-col flex-1 h-full">
        <OwnerHeader 
          onRefresh={loadLicenses}
          onTogglePasswordForm={() => setShowPasswordForm(!showPasswordForm)}
          onToggleContactForm={() => setShowContactForm(!showContactForm)}
          onTogglePlansForm={() => setShowPlansForm(true)}
          onToggleAddForm={() => setShowAddForm(!showAddForm)}
          isAuthenticated={isAuthenticated}
          onDisconnect={() => {
            if (confirm("فك الارتباط؟")) {
              localStorage.removeItem("qedar-db-config");
              localStorage.removeItem("qedar-license-key");
              sessionStorage.removeItem("inventory-auth");
              window.location.reload();
            }
          }}
          onClose={() => {
            setIsAuthenticated(false);
            window.location.href = "/";
          }}
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6">
          {!isAuthenticated ? (
            <OwnerAuth 
              onAuthenticated={() => { setIsAuthenticated(true); setAdminError(""); loadLicenses(); }} 
              onCancel={() => window.location.href = "/"}
              masterPasswordHash={masterPasswordHash}
              sha256={sha256}
            />
          ) : (
            <div className="max-w-7xl mx-auto space-y-6">
              {adminError && (
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-xl text-xs flex justify-between items-center gap-3">
                  <span>⚠️ {adminError}</span>
                  <button onClick={() => setAdminError("")} className="text-rose-400 font-bold">إغلاق</button>
                </div>
              )}

              <OwnerStats 
                totalLicenses={licenses.length}
                activeLicenses={activeLicensesCount}
                expiredLicenses={expiredLicensesCount}
                totalRegistrations={registrations.length}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ContactLinksForm 
                  show={showContactForm} 
                  whatsappLink={whatsappLink} setWhatsappLink={setWhatsappLink}
                  facebookLink={facebookLink} setFacebookLink={setFacebookLink}
                  vodafoneCashNumber={vodafoneCashNumber} setVodafoneCashNumber={setVodafoneCashNumber}
                  onSave={handleSaveContactLinks} onClose={() => setShowContactForm(false)}
                  loading={contactLoading}
                />
                <MasterPasswordForm 
                  show={showPasswordForm} 
                  onSave={handleUpdateMasterPassword} onClose={() => setShowPasswordForm(false)}
                  loading={loading}
                />
              </div>

              <AddLicenseForm 
                show={showAddForm} onClose={() => setShowAddForm(false)} onSubmit={handleAddLicense}
                newClientName={newClientName} setNewClientName={setNewClientName}
                newStoreDomain={newStoreDomain} setNewStoreDomain={setNewStoreDomain}
                newLicenseKey={newLicenseKey} setNewLicenseKey={setNewLicenseKey}
                newLicenseType={newLicenseType} setNewLicenseType={setNewLicenseType}
                newTrialDays={newTrialDays} setNewTrialDays={setNewTrialDays}
                newFirebaseConfig={newFirebaseConfig} setNewFirebaseConfig={setNewFirebaseConfig}
                newPlanId={newPlanId} setNewPlanId={setNewPlanId}
                plans={plans} generateKey={generateKey} loading={loading}
              />

              <OwnerTabs 
                activeTab={activeTab} onTabChange={setActiveTab}
                registrationsCount={registrations.length}
                paymentsCount={paymentRequests.length}
                searchTerm={searchTerm} onSearchChange={setSearchTerm}
              />

              {activeTab === "licenses" ? (
                <>
                  <LicenseTable 
                    licenses={licenses.filter(l => l.clientName.includes(searchTerm) || l.licenseKey.includes(searchTerm))}
                    plans={plans} onToggleStatus={handleToggleStatus} onExtendTrial={handleExtendTrial}
                    onMakePermanent={handleMakePermanent} onDelete={handleDeleteLicense} onEdit={handleEditClick}
                    onCopyLink={copyClientLink} onAutoDeploy={handleAutoDeploy} onChangePlan={handleChangePlan}
                    getRemainingDays={getRemainingDays} deployingId={deployingId}
                  />
                  <LicenseCards 
                    licenses={licenses.filter(l => l.clientName.includes(searchTerm) || l.licenseKey.includes(searchTerm))}
                    plans={plans} onToggleStatus={handleToggleStatus} onExtendTrial={handleExtendTrial}
                    onMakePermanent={handleMakePermanent} onDelete={handleDeleteLicense} onEdit={handleEditClick}
                    onCopyLink={copyClientLink} onAutoDeploy={handleAutoDeploy} onChangePlan={handleChangePlan}
                    getRemainingDays={getRemainingDays} deployingId={deployingId}
                  />
                  </>
                  ) : activeTab === "registrations" ? (
                    <RegistrationsTable 
                      registrations={registrations} searchTerm={searchTerm} onUpgrade={handleUpgradeSelfReg}
                    />
                  ) : activeTab === "payments" ? (
                    <PaymentRequestsTab />
                  ) : activeTab === "db_pool" ? (
                    <DbPoolTab />
                  ) : (
                    <AnnouncementsTab />
                  )}
              </div>
          )}
        </div>
      </div>

      <LicenseEditModal 
        show={!!editLicense} onClose={() => setEditLicense(null)} onSave={handleSaveEdit}
        license={editLicense}
        editClientName={editClientName} setEditClientName={setEditClientName}
        editStoreDomain={editStoreDomain} setEditStoreDomain={setEditStoreDomain}
        editLicenseType={editLicenseType} setEditLicenseType={setEditLicenseType}
        editExpiryDate={editExpiryDate} setEditExpiryDate={setEditExpiryDate}
        editPlanId={editPlanId} setEditPlanId={setEditPlanId}
        editStatus={editStatus} setEditStatus={setEditStatus}
        editFirebaseConfig={editFirebaseConfig} setEditFirebaseConfig={setEditFirebaseConfig}
        editMaxUsers={editMaxUsers} setEditMaxUsers={setEditMaxUsers}
        editMaxWarehouses={editMaxWarehouses} setEditMaxWarehouses={setEditMaxWarehouses}
        editMaxProducts={editMaxProducts} setEditMaxProducts={setEditMaxProducts}
        editWhatsappLimit={editWhatsappLimit} setEditWhatsappLimit={setEditWhatsappLimit}
        editTelegramLimit={editTelegramLimit} setEditTelegramLimit={setEditTelegramLimit}
        editPermissions={editPermissions} setEditPermissions={setEditPermissions}
        plans={plans} loading={loading}
      />

      <PlansManager 
        show={showPlansForm} onClose={() => setShowPlansForm(false)}
        plans={plans} showPricingSection={showPricingSection} onTogglePricingSection={handleTogglePricingSection}
        editingPlan={editingPlan} onEditPlanClick={handleEditPlanClick} onSavePlan={handleSavePlan}
        planName={planName} setPlanName={setPlanName} planDesc={planDesc} setPlanDesc={setPlanDesc}
        planPriceMonth={planPriceMonth} setPlanPriceMonth={setPlanPriceMonth}
        planPriceYear={planPriceYear} setPlanPriceYear={setPlanPriceYear}
        planPriceLifetime={planPriceLifetime} setPlanPriceLifetime={setPlanPriceLifetime}
        planFeaturesText={planFeaturesText} setPlanFeaturesText={setPlanFeaturesText}
        planPopular={planPopular} setPlanPopular={setPlanPopular}
        planVisible={planVisible} setPlanVisible={setPlanVisible}
        planStatus={planStatus} setPlanStatus={setPlanStatus}
        planGradient={planGradient} setPlanGradient={setPlanGradient}
        loading={loading}
      />
    </div>
  );
}
