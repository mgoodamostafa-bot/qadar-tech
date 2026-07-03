import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PlusIcon, MagnifyingGlassIcon, PrinterIcon, TrashIcon, ArrowDownTrayIcon, BuildingStorefrontIcon, FunnelIcon, ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import DataTable from "../components/DataTable";
import { UIModal as Modal } from "../components/ui/Modal";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { Purchase } from "../data/types";
import { PageHeader, Button, Input, Card, CardContent } from "../components/ui";
import SmartInvoiceScannerModal from "../components/SmartInvoiceScannerModal";

export default function Purchases() {
  const { state, deletePurchase } = useApp();
  const navigate = useNavigate();
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [purchaseToDelete, setPurchaseToDelete] = useState<string | null>(null);

  // Excel Export ZIP States
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportRange, setExportRange] = useState<"week" | "month" | "three_months" | "custom" | "all">("month");
  const [exportStartDate, setExportStartDate] = useState("");
  const [exportEndDate, setExportEndDate] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  // Scanner States
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  const getProductName = (productId: string) => {
    const product = state.products.find((p) => p.id === productId);
    return product?.name || "";
  };

  const handleExportZipExcel = async () => {
    setIsExporting(true);
    try {
      const now = new Date();
      let startLimit = new Date(0);
      let endLimit = new Date();

      if (exportRange === "week") {
        startLimit = new Date();
        startLimit.setDate(now.getDate() - 7);
        startLimit.setHours(0, 0, 0, 0);
      } else if (exportRange === "month") {
        startLimit = new Date();
        startLimit.setDate(now.getDate() - 30);
        startLimit.setHours(0, 0, 0, 0);
      } else if (exportRange === "three_months") {
        startLimit = new Date();
        startLimit.setDate(now.getDate() - 90);
        startLimit.setHours(0, 0, 0, 0);
      } else if (exportRange === "custom") {
        if (!exportStartDate || !exportEndDate) {
          showToast("error", "يرجى تحديد تاريخ البدء والانتهاء.");
          setIsExporting(false);
          return;
        }
        startLimit = new Date(exportStartDate);
        startLimit.setHours(0, 0, 0, 0);
        
        endLimit = new Date(exportEndDate);
        endLimit.setHours(23, 59, 59, 999);
      }

      const purchasesToExport = state.purchases.filter(purchase => {
        const purchaseDate = new Date(purchase.createdAt);
        return purchaseDate >= startLimit && purchaseDate <= endLimit;
      });

      if (purchasesToExport.length === 0) {
        showToast("warning", "لا توجد أذونات مشتريات في الفترة المحددة.");
        setIsExporting(false);
        return;
      }

      const JSZip = (await import("jszip")).default;
      const XLSX = await import("xlsx");

      const zip = new JSZip();

      purchasesToExport.forEach(purchase => {
        const purchaseDate = new Date(purchase.createdAt);
        const yyyy = purchaseDate.getFullYear();
        const mm = String(purchaseDate.getMonth() + 1).padStart(2, '0');
        const dd = String(purchaseDate.getDate()).padStart(2, '0');
        const dateStr = `${yyyy}-${mm}-${dd}`;
        
        const supplierName = (purchase.supplierName || "مورد_غير_معروف").replace(/[/?%*:|"<>\s\\]+/g, "_");
        const purchaseNum = purchase.id.slice(-6).toUpperCase();
        
        const fileName = `${dateStr} - ${supplierName} - #${purchaseNum}.xlsx`;

        const ws_data = [
          ["Qedar Tech ERP / POS System", "", "", "", ""],
          ["إذن توريد مشتريات رقم", `#${purchaseNum}`, "", "", ""],
          [],
          ["تفاصيل المورد والعملية:", "", "", "", ""],
          ["اسم المورد:", purchase.supplierName, "", "طريقة الدفع:", purchase.paymentMethod === "cash" ? "نقدي" : purchase.paymentMethod === "card" ? "بطاقة" : purchase.paymentMethod === "transfer" ? "تحويل" : "آجل"],
          ["التاريخ والوقت:", purchaseDate.toLocaleString("ar-EG"), "", "المستلم:", "أمين المخزن"],
          [],
          ["بيان السلع والمشتريات الموردة:", "", "", "", ""],
          ["الرقم", "اسم المنتج", "الكمية", "سعر الشراء", "الإجمالي"],
        ];

        purchase.items.forEach((item, index) => {
          ws_data.push([
            (index + 1).toString(),
            getProductName(item.productId) || item.productName || "منتج غير معروف",
            item.quantity.toString(),
            item.price.toLocaleString("ar-EG") + " ج.م",
            (item.quantity * item.price).toLocaleString("ar-EG") + " ج.م"
          ]);
        });

        ws_data.push([]);
        ws_data.push(["الخلاصة المالية:", "", "", "", ""]);
        ws_data.push(["المجموع الفرعي", "", "", "", purchase.subtotal.toLocaleString("ar-EG") + " ج.م"]);
        if (purchase.discount && purchase.discount > 0) {
          ws_data.push(["الخصم", "", "", "", purchase.discount.toLocaleString("ar-EG") + " ج.م"]);
        }
        if (purchase.tax && purchase.tax > 0) {
          ws_data.push(["الضريبة (VAT)", "", "", "", purchase.tax.toLocaleString("ar-EG") + " ج.م"]);
        }
        ws_data.push(["الإجمالي الكلي", "", "", "", purchase.total.toLocaleString("ar-EG") + " ج.م"]);
        ws_data.push(["المدفوع للمورد", "", "", "", purchase.paid.toLocaleString("ar-EG") + " ج.م"]);
        ws_data.push(["المتبقي (آجل دين)", "", "", "", purchase.remaining.toLocaleString("ar-EG") + " ج.م"]);
        if (purchase.dueDate && purchase.remaining > 0) {
          ws_data.push(["تاريخ الاستحقاق الديني", "", "", "", purchase.dueDate]);
        }

        const ws = XLSX.utils.aoa_to_sheet(ws_data);
        
        const max_cols = ws_data.reduce((max, r) => Math.max(max, r.length), 0);
        ws['!cols'] = Array(max_cols).fill({ wch: 20 });

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, `إذن شراء ${purchaseNum}`);
        
        const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        zip.file(fileName, excelBuffer);
      });

      const content = await zip.generateAsync({ type: "blob" });
      const rangeText = 
        exportRange === "week" ? "أسبوعي" :
        exportRange === "month" ? "شهري" :
        exportRange === "three_months" ? "ربع_سنوي" :
        exportRange === "custom" ? `مخصص_${exportStartDate}_إلى_${exportEndDate}` : "كافة_الفواتير";

      const zipName = `فواتير_المشتريات_${rangeText}_${new Date().toISOString().split('T')[0]}.zip`;

      const url = URL.createObjectURL(content);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", zipName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      showToast("success", `تم تصدير عدد (${purchasesToExport.length}) إذن شراء بنجاح في ملف ZIP مضغوط.`);
      setIsExportModalOpen(false);
    } catch (err) {
      console.error(err);
      showToast("error", "فشل تصدير الفواتير كملف ZIP.");
    } finally {
      setIsExporting(false);
    }
  };

  const openReceipt = (purchase: Purchase) => {
    setSelectedPurchase(purchase);
    setIsReceiptOpen(true);
  };

  const filteredPurchases = state.purchases.filter((purchase) => {
    const matchesSearch = purchase.supplierName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          purchase.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDate = !dateFilter || purchase.createdAt.startsWith(dateFilter);
    const matchesStatus = statusFilter === "all" || 
                          (statusFilter === "paid" && purchase.remaining === 0) || 
                          (statusFilter === "unpaid" && purchase.remaining > 0) ||
                          (statusFilter === "overdue" && purchase.remaining > 0 && purchase.dueDate && new Date(purchase.dueDate) < new Date());
    return matchesSearch && matchesDate && matchesStatus;
  });

  const columns = [
    {
      key: "id",
      label: "رقم الإذن",
      render: (purchase: Purchase) => (
        <span className="font-mono font-bold text-indigo-600">#{purchase.id.slice(-6).toUpperCase()}</span>
      ),
    },
    {
      key: "supplierName",
      label: "المورد",
      render: (purchase: Purchase) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            <BuildingStorefrontIcon className="w-4 h-4 text-slate-500" />
          </div>
          <span className="font-medium text-slate-800 dark:text-slate-200">{purchase.supplierName}</span>
        </div>
      ),
    },
    {
      key: "items",
      label: "المنتجات",
      render: (purchase: Purchase) => (
        <span className="text-slate-600 dark:text-slate-400">{purchase.items.length} منتجات</span>
      ),
    },
    {
      key: "total",
      label: "الإجمالي",
      render: (purchase: Purchase) => (
        <span className="font-bold text-indigo-600 tabular-nums">{purchase.total.toLocaleString()} {state.settings.currencySymbol}</span>
      ),
    },
    {
      key: "status",
      label: "الحالة",
      render: (purchase: Purchase) => {
        const isOverdue = purchase.remaining > 0 && purchase.dueDate && new Date(purchase.dueDate) < new Date();
        
        if (purchase.remaining === 0) {
          return <span className="qd-badge qd-badge--success whitespace-nowrap">خالص الدفع</span>;
        } else if (isOverdue) {
          return (
            <div className="flex flex-col items-start gap-1">
              <span className="qd-badge qd-badge--danger whitespace-nowrap">
                متأخر السداد: {purchase.remaining.toLocaleString()} {state.settings.currencySymbol}
              </span>
              <span className="text-[10px] text-rose-500 font-semibold flex items-center gap-1">
                <ExclamationTriangleIcon className="w-3 h-3" />
                استحق في {new Date(purchase.dueDate!).toLocaleDateString('ar-EG')}
              </span>
            </div>
          );
        } else {
          return (
            <div className="flex flex-col items-start gap-1">
              <span className="qd-badge qd-badge--warning whitespace-nowrap">
                آجل: {purchase.remaining.toLocaleString()} {state.settings.currencySymbol}
              </span>
              {purchase.dueDate && (
                <span className="text-[10px] text-amber-600 font-semibold">
                  يستحق {new Date(purchase.dueDate).toLocaleDateString('ar-EG')}
                </span>
              )}
            </div>
          );
        }
      },
    },
    {
      key: "createdAt",
      label: "التاريخ",
      render: (purchase: Purchase) => (
        <span className="text-slate-500 dark:text-slate-400 text-sm">
          {new Date(purchase.createdAt).toLocaleDateString("ar-EG", {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </span>
      ),
    },
  ];

  const overdueCount = state.purchases.filter(p => p.remaining > 0 && p.dueDate && new Date(p.dueDate) < new Date()).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="سجل المشتريات"
        description="إدارة ومتابعة فواتير الشراء من الموردين"
        badge={{ label: `${state.purchases.length} عملية`, variant: "primary" }}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setIsExportModalOpen(true)}>
              <ArrowDownTrayIcon className="w-5 h-5 ml-1" /> تصدير
            </Button>
            <Button variant="secondary" className="bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border-emerald-200" onClick={() => setIsScannerOpen(true)}>
              القارئ الذكي (AI) 📸
            </Button>
            <Link to="/purchases/new">
              <Button variant="primary" className="bg-indigo-600 hover:bg-indigo-700">
                <PlusIcon className="w-5 h-5 ml-1" /> إذن شراء جديد
              </Button>
            </Link>
          </div>
        }
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              type="text"
              placeholder="بحث برقم الإذن أو المورد..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-4 pr-10"
            />
          </div>
          <Button variant="secondary" onClick={() => setShowFilters(!showFilters)} className={showFilters ? 'bg-slate-100 dark:bg-slate-800' : ''}>
            <FunnelIcon className="w-5 h-5 ml-1" /> فلاتر متقدمة
          </Button>
        </div>
        
        {/* Advanced Filters Panel */}
        {showFilters && (
          <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-4 animate-slide-down">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">التاريخ</label>
              <Input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">حالة الدفع</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="qd-select py-2"
              >
                <option value="all">جميع الحالات</option>
                <option value="paid">خالص الدفع</option>
                <option value="unpaid">آجل (يوجد متبقي)</option>
                <option value="overdue">متأخر السداد</option>
              </select>
            </div>
          </div>
        )}
      </PageHeader>

      {/* Alerts */}
      {overdueCount > 0 && (
        <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-xl p-4 flex items-start gap-3 animate-fade-in">
          <div className="bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 p-2 rounded-lg shrink-0">
            <ExclamationTriangleIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-rose-800 dark:text-rose-300">تنبيه تأخير سداد للموردين</h3>
            <p className="text-sm text-rose-600 dark:text-rose-400 mt-1">
              يوجد {overdueCount} فواتير مشتريات تجاوزت تاريخ الاستحقاق. يرجى مراجعة المديونيات وتسويتها.
            </p>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-500/20 mt-2 h-8 px-3"
              onClick={() => {
                setStatusFilter("overdue");
                setShowFilters(true);
              }}
            >
              عرض الفواتير المتأخرة
            </Button>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 stagger-children animate-fade-in">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-sm mb-1">إجمالي المشتريات</p>
                <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                  {state.purchases.reduce((sum, p) => sum + p.total, 0).toLocaleString()} {state.settings.currencySymbol}
                </p>
              </div>
              <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center">
                <ArrowDownTrayIcon className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-sm mb-1">المشتريات الآجلة (المتبقي)</p>
                <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                  {state.purchases.reduce((sum, p) => sum + p.remaining, 0).toLocaleString()} {state.settings.currencySymbol}
                </p>
              </div>
              <div className="w-12 h-12 bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-full flex items-center justify-center">
                <ExclamationTriangleIcon className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-sm mb-1">الموردين النشطين</p>
                <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                  {new Set(state.purchases.map(p => p.supplierName)).size}
                </p>
              </div>
              <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-full flex items-center justify-center">
                <BuildingStorefrontIcon className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <div className="animate-fade-in animate-delay-200">
        <DataTable<Purchase>
          columns={columns}
          data={filteredPurchases}
          keyField="id"
          actions={(purchase) => (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => openReceipt(purchase)} title="التفاصيل">
                <MagnifyingGlassIcon className="w-4 h-4 text-indigo-600" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => {
                setPurchaseToDelete(purchase.id);
                setIsDeleteConfirmOpen(true);
              }} title="حذف الإذن">
                <TrashIcon className="w-4 h-4 text-rose-600" />
              </Button>
            </div>
          )}
          emptyMessage="لا توجد مشتريات مطابقة لعملية البحث"
        />
      </div>

      {/* Details Modal */}
      {isReceiptOpen && selectedPurchase && (
        <Modal
          isOpen={isReceiptOpen}
          onClose={() => setIsReceiptOpen(false)}
          title="تفاصيل إذن الشراء"
          size="lg"
        >
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
              <div>
                <p className="text-sm text-slate-500">رقم الإذن</p>
                <p className="text-lg font-bold font-mono text-indigo-600 dark:text-indigo-400">#{selectedPurchase.id.slice(-6).toUpperCase()}</p>
              </div>
              <div className="text-left">
                <p className="text-sm text-slate-500">التاريخ والوقت</p>
                <p className="text-base font-bold text-slate-800 dark:text-slate-200 font-mono">
                  {new Date(selectedPurchase.createdAt).toLocaleString("ar-EG")}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                <p className="text-sm text-slate-500">المورد</p>
                <p className="text-base font-bold text-slate-800 dark:text-slate-200 mt-1">{selectedPurchase.supplierName}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                <p className="text-sm text-slate-500">طريقة الدفع</p>
                <p className="text-base font-bold text-slate-800 dark:text-slate-200 mt-1">
                  {selectedPurchase.paymentMethod === 'cash' ? 'نقدي (كاش)' :
                   selectedPurchase.paymentMethod === 'card' ? 'بطاقة' :
                   selectedPurchase.paymentMethod === 'transfer' ? 'تحويل' : 'آجل'}
                </p>
              </div>
            </div>

            {/* Table of items */}
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
              <table className="w-full text-right text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">المنتج</th>
                    <th className="px-4 py-3 font-semibold text-slate-600 dark:text-slate-300 text-center">الكمية</th>
                    <th className="px-4 py-3 font-semibold text-slate-600 dark:text-slate-300 text-center">سعر الشراء</th>
                    <th className="px-4 py-3 font-semibold text-slate-600 dark:text-slate-300 text-left">الإجمالي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedPurchase.items.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3 text-slate-800 dark:text-slate-200">{getProductName(item.productId)}</td>
                      <td className="px-4 py-3 text-center text-slate-700 dark:text-slate-300 font-bold">{item.quantity}</td>
                      <td className="px-4 py-3 text-center text-slate-700 dark:text-slate-300 font-bold">{item.price.toLocaleString()} ج.م</td>
                      <td className="px-4 py-3 text-left font-bold text-slate-900 dark:text-slate-100">{(item.price * item.quantity).toLocaleString()} ج.م</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="bg-indigo-50 dark:bg-indigo-900/20 p-5 rounded-xl space-y-3 border border-indigo-100 dark:border-indigo-800/50">
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                <span>المجموع الفرعي:</span>
                <span className="font-semibold">{selectedPurchase.subtotal.toLocaleString()} {state.settings.currencySymbol}</span>
              </div>
              
              {(selectedPurchase.discount || 0) > 0 && (
                <div className="flex justify-between items-center text-rose-600 dark:text-rose-400">
                  <span>الخصم:</span>
                  <span className="font-semibold">-{selectedPurchase.discount!.toLocaleString()} {state.settings.currencySymbol}</span>
                </div>
              )}
              
              {(selectedPurchase.tax || 0) > 0 && (
                <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                  <span>الضريبة:</span>
                  <span className="font-semibold">{selectedPurchase.tax!.toLocaleString()} {state.settings.currencySymbol}</span>
                </div>
              )}
              
              <div className="flex justify-between items-center pt-3 border-t border-indigo-200 dark:border-indigo-800/50 text-slate-800 dark:text-slate-100 font-bold text-base">
                <span>الإجمالي الكلي:</span>
                <span className="text-lg text-indigo-700 dark:text-indigo-400">{selectedPurchase.total.toLocaleString()} {state.settings.currencySymbol}</span>
              </div>
              
              <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400">
                <span>المبلغ المدفوع:</span>
                <span className="font-semibold">{selectedPurchase.paid.toLocaleString()} {state.settings.currencySymbol}</span>
              </div>
              
              {selectedPurchase.remaining > 0 && (
                <div className="flex justify-between items-center text-rose-600 dark:text-rose-400 font-bold">
                  <span>المتبقي (آجل دين للمورد):</span>
                  <span>{selectedPurchase.remaining.toLocaleString()} {state.settings.currencySymbol}</span>
                </div>
              )}
              
              {selectedPurchase.dueDate && selectedPurchase.remaining > 0 && (
                <div className="flex justify-between items-center text-xs text-amber-600 dark:text-amber-400 mt-2">
                  <span>تاريخ الاستحقاق:</span>
                  <span className="font-mono bg-amber-100 dark:bg-amber-900/30 px-2 py-1 rounded">{new Date(selectedPurchase.dueDate).toLocaleDateString('ar-EG')}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button variant="secondary" onClick={() => setIsReceiptOpen(false)}>
                إغلاق
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteConfirmOpen}
        onClose={() => setIsDeleteConfirmOpen(false)}
        title="تأكيد حذف إذن الشراء"
        size="sm"
      >
        <div className="text-center py-4">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-rose-100 dark:bg-rose-500/20 flex items-center justify-center">
            <TrashIcon className="w-8 h-8 text-rose-600 dark:text-rose-400" />
          </div>
          <p className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">هل أنت متأكد من حذف إذن الشراء هذا؟</p>
          <p className="text-slate-500 text-sm">سيتم خصم الكميات المضافة من المخزن وتعديل مديونية المورد إن وجدت. هذا الإجراء لا يمكن التراجع عنه.</p>
        </div>
        <div className="flex justify-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button variant="secondary" onClick={() => setIsDeleteConfirmOpen(false)}>إلغاء</Button>
          <Button variant="danger" onClick={() => {
            if (purchaseToDelete) {
              deletePurchase(purchaseToDelete);
              setIsDeleteConfirmOpen(false);
              setPurchaseToDelete(null);
            }
          }}>حذف نهائياً</Button>
        </div>
      </Modal>

      {/* Export ZIP Excel Modal */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="تصدير المشتريات كملفات Excel مضغوطة"
        size="md"
      >
        <div className="space-y-4" dir="rtl">
          <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
            حدد الفترة الزمنية لتجميع وتصدير كافة فواتير المشتريات كملفات Excel مستقلة مجمعة في مجلد ZIP مضغوط واحد. يتم تسمية كل فاتورة تلقائياً باسم المورد وتاريخ الفاتورة.
          </p>

          <div className="space-y-3">
            <label className="block text-slate-700 dark:text-slate-300 font-semibold text-xs">نطاق التصدير:</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'week', label: 'آخر 7 أيام' },
                { id: 'month', label: 'آخر 30 يوم' },
                { id: 'three_months', label: 'آخر 3 أشهر' },
                { id: 'all', label: 'جميع الفواتير' }
              ].map(range => (
                <button
                  key={range.id}
                  type="button"
                  onClick={() => setExportRange(range.id as any)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                    exportRange === range.id
                      ? "bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-500/20"
                      : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {range.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setExportRange("custom")}
              className={`w-full py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                exportRange === "custom"
                  ? "bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-500/20"
                  : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              نطاق تاريخ مخصص
            </button>
          </div>

          {exportRange === "custom" && (
            <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 animate-slide-down">
              <div>
                <label className="block text-slate-500 dark:text-slate-400 text-xs font-semibold mb-1">من تاريخ:</label>
                <Input
                  type="date"
                  value={exportStartDate}
                  onChange={(e) => setExportStartDate(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-slate-500 dark:text-slate-400 text-xs font-semibold mb-1">إلى تاريخ:</label>
                <Input
                  type="date"
                  value={exportEndDate}
                  onChange={(e) => setExportEndDate(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" onClick={() => setIsExportModalOpen(false)}>
              إلغاء
            </Button>
            <Button
              variant="primary"
              disabled={isExporting}
              onClick={handleExportZipExcel}
              className="bg-indigo-600 hover:bg-indigo-700 min-w-[150px]"
            >
              {isExporting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin ml-2"></div>
                  جاري التجميع...
                </>
              ) : (
                <>
                  <ArrowDownTrayIcon className="w-4 h-4 ml-1" />
                  تصدير وتحميل
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Smart Invoice Scanner Modal */}
      {isScannerOpen && (
        <SmartInvoiceScannerModal 
          onClose={() => setIsScannerOpen(false)}
          onImport={(items) => {
            navigate("/purchases/new", { state: { importedItems: items } });
          }}
        />
      )}
    </div>
  );
}