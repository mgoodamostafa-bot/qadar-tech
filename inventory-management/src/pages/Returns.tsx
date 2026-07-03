import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PlusIcon, ArrowPathRoundedSquareIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import DataTable from "../components/DataTable";
import { useApp } from "../context/AppContext";
import { Return } from "../types";

const formatCurrency = (amount: number) => new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP' }).format(amount);

export default function Returns() {
  const { state } = useApp();
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  const filteredReturns = state.returns.filter(
    (ret) =>
      ret.id.includes(searchTerm) ||
      (ret.originalInvoiceId && ret.originalInvoiceId.includes(searchTerm)) ||
      (ret.customerOrSupplierName && ret.customerOrSupplierName.includes(searchTerm))
  );

  const columns = [
    {
      key: "date",
      label: "التاريخ",
      render: (ret: Return) => (
        <span className="text-slate-600">
          {new Date(ret.date).toLocaleDateString("ar-EG")}
        </span>
      ),
    },
    {
      key: "type",
      label: "نوع المرتجع",
      render: (ret: Return) => (
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${ret.type === 'sale' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
          {ret.type === 'sale' ? 'مرتجع مبيعات' : 'مرتجع مشتريات'}
        </span>
      ),
    },
    {
      key: "originalInvoiceId",
      label: "رقم الفاتورة الأصلية",
      render: (ret: Return) => (
        <span className="font-medium text-slate-700">{ret.originalInvoiceId || "غير محدد"}</span>
      ),
    },
    {
      key: "customerOrSupplierName",
      label: "العميل / المورد",
      render: (ret: Return) => (
        <span className="text-slate-800">{ret.customerOrSupplierName || "غير محدد"}</span>
      ),
    },
    {
      key: "returnMethod",
      label: "طريقة الاسترداد",
      render: (ret: Return) => (
        <span className={`px-2.5 py-1 rounded-md text-xs font-medium ${ret.returnMethod === 'cash' ? 'bg-green-100 text-green-700' : 'bg-purple-100 text-purple-700'}`}>
          {ret.returnMethod === 'cash' ? 'نقدي (كاش)' : 'آجل (رصيد)'}
        </span>
      ),
    },
    {
      key: "totalAmount",
      label: "المبلغ الإجمالي",
      render: (ret: Return) => (
        <span className="font-bold text-slate-800">{formatCurrency(ret.totalAmount)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">إدارة المرتجعات</h1>
          <p className="text-slate-500 mt-1">عرض وتسجيل مرتجعات المبيعات والمشتريات</p>
        </div>
        <button
          onClick={() => navigate("/returns/new")}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-orange-600 text-white rounded-xl hover:bg-orange-700 transition-all font-semibold shadow-md active:scale-95"
        >
          <ArrowPathRoundedSquareIcon className="w-5 h-5" />
          تسجيل مرتجع جديد
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <p className="text-slate-500 text-sm">إجمالي حركات المرتجعات</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{state.returns.length}</p>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <p className="text-slate-500 text-sm">مرتجعات المبيعات</p>
          <p className="text-2xl font-bold text-orange-600 mt-1">
            {formatCurrency(state.returns.filter(r => r.type === 'sale').reduce((sum, r) => sum + r.totalAmount, 0))}
          </p>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <p className="text-slate-500 text-sm">مرتجعات المشتريات</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">
            {formatCurrency(state.returns.filter(r => r.type === 'purchase').reduce((sum, r) => sum + r.totalAmount, 0))}
          </p>
        </div>
      </div>

      <div className="relative">
        <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="ابحث برقم الفاتورة، أو اسم العميل / المورد..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pr-10 pl-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
        />
      </div>

      <DataTable<Return>
        columns={columns}
        data={filteredReturns}
        keyField="id"
        emptyMessage="لا يوجد مرتجعات مسجلة"
      />
    </div>
  );
}
