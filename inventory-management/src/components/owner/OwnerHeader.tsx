import React from "react";
import { 
  Cog6ToothIcon, ArrowRightOnRectangleIcon, XMarkIcon, 
  ArrowPathIcon, ShieldCheckIcon, PhoneIcon, TagIcon, PlusIcon
} from "@heroicons/react/24/outline";

interface OwnerHeaderProps {
  onRefresh: () => void;
  onTogglePasswordForm: () => void;
  onToggleContactForm: () => void;
  onTogglePlansForm: () => void;
  onToggleAddForm: () => void;
  isAuthenticated: boolean;
  onDisconnect: () => void;
  onClose: () => void;
}

export default function OwnerHeader({
  onRefresh,
  onTogglePasswordForm,
  onToggleContactForm,
  onTogglePlansForm,
  onToggleAddForm,
  isAuthenticated,
  onDisconnect,
  onClose
}: OwnerHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 sm:p-6 border-b border-white/[0.06] bg-slate-900/50 backdrop-blur-xl gap-4 sticky top-0 z-50 owner-glass-header">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center border border-cyan-500/20">
          <Cog6ToothIcon className="w-6 h-6 text-cyan-400 animate-spin-slow" />
        </div>
        <div>
          <p className="text-slate-400 text-2xs sm:text-xs font-medium">إدارة التراخيص والإعدادات المركزية</p>
        </div>
      </div>
      
      <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end overflow-x-auto pb-2 sm:pb-0 hide-scrollbar">
        {isAuthenticated && (
          <>
            <div className="flex items-center gap-1.5 bg-slate-950/50 p-1.5 rounded-xl border border-white/[0.04]">
              <button onClick={onRefresh} className="p-2 hover:bg-slate-800 text-cyan-400 rounded-lg transition-colors group" title="تحديث البيانات">
                <ArrowPathIcon className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
              </button>
              <div className="w-px h-4 bg-white/[0.06]"></div>
              <button onClick={onTogglePlansForm} className="p-2 hover:bg-slate-800 text-violet-400 rounded-lg transition-colors" title="إدارة الباقات">
                <TagIcon className="w-4 h-4" />
              </button>
              <button onClick={onToggleContactForm} className="p-2 hover:bg-slate-800 text-emerald-400 rounded-lg transition-colors" title="روابط التواصل">
                <PhoneIcon className="w-4 h-4" />
              </button>
              <button onClick={onTogglePasswordForm} className="p-2 hover:bg-slate-800 text-amber-400 rounded-lg transition-colors" title="كلمة المرور الرئيسية">
                <ShieldCheckIcon className="w-4 h-4" />
              </button>
            </div>
            
            <button
              onClick={onToggleAddForm}
              className="px-3 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-cyan-500/20 flex items-center gap-1.5 shrink-0"
            >
              <PlusIcon className="w-4 h-4" />
              ترخيص جديد
            </button>
          </>
        )}

        {isAuthenticated && (
          <button
            onClick={onDisconnect}
            className="px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 shrink-0"
          >
            <ArrowRightOnRectangleIcon className="w-4 h-4" />
            فك الارتباط
          </button>
        )}
        
        <button
          onClick={onClose}
          className="p-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-slate-300 hover:text-white rounded-xl transition-colors shrink-0"
        >
          <XMarkIcon className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
