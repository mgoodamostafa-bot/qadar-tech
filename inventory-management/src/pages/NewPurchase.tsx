import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { PlusIcon, ShoppingCartIcon, ArrowRightIcon, MagnifyingGlassIcon, UserIcon, TrashIcon, BanknotesIcon } from "@heroicons/react/24/outline";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { PurchaseItem } from "../data/types";

export default function NewPurchase() {
  const { state, addPurchase, addProduct } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [purchaseForm, setPurchaseForm] = useState({
    supplierId: "",
    items: [] as { productId: string; quantity: number | string; price: number | string; retailPrice: number | string; isNewProduct?: boolean; productName?: string }[],
    paymentMethod: "cash" as 'cash' | 'card' | 'transfer' | 'credit',
    dueDate: "",
  });

  const [paidAmount, setPaidAmount] = useState<number | "">("");
  const [selectedProduct, setSelectedProduct] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [supplierSearch, setSupplierSearch] = useState("");

  // Load imported items from scanner if any
  useState(() => {
    if (location.state?.importedItems) {
      setPurchaseForm(prev => ({
        ...prev,
        items: location.state.importedItems.map((item: any) => {
          const product = state.products.find(p => p.id === item.productId);
          return {
            productId: item.productId,
            quantity: item.quantity,
            price: item.purchasePrice,
            retailPrice: product?.retailPrice || 0,
            isNewProduct: item.isNewProduct,
            productName: item.productName
          };
        })
      }));
      // Clear state so it doesn't re-import on refresh
      window.history.replaceState({}, document.title);
    }
  });

  const filteredSupplierOptions = state.suppliers.filter(s => 
    s.name.toLowerCase().includes(supplierSearch.toLowerCase()) ||
    s.phone.includes(supplierSearch)
  );

  const filteredProductOptions = state.products.filter(p => 
    p.name.toLowerCase().includes(productSearch.toLowerCase()) || 
    p.barcode.includes(productSearch)
  );

  const getProductPrice = (productId: string) => {
    const product = state.products.find((p) => p.id === productId);
    return product?.wholesalePrice || 0;
  };

  const getProductName = (productId: string) => {
    const product = state.products.find((p) => p.id === productId);
    return product?.name || "";
  };

  const getSupplierName = (supplierId: string) => {
    const supplier = state.suppliers.find((s) => s.id === supplierId);
    return supplier?.name || "غير محدد";
  };

  const addItemToPurchase = () => {
    if (selectedProduct) {
      const product = state.products.find((p) => p.id === selectedProduct);
      setPurchaseForm(prev => ({
        ...prev,
        items: [
          ...prev.items,
          { 
            productId: selectedProduct, 
            quantity: 1, 
            price: product?.wholesalePrice || 0,
            retailPrice: product?.retailPrice || 0 
          },
        ],
      }));
      setSelectedProduct("");
    }
  };

  const handleProductSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (filteredProductOptions.length > 0) {
        const p = filteredProductOptions[0];
        setPurchaseForm(prev => ({
          ...prev,
          items: [
            ...prev.items,
            { 
              productId: p.id, 
              quantity: 1, 
              price: p.wholesalePrice || 0,
              retailPrice: p.retailPrice || 0 
            }
          ]
        }));
        setProductSearch("");
        showToast("success", `تم إضافة ${p.name}`);
      }
    }
  };

  const updateItemQuantity = (index: number, quantityStr: string) => {
    const newItems = [...purchaseForm.items];
    if (quantityStr === "") {
      newItems[index].quantity = "" as any;
    } else {
      newItems[index].quantity = Math.max(1, Number(quantityStr) || 1);
    }
    setPurchaseForm({ ...purchaseForm, items: newItems });
  };

  const updateItemPrice = (index: number, priceStr: string) => {
    const newItems = [...purchaseForm.items];
    if (priceStr === "") {
      newItems[index].price = "" as any;
    } else {
      newItems[index].price = Math.max(0, Number(priceStr) || 0);
    }
    setPurchaseForm({ ...purchaseForm, items: newItems });
  };

  const updateItemRetailPrice = (index: number, retailPriceStr: string) => {
    const newItems = [...purchaseForm.items];
    if (retailPriceStr === "") {
      newItems[index].retailPrice = "" as any;
    } else {
      newItems[index].retailPrice = Math.max(0, Number(retailPriceStr) || 0);
    }
    setPurchaseForm({ ...purchaseForm, items: newItems });
  };

  const removeItem = (index: number) => {
    setPurchaseForm({
      ...purchaseForm,
      items: purchaseForm.items.filter((_, i) => i !== index),
    });
  };

  const calculateTotal = () => {
    return purchaseForm.items.reduce((sum, item) => {
      const priceVal = item.price === "" ? 0 : Number(item.price);
      const qtyVal = item.quantity === "" ? 0 : Number(item.quantity);
      return sum + priceVal * qtyVal;
    }, 0);
  };

  const handleSubmitPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (purchaseForm.items.length === 0) {
      showToast("error", "يجب إضافة منتج واحد على الأقل");
      return;
    }

    const hasEmpty = purchaseForm.items.some(
      (item) => item.quantity === "" || item.price === "" || item.retailPrice === ""
    );
    if (hasEmpty) {
      showToast("error", "يرجى ملء جميع حقول الأرقام الفارغة في الأصناف");
      return;
    }

    const processedItems = await Promise.all(purchaseForm.items.map(async (item) => {
      let finalProductId = item.productId;
      if (item.isNewProduct) {
        // Create new product on the fly
        finalProductId = await addProduct({
          name: item.productName || "منتج جديد",
          barcode: "",
          quantity: 0,
          wholesalePrice: Number(item.price) || 0,
          retailPrice: Number(item.retailPrice) || 0,
          category: "",
          unit: "قطعة",
          reorderLevel: 5,
        });
      }
      return {
        productId: finalProductId,
        productName: item.isNewProduct ? (item.productName || "") : getProductName(finalProductId),
        quantity: Number(item.quantity) || 0,
        price: Number(item.price) || 0,
        retailPrice: Number(item.retailPrice) || 0,
      };
    }));

    const total = calculateTotal();
    const paid = paidAmount === "" ? total : Number(paidAmount);
    const remaining = Math.max(0, total - paid);

    addPurchase({
      supplierId: purchaseForm.supplierId || "",
      supplierName: purchaseForm.supplierId ? getSupplierName(purchaseForm.supplierId) : "بدون مورد",
      items: processedItems,
      subtotal: total,
      discount: 0,
      tax: 0,
      total: total,
      paid: paid,
      remaining: remaining,
      paymentMethod: purchaseForm.paymentMethod,
      dueDate: purchaseForm.dueDate || "",
    });

    showToast("success", "تم تسجيل عملية الشراء بنجاح");
    setPaidAmount("");
    setPurchaseForm({ supplierId: "", items: [], paymentMethod: "cash", dueDate: "" });
    navigate("/purchases");
  };

  return (
    <div className="space-y-6 relative">
      {/* Header */}
      

      <form onSubmit={handleSubmitPurchase} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Right column: Items selection and table */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Add Product Card */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 border-b pb-2">
              <Link to="/purchases" className="w-8 h-8 flex-shrink-0 flex items-center justify-center bg-white shadow-sm border border-slate-200 hover:bg-slate-50 rounded-full transition-colors text-slate-600" title="رجوع">
                <ArrowRightIcon className="w-4 h-4" />
              </Link>
              <h2 className="text-lg font-bold text-slate-800  border-b-0 pb-0">إضافة أصناف الشراء</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <label className="block text-xs font-semibold text-slate-500 mb-1">البحث السريع (الاسم أو الباركود)</label>
                <div className="relative">
                  <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="ابحث هنا واضغط Enter للإضافة السريعة..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    onKeyDown={handleProductSearchKeyDown}
                    className="w-full pr-9 pl-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
                  />
                  {productSearch && (
                    <button
                      type="button"
                      onClick={() => setProductSearch("")}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 bg-slate-200 text-slate-600 rounded text-2xs hover:bg-slate-300"
                    >
                      مسح
                    </button>
                  )}
                </div>

                {productSearch && (
                  <div className="absolute right-0 left-0 bg-white border border-slate-250 rounded-lg shadow-xl max-h-60 overflow-y-auto mt-1 z-35 divide-y divide-slate-100">
                    {filteredProductOptions.length === 0 ? (
                      <div className="p-3 text-slate-500 text-sm text-center">لا توجد منتجات مطابقة</div>
                    ) : (
                      filteredProductOptions.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setPurchaseForm(prev => ({
                              ...prev,
                              items: [
                                ...prev.items,
                                { 
                                  productId: p.id, 
                                  quantity: 1, 
                                  price: p.wholesalePrice || 0,
                                  retailPrice: p.retailPrice || 0 
                                }
                              ]
                            }));
                            setProductSearch("");
                            showToast("success", `تم إضافة ${p.name}`);
                          }}
                          className="w-full text-right px-4 py-3 hover:bg-purple-50 text-slate-700 text-sm flex justify-between items-center transition-colors"
                        >
                          <span className="font-medium">{p.name}</span>
                          <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded">
                            سعر الشراء: {p.wholesalePrice} ج.م (متاح: {p.quantity})
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">أو اختر يدوياً من القائمة</label>
                <div className="flex gap-2">
                  <select
                    value={selectedProduct}
                    onChange={(e) => setSelectedProduct(e.target.value)}
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white"
                  >
                    <option value="">اختر منتج...</option>
                    {filteredProductOptions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} - {p.wholesalePrice} ج.م (متاح: {p.quantity})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={addItemToPurchase}
                    className="px-3.5 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors shadow-sm"
                  >
                    <PlusIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Items List */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col min-h-[350px]">
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
              <h2 className="text-lg font-bold text-slate-800">أصناف إذن الشراء</h2>
              <span className="text-xs font-semibold bg-slate-200 text-slate-700 px-2.5 py-1 rounded-full">
                {purchaseForm.items.length} أصناف
              </span>
            </div>

            {purchaseForm.items.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
                <ShoppingCartIcon className="w-16 h-16 mb-3 text-slate-300 stroke-1" />
                <p className="text-base font-semibold">قائمة المشتريات فارغة</p>
                <p className="text-sm mt-1">ابحث عن المنتجات أو اختر من القائمة لتسجيل عملية الشراء</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 overflow-y-auto max-h-[500px]">
                {purchaseForm.items.map((item, index) => {
                  const retailPriceVal = item.retailPrice === "" ? 0 : Number(item.retailPrice);
                  const priceVal = item.price === "" ? 0 : Number(item.price);
                  const margin = retailPriceVal > 0 ? ((retailPriceVal - priceVal) / retailPriceVal) * 100 : 0;
                  const isNegative = priceVal > retailPriceVal;
                  const isLow = margin < 10 && !isNegative;
                  return (
                    <div key={index} className="p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/55 transition-all">
                      <div className="flex-1 space-y-1.5">
                        <p className="font-bold text-slate-800 text-base">
                          {item.isNewProduct ? `${item.productName} (منتج جديد)` : getProductName(item.productId)}
                        </p>
                        <div className="text-xs">
                          <span className={`font-semibold ${isNegative ? 'text-red-600 font-bold bg-red-50 px-2 py-0.5 rounded' : isLow ? 'text-amber-600 bg-amber-50 px-2 py-0.5 rounded' : 'text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded'}`}>
                            هامش الربح النظري: {margin.toFixed(1)}%
                          </span>
                          {isNegative && (
                            <span className="mr-2 text-2xs bg-red-100 text-red-750 px-1.5 py-0.5 rounded font-bold">
                              ⚠️ هامش ربح سالب
                            </span>
                          )}
                          {isLow && (
                            <span className="mr-2 text-2xs bg-amber-100 text-amber-850 px-1.5 py-0.5 rounded font-bold">
                              ⚠️ هامش منخفض (&lt; 10%)
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                        {/* Quantity */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-500">الكمية:</span>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity === "" ? "" : item.quantity}
                            onChange={(e) => updateItemQuantity(index, e.target.value)}
                            onBlur={() => {
                              if (item.quantity === "") {
                                updateItemQuantity(index, "1");
                              }
                            }}
                            className="w-16 px-2 py-1 border border-slate-300 rounded text-center text-sm font-bold bg-white"
                          />
                        </div>

                        {/* Cost Price */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-500">سعر الشراء:</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.price === "" ? "" : item.price}
                            onChange={(e) => updateItemPrice(index, e.target.value)}
                            onBlur={() => {
                              if (item.price === "") {
                                updateItemPrice(index, "0");
                              }
                            }}
                            className="w-20 px-2 py-1 border border-slate-300 rounded text-center text-sm font-bold bg-white text-purple-600"
                          />
                        </div>

                        {/* Retail Price */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-500">سعر البيع المقترح:</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.retailPrice === "" ? "" : item.retailPrice}
                            onChange={(e) => updateItemRetailPrice(index, e.target.value)}
                            onBlur={() => {
                              if (item.retailPrice === "") {
                                updateItemRetailPrice(index, "0");
                              }
                            }}
                            className="w-20 px-2 py-1 border border-slate-300 rounded text-center text-sm font-bold bg-white text-emerald-600"
                          />
                        </div>

                        {/* Subtotal */}
                        <div className="text-left min-w-[70px]">
                          <span className="text-xs text-slate-400 block">الإجمالي</span>
                          <span className="font-bold text-slate-800 text-sm">
                            {((item.price === "" ? 0 : Number(item.price)) * (item.quantity === "" ? 0 : Number(item.quantity))).toLocaleString()} ج.م
                          </span>
                        </div>

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="حذف الصنف"
                        >
                          <TrashIcon className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Left column: Checkout info, Supplier and Payment */}
        <div className="space-y-6">
          
          {/* Supplier Selection Card */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 space-y-4">
            <h2 className="text-lg font-bold text-slate-800 border-b pb-2">تفاصيل المورد</h2>
            
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">بحث سريع عن المورد (الاسم أو الهاتف)</label>
              <div className="relative mb-3">
                <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="ابحث بالاسم أو التليفون..."
                  value={supplierSearch}
                  onChange={(e) => setSupplierSearch(e.target.value)}
                  className="w-full pr-9 pl-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 bg-white"
                />
                {supplierSearch && (
                  <button
                    type="button"
                    onClick={() => setSupplierSearch("")}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 bg-slate-200 text-slate-600 rounded text-2xs hover:bg-slate-300"
                  >
                    مسح
                  </button>
                )}
              </div>

              <label className="block text-xs font-semibold text-slate-500 mb-1">المورد المختار</label>
              <select
                value={purchaseForm.supplierId}
                onChange={(e) => setPurchaseForm({ ...purchaseForm, supplierId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 bg-white"
              >
                <option value="">اختر المورد...</option>
                {filteredSupplierOptions.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Checkout Card */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 space-y-4">
            <h2 className="text-lg font-bold text-slate-800 border-b pb-2">إجمالي الشراء والدفع</h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between items-center text-slate-600 font-semibold">
                <span>إجمالي الأصناف:</span>
                <span>{purchaseForm.items.length} أصناف</span>
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-slate-150 text-base font-bold text-slate-850">
                <span>الإجمالي الكلي:</span>
                <span className="text-xl text-purple-600">{calculateTotal().toLocaleString()} ج.م</span>
              </div>
            </div>

            {/* Payment details */}
            <div className="bg-slate-50 p-4 rounded-xl space-y-3 border border-slate-150">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-500">طريقة الدفع</label>
                <select
                  value={purchaseForm.paymentMethod}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, paymentMethod: e.target.value as any })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-purple-500"
                >
                  <option value="cash">نقدي (كاش)</option>
                  <option value="card">بطاقة</option>
                  <option value="transfer">تحويل بنكي</option>
                  <option value="credit">آجل (مديونية للمورد)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-500">المبلغ المدفوع</label>
                <div className="relative">
                  <BanknotesIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder={calculateTotal().toString()}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value === "" ? "" : Number(e.target.value))}
                    className="w-full pr-9 pl-4 py-2 border border-slate-300 rounded-lg text-sm text-left font-bold focus:ring-2 focus:ring-purple-500 bg-white"
                  />
                </div>
              </div>

              {paidAmount !== "" && Number(paidAmount) < calculateTotal() && (
                <div className="flex justify-between items-center text-red-700 bg-red-100/50 p-2 rounded text-xs">
                  <span className="font-semibold">المتبقي (آجل دين للمورد):</span>
                  <span className="font-black">{(calculateTotal() - Number(paidAmount)).toLocaleString()} ج.م</span>
                </div>
              )}

              {/* Due Date for credit purchases */}
              {(purchaseForm.paymentMethod === "credit" || (paidAmount !== "" && Number(paidAmount) < calculateTotal())) && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-slate-500">تاريخ استحقاق الدين</label>
                  <input
                    type="date"
                    value={purchaseForm.dueDate}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, dueDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              )}
            </div>

            {/* Submit & Cancel */}
            <div className="flex gap-3 pt-2">
              <Link
                to="/purchases"
                className="flex-1 py-2.5 text-center border border-slate-300 rounded-xl hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors"
              >
                إلغاء
              </Link>
              <button
                type="submit"
                className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-sm shadow-md transition-all"
              >
                تأكيد الشراء والمخزن
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

