import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { Representative } from "../data/types";

const INITIAL_FORM_DATA = {
  name: "",
  phone: "",
  commissionRate: 0,
  active: true,
  notes: "",
};

export default function NewRepresentative() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { state, addRepresentative, updateRepresentative } = useApp();
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [existingRep, setExistingRep] = useState<Representative | null>(null);

  useEffect(() => {
    if (id) {
      const reps = state.representatives || [];
      const rep = reps.find((r) => r.id === id);
      if (rep) {
        setExistingRep(rep);
        setFormData({
          name: rep.name,
          phone: rep.phone || "",
          commissionRate: rep.commissionRate || 0,
          active: rep.active ?? true,
          notes: rep.notes || "",
        });
      } else {
        showToast("error", "المندوب غير موجود");
        navigate("/representatives");
      }
    } else {
      setExistingRep(null);
      setFormData(INITIAL_FORM_DATA);
    }
  }, [id, state.representatives, navigate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (existingRep) {
      updateRepresentative({ ...existingRep, ...formData });
      showToast("success", "تم تحديث بيانات المندوب بنجاح");
      navigate("/representatives");
    } else {
      addRepresentative(formData);
      showToast("success", "تم الحفظ بنجاح!");
      setFormData(INITIAL_FORM_DATA);
    }
  };

  return (
    <div className="space-y-6 pb-24 sm:pb-6 relative" dir="rtl">
      

      {/* Main Form Container */}
      <div className="max-w-xl mx-auto px-4">
        <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="space-y-4">
            
            {/* Rep Name */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">اسم المندوب *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                placeholder="أدخل اسم المندوب الثنائي أو الثلاثي"
              />
            </div>

            {/* Rep Phone */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">رقم الهاتف *</label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-left font-medium"
                placeholder="01xxxxxxxxx"
                dir="ltr"
              />
            </div>

            {/* Commission Rate */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">نسبة العمولة % (اختياري)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={formData.commissionRate}
                onChange={(e) => setFormData({ ...formData, commissionRate: Number(e.target.value) })}
                className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-left font-bold"
              />
              <p className="text-xs text-slate-400 mt-1">اجعلها 0 إذا كان المندوب يعمل باليومية ولا يأخذ نسبة من الفاتورة.</p>
            </div>

            {/* Active Switch */}
            <div className="flex items-center gap-3 p-3 border border-slate-200 rounded-xl bg-slate-50/50">
              <input
                type="checkbox"
                id="activeStatus"
                checked={formData.active}
                onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500"
              />
              <label htmlFor="activeStatus" className="text-sm font-semibold text-slate-700 cursor-pointer select-none">
                المندوب نشط وصالح للعمليات
              </label>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">ملاحظات</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                rows={3}
                placeholder="أدخل أي ملاحظات..."
              />
            </div>
          </div>

          {/* Sticky Actions Footer */}
          <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 p-4 z-10 
                          flex items-center gap-3 sm:static sm:p-0 sm:border-t-0 sm:bg-transparent justify-end">
            <Link
              to="/representatives"
              className="flex-1 sm:flex-initial px-6 py-2.5 border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors text-center text-slate-700 text-sm font-semibold"
            >
              إلغاء
            </Link>
            <button
              type="submit"
              className="flex-1 sm:flex-initial px-8 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors font-bold text-sm shadow-md"
            >
              {existingRep ? "حفظ التعديلات" : "إضافة المندوب"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

