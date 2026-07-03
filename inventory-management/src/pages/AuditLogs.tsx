import { useState } from "react";
import { ClipboardDocumentListIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { useApp } from "../context/AppContext";
import DataTable from "../components/DataTable";
import { AuditLog } from "../data/types";

export default function AuditLogs() {
  const { state } = useApp();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterAction, setFilterAction] = useState("");

  const filteredLogs = state.auditLogs?.filter((log) => {
    const matchesSearch = 
      log.details.toLowerCase().includes(searchTerm.toLowerCase()) || 
      log.userName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAction = !filterAction || log.action === filterAction;
    return matchesSearch && matchesAction;
  }) || [];

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'add':
        return <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold">إضافة</span>;
      case 'update':
        return <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-bold">تعديل</span>;
      case 'delete':
        return <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold">حذف</span>;
      default:
        return <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded-full text-xs font-bold">{action}</span>;
    }
  };

  const columns = [
    {
      key: "createdAt",
      label: "الوقت والتاريخ",
      render: (log: AuditLog) => (
        <div className="text-sm">
          <p className="font-medium text-slate-800">{new Date(log.createdAt).toLocaleDateString("ar-EG")}</p>
          <p className="text-xs text-slate-500">{new Date(log.createdAt).toLocaleTimeString("ar-EG")}</p>
        </div>
      ),
    },
    {
      key: "userName",
      label: "المستخدم",
      render: (log: AuditLog) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-600">
            {log.userName.charAt(0)}
          </div>
          <span className="font-medium text-slate-800">{log.userName}</span>
        </div>
      ),
    },
    {
      key: "action",
      label: "نوع العملية",
      render: (log: AuditLog) => getActionBadge(log.action),
    },
    {
      key: "details",
      label: "التفاصيل",
      render: (log: AuditLog) => (
        <span className="text-slate-700">{log.details}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">سجل نشاطات النظام</h1>
          <p className="text-slate-500 mt-1">مراقبة حركات وتعديلات المستخدمين</p>
        </div>
        <div className="p-3 bg-purple-100 rounded-lg text-purple-600">
          <ClipboardDocumentListIcon className="w-6 h-6" />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="بحث في السجل..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pr-10 pl-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
          />
        </div>
        <select
          value={filterAction}
          onChange={(e) => setFilterAction(e.target.value)}
          className="px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
        >
          <option value="">جميع العمليات</option>
          <option value="add">إضافة</option>
          <option value="update">تعديل</option>
          <option value="delete">حذف</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <DataTable<AuditLog>
          columns={columns}
          data={filteredLogs}
          keyField="id"
          emptyMessage="لا يوجد نشاطات مسجلة بعد"
        />
      </div>
    </div>
  );
}
