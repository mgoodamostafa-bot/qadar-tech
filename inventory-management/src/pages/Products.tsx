import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  PlusIcon, 
  PencilSquareIcon, 
  TrashIcon, 
  MagnifyingGlassIcon, 
  CubeIcon, 
  ExclamationTriangleIcon,
  Squares2X2Icon,
  ListBulletIcon,
  PrinterIcon,
  DocumentArrowUpIcon
} from "@heroicons/react/24/outline";
import JsBarcode from "jsbarcode";
import DataTable from "../components/DataTable";
import { UIModal as Modal } from "../components/ui/Modal";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { Product } from "../data/types";
import { PageHeader, Button, Card, CardContent, Input, Select } from "../components/ui";
import ImportProductsModal from "../components/ImportProductsModal";
import SmartInvoiceScannerModal from "../components/SmartInvoiceScannerModal";

export default function Products() {
  const { state, addProduct, updateProduct, deleteProduct, getCategoryName } = useApp();
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const navigate = useNavigate();
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  const isExpiringSoon = (dateString?: string) => {
    if (!dateString) return false;
    const expiryDate = new Date(dateString);
    const now = new Date();
    const diffDays = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays <= 30 && diffDays >= 0;
  };

  const isExpired = (dateString?: string) => {
    if (!dateString) return false;
    const expiryDate = new Date(dateString);
    const now = new Date();
    now.setHours(0,0,0,0);
    return expiryDate < now;
  };

  const expiringProducts = state.products.filter(p => isExpiringSoon(p.expiryDate) || isExpired(p.expiryDate));

  const filteredProducts = state.products.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !categoryFilter || product.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const handleSearchChange = (val: string) => {
    setSearchTerm(val);
    setCurrentPage(1);
  };

  const handleCategoryChange = (val: string) => {
    setCategoryFilter(val);
    setCurrentPage(1);
  };

  const confirmDelete = (product: Product) => {
    setProductToDelete(product);
    setIsDeleteModalOpen(true);
  };

  const handleDelete = () => {
    if (productToDelete) {
      deleteProduct(productToDelete.id);
      showToast("success", "تم حذف المنتج بنجاح");
      setIsDeleteModalOpen(false);
      setProductToDelete(null);
    }
  };

  const [isBarcodeModalOpen, setIsBarcodeModalOpen] = useState(false);
  const [productToPrint, setProductToPrint] = useState<Product | null>(null);

  const openBarcodePrint = (product: Product) => {
    if (!product.barcode) {
      showToast("error", "هذا المنتج لا يحتوي على باركود");
      return;
    }
    setProductToPrint(product);
    setIsBarcodeModalOpen(true);
    
    setTimeout(() => {
      try {
        JsBarcode("#barcode", product.barcode, {
          format: "CODE128",
          width: 2,
          height: 50,
          displayValue: true,
          font: "monospace",
          textAlign: "center",
        });
      } catch (e) {
        console.error("Barcode generation failed", e);
      }
    }, 100);
  };

  const columns = [
    {
      key: "name",
      label: "المنتج",
      render: (product: Product) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            <CubeIcon className="w-5 h-5 text-slate-500" />
          </div>
          <div>
            <p className="font-medium text-slate-800 dark:text-slate-200">{product.name}</p>
            <p className="text-xs text-slate-500">الباركود: {product.barcode || "غير محدد"}</p>
            {product.expiryDate && (
              <p className={`text-xs mt-1 font-medium ${
                isExpired(product.expiryDate) ? 'text-rose-600' : 
                isExpiringSoon(product.expiryDate) ? 'text-amber-600' : 'text-slate-500'
              }`}>
                الصلاحية: {new Date(product.expiryDate).toLocaleDateString("ar-EG")}
                {isExpired(product.expiryDate) && " (منتهي)"}
                {isExpiringSoon(product.expiryDate) && " (ينتهي قريباً)"}
              </p>
            )}
          </div>
        </div>
      ),
      exportValue: (product: Product) => product.name,
    },
    {
      key: "category",
      label: "التصنيف",
      render: (product: Product) => (
        <span className="qd-badge qd-badge--neutral">
          {getCategoryName(product.category)}
        </span>
      ),
      exportValue: (product: Product) => getCategoryName(product.category),
    },
    {
      key: "quantity",
      label: "الكمية",
      render: (product: Product) => {
        // Calculate total from storeBalances if available, otherwise use legacy quantity
        const totalQty = product.storeBalances ? Object.values(product.storeBalances).reduce((a, b) => a + b, 0) : product.quantity;
        return (
          <div>
            <p className={`font-bold tabular-nums ${totalQty <= product.reorderLevel ? "text-amber-600" : "text-slate-800 dark:text-slate-200"}`}>
              {totalQty} {product.unit || "قطعة"}
            </p>
            {product.storeBalances && Object.keys(product.storeBalances).length > 0 && (
              <div className="mt-1 flex flex-col gap-0.5 text-xs text-slate-500 border-t border-slate-200 dark:border-slate-700 pt-1">
                {Object.entries(product.storeBalances).map(([storeId, qty]) => {
                  if (qty <= 0) return null;
                  const storeName = state.stores.find(s => s.id === storeId)?.name || 'مجهول';
                  return <span key={storeId}>{storeName}: {qty}</span>;
                })}
              </div>
            )}
            <p className="text-xs text-slate-400 mt-1">حد الطلب: {product.reorderLevel}</p>
          </div>
        );
      },
      exportValue: (product: Product) => `${product.quantity} ${product.unit || "قطعة"}`,
    },
    {
      key: "wholesalePrice",
      label: "سعر الشراء",
      render: (product: Product) => {
        const currency = state.settings.currencySymbol || "ج.م";
        return (
          <div className="flex flex-col">
            <span className="font-medium tabular-nums">{product.wholesalePrice.toLocaleString()} {currency} <span className="text-xs text-slate-500">/ {product.unit || "قطعة"}</span></span>
            {product.subUnit && (
              <span className="text-xs text-slate-500 mt-1 tabular-nums">{product.subUnitWholesalePrice?.toLocaleString()} {currency} / {product.subUnit}</span>
            )}
          </div>
        );
      },
      exportValue: (product: Product) => product.wholesalePrice,
    },
    {
      key: "retailPrice",
      label: "سعر البيع",
      render: (product: Product) => {
        const currency = state.settings.currencySymbol || "ج.م";
        return (
          <div className="flex flex-col">
            <span className="font-bold text-cyan-600 tabular-nums">{product.retailPrice.toLocaleString()} {currency} <span className="text-xs text-cyan-400">/ {product.unit || "قطعة"}</span></span>
            {product.subUnit && (
              <span className="text-xs text-cyan-400 mt-1 tabular-nums">{product.subUnitRetailPrice?.toLocaleString()} {currency} / {product.subUnit}</span>
            )}
          </div>
        );
      },
      exportValue: (product: Product) => product.retailPrice,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="المنتجات والمخزون"
        description="إدارة كافة المنتجات وتتبع الكميات المتاحة"
        icon={CubeIcon}
        badge={{ label: `${state.products.length} منتج`, variant: "primary" }}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" className="bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border-emerald-200" onClick={() => setIsScannerOpen(true)}>
              القارئ الذكي (AI) 📸
            </Button>
            {(state.currentUser?.permissions?.includes('all') || state.currentUser?.permissions?.includes('products') || state.currentUser?.permissions?.includes('manage_products')) && (
              <>
                <Button variant="outline" onClick={() => setIsImportModalOpen(true)}>
                  <DocumentArrowUpIcon className="w-5 h-5 ml-1" /> استيراد إكسيل
                </Button>
                <Button variant="primary" onClick={() => navigate("/products/new")}>
                  <PlusIcon className="w-5 h-5 ml-1" /> إضافة منتج
                </Button>
              </>
            )}
          </div>
        }
      >
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="flex-1 w-full relative">
            <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              type="text"
              placeholder="بحث باسم المنتج أو الباركود..."
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-4 pr-10"
            />
          </div>
          <Select
            value={categoryFilter}
            onChange={handleCategoryChange}
            options={[
              { value: "", label: "جميع التصنيفات" },
              ...state.categories.map((cat) => ({
                value: cat.id,
                label: cat.name,
              })),
            ]}
            className="w-full sm:w-48"
          />
          
          {/* View Toggle */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-md transition-colors ${viewMode === "table" ? "bg-white dark:bg-slate-700 shadow-sm text-cyan-600" : "text-slate-500"}`}
            >
              <ListBulletIcon className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-md transition-colors ${viewMode === "grid" ? "bg-white dark:bg-slate-700 shadow-sm text-cyan-600" : "text-slate-500"}`}
            >
              <Squares2X2Icon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </PageHeader>

      {expiringProducts.length > 0 && (
        <div className="qd-card border-amber-200 bg-amber-50/50 flex gap-4 items-start animate-fade-in">
          <div className="p-2 bg-amber-100 rounded-lg text-amber-600 shrink-0">
            <ExclamationTriangleIcon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-amber-800">تنبيه صلاحية المنتجات</h3>
            <p className="text-sm text-amber-700 mt-1">
              يوجد {expiringProducts.length} منتجات تقترب من انتهاء صلاحيتها أو انتهت بالفعل. يرجى مراجعتها.
            </p>
          </div>
        </div>
      )}

      {viewMode === "table" ? (
        <div className="animate-fade-in">
          <DataTable<Product>
            columns={columns}
            data={filteredProducts}
            keyField="id"
            exportFileName="سجل_المنتجات"
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            actions={(product) => (
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" onClick={() => openBarcodePrint(product)} title="طباعة الباركود">
                  <PrinterIcon className="w-4 h-4 text-slate-500" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => navigate(`/products/edit/${product.id}`)}>
                  <PencilSquareIcon className="w-4 h-4 text-cyan-600" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => confirmDelete(product)}>
                  <TrashIcon className="w-4 h-4 text-rose-600" />
                </Button>
              </div>
            )}
            emptyMessage="لا توجد منتجات مطابقة للبحث"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 animate-fade-in stagger-children">
          {filteredProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(product => (
            <Card key={product.id} className="group hover:-translate-y-1 transition-all duration-300">
              <CardContent className="p-5">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                    <CubeIcon className="w-6 h-6 text-slate-500" />
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(`/products/edit/${product.id}`)}>
                      <PencilSquareIcon className="w-4 h-4 text-cyan-600" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-rose-50 hover:text-rose-600" onClick={() => confirmDelete(product)}>
                      <TrashIcon className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                
                <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100 mb-1 truncate" title={product.name}>{product.name}</h3>
                <p className="text-xs text-slate-500 mb-4">{getCategoryName(product.category)} • الباركود: {product.barcode || "لا يوجد"}</p>
                
                <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500">سعر البيع</span>
                    <span className="font-bold text-cyan-600 tabular-nums">{product.retailPrice} {state.settings.currencySymbol}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm mb-2">
                    <span className="text-slate-500">الإجمالي</span>
                    <span className={`font-bold tabular-nums ${product.quantity <= product.reorderLevel ? "text-amber-500" : "text-emerald-600"}`}>
                      {product.storeBalances ? Object.values(product.storeBalances).reduce((a, b) => a + b, 0) : product.quantity} {product.unit}
                    </span>
                  </div>
                  {product.storeBalances && Object.keys(product.storeBalances).length > 0 && (
                    <div className="flex flex-col gap-1 border-t border-slate-100 dark:border-slate-800 pt-2">
                      <span className="text-xs text-slate-400 mb-1">توزيع المخازن:</span>
                      {Object.entries(product.storeBalances).map(([storeId, qty]) => {
                        if (qty <= 0) return null;
                        const storeName = state.stores.find(s => s.id === storeId)?.name || 'مجهول';
                        return (
                          <div key={storeId} className="flex justify-between w-full">
                            <span className="text-xs text-slate-500">{storeName}</span>
                            <span className="font-bold tabular-nums text-xs text-cyan-600">{qty}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          {filteredProducts.length === 0 && (
            <div className="col-span-full qd-empty-state">
              <p className="text-lg text-slate-500">لا توجد منتجات مطابقة</p>
            </div>
          )}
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
          <p className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">هل أنت متأكد من حذف هذا المنتج؟</p>
          <p className="text-slate-500">{productToDelete?.name}</p>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)}>إلغاء</Button>
          <Button className="bg-rose-600 hover:bg-rose-700 text-white" onClick={handleDelete}>تأكيد الحذف</Button>
        </div>
      </Modal>

      <ImportProductsModal 
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />

      {/* Barcode Print Modal */}
      <Modal
        isOpen={isBarcodeModalOpen}
        onClose={() => {
          setIsBarcodeModalOpen(false);
          setProductToPrint(null);
        }}
        title="طباعة الباركود"
        size="sm"
      >
        <div className="text-center py-4">
          <div 
            id="barcode-print-area" 
            className="bg-white p-4 mx-auto flex flex-col items-center justify-center border border-slate-200 rounded-lg w-fit"
          >
            <h4 className="font-bold text-slate-800 text-sm mb-2">{productToPrint?.name}</h4>
            <p className="text-xs text-slate-500 mb-2">السعر: {productToPrint?.retailPrice} ج.م</p>
            <svg id="barcode"></svg>
          </div>
          
          <style>{`
            @media print {
              body * { visibility: hidden !important; }
              #barcode-print-area, #barcode-print-area * { visibility: visible !important; }
              #barcode-print-area { 
                position: absolute; 
                left: 0; 
                top: 0; 
                width: 100% !important;
                height: auto !important;
                padding: 2mm !important;
                margin: 0 !important;
                border: none !important;
                page-break-inside: avoid;
              }
              div[role="dialog"], .qd-modal-overlay, .qd-modal-content {
                position: absolute !important;
                background: transparent !important;
                box-shadow: none !important;
                border: none !important;
                padding: 0 !important;
                margin: 0 !important;
              }
              @page { margin: 0; size: 58mm auto; }
            }
          `}</style>
        </div>
        <div className="flex justify-center pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button className="w-full" onClick={() => setTimeout(() => window.print(), 200)}>
            <PrinterIcon className="w-5 h-5 ml-2" /> طباعة الباركود
          </Button>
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