/**
 * نموذج إنشاء حساب جديد (التسجيل الذاتي)
 * ============================================
 * يظهر عندما يضغط الزائر على "ابدأ الآن" في صفحة الهبوط
 * تصميم مشابه لـ manzumaai.com مع ثيم داكن احترافي
 */

import { useState } from "react";
import { registerTrialAccount } from "../services/registrationService";
import { SUPPORTED_COUNTRIES, TRIAL_DAYS } from "../config/trialConfig";

interface RegistrationFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function RegistrationForm({ onClose, onSuccess }: RegistrationFormProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedCountry, setSelectedCountry] = useState(SUPPORTED_COUNTRIES[0]); // مصر
  const [phone, setPhone] = useState("");
  const [storeName, setStoreName] = useState("");
  const [storeDomain, setStoreDomain] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    // تنسيق رقم الجوال مع رمز الدولة
    const formattedPhone = phone.startsWith("+")
      ? phone
      : `${selectedCountry.dialCode}${phone.replace(/^0+/, "")}`;

    const result = await registerTrialAccount({
      fullName,
      email,
      phone: formattedPhone,
      countryCode: selectedCountry.code,
      currency: selectedCountry.currency,
      storeName,
      storeDomain,
      password,
    });

    if (result.success) {
      setSuccess("تم إنشاء حسابك بنجاح! جاري الدخول...");
      setTimeout(() => {
        onSuccess();
        window.location.reload();
      }, 1500);
    } else {
      setError(result.error || "حدث خطأ أثناء التسجيل.");
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4"
      dir="rtl"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md relative animate-in fade-in slide-in-from-bottom-4 duration-300">
        {/* البطاقة الرئيسية */}
        <div className="bg-[#0f172a]/95 backdrop-blur-2xl border border-white/[0.08] rounded-3xl shadow-[0_0_60px_-10px_rgba(6,182,212,0.15)] overflow-hidden">

          {/* خط التدرج العلوي */}
          <div className="h-1 bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-600" />

          {/* المحتوى */}
          <div className="p-6 sm:p-8 max-h-[85vh] overflow-y-auto">

            {/* زر الإغلاق */}
            <button
              onClick={onClose}
              className="absolute top-5 left-5 w-8 h-8 flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/10 rounded-lg transition-all"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* الشعار والعنوان */}
            <div className="text-center mb-6">
              <div className="w-14 h-14 bg-gradient-to-tr from-cyan-400 via-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-500/25 mx-auto mb-4">
                <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
              </div>
              <h2 className="text-xl font-black text-white mb-1">إنشاء حساب جديد</h2>
              <p className="text-slate-400 text-xs leading-relaxed">
                ابدأ مع Qedar Tech — تجربة مجانية {TRIAL_DAYS} يوم بدون بطاقة ائتمان
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              {/* الاسم الكامل */}
              <div>
                <label className="block text-slate-400 text-xs font-semibold mb-1.5 mr-1">الاسم الكامل</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="اسمك"
                    disabled={loading}
                    className="w-full bg-slate-950/80 border border-white/[0.06] focus:border-cyan-500 rounded-xl px-4 py-3 pr-10 text-white placeholder-slate-600 focus:outline-none text-sm transition-all focus:ring-1 focus:ring-cyan-500/30"
                  />
                  <svg className="w-4 h-4 text-slate-600 absolute right-3.5 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              </div>

              {/* البريد الإلكتروني */}
              <div>
                <label className="block text-slate-400 text-xs font-semibold mb-1.5 mr-1">البريد الإلكتروني</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    disabled={loading}
                    dir="ltr"
                    className="w-full bg-slate-950/80 border border-white/[0.06] focus:border-cyan-500 rounded-xl px-4 py-3 pl-10 text-white placeholder-slate-600 focus:outline-none text-sm transition-all text-right focus:ring-1 focus:ring-cyan-500/30"
                  />
                  <svg className="w-4 h-4 text-slate-600 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>

              {/* الدولة / المنطقة */}
              <div>
                <label className="block text-slate-400 text-xs font-semibold mb-1.5 mr-1">الدولة / المنطقة</label>
                <div className="relative">
                  <select
                    value={selectedCountry.code}
                    onChange={(e) => {
                      const country = SUPPORTED_COUNTRIES.find(c => c.code === e.target.value);
                      if (country) setSelectedCountry(country);
                    }}
                    disabled={loading}
                    className="w-full bg-slate-950/80 border border-white/[0.06] focus:border-cyan-500 rounded-xl px-4 py-3 text-white focus:outline-none text-sm transition-all appearance-none cursor-pointer focus:ring-1 focus:ring-cyan-500/30"
                  >
                    {SUPPORTED_COUNTRIES.map(c => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.name} ({c.currency})
                      </option>
                    ))}
                  </select>
                  <svg className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>

              {/* رقم الجوال */}
              <div>
                <label className="block text-slate-400 text-xs font-semibold mb-1.5 mr-1">رقم الجوال</label>
                <div className="flex gap-2">
                  <div className="flex items-center bg-slate-950/80 border border-white/[0.06] rounded-xl px-3 text-slate-400 text-xs font-mono shrink-0 gap-1.5">
                    <span>{selectedCountry.flag}</span>
                    <span dir="ltr">{selectedCountry.dialCode}</span>
                  </div>
                  <div className="relative flex-1">
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, ""))}
                      placeholder="5XXXXXXXX"
                      disabled={loading}
                      dir="ltr"
                      className="w-full bg-slate-950/80 border border-white/[0.06] focus:border-cyan-500 rounded-xl px-4 py-3 pl-10 text-white placeholder-slate-600 focus:outline-none text-sm transition-all focus:ring-1 focus:ring-cyan-500/30"
                    />
                    <svg className="w-4 h-4 text-slate-600 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* اسم المتجر / الشركة */}
              <div>
                <label className="block text-slate-400 text-xs font-semibold mb-1.5 mr-1">اسم المتجر أو الشركة <span className="text-rose-400">*</span></label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="اسم متجرك أو شركتك"
                    disabled={loading}
                    className="w-full bg-slate-950/80 border border-white/[0.06] focus:border-cyan-500 rounded-xl px-4 py-3 pr-10 text-white placeholder-slate-600 focus:outline-none text-sm transition-all focus:ring-1 focus:ring-cyan-500/30"
                  />
                  <svg className="w-4 h-4 text-slate-600 absolute right-3.5 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
              </div>

              {/* الرابط المخصص */}
              <div>
                <label className="block text-slate-400 text-xs font-semibold mb-1.5 mr-1">رابط دخول المتجر <span className="text-rose-400">*</span></label>
                <div className="flex shadow-sm rounded-xl" dir="ltr">
                  <span className="inline-flex items-center px-4 rounded-l-xl border border-r-0 border-white/[0.06] bg-slate-900 text-slate-500 text-sm font-semibold select-none">
                    .qedar.tech
                  </span>
                  <input
                    type="text"
                    required
                    value={storeDomain}
                    onChange={(e) => setStoreDomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    placeholder="mystore"
                    disabled={loading}
                    className="flex-1 block w-full rounded-none rounded-r-xl border border-white/[0.06] bg-slate-950/80 px-4 py-3 outline-none font-mono text-sm text-white placeholder-slate-600 focus:ring-1 focus:ring-cyan-500/30 transition-all"
                  />
                </div>
              </div>

              {/* كلمة المرور */}
              <div>
                <label className="block text-slate-400 text-xs font-semibold mb-1.5 mr-1">كلمة المرور</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="٨ أحرف على الأقل"
                    disabled={loading}
                    className="w-full bg-slate-950/80 border border-white/[0.06] focus:border-cyan-500 rounded-xl px-4 py-3 pr-10 text-white placeholder-slate-600 focus:outline-none text-sm transition-all focus:ring-1 focus:ring-cyan-500/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {showPassword ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                  <svg className="w-4 h-4 text-slate-600 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
              </div>

              {/* رسائل الخطأ والنجاح */}
              {error && (
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 flex items-start gap-2">
                  <svg className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <p className="text-rose-400 text-xs leading-relaxed">{error}</p>
                </div>
              )}

              {success && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 flex items-start gap-2">
                  <svg className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-emerald-400 text-xs leading-relaxed">{success}</p>
                </div>
              )}

              {/* زر إنشاء الحساب */}
              <button
                type="submit"
                disabled={loading || !fullName.trim() || !email.trim() || !phone.trim() || !storeName.trim() || !storeDomain.trim() || !password.trim()}
                className="w-full py-3.5 bg-gradient-to-r from-cyan-500 via-cyan-600 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-xl transition-all shadow-lg hover:shadow-cyan-500/25 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                    إنشاء حساب
                  </>
                )}
              </button>
            </form>

            {/* ملاحظة أسفل الزر */}
            <p className="text-center text-[10px] text-slate-600 mt-4 leading-relaxed">
              بإنشاء حسابك أنت توافق على شروط الاستخدام وسياسة الخصوصية.
              <br />
              تجربة مجانية {TRIAL_DAYS} يوم كاملة — لا حاجة لبطاقة ائتمان.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
