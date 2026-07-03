import { useState, useRef, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { Sale, SaleItem } from "../data/types";
import ReceiptModal from "../components/ReceiptModal";
import { PageHeader, Button } from "../components/ui";

import { PosProductSearch, PosCart, PosCheckout } from "../components/pos";

export default function NewSale() {
  const { state, addSale } = useApp();
  const navigate = useNavigate();

  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [isZenMode, setIsZenMode] = useState(true);

  const [saleForm, setSaleForm] = useState({
    customerId: "",
    customerName: "",
    representativeId: "",
    paymentMethod: "cash" as 'cash' | 'card' | 'transfer' | 'multiple',
    status: "delivered" as "pending" | "delivered" | "cancelled",
    items: [] as { productId: string; quantity: number | string; discount: number | string; isSubUnit?: boolean; selectedUnit?: string }[],
  });

  const [selectedProduct, setSelectedProduct] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [repSearch, setRepSearch] = useState("");
  const [paidAmount, setPaidAmount] = useState<number | "">("");

  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(1200, audioCtx.currentTime);
      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.08);
    } catch (e) {
      console.warn("AudioContext error:", e);
    }
  };

  const barcodeBuffer = useRef("");
  const barcodeTimeout = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore keydown if typing in input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      
      if (e.key === "Enter" && barcodeBuffer.current.length >= 3) {
        const barcode = barcodeBuffer.current;
        barcodeBuffer.current = "";
        
        const product = state.products.find(p => p.barcode === barcode);
        if (product) {
          if (product.quantity <= 0) {
            showToast("error", `المنتج ${product.name} غير متوفر في المخزن`);
            return;
          }
          
          playBeep();
          
          setSaleForm(prev => {
            const existingItem = prev.items.findIndex(i => i.productId === product.id && !i.isSubUnit);
            if (existingItem >= 0) {
              const newItems = [...prev.items];
              newItems[existingItem].quantity = (Number(newItems[existingItem].quantity) || 0) + 1;
              return { ...prev, items: newItems };
            } else {
              return { ...prev, items: [...prev.items, { productId: product.id, quantity: 1, discount: 0, isSubUnit: false, selectedUnit: product?.unit || "قطعة" }] };
            }
          });
          showToast("success", `تم إضافة ${product.name}`);
          e.preventDefault();
        } else {
          showToast("error", "باركود غير معروف");
        }
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        barcodeBuffer.current += e.key;
        if (barcodeTimeout.current) clearTimeout(barcodeTimeout.current);
        barcodeTimeout.current = setTimeout(() => {
          barcodeBuffer.current = "";
        }, 50);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [state.products]);

  useEffect(() => {
    if (state.currentUser?.role === 'representative' && state.currentUser.representativeId) {
      setSaleForm(prev => ({ ...prev, representativeId: state.currentUser!.representativeId! }));
    }
  }, [state.currentUser]);

  const filteredCustomerOptions = state.customers.filter(c => 
    c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
    c.phone.includes(customerSearch)
  );

  const filteredRepOptions = state.representatives.filter(r => 
    r.active && (r.name.toLowerCase().includes(repSearch.toLowerCase()) || r.phone.includes(repSearch))
  );

  const filteredProductOptions = state.products.filter(p => 
    p.quantity > 0 && 
    (p.name.toLowerCase().includes(productSearch.toLowerCase()) || p.barcode.includes(productSearch))
  );

  const getProductPrice = (productId: string, isSubUnit?: boolean) => {
    const product = state.products.find((p) => p.id === productId);
    if (!product) return 0;
    if (isSubUnit && product.subUnitRetailPrice) {
      return product.subUnitRetailPrice;
    }
    return product.retailPrice;
  };

  const getProductName = (productId: string) => {
    const product = state.products.find((p) => p.id === productId);
    return product?.name || "";
  };

  const addItemToSale = () => {
    if (selectedProduct) {
      const product = state.products.find(p => p.id === selectedProduct);
      if (product && product.quantity <= 0) {
        showToast("error", "هذا المنتج نفد من المخزن");
        return;
      }

      setSaleForm(prev => {
        const existingItem = prev.items.findIndex(i => i.productId === selectedProduct && !i.isSubUnit);
        if (existingItem >= 0) {
          const newItems = [...prev.items];
          newItems[existingItem].quantity = (Number(newItems[existingItem].quantity) || 0) + 1;
          return { ...prev, items: newItems };
        } else {
          return { ...prev, items: [...prev.items, { productId: selectedProduct, quantity: 1, discount: 0, isSubUnit: false, selectedUnit: product?.unit || "قطعة" }] };
        }
      });
      setSelectedProduct("");
    }
  };

  const onInstantAdd = (p: any) => {
    if (p.quantity <= 0) {
      showToast("error", "هذا المنتج نفد من المخزن");
      return;
    }
    setSaleForm(prev => {
      const existingItem = prev.items.findIndex(i => i.productId === p.id && !i.isSubUnit);
      if (existingItem >= 0) {
        const newItems = [...prev.items];
        newItems[existingItem].quantity = (Number(newItems[existingItem].quantity) || 0) + 1;
        return { ...prev, items: newItems };
      } else {
        return { ...prev, items: [...prev.items, { productId: p.id, quantity: 1, discount: 0, isSubUnit: false, selectedUnit: p.unit || "قطعة" }] };
      }
    });
    setProductSearch("");
    playBeep();
    showToast("success", `تم إضافة ${p.name}`);
  };

  const handleProductSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (filteredProductOptions.length > 0) {
        onInstantAdd(filteredProductOptions[0]);
      }
    }
  };

  const getItemMaxQuantity = (productId: string, isSubUnit?: boolean) => {
    const product = state.products.find(p => p.id === productId);
    if (!product) return 0;
    if (isSubUnit && product.conversionFactor) {
      return product.quantity * product.conversionFactor;
    }
    return product.quantity;
  };

  const getItemMinimumPrice = (productId: string, isSubUnit?: boolean) => {
    const product = state.products.find(p => p.id === productId);
    if (!product) return 0;
    if (isSubUnit) {
      return product.subUnitMinimumPrice !== undefined ? product.subUnitMinimumPrice : (product.subUnitRetailPrice || 0);
    }
    return product.minimumPrice !== undefined ? product.minimumPrice : product.retailPrice;
  };

  const getItemWholesalePrice = (productId: string, isSubUnit?: boolean) => {
    const product = state.products.find(p => p.id === productId);
    if (!product) return 0;
    if (isSubUnit) {
      if (product.subUnitWholesalePrice !== undefined) return product.subUnitWholesalePrice;
      return product.wholesalePrice / (product.conversionFactor || 1);
    }
    return product.wholesalePrice;
  };

  const hasPriceViolations = () => {
    return saleForm.items.some(item => {
      const retailPrice = getProductPrice(item.productId, item.isSubUnit);
      const discountVal = item.discount === "" ? 0 : Number(item.discount);
      const priceAfterDiscount = retailPrice * (1 - discountVal / 100);
      const minPrice = getItemMinimumPrice(item.productId, item.isSubUnit);
      return priceAfterDiscount < minPrice;
    });
  };

  const hasLossViolations = () => {
    return saleForm.items.some(item => {
      const retailPrice = getProductPrice(item.productId, item.isSubUnit);
      const discountVal = item.discount === "" ? 0 : Number(item.discount);
      const priceAfterDiscount = retailPrice * (1 - discountVal / 100);
      const buyPrice = getItemWholesalePrice(item.productId, item.isSubUnit);
      return priceAfterDiscount < buyPrice;
    });
  };

  const updateItemQuantity = (index: number, quantityStr: string) => {
    const newItems = [...saleForm.items];
    const item = newItems[index];
    const maxQty = getItemMaxQuantity(item.productId, item.isSubUnit);
    
    if (quantityStr === "") {
      item.quantity = "" as any;
    } else {
      let val = Number(quantityStr);
      if (val > maxQty) {
        showToast("error", `الكمية المدخلة تتجاوز المتاح في المخزن (${maxQty})`);
        val = maxQty;
      }
      item.quantity = val;
    }
    setSaleForm({ ...saleForm, items: newItems });
  };

  const updateItemUnit = (index: number, isSubUnit: boolean) => {
    const newItems = [...saleForm.items];
    const item = newItems[index];
    const product = state.products.find(p => p.id === item.productId);
    if (!product) return;
    
    item.isSubUnit = isSubUnit;
    item.selectedUnit = isSubUnit ? product.subUnit : (product.unit || "قطعة");
    
    if (isSubUnit && product.conversionFactor) {
      item.quantity = Number(item.quantity) * product.conversionFactor;
    } else if (!isSubUnit && product.conversionFactor) {
      item.quantity = Math.max(1, Math.floor(Number(item.quantity) / product.conversionFactor));
    }
    
    const maxQty = getItemMaxQuantity(item.productId, isSubUnit);
    if (Number(item.quantity) > maxQty) {
      item.quantity = maxQty;
    }
    
    setSaleForm({ ...saleForm, items: newItems });
  };

  const updateItemDiscount = (index: number, discountStr: string) => {
    const newItems = [...saleForm.items];
    if (discountStr === "") {
      newItems[index].discount = "" as any;
    } else {
      newItems[index].discount = Math.min(100, Math.max(0, Number(discountStr) || 0));
    }
    setSaleForm({ ...saleForm, items: newItems });
  };

  const removeItem = (index: number) => {
    setSaleForm({
      ...saleForm,
      items: saleForm.items.filter((_, i) => i !== index),
    });
  };

  const calculateSubtotal = () => {
    return saleForm.items.reduce((sum, item) => {
      const price = getProductPrice(item.productId, item.isSubUnit);
      const discountVal = item.discount === "" ? 0 : Number(item.discount);
      const qtyVal = item.quantity === "" ? 0 : Number(item.quantity);
      return sum + (price * qtyVal * (1 - discountVal / 100));
    }, 0);
  };

  const [invoiceDiscountType, setInvoiceDiscountType] = useState<'percent' | 'amount'>('amount');
  const [invoiceDiscountValue, setInvoiceDiscountValue] = useState<number | "">("");
  const [showConfirmSale, setShowConfirmSale] = useState(false);

  const calculateInvoiceDiscount = () => {
    const subtotal = calculateSubtotal();
    if (invoiceDiscountType === 'percent') {
      return (subtotal * (Number(invoiceDiscountValue) || 0)) / 100;
    }
    return Number(invoiceDiscountValue) || 0;
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const invoiceDiscount = calculateInvoiceDiscount();
    const subtotalAfterDiscount = Math.max(0, subtotal - invoiceDiscount);
    const tax = subtotalAfterDiscount * (state.settings.taxRate / 100);
    return subtotalAfterDiscount + tax;
  };

  const handleCustomerChange = (customerId: string) => {
    if (customerId === "walkin") {
      setSaleForm({ ...saleForm, customerId: "", customerName: "" });
    } else {
      const customer = state.customers.find((c) => c.id === customerId);
      if (customer) {
        setSaleForm({
          ...saleForm,
          customerId: customer.id,
          customerName: customer.name,
        });
      }
    }
  };

  const handleSubmitSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (saleForm.items.length === 0) {
      showToast("error", "يجب إضافة منتج واحد على الأقل");
      return;
    }

    const hasEmptyQty = saleForm.items.some(i => i.quantity === "" || Number(i.quantity) <= 0);
    if (hasEmptyQty) {
      showToast("error", "يرجى إدخال كميات صالحة لجميع الأصناف");
      return;
    }

    const hasEmptyDiscount = saleForm.items.some(i => i.discount === "");
    if (hasEmptyDiscount) {
      showToast("error", "يرجى إدخال قيم خصم صالحة أو صفر");
      return;
    }

    if (hasPriceViolations()) {
      const confirmOverride = window.confirm("تنبيه: تحتوي الفاتورة على منتجات بأسعار أقل من الحد الأدنى المسموح به. هل تريد المتابعة وتجاوز الحد الأدنى؟");
      if (!confirmOverride) return;
    }

    if (hasLossViolations()) {
      const confirmLoss = window.confirm("تنبيه: هناك منتجات سيتم بيعها بأقل من سعر الشراء (خسارة). هل تريد المتابعة؟");
      if (!confirmLoss) return;
    }

    const total = calculateTotal();
    const paid = paidAmount === "" ? total : Number(paidAmount);
    const remaining = Math.max(0, total - paid);

    if (!saleForm.customerId && remaining > 0) {
      const confirmWalkinDebt = window.confirm("تنبيه: قمت باختيار 'عميل نقدي' مع وجود مبلغ متبقي (آجل). لن يتم ربط هذا الدين بأي عميل وقد تضيع المستحقات. هل تريد الاستمرار بالبيع بدون تحديد عميل؟");
      if (!confirmWalkinDebt) return;
    }

    setShowConfirmSale(true);
  };

  const executeSubmitSale = () => {
    setShowConfirmSale(false);

    const subtotal = calculateSubtotal();
    const invoiceDiscount = calculateInvoiceDiscount();
    const subtotalAfterDiscount = Math.max(0, subtotal - invoiceDiscount);
    const tax = subtotalAfterDiscount * (state.settings.taxRate / 100);
    const total = calculateTotal();
    const paid = paidAmount === "" ? total : Number(paidAmount);
    const remaining = Math.max(0, total - paid);

    const saleItems: SaleItem[] = saleForm.items.map((item) => ({
      productId: item.productId,
      productName: getProductName(item.productId),
      quantity: Number(item.quantity) || 0,
      price: getProductPrice(item.productId, item.isSubUnit),
      discount: Number(item.discount) || 0,
      isSubUnit: item.isSubUnit,
      selectedUnit: item.selectedUnit || getProductName(item.productId),
    }));

    let repName = "";
    let repCommission = 0;
    if (saleForm.representativeId) {
      const rep = state.representatives.find(r => r.id === saleForm.representativeId);
      if (rep) {
        repName = rep.name;
        repCommission = rep.commissionRate > 0 ? (total * rep.commissionRate) / 100 : 0;
      }
    }

    const saleData: any = {
      items: saleItems,
      subtotal: subtotal,
      discount: invoiceDiscount,
      tax,
      total,
      paid,
      remaining,
      customerId: saleForm.customerId || "",
      customerName: saleForm.customerName || "عميل نقدي",
      representativeId: saleForm.representativeId || "",
      representativeName: repName || "",
      representativeCommission: repCommission > 0 ? repCommission : 0,
      paymentMethod: saleForm.paymentMethod,
      status: saleForm.status,
      cashierId: state.currentUser?.id || "",
      cashierName: state.currentUser?.name || "",
    };

    const customerBalance = saleForm.customerId ? (state.customers.find(c => c.id === saleForm.customerId)?.balance || 0) : 0;
    
    addSale(saleData);

    showToast("success", "تم تسجيل عملية البيع بنجاح");
    
    setSelectedSale({ 
      ...saleData, 
      id: "PROVISIONAL", 
      createdAt: new Date().toISOString(), 
      invoiceNumber: (state.settings.lastInvoiceNumber || 0) + 1,
      previousBalance: customerBalance
    });
    setIsReceiptOpen(true);

    setPaidAmount("");
    setInvoiceDiscountValue("");
    setSaleForm({ 
      customerId: "", 
      customerName: "", 
      representativeId: state.currentUser?.role === 'representative' && state.currentUser.representativeId ? state.currentUser.representativeId : "", 
      paymentMethod: "cash",
      status: "delivered",
      items: [] 
    });
  };

  const handleReceiptClose = () => {
    setIsReceiptOpen(false);
    navigate("/sales");
  };

  return (
    <div className={isZenMode ? "fixed inset-0 z-[100] bg-slate-100 overflow-y-auto px-4 py-8" : "space-y-6 relative"}>
      
      {/* Exit Pure Cashier Mode */}
      <div className="absolute top-4 left-4 z-50">
        <button
          type="button"
          onClick={() => navigate("/sales")}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-bold shadow-lg transition-all bg-slate-800 hover:bg-slate-900 text-white shadow-slate-800/30 active:scale-95"
        >
          <span>العودة للمبيعات ✕</span>
        </button>
      </div>

      <form onSubmit={handleSubmitSale} className={`grid grid-cols-1 lg:grid-cols-12 gap-6 items-start ${isZenMode ? 'max-w-7xl mx-auto mt-8' : ''}`}>
        <div className="lg:col-span-8 space-y-6">
          <PosProductSearch 
            productSearch={productSearch}
            setProductSearch={setProductSearch}
            filteredProductOptions={filteredProductOptions}
            handleProductSearchKeyDown={handleProductSearchKeyDown}
            selectedProduct={selectedProduct}
            setSelectedProduct={setSelectedProduct}
            addItemToSale={addItemToSale}
            onInstantAdd={onInstantAdd}
          />

          <PosCart 
            items={saleForm.items}
            products={state.products}
            updateItemUnit={updateItemUnit}
            updateItemQuantity={updateItemQuantity}
            updateItemDiscount={updateItemDiscount}
            removeItem={removeItem}
            getProductPrice={getProductPrice}
            getProductName={getProductName}
            getItemMinimumPrice={getItemMinimumPrice}
            getItemWholesalePrice={getItemWholesalePrice}
          />
        </div>

        <div className="lg:col-span-4 sticky top-4 lg:top-6 lg:h-[calc(100vh-6rem)] overflow-y-auto scrollbar-hide pb-20 lg:pb-0">
          <PosCheckout 
            saleForm={saleForm}
            setSaleForm={setSaleForm}
            customerSearch={customerSearch}
            setCustomerSearch={setCustomerSearch}
            repSearch={repSearch}
            setRepSearch={setRepSearch}
            paidAmount={paidAmount}
            setPaidAmount={setPaidAmount}
            invoiceDiscountType={invoiceDiscountType}
            setInvoiceDiscountType={setInvoiceDiscountType}
            invoiceDiscountValue={invoiceDiscountValue}
            setInvoiceDiscountValue={setInvoiceDiscountValue}
            calculateSubtotal={calculateSubtotal}
            calculateInvoiceDiscount={calculateInvoiceDiscount}
            calculateTotal={calculateTotal}
            handleCustomerChange={handleCustomerChange}
            filteredCustomerOptions={filteredCustomerOptions}
            filteredRepOptions={filteredRepOptions}
            settings={state.settings}
            currentUser={state.currentUser}
          />
        </div>
      </form>

      <ReceiptModal
        isOpen={isReceiptOpen}
        onClose={handleReceiptClose}
        sale={selectedSale}
      />

      {showConfirmSale && (
        <div className="fixed inset-0 z-50 overflow-y-auto" dir="rtl">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowConfirmSale(false)} />
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
            <div className="inline-block align-middle bg-white dark:bg-slate-800 rounded-2xl text-right overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:max-w-lg sm:w-full border border-slate-200 dark:border-slate-700 animate-scale-in">
              <div className="bg-slate-50 dark:bg-slate-800/80 px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">مراجعة وتأكيد عملية البيع</h3>
                <button type="button" onClick={() => setShowConfirmSale(false)} className="text-slate-400 hover:text-slate-500">×</button>
              </div>
              <div className="p-6 space-y-4">
                <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">العميل:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{saleForm.customerName || "عميل نقدي"}</span>
                  </div>
                  {saleForm.representativeId && (
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">المندوب:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {state.representatives.find(r => r.id === saleForm.representativeId)?.name || "---"}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">طريقة الدفع:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {saleForm.paymentMethod === 'cash' ? 'نقدي (كاش)' :
                       saleForm.paymentMethod === 'card' ? 'بطاقة' :
                       saleForm.paymentMethod === 'transfer' ? 'تحويل بنكي' : 'متعدد'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">حالة الفاتورة:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {saleForm.status === 'delivered' ? 'مكتملة ومُسلمة' : 'قيد الانتظار (توصيل/حجز)'}
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-200 dark:border-slate-700 pt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                    <span>مجموع الأصناف:</span>
                    <span className="font-mono font-semibold">{calculateSubtotal().toLocaleString()} {state.settings.currencySymbol}</span>
                  </div>
                  {calculateInvoiceDiscount() > 0 && (
                    <div className="flex justify-between items-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 px-2 py-0.5 rounded">
                      <span>الخصم الإضافي:</span>
                      <span className="font-mono font-bold">-{calculateInvoiceDiscount().toLocaleString()} {state.settings.currencySymbol}</span>
                    </div>
                  )}
                  {state.settings.taxRate > 0 && (
                    <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                      <span>الضريبة ({state.settings.taxRate}%):</span>
                      <span className="font-mono font-semibold">
                        {((calculateSubtotal() - calculateInvoiceDiscount()) * state.settings.taxRate / 100).toLocaleString()} {state.settings.currencySymbol}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-2.5 border-t border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-slate-100">
                    <span>الإجمالي النهائي:</span>
                    <span className="font-mono text-lg text-cyan-600 dark:text-cyan-400">{calculateTotal().toLocaleString()} {state.settings.currencySymbol}</span>
                  </div>
                  <div className="flex justify-between items-center text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded font-bold">
                    <span>المبلغ المدفوع:</span>
                    <span className="font-mono">{(paidAmount === "" ? calculateTotal() : Number(paidAmount)).toLocaleString()} {state.settings.currencySymbol}</span>
                  </div>
                  {calculateTotal() - (paidAmount === "" ? calculateTotal() : Number(paidAmount)) > 0 && (
                    <div className="flex justify-between items-center text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 px-2 py-0.5 rounded font-bold">
                      <span>المتبقي (آجل):</span>
                      <span className="font-mono">{(calculateTotal() - (paidAmount === "" ? calculateTotal() : Number(paidAmount))).toLocaleString()} {state.settings.currencySymbol}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/80 px-6 py-4 border-t border-slate-200 dark:border-slate-700 flex gap-3 justify-end">
                <Button variant="secondary" onClick={() => setShowConfirmSale(false)}>
                  تعديل الفاتورة
                </Button>
                <Button variant="primary" onClick={executeSubmitSale}>
                  إتمام البيع وحفظ الفاتورة
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

