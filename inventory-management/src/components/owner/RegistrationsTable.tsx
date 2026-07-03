import React from "react";
import { ArrowUpCircleIcon } from "@heroicons/react/24/outline";

interface RegistrationsTableProps {
  registrations: any[];
  searchTerm: string;
  onUpgrade: (reg: any) => void;
}

export default function RegistrationsTable({ registrations, searchTerm, onUpgrade }: RegistrationsTableProps) {
  const filtered = registrations.filter(reg => 
    reg.storeName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    reg.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    reg.phone?.includes(searchTerm)
  );

  return (
    <div className="bg-slate-900/50 backdrop-blur-xl border border-white/[0.06] rounded-2xl overflow-hidden owner-stagger-fade">
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-right text-sm">
          <thead className="bg-slate-950/80 border-b border-white/[0.06] text-xs font-semibold text-slate-400">
            <tr>
              <th className="p-4 rounded-tr-2xl">المتجر / المالك</th>
              <th className="p-4">بيانات التواصل</th>
              <th className="p-4 text-center">تاريخ التسجيل</th>
              <th className="p-4 text-center">مفتاح الترخيص</th>
              <th className="p-4 text-center rounded-tl-2xl">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-500">لا توجد تسجيلات لعرضها</td>
              </tr>
            )}
            {filtered.map((reg) => (
              <tr key={reg.id} className="hover:bg-white/[0.02] transition-colors group">
                <td className="p-4">
                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-white text-sm">{reg.storeName || "غير محدد"}</span>
                    <span className="text-xs text-slate-400">{reg.fullName || "بدون اسم"}</span>
                  </div>
                </td>
                <td className="p-4">
                  <div className="flex flex-col gap-1 text-xs">
                    <span className="text-cyan-400" dir="ltr">{reg.email}</span>
                    <span className="text-emerald-400" dir="ltr">{reg.phone}</span>
                  </div>
                </td>
                <td className="p-4 text-center">
                  <div className="text-xs text-slate-300" dir="ltr">
                    {new Date(reg.registeredAt).toLocaleString('ar-EG')}
                  </div>
                  <div className="text-[10px] text-amber-400 mt-1 font-bold">
                    باقة تجريبية مشتركة
                  </div>
                </td>
                <td className="p-4 text-center">
                  <span className="px-2 py-1 bg-slate-950 text-slate-300 border border-white/[0.04] rounded text-xs font-mono">
                    {reg.licenseKey}
                  </span>
                </td>
                <td className="p-4 text-center">
                  <button 
                    onClick={() => onUpgrade(reg)}
                    className="px-3 py-1.5 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white text-xs font-bold rounded-lg transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-1.5 mx-auto"
                  >
                    <ArrowUpCircleIcon className="w-4 h-4" />
                    ترقية وعزل قاعدة البيانات
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile view for registrations */}
      <div className="lg:hidden space-y-3 p-4">
        {filtered.length === 0 && (
          <div className="text-center p-6 text-slate-500">لا توجد تسجيلات</div>
        )}
        {filtered.map((reg) => (
          <div key={reg.id} className="bg-slate-950/50 p-4 rounded-xl border border-white/[0.04]">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h4 className="font-bold text-white text-sm">{reg.storeName}</h4>
                <p className="text-xs text-slate-400">{reg.fullName}</p>
              </div>
              <span className="text-[10px] bg-amber-500/10 text-amber-400 px-2 py-1 rounded border border-amber-500/20 font-bold">تجريبي</span>
            </div>
            <div className="flex flex-col gap-1 text-xs mb-3 bg-slate-900 p-2 rounded-lg">
              <span className="text-cyan-400" dir="ltr">{reg.email}</span>
              <span className="text-emerald-400" dir="ltr">{reg.phone}</span>
            </div>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/[0.04]">
              <span className="text-[10px] font-mono text-slate-500">{reg.licenseKey}</span>
              <button 
                onClick={() => onUpgrade(reg)}
                className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
              >
                <ArrowUpCircleIcon className="w-3.5 h-3.5" />
                عزل وترقية
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
