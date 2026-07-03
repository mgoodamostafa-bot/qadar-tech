import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PlusIcon, PencilSquareIcon, TrashIcon, MagnifyingGlassIcon, UserCircleIcon, ShieldCheckIcon } from "@heroicons/react/24/outline";
import DataTable from "../components/DataTable";
import Modal from "../components/Modal";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { User } from "../data/types";

const ROLE_LABELS: Record<string, { label: string; color: string }> = {
  admin: { label: "مدير النظام", color: "text-purple-600 bg-purple-50" },
  manager: { label: "مدير", color: "text-blue-600 bg-blue-50" },
  cashier: { label: "أمين صندوق", color: "text-green-600 bg-green-50" },
  representative: { label: "مندوب مبيعات", color: "text-orange-600 bg-orange-50" },
};

const PERMISSIONS = [
  { value: "all", label: "صلاحيات كاملة" },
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

export default function Users() {
  const { state, deleteUser } = useApp();
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  const filteredUsers = state.users.filter((user) =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.username.toLowerCase().includes(searchTerm.toLowerCase())
  );



  const confirmDelete = (user: User) => {
    setUserToDelete(user);
    setIsDeleteModalOpen(true);
  };

  const handleDelete = () => {
    if (userToDelete) {
      if (userToDelete.id === state.currentUser?.id) {
        showToast("error", "لا يمكنك حذف المستخدم الحالي");
        return;
      }
      deleteUser(userToDelete.id);
      showToast("success", "تم حذف المستخدم بنجاح");
      setIsDeleteModalOpen(false);
      setUserToDelete(null);
    }
  };



  const columns = [
    {
      key: "name",
      label: "المستخدم",
      render: (user: User) => {
        const isOnline = user.lastActive && (new Date().getTime() - new Date(user.lastActive).getTime()) < 5 * 60 * 1000;
        return (
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                <UserCircleIcon className="w-6 h-6 text-purple-600" />
              </div>
              {isOnline && (
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full shadow-sm" title="متصل الآن"></span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="font-medium text-slate-800">{user.name}</p>
                {isOnline && <span className="text-[10px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-bold">متصل</span>}
              </div>
              <p className="text-sm text-slate-500">@{user.username}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: "role",
      label: "الدور",
      render: (user: User) => {
        const roleInfo = ROLE_LABELS[user.role] || { label: "غير معروف", color: "text-slate-600 bg-slate-50" };
        const linkedRep = user.role === "representative" && user.representativeId 
          ? state.representatives.find(r => r.id === user.representativeId)?.name 
          : null;

        return (
          <div className="flex flex-col gap-1">
            <span className={`px-2.5 py-1 rounded-full text-xs font-medium w-fit ${roleInfo.color}`}>
              {roleInfo.label}
            </span>
            {linkedRep && (
              <span className="text-xs text-slate-500">
                مربوط بـ: {linkedRep}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "phone",
      label: "الهاتف",
      render: (user: User) => (
        <span className="text-slate-600" dir="ltr">{user.phone || "غير محدد"}</span>
      ),
    },
    {
      key: "permissions",
      label: "الصلاحيات",
      render: (user: User) => (
        <div className="flex items-center gap-1">
          <ShieldCheckIcon className={`w-4 h-4 ${user.permissions.includes("all") ? "text-purple-600" : "text-slate-400"}`} />
          <span className="text-sm text-slate-500">
            {user.permissions.includes("all") ? "كامل" : `${user.permissions.length} صلاحية`}
          </span>
        </div>
      ),
    },
    {
      key: "active",
      label: "الحالة",
      render: (user: User) => (
        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${user.active ? "text-green-600 bg-green-50" : "text-red-600 bg-red-50"}`}>
          {user.active ? "نشط" : "متوقف"}
        </span>
      ),
    },
  ];

  // Stats
  const activeUsers = state.users.filter((u) => u.active).length;
  const adminCount = state.users.filter((u) => u.role === "admin").length;
  const onlineUsersCount = state.users.filter((u) => u.lastActive && (new Date().getTime() - new Date(u.lastActive).getTime()) < 5 * 60 * 1000).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">إدارة المستخدمين</h1>
          <p className="text-slate-500 mt-1">{state.users.length} مستخدم مسجل</p>
        </div>
        <button
          onClick={() => navigate("/users/new")}
          className="hidden sm:flex items-center gap-2 px-5 py-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-all font-semibold shadow-md hover:shadow-lg active:scale-95"
        >
          <PlusIcon className="w-5 h-5" />
          إضافة مستخدم
        </button>
      </div>

      {/* Mobile Floating Action Button */}
      <button
        onClick={() => navigate("/users/new")}
        className="sm:hidden fixed bottom-6 left-6 z-30 w-14 h-14 bg-purple-600 text-white rounded-full shadow-xl hover:bg-purple-700 active:scale-90 transition-all flex items-center justify-center"
        aria-label="إضافة مستخدم"
      >
        <PlusIcon className="w-7 h-7" />
      </button>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <p className="text-slate-500 text-sm">إجمالي المستخدمين</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{state.users.length}</p>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <p className="text-slate-500 text-sm">مستخدمين نشطين</p>
          <p className="text-2xl font-bold text-green-600 mt-1">{activeUsers}</p>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <p className="text-slate-500 text-sm">مديري النظام</p>
          <p className="text-2xl font-bold text-purple-600 mt-1">{adminCount}</p>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <p className="text-slate-500 text-sm">متصل الآن</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="w-3 h-3 bg-green-500 rounded-full animate-pulse shadow-sm"></span>
            <p className="text-2xl font-bold text-slate-800">{onlineUsersCount}</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="بحث بالمستخدم..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pr-10 pl-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
        />
      </div>

      {/* Table */}
      <DataTable<User>
        columns={columns}
        data={filteredUsers}
        keyField="id"
        actions={(user) => (
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate(`/users/edit/${user.id}`)}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-blue-600"
            >
              <PencilSquareIcon className="w-5 h-5" />
            </button>
            <button
              onClick={() => confirmDelete(user)}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-red-600"
              disabled={user.id === state.currentUser?.id}
            >
              <TrashIcon className="w-5 h-5" />
            </button>
          </div>
        )}
        emptyMessage="لا يوجد مستخدمين"
      />



      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="تأكيد الحذف"
        size="sm"
      >
        <div className="text-center py-4">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
            <TrashIcon className="w-8 h-8 text-red-600" />
          </div>
          <p className="text-lg font-medium text-slate-800 mb-2">هل أنت متأكد من حذف هذا المستخدم؟</p>
          <p className="text-slate-500">{userToDelete?.name}</p>
        </div>
        <div className="flex justify-center gap-3 pt-4 border-t">
          <button
            onClick={() => setIsDeleteModalOpen(false)}
            className="px-6 py-2.5 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            إلغاء
          </button>
          <button
            onClick={handleDelete}
            className="px-6 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
          >
            حذف
          </button>
        </div>
      </Modal>
    </div>
  );
}
