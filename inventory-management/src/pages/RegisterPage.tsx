import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerTrialAccount } from "../services/registrationService";
import { SUPPORTED_COUNTRIES, TRIAL_DAYS } from "../config/trialConfig";
import { UserIcon, EnvelopeIcon, BuildingStorefrontIcon, PhoneIcon, GlobeAltIcon, ShieldCheckIcon, EyeIcon, EyeSlashIcon, CheckCircleIcon, ArrowRightIcon, ArrowLeftIcon } from "@heroicons/react/24/outline";

export default function RegisterPage() {
  const navigate = useNavigate();
  
  // State for form data
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [storeName, setStoreName] = useState("");
  const [storeDomain, setStoreDomain] = useState("");
  const [selectedCountry, setSelectedCountry] = useState(SUPPORTED_COUNTRIES[0]);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  // State for UI control
  const [currentStep, setCurrentStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  
  // Step animations
  const [slideDirection, setSlideDirection] = useState<"left" | "right">("right");
  
  // Password strength calculation
  const getPasswordStrength = () => {
    let score = 0;
    if (!password) return { score: 0, text: "ضعيفة جداً", className: "strength-weak w-0" };
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    
    if (score <= 1) return { score, text: "ضعيفة", className: "strength-weak" };
    if (score === 2) return { score, text: "مقبولة", className: "strength-fair" };
    if (score === 3) return { score, text: "جيدة", className: "strength-good" };
    return { score, text: "قوية جداً", className: "strength-strong" };
  };
  
  const strength = getPasswordStrength();

  const handleNextStep = () => {
    setError("");
    if (currentStep === 1) {
      if (!fullName.trim() || !email.trim()) {
        setError("يرجى إدخال الاسم والبريد الإلكتروني");
        return;
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        setError("البريد الإلكتروني غير صالح");
        return;
      }
    } else if (currentStep === 2) {
      if (!storeName.trim() || !storeDomain.trim() || !phone.trim()) {
        setError("يرجى إدخال اسم المتجر ورابط الموقع ورقم الجوال");
        return;
      }
      const domainRegex = /^[a-z0-9-]+$/;
      if (!domainRegex.test(storeDomain.trim())) {
        setError("رابط الموقع يجب أن يحتوي على حروف إنجليزية صغيرة وأرقام فقط (بدون مسافات)");
        return;
      }
    }
    
    setSlideDirection("right");
    setCurrentStep((prev) => Math.min(prev + 1, 3));
  };

  const handlePrevStep = () => {
    setError("");
    setSlideDirection("left");
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep !== 3) return;
    
    setError("");
    
    if (password.length < 8) {
      setError("كلمة المرور يجب أن تكون 8 أحرف على الأقل");
      return;
    }
    if (password !== confirmPassword) {
      setError("كلمتا المرور غير متطابقتين");
      return;
    }
    
    setLoading(true);
    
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
      // إجبار الدخول التلقائي كمسؤول (id: user-1)
      const expiry = Date.now() + 8 * 60 * 60 * 1000;
      sessionStorage.setItem("inventory-auth", "true");
      sessionStorage.setItem("inventory-user-id", "user-1");
      sessionStorage.setItem("inventory-session-expiry", expiry.toString());

      setSuccess(true);
      setTimeout(() => {
        navigate("/");
        window.location.reload();
      }, 2500);
    } else {
      setError(result.error || "حدث خطأ أثناء التسجيل");
      setLoading(false);
    }
  };

  // Render successful state
  if (success) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden" dir="rtl">
        <div className="absolute inset-0 grid-pattern opacity-10 pointer-events-none"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-500/20 rounded-full blur-[120px] pointer-events-none mix-blend-screen"></div>
        
        <div className="bg-slate-900/50 backdrop-blur-2xl border border-white/[0.06] rounded-3xl p-10 max-w-md w-full text-center relative z-10">
          <div className="w-24 h-24 bg-emerald-500/20 border border-emerald-500/30 rounded-full mx-auto flex items-center justify-center mb-6 success-icon">
            <svg className="w-12 h-12 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path className="success-check" strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">تم إنشاء حسابك بنجاح!</h2>
          <p className="text-slate-400 mb-8">
            أهلاً بك في Qedar Tech. جاري إعداد متجرك وتحويلك للوحة التحكم...
          </p>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 w-full rounded-full" style={{ animation: "slideInFromLeft 2.5s linear forwards" }}></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col lg:flex-row relative overflow-hidden" dir="rtl">
      {/* Background elements */}
      <div className="absolute inset-0 grid-pattern opacity-10 pointer-events-none z-0"></div>
      
      {/* Back to Home Link - Top Right */}
      <Link to="/" className="absolute top-6 right-6 z-50 flex items-center gap-2 text-slate-400 hover:text-white transition-colors">
        <ArrowRightIcon className="w-5 h-5" />
        <span className="text-sm font-medium">العودة للرئيسية</span>
      </Link>
      
      {/* ---------------- BRAND PANEL (LEFT in LTR, Right visually in RTL) ---------------- */}
      <div className="register-brand-panel lg:w-2/5 relative z-10 flex flex-col justify-between overflow-hidden bg-slate-900 border-l border-white/[0.06] p-8 lg:p-12 min-h-[30vh] lg:min-h-screen order-first">
        {/* Gradients */}
        <div className="absolute top-[-10%] right-[-10%] w-[120%] h-[120%] bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-cyan-900/40 via-slate-900/80 to-slate-950 pointer-events-none"></div>
        <div className="absolute top-1/4 right-1/4 w-64 h-64 bg-cyan-500/20 rounded-full blur-[80px] register-orb-1"></div>
        <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-blue-600/20 rounded-full blur-[100px] register-orb-2"></div>
        <div className="absolute top-1/2 left-1/2 w-48 h-48 bg-indigo-500/20 rounded-full blur-[60px] register-orb-3"></div>

        <div className="relative z-10 flex-1 flex flex-col justify-center">
          {/* Logo */}
          <div className="flex items-center gap-4 mb-8">
            <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-[0_0_20px_rgba(34,211,238,0.2)] ring-1 ring-white/10 transition-all duration-500 hover:shadow-[0_0_30px_rgba(34,211,238,0.4)] flex-shrink-0">
              <img src="/logo.png" alt="Qedar Tech Logo" className="w-full h-full object-cover" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight">Qedar Tech</h1>
              <p className="text-cyan-400 text-sm font-medium">نظام إدارة المخزون الأذكى</p>
            </div>
          </div>

          <div className="hidden lg:block space-y-6 mt-8">
            <h2 className="text-3xl font-bold text-white leading-snug">
              ابدأ إدارة متجرك <br/>بكل احترافية وسهولة
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed mb-8 max-w-sm">
              تجربة مجانية {TRIAL_DAYS} يوماً كاملة المواصفات، بدون الحاجة لبطاقة ائتمان.
            </p>

            <div className="space-y-4">
              {[
                { icon: <GlobeAltIcon className="w-5 h-5" />, title: "سحابي بالكامل", desc: "بياناتك متزامنة ومتاحة من أي مكان" },
                { icon: <ShieldCheckIcon className="w-5 h-5" />, title: "أمان متقدم", desc: "تشفير كامل لبيانات متجرك وعملائك" },
                { icon: <PhoneIcon className="w-5 h-5" />, title: "متوافق مع الجوال", desc: "إدارة ومتابعة حية من هاتفك المحمول" }
              ].map((feature, i) => (
                <div key={i} className="flex items-start gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04] backdrop-blur-sm feature-card-hover transition-all">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center shrink-0">
                    {feature.icon}
                  </div>
                  <div>
                    <h3 className="text-white font-semibold text-sm mb-1">{feature.title}</h3>
                    <p className="text-slate-400 text-xs">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <div className="hidden lg:block text-slate-500 text-xs mt-8 relative z-10">
          © {new Date().getFullYear()} Qedar Tech. جميع الحقوق محفوظة.
        </div>
      </div>

      {/* ---------------- FORM PANEL (RIGHT in LTR, Left visually in RTL) ---------------- */}
      <div className="lg:w-3/5 flex flex-col justify-center relative z-20 min-h-[70vh] lg:min-h-screen bg-slate-950 p-6 lg:p-16 xl:p-24">
        
        <div className="w-full max-w-md mx-auto">
          {/* Mobile Only Header */}
          <div className="lg:hidden text-center mb-8">
            <h2 className="text-2xl font-bold text-white mb-2">إنشاء حساب جديد</h2>
            <p className="text-slate-400 text-sm">
              تجربة مجانية {TRIAL_DAYS} يوم — لا بطاقة ائتمان مطلوبة
            </p>
          </div>

          {/* Stepper Header */}
          <div className="mb-10 relative">
            <div className="flex justify-between relative z-10">
              {[1, 2, 3].map((step) => (
                <div key={step} className="flex flex-col items-center gap-2">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                    currentStep > step 
                      ? "bg-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.3)]" 
                      : currentStep === step
                        ? "bg-cyan-500 text-white step-active-glow"
                        : "bg-slate-800 text-slate-400 border border-slate-700"
                  }`}>
                    {currentStep > step ? <CheckCircleIcon className="w-6 h-6" /> : step}
                  </div>
                  <span className={`text-[10px] sm:text-xs font-medium transition-colors ${
                    currentStep >= step ? "text-slate-200" : "text-slate-500"
                  }`}>
                    {step === 1 ? "البيانات" : step === 2 ? "المتجر" : "الحماية"}
                  </span>
                </div>
              ))}
            </div>
            
            {/* Progress line connecting steps */}
            <div className="absolute top-5 left-4 right-4 h-[2px] bg-slate-800 -z-0 translate-y-[-50%]">
              <div 
                className="h-full bg-gradient-to-r from-emerald-400 to-cyan-500 transition-all duration-500"
                style={{ width: currentStep === 1 ? '0%' : currentStep === 2 ? '50%' : '100%' }}
              ></div>
            </div>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-start gap-3 shake-error">
              <div className="w-5 h-5 rounded-full bg-rose-500/20 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-rose-400 text-xs font-bold">!</span>
              </div>
              <p className="text-rose-400 text-sm">{error}</p>
            </div>
          )}

          {/* Form wrapper with animation */}
          <form onSubmit={handleSubmit} className="relative">
            <div key={currentStep} className={slideDirection === "right" ? "step-slide-in-rtl" : "step-slide-in-ltr"}>
              
              {/* STEP 1: Personal Info */}
              {currentStep === 1 && (
                <div className="space-y-5 field-stagger">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1">البيانات الشخصية</h3>
                    <p className="text-slate-400 text-sm mb-6">أدخل معلوماتك الأساسية للتواصل</p>
                  </div>
                  
                  <div>
                    <label className="block text-slate-400 text-xs font-semibold mb-2">الاسم الكامل <span className="text-rose-400">*</span></label>
                    <div className="relative">
                      <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                        <UserIcon className="h-5 w-5 text-slate-500" />
                      </div>
                      <input 
                        type="text" 
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full bg-slate-900/80 border border-white/[0.06] rounded-xl py-3.5 pr-12 pl-4 text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 input-glow transition-all"
                        placeholder="أدخل اسمك كاملاً"
                        required
                        autoFocus
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 text-xs font-semibold mb-2">البريد الإلكتروني <span className="text-rose-400">*</span></label>
                    <div className="relative">
                      <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                        <EnvelopeIcon className="h-5 w-5 text-slate-500" />
                      </div>
                      <input 
                        type="email" 
                        dir="ltr"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-slate-900/80 border border-white/[0.06] rounded-xl py-3.5 pr-12 pl-4 text-white text-right placeholder-slate-600 focus:outline-none focus:border-cyan-500 input-glow transition-all"
                        placeholder="you@example.com"
                        required
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Store Info */}
              {currentStep === 2 && (
                <div className="space-y-5 field-stagger">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1">بيانات المتجر</h3>
                    <p className="text-slate-400 text-sm mb-6">أخبرنا عن عملك ونشاطك التجاري</p>
                  </div>
                  
                  <div>
                    <label className="block text-slate-400 text-xs font-semibold mb-2">اسم المتجر أو الشركة <span className="text-rose-400">*</span></label>
                    <div className="relative">
                      <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                        <BuildingStorefrontIcon className="h-5 w-5 text-slate-500" />
                      </div>
                      <input 
                        type="text" 
                        value={storeName}
                        onChange={(e) => setStoreName(e.target.value)}
                        className="w-full bg-slate-900/80 border border-white/[0.06] rounded-xl py-3.5 pr-12 pl-4 text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 input-glow transition-all"
                        placeholder="الاسم التجاري"
                        required
                        autoFocus
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 text-xs font-semibold mb-2">رابط الموقع (Subdomain) <span className="text-rose-400">*</span></label>
                    <div className="flex bg-slate-900/80 border border-white/[0.06] rounded-xl overflow-hidden focus-within:border-cyan-500 focus-within:ring-1 focus-within:ring-cyan-500/30 transition-all">
                      <div className="px-4 py-3.5 bg-slate-800/80 border-l border-white/[0.06] text-slate-400 text-sm flex items-center shrink-0" dir="ltr">
                        .qedar.tech
                      </div>
                      <input 
                        type="text" 
                        dir="ltr"
                        value={storeDomain}
                        onChange={(e) => setStoreDomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                        className="w-full bg-transparent py-3.5 px-4 text-white placeholder-slate-600 focus:outline-none text-right"
                        placeholder="mystore"
                        required
                      />
                      <div className="px-4 py-3.5 flex items-center pointer-events-none">
                        <GlobeAltIcon className="h-5 w-5 text-slate-500" />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 text-xs font-semibold mb-2">الدولة / المنطقة <span className="text-rose-400">*</span></label>
                    <div className="relative">
                      <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                        <GlobeAltIcon className="h-5 w-5 text-slate-500" />
                      </div>
                      <select 
                        value={selectedCountry.code}
                        onChange={(e) => {
                          const country = SUPPORTED_COUNTRIES.find(c => c.code === e.target.value);
                          if (country) setSelectedCountry(country);
                        }}
                        className="w-full bg-slate-900/80 border border-white/[0.06] rounded-xl py-3.5 pr-12 pl-4 text-white appearance-none focus:outline-none focus:border-cyan-500 input-glow transition-all"
                      >
                        {SUPPORTED_COUNTRIES.map(c => (
                          <option key={c.code} value={c.code} className="bg-slate-900 text-white">
                            {c.name} ({c.currency}) {c.flag}
                          </option>
                        ))}
                      </select>
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 text-xs font-semibold mb-2">رقم الجوال <span className="text-rose-400">*</span></label>
                    <div className="flex gap-2">
                      <div className="bg-slate-900/80 border border-white/[0.06] rounded-xl px-4 py-3.5 flex items-center justify-center gap-2 shrink-0">
                        <span>{selectedCountry.flag}</span>
                        <span className="text-slate-300 font-mono text-sm" dir="ltr">{selectedCountry.dialCode}</span>
                      </div>
                      <div className="relative flex-1">
                        <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                          <PhoneIcon className="h-5 w-5 text-slate-500" />
                        </div>
                        <input 
                          type="tel" 
                          dir="ltr"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, ""))}
                          className="w-full bg-slate-900/80 border border-white/[0.06] rounded-xl py-3.5 pr-12 pl-4 text-white text-right placeholder-slate-600 focus:outline-none focus:border-cyan-500 input-glow transition-all"
                          placeholder="5XXXXXXXX"
                          required
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Security */}
              {currentStep === 3 && (
                <div className="space-y-5 field-stagger">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1">حماية الحساب</h3>
                    <p className="text-slate-400 text-sm mb-6">قم بتعيين كلمة مرور قوية لحسابك</p>
                  </div>
                  
                  <div>
                    <label className="block text-slate-400 text-xs font-semibold mb-2">كلمة المرور <span className="text-rose-400">*</span></label>
                    <div className="relative">
                      <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                        <ShieldCheckIcon className="h-5 w-5 text-slate-500" />
                      </div>
                      <input 
                        type={showPassword ? "text" : "password"} 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-slate-900/80 border border-white/[0.06] rounded-xl py-3.5 pr-12 pl-12 text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 input-glow transition-all"
                        placeholder="8 أحرف على الأقل"
                        required
                        autoFocus
                      />
                      <button 
                        type="button" 
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-500 hover:text-white transition-colors"
                      >
                        {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                      </button>
                    </div>
                    
                    {/* Password Strength Meter */}
                    {password && (
                      <div className="mt-3">
                        <div className="flex justify-between items-center mb-1.5">
                          <span className="text-[10px] text-slate-500">قوة كلمة المرور</span>
                          <span className={`text-[10px] font-bold ${
                            strength.score <= 1 ? "text-rose-400" :
                            strength.score === 2 ? "text-orange-400" :
                            strength.score === 3 ? "text-yellow-400" : "text-emerald-400"
                          }`}>{strength.text}</span>
                        </div>
                        <div className="strength-meter-track">
                          <div className={`strength-meter-fill ${strength.className}`}></div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-slate-400 text-xs font-semibold mb-2">تأكيد كلمة المرور <span className="text-rose-400">*</span></label>
                    <div className="relative">
                      <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                        <ShieldCheckIcon className="h-5 w-5 text-slate-500" />
                      </div>
                      <input 
                        type={showConfirmPassword ? "text" : "password"} 
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className={`w-full bg-slate-900/80 border rounded-xl py-3.5 pr-12 pl-12 text-white placeholder-slate-600 focus:outline-none transition-all ${
                          confirmPassword && password !== confirmPassword 
                            ? 'border-rose-500 focus:border-rose-500 focus:ring-1 focus:ring-rose-500/30' 
                            : confirmPassword && password === confirmPassword
                              ? 'border-emerald-500 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30'
                              : 'border-white/[0.06] focus:border-cyan-500 input-glow'
                        }`}
                        placeholder="أعد إدخال كلمة المرور"
                        required
                      />
                      <button 
                        type="button" 
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-500 hover:text-white transition-colors"
                      >
                        {showConfirmPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Navigation Buttons */}
            <div className="mt-10 flex gap-3">
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  disabled={loading}
                  className="px-6 py-3.5 rounded-xl border border-white/[0.06] text-white font-medium hover:bg-white/[0.04] transition-colors flex items-center gap-2 shrink-0"
                >
                  <ArrowRightIcon className="w-5 h-5" />
                  السابق
                </button>
              )}
              
              {currentStep < 3 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold hover:shadow-[0_0_20px_rgba(6,182,212,0.3)] transition-all flex items-center justify-center gap-2"
                >
                  التالي
                  <ArrowLeftIcon className="w-5 h-5" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading || !password || password !== confirmPassword}
                  className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-bold hover:shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      إنشاء حسابي الآن
                      <CheckCircleIcon className="w-5 h-5" />
                    </>
                  )}
                </button>
              )}
            </div>
          </form>

          {/* Footer Link */}
          <div className="mt-8 text-center">
            <p className="text-slate-400 text-sm">
              لديك حساب بالفعل؟{" "}
              <Link to="/" className="text-cyan-400 font-semibold hover:text-cyan-300 transition-colors">
                تسجيل الدخول
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
