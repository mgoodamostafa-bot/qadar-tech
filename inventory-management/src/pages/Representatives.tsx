import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { PlusIcon, PencilSquareIcon, TrashIcon, MagnifyingGlassIcon, TruckIcon, BanknotesIcon, ChartBarIcon, PresentationChartLineIcon } from "@heroicons/react/24/outline";
import { BarChart as RechartsBarChart, Bar as RechartsBar, XAxis as RechartsXAxis, YAxis as RechartsYAxis, CartesianGrid as RechartsCartesianGrid, Tooltip as RechartsTooltipComponent, ResponsiveContainer as RechartsResponsiveContainer, Cell as RechartsCell } from "recharts";
import DataTable from "../components/DataTable";
import { UIModal as Modal } from "../components/ui/Modal";
import { useApp } from "../context/AppContext";
import { Representative } from "../data/types";
import { showToast } from "../components/Toast";
import { PageHeader, Button, Input, Card, CardContent } from "../components/ui";

const BarChart = RechartsBarChart as any;
const Bar = RechartsBar as any;
const XAxis = RechartsXAxis as any;
const YAxis = RechartsYAxis as any;
const CartesianGrid = RechartsCartesianGrid as any;
const RechartsTooltip = RechartsTooltipComponent as any;
const ResponsiveContainer = RechartsResponsiveContainer as any;
const Cell = RechartsCell as any;

