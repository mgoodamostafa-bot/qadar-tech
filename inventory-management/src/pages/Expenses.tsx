import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { PlusIcon, PencilSquareIcon, TrashIcon, MagnifyingGlassIcon, CalendarIcon, FunnelIcon, ChartPieIcon, ChartBarIcon } from "@heroicons/react/24/outline";
import { PieChart as RechartsPieChart, Pie as RechartsPie, Cell as RechartsCell, BarChart as RechartsBarChart, Bar as RechartsBar, XAxis as RechartsXAxis, YAxis as RechartsYAxis, CartesianGrid as RechartsCartesianGrid, Tooltip as RechartsTooltipComponent, ResponsiveContainer as RechartsResponsiveContainer, Legend as RechartsLegend } from "recharts";
import DataTable from "../components/DataTable";
import { UIModal as Modal } from "../components/ui/Modal";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { Expense } from "../data/types";
import { PageHeader, Button, Input, Card, CardContent } from "../components/ui";

const PieChart = RechartsPieChart as any;
const Pie = RechartsPie as any;
const Cell = RechartsCell as any;
const BarChart = RechartsBarChart as any;
const Bar = RechartsBar as any;
const XAxis = RechartsXAxis as any;
const YAxis = RechartsYAxis as any;
const CartesianGrid = RechartsCartesianGrid as any;
const RechartsTooltip = RechartsTooltipComponent as any;
const ResponsiveContainer = RechartsResponsiveContainer as any;
const Legend = RechartsLegend as any;

