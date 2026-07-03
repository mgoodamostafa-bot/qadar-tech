import { useState, useEffect, useRef, useCallback } from "react";
import { doc, getDoc, collection, getDocs, onSnapshot } from "firebase/firestore";
import { centralDb } from "../firebase";

const defaultPlans = [
  {
    id: "basic",
    name: "الباقة الأساسية",
    description: "للمتاجر الصغيرة والبداية",
    priceMonth: 150,
    priceYear: 1500,
    priceLifetime: 4000,
    features: ["مستخدم واحد", "إدارة المخزون", "نقاط البيع والفواتير", "تقارير أساسية", "دعم فني واتساب"],
    gradient: "from-slate-500 to-slate-600",
    popular: false,
    visible: true,
    status: "active",
  },
  {
    id: "pro",
    name: "الباقة الاحترافية",
    description: "للأعمال المتنامية",
    priceMonth: 300,
    priceYear: 3000,
    priceLifetime: 8000,
    features: ["كل مميزات الأساسية +", "حتى 5 مستخدمين", "تصدير Excel و PDF", "إرسال الفواتير واتساب", "تقارير متقدمة وذكاء أعمال", "نظام ولاء العملاء"],
    gradient: "from-cyan-500 to-blue-600",
    popular: true,
    visible: true,
    status: "active",
  },
  {
    id: "enterprise",
    name: "الباقة المتقدمة",
    description: "للشركات والفروع المتعددة",
    priceMonth: 500,
    priceYear: 5000,
    priceLifetime: 12000,
    features: ["كل مميزات الاحترافية +", "مستخدمين غير محدود", "إدارة فروع متعددة", "متجر إلكتروني مدمج", "API للربط مع أنظمة أخرى", "دعم فني VIP أولوية"],
    gradient: "from-violet-500 to-purple-600",
    popular: false,
    visible: true,
    status: "active",
  }
];

interface LandingPageProps {
  onEnterStore: () => void;
  isActivated: boolean;
}

