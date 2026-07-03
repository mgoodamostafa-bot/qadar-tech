import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { User } from "../data/types";

const PERMISSIONS = [
  { value: "sales", label: "المبيعات" },
  { value: "purchases", label: "المشتريات" },
  { value: "products", label: "المنتجات" },
  { value: "customers", label: "العملاء" },
  { value: "suppliers", label: "الموردين" },
  { value: "expenses", label: "المصروفات" },
  { value: "debts", label: "الديون" },
  { value: "reports", label: "التقارير" },
  { value: "view_reports", label: "عرض التقارير" },
  { value: "settings", label: "الإعدادات" },
];

const INITIAL_FORM_DATA = {
  name: "",
  username: "",
  phone: "",
  role: "cashier" as "admin" | "manager" | "cashier" | "representative",
  password: "",
  permissions: [] as string[],
  active: true,
  representativeId: "",
};

export default function NewUser() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { state, addUser, updateUser } = useApp();
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [existingUser, setExistingUser] = useState<User | null>(null);

  useEffect(() => {
    if (id) {
      const usr = state.users.find((u) => u.id === id);
      if (usr) {
        setExistingUser(usr);
        setFormData({
          name: usr.name,
          username: usr.username,
          phone: usr.phone || "",
          role: usr.role || "cashier",
          password: "",
          permissions: usr.permissions.includes("all") ? ["all"] : usr.permissions || [],
          active: usr.active ?? true,
          representativeId: usr.representativeId || "",
        });
      } else {
        showToast("error", "المستخدم غير موجود");
        navigate("/users");
      }
    } else {
      setExistingUser(null);
      setFormData(INITIAL_FORM_DATA);
    }
  }, [id, state.users, navigate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!existingUser && !formData.password) {
      showToast("error", "يرجى إدخال كلمة المرور");
      return;
    }
    if (!formData.name || !formData.username) {
      showToast("error", "يرجى إكمال البيانات المطلوبة");
      return;
    }

    const usernameLower = formData.username.trim().toLowerCase();
    const isDuplicateUsername = state.users.some(
      (u) => u.username.toLowerCase() === usernameLower && u.id !== existingUser?.id
    );

    if (isDuplicateUsername) {
      showToast("error", "اسم المستخدم مستخدم بالفعل، يرجى اختيار اسم آخر");
      return;
    }

    const userData: any = {
      name: formData.name.trim(),
      username: formData.username.trim(),
      phone: formData.phone.trim(),
      role: formData.role,
      password: (formData.password || existingUser?.password || "").trim(),
      permissions: formData.role === "admin" ? ["all"] : formData.role === "representative" ? ["sales", "customers"] : formData.permissions,
      active: formData.active,
    };

    if (formData.role === "representative") {
      userData.representativeId = formData.representativeId;
    } else {
      userData.representativeId = null;
    }

    if (existingUser) {
      updateUser({ ...existingUser, ...userData });
      showToast("success", "تم تحديث بيانات المستخدم بنجاح");
      navigate("/users");
    } else {
      // Check quota limits
      const quotasStr = localStorage.getItem("qedar-license-quotas");
      if (quotasStr) {
        try {
          const quotas = JSON.parse(quotasStr);
          const maxUsers = quotas.maxUsers;
          if (maxUsers && state.users.length >= maxUsers) {
            showToast("error", `خطأ: تم تجاوز الحد الأقصى للمستخدمين المسموح بهم في باقتك الحالية وهو (${maxUsers} مستخدم). يرجى ترقية الاشتراك.`);
            return;
          }
        } catch (e) {
          console.warn("Failed to check user quota:", e);
        }
      }
      addUser(userData);
      showToast("success", "تم الحفظ بنجاح!");
      setFormData(INITIAL_FORM_DATA);
    }
  };

  const togglePermission = (permission: string) => {
    if (formData.permissions.includes(permission)) {
      setFormData({
        ...formData,
        permissions: formData.permissions.filter((p) => p !== permission),
      });
    } else {
      setFormData({
        ...formData,
        permissions: [...formData.permissions, permission],
      });
    }
  };

  return (
    <div className="space-y-6 pb-24 sm:pb-6 relative" dir="rtl">
      

      {/* Main Form Container */}
      <div className="w-full mx-auto px-4">
        <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="space-y-4">
            
            {/* Name & Username (2-Column Grid) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">الاسم *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
                  placeholder="الاسم الكامل"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">اسم المستخدم *</label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white text-left font-mono"
                  placeholder="username"
                  dir="ltr"
                />
              </div>
            </div>

            {/* Password & Phone (2-Column Grid) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  كلمة المرور {existingUser ? "(اتركها فارغة للإبقاء)" : "*"}
                </label>
                <input
                  type="password"
                  required={!existingUser}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white text-left font-mono"
                  placeholder="••••••••"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">رقم الهاتف</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white text-left font-medium"
                  placeholder="01xxxxxxxxx"
                  dir="ltr"
                />
              </div>
            </div>

            {/* Role */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">الدور *</label>
              <select
                required
                value={formData.role}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    role: e.target.value as any,
                    permissions: e.target.value === "representative" ? ["sales", "customers"] : formData.permissions,
                  })
                }
                className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
              >
                <option value="cashier">أمين صندوق</option>
                <option value="manager">مدير</option>
                <option value="admin">مدير النظام</option>
                <option value="representative">مندوب مبيعات</option>
              </select>
            </div>

            {/* Linked Representative (Conditional) */}
            {formData.role === "representative" && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">المندوب المربوط بالحساب *</label>
                <select
                  required
                  value={formData.representativeId}
                  onChange={(e) => setFormData({ ...formData, representativeId: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-350 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-white"
                >
                  <option value="">-- اختر ملف المندوب --</option>
                  {(state.representatives || []).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-400 mt-1">
                  جميع المبيعات التي تتم عبر هذا الحساب ستسجل تلقائياً باسم المندوب المختار.
                </p>
              </div>
            )}

            {/* Permissions Toggles (Conditional) */}
            {formData.role !== "admin" && formData.role !== "representative" && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">الصلاحيات</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  {PERMISSIONS.map((permission) => (
                    <label
                      key={permission.value}
                      className="flex items-center gap-3 p-2.5 border border-slate-200 bg-white rounded-lg cursor-pointer hover:bg-slate-100/50 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={formData.permissions.includes(permission.value)}
                        onChange={() => togglePermission(permission.value)}
                        className="w-5 h-5 rounded border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                      />
                      <span className="text-sm font-semibold text-slate-700 cursor-pointer select-none">
                        {permission.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Active Status */}
            <div className="flex items-center gap-3 p-3 border border-slate-200 rounded-xl bg-slate-50/50">
              <input
                type="checkbox"
                id="userActiveStatus"
                checked={formData.active}
                onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                className="w-5 h-5 text-purple-600 rounded focus:ring-purple-500 cursor-pointer"
              />
              <label htmlFor="userActiveStatus" className="text-sm font-semibold text-slate-700 cursor-pointer select-none">
                المستخدم نشط ويمكنه تسجيل الدخول
              </label>
            </div>
          </div>

          {/* Sticky Actions Footer */}
          <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 p-4 z-10 
                          flex items-center gap-3 sm:static sm:p-0 sm:border-t-0 sm:bg-transparent justify-end">
            <Link
              to="/users"
              className="flex-1 sm:flex-initial px-6 py-2.5 border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors text-center text-slate-700 text-sm font-semibold"
            >
              إلغاء
            </Link>
            <button
              type="submit"
              className="flex-1 sm:flex-initial px-8 py-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors font-bold text-sm shadow-md"
            >
              {existingUser ? "تحديث المستخدم" : "إضافة المستخدم"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

