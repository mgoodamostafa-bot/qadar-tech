import { useState } from "react";
import { Link } from "react-router-dom";
import { PlusIcon, PrinterIcon, MagnifyingGlassIcon, UserIcon, TrashIcon, ArrowDownTrayIcon, FunnelIcon, XMarkIcon } from "@heroicons/react/24/outline";
import DataTable from "../components/DataTable";
import { UIModal as Modal } from "../components/ui/Modal";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { Sale } from "../data/types";
import ReceiptModal from "../components/ReceiptModal";
import { PageHeader, Button, Input, Card, CardContent } from "../components/ui";

export default function Sales() {
  const { state, deleteSale } = useApp();
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [saleToDelete, setSaleToDelete] = useState<string | null>(null);

  // Excel Export ZIP States
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportRange, setExportRange] = useState<"week" | "month" | "three_months" | "custom" | "all">("month");
  const [exportStartDate, setExportStartDate] = useState("");
  const [exportEndDate, setExportEndDate] = useState("");
  const [isExporting, setIsExporting] = useState(false);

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

      const salesToExport = state.sales.filter(sale => {
        const saleDate = new Date(sale.createdAt);
        return saleDate >= startLimit && saleDate <= endLimit;
      });

      if (salesToExport.length === 0) {
        showToast("warning", "لا توجد فواتير مبيعات في الفترة المحددة.");
        setIsExporting(false);
        return;
      }

      const JSZip = (await import("jszip")).default;
      const XLSX = await import("xlsx");

      const zip = new JSZip();

      salesToExport.forEach(sale => {
        const saleDate = new Date(sale.createdAt);
        const yyyy = saleDate.getFullYear();
        const mm = String(saleDate.getMonth() + 1).padStart(2, '0');
        const dd = String(saleDate.getDate()).padStart(2, '0');
        const dateStr = `${yyyy}-${mm}-${dd}`;
        
        const customerName = (sale.customerName || "عميل_نقدي").replace(/[/?%*:|"<>\s\\]+/g, "_");
        const invoiceNum = sale.invoiceNumber || sale.id.slice(-6).toUpperCase();
        
        const fileName = `${dateStr} - ${customerName} - #${invoiceNum}.xlsx`;

        const ws_data = [
          ["Qedar Tech ERP / POS System", "", "", "", ""],
          ["فاتورة مبيعات رقم", `#${invoiceNum}`, "", "", ""],
          [],
          ["تفاصيل العميل والعملية:", "", "", "", ""],
          ["اسم العميل:", sale.customerName || "عميل نقدي", "", "طريقة الدفع:", sale.paymentMethod === "cash" ? "نقدي" : sale.paymentMethod === "card" ? "بطاقة" : sale.paymentMethod === "transfer" ? "تحويل" : "متعدد"],
          ["التاريخ والوقت:", saleDate.toLocaleString("ar-EG"), "", "الكاشير:", sale.cashierName || "مدير النظام"],
          [],
          ["بيان السلع والمبيعات:", "", "", "", ""],
          ["الرقم", "اسم المنتج", "الكمية", "سعر الوحدة", "الإجمالي"],
        ];

        sale.items.forEach((item, index) => {
          ws_data.push([
            (index + 1).toString(),
            item.productName,
            item.quantity.toString(),
            item.price.toLocaleString("ar-EG") + " ج.م",
            (item.quantity * item.price).toLocaleString("ar-EG") + " ج.م"
          ]);
        });

        ws_data.push([]);
        ws_data.push(["الخلاصة المالية:", "", "", "", ""]);
        ws_data.push(["المجموع الفرعي", "", "", "", sale.subtotal.toLocaleString("ar-EG") + " ج.م"]);
        if (sale.discount > 0) {
          ws_data.push(["الخصم", "", "", "", sale.discount.toLocaleString("ar-EG") + " ج.م"]);
        }
        if (sale.tax > 0) {
          ws_data.push(["الضريبة (VAT)", "", "", "", sale.tax.toLocaleString("ar-EG") + " ج.م"]);
        }
        ws_data.push(["الإجمالي الكلي", "", "", "", sale.total.toLocaleString("ar-EG") + " ج.م"]);
        ws_data.push(["المدفوع", "", "", "", sale.paid.toLocaleString("ar-EG") + " ج.م"]);
        ws_data.push(["المتبقي في الذمة", "", "", "", sale.remaining.toLocaleString("ar-EG") + " ج.م"]);

        const ws = XLSX.utils.aoa_to_sheet(ws_data);
        
        const max_cols = ws_data.reduce((max, r) => Math.max(max, r.length), 0);
        ws['!cols'] = Array(max_cols).fill({ wch: 20 });

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, `فاتورة ${invoiceNum}`);
        
        const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        zip.file(fileName, excelBuffer);
      });

      const content = await zip.generateAsync({ type: "blob" });
      const rangeText = 
        exportRange === "week" ? "أسبوعي" :
        exportRange === "month" ? "شهري" :
        exportRange === "three_months" ? "ربع_سنوي" :
        exportRange === "custom" ? `مخصص_${exportStartDate}_إلى_${exportEndDate}` : "كافة_الفواتير";

      const zipName = `فواتير_المبيعات_${rangeText}_${new Date().toISOString().split('T')[0]}.zip`;

      const url = URL.createObjectURL(content);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", zipName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      showToast("success", `تم تصدير عدد (${salesToExport.length}) فاتورة بنجاح في ملف ZIP مضغوط.`);
      setIsExportModalOpen(false);
    } catch (err) {
      console.error(err);
      showToast("error", "فشل تصدير الفواتير كملف ZIP.");
    } finally {
      setIsExporting(false);
    }
  };

  const filteredSales = state.sales.filter((sale) => {
    const searchLower = searchTerm.toLowerCase().trim();
    if (!searchLower) {
      const matchesDate = !dateFilter || (sale.createdAt && typeof sale.createdAt === 'string' && sale.createdAt.startsWith(dateFilter));
      const matchesStatus = statusFilter === "all" || 
                            (statusFilter === "paid" && sale.remaining === 0) || 
                            (statusFilter === "unpaid" && sale.remaining > 0);
      return matchesDate && matchesStatus;
    }
    if (searchLower === '#') {
      const matchesDate = !dateFilter || (sale.createdAt && typeof sale.createdAt === 'string' && sale.createdAt.startsWith(dateFilter));
      const matchesStatus = statusFilter === "all" || 
                            (statusFilter === "paid" && sale.remaining === 0) || 
                            (statusFilter === "unpaid" && sale.remaining > 0);
      return matchesDate && matchesStatus;
    }

    const cleanSearch = searchLower.startsWith('#') ? searchLower.slice(1) : searchLower;

    const customerMatch = sale.customerName && String(sale.customerName).toLowerCase().includes(cleanSearch);
    const rawNumMatch = sale.invoiceNumber && sale.invoiceNumber.toString().includes(cleanSearch);
    
    const invoiceSuffix = sale.invoiceNumber 
      ? sale.invoiceNumber.toString() 
      : (sale.id && typeof sale.id === 'string' ? sale.id.slice(-6).toUpperCase() : '');
    const displayedInvoiceNum = `#${invoiceSuffix}`.toLowerCase();
    const displayedMatch = displayedInvoiceNum.includes(searchLower) || displayedInvoiceNum.includes(cleanSearch);

    const productMatch = sale.items && sale.items.some(item => 
      item.productName && String(item.productName).toLowerCase().includes(cleanSearch)
    );
    
    const cashierMatch = sale.cashierName && String(sale.cashierName).toLowerCase().includes(cleanSearch);
    const repMatch = sale.representativeName && String(sale.representativeName).toLowerCase().includes(cleanSearch);
    
    let paymentMethodStrAr = '';
    if (sale.paymentMethod === 'cash') paymentMethodStrAr = 'كاش نقدا نقداً نقدي';
    else if (sale.paymentMethod === 'card') paymentMethodStrAr = 'بطاقة شبكة فيزا مدى';
    else if (sale.paymentMethod === 'transfer') paymentMethodStrAr = 'تحويل بنكي بنك';
    else if (sale.paymentMethod === 'multiple') paymentMethodStrAr = 'متعدد مختلط';
    const paymentMatch = (sale.paymentMethod && String(sale.paymentMethod).toLowerCase().includes(cleanSearch)) ||
                         (paymentMethodStrAr && paymentMethodStrAr.includes(cleanSearch));

    const notesMatch = sale.notes && String(sale.notes).toLowerCase().includes(cleanSearch);
    
    let dateStr = '';
    if (sale.createdAt) {
      try {
        const dateObj = typeof (sale.createdAt as any).toDate === 'function' 
          ? (sale.createdAt as any).toDate() 
          : new Date(sale.createdAt);
        if (!isNaN(dateObj.getTime())) {
          dateStr = dateObj.toLocaleDateString("ar-EG");
        }
      } catch (e) {
        console.error(e);
      }
    }
    const dateMatch = dateStr.includes(cleanSearch);

    const matchesSearch = customerMatch || rawNumMatch || displayedMatch || productMatch || cashierMatch || repMatch || paymentMatch || notesMatch || dateMatch;
    
    const matchesDate = !dateFilter || (sale.createdAt && typeof sale.createdAt === 'string' && sale.createdAt.startsWith(dateFilter));
    const matchesStatus = statusFilter === "all" || 
                          (statusFilter === "paid" && sale.remaining === 0) || 
                          (statusFilter === "unpaid" && sale.remaining > 0);
    return matchesSearch && matchesDate && matchesStatus;
  });

  const openReceipt = (sale: Sale) => {
    setSelectedSale(sale);
    setIsReceiptOpen(true);
  };

  const columns = [
    {
      key: "invoiceNumber",
      label: "رقم الفاتورة",
      render: (sale: Sale) => (
        <span className="font-mono font-bold text-cyan-600">#{sale.invoiceNumber || sale.id.slice(-6).toUpperCase()}</span>
      ),
      exportValue: (sale: Sale) => `#${sale.invoiceNumber || sale.id.slice(-6).toUpperCase()}`,
    },
    {
      key: "customerName",
      label: "العميل",
      render: (sale: Sale) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            <UserIcon className="w-4 h-4 text-slate-500" />
          </div>
          <span className="font-medium text-slate-800 dark:text-slate-200">{sale.customerName || "عميل نقدي"}</span>
        </div>
      ),
      exportValue: (sale: Sale) => sale.customerName,
    },
    {
      key: "items",
      label: "المنتجات",
      render: (sale: Sale) => (
        <span className="text-slate-600 dark:text-slate-400">{sale.items.length} منتجات</span>
      ),
      exportValue: (sale: Sale) => `${sale.items.length} أصناف`,
    },
    {
      key: "total",
      label: "الإجمالي",
      render: (sale: Sale) => (
        <span className="font-bold text-emerald-600 tabular-nums">{sale.total.toLocaleString()} {state.settings.currencySymbol}</span>
      ),
      exportValue: (sale: Sale) => sale.total,
    },
    {
      key: "remaining",
      label: "الحالة",
      render: (sale: Sale) => (
        sale.remaining > 0 ? (
          <span className="qd-badge qd-badge--danger whitespace-nowrap">
            متبقي: {sale.remaining.toLocaleString()} {state.settings.currencySymbol}
          </span>
        ) : (
          <span className="qd-badge qd-badge--success whitespace-nowrap">خالص الدفع</span>
        )
      ),
      exportValue: (sale: Sale) => sale.remaining,
    },
    {
      key: "createdAt",
      label: "التاريخ",
      render: (sale: Sale) => (
        <span className="text-slate-500 dark:text-slate-400 text-sm">
          {new Date(sale.createdAt).toLocaleDateString("ar-EG", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      ),
      exportValue: (sale: Sale) => new Date(sale.createdAt).toLocaleString("ar-EG"),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="سجل المبيعات"
        description="إدارة ومتابعة فواتير البيع للعملاء"
        badge={{ label: `${state.sales.length} عملية`, variant: "primary" }}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setIsExportModalOpen(true)}>
              <ArrowDownTrayIcon className="w-5 h-5 ml-1" /> تصدير
            </Button>
            <Link to="/sales/new">
              <Button variant="primary">
                <PlusIcon className="w-5 h-5 ml-1" /> فاتورة جديدة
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
              placeholder="بحث برقم الفاتورة أو العميل..."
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
                <option value="paid">خالص الدفع (مسدد بالكامل)</option>
                <option value="unpaid">آجل (يوجد متبقي)</option>
              </select>
            </div>
          </div>
        )}
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 stagger-children animate-fade-in">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-sm mb-1">إجمالي المبيعات</p>
                <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                  {state.sales.reduce((sum, s) => sum + s.total, 0).toLocaleString()} {state.settings.currencySymbol}
                </p>
              </div>
              <div className="w-12 h-12 bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400 rounded-full flex items-center justify-center">
                <ArrowDownTrayIcon className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-sm mb-1">المبيعات الآجلة (المتبقي)</p>
                <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                  {state.sales.reduce((sum, s) => sum + s.remaining, 0).toLocaleString()} {state.settings.currencySymbol}
                </p>
              </div>
              <div className="w-12 h-12 bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-full flex items-center justify-center">
                <ArrowDownTrayIcon className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-sm mb-1">متوسط قيمة الفاتورة</p>
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {state.sales.length > 0
                    ? Math.round(state.sales.reduce((sum, s) => sum + s.total, 0) / state.sales.length).toLocaleString()
                  : 0} {state.settings.currencySymbol}
                </p>
              </div>
              <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center">
                <ArrowDownTrayIcon className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="animate-fade-in animate-delay-200">
        <DataTable<Sale>
          columns={columns}
          data={filteredSales}
          keyField="id"
          exportFileName="سجل_المبيعات"
          actions={(sale) => (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => openReceipt(sale)} title="طباعة الإيصال">
                <PrinterIcon className="w-4 h-4 text-cyan-600" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => {
                setSaleToDelete(sale.id);
                setIsDeleteConfirmOpen(true);
              }} title="حذف الفاتورة">
                <TrashIcon className="w-4 h-4 text-rose-600" />
              </Button>
            </div>
          )}
          emptyMessage="لا توجد فواتير مطابقة لعملية البحث"
        />
      </div>

      <ReceiptModal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        sale={selectedSale}
      />

      <Modal
        isOpen={isDeleteConfirmOpen}
        onClose={() => setIsDeleteConfirmOpen(false)}
        title="تأكيد حذف الفاتورة"
        size="sm"
      >
        <div className="text-center py-4">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-rose-100 dark:bg-rose-500/20 flex items-center justify-center">
            <TrashIcon className="w-8 h-8 text-rose-600 dark:text-rose-400" />
          </div>
          <p className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">هل أنت متأكد من حذف هذه الفاتورة؟</p>
          <p className="text-slate-500 text-sm">سيتم استرجاع الكميات المباعة إلى المخزن وتعديل مديونية العميل إن وجدت. هذا الإجراء لا يمكن التراجع عنه.</p>
        </div>
        <div className="flex justify-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button variant="secondary" onClick={() => setIsDeleteConfirmOpen(false)}>إلغاء</Button>
          <Button variant="danger" onClick={() => {
            if (saleToDelete) {
              deleteSale(saleToDelete);
              setIsDeleteConfirmOpen(false);
              setSaleToDelete(null);
            }
          }}>حذف نهائياً</Button>
        </div>
      </Modal>

      <Modal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="تصدير الفواتير كملفات Excel مضغوطة"
        size="md"
      >
        <div className="space-y-4" dir="rtl">
          <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
            حدد الفترة الزمنية لتجميع وتصدير كافة فواتير المبيعات كملفات Excel مستقلة مجمعة في مجلد ZIP مضغوط واحد. يتم تسمية كل فاتورة تلقائياً باسم العميل وتاريخ الفاتورة.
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
                      ? "bg-cyan-600 border-cyan-600 text-white shadow-md shadow-cyan-500/20"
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
                  ? "bg-cyan-600 border-cyan-600 text-white shadow-md shadow-cyan-500/20"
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
              className="min-w-[150px]"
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
    </div>
  );
}
