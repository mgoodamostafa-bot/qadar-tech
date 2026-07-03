import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PlusIcon, PencilSquareIcon, TrashIcon, MagnifyingGlassIcon, PhoneIcon, MapPinIcon, BuildingStorefrontIcon, DocumentTextIcon, PrinterIcon, ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import DataTable from "../components/DataTable";
import { UIModal as Modal } from "../components/ui/Modal";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { Supplier, Purchase } from "../data/types";
import { PageHeader, Button, Input, Card, CardContent } from "../components/ui";

export default function Suppliers() {
  const { state, deleteSupplier } = useApp();
  const navigate = useNavigate();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [supplierToDelete, setSupplierToDelete] = useState<Supplier | null>(null);

  // Ledger States
  const [isLedgerOpen, setIsLedgerOpen] = useState(false);
  const [ledgerSupplier, setLedgerSupplier] = useState<Supplier | null>(null);
  const [ledgerSearchTerm, setLedgerSearchTerm] = useState("");

  const filteredSuppliers = state.suppliers.filter((supplier) =>
    supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    supplier.phone.includes(searchTerm)
  );

  const confirmDelete = (supplier: Supplier) => {
    setSupplierToDelete(supplier);
    setIsDeleteModalOpen(true);
  };

  const handleDelete = () => {
    if (supplierToDelete) {
      deleteSupplier(supplierToDelete.id);
      showToast("success", "تم حذف المورد بنجاح");
      setIsDeleteModalOpen(false);
      setSupplierToDelete(null);
    }
  };

  const openLedger = (supplier: Supplier) => {
    setLedgerSupplier(supplier);
    setLedgerSearchTerm("");
    setIsLedgerOpen(true);
  };

  const getSupplierPurchases = (supplierId: string) => {
    return state.purchases.filter(p => p.supplierId === supplierId);
  };

  const columns = [
    {
      key: "name",
      label: "المورد",
      render: (supplier: Supplier) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 flex items-center justify-center">
            <BuildingStorefrontIcon className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-slate-800 dark:text-slate-200">{supplier.name}</p>
            {supplier.email && (
              <p className="text-xs text-slate-500 mt-0.5">{supplier.email}</p>
            )}
          </div>
        </div>
      ),
      exportValue: (supplier: Supplier) => supplier.name,
    },
    {
      key: "phone",
      label: "رقم الهاتف",
      render: (supplier: Supplier) => (
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400 font-mono text-sm">
          <PhoneIcon className="w-4 h-4" />
          <span dir="ltr">{supplier.phone || "غير محدد"}</span>
        </div>
      ),
      exportValue: (supplier: Supplier) => supplier.phone || "غير محدد",
    },
    {
      key: "address",
      label: "العنوان",
      render: (supplier: Supplier) => (
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400 text-sm">
          <MapPinIcon className="w-4 h-4" />
          <span className="truncate max-w-[150px]">{supplier.address || "غير محدد"}</span>
        </div>
      ),
      exportValue: (supplier: Supplier) => supplier.address || "غير محدد",
    },
    {
      key: "purchases",
      label: "عمليات الشراء",
      render: (supplier: Supplier) => {
        const purchases = getSupplierPurchases(supplier.id);
        return (
          <span className="font-bold text-slate-700 dark:text-slate-300">
            {purchases.length} إذن
          </span>
        );
      },
      exportValue: (supplier: Supplier) => getSupplierPurchases(supplier.id).length,
    },
    {
      key: "balance",
      label: "الرصيد (مستحقات للمورد)",
      render: (supplier: Supplier) => (
        <span className={`font-bold px-2 py-1 rounded-lg whitespace-nowrap ${
          supplier.balance > 0 
            ? "text-rose-700 bg-rose-50 dark:text-rose-400 dark:bg-rose-500/10" 
            : "text-emerald-700 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-500/10"
        }`}>
          {supplier.balance > 0 ? "" : ""}{supplier.balance.toLocaleString()} {state.settings.currencySymbol}
        </span>
      ),
      exportValue: (supplier: Supplier) => supplier.balance,
    },
  ];

  // Stats
  const totalSuppliers = state.suppliers.length;
  const totalDebt = state.suppliers.reduce((sum, s) => sum + Math.max(0, s.balance), 0);
  const activeSuppliersThisMonth = new Set(
    state.purchases
      .filter(p => new Date(p.createdAt).getMonth() === new Date().getMonth())
      .map(p => p.supplierId)
  ).size;

  return (
    <div className="space-y-6">
      <PageHeader
        title="الموردين"
        description="إدارة بيانات الشركات والموردين وحساباتهم المالية"
        badge={{ label: `${totalSuppliers} مورد`, variant: "primary" }}
        actions={
          <Button variant="primary" onClick={() => navigate("/suppliers/new")} className="bg-indigo-600 hover:bg-indigo-700">
            <PlusIcon className="w-5 h-5 ml-1" /> إضافة مورد
          </Button>
        }
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              type="text"
              placeholder="بحث عن مورد بالاسم أو الهاتف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-4 pr-10 border-indigo-200 dark:border-indigo-900/50 focus:border-indigo-500 focus:ring-indigo-500/20"
            />
          </div>
        </div>
      </PageHeader>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 stagger-children animate-fade-in">
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
              <BuildingStorefrontIcon className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <p className="text-sm text-slate-500">إجمالي الموردين</p>
              <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{totalSuppliers}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center shrink-0">
              <ExclamationTriangleIcon className="w-6 h-6 text-rose-600 dark:text-rose-400" />
            </div>
            <div>
              <p className="text-sm text-slate-500">إجمالي المستحقات (ديون)</p>
              <p className="text-xl font-bold text-rose-600 dark:text-rose-400">{totalDebt.toLocaleString()} {state.settings.currencySymbol}</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
              <DocumentTextIcon className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-sm text-slate-500">موردين نشطين (هذا الشهر)</p>
              <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{activeSuppliersThisMonth}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <div className="animate-fade-in animate-delay-200">
        <DataTable<Supplier>
          columns={columns}
          data={filteredSuppliers}
          keyField="id"
          exportFileName="سجل_الموردين"
          actions={(supplier) => (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => openLedger(supplier)} title="كشف حساب المورد">
                <DocumentTextIcon className="w-5 h-5 text-emerald-600" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => navigate(`/suppliers/edit/${supplier.id}`)} title="تعديل">
                <PencilSquareIcon className="w-5 h-5 text-indigo-600" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => confirmDelete(supplier)} title="حذف">
                <TrashIcon className="w-5 h-5 text-rose-600" />
              </Button>
            </div>
          )}
          emptyMessage="لا يوجد موردين مطابقين للبحث"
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
          <p className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">هل أنت متأكد من حذف هذا المورد؟</p>
          <p className="text-slate-500 font-bold">{supplierToDelete?.name}</p>
        </div>
        <div className="flex justify-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button variant="secondary" onClick={() => setIsDeleteModalOpen(false)}>إلغاء</Button>
          <Button variant="danger" onClick={handleDelete}>حذف نهائياً</Button>
        </div>
      </Modal>

      {/* Supplier Ledger Modal */}
      {ledgerSupplier && (
        <Modal
          isOpen={isLedgerOpen}
          onClose={() => setIsLedgerOpen(false)}
          title="كشف حساب المورد والمشتريات"
          size="xl"
        >
          <div className="space-y-6">
            {/* Ledger Summary */}
            <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-4 mb-5">
                <div className="w-14 h-14 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 flex items-center justify-center text-2xl font-bold">
                  <BuildingStorefrontIcon className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="font-bold text-xl text-slate-800 dark:text-slate-100">{ledgerSupplier.name}</h3>
                  <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                    <span className="flex items-center gap-1"><PhoneIcon className="w-3.5 h-3.5" /> {ledgerSupplier.phone || "لا يوجد هاتف"}</span>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <p className="text-xs text-slate-500 mb-1 font-semibold">الرصيد المتبقي (ديون للمورد)</p>
                  <p className={`font-bold text-xl ${ledgerSupplier.balance > 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                    {ledgerSupplier.balance.toLocaleString()} {state.settings.currencySymbol}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1 font-semibold">إجمالي عدد الأذونات</p>
                  <p className="font-bold text-xl text-slate-800 dark:text-slate-200">{getSupplierPurchases(ledgerSupplier.id).length} إذن</p>
                </div>
              </div>
            </div>

            {/* Search Invoices */}
            <div className="relative">
              <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                type="text"
                placeholder="ابحث في فواتير المشتريات بالرقم أو التاريخ..."
                value={ledgerSearchTerm}
                onChange={(e) => setLedgerSearchTerm(e.target.value)}
                className="pl-4 pr-10"
              />
            </div>

            {/* Purchases List */}
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
              <div className="bg-slate-50 dark:bg-slate-800 px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                <h4 className="font-bold text-slate-700 dark:text-slate-300">سجل فواتير المشتريات</h4>
              </div>
              <div className="max-h-80 overflow-y-auto">
                <table className="qd-table w-full text-sm text-right">
                  <thead className="bg-slate-50 dark:bg-slate-800 sticky top-0 shadow-sm z-10">
                    <tr>
                      <th className="px-4 py-3">التاريخ</th>
                      <th className="px-4 py-3">رقم الإذن</th>
                      <th className="px-4 py-3">المنتجات</th>
                      <th className="px-4 py-3">الإجمالي</th>
                      <th className="px-4 py-3">المدفوع</th>
                      <th className="px-4 py-3">المتبقي</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {getSupplierPurchases(ledgerSupplier.id)
                      .filter(p => p.id.toLowerCase().includes(ledgerSearchTerm.toLowerCase()) || p.createdAt.includes(ledgerSearchTerm))
                      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                      .map((purchase) => (
                        <tr key={purchase.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                            {new Date(purchase.createdAt).toLocaleDateString("ar-EG")}
                          </td>
                          <td className="px-4 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            #{purchase.id.slice(-6).toUpperCase()}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{purchase.items.length} منتجات</td>
                          <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-200">{purchase.total.toLocaleString()} {state.settings.currencySymbol}</td>
                          <td className="px-4 py-3 font-medium text-emerald-600 dark:text-emerald-400">{purchase.paid.toLocaleString()} {state.settings.currencySymbol}</td>
                          <td className="px-4 py-3 font-medium text-rose-600 dark:text-rose-400">{purchase.remaining.toLocaleString()} {state.settings.currencySymbol}</td>
                        </tr>
                      ))}
                      {getSupplierPurchases(ledgerSupplier.id).length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-slate-500">لا توجد فواتير مشتريات لهذا المورد</td>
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
    </div>
  );
}