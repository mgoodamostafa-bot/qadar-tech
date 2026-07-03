import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { Damage } from "../data/types";

const INITIAL_FORM_DATA = {
  productId: "",
  quantity: "" as any,
  reason: "damaged" as Damage["reason"],
  notes: "",
};

export default function NewDamage() {
  const navigate = useNavigate();
  const { state, addDamage } = useApp();
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);

  const selectedProduct = state.products.find((p) => p.id === formData.productId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) {
      showToast("error", "يرجى اختيار المنتج");
      return;
    }
    const qty = Number(formData.quantity) || 0;
    if (qty <= 0) {
      showToast("error", "الكمية يجب أن تكون أكبر من صفر");
      return;
    }

    addDamage({
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      quantity: qty,
      costPrice: selectedProduct.wholesalePrice,
      reason: formData.reason,
      notes: formData.notes,
      createdBy: state.currentUser?.name || "مدير النظام",
    });

    showToast("success", "تم الحفظ بنجاح!");
    setFormData(INITIAL_FORM_DATA);
    navigate("/damages");
  };

  return (
    <div className="space-y-6 pb-24 sm:pb-6 relative" dir="rtl">
      

      {/* Main Form Container */}
      <div className="w-full mx-auto px-4">
        <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="space-y-4">
            
            {/* Product Selection */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                المنتج <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={formData.productId}
                onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-red-550 focus:border-red-550 bg-white"
              >
                <option value="">-- اختر المنتج --</option>
                {state.products.map((p) => (
                  <option key={p.id} value={p.id} disabled={p.quantity <= 0}>
                    {p.name} (الرصيد المتاح: {p.quantity})
                  </option>
                ))}
              </select>
            </div>

            {/* Quantity & Reason (2-Column Grid) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  الكمية التالفة <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0.1"
                  step="any"
                  max={selectedProduct?.quantity || 99999}
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  onBlur={() => {
                    if (formData.quantity === "") {
                      setFormData((prev) => ({ ...prev, quantity: 1 }));
                    }
                  }}
                  className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-red-550 focus:border-red-550 bg-white text-left font-bold text-red-600"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  السبب <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value as any })}
                  className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-red-550 focus:border-red-550 bg-white"
                >
                  <option value="damaged">تالف / مكسور</option>
                  <option value="expired">منتهي الصلاحية</option>
                  <option value="lost">مفقود</option>
                </select>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">ملاحظات إضافية (اختياري)</label>
              <input
                type="text"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-red-550 focus:border-red-550 bg-white"
                placeholder="مثال: تلف بسبب سوء التخزين..."
              />
            </div>

            {/* Expected Loss Info Panel */}
            {selectedProduct && (
              <div className="bg-red-50 p-4 rounded-xl border border-red-100 space-y-1">
                <p className="text-sm text-red-800">
                  إجمالي الخسارة المتوقعة (قيمة التكلفة):{" "}
                  <strong className="text-lg">
                    {(selectedProduct.wholesalePrice * (Number(formData.quantity) || 0)).toLocaleString()}
                  </strong>{" "}
                  {state.settings.currencySymbol || "ج.م"}
                </p>
                <p className="text-xs text-red-600">سيتم خصم هذه الكمية من رصيد المنتج في المخزن فوراً.</p>
              </div>
            )}
          </div>

          {/* Sticky Actions Footer */}
          <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 p-4 z-10 
                          flex items-center gap-3 sm:static sm:p-0 sm:border-t-0 sm:bg-transparent justify-end">
            <Link
              to="/damages"
              className="flex-1 sm:flex-initial px-6 py-2.5 border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors text-center text-slate-700 text-sm font-semibold"
            >
              إلغاء
            </Link>
            <button
              type="submit"
              className="flex-1 sm:flex-initial px-8 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-750 transition-colors font-bold text-sm shadow-md"
            >
              حفظ الخصم
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

