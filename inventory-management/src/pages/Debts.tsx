import { useState, useMemo } from "react";
import { PlusIcon, PencilSquareIcon, TrashIcon, MagnifyingGlassIcon, CurrencyDollarIcon, CalendarIcon, ClockIcon, FunnelIcon, ArrowDownTrayIcon, UserIcon, BuildingStorefrontIcon } from "@heroicons/react/24/outline";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from "recharts";
import DataTable from "../components/DataTable";
import { UIModal as Modal } from "../components/ui/Modal";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { Debt } from "../data/types";
import { PageHeader, Button, Input, Card, CardContent } from "../components/ui";

export default function Debts() {
  const { state, addDebt, updateDebt, deleteDebt, addDebtTransaction } = useApp();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "charts">("table");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [debtToDelete, setDebtToDelete] = useState<Debt | null>(null);
  
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedDebt, setSelectedDebt] = useState<Debt | null>(null);
  
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [detailsDebt, setDetailsDebt] = useState<Debt | null>(null);

  const [formData, setFormData] = useState({
    type: "customer" as "customer" | "supplier",
    personId: "",
    personName: "",
    amount: "",
    description: "",
    dueDate: "",
  });

  const [paymentData, setPaymentData] = useState({
    amount: "",
    date: new Date().toISOString().split("T")[0],
    notes: "",
  });

  const filteredDebts = state.debts.filter((debt) => {
    const matchesSearch = debt.personName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      debt.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === "all" || debt.type === typeFilter;
    const matchesStatus = statusFilter === "all" || debt.status === statusFilter;
    return matchesSearch && matchesType && matchesStatus;
  });

  const openAddModal = () => {
    setEditingDebt(null);
    setFormData({
      type: "customer",
      personId: "",
      personName: "",
      amount: "",
      description: "",
      dueDate: "",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (debt: Debt) => {
    setEditingDebt(debt);
    setFormData({
      type: debt.type,
      personId: debt.personId,
      personName: debt.personName,
      amount: debt.amount.toString(),
      description: debt.description,
      dueDate: debt.dueDate?.split("T")[0] || "",
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.amount || Number(formData.amount) <= 0) {
      showToast("error", "يرجى إدخال المبلغ بشكل صحيح");
      return;
    }

    const debtData = {
      type: formData.type,
      personId: formData.personId || `temp-${Date.now()}`,
      personName: formData.personName,
      amount: Number(formData.amount),
      paid: editingDebt?.paid || 0,
      remaining: editingDebt?.remaining || Number(formData.amount),
      dueDate: formData.dueDate || "",
      description: formData.description,
      status: (editingDebt?.paid ? "partial" : "pending") as Debt["status"],
      transactions: editingDebt?.transactions || [],
    };

    if (editingDebt) {
      updateDebt({ ...editingDebt, ...debtData });
      showToast("success", "تم تحديث المديونية بنجاح");
    } else {
      addDebt(debtData);
      showToast("success", "تم إضافة المديونية بنجاح");
    }
    setIsModalOpen(false);
  };

  const openPaymentModal = (debt: Debt) => {
    setSelectedDebt(debt);
    setPaymentData({
      amount: debt.remaining.toString(),
      date: new Date().toISOString().split("T")[0],
      notes: "",
    });
    setIsPaymentModalOpen(true);
  };

  const handlePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDebt || !paymentData.amount || Number(paymentData.amount) <= 0) {
      showToast("error", "يرجى إدخال المبلغ بشكل صحيح");
      return;
    }

    addDebtTransaction(selectedDebt.id, {
      amount: Number(paymentData.amount),
      date: paymentData.date,
      notes: paymentData.notes,
    });

    showToast("success", "تم تسجيل الدفعة بنجاح");
    setIsPaymentModalOpen(false);
    setSelectedDebt(null);
  };

  const confirmDelete = (debt: Debt) => {
    setDebtToDelete(debt);
    setIsDeleteModalOpen(true);
  };

  const handleDelete = () => {
    if (debtToDelete) {
      deleteDebt(debtToDelete.id);
      showToast("success", "تم حذف المعاملة بنجاح");
      setIsDeleteModalOpen(false);
      setDebtToDelete(null);
    }
  };

  const openDetailsModal = (debt: Debt) => {
    setDetailsDebt(debt);
    setIsDetailsModalOpen(true);
  };

  const getStatusBadge = (status: Debt["status"]) => {
    switch (status) {
      case "paid": return <span className="qd-badge qd-badge--success">مدفوع بالكامل</span>;
      case "partial": return <span className="qd-badge qd-badge--warning">مدفوع جزئياً</span>;
      default: return <span className="qd-badge qd-badge--danger">معلق / غير مدفوع</span>;
    }
  };

  const getDaysDiff = (dateStr?: string) => {
    if (!dateStr) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(dateStr);
    dueDate.setHours(0, 0, 0, 0);
    const diffTime = dueDate.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const getAgingCategory = (debt: Debt) => {
    if (debt.status === "paid") return null;
    if (!debt.dueDate) return "غير محدد";
    
    const days = getDaysDiff(debt.dueDate);
    if (days === null) return "غير محدد";
    
    if (days < 0) return "متأخر الدفع (Overdue)";
    if (days <= 7) return "مستحق خلال أسبوع";
    if (days <= 30) return "مستحق خلال شهر";
    return "مستحق بعد أكثر من شهر";
  };

  // Aging Report Data
  const agingData = useMemo(() => {
    const categories = [
      { name: "متأخر الدفع (Overdue)", value: 0, color: "#ef4444" }, // red
      { name: "مستحق خلال أسبوع", value: 0, color: "#f97316" }, // orange
      { name: "مستحق خلال شهر", value: 0, color: "#eab308" }, // yellow
      { name: "مستحق بعد أكثر من شهر", value: 0, color: "#3b82f6" }, // blue
      { name: "غير محدد", value: 0, color: "#94a3b8" } // slate
    ];

    state.debts.forEach(debt => {
      if (debt.status === "paid") return;
      const categoryName = getAgingCategory(debt);
      const category = categories.find(c => c.name === categoryName);
      if (category) {
        category.value += debt.remaining;
      }
    });

    return categories.filter(c => c.value > 0);
  }, [state.debts]);

  const columns = [
    {
      key: "personName",
      label: "الطرف الثاني",
      render: (debt: Debt) => (
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
            debt.type === "customer" ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" : "bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400"
          }`}>
            {debt.type === "customer" ? <UserIcon className="w-5 h-5" /> : <BuildingStorefrontIcon className="w-5 h-5" />}
          </div>
          <div>
            <p className="font-bold text-slate-800 dark:text-slate-200">{debt.personName}</p>
            <p className="text-xs text-slate-500 mt-0.5">{debt.type === "customer" ? "مديونية على عميل" : "مستحقات لمورد"}</p>
          </div>
        </div>
      ),
      exportValue: (debt: Debt) => debt.personName
    },
    {
      key: "amounts",
      label: "تفاصيل المبلغ",
      render: (debt: Debt) => (
        <div className="flex flex-col gap-1">
          <div className="flex justify-between items-center text-sm w-36">
            <span className="text-slate-500">الأصلي:</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">{debt.amount.toLocaleString()}</span>
          </div>
          <div className="flex justify-between items-center text-sm w-36">
            <span className="text-slate-500">المتبقي:</span>
            <span className={`font-bold ${debt.remaining > 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"}`}>
              {debt.remaining.toLocaleString()}
            </span>
          </div>
        </div>
      ),
      exportValue: (debt: Debt) => debt.remaining
    },
    {
      key: "status",
      label: "الحالة",
      render: (debt: Debt) => getStatusBadge(debt.status),
      exportValue: (debt: Debt) => debt.status === 'paid' ? 'مدفوع' : debt.status === 'partial' ? 'جزئي' : 'معلق'
    },
    {
      key: "dueDate",
      label: "تاريخ الاستحقاق",
      render: (debt: Debt) => {
        if (!debt.dueDate) return <span className="text-slate-400 text-sm">غير محدد</span>;
        
        const days = getDaysDiff(debt.dueDate);
        const isOverdue = days !== null && days < 0 && debt.remaining > 0;
        
        return (
          <div className="flex flex-col items-start gap-1">
            <div className={`flex items-center gap-1.5 text-sm font-medium ${isOverdue ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}`}>
              <CalendarIcon className="w-4 h-4" />
              <span dir="ltr">{new Date(debt.dueDate).toLocaleDateString("ar-EG")}</span>
            </div>
            {isOverdue && (
              <span className="text-xs bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400 px-2 py-0.5 rounded-full font-bold">
                متأخر {Math.abs(days)} يوم
              </span>
            )}
            {days !== null && days >= 0 && days <= 7 && debt.remaining > 0 && (
              <span className="text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 px-2 py-0.5 rounded-full font-bold">
                مستحق قريباً ({days} أيام)
              </span>
            )}
          </div>
        );
      },
      exportValue: (debt: Debt) => debt.dueDate ? new Date(debt.dueDate).toLocaleDateString("ar-EG") : "غير محدد"
    },
  ];

  // Stats Data
  const totalCustomerDebts = state.debts.filter(d => d.type === "customer").reduce((sum, d) => sum + d.remaining, 0);
  const totalSupplierDebts = state.debts.filter(d => d.type === "supplier").reduce((sum, d) => sum + d.remaining, 0);
  const overdueDebtsAmount = state.debts.filter(d => getDaysDiff(d.dueDate) !== null && getDaysDiff(d.dueDate)! < 0 && d.remaining > 0).reduce((sum, d) => sum + d.remaining, 0);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 text-sm dir-rtl">
          <p className="font-bold text-slate-800 dark:text-slate-200 mb-1">{label}</p>
          <p className="text-slate-600 dark:text-slate-400">
            القيمة: <span className="font-bold text-indigo-600 dark:text-indigo-400">{payload[0].value.toLocaleString()} {state.settings.currencySymbol}</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="المديونيات والمستحقات"
        description="إدارة الديون المستحقة على العملاء والمستحقات المطلوبة للموردين (Aging Report)"
        badge={{ label: `${state.debts.filter(d => d.status !== 'paid').length} نشطة`, variant: "warning" }}
        actions={
          <Button variant="primary" onClick={openAddModal} className="bg-indigo-600 hover:bg-indigo-700">
            <PlusIcon className="w-5 h-5 ml-1" /> إضافة مديونية
          </Button>
        }
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              type="text"
              placeholder="بحث بالاسم أو الوصف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-4 pr-10 border-indigo-200 dark:border-indigo-900/50 focus:border-indigo-500 focus:ring-indigo-500/20"
            />
          </div>
          <div className="flex gap-2">
            <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex items-center shrink-0">
              <button
                onClick={() => setViewMode("table")}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 ${
                  viewMode === "table" ? "bg-white dark:bg-slate-700 shadow-sm text-indigo-600" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                السجل
              </button>
              <button
                onClick={() => setViewMode("charts")}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 ${
                  viewMode === "charts" ? "bg-white dark:bg-slate-700 shadow-sm text-indigo-600" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                تقرير التقادم (Aging)
              </button>
            </div>
            <Button variant="secondary" onClick={() => setShowFilters(!showFilters)} className={showFilters ? 'bg-slate-100 dark:bg-slate-800' : ''}>
              <FunnelIcon className="w-5 h-5 ml-1" /> فلاتر
            </Button>
          </div>
        </div>
        
        {/* Advanced Filters Panel */}
        {showFilters && (
          <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-4 animate-slide-down">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">نوع الطرف</label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="qd-select py-2"
              >
                <option value="all">الكل (عملاء وموردين)</option>
                <option value="customer">عملاء (أموال لنا)</option>
                <option value="supplier">موردين (أموال علينا)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">حالة السداد</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="qd-select py-2"
              >
                <option value="all">جميع الحالات</option>
                <option value="pending">غير مدفوع (معلق)</option>
                <option value="partial">مدفوع جزئياً</option>
                <option value="paid">مدفوع بالكامل</option>
              </select>
            </div>
          </div>
        )}
      </PageHeader>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 stagger-children animate-fade-in">
        <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 border-none shadow-emerald-500/20 shadow-lg text-white">
          <CardContent className="p-6 relative overflow-hidden">
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <p className="text-emerald-100 text-sm font-medium mb-1">أموال مستحقة لنا (عملاء)</p>
                <p className="text-3xl font-bold">{totalCustomerDebts.toLocaleString()} {state.settings.currencySymbol}</p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <ArrowDownTrayIcon className="w-6 h-6 rotate-180" />
              </div>
            </div>
            <div className="absolute -left-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-rose-500 to-rose-600 border-none shadow-rose-500/20 shadow-lg text-white">
          <CardContent className="p-6 relative overflow-hidden">
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <p className="text-rose-100 text-sm font-medium mb-1">أموال مستحقة علينا (موردين)</p>
                <p className="text-3xl font-bold">{totalSupplierDebts.toLocaleString()} {state.settings.currencySymbol}</p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <ArrowDownTrayIcon className="w-6 h-6" />
              </div>
            </div>
            <div className="absolute -left-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm mb-1">ديون متأخرة الدفع (Overdue)</p>
              <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">{overdueDebtsAmount.toLocaleString()} {state.settings.currencySymbol}</p>
            </div>
            <div className="w-12 h-12 bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-full flex items-center justify-center">
              <ClockIcon className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {viewMode === "charts" ? (
        <div className="animate-fade-in">
          <Card>
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClockIcon className="w-5 h-5 text-indigo-500" />
                <h3 className="font-bold text-slate-800 dark:text-slate-200">تقرير تقادم الديون (Accounts Receivable Aging)</h3>
              </div>
            </div>
            <CardContent className="p-6">
              <div className="w-full h-[400px]">
                {agingData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={agingData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                      <RechartsTooltip cursor={{fill: 'rgba(226, 232, 240, 0.4)'}} content={<CustomTooltip />} />
                      <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={60}>
                        {agingData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-slate-500">لا توجد ديون نشطة לעرضها في التقرير</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="animate-fade-in animate-delay-200">
          <DataTable<Debt>
            columns={columns}
            data={filteredDebts}
            keyField="id"
            exportFileName="سجل_الديون"
            actions={(debt) => (
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" onClick={() => openPaymentModal(debt)} title="تسجيل دفعة سداد" disabled={debt.status === 'paid'}>
                  <CurrencyDollarIcon className={`w-5 h-5 ${debt.status === 'paid' ? 'text-slate-300' : 'text-emerald-600'}`} />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => openDetailsModal(debt)} title="الجدول الزمني والتفاصيل">
                  <ClockIcon className="w-5 h-5 text-indigo-600" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => openEditModal(debt)} title="تعديل">
                  <PencilSquareIcon className="w-5 h-5 text-amber-600" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => confirmDelete(debt)} title="حذف">
                  <TrashIcon className="w-5 h-5 text-rose-600" />
                </Button>
              </div>
            )}
            emptyMessage="لا توجد مديونيات مسجلة تطابق بحثك"
          />
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingDebt ? "تعديل المديونية" : "إضافة مديونية جديدة"}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">النوع *</label>
              <select
                required
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as "customer" | "supplier" })}
                className="qd-select py-2.5"
                disabled={!!editingDebt}
              >
                <option value="customer">مطلوب من عميل (لنا)</option>
                <option value="supplier">مستحق لمورد (علينا)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">المبلغ الكلي *</label>
              <Input
                type="number"
                required
                min="1"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="text-left py-2.5"
                dir="ltr"
                disabled={!!editingDebt && editingDebt.status !== 'pending'}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">اسم {formData.type === "customer" ? "العميل" : "المورد"} *</label>
            <Input
              type="text"
              required
              value={formData.personName}
              onChange={(e) => setFormData({ ...formData, personName: e.target.value })}
              className="py-2.5"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">تاريخ الاستحقاق (اختياري)</label>
            <Input
              type="date"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              className="py-2.5"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">الوصف والبيان</label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="qd-textarea py-2.5"
              placeholder="وصف سبب المديونية أو رقم الفاتورة المرتبطة..."
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" type="button" onClick={() => setIsModalOpen(false)}>إلغاء</Button>
            <Button variant="primary" type="submit" className="bg-indigo-600 hover:bg-indigo-700 min-w-[120px]">
              {editingDebt ? "حفظ التعديلات" : "إضافة واعتماد"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Payment Modal */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title="تسجيل دفعة سداد"
        size="sm"
      >
        <form onSubmit={handlePayment} className="space-y-4">
          <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/50 rounded-xl p-4 flex justify-between items-center">
            <div>
              <p className="text-sm text-emerald-600 dark:text-emerald-400 font-semibold mb-1">المتبقي للسداد</p>
              <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{selectedDebt?.remaining.toLocaleString()} {state.settings.currencySymbol}</p>
            </div>
            <CurrencyDollarIcon className="w-10 h-10 text-emerald-200 dark:text-emerald-800/50" />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">المبلغ المدفوع *</label>
            <Input
              type="number"
              required
              min="1"
              max={selectedDebt?.remaining}
              value={paymentData.amount}
              onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
              className="text-left font-bold text-lg"
              dir="ltr"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">تاريخ الدفع *</label>
            <Input
              type="date"
              required
              value={paymentData.date}
              onChange={(e) => setPaymentData({ ...paymentData, date: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">ملاحظات التحويل</label>
            <textarea
              rows={2}
              value={paymentData.notes}
              onChange={(e) => setPaymentData({ ...paymentData, notes: e.target.value })}
              className="qd-textarea"
              placeholder="مثال: نقداً، شيك رقم كذا، تحويل بنكي..."
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" type="button" onClick={() => setIsPaymentModalOpen(false)}>إلغاء</Button>
            <Button variant="primary" type="submit" className="bg-emerald-600 hover:bg-emerald-700">
              تسجيل واعتماد الدفعة
            </Button>
          </div>
        </form>
      </Modal>

      {/* Details/Timeline Modal */}
      <Modal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        title="الجدول الزمني للمديونية"
        size="md"
      >
        {detailsDebt && (
          <div className="space-y-6">
            {/* Header Info */}
            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <p className="text-xs text-slate-500 mb-1 font-semibold">{detailsDebt.type === "customer" ? "العميل" : "المورد"}</p>
                <p className="font-bold text-lg text-slate-800 dark:text-slate-100">{detailsDebt.personName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1 font-semibold">المبلغ الكلي</p>
                <p className="font-bold text-slate-800 dark:text-slate-200">{detailsDebt.amount.toLocaleString()} {state.settings.currencySymbol}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1 font-semibold">المتبقي للآن</p>
                <p className={`font-bold ${detailsDebt.remaining > 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                  {detailsDebt.remaining.toLocaleString()} {state.settings.currencySymbol}
                </p>
              </div>
            </div>

            {/* Timeline */}
            <div>
              <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                <ClockIcon className="w-5 h-5 text-indigo-500" />
                سجل الحركات والمدفوعات
              </h4>
              
              <div className="relative pl-4 rtl:pl-0 rtl:pr-4 space-y-6 before:absolute before:inset-0 before:ml-5 rtl:before:ml-0 rtl:before:mr-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 dark:before:via-slate-700 before:to-transparent">
                
                {/* Creation Node */}
                <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                  <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white dark:border-slate-900 bg-indigo-500 text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                    <PlusIcon className="w-5 h-5" />
                  </div>
                  <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between space-x-2 rtl:space-x-reverse mb-1">
                      <div className="font-bold text-slate-800 dark:text-slate-200">إنشاء المديونية</div>
                      <time className="font-mono text-xs text-slate-500">{new Date(detailsDebt.createdAt).toLocaleDateString("ar-EG")}</time>
                    </div>
                    <div className="text-sm text-slate-600 dark:text-slate-400">
                      قيمة: <span className="font-bold">{detailsDebt.amount.toLocaleString()}</span> ج.م
                    </div>
                  </div>
                </div>

                {/* Transactions */}
                {detailsDebt.transactions.map((tx, idx) => (
                  <div key={tx.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white dark:border-slate-900 bg-emerald-500 text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                      <CurrencyDollarIcon className="w-5 h-5" />
                    </div>
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                      <div className="flex items-center justify-between space-x-2 rtl:space-x-reverse mb-1">
                        <div className="font-bold text-emerald-600 dark:text-emerald-400">دفعة سداد</div>
                        <time className="font-mono text-xs text-slate-500">{new Date(tx.date).toLocaleDateString("ar-EG")}</time>
                      </div>
                      <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">
                        {tx.amount.toLocaleString()} ج.م
                      </div>
                      {tx.notes && <div className="text-xs text-slate-500 bg-slate-50 dark:bg-slate-900/50 p-2 rounded-lg">{tx.notes}</div>}
                    </div>
                  </div>
                ))}

                {/* Completion Node (if paid) */}
                {detailsDebt.status === "paid" && (
                  <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white dark:border-slate-900 bg-emerald-500 text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                    </div>
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-3 text-center">
                      <div className="font-bold text-emerald-600 dark:text-emerald-400">اكتمل السداد بالكامل</div>
                    </div>
                  </div>
                )}
              </div>
              
              {detailsDebt.transactions.length === 0 && detailsDebt.status !== "paid" && (
                <div className="text-center py-6 text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl mt-4">
                  لم يتم تسجيل أي دفعات حتى الآن
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="تأكيد الحذف"
        size="sm"
      >
        <div className="text-center py-4">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-rose-100 dark:bg-rose-500/20 flex items-center justify-center">
            <TrashIcon className="w-8 h-8 text-rose-600 dark:text-rose-400" />
          </div>
          <p className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">هل أنت متأكد من حذف هذه المعاملة؟</p>
          <p className="text-slate-500 font-bold">{debtToDelete?.personName}</p>
        </div>
        <div className="flex justify-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button variant="secondary" onClick={() => setIsDeleteModalOpen(false)}>إلغاء</Button>
          <Button variant="danger" onClick={handleDelete}>حذف نهائياً</Button>
        </div>
      </Modal>
    </div>
  );
}
