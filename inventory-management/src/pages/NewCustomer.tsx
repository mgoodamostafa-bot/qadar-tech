import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { Customer } from "../data/types";

const INITIAL_FORM_DATA = {
  name: "",
  phone: "",
  email: "",
  address: "",
  customerType: "retail" as "retail" | "wholesale" | "vip",
  notes: "",
};

export default function NewCustomer() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { state, addCustomer, updateCustomer } = useApp();
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [existingCustomer, setExistingCustomer] = useState<Customer | null>(null);

  useEffect(() => {
    if (id) {
      const cust = state.customers.find((c) => c.id === id);
      if (cust) {
        setExistingCustomer(cust);
        setFormData({
          name: cust.name,
          phone: cust.phone || "",
          email: cust.email || "",
          address: cust.address || "",
          customerType: cust.customerType || "retail",
          notes: cust.notes || "",
        });
      } else {
        showToast("error", "العميل غير موجود");
        navigate("/customers");
      }
    } else {
      setExistingCustomer(null);
      setFormData(INITIAL_FORM_DATA);
    }
  }, [id, state.customers, navigate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (existingCustomer) {
      updateCustomer({ ...existingCustomer, ...formData });
      showToast("success", "تم تحديث بيانات العميل بنجاح");
      navigate("/customers");
    } else {
      addCustomer({
        ...formData,
        balance: 0,
        loyaltyPoints: 0,
        totalPurchases: 0,
        visitCount: 0,
      });
      showToast("success", "تم الحفظ بنجاح!");
      setFormData(INITIAL_FORM_DATA);
    }
  };

  return (
    <div className="space-y-6 pb-24 sm:pb-6 relative" dir="rtl">
      

      {/* Main Form Container */}
      <div className="w-full mx-auto px-4">
        <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="space-y-4">
            
            {/* Customer Name */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">اسم العميل *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
                placeholder="أدخل الاسم الثنائي أو الثلاثي"
              />
            </div>

            {/* Phone & Email (2-Column Grid) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">البريد الإلكتروني</label>
                <input
                  type="email"
                  dir="ltr"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white text-left"
                  placeholder="example@mail.com"
                />
              </div>
            </div>

            {/* Address */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">العنوان</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
                placeholder="العنوان التفصيلي للعميل"
              />
            </div>

            {/* Customer Type */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">نوع العميل</label>
              <select
                value={formData.customerType}
                onChange={(e) => setFormData({ ...formData, customerType: e.target.value as any })}
                className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
              >
                <option value="retail">تجزئة</option>
                <option value="wholesale">جملة</option>
                <option value="vip">VIP</option>
              </select>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">ملاحظات</label>
              <textarea
                rows={3}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
                placeholder="أي ملاحظات إضافية عن العميل..."
              />
            </div>
          </div>

          {/* Sticky Actions Footer */}
          <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 p-4 z-10 
                          flex items-center gap-3 sm:static sm:p-0 sm:border-t-0 sm:bg-transparent justify-end">
            <Link
              to="/customers"
              className="flex-1 sm:flex-initial px-6 py-2.5 border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors text-center text-slate-700 text-sm font-semibold"
            >
              إلغاء
            </Link>
            <button
              type="submit"
              className="flex-1 sm:flex-initial px-8 py-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors font-bold text-sm shadow-md"
            >
              {existingCustomer ? "تحديث العميل" : "إضافة العميل"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

