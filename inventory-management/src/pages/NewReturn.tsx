import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { ArrowPathRoundedSquareIcon, MagnifyingGlassIcon, CheckCircleIcon } from "@heroicons/react/24/outline";

const formatCurrency = (amount: number) => new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP' }).format(amount);

interface ReturnItemState {
  productId: string;
  productName: string;
  price: number;
  originalQuantity: number;
  returnQuantity: number;
}

export default function NewReturn() {
  const { state, addReturn } = useApp();
  const navigate = useNavigate();

  const [type, setType] = useState<'sale' | 'purchase'>('sale');
  const [searchQuery, setSearchQuery] = useState("");
  const [invoiceFound, setInvoiceFound] = useState<any>(null);
  
  const [returnItems, setReturnItems] = useState<ReturnItemState[]>([]);
  const [returnMethod, setReturnMethod] = useState<'cash' | 'credit'>('cash');
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSearch = () => {
    if (!searchQuery) return;
    
    // We try to match invoiceNumber (which is a number) or ID
    if (type === 'sale') {
      const sale = state.sales.find(s => s.invoiceNumber?.toString() === searchQuery || s.id === searchQuery);
      if (sale) {
        setInvoiceFound(sale);
        setReturnItems(sale.items.map(i => ({
          productId: i.productId,
          productName: i.productName,
          price: i.price, // unit price
          originalQuantity: i.quantity,
          returnQuantity: 0
        })));
        showToast("success", "تم العثور على الفاتورة");
      } else {
        showToast("error", "لم يتم العثور على فاتورة المبيعات بهذا الرقم");
        setInvoiceFound(null);
      }
    } else {
      const purchase = state.purchases.find(p => p.id === searchQuery);
      if (purchase) {
        setInvoiceFound(purchase);
        setReturnItems(purchase.items.map(i => ({
          productId: i.productId,
          productName: i.productName,
          price: i.price,
          originalQuantity: i.quantity,
          returnQuantity: 0
        })));
        showToast("success", "تم العثور على الفاتورة");
      } else {
        showToast("error", "لم يتم العثور على فاتورة المشتريات بهذا الرقم");
        setInvoiceFound(null);
      }
    }
  };

  const handleQuantityChange = (index: number, val: number) => {
    const item = returnItems[index];
    let newVal = val;
    if (newVal < 0) newVal = 0;
    if (newVal > item.originalQuantity) newVal = item.originalQuantity;

    const newItems = [...returnItems];
    newItems[index].returnQuantity = newVal;
    setReturnItems(newItems);
  };

  const totalReturnAmount = useMemo(() => {
    return returnItems.reduce((sum, item) => sum + (item.returnQuantity * item.price), 0);
  }, [returnItems]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceFound) {
      showToast("error", "يجب البحث عن الفاتورة أولاً");
      return;
    }

    const itemsToReturn = returnItems.filter(i => i.returnQuantity > 0);
    if (itemsToReturn.length === 0) {
      showToast("error", "يجب تحديد كمية لمنتج واحد على الأقل للإرجاع");
      return;
    }

    if (!state.currentUser) return;

    // Not enforcing cashier shift, it will just update the active shift if one exists.
    setIsSubmitting(true);
    try {
      await addReturn({
        type,
        originalInvoiceId: invoiceFound.id,
        date: new Date().toISOString(),
        items: itemsToReturn.map(i => ({
          productId: i.productId,
          productName: i.productName,
          quantity: i.returnQuantity,
          price: i.price
        })),
        totalAmount: totalReturnAmount,
        returnMethod,
        customerOrSupplierId: type === 'sale' ? invoiceFound.customerId : invoiceFound.supplierId,
        customerOrSupplierName: type === 'sale' ? invoiceFound.customerName : invoiceFound.supplierName,
        cashierId: state.currentUser.id,
        cashierName: state.currentUser.name,
        notes
      });
      
      showToast("success", "تم تسجيل المرتجع بنجاح");
      navigate("/returns");
    } catch (error) {
      // error is handled by AppContext handleWrite
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate("/returns")}
          className="p-2 hover:bg-slate-200 rounded-full transition-colors"
        >
          <svg className="w-6 h-6 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">تسجيل مرتجع جديد</h1>
          <p className="text-slate-500 mt-1">إرجاع منتجات إلى المخزون وتعديل الحسابات</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">نوع المرتجع</label>
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => { setType('sale'); setInvoiceFound(null); setReturnItems([]); }}
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                  type === 'sale' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                مرتجع مبيعات (عميل)
              </button>
              <button
                type="button"
                onClick={() => { setType('purchase'); setInvoiceFound(null); setReturnItems([]); }}
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                  type === 'purchase' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                مرتجع مشتريات (مورد)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">رقم الفاتورة للبحث</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="أدخل رقم الفاتورة..."
                className="flex-1 px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
              <button
                type="button"
                onClick={handleSearch}
                className="px-4 py-2 bg-slate-800 text-white rounded-xl hover:bg-slate-700 transition-colors"
              >
                <MagnifyingGlassIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {invoiceFound && (
          <form onSubmit={handleSubmit} className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
              <h3 className="font-semibold text-slate-800 mb-2 flex items-center gap-2">
                <CheckCircleIcon className="w-5 h-5 text-green-500" />
                بيانات الفاتورة الأصلية
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-slate-500">الطرف:</span>
                  <p className="font-medium text-slate-800">{type === 'sale' ? invoiceFound.customerName : invoiceFound.supplierName}</p>
                </div>
                <div>
                  <span className="text-slate-500">تاريخ الفاتورة:</span>
                  <p className="font-medium text-slate-800">{new Date(invoiceFound.createdAt || invoiceFound.date).toLocaleDateString()}</p>
                </div>
                <div>
                  <span className="text-slate-500">إجمالي الفاتورة:</span>
                  <p className="font-medium text-slate-800">{formatCurrency(invoiceFound.total)}</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-slate-800 mb-4">حدد الكميات المرتجعة</h3>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-right">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-sm">
                    <tr>
                      <th className="py-3 px-4 font-semibold">المنتج</th>
                      <th className="py-3 px-4 font-semibold">سعر الوحدة</th>
                      <th className="py-3 px-4 font-semibold">الكمية بالفاتورة</th>
                      <th className="py-3 px-4 font-semibold">الكمية المرتجعة</th>
                      <th className="py-3 px-4 font-semibold">الإجمالي</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {returnItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-4 font-medium text-slate-800">{item.productName}</td>
                        <td className="py-3 px-4 text-slate-600">{formatCurrency(item.price)}</td>
                        <td className="py-3 px-4 text-slate-600">{item.originalQuantity}</td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            min="0"
                            max={item.originalQuantity}
                            value={item.returnQuantity || ""}
                            onChange={(e) => handleQuantityChange(idx, Number(e.target.value))}
                            className="w-24 px-3 py-1.5 border border-slate-300 rounded-lg text-center focus:ring-2 focus:ring-orange-500"
                          />
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-800">
                          {formatCurrency(item.returnQuantity * item.price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-orange-50 border border-orange-100 rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">طريقة استرداد / تسوية المبلغ</label>
                <select
                  value={returnMethod}
                  onChange={(e) => setReturnMethod(e.target.value as 'cash' | 'credit')}
                  className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-white"
                >
                  <option value="cash">نقدي (كاش من / إلى الدرج)</option>
                  <option value="credit">آجل (خصم / إضافة للرصيد الآجل)</option>
                </select>
                <p className="text-xs text-slate-500 mt-2">
                  {returnMethod === 'cash' && type === 'sale' && "سيتم خصم المبلغ من نقدية الكاشير الحالي وإرجاعه للعميل."}
                  {returnMethod === 'credit' && type === 'sale' && "سيتم تقليل مديونية العميل (خصم المبلغ من حسابه الآجل)."}
                  {returnMethod === 'cash' && type === 'purchase' && "المورد سيرد المبلغ نقداً، سيتم إضافته لدرج الكاشير."}
                  {returnMethod === 'credit' && type === 'purchase' && "سيتم تقليل المديونية التي علينا للمورد."}
                </p>
              </div>
              <div className="text-left">
                <span className="block text-slate-500 text-sm font-medium mb-1">إجمالي قيمة المرتجع</span>
                <span className="text-4xl font-black text-orange-600">{formatCurrency(totalReturnAmount)}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">ملاحظات (اختياري)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                rows={2}
                placeholder="سبب الإرجاع أو أي ملاحظات أخرى..."
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => navigate("/returns")}
                className="px-6 py-2.5 border border-slate-300 text-slate-700 font-medium rounded-xl hover:bg-slate-50 transition-all"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={isSubmitting || totalReturnAmount === 0}
                className="flex items-center gap-2 px-8 py-2.5 bg-orange-600 text-white font-bold rounded-xl hover:bg-orange-700 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <ArrowPathRoundedSquareIcon className="w-5 h-5" />
                )}
                اعتماد وتأكيد المرتجع
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
