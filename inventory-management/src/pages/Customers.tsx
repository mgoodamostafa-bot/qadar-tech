import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PlusIcon, PencilSquareIcon, TrashIcon, MagnifyingGlassIcon, PhoneIcon, UserGroupIcon, StarIcon, DocumentTextIcon, PrinterIcon, FunnelIcon, EnvelopeIcon } from "@heroicons/react/24/outline";
import DataTable from "../components/DataTable";
import { UIModal as Modal } from "../components/ui/Modal";
import ReceiptModal from "../components/ReceiptModal";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { Customer, Sale } from "../data/types";
import { PageHeader, Button, Input, Card, CardContent } from "../components/ui";

export default function Customers() {
  const { state, deleteCustomer } = useApp();
  const navigate = useNavigate();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [debtFilter, setDebtFilter] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);

  // Ledger States
  const [isLedgerOpen, setIsLedgerOpen] = useState(false);
  const [ledgerCustomer, setLedgerCustomer] = useState<Customer | null>(null);
  const [ledgerSearchTerm, setLedgerSearchTerm] = useState("");
  
  // Receipt State
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<Sale | null>(null);

  // Manage Invoice State
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [selectedSaleToManage, setSelectedSaleToManage] = useState<Sale | null>(null);
  const [managePaymentAmount, setManagePaymentAmount] = useState<number | "">("");
  const [manageStatus, setManageStatus] = useState<"pending" | "delivered" | "cancelled">("delivered");
  const { updateSalePaymentAndStatus } = useApp();

  const filteredCustomers = state.customers.filter((customer) => {
    const matchesSearch = customer.name.toLowerCase().includes(searchTerm.toLowerCase()) || customer.phone.includes(searchTerm);
    const matchesType = typeFilter === "all" || customer.customerType === typeFilter;
    const matchesDebt = debtFilter ? customer.balance > 0 : true;
    return matchesSearch && matchesType && matchesDebt;
  });

  const openLedger = (customer: Customer) => {
    setLedgerCustomer(customer);
    setLedgerSearchTerm("");
    setIsLedgerOpen(true);
  };

  const confirmDelete = (customer: Customer) => {
    setCustomerToDelete(customer);
    setIsDeleteModalOpen(true);
  };

  const handleDelete = () => {
    if (customerToDelete) {
      deleteCustomer(customerToDelete.id);
      showToast("success", "تم حذف العميل بنجاح");
      setIsDeleteModalOpen(false);
      setCustomerToDelete(null);
    }
  };

  const columns = [
    {
      key: "name",
      label: "العميل",
      render: (customer: Customer) => (
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg
            ${customer.customerType === 'vip' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
              customer.customerType === 'wholesale' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
              'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}
          >
            {customer.name.charAt(0)}
          </div>
          <div>
            <p className="font-bold text-slate-800 dark:text-slate-200">{customer.name}</p>
            {customer.email && (
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <EnvelopeIcon className="w-3 h-3" /> {customer.email}
              </p>
            )}
          </div>
        </div>
      ),
      exportValue: (customer: Customer) => customer.name,
    },
    {
      key: "phone",
      label: "رقم الهاتف",
      render: (customer: Customer) => (
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400 font-mono text-sm">
          <PhoneIcon className="w-4 h-4" />
          <span dir="ltr">{customer.phone || "غير محدد"}</span>
        </div>
      ),
      exportValue: (customer: Customer) => customer.phone || "غير محدد",
    },
    {
      key: "customerType",
      label: "النوع",
      render: (customer: Customer) => {
        if (customer.customerType === 'vip') return <span className="qd-badge qd-badge--warning">VIP</span>;
        if (customer.customerType === 'wholesale') return <span className="qd-badge qd-badge--info">جملة</span>;
        return <span className="qd-badge qd-badge--neutral">تجزئة</span>;
      },
      exportValue: (customer: Customer) => customer.customerType === "vip" ? "VIP" : customer.customerType === "wholesale" ? "جملة" : "تجزئة",
    },
    {
      key: "loyaltyPoints",
      label: "النقاط",
      render: (customer: Customer) => (
        <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-bold bg-amber-50 dark:bg-amber-500/10 px-2 py-1 rounded-lg w-fit">
          <StarIcon className="w-4 h-4" />
          <span>{customer.loyaltyPoints.toLocaleString()}</span>
        </div>
      ),
      exportValue: (customer: Customer) => customer.loyaltyPoints,
    },
    {
      key: "totalPurchases",
      label: "إجمالي المشتريات",
      render: (customer: Customer) => (
        <span className="font-bold text-slate-700 dark:text-slate-300">
          {customer.totalPurchases.toLocaleString()} {state.settings.currencySymbol}
        </span>
      ),
      exportValue: (customer: Customer) => customer.totalPurchases,
    },
    {
      key: "balance",
      label: "الرصيد (الديون)",
      render: (customer: Customer) => (
        <span className={`font-bold px-2 py-1 rounded-lg ${
          customer.balance > 0 
            ? "text-rose-700 bg-rose-50 dark:text-rose-400 dark:bg-rose-500/10" 
            : "text-emerald-700 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-500/10"
        }`}>
          {customer.balance > 0 ? "-" : ""}{customer.balance.toLocaleString()} {state.settings.currencySymbol}
        </span>
      ),
      exportValue: (customer: Customer) => customer.balance,
    },
  ];

  // Stats
  const totalCustomers = state.customers.length;
  const vipCustomers = state.customers.filter((c) => c.customerType === "vip").length;
  const totalLoyaltyPoints = state.customers.reduce((sum, c) => sum + c.loyaltyPoints, 0);
  const totalDebt = state.customers.reduce((sum, c) => sum + Math.max(0, c.balance), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="العملاء"
        description="إدارة بيانات العملاء، حساباتهم، ونقاط الولاء"
        badge={{ label: `${totalCustomers} عميل`, variant: "primary" }}
        actions={
          <Button variant="primary" onClick={() => navigate("/customers/new")} className="bg-purple-600 hover:bg-purple-700">
            <PlusIcon className="w-5 h-5 ml-1" /> إضافة عميل
          </Button>
        }
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              type="text"
              placeholder="بحث عن عميل بالاسم أو الهاتف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-4 pr-10 border-purple-200 dark:border-purple-900/50 focus:border-purple-500 focus:ring-purple-500/20"
            />
          </div>
          <Button 
            variant={debtFilter ? "danger" : "secondary"} 
            onClick={() => setDebtFilter(!debtFilter)}
          >
            {debtFilter ? "إلغاء فلتر المدينين" : "العملاء المدينين فقط"}
          </Button>
          <Button variant="secondary" onClick={() => setShowFilters(!showFilters)} className={showFilters ? 'bg-slate-100 dark:bg-slate-800' : ''}>
            <FunnelIcon className="w-5 h-5 ml-1" /> فلاتر
          </Button>
        </div>
        
        {/* Advanced Filters Panel */}
        {showFilters && (
          <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl animate-slide-down">
            <div className="w-full sm:w-1/2">
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">نوع العميل</label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="qd-select py-2"
              >
                <option value="all">جميع الأنواع</option>
                <option value="retail">تجزئة</option>
                <option value="wholesale">جملة</option>
                <option value="vip">VIP</option>
              </select>
            </div>
          </div>
        )}
      </PageHeader>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 stagger-children animate-fade-in">
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center shrink-0">
              <UserGroupIcon className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-slate-500">إجمالي العملاء</p>
              <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{totalCustomers}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
              <StarIcon className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-sm text-slate-500">عملاء VIP</p>
              <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{vipCustomers}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
              <StarIcon className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-sm text-slate-500">نقاط الولاء</p>
              <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{totalLoyaltyPoints.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center shrink-0">
              <DocumentTextIcon className="w-6 h-6 text-rose-600 dark:text-rose-400" />
            </div>
            <div>
              <p className="text-sm text-slate-500">إجمالي الديون</p>
              <p className="text-xl font-bold text-rose-600 dark:text-rose-400">{totalDebt.toLocaleString()} {state.settings.currencySymbol}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <div className="animate-fade-in animate-delay-200">
        <DataTable<Customer>
          columns={columns}
          data={filteredCustomers}
          keyField="id"
          exportFileName="سجل_العملاء"
          actions={(customer) => (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => openLedger(customer)} title="كشف حساب العميل">
                <DocumentTextIcon className="w-5 h-5 text-emerald-600" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => navigate(`/customers/edit/${customer.id}`)} title="تعديل">
                <PencilSquareIcon className="w-5 h-5 text-indigo-600" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => confirmDelete(customer)} title="حذف">
                <TrashIcon className="w-5 h-5 text-rose-600" />
              </Button>
            </div>
          )}
          emptyMessage="لا يوجد عملاء مطابقين للبحث"
        />
      </div>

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
          <p className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">هل أنت متأكد من حذف هذا العميل؟</p>
          <p className="text-slate-500 font-bold">{customerToDelete?.name}</p>
        </div>
        <div className="flex justify-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button variant="secondary" onClick={() => setIsDeleteModalOpen(false)}>إلغاء</Button>
          <Button variant="danger" onClick={handleDelete}>حذف نهائياً</Button>
        </div>
      </Modal>

      {/* Customer Ledger Modal */}
      {ledgerCustomer && (
        <Modal
          isOpen={isLedgerOpen}
          onClose={() => setIsLedgerOpen(false)}
          title="كشف حساب العميل والفواتير"
          size="xl"
        >
          <div className="space-y-6">
            {/* Ledger Summary */}
            <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-4 mb-5">
                <div className="w-14 h-14 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 flex items-center justify-center text-2xl font-bold">
                  {ledgerCustomer.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-xl text-slate-800 dark:text-slate-100">{ledgerCustomer.name}</h3>
                  <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                    <span className="flex items-center gap-1"><PhoneIcon className="w-3.5 h-3.5" /> {ledgerCustomer.phone || "لا يوجد هاتف"}</span>
                    <span>•</span>
                    <span className="qd-badge qd-badge--neutral text-2xs py-0">{ledgerCustomer.customerType === 'vip' ? 'VIP' : ledgerCustomer.customerType === 'wholesale' ? 'جملة' : 'تجزئة'}</span>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <p className="text-xs text-slate-500 mb-1 font-semibold">الرصيد المتبقي (الديون)</p>
                  <p className={`font-bold text-xl ${ledgerCustomer.balance > 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                    {ledgerCustomer.balance > 0 ? "-" : ""}{ledgerCustomer.balance.toLocaleString()} {state.settings.currencySymbol}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1 font-semibold">إجمالي المشتريات</p>
                  <p className="font-bold text-xl text-slate-800 dark:text-slate-200">{ledgerCustomer.totalPurchases.toLocaleString()} {state.settings.currencySymbol}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1 font-semibold">عدد الزيارات</p>
                  <p className="font-bold text-xl text-slate-800 dark:text-slate-200">{ledgerCustomer.visitCount}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1 font-semibold">نقاط الولاء</p>
                  <p className="font-bold text-xl text-amber-600 dark:text-amber-400">{ledgerCustomer.loyaltyPoints.toLocaleString()}</p>
                </div>
              </div>
            </div>

            {/* Search Invoices */}
            <div className="relative">
              <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                type="text"
                placeholder="ابحث في فواتير العميل برقم الفاتورة أو التاريخ..."
                value={ledgerSearchTerm}
                onChange={(e) => setLedgerSearchTerm(e.target.value)}
                className="pl-4 pr-10"
              />
            </div>

            {/* Invoices List */}
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
              <div className="bg-slate-50 dark:bg-slate-800 px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                <h4 className="font-bold text-slate-700 dark:text-slate-300">سجل الفواتير السابقة</h4>
              </div>
              <div className="max-h-80 overflow-y-auto">
                <table className="qd-table w-full text-sm text-right">
                  <thead className="bg-slate-50 dark:bg-slate-800 sticky top-0 shadow-sm z-10">
                    <tr>
                      <th className="px-4 py-3">التاريخ</th>
                      <th className="px-4 py-3">رقم الفاتورة</th>
                      <th className="px-4 py-3">المنتجات</th>
                      <th className="px-4 py-3">الحالة</th>
                      <th className="px-4 py-3">طريقة الدفع</th>
                      <th className="px-4 py-3">الإجمالي</th>
                      <th className="px-4 py-3 text-center">خيارات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.sales
                      .filter(s => s.customerId === ledgerCustomer.id || s.customerName === ledgerCustomer.name)
                      .filter(s => {
                        const searchLower = ledgerSearchTerm.toLowerCase().trim();
                        if (!searchLower) return true;
                        if (searchLower === '#') return true;
                        
                        const cleanSearch = searchLower.startsWith('#') ? searchLower.slice(1) : searchLower;
                        
                        let dateStr = '';
                        if (s.createdAt) {
                          try {
                            const dateObj = typeof (s.createdAt as any).toDate === 'function' 
                              ? (s.createdAt as any).toDate() 
                              : new Date(s.createdAt);
                            if (!isNaN(dateObj.getTime())) {
                              // Use only the date part for searching to avoid matching minutes/hours
                              dateStr = dateObj.toLocaleDateString("ar-EG");
                            }
                          } catch (e) {
                            console.error(e);
                          }
                        }
                        const dateMatch = dateStr.includes(cleanSearch);
                        
                        const numMatch = s.invoiceNumber && String(s.invoiceNumber).includes(cleanSearch);
                        
                        const invoiceSuffix = s.invoiceNumber 
                          ? String(s.invoiceNumber) 
                          : (s.id && typeof s.id === 'string' ? s.id.slice(-6).toUpperCase() : '');
                        const displayedInvoiceNum = `#${invoiceSuffix}`.toLowerCase();
                        const displayedMatch = displayedInvoiceNum.includes(searchLower) || displayedInvoiceNum.includes(cleanSearch);

                        const productMatch = s.items && s.items.some(item => 
                          item.productName && String(item.productName).toLowerCase().includes(cleanSearch)
                        );
                        
                        const cashierMatch = s.cashierName && String(s.cashierName).toLowerCase().includes(cleanSearch);
                        const repMatch = s.representativeName && String(s.representativeName).toLowerCase().includes(cleanSearch);
                        
                        let paymentMethodStrAr = '';
                        if (s.paymentMethod === 'cash') paymentMethodStrAr = 'كاش نقدا نقداً نقدي';
                        else if (s.paymentMethod === 'card') paymentMethodStrAr = 'بطاقة شبكة فيزا مدى';
                        else if (s.paymentMethod === 'transfer') paymentMethodStrAr = 'تحويل بنكي بنك';
                        else if (s.paymentMethod === 'multiple') paymentMethodStrAr = 'متعدد مختلط';
                        const paymentMatch = (s.paymentMethod && String(s.paymentMethod).toLowerCase().includes(cleanSearch)) ||
                                             (paymentMethodStrAr && paymentMethodStrAr.includes(cleanSearch));

                        const notesMatch = s.notes && String(s.notes).toLowerCase().includes(cleanSearch);
                        
                        return !!(dateMatch || numMatch || displayedMatch || productMatch || cashierMatch || repMatch || paymentMatch || notesMatch);
                      })
                      .sort((a, b) => {
                        const getMs = (x: Sale) => {
                          if (!x.createdAt) return 0;
                          if (typeof (x.createdAt as any).toMillis === 'function') return (x.createdAt as any).toMillis();
                          const t = new Date(x.createdAt).getTime();
                          return isNaN(t) ? 0 : t;
                        };
                        return getMs(b) - getMs(a);
                      })
                      .map((sale) => (
                        <tr key={sale.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                            {(() => {
                              if (!sale.createdAt) return "---";
                              try {
                                const dateObj = typeof (sale.createdAt as any).toDate === 'function'
                                  ? (sale.createdAt as any).toDate()
                                  : new Date(sale.createdAt);
                                return isNaN(dateObj.getTime())
                                  ? "---"
                                  : dateObj.toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" });
                              } catch {
                                return "---";
                              }
                            })()}
                          </td>
                          <td className="px-4 py-3 font-mono font-bold text-cyan-600 dark:text-cyan-400">
                            #{sale.invoiceNumber || sale.id.slice(-6).toUpperCase()}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{sale.items.length} أصناف</td>
                          <td className="px-4 py-3">
                            <span className={`qd-badge ${sale.status === 'pending' ? 'qd-badge--warning' : sale.status === 'cancelled' ? 'qd-badge--danger' : 'qd-badge--success'}`}>
                              {sale.status === 'pending' ? 'قيد الانتظار' : sale.status === 'cancelled' ? 'ملغاة' : 'مكتملة'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="qd-badge qd-badge--neutral">
                              {sale.paymentMethod === 'cash' ? 'كاش' : sale.paymentMethod === 'card' ? 'بطاقة' : sale.paymentMethod === 'transfer' ? 'تحويل' : 'متعدد'}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-200">{sale.total.toLocaleString()} {state.settings.currencySymbol}</td>
                          <td className="px-4 py-3 flex justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedSaleToManage(sale);
                                setManageStatus(sale.status || "delivered");
                                setManagePaymentAmount(sale.paid);
                                setIsManageModalOpen(true);
                              }}
                              title="إدارة الفاتورة"
                              className="h-8 w-8 p-0"
                            >
                              <PencilSquareIcon className="w-4 h-4 text-emerald-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedReceipt(sale);
                                setIsReceiptOpen(true);
                              }}
                              title="عرض الفاتورة"
                              className="h-8 w-8 p-0"
                            >
                              <PrinterIcon className="w-4 h-4 text-cyan-600" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                      {state.sales.filter(s => s.customerId === ledgerCustomer.id || s.customerName === ledgerCustomer.name).length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-slate-500">لا توجد فواتير سابقة لهذا العميل</td>
                        </tr>
                      )}
                  </tbody>
                </table>
              </div>
            </div>
            
            <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button variant="secondary" onClick={() => setIsLedgerOpen(false)}>
                إغلاق الكشف
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Receipt Modal */}
      <ReceiptModal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        sale={selectedReceipt}
      />

      {/* Manage Sale Modal */}
      {selectedSaleToManage && (
        <Modal
          isOpen={isManageModalOpen}
          onClose={() => setIsManageModalOpen(false)}
          title={`تحديث الفاتورة #${selectedSaleToManage.invoiceNumber || selectedSaleToManage.id.slice(-6).toUpperCase()}`}
          size="md"
        >
          <div className="space-y-4">
            <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl space-y-2 border border-slate-200 dark:border-slate-700 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">الإجمالي:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{selectedSaleToManage.total.toLocaleString()} {state.settings.currencySymbol}</span>
              </div>
              <div className="flex justify-between items-center text-emerald-600">
                <span>المدفوع مسبقاً:</span>
                <span className="font-bold">{selectedSaleToManage.paid.toLocaleString()} {state.settings.currencySymbol}</span>
              </div>
              <div className="flex justify-between items-center text-rose-600">
                <span>المتبقي (آجل):</span>
                <span className="font-bold">{selectedSaleToManage.remaining.toLocaleString()} {state.settings.currencySymbol}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">حالة الفاتورة (الطلب)</label>
              <select
                value={manageStatus}
                onChange={(e) => setManageStatus(e.target.value as any)}
                className="qd-select w-full"
              >
                <option value="pending">قيد الانتظار (توصيل/حجز)</option>
                <option value="delivered">مكتملة ومُسلمة</option>
                <option value="cancelled">ملغاة</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">إجمالي المبلغ الذي دفعه العميل حتى الآن</label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max={selectedSaleToManage.total}
                  placeholder={`الحد الأقصى للإجمالي: ${selectedSaleToManage.total}`}
                  value={managePaymentAmount}
                  onChange={(e) => {
                    const val = e.target.value === "" ? "" : Number(e.target.value);
                    if (val !== "" && val > selectedSaleToManage.total) {
                      setManagePaymentAmount(selectedSaleToManage.total);
                    } else {
                      setManagePaymentAmount(val);
                    }
                  }}
                  className="qd-input w-full pl-24 pr-3 text-lg font-bold"
                />
                <button
                  type="button"
                  onClick={() => setManagePaymentAmount(selectedSaleToManage.total)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1 rounded text-2xs font-bold"
                >
                  تسديد الفاتورة بالكامل
                </button>
              </div>
              
              <div className={`flex justify-between items-center p-2 rounded text-xs mt-2 transition-all ${
                (selectedSaleToManage.total - (Number(managePaymentAmount) || 0)) > 0 
                  ? "text-rose-700 bg-rose-100/50 dark:bg-rose-500/20 dark:text-rose-300"
                  : "text-emerald-700 bg-emerald-100/50 dark:bg-emerald-500/20 dark:text-emerald-300"
              }`}>
                <span className="font-semibold">الباقي (الديون) سيصبح:</span>
                <span className="font-black">{(selectedSaleToManage.total - (Number(managePaymentAmount) || 0)).toLocaleString()} {state.settings.currencySymbol}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button variant="secondary" onClick={() => setIsManageModalOpen(false)}>إلغاء</Button>
              <Button
                variant="primary"
                onClick={async () => {
                  const newTotalPaid = Number(managePaymentAmount) || 0;
                  const amountToAdd = newTotalPaid - selectedSaleToManage.paid;
                  await updateSalePaymentAndStatus(selectedSaleToManage.id, manageStatus, amountToAdd);
                  showToast("success", "تم تحديث الفاتورة بنجاح");
                  setIsManageModalOpen(false);
                  setSelectedSaleToManage(null);
                }}
              >
                حفظ التحديثات
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
