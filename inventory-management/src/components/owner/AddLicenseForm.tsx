import React from "react";
import { PlusIcon } from "@heroicons/react/24/outline";

interface AddLicenseFormProps {
  show: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  newClientName: string;
  setNewClientName: (v: string) => void;
  newLicenseKey: string;
  setNewLicenseKey: (v: string) => void;
  newLicenseType: string;
  setNewLicenseType: (v: string) => void;
  newTrialDays: number;
  setNewTrialDays: (v: number) => void;
  newFirebaseConfig: string;
  setNewFirebaseConfig: (v: string) => void;
  newPlanId: string;
  setNewPlanId: (v: string) => void;
  newStoreDomain: string;
  setNewStoreDomain: (v: string) => void;
  plans: any[];
  generateKey: () => void;
  loading: boolean;
}

export default function AddLicenseForm({
  show, onClose, onSubmit,
  newClientName, setNewClientName,
  newLicenseKey, setNewLicenseKey,
  newLicenseType, setNewLicenseType,
  newTrialDays, setNewTrialDays,
  newFirebaseConfig, setNewFirebaseConfig,
  newPlanId, setNewPlanId,
  newStoreDomain, setNewStoreDomain,
  plans, generateKey, loading
}: AddLicenseFormProps) {
  if (!show) return null;

  return (
    <div className="bg-slate-900/50 backdrop-blur-xl border border-cyan-500/30 p-6 rounded-2xl shadow-lg shadow-cyan-500/5 owner-stagger-fade">
      <div className="flex justify-between items-center mb-6 border-b border-white/[0.06] pb-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <PlusIcon className="w-5 h-5 text-cyan-400" />
          إضافة مشترك جديد
        </h3>
        <button onClick={onClose} className="text-sm font-bold text-slate-400 hover:text-white bg-slate-800 px-3 py-1.5 rounded-lg">إلغاء</button>
      </div>

      <form onSubmit={onSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">اسم العميل / المتجر</label>
              <input 
                type="text" 
                value={newClientName}
                onChange={e => setNewClientName(e.target.value)}
                placeholder="مثال: سوبر ماركت الأمل"
                className="w-full bg-slate-950 border border-white/[0.06] text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-500 transition-colors"
                required
              />
            </div>

            <div>
              <label className="block text-slate-400 text-xs mb-1.5">النطاق المخصص (Subdomain)</label>
              <div className="relative">
                <input 
                  type="text" 
                  value={newStoreDomain}
                  onChange={e => setNewStoreDomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                  placeholder="مثال: engmostafa"
                  dir="ltr"
                  className="w-full bg-slate-950 border border-white/[0.06] text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-500 transition-colors pl-24"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xs pointer-events-none" dir="ltr">.qedar.tech</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">يجب أن يكون حروف إنجليزية وأرقام فقط (اختياري)</p>
            </div>
            
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">مفتاح الترخيص (رقم متسلسل)</label>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={newLicenseKey}
                  onChange={e => setNewLicenseKey(e.target.value)}
                  dir="ltr"
                  className="w-full bg-slate-950 border border-white/[0.06] text-white rounded-xl px-4 py-2.5 text-sm text-left focus:outline-none focus:border-cyan-500 transition-colors"
                  required
                />
                <button 
                  type="button"
                  onClick={generateKey}
                  disabled={!newClientName}
                  className="px-4 bg-slate-800 hover:bg-slate-700 text-cyan-400 text-xs font-bold rounded-xl transition-colors disabled:opacity-50 whitespace-nowrap border border-white/[0.04]"
                >
                  توليد
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 text-xs mb-1.5">نوع الترخيص</label>
                <select 
                  value={newLicenseType}
                  onChange={e => setNewLicenseType(e.target.value)}
                  className="w-full bg-slate-950 border border-white/[0.06] text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-500 transition-colors"
                >
                  <option value="trial">تجريبي (مؤقت)</option>
                  <option value="subscription">اشتراك مؤقت (شهري/سنوي)</option>
                  <option value="permanent">دائم (مدى الحياة)</option>
                </select>
              </div>
              
              {(newLicenseType === "trial" || newLicenseType === "subscription") && (
                <div>
                  <label className="block text-slate-400 text-xs mb-1.5">عدد الأيام</label>
                  <input 
                    type="number" 
                    value={newTrialDays}
                    onChange={e => setNewTrialDays(Number(e.target.value))}
                    min="1"
                    className="w-full bg-slate-950 border border-white/[0.06] text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-500 transition-colors"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-slate-400 text-xs mb-1.5">اختيار الباقة</label>
              <select 
                value={newPlanId}
                onChange={e => setNewPlanId(e.target.value)}
                className="w-full bg-slate-950 border border-white/[0.06] text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-500 transition-colors"
              >
                {plans.map(p => (
                  <option key={p.id} value={p.id}>{p.name} - ({p.priceYear} ج.م/سنة)</option>
                ))}
              </select>
            </div>
          </div>
          
          <div>
            <label className="block text-slate-400 text-xs mb-1.5">إعدادات قاعدة البيانات (Firebase Config)</label>
            <textarea 
              value={newFirebaseConfig}
              onChange={e => setNewFirebaseConfig(e.target.value)}
              placeholder="ألصق كود firebaseConfig هنا..."
              dir="ltr"
              className="w-full h-full min-h-[160px] bg-slate-950 border border-white/[0.06] text-emerald-400 font-mono text-xs rounded-xl px-4 py-3 focus:outline-none focus:border-cyan-500 text-left transition-colors resize-none"
              required
            />
          </div>
        </div>
        
        <div className="mt-6 flex justify-end">
          <button 
            type="submit"
            disabled={loading}
            className="w-full md:w-auto px-10 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50 flex justify-center items-center gap-2"
          >
            {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : "حفظ وتوليد رابط التفعيل"}
          </button>
        </div>
      </form>
    </div>
  );
}
