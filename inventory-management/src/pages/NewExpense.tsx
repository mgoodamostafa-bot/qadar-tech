import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowRightIcon, CurrencyDollarIcon } from "@heroicons/react/24/outline";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { Expense } from "../data/types";

const EXPENSE_TYPES = [
  { value: "rent", label: "إيجار" },
  { value: "salary", label: "رواتب" },
  { value: "utilities", label: "فواتير" },
  { value: "maintenance", label: "صيانة" },
  { value: "supplies", label: "مستلزمات" },
  { value: "marketing", label: "تسويق" },
  { value: "other", label: "أخرى" },
];

const INITIAL_FORM_DATA = {
  type: "other" as Expense["type"],
  amount: "",
  description: "",
  date: new Date().toISOString().split("T")[0],
};

export default function NewExpense() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { state, addExpense, updateExpense } = useApp();
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [existingExpense, setExistingExpense] = useState<Expense | null>(null);

  useEffect(() => {
    if (id) {
      const exp = state.expenses.find((e) => e.id === id);
      if (exp) {
        setExistingExpense(exp);
        setFormData({
          type: exp.type,
          amount: exp.amount.toString(),
          description: exp.description || "",
          date: exp.date.split("T")[0],
        });
      } else {
        showToast("error", "المصروف غير موجود");
        navigate("/expenses");
      }
    } else {
      setExistingExpense(null);
      setFormData({
        ...INITIAL_FORM_DATA,
        date: new Date().toISOString().split("T")[0],
      });
    }
  }, [id, state.expenses, navigate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.amount || Number(formData.amount) <= 0) {
      showToast("error", "يرجى إدخال المبلغ بشكل صحيح");
      return;
    }

    const expenseData = {
      type: formData.type,
      amount: Number(formData.amount),
      description: formData.description,
      date: formData.date,
      createdBy: state.currentUser?.name || "نظام",
    };

    if (existingExpense) {
      updateExpense({ ...existingExpense, ...expenseData });
      showToast("success", "تم تحديث المصروف بنجاح");
      navigate("/expenses");
    } else {
      addExpense(expenseData);
      showToast("success", "تم الحفظ بنجاح!");
      setFormData({
        ...INITIAL_FORM_DATA,
        date: new Date().toISOString().split("T")[0],
      });
    }
  };

  return (
    <div className="space-y-6 pb-24 sm:pb-6 relative" dir="rtl">
      

      {/* Main Form Container */}
      <div className="w-full mx-auto px-4">
        <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="space-y-4">
            
            {/* Type & Amount (2-Column Grid) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">نوع المصروف *</label>
                <select
                  required
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
                >
                  {EXPENSE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">المبلغ *</label>
                <div className="relative">
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className="w-full pl-16 pr-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white text-left font-bold"
                    placeholder="0.00"
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-450">
                    {state.settings.currencySymbol || "ج.م"}
                  </span>
                </div>
              </div>
            </div>

            {/* Date */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">التاريخ *</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-355 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">الوصف / التفاصيل</label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
                placeholder="أدخل تفاصيل المصروف..."
              />
            </div>
          </div>

          {/* Sticky Actions Footer */}
          <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 p-4 z-10 
                          flex items-center gap-3 sm:static sm:p-0 sm:border-t-0 sm:bg-transparent justify-end">
            <Link
              to="/expenses"
              className="flex-1 sm:flex-initial px-6 py-2.5 border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors text-center text-slate-700 text-sm font-semibold"
            >
              إلغاء
            </Link>
            <button
              type="submit"
              className="flex-1 sm:flex-initial px-8 py-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors font-bold text-sm shadow-md"
            >
              {existingExpense ? "تحديث المصروف" : "إضافة المصروف"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

