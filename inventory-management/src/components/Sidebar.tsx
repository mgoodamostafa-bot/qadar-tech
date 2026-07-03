import { NavLink } from "react-router-dom";
import {
  HomeIcon,
  CubeIcon,
  ShoppingCartIcon,
  ArrowPathIcon,
  ArrowUturnLeftIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  Bars3Icon,
  XMarkIcon,
  BuildingStorefrontIcon,
  UsersIcon,
  BanknotesIcon,
  DocumentTextIcon,
  UserCircleIcon,
  ArrowRightStartOnRectangleIcon,
  ExclamationTriangleIcon,
  TruckIcon,
  BellIcon,
  MagnifyingGlassIcon,
  ArrowsRightLeftIcon,
  CalculatorIcon,
  ClockIcon,
  ChatBubbleLeftRightIcon,
} from "@heroicons/react/24/outline";
import { useState, useRef, useEffect } from "react";
import { useApp } from "../context/AppContext";
import NotificationsDropdown from "./NotificationsDropdown";

interface SidebarProps {
  onLogout: () => void;
  onResetData: () => void;
  isCollapsed: boolean;
  setIsCollapsed: (val: boolean) => void;
}

interface NavGroup {
  label: string;
  emoji: string;
  items: NavItem[];
}

interface NavItem {
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  badgeKey?: "lowStock" | "pendingDebts" | "alerts";
}

const navGroups: NavGroup[] = [
  {
    label: "الرئيسية",
    emoji: "📊",
    items: [
      { path: "/", icon: HomeIcon, label: "لوحة التحكم" },
    ],
  },
  {
    label: "المخزون",
    emoji: "📦",
    items: [
      { path: "/products", icon: CubeIcon, label: "المنتجات", badgeKey: "lowStock" },
      { path: "/stores", icon: BuildingStorefrontIcon, label: "إدارة المخازن" },
      { path: "/transfers", icon: ArrowsRightLeftIcon, label: "التحويلات" },
      { path: "/alerts", icon: BellIcon, label: "التنبيهات", badgeKey: "alerts" },
    ],
  },
  {
    label: "المالية",
    emoji: "💰",
    items: [
      { path: "/sales", icon: ShoppingCartIcon, label: "المبيعات" },
      { path: "/returns", icon: ArrowUturnLeftIcon, label: "المرتجعات" },
      { path: "/shifts", icon: ClockIcon, label: "ورديات الكاشير" },
      { path: "/purchases", icon: ArrowPathIcon, label: "المشتريات" },
      { path: "/expenses", icon: BanknotesIcon, label: "المصروفات" },
      { path: "/debts", icon: DocumentTextIcon, label: "المدينون", badgeKey: "pendingDebts" },
      { path: "/accounting", icon: CalculatorIcon, label: "الحسابات العامة" },
    ],
  },
  {
    label: "الأشخاص",
    emoji: "👥",
    items: [
      { path: "/customers", icon: UsersIcon, label: "العملاء" },
      { path: "/suppliers", icon: BuildingStorefrontIcon, label: "الموردين" },
      { path: "/representatives", icon: TruckIcon, label: "المناديب" },
      { path: "/attendance", icon: ClockIcon, label: "سجل الحضور" },
    ],
  },
  {
    label: "الإدارة",
    emoji: "📋",
    items: [
      { path: "/reports", icon: ChartBarIcon, label: "التقارير" },
      { path: "/damages", icon: ExclamationTriangleIcon, label: "الهالك" },
      { path: "/users", icon: UserCircleIcon, label: "المستخدمين" },
      { path: "/settings", icon: Cog6ToothIcon, label: "الإعدادات" },
      { path: "/bot", icon: ChatBubbleLeftRightIcon, label: "المساعد الآلي (البوت)" },
    ],
  },
];

