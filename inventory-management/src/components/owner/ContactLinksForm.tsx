import React from "react";
import { PhoneIcon } from "@heroicons/react/24/outline";

interface ContactLinksFormProps {
  show: boolean;
  whatsappLink: string;
  setWhatsappLink: (v: string) => void;
  facebookLink: string;
  setFacebookLink: (v: string) => void;
  vodafoneCashNumber: string;
  setVodafoneCashNumber: (v: string) => void;
  onSave: (e: React.FormEvent) => void;
  onClose: () => void;
  loading: boolean;
}

export default function ContactLinksForm({
  show, whatsappLink, setWhatsappLink, facebookLink, setFacebookLink, vodafoneCashNumber, setVodafoneCashNumber, onSave, onClose, loading
}: ContactLinksFormProps) {
  if (!show) return null;

  return (
    <div className="bg-slate-900/50 backdrop-blur-xl border border-emerald-500/30 p-6 rounded-2xl shadow-lg shadow-emerald-500/5 owner-stagger-fade">
      <div className="flex items-center gap-2 mb-4 text-emerald-400">
        <PhoneIcon className="w-5 h-5" />
        <h3 className="font-bold">روابط التواصل للمبيعات والدعم</h3>
      </div>
      <p className="text-slate-400 text-xs mb-4">هذه الروابط ستظهر في صفحة الهبوط للزوار لطلب النسخ التجريبية.</p>
      
      <form onSubmit={onSave} className="space-y-4">
        <div>
          <label className="block text-slate-400 text-xs mb-1.5">رقم واتساب (مع رمز الدولة)</label>
          <input 
            type="text" 
            dir="ltr"
            placeholder="مثال: 201026040854"
            value={whatsappLink}
            onChange={(e) => setWhatsappLink(e.target.value)}
            className="w-full bg-slate-950 border border-white/[0.06] rounded-xl px-4 py-2.5 text-white text-left focus:outline-none focus:border-emerald-500 transition-colors"
          />
        </div>
        <div>
          <label className="block text-slate-400 text-xs mb-1.5">رابط فيسبوك أو اليوزرنيم</label>
          <input 
            type="text" 
            dir="ltr"
            placeholder="مثال: qedar.tech"
            value={facebookLink}
            onChange={(e) => setFacebookLink(e.target.value)}
            className="w-full bg-slate-950 border border-white/[0.06] rounded-xl px-4 py-2.5 text-white text-left focus:outline-none focus:border-emerald-500 transition-colors"
          />
        </div>
        <div>
          <label className="block text-slate-400 text-xs mb-1.5">رقم فودافون كاش (لاستقبال الاشتراكات)</label>
          <input 
            type="text" 
            dir="ltr"
            placeholder="مثال: 01012345678"
            value={vodafoneCashNumber}
            onChange={(e) => setVodafoneCashNumber(e.target.value)}
            className="w-full bg-slate-950 border border-white/[0.06] rounded-xl px-4 py-2.5 text-white text-left focus:outline-none focus:border-emerald-500 transition-colors"
          />
        </div>
        <div className="flex gap-3 pt-2">
          <button 
            type="button"
            onClick={onClose}
            className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition-colors"
          >
            إلغاء
          </button>
          <button 
            type="submit"
            disabled={loading}
            className="flex-1 py-2 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 flex justify-center items-center gap-2"
          >
            {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : "حفظ وتحديث"}
          </button>
        </div>
      </form>
    </div>
  );
}