const EXPENSE_TYPES = [
  { value: "rent", label: "إيجار", color: "#3b82f6", bgClass: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  { value: "salary", label: "رواتب", color: "#10b981", bgClass: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
  { value: "utilities", label: "فواتير", color: "#f59e0b", bgClass: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  { value: "maintenance", label: "صيانة", color: "#f97316", bgClass: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
  { value: "supplies", label: "مستلزمات", color: "#8b5cf6", bgClass: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" },
  { value: "marketing", label: "تسويق", color: "#ec4899", bgClass: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400" },
  { value: "other", label: "أخرى", color: "#64748b", bgClass: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
];

export default function Expenses() {
  const { state, deleteExpense } = useApp();
  const navigate = useNavigate();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "charts">("table");

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  const filteredExpenses = state.expenses.filter((expense) => {
    const matchesSearch = expense.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === "all" || expense.type === typeFilter;
    const matchesDate = !dateFilter || expense.date.startsWith(dateFilter);
    return matchesSearch && matchesType && matchesDate;
  });

  const confirmDelete = (expense: Expense) => {
    setExpenseToDelete(expense);
    setIsDeleteModalOpen(true);
  };

  const handleDelete = () => {
    if (expenseToDelete) {
      deleteExpense(expenseToDelete.id);
      showToast("success", "تم حذف المصروف بنجاح");
      setIsDeleteModalOpen(false);
      setExpenseToDelete(null);
    }
  };

  const getExpenseTypeInfo = (type: Expense["type"]) => {
    return EXPENSE_TYPES.find((t) => t.value === type) || EXPENSE_TYPES[6];
  };

  const columns = [
    {
      key: "date",
      label: "التاريخ",
      render: (expense: Expense) => (
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
          <CalendarIcon className="w-4 h-4" />
          <span>{new Date(expense.date).toLocaleDateString("ar-EG")}</span>
        </div>
      ),
      exportValue: (expense: Expense) => new Date(expense.date).toLocaleDateString("ar-EG")
    },
    {
      key: "type",
      label: "النوع",
      render: (expense: Expense) => {
        const typeInfo = getExpenseTypeInfo(expense.type);
        return (
          <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${typeInfo.bgClass}`}>
            {typeInfo.label}
          </span>
        );
      },
      exportValue: (expense: Expense) => getExpenseTypeInfo(expense.type).label
    },
    {
      key: "description",
      label: "الوصف",
      render: (expense: Expense) => (
        <span className="text-slate-800 dark:text-slate-200 font-medium truncate max-w-[200px] block" title={expense.description}>
          {expense.description}
        </span>
      ),
      exportValue: (expense: Expense) => expense.description
    },
    {
      key: "amount",
      label: "المبلغ",
      render: (expense: Expense) => (
        <span className="font-bold text-rose-600 dark:text-rose-400">
          {expense.amount.toLocaleString()} {state.settings.currencySymbol}
        </span>
      ),
      exportValue: (expense: Expense) => expense.amount
    },
  ];

  // Stats & Charts Data
  const thisMonth = new Date().getMonth();
  const thisYear = new Date().getFullYear();
  
  const monthlyExpenses = state.expenses
    .filter((e) => {
      const date = new Date(e.date);
      return date.getMonth() === thisMonth && date.getFullYear() === thisYear;
    })
    .reduce((sum, e) => sum + e.amount, 0);

  const totalExpenses = state.expenses.reduce((sum, e) => sum + e.amount, 0);

  // Pie Chart Data (by category)
  const expensesByCategory = useMemo(() => {
    const grouped = EXPENSE_TYPES.map(type => ({
      name: type.label,
      value: state.expenses.filter(e => e.type === type.value).reduce((sum, e) => sum + e.amount, 0),
      color: type.color
    })).filter(item => item.value > 0);
    return grouped.sort((a, b) => b.value - a.value);
  }, [state.expenses]);

  // Bar Chart Data (last 6 months)
  const monthlyComparisonData = useMemo(() => {
    const data = [];
    const now = new Date();
    
    for (let i = 5; i >= 0; i--) {
      const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const targetMonth = targetDate.getMonth();
      const targetYear = targetDate.getFullYear();
      
      const monthLabel = targetDate.toLocaleDateString('ar-EG', { month: 'short' });
      
      const total = state.expenses
        .filter((e) => {
          const date = new Date(e.date);
          return date.getMonth() === targetMonth && date.getFullYear() === targetYear;
        })
        .reduce((sum, e) => sum + e.amount, 0);
        
      data.push({
        name: monthLabel,
        'المصروفات': total
      });
    }
    return data;
  }, [state.expenses]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 text-sm dir-rtl">
          <p className="font-bold text-slate-800 dark:text-slate-200 mb-1">{label || payload[0].name}</p>
          <p className="text-rose-600 dark:text-rose-400 font-bold">
            {payload[0].value.toLocaleString()} {state.settings.currencySymbol}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="المصروفات التشغيلية"
        description="إدارة ومتابعة مصروفات النظام التشغيلية والرواتب"
        badge={{ label: `${state.expenses.length} عملية`, variant: "danger" }}
        actions={
          <Button variant="primary" onClick={() => navigate("/expenses/new")} className="bg-rose-600 hover:bg-rose-700">
            <PlusIcon className="w-5 h-5 ml-1" /> إضافة مصروف
          </Button>
        }
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              type="text"
              placeholder="بحث في المصروفات بالوصف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-4 pr-10 border-rose-200 dark:border-rose-900/50 focus:border-rose-500 focus:ring-rose-500/20"
            />
          </div>
          <div className="flex gap-2">
            <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex items-center shrink-0">
              <button
                onClick={() => setViewMode("table")}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 ${
                  viewMode === "table" ? "bg-white dark:bg-slate-700 shadow-sm text-rose-600" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                جدول البيانات
              </button>
              <button
                onClick={() => setViewMode("charts")}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 ${
                  viewMode === "charts" ? "bg-white dark:bg-slate-700 shadow-sm text-rose-600" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                إحصائيات ومخططات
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
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">النوع والتصنيف</label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="qd-select py-2"
              >
                <option value="all">جميع التصنيفات</option>
                {EXPENSE_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">التاريخ</label>
              <Input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />
            </div>
          </div>
        )}
      </PageHeader>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 stagger-children animate-fade-in">
        <Card className="bg-gradient-to-br from-rose-500 to-rose-600 border-none shadow-rose-500/20 shadow-lg text-white">
          <CardContent className="p-6 relative overflow-hidden">
            <div className="relative z-10">
              <p className="text-rose-100 text-sm font-medium mb-1">إجمالي المصروفات الكلية</p>
              <p className="text-3xl font-bold">{totalExpenses.toLocaleString()} {state.settings.currencySymbol}</p>
            </div>
            <div className="absolute -left-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm mb-1">مصروفات هذا الشهر</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{monthlyExpenses.toLocaleString()} {state.settings.currencySymbol}</p>
            </div>
            <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-full flex items-center justify-center">
              <CalendarIcon className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm mb-1">عدد العمليات المسجلة</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{state.expenses.length}</p>
            </div>
            <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center">
              <ChartPieIcon className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {viewMode === "charts" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in">
          <Card className="flex flex-col">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <ChartPieIcon className="w-5 h-5 text-rose-500" />
              <h3 className="font-bold text-slate-800 dark:text-slate-200">توزيع المصروفات حسب التصنيف</h3>
            </div>
            <CardContent className="p-6 flex-1 flex flex-col justify-center items-center">
              {expensesByCategory.length > 0 ? (
                <div className="w-full h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expensesByCategory}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {expensesByCategory.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip content={<CustomTooltip />} />
                      <Legend layout="horizontal" verticalAlign="bottom" align="center" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="text-center text-slate-500">لا توجد بيانات مصروفات حالياً</div>
              )}
            </CardContent>
          </Card>

          <Card className="flex flex-col">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <ChartBarIcon className="w-5 h-5 text-indigo-500" />
              <h3 className="font-bold text-slate-800 dark:text-slate-200">المصروفات لآخر 6 أشهر</h3>
            </div>
            <CardContent className="p-6 flex-1">
              <div className="w-full h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyComparisonData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                    <RechartsTooltip cursor={{fill: 'rgba(226, 232, 240, 0.4)'}} content={<CustomTooltip />} />
                    <Bar dataKey="المصروفات" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={50} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="animate-fade-in animate-delay-200">
          <DataTable<Expense>
            columns={columns}
            data={filteredExpenses}
            keyField="id"
            exportFileName="سجل_المصروفات"
            actions={(expense) => (
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" onClick={() => navigate(`/expenses/edit/${expense.id}`)} title="تعديل">
                  <PencilSquareIcon className="w-5 h-5 text-indigo-600" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => confirmDelete(expense)} title="حذف">
                  <TrashIcon className="w-5 h-5 text-rose-600" />
                </Button>
              </div>
            )}
            emptyMessage="لا توجد مصروفات مسجلة تطابق بحثك"
          />
        </div>
      )}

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
          <p className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">هل أنت متأكد من حذف هذا المصروف؟</p>
          <p className="text-slate-500 font-bold">{expenseToDelete?.description}</p>
          <p className="text-rose-600 font-bold mt-2">{expenseToDelete?.amount.toLocaleString()} {state.settings.currencySymbol}</p>
        </div>
        <div className="flex justify-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button variant="secondary" onClick={() => setIsDeleteModalOpen(false)}>إلغاء</Button>
          <Button variant="danger" onClick={handleDelete}>حذف نهائياً</Button>
        </div>
      </Modal>
    </div>
  );
}
