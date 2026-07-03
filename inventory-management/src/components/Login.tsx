import { useState, useEffect, useRef } from "react";
import { useApp } from "../context/AppContext";
import "../styles/login.css";

interface LoginProps {
  onLogin: (username: string, password: string) => boolean | Promise<boolean>;
  onDisconnect?: () => void;
}

const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${5 + Math.random() * 90}%`,
  top: `${5 + Math.random() * 90}%`,
  duration: `${9 + Math.random() * 10}s`,
  delay: `${Math.random() * -14}s`,
  size: `${2 + Math.random() * 3}px`,
  color: i % 3 === 0
    ? 'rgba(6,182,212,0.65)'
    : i % 3 === 1
    ? 'rgba(99,102,241,0.65)'
    : 'rgba(139,92,246,0.55)',
}));

export default function Login({ onLogin, onDisconnect }: LoginProps) {
  const { state } = useApp();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorKey, setErrorKey] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 700);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const success = await onLogin(username, password);
      if (!success) {
        setError("اسم المستخدم أو كلمة السر غير صحيحة");
        setErrorKey(k => k + 1);
        setPassword("");
      }
    } catch (err) {
      console.error(err);
      setError("حدث خطأ أثناء تسجيل الدخول");
      setErrorKey(k => k + 1);
    } finally {
      setLoading(false);
    }
  };

  const storeName = state.settings.storeName || "نظام إدارة المخزون";
  const logoSrc   = state.settings.logo || "/logo.png";

  return (
    <div
      className="min-h-screen relative flex items-center justify-center overflow-hidden"
      style={{ background: "radial-gradient(ellipse 130% 110% at 60% 0%, #091628 0%, #020617 55%, #000d1a 100%)" }}
      dir="rtl"
    >
      {/* ── Gradient Orbs ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="login-orb-1 absolute rounded-full" style={{ width:"650px", height:"650px", top:"-18%", right:"-12%", background:"radial-gradient(circle, rgba(6,182,212,0.16) 0%, transparent 70%)", filter:"blur(50px)" }} />
        <div className="login-orb-2 absolute rounded-full" style={{ width:"700px", height:"700px", bottom:"-22%", left:"-18%", background:"radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)", filter:"blur(65px)" }} />
        <div className="login-orb-3 absolute rounded-full" style={{ width:"380px", height:"380px", top:"35%", left:"38%", background:"radial-gradient(circle, rgba(139,92,246,0.11) 0%, transparent 70%)", filter:"blur(45px)" }} />
        <div className="login-orb-4 absolute rounded-full" style={{ width:"300px", height:"300px", top:"15%", left:"10%", background:"radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)", filter:"blur(50px)" }} />
      </div>

      {/* ── Grid ── */}
      <div className="login-grid absolute inset-0 pointer-events-none" />
      <div className="login-noise absolute inset-0 pointer-events-none opacity-40" />

      {/* ── Particles ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {PARTICLES.map(p => (
          <div key={p.id} className="login-particle absolute rounded-full"
            style={{ left:p.left, top:p.top, width:p.size, height:p.size, background:p.color,
              animationDuration:p.duration, animationDelay:p.delay,
              boxShadow:`0 0 ${parseInt(p.size)*2}px ${p.color}` }} />
        ))}
      </div>

      <div className="login-scanline" />

      {/* ═══════ MAIN LAYOUT — split left panel + form ═══════ */}
      <div className="login-card relative z-10 w-full max-w-4xl mx-4 xl:mx-auto">
        <div className="flex flex-col lg:flex-row rounded-3xl overflow-hidden"
          style={{ boxShadow: "0 40px 80px -20px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.04)" }}>

          {/* ═══════ LEFT BRAND PANEL ═══════ */}
          <div className="relative lg:w-2/5 flex flex-col justify-between p-8 lg:p-10 overflow-hidden min-h-[180px] lg:min-h-[560px]"
            style={{ background: "linear-gradient(155deg, rgba(6,182,212,0.1) 0%, rgba(15,23,42,0.95) 40%, rgba(99,102,241,0.08) 100%)", borderRight: "1px solid rgba(255,255,255,0.05)" }}>

            {/* Brand panel orb */}
            <div className="absolute -top-8 -left-8 w-48 h-48 rounded-full pointer-events-none"
              style={{ background: "radial-gradient(circle, rgba(6,182,212,0.2) 0%, transparent 70%)", filter: "blur(30px)" }} />
            <div className="absolute bottom-0 right-0 w-56 h-56 rounded-full pointer-events-none"
              style={{ background: "radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)", filter: "blur(35px)" }} />

            {/* Logo + Name — left aligned */}
            <div className="relative z-10">
              <div className="login-logo-wrapper flex items-center gap-4 mb-8">
                {/* Logo Box */}
                <div className="login-logo-ring relative w-16 h-14 rounded-2xl flex items-center justify-center overflow-hidden shrink-0"
                  style={{ background: "linear-gradient(145deg, rgba(6,182,212,0.15) 0%, rgba(99,102,241,0.15) 100%)", border: "1px solid rgba(6,182,212,0.3)", boxShadow: "0 8px 24px -6px rgba(6,182,212,0.35), inset 0 1px 0 rgba(255,255,255,0.08)" }}>
                  <img src={logoSrc} alt={storeName} className="w-full h-full object-contain p-1.5"
                    onError={e => { e.currentTarget.style.display='none'; }} />
                  <div className="absolute inset-0 pointer-events-none"
                    style={{ background: "linear-gradient(135deg, rgba(255,255,255,0.07) 0%, transparent 55%)" }} />
                </div>
                {/* Store name */}
                <div>
                  <h1 className="login-brand-title text-xl lg:text-2xl font-black text-white leading-tight"
                    style={{ fontFamily: "'Cairo', 'Inter', sans-serif", textShadow: "0 0 30px rgba(6,182,212,0.25)" }}>
                    {storeName}
                  </h1>
                  <p className="login-brand-sub text-xs font-semibold mt-0.5"
                    style={{ color: "rgba(6,182,212,0.75)", letterSpacing:"0.06em" }}>
                    نظام إدارة المخزون
                  </p>
                </div>
              </div>

              {/* Features list — desktop only */}
              <div className="hidden lg:block space-y-4 mt-6">
                {[
                  { icon: "📦", title: "إدارة المخزون", desc: "تتبع آني لكل مخزونك وتنبيهات النفاد" },
                  { icon: "💰", title: "المبيعات والفواتير", desc: "نقطة بيع سريعة مع فواتير احترافية" },
                  { icon: "📊", title: "تقارير ذكية", desc: "رؤى فورية عن أداء عملك التجاري" },
                ].map((f, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-2xl transition-all"
                    style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}>
                    <span className="text-xl shrink-0">{f.icon}</span>
                    <div>
                      <p className="text-white text-sm font-bold">{f.title}</p>
                      <p className="text-xs mt-0.5" style={{ color: "rgba(148,163,184,0.7)" }}>{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom trust badges — desktop */}
            <div className="hidden lg:flex items-center gap-4 mt-8 relative z-10">
              {[
                { icon: "🔒", label: "تشفير SSL" },
                { icon: "☁️", label: "سحابي آمن" },
                { icon: "⚡", label: "متاح 24/7" },
              ].map((b, i) => (
                <div key={i} className="login-badge flex items-center gap-1.5">
                  <span className="text-xs">{b.icon}</span>
                  <span className="text-xs" style={{ color: "rgba(100,116,139,0.9)" }}>{b.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ═══════ RIGHT FORM PANEL ═══════ */}
          <div className="login-glass-card lg:w-3/5 flex flex-col justify-center p-8 lg:p-12 relative"
            style={{ background: "rgba(8,15,28,0.88)", backdropFilter:"blur(24px) saturate(160%)", WebkitBackdropFilter:"blur(24px) saturate(160%)" }}>

            {/* Top accent */}
            <div className="login-card-accent" />

            {/* Header */}
            <div className="mb-8">
              <h2 className="text-2xl font-black text-white mb-2"
                style={{ fontFamily: "'Cairo', sans-serif" }}>
                مرحباً بعودتك 👋
              </h2>
              <p className="text-sm" style={{ color: "rgba(100,116,139,0.9)" }}>
                أدخل بيانات الدخول للوصول إلى لوحة التحكم
              </p>
            </div>

            {/* Error */}
            {error && (
              <div key={errorKey} className="login-error mb-6 p-4 rounded-2xl flex items-start gap-3"
                style={{ background:"rgba(244,63,94,0.08)", border:"1px solid rgba(244,63,94,0.22)" }}>
                <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                  style={{ background:"rgba(244,63,94,0.18)" }}>
                  <svg className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor" style={{ color:"#fb7185" }}>
                    <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold" style={{ color:"#fb7185" }}>{error}</p>
                  <p className="text-xs mt-1" style={{ color:"rgba(148,163,184,0.6)" }}>
                    تلميح: الحساب هو admin وكلمة السر التي سجلت بها
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Username */}
              <div className="login-field-1 login-label-wrapper">
                <label className="login-label block text-xs font-bold mb-2 transition-colors"
                  style={{ color:"rgba(148,163,184,0.75)", letterSpacing:"0.05em" }}>
                  اسم المستخدم
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color:"rgba(100,116,139,0.7)" }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                    </svg>
                  </div>
                  <input
                    ref={inputRef}
                    type="text"
                    value={username}
                    disabled={loading}
                    onChange={e => { setUsername(e.target.value); setError(""); }}
                    className="login-input w-full rounded-2xl py-3.5 pr-12 pl-4 text-sm font-medium"
                    placeholder="أدخل اسم المستخدم"
                    dir="rtl"
                    autoComplete="username"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="login-field-2 login-label-wrapper">
                <label className="login-label block text-xs font-bold mb-2 transition-colors"
                  style={{ color:"rgba(148,163,184,0.75)", letterSpacing:"0.05em" }}>
                  كلمة السر
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color:"rgba(100,116,139,0.7)" }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                    </svg>
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    disabled={loading}
                    onChange={e => { setPassword(e.target.value); setError(""); }}
                    className="login-input w-full rounded-2xl py-3.5 pr-12 pl-12 text-sm font-medium"
                    placeholder="أدخل كلمة السر"
                    dir="rtl"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => setShowPassword(s => !s)}
                    className="absolute inset-y-0 left-0 pl-4 flex items-center transition-colors disabled:opacity-50"
                    style={{ color:"rgba(100,116,139,0.7)" }}
                    onMouseEnter={e => (e.currentTarget.style.color = "rgba(148,163,184,1)")}
                    onMouseLeave={e => (e.currentTarget.style.color = "rgba(100,116,139,0.7)")}
                  >
                    {showPassword ? (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                      </svg>
                    ) : (
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <div className="login-field-3 pt-1">
                <button
                  type="submit"
                  disabled={loading || !username || !password}
                  className="login-btn-primary relative w-full py-4 rounded-2xl text-white font-bold text-sm tracking-wide overflow-hidden"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {loading ? (
                      <>
                        <svg className="login-spinner w-5 h-5" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                        </svg>
                        <span>جاري التحقق...</span>
                      </>
                    ) : (
                      <>
                        <span>دخول لوحة التحكم</span>
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                        </svg>
                      </>
                    )}
                  </span>
                </button>
              </div>
            </form>

            {/* Disconnect link */}
            {onDisconnect && (
              <div className="login-field-4 mt-6 pt-5 flex items-center justify-center"
                style={{ borderTop:"1px solid rgba(255,255,255,0.05)" }}>
                <button onClick={onDisconnect} className="login-disconnect-btn text-xs flex items-center gap-2 transition-all">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                  </svg>
                  لست صاحب هذا المتجر؟ تسجيل الخروج والعودة
                </button>
              </div>
            )}

            {/* Footer */}
            <p className="text-center text-xs mt-6" style={{ color:"rgba(51,65,85,0.9)" }}>
              © {new Date().getFullYear()} Qedar Tech — جميع الحقوق محفوظة
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