export default function Representatives() {
  const { state, deleteRepresentative, addRepresentativeTransaction } = useApp();
  const navigate = useNavigate();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "dashboard">("table");
  
  const [isLedgerOpen, setIsLedgerOpen] = useState(false);
  const [selectedRep, setSelectedRep] = useState<Representative | null>(null);
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [repToDelete, setRepToDelete] = useState<Representative | null>(null);

  const [transactionAmount, setTransactionAmount] = useState<number | "">("");
  const [transactionNotes, setTransactionNotes] = useState("");

  const filteredReps = (state.representatives || []).filter((rep) =>
    rep.name.toLowerCase().includes(searchTerm.toLowerCase()) || rep.phone.includes(searchTerm)
  );

  const confirmDelete = (rep: Representative) => {
    setRepToDelete(rep);
    setIsDeleteModalOpen(true);
  };

  const handleDelete = () => {
    if (repToDelete) {
      deleteRepresentative(repToDelete.id);
      showToast("success", "تم حذف المندوب بنجاح");
      setIsDeleteModalOpen(false);
      setRepToDelete(null);
    }
  };

  const openLedger = (rep: Representative) => {
    setSelectedRep(rep);
    setIsLedgerOpen(true);
  };

  const handleAddPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRep || !transactionAmount || Number(transactionAmount) <= 0) return;

    addRepresentativeTransaction(selectedRep.id, {
      type: 'payment',
      amount: Number(transactionAmount),
      date: new Date().toISOString(),
      description: transactionNotes || 'دفع يومية / مستحقات',
      notes: transactionNotes,
    });

    showToast("success", "تم تسجيل الدفعة للمندوب بنجاح");
    setTransactionAmount("");
    setTransactionNotes("");
    
    // Update local selected rep state so ledger reflects changes immediately
    const updatedRep = state.representatives.find(r => r.id === selectedRep.id);
    if (updatedRep) setSelectedRep(updatedRep);
  };

  const columns = [
    {
      key: "name",
      label: "اسم المندوب",
      render: (rep: Representative) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
            <TruckIcon className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <p className="font-bold text-slate-800 dark:text-slate-200">{rep.name}</p>
            <p className="text-xs text-slate-500">{rep.phone}</p>
          </div>
        </div>
      ),
      exportValue: (rep: Representative) => rep.name
    },
    {
      key: "commissionRate",
      label: "نسبة العمولة",
      render: (rep: Representative) => (
        <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-sm font-bold">
          {rep.commissionRate}%
        </span>
      ),
      exportValue: (rep: Representative) => rep.commissionRate
    },
    {
      key: "balance",
      label: "الرصيد المستحق",
      render: (rep: Representative) => (
        <span className={`font-bold ${rep.balance > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`}>
          {rep.balance.toLocaleString()} {state.settings.currencySymbol}
        </span>
      ),
      exportValue: (rep: Representative) => rep.balance
    },
    {
      key: "active",
      label: "الحالة",
      render: (rep: Representative) => (
        <span className={`qd-badge ${rep.active ? 'qd-badge--success' : 'qd-badge--danger'}`}>
          {rep.active ? 'نشط' : 'موقوف'}
        </span>
      ),
      exportValue: (rep: Representative) => rep.active ? 'نشط' : 'موقوف'
    },
  ];

  // Stats
  const totalReps = (state.representatives || []).length;
  const totalActiveReps = (state.representatives || []).filter(r => r.active).length;
  const totalBalances = (state.representatives || []).reduce((sum, r) => sum + (r.balance > 0 ? r.balance : 0), 0);

  // Performance Dashboard Data
  const performanceData = useMemo(() => {
    return (state.representatives || []).map(rep => {
      const repSales = state.sales.filter(s => s.representativeId === rep.id);
      const totalSales = repSales.reduce((sum, s) => sum + s.total, 0);
      return {
        id: rep.id,
        name: rep.name.split(" ")[0], // First name for chart
        sales: totalSales,
        invoices: repSales.length
      };
    }).filter(d => d.sales > 0).sort((a, b) => b.sales - a.sales).slice(0, 5); // Top 5
  }, [state.representatives, state.sales]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 text-sm dir-rtl">
          <p className="font-bold text-slate-800 dark:text-slate-200 mb-1">المندوب: {label}</p>
          <p className="text-indigo-600 dark:text-indigo-400">
            المبيعات: <span className="font-bold">{payload[0].value.toLocaleString()} {state.settings.currencySymbol}</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="المناديب والمبيعات الخارجية"
        description="إدارة فريق المبيعات والمناديب وتتبع عمولاتهم ومستحقاتهم"
        badge={{ label: `${totalActiveReps} نشط`, variant: "primary" }}
        actions={
          <Button variant="primary" onClick={() => navigate("/representatives/new")} className="bg-indigo-600 hover:bg-indigo-700">
            <PlusIcon className="w-5 h-5 ml-1" /> إضافة مندوب
          </Button>
        }
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              type="text"
              placeholder="بحث باسم المندوب أو رقم الهاتف..."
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
                قائمة المناديب
              </button>
              <button
                onClick={() => setViewMode("dashboard")}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 ${
                  viewMode === "dashboard" ? "bg-white dark:bg-slate-700 shadow-sm text-indigo-600" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                لوحة الأداء
              </button>
            </div>
          </div>
        </div>
      </PageHeader>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 stagger-children animate-fade-in">
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm mb-1">إجمالي فريق المناديب</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{totalReps}</p>
            </div>
            <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center">
              <TruckIcon className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-500 to-amber-600 border-none shadow-amber-500/20 shadow-lg text-white">
          <CardContent className="p-6 relative overflow-hidden">
            <div className="relative z-10">
              <p className="text-amber-100 text-sm font-medium mb-1">المستحقات المطلوبة للمناديب</p>
              <p className="text-3xl font-bold">{totalBalances.toLocaleString()} {state.settings.currencySymbol}</p>
            </div>
            <div className="absolute -left-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          </CardContent>
        </Card>
      </div>

      {viewMode === "dashboard" ? (
        <div className="animate-fade-in">
          <Card>
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PresentationChartLineIcon className="w-5 h-5 text-indigo-500" />
                <h3 className="font-bold text-slate-800 dark:text-slate-200">أداء المناديب (أعلى 5 مناديب مبيعاً)</h3>
              </div>
            </div>
            <CardContent className="p-6">
              <div className="w-full h-[400px]">
                {performanceData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={performanceData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e2e8f0" />
                      <XAxis type="number" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                      <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} width={100} />
                      <RechartsTooltip cursor={{fill: 'rgba(226, 232, 240, 0.4)'}} content={<CustomTooltip />} />
                      <Bar dataKey="sales" radius={[0, 4, 4, 0]} maxBarSize={40}>
                        {performanceData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316'][index % 5]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-3">
                    <ChartBarIcon className="w-16 h-16 text-slate-300 dark:text-slate-700" />
                    <p>لا توجد بيانات مبيعات لعرض لوحة الأداء</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="animate-fade-in animate-delay-200">
          <DataTable<Representative>
            columns={columns}
            data={filteredReps}
            keyField="id"
            exportFileName="سجل_المناديب"
            actions={(rep) => (
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" onClick={() => openLedger(rep)} title="كشف حساب المندوب وتسوية العمولة">
                  <BanknotesIcon className="w-5 h-5 text-emerald-600" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => navigate(`/representatives/edit/${rep.id}`)} title="تعديل بيانات المندوب">
                  <PencilSquareIcon className="w-5 h-5 text-indigo-600" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => confirmDelete(rep)} title="حذف">
                  <TrashIcon className="w-5 h-5 text-rose-600" />
                </Button>
              </div>
            )}
            emptyMessage="لا يوجد مناديب مسجلين"
          />
        </div>
      )}

      {/* Ledger/Dashboard Modal for Specific Rep */}
      {selectedRep && (
        <Modal
          isOpen={isLedgerOpen}
          onClose={() => setIsLedgerOpen(false)}
          title={`كشف حساب: ${selectedRep.name}`}
          size="xl"
        >
          <div className="space-y-6">
            {/* Comprehensive Stats */}
            {(() => {
              const repSales = state.sales.filter(s => s.representativeId === selectedRep.id);
              const totalSales = repSales.reduce((sum, s) => sum + s.total, 0);
              const totalInvoices = repSales.length;
              const totalProfit = repSales.reduce((sum, s) => {
                return sum + s.items.reduce((itemSum, item) => {
                  const product = state.products.find(p => p.id === item.productId);
                  const costPrice = product ? product.wholesalePrice : 0;
                  return itemSum + ((item.price - costPrice) * item.quantity);
                }, 0);
              }, 0);
              const avgInvoice = totalInvoices > 0 ? totalSales / totalInvoices : 0;
              const totalCommissions = selectedRep.transactions.filter(t => t.type === 'commission').reduce((s, t) => s + t.amount, 0);
              const totalPayments = selectedRep.transactions.filter(t => t.type === 'payment').reduce((s, t) => s + t.amount, 0);

              return (
                <div className="space-y-6">
                  {/* Financial Summary Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-xl text-center">
                      <p className="text-xs text-indigo-600 dark:text-indigo-400 font-bold">المبيعات المحققة</p>
                      <p className="text-xl font-bold text-indigo-900 dark:text-indigo-300 mt-1">{totalSales.toLocaleString()}</p>
                    </div>
                    <div className="bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-xl text-center">
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">إجمالي العمولات</p>
                      <p className="text-xl font-bold text-emerald-900 dark:text-emerald-300 mt-1">{totalCommissions.toLocaleString()}</p>
                    </div>
                    <div className="bg-rose-50 dark:bg-rose-900/20 p-4 rounded-xl text-center">
                      <p className="text-xs text-rose-600 dark:text-rose-400 font-bold">المدفوع له</p>
                      <p className="text-xl font-bold text-rose-900 dark:text-rose-300 mt-1">{totalPayments.toLocaleString()}</p>
                    </div>
                    <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-xl text-center border border-amber-200 dark:border-amber-800">
                      <p className="text-xs text-amber-600 dark:text-amber-400 font-bold">الرصيد المستحق (الباقي له)</p>
                      <p className="text-xl font-bold text-amber-700 dark:text-amber-300 mt-1">{selectedRep.balance.toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Make Payment Form */}
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-xl border border-slate-200 dark:border-slate-700">
                      <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                        <BanknotesIcon className="w-5 h-5 text-emerald-500" />
                        تسجيل دفعة سداد للمندوب
                      </h4>
                      <form onSubmit={handleAddPayment} className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-500 mb-1.5">المبلغ المدفوع *</label>
                          <Input
                            type="number"
                            required
                            min="1"
                            value={transactionAmount}
                            onChange={(e) => setTransactionAmount(Number(e.target.value))}
                            className="text-left"
                            dir="ltr"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-500 mb-1.5">البيان / الملاحظة</label>
                          <Input
                            type="text"
                            placeholder="مثال: تسوية عمولات شهر مايو"
                            value={transactionNotes}
                            onChange={(e) => setTransactionNotes(e.target.value)}
                          />
                        </div>
                        <Button variant="primary" type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700">
                          تسجيل الدفعة واعتمادها
                        </Button>
                      </form>
                    </div>

                    {/* Transactions History */}
                    <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col h-full">
                      <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                        <ChartBarIcon className="w-5 h-5 text-indigo-500" />
                        سجل حركات العمولة والدفع
                      </h4>
                      <div className="flex-1 overflow-auto max-h-[300px] pr-2">
                        <div className="space-y-3">
                          {selectedRep.transactions.length === 0 ? (
                            <p className="text-center text-slate-500 py-8">لا توجد حركات مسجلة</p>
                          ) : (
                            selectedRep.transactions.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(t => (
                              <div key={t.id} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-100 dark:border-slate-700">
                                <div>
                                  <p className="font-bold text-slate-800 dark:text-slate-200">{t.notes || (t.type === 'commission' ? 'عمولة بيع' : 'دفعة سداد')}</p>
                                  <p className="text-xs text-slate-500">{new Date(t.date).toLocaleString('ar-EG')}</p>
                                </div>
                                <div className="text-left">
                                  <p className={`font-bold ${t.type === 'commission' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                    {t.type === 'commission' ? '+' : '-'}{t.amount.toLocaleString()} ج.م
                                  </p>
                                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${t.type === 'commission' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'}`}>
                                    {t.type === 'commission' ? 'مستحق له' : 'مدفوع له'}
                                  </span>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
          <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800 mt-6">
            <Button variant="secondary" onClick={() => setIsLedgerOpen(false)}>إغلاق</Button>
          </div>
        </Modal>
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
          <p className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">هل أنت متأكد من حذف هذا المندوب؟</p>
          <p className="text-slate-500">لا يمكن التراجع عن هذا الإجراء ولن يتم حساب عمولاته مجدداً.</p>
        </div>
        <div className="flex justify-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button variant="secondary" onClick={() => setIsDeleteModalOpen(false)}>إلغاء</Button>
          <Button variant="danger" onClick={handleDelete}>حذف نهائياً</Button>
        </div>
      </Modal>
    </div>
  );
}
