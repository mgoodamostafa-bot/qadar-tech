import React from "react";
import { Link } from "react-router-dom";
import { MagnifyingGlassIcon, BanknotesIcon } from "@heroicons/react/24/outline";

interface PosCheckoutProps {
  saleForm: any;
  setSaleForm: (val: any) => void;
  customerSearch: string;
  setCustomerSearch: (val: string) => void;
  repSearch: string;
  setRepSearch: (val: string) => void;
  paidAmount: number | "";
  setPaidAmount: (val: number | "") => void;
  invoiceDiscountType: 'percent' | 'amount';
  setInvoiceDiscountType: (val: 'percent' | 'amount') => void;
  invoiceDiscountValue: number | "";
  setInvoiceDiscountValue: (val: number | "") => void;
  calculateSubtotal: () => number;
  calculateInvoiceDiscount: () => number;
  calculateTotal: () => number;
  handleCustomerChange: (val: string) => void;
  filteredCustomerOptions: any[];
  filteredRepOptions: any[];
  settings: any;
  currentUser: any;
}

export function PosCheckout({
  saleForm,
  setSaleForm,
  customerSearch,
  setCustomerSearch,
  repSearch,
  setRepSearch,
  paidAmount,
  setPaidAmount,
  invoiceDiscountType,
  setInvoiceDiscountType,
  invoiceDiscountValue,
  setInvoiceDiscountValue,
  calculateSubtotal,
  calculateInvoiceDiscount,
  calculateTotal,
  handleCustomerChange,
  filteredCustomerOptions,
  filteredRepOptions,
  settings,
  currentUser,
}: PosCheckoutProps) {
  const currency = settings.currencySymbol || "ج.م";
  const subtotal = calculateSubtotal();
  const discount = calculateInvoiceDiscount();
  const total = calculateTotal();

  return (
    <div className="space-y-6">
      <div className="qd-card p-5 space-y-4">
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">تفاصيل العميل</h2>
        
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1.5">بحث سريع عن العميل</label>
          <div className="relative mb-3">
            <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="ابحث بالاسم أو رقم التليفون..."
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              className="qd-input pl-4 pr-9 py-2"
            />
            {customerSearch && (
              <button
                type="button"
                onClick={() => setCustomerSearch("")}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded text-2xs hover:bg-slate-300"
              >
                مسح
              </button>
            )}
          </div>
          
          <label className="block text-xs font-semibold text-slate-500 mb-1.5">العميل المحدد</label>
          <select
            value={saleForm.customerId}
            onChange={(e) => handleCustomerChange(e.target.value)}
            className="qd-select py-2"
          >
            <option value="walkin">عميل نقدي</option>
            {filteredCustomerOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.customerType === "vip" ? "(VIP)" : c.customerType === "wholesale" ? "(جملة)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1.5">المندوب (اختياري)</label>
          <div className="relative mb-3">
            <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="بحث سريع عن المندوب..."
              value={repSearch}
              onChange={(e) => setRepSearch(e.target.value)}
              disabled={currentUser?.role === 'representative'}
              className="qd-input pl-4 pr-9 py-2 disabled:opacity-50"
            />
            {repSearch && (
              <button
                type="button"
                onClick={() => setRepSearch("")}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded text-2xs hover:bg-slate-300"
              >
                مسح
              </button>
            )}
          </div>
          <select
            value={saleForm.representativeId}
            onChange={(e) => setSaleForm({ ...saleForm, representativeId: e.target.value })}
            disabled={currentUser?.role === 'representative'}
            className="qd-select py-2 disabled:opacity-50"
          >
            <option value="">-- بدون مندوب --</option>
            {filteredRepOptions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} {r.commissionRate > 0 ? `(عمولة ${r.commissionRate}%)` : '(بدون نسبة)'}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="qd-card p-5 space-y-4">
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">الدفع والحساب الإجمالي</h2>
        
        <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-700/50 space-y-2">
          <label className="text-xs font-semibold text-slate-500 block">خصم إضافي على الفاتورة</label>
          <div className="flex gap-2">
            <select
              value={invoiceDiscountType}
              onChange={(e) => setInvoiceDiscountType(e.target.value as 'amount' | 'percent')}
              className="qd-select py-1.5 px-2 text-xs w-28"
            >
              <option value="amount">مبلغ ({currency})</option>
              <option value="percent">نسبة (%)</option>
            </select>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={invoiceDiscountValue}
              onChange={(e) => setInvoiceDiscountValue(e.target.value === "" ? "" : Number(e.target.value))}
              className="qd-input py-1.5 flex-1 font-bold text-left"
            />
          </div>
        </div>

        <div className="space-y-2.5 text-sm px-1">
          <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
            <span>المجموع الفرعي:</span>
            <span className="font-bold">{subtotal.toLocaleString()} {currency}</span>
          </div>

          {discount > 0 && (
            <div className="flex justify-between items-center text-rose-600 dark:text-rose-400">
              <span>الخصم الإضافي:</span>
              <span className="font-bold">-{discount.toLocaleString()} {currency}</span>
            </div>
          )}
          
          {settings.taxRate > 0 && (
            <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
              <span>الضريبة ({settings.taxRate}%):</span>
              <span className="font-bold">
                {((subtotal - discount) * settings.taxRate / 100).toLocaleString()} {currency}
              </span>
            </div>
          )}
          
          <div className="flex justify-between items-center pt-3 border-t border-slate-150 dark:border-slate-700 text-base font-bold text-slate-800 dark:text-slate-200">
            <span>الإجمالي الكلي:</span>
            <span className="text-xl text-cyan-600 dark:text-cyan-400">{total.toLocaleString()} {currency}</span>
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl space-y-3 border border-slate-100 dark:border-slate-700/50 mt-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-500">حالة الفاتورة / التوصيل</label>
            <select
              value={saleForm.status}
              onChange={(e) => setSaleForm({ ...saleForm, status: e.target.value as any })}
              className="qd-select py-2 text-sm"
            >
              <option value="delivered">مكتملة ومُسلمة</option>
              <option value="pending">قيد الانتظار (توصيل/حجز)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5 mt-2">
            <label className="text-xs font-semibold text-slate-500">طريقة الدفع</label>
            <select
              value={saleForm.paymentMethod}
              onChange={(e) => setSaleForm({ ...saleForm, paymentMethod: e.target.value as any })}
              className="qd-select py-2 text-sm"
            >
              <option value="cash">نقدي (كاش)</option>
              <option value="card">بطاقة (فيزا/سحب)</option>
              <option value="transfer">تحويل بنكي</option>
              <option value="multiple">متعدد</option>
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
                placeholder={total.toString()}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value === "" ? "" : Number(e.target.value))}
                className="qd-input pr-9 pl-4 py-2 text-left font-bold"
              />
            </div>
          </div>
          
          {saleForm.paymentMethod === "cash" && (
            <div className="flex flex-wrap gap-1.5 justify-end mt-2">
              <button
                type="button"
                onClick={() => setPaidAmount(total)}
                className="px-2 py-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-cyan-50 dark:hover:bg-cyan-900/30 text-slate-700 dark:text-slate-300 text-2xs rounded font-bold transition-all"
              >
                المبلغ بالضبط
              </button>
              {[50, 100, 200, 500].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPaidAmount(val)}
                  className="px-2 py-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-cyan-50 dark:hover:bg-cyan-900/30 text-slate-700 dark:text-slate-300 text-2xs rounded font-bold transition-all"
                >
                  {val}
                </button>
              ))}
            </div>
          )}

          {paidAmount !== "" && Number(paidAmount) < total && (
            <div className="flex justify-between items-center text-rose-700 bg-rose-100/50 dark:bg-rose-500/20 dark:text-rose-300 p-2 rounded text-xs mt-2">
              <span className="font-semibold">المتبقي (آجل):</span>
              <span className="font-black">{(total - Number(paidAmount)).toLocaleString()} {currency}</span>
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-2">
          <Link
            to="/sales"
            className="qd-btn qd-btn--ghost flex-1 text-center"
          >
            إلغاء
          </Link>
          <button
            type="submit"
            className="qd-btn qd-btn--primary flex-1 shadow-md"
          >
            تأكيد הפاتورة
          </button>
        </div>
      </div>
    </div>
  );
}
