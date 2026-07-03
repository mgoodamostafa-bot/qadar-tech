import React from "react";
import { 
  CheckCircleIcon, XCircleIcon, KeyIcon, CalendarIcon, 
  EllipsisVerticalIcon, ArrowUpTrayIcon, DocumentDuplicateIcon,
  PencilIcon, ShieldCheckIcon, TrashIcon
} from "@heroicons/react/24/outline";

interface LicenseTableProps {
  licenses: any[];
  plans: any[];
  onToggleStatus: (license: any) => void;
  onExtendTrial: (license: any, days: number) => void;
  onMakePermanent: (license: any) => void;
  onDelete: (id: string, name: string) => void;
  onEdit: (license: any) => void;
  onCopyLink: (license: any) => void;
  onAutoDeploy: (license: any) => void;
  onChangePlan: (license: any, planId: string) => void;
  getRemainingDays: (license: any) => string;
  deployingId: string | null;
}

export default function LicenseTable({
  licenses,
  plans,
  onToggleStatus,
  onExtendTrial,
  onMakePermanent,
  onDelete,
  onEdit,
  onCopyLink,
  onAutoDeploy,
  onChangePlan,
  getRemainingDays,
  deployingId
}: LicenseTableProps) {
  const [openMenuId, setOpenMenuId] = React.useState<string | null>(null);

  const getPlanName = (id: string) => {
    return plans.find(p => p.id === id)?.name || id;
  };

  return (
    <div className="hidden lg:block overflow-x-auto bg-slate-900/50 backdrop-blur-xl border border-white/[0.06] rounded-2xl owner-stagger-fade">
      <table className="w-full text-right text-sm">
        <thead className="bg-slate-950/80 border-b border-white/[0.06] text-xs font-semibold text-slate-400">
          <tr>
            <th className="p-4 rounded-tr-2xl">العميل والمفتاح</th>
            <th className="p-4">الباقة السحابية</th>
            <th className="p-4 text-center">النوع والحالة</th>
            <th className="p-4 text-center">الصلاحية</th>
            <th className="p-4 text-center rounded-tl-2xl">إجراءات سريعة</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.04]">
          {licenses.map((lic) => {
            const remaining = getRemainingDays(lic);
            const isActive = lic.status === "active";
            const isExpired = remaining === "منتهي";
            const isTrial = lic.licenseType === "trial";
            
            return (
              <tr key={lic.id || lic.licenseKey} className="hover:bg-white/[0.02] transition-colors group">
                <td className="p-4">
                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-white text-sm">{lic.clientName}</span>
                    <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-mono bg-slate-950 px-2 py-0.5 rounded border border-white/[0.04] w-fit">
                      <KeyIcon className="w-3 h-3" />
                      {lic.licenseKey}
                    </div>
                    {lic.storeDomain ? (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <a 
                          href={`https://${lic.storeDomain}.qedar.tech`} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20 hover:border-cyan-400/40 transition-colors"
                          dir="ltr"
                        >
                          🔗 {lic.storeDomain}.qedar.tech
                        </a>
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-600 mt-0.5">— بدون رابط مخصص</span>
                    )}
                  </div>
                </td>
                <td className="p-4">
                  <select 
                    value={lic.planId || "basic"}
                    onChange={(e) => onChangePlan(lic, e.target.value)}
                    className="bg-slate-950 border border-white/[0.06] text-white text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-cyan-500 transition-colors cursor-pointer hover:bg-slate-800"
                  >
                    {plans.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </td>
                <td className="p-4 text-center">
                  <div className="flex flex-col items-center gap-1.5">
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${isTrial ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'}`}>
                      {lic.licenseType === "trial" ? "تجريبية" : lic.licenseType === "subscription" ? "اشتراك مؤقت" : "دائم"}
                    </span>
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full flex items-center gap-1 ${isActive && !isExpired ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
                      {isActive && !isExpired ? <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> : null}
                      {isActive ? "نشط" : "متوقف"}
                    </span>
                  </div>
                </td>
                <td className="p-4 text-center">
                  <div className={`font-bold text-sm ${isExpired ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {remaining}
                  </div>
                  {isTrial && !isExpired && (
                    <div className="w-16 h-1 bg-slate-800 rounded-full mx-auto mt-1 overflow-hidden">
                      <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${Math.min(100, (parseInt(remaining) / 14) * 100)}%` }}></div>
                    </div>
                  )}
                </td>
                <td className="p-4">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => onEdit(lic)}
                      title="تعديل بيانات العميل"
                      className="p-2 bg-slate-800 hover:bg-cyan-600 text-cyan-400 hover:text-white rounded-lg transition-colors border border-white/[0.04] hover:border-cyan-500"
                    >
                      <PencilIcon className="w-4 h-4" />
                    </button>
                    
                    <button
                      onClick={() => onAutoDeploy(lic)}
                      disabled={deployingId === (lic.id || lic.licenseKey)}
                      title="رفع وتحديث الاستضافة"
                      className="p-2 bg-slate-800 hover:bg-cyan-600 text-white rounded-lg transition-colors border border-white/[0.04] hover:border-cyan-500 disabled:opacity-50"
                    >
                      {deployingId === (lic.id || lic.licenseKey) ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      ) : (
                        <ArrowUpTrayIcon className="w-4 h-4" />
                      )}
                    </button>
                    
                    <div className="relative">
                      <button
                        onClick={() => setOpenMenuId(openMenuId === lic.id ? null : lic.id)}
                        className="p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors border border-white/[0.04]"
                      >
                        <EllipsisVerticalIcon className="w-4 h-4" />
                      </button>
                      
                      {/* Dropdown Menu */}
                      {openMenuId === lic.id && (
                        <div className="absolute left-0 top-full mt-1 w-48 bg-slate-800 border border-white/[0.08] rounded-xl shadow-xl z-10 py-1 overflow-hidden">
                          <button onClick={() => { onCopyLink(lic); setOpenMenuId(null); }} className="w-full text-right px-4 py-2 text-xs text-white hover:bg-slate-700 flex items-center gap-2">
                            <DocumentDuplicateIcon className="w-4 h-4 text-blue-400" /> نسخ رابط التفعيل
                          </button>
                          <button onClick={() => { onToggleStatus(lic); setOpenMenuId(null); }} className="w-full text-right px-4 py-2 text-xs text-white hover:bg-slate-700 flex items-center gap-2 border-t border-slate-700/50">
                            {isActive ? <XCircleIcon className="w-4 h-4 text-rose-400" /> : <CheckCircleIcon className="w-4 h-4 text-emerald-400" />}
                            {isActive ? "إيقاف الترخيص" : "تفعيل الترخيص"}
                          </button>
                          
                          {isTrial && (
                            <>
                              <button onClick={() => { onExtendTrial(lic, 7); setOpenMenuId(null); }} className="w-full text-right px-4 py-2 text-xs text-white hover:bg-slate-700 flex items-center gap-2">
                                <CalendarIcon className="w-4 h-4 text-emerald-400" /> تمديد 7 أيام
                              </button>
                              <button onClick={() => { onMakePermanent(lic); setOpenMenuId(null); }} className="w-full text-right px-4 py-2 text-xs text-white hover:bg-slate-700 flex items-center gap-2">
                                <ShieldCheckIcon className="w-4 h-4 text-emerald-400" /> ترخيص {lic.licenseType === "trial" ? "تجريبي" : lic.licenseType === "subscription" ? "مؤقت" : "دائم"}
                              </button>
                            </>
                          )}
                          
                          <button onClick={() => { onDelete(lic.id, lic.clientName); setOpenMenuId(null); }} className="w-full text-right px-4 py-2 text-xs text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 border-t border-slate-700/50">
                            <TrashIcon className="w-4 h-4" /> حذف نهائي
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
