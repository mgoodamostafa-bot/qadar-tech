import { useState, useEffect } from "react";
import { doc, getDoc } from "firebase/firestore";
import { centralDb } from "../firebase";

interface DbSetupProps {
  onBack: () => void;
}

export default function DbSetup({ onBack }: DbSetupProps) {
  const [licenseInput, setLicenseInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [autoActivating, setAutoActivating] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [whatsappLink, setWhatsappLink] = useState("201026040854");
  const [facebookLink, setFacebookLink] = useState("qedar.tech");

  useEffect(() => {
    const fetchContacts = async () => {
      try {
        const contactRef = doc(centralDb, "config", "contact");
        const contactSnap = await getDoc(contactRef);
        if (contactSnap.exists()) {
          setWhatsappLink(contactSnap.data().whatsapp || "201026040854");
          setFacebookLink(contactSnap.data().facebook || "qedar.tech");
        }
      } catch (err) {
        console.warn("Failed to fetch contact links", err);
      }
    };
    fetchContacts();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const licenseParam = params.get("license") || params.get("l");
    if (licenseParam) {
      handleAutoActivation(licenseParam);
    }
  }, []);

  const validateLicenseData = (data: any) => {
    if (data.status !== "active") {
      return { isValid: false, error: "هذا الاشتراك غير نشط حالياً. يرجى التواصل مع الإدارة للتفعيل." };
    }
    
    if (data.licenseType === "trial" && data.expiryDate) {
      const expiry = new Date(data.expiryDate);
      const now = new Date();
      if (now > expiry) {
        return { isValid: false, error: "عذراً، انتهت الفترة التجريبية المخصصة لهذا المتجر." };
      }
    }
    
    if (!data.firebaseConfig || !data.firebaseConfig.projectId) {
      return { isValid: false, error: "إعدادات الربط السحابي للمشروع غير مكتملة." };
    }
    
    return { isValid: true };
  };

  const handleAutoActivation = async (key: string) => {
    setAutoActivating(true);
    setLoading(true);
    setErrorMsg("");
    try {
      const docRef = doc(centralDb, "licenses", key.trim());
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        setErrorMsg("مفتاح التفعيل المرفق بالرابط غير صالح.");
        setAutoActivating(false);
        setLoading(false);
        return;
      }

      const data = docSnap.data();
      const validation = validateLicenseData(data);
      if (!validation.isValid) {
        setErrorMsg(validation.error);
        setAutoActivating(false);
        setLoading(false);
        return;
      }

      // Clear previous cached tenant and db config to avoid overlaps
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

      // Cache metadata
      localStorage.setItem("qedar-db-config", JSON.stringify(data.firebaseConfig));
      localStorage.setItem("qedar-license-key", key.trim());
      localStorage.setItem("qedar-license-type", data.licenseType || "permanent");
      localStorage.setItem("qedar-license-expiry", data.expiryDate || "");
      localStorage.setItem("qedar-client-name", data.clientName || "");
      if (data.tenantId) {
        localStorage.setItem("qedar-tenant-id", data.tenantId);
      }

      setSuccessMsg(`تم تفعيل نظام ${data.clientName || "متجرك"} بنجاح! جاري الدخول...`);
      
      setTimeout(() => {
        window.history.replaceState({}, document.title, window.location.pathname);
        window.location.reload();
      }, 1500);

    } catch (err: any) {
      console.error(err);
      setErrorMsg("حدث خطأ أثناء الاتصال بسيرفر التراخيص.");
      setAutoActivating(false);
      setLoading(false);
    }
  };

  const handleManualActivation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseInput.trim()) return;
    
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const docRef = doc(centralDb, "licenses", licenseInput.trim());
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        setErrorMsg("مفتاح التفعيل هذا غير مسجل لدينا. يرجى التأكد من الكود.");
        setLoading(false);
        return;
      }

      const data = docSnap.data();
      const validation = validateLicenseData(data);
      if (!validation.isValid) {
        setErrorMsg(validation.error);
        setLoading(false);
        return;
      }

      // Clear previous cached tenant and db config to avoid overlaps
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

      // Cache metadata
      localStorage.setItem("qedar-db-config", JSON.stringify(data.firebaseConfig));
      localStorage.setItem("qedar-license-key", licenseInput.trim());
      localStorage.setItem("qedar-license-type", data.licenseType || "permanent");
      localStorage.setItem("qedar-license-expiry", data.expiryDate || "");
      localStorage.setItem("qedar-client-name", data.clientName || "");
      if (data.tenantId) {
        localStorage.setItem("qedar-tenant-id", data.tenantId);
      }

      setSuccessMsg("تم التحقق والتفعيل بنجاح! جاري تحميل النظام...");
      setTimeout(() => {
        window.location.reload();
      }, 1500);

    } catch (err) {
      console.error(err);
      setErrorMsg("فشل الاتصال بخادم التراخيص. يرجى التحقق من الاتصال بالإنترنت.");
      setLoading(false);
    }
  };

  const getFormattedWhatsappLink = (link: string) => {
    if (!link) return "";
    if (link.startsWith("http")) return link;
    const cleaned = link.replace(/[^0-9]/g, "");
    return `https://wa.me/${cleaned}`;
  };

  const getFormattedFacebookLink = (link: string) => {
    if (!link) return "";
    if (link.startsWith("http://") || link.startsWith("https://")) return link;
    return `https://facebook.com/${link}`;
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white flex flex-col justify-center items-center p-4 relative font-sans overflow-hidden" dir="rtl">
      
      {/* Background Orbs */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[300px] h-[300px] bg-blue-600/5 rounded-full blur-[100px] pointer-events-none" />
      
      {/* Activation Card */}
      <div className="w-full max-w-md bg-slate-900/60 backdrop-blur-2xl border border-white/[0.08] p-8 rounded-3xl shadow-2xl relative z-10 space-y-6">
        
        {/* Header/Logo */}
        <div className="text-center space-y-3">
          <div className="w-14 h-14 bg-gradient-to-tr from-cyan-400 via-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-500/25 mx-auto landing-logo-glow">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
          
          <h2 className="text-xl font-black text-white">تفعيل المتجر السحابي</h2>
          <p className="text-slate-400 text-xs leading-relaxed max-w-xs mx-auto">
            أدخل مفتاح التفعيل المخصص لربط لوحة تحكم متجرك بقاعدة بياناتك المستقلة سحابياً.
          </p>
        </div>

        {autoActivating ? (
          <div className="text-center py-8 space-y-3">
            <div className="w-10 h-10 border-3 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-cyan-400 font-bold text-xs">جاري التحقق من مفتاح التفعيل التلقائي...</p>
          </div>
        ) : (
          <form onSubmit={handleManualActivation} className="space-y-4">
            <div className="space-y-1">
              <label className="block text-slate-400 text-2xs font-semibold mr-1">مفتاح التفعيل (License Key)</label>
              <input
                type="text"
                disabled={loading}
                value={licenseInput}
                onChange={(e) => setLicenseInput(e.target.value)}
                placeholder="QEDAR-XXXX-XXXX"
                className="w-full bg-slate-950/80 border border-white/5 focus:border-cyan-500 rounded-xl px-4 py-3.5 text-center text-white focus:outline-none font-mono text-sm tracking-wider uppercase transition-all shadow-inner focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            {errorMsg && (
              <div className="bg-rose-500/10 border border-rose-500/25 rounded-xl p-3.5 flex items-start gap-2.5">
                <svg className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="text-rose-400 text-2xs leading-relaxed">{errorMsg}</p>
              </div>
            )}

            {successMsg && (
              <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-3.5 flex items-start gap-2.5">
                <svg className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-emerald-400 text-2xs leading-relaxed">{successMsg}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !licenseInput.trim()}
              className="w-full py-3.5 bg-gradient-to-r from-cyan-500 via-cyan-600 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-xl transition-all shadow-lg hover:shadow-cyan-500/25 flex items-center justify-center gap-2 disabled:opacity-50 text-xs"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  تفعيل وربط قاعدة البيانات
                </>
              )}
            </button>
          </form>
        )}

        {/* Contact Links */}
        <div className="border-t border-white/5 pt-5 space-y-3">
          <p className="text-center text-[10px] text-slate-500 font-semibold">ليس لديك مفتاح تفعيل؟</p>
          
          <div className="flex gap-2.5">
            {whatsappLink && (
              <a
                href={getFormattedWhatsappLink(whatsappLink)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-3 bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/10 hover:border-emerald-500/20 text-emerald-400 font-bold rounded-xl transition-all text-2xs flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.42 9.864-9.858.002-2.634-1.023-5.11-2.884-6.974C16.592 1.91 14.12 .886 11.49 1.884c-5.438 0-9.863 4.42-9.866 9.86-.001 1.702.449 3.364 1.3 4.8l-.995 3.636 3.728-.977zm11.378-7.795c-.3-.15-1.77-.875-2.048-.975-.279-.1-.481-.15-.681.15-.2.3-.775.975-.95 1.175-.175.2-.35.225-.65.075-1.025-.525-1.7-.875-2.375-1.475-.675-.6-1.125-1.325-1.275-1.575-.15-.25-.017-.388.115-.522.12-.12.279-.325.42-.487.14-.162.18-.275.28-.462.1-.188.05-.35-.025-.5-.075-.15-.675-1.625-.925-2.225-.244-.588-.492-.51-.675-.52-.172-.007-.37-.01-.568-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.77-.724 2.02-1.425.25-.7.25-1.299.175-1.425-.075-.125-.275-.2-.575-.35z"/>
                </svg>
                طلب تجريبي (واتساب)
              </a>
            )}

            {facebookLink && (
              <a
                href={getFormattedFacebookLink(facebookLink)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-3 bg-blue-600/10 hover:bg-blue-600/15 border border-blue-600/10 hover:border-blue-600/20 text-blue-400 font-bold rounded-xl transition-all text-2xs flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
                تواصل معنا (فيسبوك)
              </a>
            )}
          </div>
        </div>

        {/* Back Button */}
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-white transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
            الرجوع لصفحة الهبوط الرئيسية
          </button>
        </div>
      </div>
    </div>
  );
}
