import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { Supplier } from "../data/types";

const INITIAL_FORM_DATA = {
  name: "",
  phone: "",
  address: "",
};

export default function NewSupplier() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { state, addSupplier, updateSupplier } = useApp();
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [existingSupplier, setExistingSupplier] = useState<Supplier | null>(null);

  useEffect(() => {
    if (id) {
      const supp = state.suppliers.find((s) => s.id === id);
      if (supp) {
        setExistingSupplier(supp);
        setFormData({
          name: supp.name,
          phone: supp.phone || "",
          address: supp.address || "",
        });
      } else {
        showToast("error", "المورد غير موجود");
        navigate("/suppliers");
      }
    } else {
      setExistingSupplier(null);
      setFormData(INITIAL_FORM_DATA);
    }
  }, [id, state.suppliers, navigate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (existingSupplier) {
      updateSupplier({ ...existingSupplier, ...formData });
      showToast("success", "تم تحديث بيانات المورد بنجاح");
      navigate("/suppliers");
    } else {
      addSupplier({ ...formData, balance: 0, createdAt: new Date().toISOString() });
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
            
            {/* Supplier Name */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">اسم المورد *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
                placeholder="أدخل اسم الشركة أو المورد"
              />
            </div>

            {/* Supplier Phone */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">رقم الهاتف</label>
              <input
                type="tel"
                dir="ltr"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white text-left font-medium"
                placeholder="01xxxxxxxxx"
              />
            </div>

            {/* Address */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">العنوان</label>
              <textarea
                rows={3}
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
                placeholder="أدخل عنوان المورد..."
              />
            </div>
          </div>

          {/* Sticky Actions Footer */}
          <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 p-4 z-10 
                          flex items-center gap-3 sm:static sm:p-0 sm:border-t-0 sm:bg-transparent justify-end">
            <Link
              to="/suppliers"
              className="flex-1 sm:flex-initial px-6 py-2.5 border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors text-center text-slate-700 text-sm font-semibold"
            >
              إلغاء
            </Link>
            <button
              type="submit"
              className="flex-1 sm:flex-initial px-8 py-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors font-bold text-sm shadow-md"
            >
              {existingSupplier ? "تحديث المورد" : "إضافة المورد"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