// Permission map for filtering
const permMap: Record<string, string[]> = {
  "/products": ["products"],
  "/stores": ["settings"],
  "/transfers": ["manage_products", "all"],
  "/sales": ["sales"],
  "/returns": ["sales"],
  "/shifts": ["manage_sales", "manage_settings", "all"],
  "/purchases": ["purchases"],
  "/customers": ["customers"],
  "/suppliers": ["suppliers"],
  "/expenses": ["expenses"],
  "/debts": ["debts"],
  "/accounting": ["manage_settings", "all"],
  "/damages": ["manage_products", "all"],
  "/attendance": ["manage_users", "all"],
  "/representatives": ["settings", "all"],
  "/reports": ["view_reports", "all"],
  "/users": ["manage_users", "all"],
  "/settings": ["manage_settings", "all"],
  "/bot": ["manage_settings", "all"],
};

export default function Sidebar({ onLogout, onResetData, isCollapsed, setIsCollapsed }: SidebarProps) {
  const { state } = useApp();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

  const lowStockCount = state.products.filter((p) => p.quantity <= p.reorderLevel || p.quantity < 5).length;
  const pendingDebtsCount = state.debts.filter((d) => d.remaining > 0).length;
  const alertsCount = lowStockCount + state.products.filter(p => {
    if (!p.expiryDate) return false;
    const daysLeft = (new Date(p.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    return daysLeft <= 30 && daysLeft > 0;
  }).length;

  const badgeCounts: Record<string, number> = {
    lowStock: lowStockCount,
    pendingDebts: pendingDebtsCount,
    alerts: alertsCount,
  };

  const hasPermission = (path: string): boolean => {
    if (!state.currentUser) return true;
    if (state.currentUser.permissions.includes("all")) return true;
    if (path === "/" || path === "/alerts") return true;
    const requiredPerms = permMap[path] || [];
    return requiredPerms.some(p => state.currentUser?.permissions.includes(p));
  };

  // Keyboard shortcut for search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "/") {
        e.preventDefault();
        setShowSearch(true);
        setTimeout(() => searchInputRef.current?.focus(), 100);
      }
      if (e.key === "Escape") {
        setShowSearch(false);
        setSearchQuery("");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Filter nav items by search
  const getFilteredGroups = (): NavGroup[] => {
    if (!searchQuery.trim()) return navGroups;
    return navGroups.map(group => ({
      ...group,
      items: group.items.filter(item =>
        item.label.includes(searchQuery)
      ),
    })).filter(group => group.items.length > 0);
  };

  const filteredGroups = getFilteredGroups();

  return (
    <>
      {/* Mobile Top Header Bar */}
      <div className="fixed top-0 right-0 left-0 h-16 bg-slate-900/95 backdrop-blur-md border-b border-slate-800/80 z-40 lg:hidden flex items-center justify-between px-4 shadow-md" dir="rtl">
        {/* Right side: Hamburger Menu Button */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsMobileOpen(true)}
            className="p-2 rounded-xl bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            title="افتح القائمة"
          >
            <Bars3Icon className="w-6 h-6" />
          </button>
          
          <NotificationsDropdown />
        </div>

        {/* Left side: App Logo & Name */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-white">
            {state.settings.storeName || "محل بقالة MG"}
          </span>
          <div className="relative w-8 h-8 rounded-lg bg-white/10 p-0.5 flex items-center justify-center overflow-hidden shrink-0">
            <img
              src={state.settings.logo || "/logo.png"}
              alt="Store Logo"
              className="w-full h-full object-cover rounded-md"
              onError={(e) => {
                e.currentTarget.src = "/vite.svg";
              }}
            />
          </div>
        </div>
      </div>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 right-0 h-screen z-50 transition-all duration-300 flex flex-col ${
          isCollapsed ? "lg:w-[72px] w-72" : "w-72"
        } ${isMobileOpen ? "translate-x-0" : "translate-x-full"} lg:translate-x-0`}
        style={{
          background: "linear-gradient(180deg, rgba(15, 23, 42, 0.97) 0%, rgba(2, 6, 23, 0.99) 100%)",
          backdropFilter: "blur(20px)",
          borderLeft: "1px solid rgba(51, 65, 85, 0.3)",
        }}
      >
        {/* Header */}
        <div className={`flex items-center justify-between p-4 border-b border-slate-700/50 flex-shrink-0 min-h-[73px] ${isCollapsed ? "lg:flex-col lg:gap-3 lg:py-4" : ""}`}>
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-xl bg-white/10 p-0.5 flex items-center justify-center overflow-hidden flex-shrink-0 ring-2 ring-cyan-500/20">
              <img src={state.settings.logo || "/logo.png"} alt="Store Logo" className="w-full h-full object-cover rounded-lg" />
              <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 border-2 border-slate-900 rounded-full ${isCollapsed ? "lg:-top-0.5 lg:-left-0.5 lg:bottom-auto lg:right-auto" : ""}`} title="متصل سحابياً" />
            </div>
            <div className={`flex-1 min-w-0 ${isCollapsed ? "lg:hidden" : ""}`}>
              <h1 className="font-bold text-sm text-white truncate max-w-[130px]" title={state.settings.storeName}>{state.settings.storeName}</h1>
              <p className="text-[10px] text-slate-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>متصل سحابياً</span>
              </p>
            </div>
          </div>
          <div className={`flex items-center gap-1 ${isCollapsed ? "lg:mx-auto" : ""}`}>
            <div className="hidden lg:block">
              <NotificationsDropdown />
            </div>
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-2 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white transition-colors hidden lg:block"
              title={isCollapsed ? "توسيع القائمة" : "إخفاء القائمة"}
            >
              <svg
                className={`w-4 h-4 transition-transform duration-300 ${isCollapsed ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              onClick={() => setIsMobileOpen(false)}
              className="p-2 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white transition-colors lg:hidden"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search Bar */}
        {!isCollapsed && (
          <div className="px-3 pt-3 flex-shrink-0">
            <div
              className={`relative flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-slate-700/50 cursor-text transition-all ${
                showSearch ? "ring-1 ring-cyan-500/50 border-cyan-500/30" : "hover:bg-white/8"
              }`}
              onClick={() => {
                setShowSearch(true);
                setTimeout(() => searchInputRef.current?.focus(), 50);
              }}
            >
              <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 flex-shrink-0" />
              {showSearch ? (
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث..."
                  className="bg-transparent text-sm text-white placeholder-slate-500 outline-none w-full"
                  onBlur={() => {
                    if (!searchQuery) setShowSearch(false);
                  }}
                />
              ) : (
                <span className="text-xs text-slate-500 flex-1">بحث سريع...</span>
              )}
              {!showSearch && (
                <kbd className="hidden sm:inline-flex text-[9px] text-slate-500 bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">
                  Ctrl+/
                </kbd>
              )}
            </div>
          </div>
        )}

        {/* Collapsed search button */}
        {isCollapsed && (
          <div className="hidden lg:flex px-2 pt-3 justify-center flex-shrink-0">
            <button
              onClick={() => {
                setIsCollapsed(false);
                setShowSearch(true);
                setTimeout(() => searchInputRef.current?.focus(), 300);
              }}
              className="p-2 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white transition-colors"
              title="بحث (Ctrl+/)"
            >
              <MagnifyingGlassIcon className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
          {filteredGroups.map((group, groupIndex) => (
            <div key={group.label}>
              {/* Group Label */}
              {!isCollapsed && (
                <div className="px-3 pt-3 pb-1.5 first:pt-0">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <span>{group.emoji}</span>
                    <span>{group.label}</span>
                  </span>
                </div>
              )}

              {/* Collapsed separator */}
              {isCollapsed && groupIndex > 0 && (
                <div className="hidden lg:block mx-3 my-2 border-t border-slate-700/30" />
              )}

              {/* Nav Items */}
              {group.items.filter(item => hasPermission(item.path)).map((item) => (
                <div key={item.path} className="relative">
                  <NavLink
                    to={item.path}
                    onClick={() => {
                      setIsMobileOpen(false);
                      setSearchQuery("");
                      setShowSearch(false);
                    }}
                    onMouseEnter={() => isCollapsed && setHoveredItem(item.path)}
                    onMouseLeave={() => setHoveredItem(null)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 relative ${
                        isActive
                          ? "bg-gradient-to-l from-cyan-500/15 to-blue-500/10 text-white shadow-sm shadow-cyan-500/5 border border-cyan-500/10"
                          : "text-slate-300 hover:bg-white/10 hover:text-white"
                      } ${isCollapsed ? "lg:justify-center lg:px-0 lg:mx-1" : ""}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {/* Active indicator bar */}
                        {isActive && (
                          <div className={`absolute right-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-cyan-400 rounded-l-full ${isCollapsed ? "lg:hidden" : ""}`} />
                        )}

                        <item.icon className={`w-5 h-5 flex-shrink-0 transition-colors ${isActive ? "text-cyan-400" : ""}`} />

                        <span className={`text-sm font-medium transition-all duration-250 ${isCollapsed ? "lg:hidden" : ""}`}>
                          {item.label}
                        </span>

                        {/* Badge */}
                        {item.badgeKey && badgeCounts[item.badgeKey] > 0 && (
                          <span className={`absolute bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center transition-all min-w-[18px] h-[18px] px-1 ${
                            isCollapsed
                              ? "lg:top-0.5 lg:left-0.5 lg:w-4 lg:h-4 lg:text-[8px] lg:min-w-[16px] left-2 top-1/2 -translate-y-1/2 lg:translate-y-0"
                              : "left-2 top-1/2 -translate-y-1/2"
                          }`}>
                            {badgeCounts[item.badgeKey]}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>

                  {/* Collapsed Tooltip */}
                  {isCollapsed && hoveredItem === item.path && (
                    <div className="hidden lg:block absolute left-full top-1/2 -translate-y-1/2 mr-2 z-[100] pointer-events-none" style={{ marginLeft: '8px' }}>
                      <div className="bg-slate-800 text-white text-xs font-medium px-3 py-1.5 rounded-lg shadow-xl border border-slate-700/50 whitespace-nowrap">
                        {item.label}
                        {item.badgeKey && badgeCounts[item.badgeKey] > 0 && (
                          <span className="mr-2 bg-red-500 text-white text-[9px] px-1.5 py-0.5 rounded-full">
                            {badgeCounts[item.badgeKey]}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}

          {/* No search results */}
          {searchQuery && filteredGroups.length === 0 && (
            <div className="text-center py-8 text-slate-500 text-sm">
              <MagnifyingGlassIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>لا توجد نتائج</p>
            </div>
          )}
        </nav>

        {/* Footer Actions */}
        <div className="p-3 border-t border-slate-700/30 flex-shrink-0 space-y-1.5">
          {/* User Info */}
          <div className={`flex items-center gap-3 p-2 rounded-lg bg-white/3 ${isCollapsed ? "lg:justify-center lg:gap-0" : ""}`}>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center font-bold text-sm text-white flex-shrink-0 ring-2 ring-cyan-500/20">
              {state.currentUser?.name?.charAt(0) || "م"}
            </div>
            <div className={`flex-1 min-w-0 ${isCollapsed ? "lg:hidden" : "block"}`}>
              <p className="font-medium text-sm text-white truncate">{state.currentUser?.name || "مدير النظام"}</p>
              <p className="text-[10px] text-slate-500 truncate">
                {state.currentUser?.role === "admin" ? "مدير النظام" : state.currentUser?.role === "manager" ? "مدير" : state.currentUser?.role === "representative" ? "مندوب" : "أمين صندوق"}
              </p>
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={onLogout}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-red-400/80 hover:bg-red-500/10 hover:text-red-400 transition-all text-sm ${
              isCollapsed ? "lg:justify-center lg:px-0" : ""
            }`}
            title="تسجيل الخروج"
          >
            <ArrowRightStartOnRectangleIcon className="w-5 h-5 flex-shrink-0" />
            <span className={`font-medium ${isCollapsed ? "lg:hidden" : ""}`}>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Custom scrollbar styles */}
      <style>{`
        .scrollbar-thin::-webkit-scrollbar {
          width: 4px;
        }
        .scrollbar-thin::-webkit-scrollbar-track {
          background: transparent;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: rgba(71, 85, 105, 0.3);
          border-radius: 4px;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb:hover {
          background: rgba(71, 85, 105, 0.5);
        }
      `}</style>
    </>
  );
}
