import React from "react";
import { 
  CheckCircleIcon, XCircleIcon, KeyIcon, CalendarIcon, 
  EllipsisVerticalIcon, ArrowUpTrayIcon, DocumentDuplicateIcon,
  PencilIcon, ShieldCheckIcon, TrashIcon
} from "@heroicons/react/24/outline";

interface LicenseCardsProps {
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

export default function LicenseCards({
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
}: LicenseCardsProps) {
  const [openMenuId, setOpenMenuId] = React.useState<string | null>(null);

  const getPlanName = (id: string) => {
    return plans.find(p => p.id === id)?.name || id;
  };

  return (
    <div className="space-y-4 lg:hidden owner-stagger-fade">
      {licenses.map((lic) => {
        const remaining = getRemainingDays(lic);
        const isActive = lic.status === "active";
        const isExpired = remaining === "منتهي";
        const isTrial = lic.licenseType === "trial";
        const statusColor = !isActive || isExpired ? "bg-rose-500" : "bg-emerald-500";
        
        return (
          <div key={lic.id || lic.licenseKey} className="bg-slate-900/50 backdrop-blur-xl border border-white/[0.06] rounded-2xl overflow-hidden relative">
            {/* Status indicator strip */}
            <div className={`absolute top-0 left-0 right-0 h-1 ${statusColor} opacity-80`}></div>
            
            <div className="p-4">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h4 className="text-white font-bold text-sm mb-1">{lic.clientName}</h4>
                  <div className="flex items-center gap-1.5 text-slate-400 text-xs font-mono bg-slate-950/50 px-2 py-1 rounded-md w-fit border border-white/[0.04]">
                    <KeyIcon className="w-3 h-3" />
                    {lic.licenseKey}
                  </div>
                  {lic.storeDomain ? (
                    <a 
                      href={`https://${lic.storeDomain}.qedar.tech`} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20 w-fit mt-1 block"
                      dir="ltr"
                    >
                      🔗 {lic.storeDomain}.qedar.tech
                    </a>
                  ) : (
                    <span className="text-[10px] text-slate-600 mt-1">— بدون رابط مخصص</span>
                  )}
                </div>
                
                <div className="relative">
                  <button 
                    onClick={() => setOpenMenuId(openMenuId === lic.id ? null : lic.id)}
                    className="p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors"
                  >
                    <EllipsisVerticalIcon className="w-5 h-5" />
                  </button>
                  
                  {/* Dropdown Menu */}
                  {openMenuId === lic.id && (
                    <div className="absolute left-0 mt-1 w-48 bg-slate-800 border border-white/[0.08] rounded-xl shadow-xl z-10 py-1 overflow-hidden">
                      <button onClick={() => { onEdit(lic); setOpenMenuId(null); }} className="w-full text-right px-4 py-2.5 text-xs text-white hover:bg-slate-700 flex items-center gap-2">
                        <PencilIcon className="w-4 h-4 text-cyan-400" /> تعديل بيانات العميل
                      </button>
                      <button onClick={() => { onCopyLink(lic); setOpenMenuId(null); }} className="w-full text-right px-4 py-2.5 text-xs text-white hover:bg-slate-700 flex items-center gap-2">
                        <DocumentDuplicateIcon className="w-4 h-4 text-blue-400" /> نسخ رابط التفعيل
                      </button>
                      <button onClick={() => { onToggleStatus(lic); setOpenMenuId(null); }} className="w-full text-right px-4 py-2.5 text-xs text-white hover:bg-slate-700 flex items-center gap-2 border-t border-slate-700/50">
                        {isActive ? <XCircleIcon className="w-4 h-4 text-rose-400" /> : <CheckCircleIcon className="w-4 h-4 text-emerald-400" />}
                        {isActive ? "إيقاف الترخيص" : "تفعيل الترخيص"}
                      </button>
                      
                      {isTrial && (
                        <>
                          <button onClick={() => { onExtendTrial(lic, 7); setOpenMenuId(null); }} className="w-full text-right px-4 py-2.5 text-xs text-white hover:bg-slate-700 flex items-center gap-2">
                            <CalendarIcon className="w-4 h-4 text-emerald-400" /> تمديد 7 أيام
                          </button>
                          <button onClick={() => { onMakePermanent(lic); setOpenMenuId(null); }} className="w-full text-right px-4 py-2.5 text-xs text-white hover:bg-slate-700 flex items-center gap-2">
                            <ShieldCheckIcon className="w-4 h-4 text-emerald-400" /> ترخيص {lic.licenseType === "trial" ? "تجريبي" : lic.licenseType === "subscription" ? "مؤقت" : "دائم"}
                          </button>
                        </>
                      )}
                      
                      <button onClick={() => { onDelete(lic.id, lic.clientName); setOpenMenuId(null); }} className="w-full text-right px-4 py-2.5 text-xs text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 border-t border-slate-700/50">
                        <TrashIcon className="w-4 h-4" /> حذف نهائي
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-slate-950/30 rounded-xl p-2.5 border border-white/[0.04]">
                  <p className="text-[10px] text-slate-500 mb-1">النوع</p>
                  <p className="text-xs font-semibold text-white">
                    {lic.licenseType === "trial" ? "تجريبية" : lic.licenseType === "subscription" ? "اشتراك مؤقت" : "دائم"}
                  </p>
                </div>
                <div className="bg-slate-950/30 rounded-xl p-2.5 border border-white/[0.04]">
                  <p className="text-[10px] text-slate-500 mb-1">صلاحية</p>
                  <p className={`text-xs font-bold ${isExpired ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {remaining}
                  </p>
                </div>
                <div className="bg-slate-950/30 rounded-xl p-2.5 border border-white/[0.04] col-span-2">
                  <p className="text-[10px] text-slate-500 mb-1">تغيير الباقة السحابية</p>
                  <select 
                    value={lic.planId || "basic"}
                    onChange={(e) => onChangePlan(lic, e.target.value)}
                    className="w-full bg-slate-900 border border-white/[0.06] text-white text-xs rounded-lg p-1.5 focus:outline-none focus:border-cyan-500"
                  >
                    {plans.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              
              <button
                onClick={() => onAutoDeploy(lic)}
                disabled={deployingId === (lic.id || lic.licenseKey)}
                className="w-full py-2 bg-gradient-to-r from-slate-800 to-slate-700 hover:from-cyan-600 hover:to-blue-600 text-white text-xs font-bold rounded-xl border border-white/[0.06] transition-all flex justify-center items-center gap-2 disabled:opacity-50"
              >
                {deployingId === (lic.id || lic.licenseKey) ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <ArrowUpTrayIcon className="w-4 h-4" />
                )}
                رفع وتحديث سحابي
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
