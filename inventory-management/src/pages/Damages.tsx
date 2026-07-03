import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { TrashIcon, PlusIcon, ExclamationTriangleIcon, MagnifyingGlassIcon, ChartPieIcon, ArchiveBoxXMarkIcon } from "@heroicons/react/24/outline";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from "recharts";
import DataTable from "../components/DataTable";
import { UIModal as Modal } from "../components/ui/Modal";
import { showToast } from "../components/Toast";
import { Damage } from "../data/types";
import { PageHeader, Button, Input, Card, CardContent } from "../components/ui";

const REASON_TYPES = [
  { value: "expired", label: "منتهي الصلاحية", color: "#f97316", bgClass: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
  { value: "damaged", label: "تالف / مكسور", color: "#ef4444", bgClass: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
  { value: "lost", label: "مفقود", color: "#64748b", bgClass: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
];

export default function Damages() {
  const { state, deleteDamage } = useApp();
  const navigate = useNavigate();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [damageToDelete, setDamageToDelete] = useState<string | null>(null);

  const filteredDamages = state.damages.filter(
    (d) => d.productName.toLowerCase().includes(searchTerm.toLowerCase()) || 
           (d.notes && d.notes.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const totalLoss = useMemo(() => {
    return state.damages.reduce((sum, d) => sum + (d.quantity * d.costPrice), 0);
  }, [state.damages]);

  const confirmDelete = (id: string) => {
    setDamageToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const handleDelete = () => {
    if (damageToDelete) {
      deleteDamage(damageToDelete);
      showToast("success", "تم حذف سجل الهالك وإرجاع الكمية للمخزن");
      setIsDeleteModalOpen(false);
      setDamageToDelete(null);
    }
  };

  const getReasonInfo = (reason: Damage["reason"]) => {
    return REASON_TYPES.find((r) => r.value === reason) || REASON_TYPES[2];
  };

  // Pie Chart Data (Loss by Reason)
  const lossByReasonData = useMemo(() => {
    const grouped = REASON_TYPES.map(type => {
      const damagesOfType = state.damages.filter(d => d.reason === type.value);
      return {
        name: type.label,
        value: damagesOfType.reduce((sum, d) => sum + (d.quantity * d.costPrice), 0),
        count: damagesOfType.length,
        color: type.color
      };
    }).filter(item => item.value > 0);
    return grouped.sort((a, b) => b.value - a.value);
  }, [state.damages]);

  const columns = [
    {
      key: "date",
      label: "التاريخ",
      render: (damage: Damage) => (
        <span className="text-slate-600 dark:text-slate-400">
          {new Date(damage.date).toLocaleDateString("ar-EG")}
        </span>
      ),
      exportValue: (damage: Damage) => new Date(damage.date).toLocaleDateString("ar-EG")
    },
    {
      key: "productName",
      label: "المنتج",
      render: (damage: Damage) => (
        <span className="font-bold text-slate-800 dark:text-slate-200">{damage.productName}</span>
      ),
      exportValue: (damage: Damage) => damage.productName
    },
    {
      key: "reason",
      label: "السبب",
      render: (damage: Damage) => {
        const info = getReasonInfo(damage.reason);
        return (
          <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${info.bgClass}`}>
            {info.label}
          </span>
        );
      },
      exportValue: (damage: Damage) => getReasonInfo(damage.reason).label
    },
    {
      key: "quantity",
      label: "الكمية",
      render: (damage: Damage) => (
        <span className="font-bold text-slate-700 dark:text-slate-300">{damage.quantity}</span>
      ),
      exportValue: (damage: Damage) => damage.quantity
    },
    {
      key: "loss",
      label: "الخسارة (التكلفة)",
      render: (damage: Damage) => (
        <span className="font-bold text-rose-600 dark:text-rose-400">
          {(damage.quantity * damage.costPrice).toLocaleString()} {state.settings.currencySymbol}
        </span>
      ),
      exportValue: (damage: Damage) => damage.quantity * damage.costPrice
    },
    {
      key: "createdBy",
      label: "بواسطة",
      render: (damage: Damage) => (
        <span className="text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
          {damage.createdBy}
        </span>
      ),
      exportValue: (damage: Damage) => damage.createdBy
    },
  ];

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 text-sm dir-rtl">
          <p className="font-bold text-slate-800 dark:text-slate-200 mb-1">{payload[0].name}</p>
          <p className="text-rose-600 dark:text-rose-400 font-bold mb-1">
            القيمة: {payload[0].value.toLocaleString()} {state.settings.currencySymbol}
          </p>
          <p className="text-slate-500 text-xs">عدد السجلات: {payload[0].payload.count}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="سجل الهالك والتوالف"
        description="إدارة ومتابعة البضائع التالفة ومنتهية الصلاحية والخسائر الناتجة عنها"
        badge={{ label: `${state.damages.length} سجل`, variant: "danger" }}
        actions={
          <Button variant="primary" onClick={() => navigate("/damages/new")} className="bg-rose-600 hover:bg-rose-700">
            <PlusIcon className="w-5 h-5 ml-1" /> تسجيل هالك جديد
          </Button>
        }
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              type="text"
              placeholder="بحث في سجل الهالك باسم المنتج أو الملاحظات..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-4 pr-10 border-rose-200 dark:border-rose-900/50 focus:border-rose-500 focus:ring-rose-500/20"
            />
          </div>
        </div>
      </PageHeader>

      {/* Stats & Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in stagger-children">
        <div className="lg:col-span-1 space-y-4">
          <Card className="bg-gradient-to-br from-rose-500 to-rose-600 border-none shadow-rose-500/20 shadow-lg text-white">
            <CardContent className="p-6 relative overflow-hidden">
              <div className="relative z-10">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-4">
                  <ExclamationTriangleIcon className="w-6 h-6" />
                </div>
                <p className="text-rose-100 text-sm font-medium mb-1">إجمالي الخسائر (قيمة التكلفة)</p>
                <p className="text-3xl font-bold">{totalLoss.toLocaleString()} {state.settings.currencySymbol}</p>
              </div>
              <div className="absolute -left-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center shrink-0">
                <ArchiveBoxXMarkIcon className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <p className="text-sm text-slate-500">عدد الحركات المسجلة</p>
                <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{state.damages.length}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-2 flex flex-col">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <ChartPieIcon className="w-5 h-5 text-rose-500" />
            <h3 className="font-bold text-slate-800 dark:text-slate-200">توزيع الخسائر حسب السبب</h3>
          </div>
          <CardContent className="p-6 flex-1 flex flex-col justify-center items-center">
            {lossByReasonData.length > 0 ? (
              <div className="w-full h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={lossByReasonData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={90}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {lossByReasonData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Legend layout="vertical" verticalAlign="middle" align="left" wrapperStyle={{ direction: 'rtl' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="text-center text-slate-500 flex flex-col items-center justify-center h-full">
                <ChartPieIcon className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-2" />
                <p>لا توجد بيانات هالك لعرض المخطط</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <div className="animate-fade-in animate-delay-200">
        <DataTable<Damage>
          columns={columns}
          data={filteredDamages}
          keyField="id"
          exportFileName="سجل_الهالك"
          actions={(damage) => (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => confirmDelete(damage.id)} title="حذف السجل (إرجاع الكمية)">
                <TrashIcon className="w-5 h-5 text-rose-600" />
              </Button>
            </div>
          )}
          emptyMessage="لا توجد سجلات هالك تطابق بحثك"
        />
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="تأكيد حذف السجل"
        size="sm"
      >
        <div className="text-center py-4">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-rose-100 dark:bg-rose-500/20 flex items-center justify-center">
            <TrashIcon className="w-8 h-8 text-rose-600 dark:text-rose-400" />
          </div>
          <p className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">هل أنت متأكد من حذف سجل الهالك هذا؟</p>
          <p className="text-slate-500 text-sm">سيتم التراجع عن هذا السجل وستعود الكمية إلى رصيد المخزن المتاح.</p>
        </div>
        <div className="flex justify-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button variant="secondary" onClick={() => setIsDeleteModalOpen(false)}>إلغاء</Button>
          <Button variant="danger" onClick={handleDelete}>تأكيد الحذف والإرجاع</Button>
        </div>
      </Modal>
    </div>
  );
}