/* ──────────────── Intersection Observer Hook ──────────────── */
function useScrollReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("landing-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    document.querySelectorAll(".landing-reveal").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}

/* ──────────────── Component ──────────────── */
export default function LandingPage({ onEnterStore, isActivated }: LandingPageProps) {
  const [whatsappLink, setWhatsappLink] = useState("201026040854");
  const [facebookLink, setFacebookLink] = useState("qedar.tech");
  const parallaxRef1 = useRef<HTMLDivElement>(null);
  const parallaxRef2 = useRef<HTMLDivElement>(null);
  const parallaxRef3 = useRef<HTMLDivElement>(null);
  const [plans, setPlans] = useState<any[]>(defaultPlans);
  const [showPricingSection, setShowPricingSection] = useState(true);
  const [billingCycle, setBillingCycle] = useState<"month" | "year">("month");

  // Removed heavy animated counters
  const statsRef = useRef<HTMLDivElement>(null);

  const isOwnerDomain =
    window.location.hostname === "qedar.tech" ||
    window.location.hostname === "www.qedar.tech" ||
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  useScrollReveal();

  useEffect(() => {
    const fetchContactsAndPlans = async () => {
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

      try {
        const querySnapshot = await getDocs(collection(centralDb, "plans"));
        if (!querySnapshot.empty) {
          const loadedPlans = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          const activePlans = loadedPlans.filter((p: any) => p.visible !== false && p.status !== "suspended");
          if (activePlans.length > 0) setPlans(activePlans);
        }
      } catch (err) {
        console.warn("Failed to fetch pricing plans", err);
      }
    };
    fetchContactsAndPlans();

    const landingConfigRef = doc(centralDb, "config", "landing");
    const unsubscribe = onSnapshot(landingConfigRef, (docSnap) => {
      setShowPricingSection(docSnap.exists() ? docSnap.data().showPricingSection !== false : true);
    }, () => {});

    return () => unsubscribe();
  }, []);

  // Mouse tracking for parallax
  const handleMouseMove = useCallback((e: MouseEvent) => {
    requestAnimationFrame(() => {
      const x = e.clientX / window.innerWidth;
      const y = e.clientY / window.innerHeight;
      if (parallaxRef1.current) parallaxRef1.current.style.transform = `translate(${x * -25}px, ${y * -18}px)`;
      if (parallaxRef2.current) parallaxRef2.current.style.transform = `translate(${x * 18}px, ${y * 12}px)`;
      if (parallaxRef3.current) parallaxRef3.current.style.transform = `translate(${x * 12}px, ${y * -12}px)`;
    });
  }, []);

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [handleMouseMove]);


  const getFormattedWhatsappLink = (link: string) => {
    if (!link) return "";
    if (link.startsWith("http")) return link;
    return `https://wa.me/${link.replace(/[^0-9]/g, "")}`;
  };

  const getFormattedFacebookLink = (link: string) => {
    if (!link) return "";
    if (link.startsWith("http")) return link;
    return `https://facebook.com/${link}`;
  };

  /* ═══════════════ Data ═══════════════ */
  const features = [
    {
      icon: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
      ),
      title: "فواتير احترافية",
      desc: "أنشئ فواتير مبيعات ومشتريات وطباعتها بضغطة واحدة مع دعم الباركود.",
      color: "cyan",
    },
    {
      icon: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
        </svg>
      ),
      title: "سحابي بالكامل",
      desc: "بياناتك مشفرة على Google Cloud، خاصة بمتجرك فقط. ادخل من أي جهاز.",
      color: "blue",
    },
    {
      icon: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
      title: "تقارير وإحصائيات",
      desc: "تحليلات مالية دقيقة لأرباحك ومصروفاتك وديون العملاء والموردين.",
      color: "emerald",
    },
    {
      icon: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
      title: "صلاحيات الموظفين",
      desc: "وزّع الأدوار: كاشير، مدير، محاسب. مع سجل عمليات مفصّل.",
      color: "violet",
    },
    {
      icon: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
      title: "إدارة المخزون",
      desc: "تتبع المنتجات وحركة المخزون مع تنبيهات تلقائية عند النفاذ.",
      color: "amber",
    },
    {
      icon: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
      ),
      title: "متوافق مع الجوال",
      desc: "واجهة متجاوبة تعمل بكفاءة على الهاتف والتابلت وشاشات الكمبيوتر.",
      color: "rose",
    },
  ];

  const colorMap: Record<string, { bg: string; text: string; glow: string; border: string }> = {
    cyan:    { bg: "bg-cyan-500/10",    text: "text-cyan-400",    glow: "shadow-cyan-500/20",    border: "border-cyan-500/20" },
    blue:    { bg: "bg-blue-500/10",    text: "text-blue-400",    glow: "shadow-blue-500/20",    border: "border-blue-500/20" },
    emerald: { bg: "bg-emerald-500/10", text: "text-emerald-400", glow: "shadow-emerald-500/20", border: "border-emerald-500/20" },
    violet:  { bg: "bg-violet-500/10",  text: "text-violet-400",  glow: "shadow-violet-500/20",  border: "border-violet-500/20" },
    amber:   { bg: "bg-amber-500/10",   text: "text-amber-400",   glow: "shadow-amber-500/20",   border: "border-amber-500/20" },
    rose:    { bg: "bg-rose-500/10",    text: "text-rose-400",    glow: "shadow-rose-500/20",    border: "border-rose-500/20" },
  };

  const steps = [
    { num: "01", title: "أنشئ حسابك", desc: "سجّل حساباً جديداً مجاناً في أقل من دقيقة. بدون بطاقة ائتمان أو التزامات.", icon: "🚀" },
    { num: "02", title: "جهّز متجرك", desc: "أضف بيانات متجرك ومنتجاتك. قاعدة بياناتك المستقلة جاهزة فوراً على السحابة.", icon: "⚙️" },
    { num: "03", title: "ابدأ البيع", desc: "ابدأ إدارة مبيعاتك ومخزونك ومصروفاتك فوراً من أي جهاز ومن أي مكان.", icon: "💰" },
  ];

  return (
    <div className="min-h-screen bg-[#020617] text-white font-sans overflow-x-hidden" dir="rtl">

      {/* ═══════════════ BACKGROUND EFFECTS ═══════════════ */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-[#020617]">
        {/* Simple top gradient */}
        <div className="absolute top-0 inset-x-0 h-[50vh] bg-gradient-to-b from-slate-900/40 to-transparent" />
      </div>

      {/* ═══════════════ HEADER ═══════════════ */}
      <header className="relative z-30 w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-5 border-b border-white/[0.04]">

            {/* Logo + Name */}
            <div className="flex items-center gap-3.5 group cursor-default" dir="ltr">
              <div className="relative">
                <div className="w-12 h-12 rounded-2xl overflow-hidden shadow-lg shadow-cyan-500/20 ring-1 ring-white/10 group-hover:shadow-cyan-500/40 transition-all duration-500 group-hover:ring-white/20">
                  <img src="/logo.png" alt="Qedar Tech Logo" className="w-full h-full object-cover" />
                </div>
                <div className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-[#020617] shadow-[0_0_12px_rgba(52,211,153,0.8)] animate-pulse" />
              </div>
              <div className="flex flex-col justify-between h-12 py-0.5">
                <span className="text-[26px] font-black tracking-tight leading-none bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-slate-300 drop-shadow-sm">
                  Qedar Tech
                </span>
                <span className="text-[10px] text-cyan-400/80 font-bold tracking-[0.3em] uppercase leading-none">
                  Smart Inventory
                </span>
              </div>
            </div>

            {/* Header Actions */}
            <div className="flex items-center gap-3">
              {isOwnerDomain && (
                <button
                  onDoubleClick={() => window.location.href = '/owner-dashboard'}
                  className="w-10 h-10 opacity-0 cursor-default"
                  title=" "
                />
              )}
              {isActivated ? (
                <button
                  onClick={onEnterStore}
                  className="px-6 py-2.5 bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] hover:border-white/[0.15] text-sm font-semibold text-white rounded-xl transition-all duration-300 backdrop-blur-sm"
                >
                  دخول المتجر
                </button>
              ) : (
                <a
                  href="/register"
                  className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-sm font-bold text-white rounded-xl transition-all duration-300 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/30"
                >
                  ابدأ مجاناً
                </a>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ═══════════════ HERO SECTION ═══════════════ */}
      <section className="relative z-10 pt-10 sm:pt-16 pb-16 sm:pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">

            {/* Right: Hero Text */}
            <div className="lg:col-span-6 space-y-8 text-right">
              {/* Badge */}
              <div className="landing-reveal landing-reveal-up inline-flex items-center gap-2.5 px-5 py-2.5 bg-cyan-500/[0.06] border border-cyan-500/15 rounded-full backdrop-blur-sm">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-60"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.6)]"></span>
                </span>
                <span className="text-xs font-semibold text-cyan-300/90 tracking-wide">نظام إدارة المتاجر السحابي #1</span>
              </div>

              {/* Headline */}
              <h1 className="landing-reveal landing-reveal-up landing-delay-1">
                <span className="block text-4xl sm:text-5xl lg:text-[3.75rem] font-black leading-[1.1] tracking-tight">
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-slate-300">
                    أدر تجــارتك
                  </span>
                </span>
                <span className="block text-4xl sm:text-5xl lg:text-[3.75rem] font-black leading-[1.1] tracking-tight mt-2">
                  <span className="landing-gradient-text">
                    بذكاء وسهولة
                  </span>
                </span>
              </h1>

              {/* Subheadline */}
              <p className="landing-reveal landing-reveal-up landing-delay-2 text-base sm:text-lg text-slate-400 leading-[1.8] max-w-xl">
                تجاوز الفوضى الحسابية ودفاتر الديون المفقودة. تتبع مبيعاتك، مخازنك، ومصروفاتك لحظة بلحظة مع نظام <strong className="text-white font-semibold">Qedar Tech</strong> السحابي.
              </p>

              {/* CTA Buttons */}
              <div className="landing-reveal landing-reveal-up landing-delay-3 flex flex-wrap gap-4 pt-2">
                <a
                  href={isActivated ? undefined : '/register'}
                  onClick={isActivated ? () => onEnterStore() : undefined}
                  className="group relative cursor-pointer px-8 py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-2xl transition-all duration-300 shadow-[0_4px_30px_-5px_rgba(6,182,212,0.4)] hover:shadow-[0_4px_45px_-5px_rgba(6,182,212,0.6)] hover:scale-[1.03] active:scale-[0.98] text-sm sm:text-base flex items-center justify-center w-full sm:w-[280px] min-h-[72px] gap-2.5 text-center leading-relaxed"
                >
                  <svg className="w-5 h-5 transition-transform duration-300 group-hover:-translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                  {isActivated ? "دخول المتجر" : "ابدأ مجاناً — بدون بطاقة ائتمان"}
                  <div className="absolute inset-0 rounded-2xl overflow-hidden">
                    <div className="landing-shimmer absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
                  </div>
                </a>

                {!isActivated && whatsappLink && (
                  <a
                    href={getFormattedWhatsappLink(whatsappLink)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-8 py-4 bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] hover:border-white/[0.15] backdrop-blur-sm text-slate-300 hover:text-white font-bold rounded-2xl transition-all duration-300 text-sm flex items-center gap-3"
                  >
                    <svg className="w-5 h-5 fill-current text-emerald-400" viewBox="0 0 24 24">
                      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.42 9.864-9.858.002-2.634-1.023-5.11-2.884-6.974C16.592 1.91 14.12.886 11.49 1.884c-5.438 0-9.863 4.42-9.866 9.86-.001 1.702.449 3.364 1.3 4.8l-.995 3.636 3.728-.977zm11.378-7.795c-.3-.15-1.77-.875-2.048-.975-.279-.1-.481-.15-.681.15-.2.3-.775.975-.95 1.175-.175.2-.35.225-.65.075-1.025-.525-1.7-.875-2.375-1.475-.675-.6-1.125-1.325-1.275-1.575-.15-.25-.017-.388.115-.522.12-.12.279-.325.42-.487.14-.162.18-.275.28-.462.1-.188.05-.35-.025-.5-.075-.15-.675-1.625-.925-2.225-.244-.588-.492-.51-.675-.52-.172-.007-.37-.01-.568-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.77-.724 2.02-1.425.25-.7.25-1.299.175-1.425-.075-.125-.275-.2-.575-.35z"/>
                    </svg>
                    تواصل معنا
                  </a>
                )}
              </div>

              {/* Trust Indicators */}
              <div className="landing-reveal landing-reveal-up landing-delay-4 flex flex-wrap items-center gap-x-8 gap-y-3 pt-3">
                {[
                  { icon: <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>, text: "تشفير 256-bit" },
                  { icon: <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" /></svg>, text: "Google Cloud" },
                  { icon: <svg className="w-4 h-4 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>, text: "متاح 24/7" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-2 text-slate-500 text-xs">
                    {item.icon}
                    <span>{item.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Left: Dashboard Preview */}
            <div className="lg:col-span-6 flex justify-center relative landing-reveal landing-reveal-scale landing-delay-2">
              {/* Glow behind */}
              <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/[0.06] via-blue-500/[0.04] to-indigo-500/[0.06] rounded-3xl blur-3xl scale-125" />

              <div className="w-full max-w-lg relative">
                {/* Floating badge */}
                <div className="absolute -top-5 -right-4 z-20 px-4 py-2 bg-gradient-to-r from-emerald-500 to-green-600 rounded-xl shadow-lg shadow-emerald-500/25 text-[10px] font-bold text-white landing-float-fast flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  نسخة كاملة
                </div>

                {/* Dashboard */}
                <div className="landing-card bg-slate-900/60 backdrop-blur-2xl rounded-2xl border border-white/[0.06] shadow-[0_8px_60px_-15px_rgba(6,182,212,0.12)] overflow-hidden">
                  {/* Title bar */}
                  <div className="bg-slate-950/70 px-4 py-3 flex items-center justify-between border-b border-white/[0.04]">
                    <div className="flex gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500/70" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500/70" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
                    </div>
                    <div className="bg-slate-900/60 px-5 py-0.5 rounded-md text-[9px] text-slate-500 font-mono border border-white/[0.03]">
                      store.qedar.tech
                    </div>
                    <div className="w-6" />
                  </div>

                  {/* Mock content */}
                  <div className="p-4 bg-slate-950/20 grid grid-cols-12 gap-3 text-[10px] select-none">
                    {/* Sidebar */}
                    <div className="col-span-3 bg-slate-900/70 rounded-xl p-3 border border-white/[0.03] space-y-2.5">
                      <div className="h-4 bg-gradient-to-r from-cyan-500/15 to-blue-500/15 rounded w-full border border-cyan-500/10" />
                      <div className="h-2.5 bg-slate-800/40 rounded w-11/12" />
                      <div className="h-2.5 bg-slate-800/40 rounded w-10/12" />
                      <div className="h-2.5 bg-slate-800/40 rounded w-9/12" />
                      <div className="h-2.5 bg-cyan-500/10 rounded w-full border border-cyan-500/10" />
                      <div className="h-2.5 bg-slate-800/40 rounded w-10/12" />
                    </div>

                    {/* Main */}
                    <div className="col-span-9 space-y-3">
                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: "المبيعات اليومية", value: "2,450", color: "emerald", pct: 75 },
                          { label: "المخزون", value: "1,230", color: "cyan", pct: 80 },
                          { label: "صافي الربح", value: "870", color: "violet", pct: 65 },
                        ].map((s, i) => (
                          <div key={i} className="bg-slate-900/70 p-2.5 rounded-xl border border-white/[0.03]">
                            <div className="text-[7px] text-slate-500 mb-1">{s.label}</div>
                            <div className={`text-${s.color}-400 font-black text-sm`}>{s.value}</div>
                            <div className={`h-1 mt-1.5 bg-${s.color}-500/15 rounded-full overflow-hidden`}>
                              <div className={`h-full bg-gradient-to-r from-${s.color}-400 to-${s.color}-500 rounded-full landing-progress-bar`} style={{ width: `${s.pct}%`, animationDelay: `${i * 0.4}s` }} />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Chart */}
                      <div className="bg-slate-900/70 p-3 rounded-xl border border-white/[0.03]">
                        <div className="text-[8px] text-slate-400 font-bold mb-2">إحصائيات الأسبوع</div>
                        <div className="flex items-end gap-1 h-16">
                          {[40, 65, 45, 80, 55, 90, 70].map((h, i) => (
                            <div key={i} className="flex-1 rounded-t-sm landing-bar-grow" style={{ height: `${h}%`, animationDelay: `${i * 0.1}s` }}>
                              <div className={`w-full h-full rounded-t-sm ${i === 5 ? 'bg-gradient-to-t from-cyan-500/50 to-cyan-400/30' : 'bg-gradient-to-t from-slate-700/50 to-slate-600/20'}`} />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Transactions */}
                      <div className="bg-slate-900/70 p-3 rounded-xl border border-white/[0.03] space-y-1.5">
                        <div className="text-[8px] text-slate-400 font-bold mb-1">آخر الحركات</div>
                        {[
                          { name: "سوبرماركت الأمل", amount: "+540.00", positive: true },
                          { name: "فاتورة مبيعات #4", amount: "+320.00", positive: true },
                          { name: "فاتورة مشتريات #9", amount: "-1,200.00", positive: false },
                        ].map((tx, i) => (
                          <div key={i} className={`flex justify-between items-center py-0.5 ${i < 2 ? 'border-b border-white/[0.02]' : ''}`}>
                            <span className="text-[7.5px] text-slate-300">{tx.name}</span>
                            <span className={`${tx.positive ? 'text-emerald-400' : 'text-rose-500'} font-black text-[7.5px]`}>{tx.amount}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════ STATS SECTION ═══════════════ */}
      <section ref={statsRef} className="relative z-10 py-20 border-y border-white/[0.03]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-3 gap-6 sm:gap-12">
            {[
              { value: "150", suffix: "+", label: "متجر نشط", icon: "🏪", color: "from-cyan-400 to-blue-400" },
              { value: "50,000", suffix: "+", label: "فاتورة مُصدرة", icon: "📄", color: "from-emerald-400 to-green-400" },
              { value: "12,000", suffix: "+", label: "منتج مُسجّل", icon: "📦", color: "from-violet-400 to-purple-400" },
            ].map((stat, i) => (
              <div key={i} className="text-center group">
                <div className="text-4xl mb-4">
                  {stat.icon}
                </div>
                <div className={`text-3xl sm:text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r ${stat.color} tabular-nums`}>
                  {stat.value}{stat.suffix}
                </div>
                <div className="text-xs sm:text-sm text-slate-500 mt-2 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ FEATURES SECTION ═══════════════ */}
      <section className="relative z-10 py-24 sm:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="text-center mb-20 landing-reveal landing-reveal-up">
            <div className="inline-flex items-center gap-2 px-5 py-2 bg-blue-500/[0.06] border border-blue-500/12 rounded-full mb-5">
              <span className="text-xs font-semibold text-blue-400">المميزات الأساسية</span>
            </div>
            <h2 className="text-3xl sm:text-[2.75rem] font-black leading-tight">
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-slate-300">
                كل ما تحتاجه لإدارة عملك
              </span>
            </h2>
            <p className="text-slate-500 text-sm sm:text-base mt-4 max-w-lg mx-auto leading-relaxed">
              حلول متكاملة تغطي كل جوانب تجارتك من المبيعات والمخزون إلى التقارير المالية
            </p>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {features.map((feature, i) => {
              const c = colorMap[feature.color];
              return (
                <div
                  key={i}
                  className="landing-reveal landing-reveal-up landing-card group relative bg-white/[0.015] hover:bg-white/[0.04] backdrop-blur-sm border border-white/[0.05] hover:border-white/[0.1] p-8 rounded-2xl transition-all duration-500 hover:-translate-y-2"
                  style={{ animationDelay: `${i * 0.08}s` }}
                >
                  {/* Hover glow */}
                  <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${feature.color === 'cyan' ? 'from-cyan-500/5 to-blue-500/5' : feature.color === 'blue' ? 'from-blue-500/5 to-indigo-500/5' : feature.color === 'emerald' ? 'from-emerald-500/5 to-green-500/5' : feature.color === 'violet' ? 'from-violet-500/5 to-purple-500/5' : feature.color === 'amber' ? 'from-amber-500/5 to-orange-500/5' : 'from-rose-500/5 to-pink-500/5'} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />

                  <div className={`relative w-14 h-14 ${c.bg} ${c.border} border rounded-2xl flex items-center justify-center mb-6 transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg ${c.glow}`}>
                    <div className={c.text}>{feature.icon}</div>
                  </div>
                  <h3 className="relative font-bold text-white text-[17px] mb-3">{feature.title}</h3>
                  <p className="relative text-slate-400 text-sm leading-relaxed">{feature.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════ HOW IT WORKS ═══════════════ */}
      <section className="relative z-10 py-24 sm:py-32">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="text-center mb-20 landing-reveal landing-reveal-up">
            <div className="inline-flex items-center gap-2 px-5 py-2 bg-emerald-500/[0.06] border border-emerald-500/12 rounded-full mb-5">
              <span className="text-xs font-semibold text-emerald-400">كيف يعمل؟</span>
            </div>
            <h2 className="text-3xl sm:text-[2.75rem] font-black leading-tight">
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-slate-300">
                ابدأ في 3 خطوات بسيطة
              </span>
            </h2>
          </div>

          {/* Steps */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-10">
            {steps.map((step, i) => (
              <div key={i} className="relative text-center landing-reveal landing-reveal-up" style={{ animationDelay: `${i * 0.15}s` }}>
                {/* Connector Line */}
                {i < 2 && (
                  <div className="hidden md:block absolute top-12 -left-5 w-10 h-[2px]">
                    <div className="w-full h-full bg-gradient-to-l from-white/8 to-transparent rounded-full" />
                  </div>
                )}

                {/* Step Icon */}
                <div className="w-24 h-24 mx-auto mb-6 relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/8 to-blue-500/8 rounded-3xl rotate-6 transition-transform duration-500 group-hover:rotate-12" />
                  <div className="absolute inset-1 bg-gradient-to-br from-cyan-500/5 to-blue-500/5 rounded-2xl -rotate-3" />
                  <div className="relative w-full h-full bg-slate-900/80 border border-white/[0.06] rounded-2xl flex flex-col items-center justify-center gap-1 backdrop-blur-sm">
                    <span className="text-2xl">{step.icon}</span>
                    <span className="text-lg font-black bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-400">{step.num}</span>
                  </div>
                </div>

                <h3 className="font-bold text-white text-lg mb-3">{step.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed max-w-xs mx-auto">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ PRICING SECTION ═══════════════ */}
      {showPricingSection && (
        <section className="relative z-10 py-24 sm:py-32">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Section Header */}
            <div className="text-center mb-16 landing-reveal landing-reveal-up">
              <div className="inline-flex items-center gap-2 px-5 py-2 bg-violet-500/[0.06] border border-violet-500/12 rounded-full mb-5">
                <span className="text-xs font-semibold text-violet-400">خطط الأسعار</span>
              </div>
              <h2 className="text-3xl sm:text-[2.75rem] font-black leading-tight">
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-slate-300">
                  اختر الباقة المناسبة لعملك
                </span>
              </h2>
              <p className="text-slate-500 text-sm sm:text-base mt-4 max-w-lg mx-auto">
                جميع الباقات تشمل استضافة سحابية مجانية وتحديثات مستمرة
              </p>

              {/* Billing Toggle */}
              <div className="mt-8 inline-flex items-center gap-1 p-1 bg-slate-900/60 border border-white/[0.06] rounded-xl backdrop-blur-sm">
                <button
                  onClick={() => setBillingCycle("month")}
                  className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 ${billingCycle === "month" ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/20" : "text-slate-400 hover:text-white border border-transparent"}`}
                >
                  شهري
                </button>
                <button
                  onClick={() => setBillingCycle("year")}
                  className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 flex items-center gap-2 ${billingCycle === "year" ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/20" : "text-slate-400 hover:text-white border border-transparent"}`}
                >
                  سنوي
                  <span className="text-[10px] bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-full font-bold">وفر 17%</span>
                </button>
              </div>
            </div>

            {/* Pricing Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch">
              {plans.map((plan, idx) => {
                const isPopular = plan.popular;
                const price = billingCycle === "year" ? Math.round(plan.priceYear / 12) : plan.priceMonth;
                return (
                  <div
                    key={plan.id || idx}
                    className={`landing-reveal landing-reveal-up group relative bg-white/[0.015] hover:bg-white/[0.04] backdrop-blur-sm border ${
                      isPopular ? 'border-cyan-500/20 hover:border-cyan-500/40 md:scale-[1.04]' : 'border-white/[0.05] hover:border-white/[0.1]'
                    } rounded-2xl p-8 transition-all duration-500 hover:-translate-y-2 flex flex-col`}
                    style={{ animationDelay: `${idx * 0.1}s` }}
                  >
                    {isPopular && (
                      <>
                        <div className="absolute -inset-px rounded-2xl bg-gradient-to-br from-cyan-500/20 via-transparent to-cyan-500/20 opacity-50" />
                        <div className="absolute inset-0 rounded-2xl bg-[#020617]/95 backdrop-blur-sm" />
                        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20 px-6 py-1.5 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full shadow-lg shadow-cyan-500/25 text-xs font-bold text-white whitespace-nowrap flex items-center gap-1.5">
                          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>
                          الأكثر طلباً
                        </div>
                      </>
                    )}

                    <div className="relative z-10 flex-1 flex flex-col">
                      {/* Plan Name */}
                      <div className="mb-6">
                        <h3 className="text-xl font-black text-white mb-1">{plan.name}</h3>
                        <p className={`text-xs ${isPopular ? 'text-cyan-400/60' : 'text-slate-500'}`}>{plan.description}</p>
                      </div>

                      {/* Price */}
                      <div className="mb-8">
                        <div className="flex items-baseline gap-1.5">
                          <span className={`text-4xl font-black bg-clip-text text-transparent bg-gradient-to-r ${isPopular ? 'from-cyan-300 to-blue-400' : 'from-slate-200 to-slate-400'}`}>
                            {price}
                          </span>
                          <span className={`text-sm font-bold ${isPopular ? 'text-cyan-400/60' : 'text-slate-500'}`}>ج.م/شهر</span>
                        </div>
                        {billingCycle === "year" && (
                          <p className="text-emerald-400/80 text-xs mt-1 font-medium">يوفر {plan.priceMonth * 12 - plan.priceYear} ج.م سنوياً</p>
                        )}
                        {plan.priceLifetime > 0 && (
                          <p className="text-slate-600 text-[11px] mt-0.5">أو {plan.priceLifetime?.toLocaleString()} ج.م مدى الحياة</p>
                        )}
                      </div>

                      {/* Features */}
                      <ul className="space-y-3 mb-8 flex-1">
                        {plan.features?.map((feature: string, fi: number) => (
                          <li key={fi} className="flex items-center gap-3 text-sm text-slate-300">
                            <span className={`flex-shrink-0 w-5 h-5 ${isPopular ? 'bg-cyan-500/12' : 'bg-slate-700/40'} rounded-lg flex items-center justify-center`}>
                              <svg className={`w-3 h-3 ${isPopular ? 'text-cyan-400' : 'text-slate-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                            </span>
                            {feature}
                          </li>
                        ))}
                      </ul>

                      {/* CTA Button */}
                      <a
                        href="/register"
                        className={`block w-full py-4 text-center font-bold rounded-xl transition-all duration-300 text-sm ${
                          isPopular
                            ? 'relative bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-[0_4px_25px_-5px_rgba(6,182,212,0.3)] hover:shadow-[0_4px_35px_-5px_rgba(6,182,212,0.5)] overflow-hidden'
                            : 'bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/[0.15] text-slate-300 hover:text-white backdrop-blur-sm'
                        }`}
                      >
                        ابدأ مجاناً
                        {isPopular && (
                          <div className="absolute inset-0 rounded-xl overflow-hidden">
                            <div className="landing-shimmer absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
                          </div>
                        )}
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-center text-slate-600 text-xs mt-12">
              جميع الباقات تبدأ بتجربة مجانية • استضافة سحابية مجانية • ضمان استرجاع 7 أيام • دعم فني مستمر
            </p>
          </div>
        </section>
      )}

      {/* ═══════════════ FINAL CTA ═══════════════ */}
      <section className="relative z-10 py-24 sm:py-32">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="landing-reveal landing-reveal-scale relative bg-gradient-to-br from-slate-900/70 to-slate-950/70 backdrop-blur-2xl border border-white/[0.06] rounded-[2rem] p-12 sm:p-20 text-center overflow-hidden">
            {/* Background effects */}
            <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/[0.04] via-transparent to-blue-500/[0.04] rounded-[2rem]" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2/3 h-px bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent" />
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1/3 h-px bg-gradient-to-r from-transparent via-blue-400/20 to-transparent" />

            <div className="relative z-10">
              {/* Icon */}
              <div className="w-20 h-20 mx-auto mb-8 relative">
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/15 to-blue-500/15 rounded-2xl animate-pulse" />
                <div className="relative w-full h-full bg-slate-900/60 border border-white/[0.06] rounded-2xl flex items-center justify-center backdrop-blur-sm">
                  <svg className="w-9 h-9 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
              </div>

              <h2 className="text-2xl sm:text-4xl font-black text-white mb-5 leading-tight">
                جاهز لبدء إدارة متجرك؟
              </h2>
              <p className="text-slate-400 text-sm sm:text-base max-w-md mx-auto mb-10 leading-relaxed">
                {isActivated
                  ? "متجرك مفعّل وجاهز للعمل. سجّل دخولك الآن واستمر في إدارة أعمالك."
                  : "أنشئ حسابك المجاني الآن وابدأ تجربة كاملة بدون بطاقة ائتمان."
                }
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <a
                  href={isActivated ? undefined : '/register'}
                  onClick={isActivated ? () => onEnterStore() : undefined}
                  className="group relative cursor-pointer px-10 py-4.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-2xl transition-all duration-300 shadow-[0_4px_30px_-5px_rgba(6,182,212,0.35)] hover:shadow-[0_4px_45px_-5px_rgba(6,182,212,0.5)] hover:scale-[1.03] active:scale-[0.98] text-sm flex items-center justify-center gap-3"
                >
                  <svg className="w-5 h-5 transition-transform duration-300 group-hover:-translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                  {isActivated ? "دخول المتجر" : "إنشاء حساب مجاني"}
                  <div className="absolute inset-0 rounded-2xl overflow-hidden">
                    <div className="landing-shimmer absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
                  </div>
                </a>

                {whatsappLink && (
                  <a
                    href={getFormattedWhatsappLink(whatsappLink)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-10 py-4 bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] hover:border-white/[0.15] backdrop-blur-sm text-slate-300 hover:text-white font-bold rounded-2xl transition-all duration-300 text-sm flex items-center justify-center gap-3"
                  >
                    <svg className="w-5 h-5 fill-current text-emerald-400" viewBox="0 0 24 24">
                      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.42 9.864-9.858.002-2.634-1.023-5.11-2.884-6.974C16.592 1.91 14.12.886 11.49 1.884c-5.438 0-9.863 4.42-9.866 9.86-.001 1.702.449 3.364 1.3 4.8l-.995 3.636 3.728-.977zm11.378-7.795c-.3-.15-1.77-.875-2.048-.975-.279-.1-.481-.15-.681.15-.2.3-.775.975-.95 1.175-.175.2-.35.225-.65.075-1.025-.525-1.7-.875-2.375-1.475-.675-.6-1.125-1.325-1.275-1.575-.15-.25-.017-.388.115-.522.12-.12.279-.325.42-.487.14-.162.18-.275.28-.462.1-.188.05-.35-.025-.5-.075-.15-.675-1.625-.925-2.225-.244-.588-.492-.51-.675-.52-.172-.007-.37-.01-.568-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.77-.724 2.02-1.425.25-.7.25-1.299.175-1.425-.075-.125-.275-.2-.575-.35z"/>
                    </svg>
                    تواصل معنا
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════ FOOTER ═══════════════ */}
      <footer className="relative z-10 border-t border-white/[0.03]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-8">
            {/* Logo */}
            <div className="flex items-center gap-3" dir="ltr">
              <div className="w-10 h-10 rounded-xl overflow-hidden ring-1 ring-white/10">
                <img src="/logo.png" alt="Qedar Tech" className="w-full h-full object-cover" />
              </div>
              <span className="text-sm font-bold text-slate-400">Qedar Tech</span>
            </div>

            {/* Social Links */}
            <div className="flex items-center gap-3">
              <a
                href={getFormattedWhatsappLink(whatsappLink || "201026040854")}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-emerald-500/8 hover:bg-emerald-500/15 border border-emerald-500/15 hover:border-emerald-500/30 rounded-xl flex items-center justify-center text-emerald-400 transition-all duration-300"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.42 9.864-9.858.002-2.634-1.023-5.11-2.884-6.974C16.592 1.91 14.12.886 11.49 1.884c-5.438 0-9.863 4.42-9.866 9.86-.001 1.702.449 3.364 1.3 4.8l-.995 3.636 3.728-.977zm11.378-7.795c-.3-.15-1.77-.875-2.048-.975-.279-.1-.481-.15-.681.15-.2.3-.775.975-.95 1.175-.175.2-.35.225-.65.075-1.025-.525-1.7-.875-2.375-1.475-.675-.6-1.125-1.325-1.275-1.575-.15-.25-.017-.388.115-.522.12-.12.279-.325.42-.487.14-.162.18-.275.28-.462.1-.188.05-.35-.025-.5-.075-.15-.675-1.625-.925-2.225-.244-.588-.492-.51-.675-.52-.172-.007-.37-.01-.568-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.77-.724 2.02-1.425.25-.7.25-1.299.175-1.425-.075-.125-.275-.2-.575-.35z"/>
                </svg>
              </a>
              <a
                href={getFormattedFacebookLink(facebookLink || "qedar.tech")}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-blue-500/8 hover:bg-blue-500/15 border border-blue-500/15 hover:border-blue-500/30 rounded-xl flex items-center justify-center text-blue-400 transition-all duration-300"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </a>
            </div>

            {/* Copyright */}
            <p className="text-slate-600 text-xs">
              &copy; {new Date().getFullYear()} Qedar Tech. جميع الحقوق محفوظة.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
