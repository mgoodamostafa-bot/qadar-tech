import React, { useState } from "react";
import { useApp } from "../../context/AppContext";
import { Card, CardContent, Button } from "../ui";
import { CalendarIcon, PrinterIcon, DocumentArrowDownIcon, ShoppingCartIcon, CubeIcon, BanknotesIcon, CurrencyDollarIcon } from "@heroicons/react/24/outline";
import Modal from "../../components/Modal";
import * as XLSX from "xlsx";
import { showToast } from "../../components/Toast";

export default function MonthlyReport() {
  const { state } = useApp();
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Get available months from data
  const getAvailableMonths = () => {
    const months = new Set<string>();
    state.sales.forEach((s) => months.add(s.createdAt.slice(0, 7)));
    state.purchases.forEach((p) => months.add(p.createdAt.slice(0, 7)));
    state.expenses.forEach((e) => months.add(e.date.slice(0, 7)));
    return Array.from(months).sort().reverse();
  };

  const availableMonths = getAvailableMonths();
  if (!availableMonths.includes(selectedMonth) && availableMonths.length > 0) {
    setSelectedMonth(availableMonths[0]);
  }

  // Monthly Report Data
  const getMonthlyData = (month: string) => {
    const monthSales = state.sales.filter((s) => s.createdAt.startsWith(month));
    const monthPurchases = state.purchases.filter((p) => p.createdAt.startsWith(month));
    const monthExpenses = state.expenses.filter((e) => e.date.startsWith(month));
    const monthDamages = state.damages?.filter((d) => d.date.startsWith(month)) || [];
    
    const monthRepPayments = (state.representatives || []).flatMap(rep => 
      rep.transactions.filter(t => t.type === 'payment' && t.date.startsWith(month))
    );
    const totalRepPayments = monthRepPayments.reduce((sum, t) => sum + t.amount, 0);

    const totalSales = monthSales.reduce((sum, s) => sum + s.total, 0);
    const totalPurchases = monthPurchases.reduce((sum, p) => sum + p.total, 0);
    const totalExpenses = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
    const totalDamages = monthDamages.reduce((sum, d) => sum + (d.quantity * d.costPrice), 0);
    
    const grossProfit = monthSales.reduce((sum: number, sale: any) => {
      return sum + sale.items.reduce((itemSum: number, item: any) => {
        const product = state.products.find((p: any) => p.id === item.productId);
        const costPrice = product ? product.wholesalePrice : 0;
        const itemProfit = (item.price - costPrice) * item.quantity * (1 - (item.discount || 0) / 100);
        return itemSum + itemProfit;
      }, 0);
    }, 0);

    const netProfit = grossProfit - totalExpenses - totalDamages - totalRepPayments;

    return {
      sales: monthSales,
      purchases: monthPurchases,
      expenses: monthExpenses,
      damages: monthDamages,
      repPayments: monthRepPayments,
      totalSales,
      totalPurchases,
      totalExpenses,
      totalDamages,
      totalRepPayments,
      netProfit,
      salesCount: monthSales.length,
      purchasesCount: monthPurchases.length,
      expensesCount: monthExpenses.length,
      damagesCount: monthDamages.length,
    };
  };

  const monthlyData = getMonthlyData(selectedMonth);

  const formatMonth = (monthStr: string) => {
    if (!monthStr) return "";
    const [year, month] = monthStr.split("-");
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString("ar-EG", { month: "long", year: "numeric" });
  };

  const exportToExcel = () => {
    try {
      const wb = XLSX.utils.book_new();
      
      // Overview Sheet
      const overviewData = [
        ["التقرير الشهري", formatMonth(selectedMonth)],
        [""],
        ["البند", "القيمة (ج.م)"],
        ["إجمالي المبيعات", monthlyData.totalSales],
        ["إجمالي المشتريات", monthlyData.totalPurchases],
        ["إجمالي المصروفات", monthlyData.totalExpenses],
        ["صافي الربح", monthlyData.netProfit],
      ];
      const overviewSheet = XLSX.utils.aoa_to_sheet(overviewData);
      XLSX.utils.book_append_sheet(wb, overviewSheet, "ملخص الشهر");

      XLSX.writeFile(wb, `تقرير_شهر_${selectedMonth}.xlsx`);
      showToast("success", "تم تصدير التقرير إلى Excel بنجاح");
      setIsExportModalOpen(false);
    } catch (e) {
      showToast("error", "حدث خطأ أثناء التصدير");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      {/* Controls */}
      <Card>
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center">
              <CalendarIcon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-200">التقرير الشهري الشامل</h3>
              <p className="text-xs text-slate-500">اختر الشهر لعرض الملخص المالي</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="qd-select py-2 min-w-[150px]"
            >
              {availableMonths.length === 0 && <option value={selectedMonth}>{formatMonth(selectedMonth)}</option>}
              {availableMonths.map((month) => (
                <option key={month} value={month}>
                  {formatMonth(month)}
                </option>
              ))}
            </select>
            <Button variant="secondary" onClick={() => setTimeout(() => window.print(), 200)}>
              <PrinterIcon className="w-5 h-5 ml-1" />
              طباعة
            </Button>
            <Button variant="primary" onClick={() => setIsExportModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700">
              <DocumentArrowDownIcon className="w-5 h-5 ml-1" />
              تصدير
            </Button>
          </div>
        </div>
      </Card>

      {/* Monthly Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 stagger-children" id="printable-report">
        <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 border-none text-white shadow-lg shadow-emerald-500/20">
          <CardContent className="p-6 relative overflow-hidden">
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <p className="text-emerald-100 text-sm mb-1 font-medium">إجمالي المبيعات</p>
                <p className="text-3xl font-bold">{monthlyData.totalSales.toLocaleString()}</p>
              </div>
              <ShoppingCartIcon className="w-10 h-10 text-white/30" />
            </div>
            <p className="text-emerald-100 text-sm mt-3 relative z-10 bg-black/10 inline-block px-2 py-1 rounded-md">{monthlyData.salesCount} فاتورة مبيعات</p>
            <div className="absolute -left-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 border-none text-white shadow-lg shadow-purple-500/20">
          <CardContent className="p-6 relative overflow-hidden">
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm mb-1 font-medium">إجمالي المشتريات</p>
                <p className="text-3xl font-bold">{monthlyData.totalPurchases.toLocaleString()}</p>
              </div>
              <CubeIcon className="w-10 h-10 text-white/30" />
            </div>
            <p className="text-purple-100 text-sm mt-3 relative z-10 bg-black/10 inline-block px-2 py-1 rounded-md">{monthlyData.purchasesCount} فاتورة مشتريات</p>
            <div className="absolute -left-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-rose-500 to-rose-600 border-none text-white shadow-lg shadow-rose-500/20">
          <CardContent className="p-6 relative overflow-hidden">
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <p className="text-rose-100 text-sm mb-1 font-medium">إجمالي المصروفات</p>
                <p className="text-3xl font-bold">{monthlyData.totalExpenses.toLocaleString()}</p>
              </div>
              <BanknotesIcon className="w-10 h-10 text-white/30" />
            </div>
            <p className="text-rose-100 text-sm mt-3 relative z-10 bg-black/10 inline-block px-2 py-1 rounded-md">{monthlyData.expensesCount} عملية صرف</p>
            <div className="absolute -left-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          </CardContent>
        </Card>

        <Card className={`bg-gradient-to-br ${monthlyData.netProfit >= 0 ? 'from-blue-500 to-blue-600 shadow-blue-500/20' : 'from-orange-500 to-orange-600 shadow-orange-500/20'} border-none text-white shadow-lg`}>
          <CardContent className="p-6 relative overflow-hidden">
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm mb-1 font-medium">صافي الربح التقديري</p>
                <p className="text-3xl font-bold">{monthlyData.netProfit.toLocaleString()}</p>
              </div>
              <CurrencyDollarIcon className="w-10 h-10 text-white/30" />
            </div>
            <p className="text-blue-100 text-sm mt-3 relative z-10 bg-black/10 inline-block px-2 py-1 rounded-md">بعد خصم التكاليف والمصروفات</p>
            <div className="absolute -left-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Details */}
        <Card className="flex flex-col">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <ShoppingCartIcon className="w-5 h-5 text-emerald-500" />
            <h3 className="font-bold text-slate-800 dark:text-slate-200">أحدث المبيعات في هذا الشهر</h3>
          </div>
          <CardContent className="p-0 flex-1 overflow-auto max-h-[300px]">
            {monthlyData.sales.length === 0 ? (
              <p className="text-slate-500 text-center py-8">لا توجد مبيعات مسجلة في هذا الشهر</p>
            ) : (
              <table className="w-full text-right qd-table">
                <thead className="bg-slate-50 dark:bg-slate-800/50 sticky top-0">
                  <tr>
                    <th className="py-2 px-4 text-xs">التاريخ</th>
                    <th className="py-2 px-4 text-xs">العميل</th>
                    <th className="py-2 px-4 text-xs">القيمة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {monthlyData.sales.slice(0, 10).map((sale) => (
                    <tr key={sale.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                      <td className="py-2 px-4 text-slate-500 text-sm">{new Date(sale.createdAt).toLocaleDateString("ar-EG")}</td>
                      <td className="py-2 px-4 font-medium text-slate-800 dark:text-slate-200">{sale.customerName || 'عميل نقدي'}</td>
                      <td className="py-2 px-4 font-bold text-emerald-600 dark:text-emerald-400">{sale.total.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        {/* Expenses Details */}
        <Card className="flex flex-col">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <BanknotesIcon className="w-5 h-5 text-rose-500" />
            <h3 className="font-bold text-slate-800 dark:text-slate-200">أحدث المصروفات في هذا الشهر</h3>
          </div>
          <CardContent className="p-0 flex-1 overflow-auto max-h-[300px]">
            {monthlyData.expenses.length === 0 ? (
              <p className="text-slate-500 text-center py-8">لا توجد مصروفات مسجلة في هذا الشهر</p>
            ) : (
              <table className="w-full text-right qd-table">
                <thead className="bg-slate-50 dark:bg-slate-800/50 sticky top-0">
                  <tr>
                    <th className="py-2 px-4 text-xs">التاريخ</th>
                    <th className="py-2 px-4 text-xs">البيان</th>
                    <th className="py-2 px-4 text-xs">القيمة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {monthlyData.expenses.slice(0, 10).map((expense) => (
                    <tr key={expense.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                      <td className="py-2 px-4 text-slate-500 text-sm">{new Date(expense.date).toLocaleDateString("ar-EG")}</td>
                      <td className="py-2 px-4 font-medium text-slate-800 dark:text-slate-200">{expense.description}</td>
                      <td className="py-2 px-4 font-bold text-rose-600 dark:text-rose-400">{expense.amount.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>

      <Modal isOpen={isExportModalOpen} onClose={() => setIsExportModalOpen(false)} title="تصدير التقرير الشهري">
        <div className="p-4 space-y-4">
          <p className="text-slate-600 dark:text-slate-400">سيتم تصدير التقرير المالي لشهر {formatMonth(selectedMonth)} كملف Excel.</p>
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="secondary" onClick={() => setIsExportModalOpen(false)}>إلغاء</Button>
            <Button variant="primary" onClick={exportToExcel} className="bg-emerald-600 hover:bg-emerald-700">تصدير الآن</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
