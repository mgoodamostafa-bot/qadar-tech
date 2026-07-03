import React from "react";

interface OwnerTabsProps {
  activeTab: "licenses" | "registrations" | "payments" | "announcements" | "db_pool";
  onTabChange: (tab: "licenses" | "registrations" | "payments" | "announcements" | "db_pool") => void;
  registrationsCount: number;
  paymentsCount: number;
  searchTerm: string;
  onSearchChange: (term: string) => void;
}

export default function OwnerTabs({
  activeTab,
  onTabChange,
  registrationsCount,
  paymentsCount,
  searchTerm,
  onSearchChange
}: OwnerTabsProps) {
  return (
    <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4 bg-slate-950/40 p-4 rounded-2xl border border-white/[0.04]">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onTabChange("licenses")}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
            activeTab === "licenses" 
              ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg shadow-cyan-500/20" 
              : "bg-slate-800 text-slate-400 hover:text-white"
          }`}
        >
          التراخيص المستقلة
        </button>
        <button
          onClick={() => onTabChange("registrations")}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
            activeTab === "registrations" 
              ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg shadow-cyan-500/20" 
              : "bg-slate-800 text-slate-400 hover:text-white"
          }`}
        >
          التسجيل السحابي (Trial)
          {registrationsCount > 0 && (
            <span className={`px-2 py-0.5 rounded-full text-[10px] ${
              activeTab === "registrations" ? "bg-white/20 text-white" : "bg-cyan-500/20 text-cyan-400"
            }`}>
              {registrationsCount}
            </span>
          )}
        </button>
        <button
          onClick={() => onTabChange("payments")}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
            activeTab === "payments" 
              ? "bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/20" 
              : "bg-slate-800 text-slate-400 hover:text-white"
          }`}
        >
          طلبات الدفع
          {paymentsCount > 0 && (
            <span className={`px-2 py-0.5 rounded-full text-[10px] ${
              activeTab === "payments" ? "bg-white/20 text-white" : "bg-emerald-500/20 text-emerald-400"
            }`}>
              {paymentsCount}
            </span>
          )}
        </button>
        <button
          onClick={() => onTabChange("announcements")}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
            activeTab === "announcements" 
              ? "bg-gradient-to-r from-purple-500 to-fuchsia-600 text-white shadow-lg shadow-purple-500/20" 
              : "bg-slate-800 text-slate-400 hover:text-white"
          }`}
        >
          الإعلانات
        </button>
        <button
          onClick={() => onTabChange("db_pool")}
          className={`px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
            activeTab === "db_pool" 
              ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg shadow-cyan-500/20" 
              : "bg-slate-800 text-slate-400 hover:text-white"
          }`}
        >
          مخزون القواعد
        </button>
      </div>

      <div className="relative w-full lg:w-72">
        <input
          type="text"
          placeholder="بحث بالاسم أو المفتاح..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full bg-slate-900 border border-slate-700/50 rounded-xl py-2.5 pr-10 pl-4 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 text-xs transition-colors"
        />
        <svg className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 right-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>
    </div>
  );
}
