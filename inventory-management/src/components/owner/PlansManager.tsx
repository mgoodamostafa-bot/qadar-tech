import React from "react";
import { XMarkIcon, TagIcon, PlusIcon } from "@heroicons/react/24/outline";

interface PlansManagerProps {
  show: boolean;
  onClose: () => void;
  plans: any[];
  showPricingSection: boolean;
  onTogglePricingSection: (val: boolean) => void;
  editingPlan: any | null;
  onEditPlanClick: (plan: any) => void;
  onSavePlan: (e: React.FormEvent) => void;
  planName: string; setPlanName: (v: string) => void;
  planDesc: string; setPlanDesc: (v: string) => void;
  planPriceMonth: number; setPlanPriceMonth: (v: number) => void;
  planPriceYear: number; setPlanPriceYear: (v: number) => void;
  planPriceLifetime: number; setPlanPriceLifetime: (v: number) => void;
  planFeaturesText: string; setPlanFeaturesText: (v: string) => void;
  planPopular: boolean; setPlanPopular: (v: boolean) => void;
  planVisible: boolean; setPlanVisible: (v: boolean) => void;
  planStatus: string; setPlanStatus: (v: string) => void;
  planGradient: string; setPlanGradient: (v: string) => void;
  loading: boolean;
}

export default function PlansManager({
  show, onClose, plans, showPricingSection, onTogglePricingSection,
  editingPlan, onEditPlanClick, onSavePlan,
  planName, setPlanName, planDesc, setPlanDesc,
  planPriceMonth, setPlanPriceMonth, planPriceYear, setPlanPriceYear, planPriceLifetime, setPlanPriceLifetime,
  planFeaturesText, setPlanFeaturesText, planPopular, setPlanPopular,
  planVisible, setPlanVisible, planStatus, setPlanStatus,
  planGradient, setPlanGradient, loading
}: PlansManagerProps) {
  if (!show) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-white/[0.08] rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto shadow-2xl shadow-violet-500/10">
        <div className="sticky top-0 bg-slate-900/90 backdrop-blur px-6 py-4 border-b border-white/[0.06] flex justify-between items-center z-10">
          <div className="flex items-center gap-3">
            <TagIcon className="w-6 h-6 text-violet-400" />
            <div>
              <h3 className="text-lg font-bold text-white">إدارة باقات الأسعار</h3>
              <p className="text-[10px] text-slate-400">تعديل باقات التسعير المعروضة في صفحة الهبوط والتطبيق</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer bg-slate-950 px-3 py-1.5 rounded-lg border border-white/[0.04]">
              <span className="text-xs text-slate-300 font-bold">عرض التسعير بالهبوط:</span>
              <div className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${showPricingSection ? 'bg-cyan-500' : 'bg-slate-700'}`}>
                <input 
                  type="checkbox" 
                  className="sr-only" 
                  checked={showPricingSection} 
                  onChange={(e) => onTogglePricingSection(e.target.checked)}
                />
                <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${showPricingSection ? 'translate-x-1' : 'translate-x-4'}`} />
              </div>
            </label>
            <button onClick={onClose} className="p-2 text-slate-400 hover:text-white bg-slate-800 rounded-xl transition-colors">
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6">
          {!editingPlan ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {plans.map((p, i) => (
                <div key={p.id || i} className={`relative bg-slate-950 rounded-2xl p-5 border ${p.popular ? 'border-cyan-500/50' : 'border-white/[0.06]'} flex flex-col`}>
                  {p.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-[10px] font-bold px-3 py-1 rounded-full">
                      الأكثر طلباً
                    </div>
                  )}
                  <div className={`absolute top-0 right-0 w-full h-2 rounded-t-2xl bg-gradient-to-l ${p.gradient || 'from-slate-500 to-slate-600'} opacity-80`}></div>
                  <h4 className="font-bold text-white text-lg mt-2">{p.name}</h4>
                  <div className="text-cyan-400 font-black text-2xl mt-2">{p.priceMonth} <span className="text-sm font-normal text-slate-400">ج.م/شهر</span></div>
                  <p className="text-[10px] text-slate-500 mt-1">{p.visible ? "مرئي" : "مخفي"} | {p.status}</p>
                  
                  <ul className="mt-4 space-y-2 flex-1 text-xs text-slate-300">
                    {p.features?.slice(0, 4).map((f: string, idx: number) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-500/50"></span> {f}
                      </li>
                    ))}
                    {p.features?.length > 4 && <li className="text-slate-500 italic">+{p.features.length - 4} مميزات أخرى...</li>}
                  </ul>

                  <button
                    onClick={() => onEditPlanClick(p)}
                    className="w-full mt-5 py-2 bg-slate-900 hover:bg-slate-800 border border-white/[0.04] text-cyan-400 text-xs font-bold rounded-xl transition-colors"
                  >
                    تعديل الباقة
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <form onSubmit={onSavePlan} className="bg-slate-950 p-6 rounded-2xl border border-white/[0.04] animate-in fade-in slide-in-from-bottom-4">
              <div className="flex justify-between items-center mb-6 border-b border-white/[0.04] pb-4">
                <h4 className="text-cyan-400 font-bold text-lg">تعديل باقة: {editingPlan.name}</h4>
                <button type="button" onClick={() => onEditPlanClick(null)} className="text-xs text-slate-400 hover:text-white">العودة للباقات</button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-slate-400 text-xs mb-1.5">اسم الباقة</label>
                    <input type="text" value={planName} onChange={e => setPlanName(e.target.value)} className="w-full bg-slate-900 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500" required />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-xs mb-1.5">وصف قصير</label>
                    <input type="text" value={planDesc} onChange={e => setPlanDesc(e.target.value)} className="w-full bg-slate-900 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500" />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-slate-400 text-[10px] mb-1.5">السعر الشهري</label>
                      <input type="number" value={planPriceMonth} onChange={e => setPlanPriceMonth(Number(e.target.value))} className="w-full bg-slate-900 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500" required />
                    </div>
                    <div>
                      <label className="block text-slate-400 text-[10px] mb-1.5">السعر السنوي</label>
                      <input type="number" value={planPriceYear} onChange={e => setPlanPriceYear(Number(e.target.value))} className="w-full bg-slate-900 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500" required />
                    </div>
                    <div>
                      <label className="block text-slate-400 text-[10px] mb-1.5">سعر مدى الحياة</label>
                      <input type="number" value={planPriceLifetime} onChange={e => setPlanPriceLifetime(Number(e.target.value))} className="w-full bg-slate-900 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500" />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <label className="flex items-center gap-2 cursor-pointer bg-slate-900 p-3 rounded-xl border border-white/[0.04]">
                      <input type="checkbox" checked={planPopular} onChange={e => setPlanPopular(e.target.checked)} className="rounded border-slate-700 bg-slate-800 text-cyan-500 focus:ring-cyan-500/20" />
                      <span className="text-xs text-white font-bold">وسام "الأكثر طلباً"</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer bg-slate-900 p-3 rounded-xl border border-white/[0.04]">
                      <input type="checkbox" checked={planVisible} onChange={e => setPlanVisible(e.target.checked)} className="rounded border-slate-700 bg-slate-800 text-emerald-500 focus:ring-emerald-500/20" />
                      <span className="text-xs text-white font-bold">مرئي للعملاء (تفعيل)</span>
                    </label>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-slate-400 text-xs mb-1.5">المميزات (كل ميزة في سطر)</label>
                    <textarea 
                      value={planFeaturesText} 
                      onChange={e => setPlanFeaturesText(e.target.value)} 
                      className="w-full h-32 bg-slate-900 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500 resize-none leading-relaxed" 
                      required 
                    />
                  </div>
                  
                  <div>
                    <label className="block text-slate-400 text-xs mb-1.5">لون التدرج (Tailwind classes)</label>
                    <select 
                      value={planGradient} 
                      onChange={e => setPlanGradient(e.target.value)} 
                      className="w-full bg-slate-900 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500"
                    >
                      <option value="from-slate-500 to-slate-600">رمادي داكن</option>
                      <option value="from-cyan-500 to-blue-600">سماوي / أزرق</option>
                      <option value="from-emerald-400 to-green-500">أخضر زمردي</option>
                      <option value="from-violet-500 to-purple-600">بنفسجي</option>
                      <option value="from-amber-400 to-orange-500">برتقالي / ذهبي</option>
                      <option value="from-rose-400 to-pink-500">وردي</option>
                    </select>
                    <div className={`h-2 w-full mt-2 rounded-full bg-gradient-to-r ${planGradient}`}></div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button type="submit" disabled={loading} className="px-8 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50 flex items-center gap-2">
                  {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : "حفظ الباقة سحابياً"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
