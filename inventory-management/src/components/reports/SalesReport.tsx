import React from "react";
import { useApp } from "../../context/AppContext";
import { Card, CardContent } from "../ui";
import { ShoppingCartIcon, CurrencyDollarIcon, PresentationChartLineIcon } from "@heroicons/react/24/outline";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";

export default function SalesReport() {
  const { state } = useApp();

  // Sales Report Data (last 30 days)
  const monthlySalesData = React.useMemo(() => {
    const data: { [key: string]: { sales: number; purchases: number } } = {};
    const now = new Date();

    for (let i = 29; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const key = date.toLocaleDateString("ar-EG", { month: "short", day: "numeric" });
      data[key] = { sales: 0, purchases: 0 };
    }

    state.sales.forEach((sale) => {
      const dateKey = new Date(sale.createdAt).toLocaleDateString("ar-EG", {
        month: "short",
        day: "numeric",
      });
      if (data[dateKey]) {
        data[dateKey].sales += sale.total;
      }
    });

    state.purchases.forEach((purchase) => {
      const dateKey = new Date(purchase.createdAt).toLocaleDateString("ar-EG", {
        month: "short",
        day: "numeric",
      });
      if (data[dateKey]) {
        data[dateKey].purchases += purchase.total;
      }
    });

    return Object.entries(data).map(([name, value]) => ({ name, ...value }));
  }, [state.sales, state.purchases]);

  const totalSalesAmount = state.sales.reduce((sum, s) => sum + s.total, 0);
  const totalSalesCount = state.sales.length;
  const avgSale = totalSalesCount > 0 ? Math.round(totalSalesAmount / totalSalesCount) : 0;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 text-sm dir-rtl">
          <p className="font-bold text-slate-800 dark:text-slate-200 mb-1">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="font-bold mb-1" style={{ color: entry.color }}>
              {entry.name}: {entry.value.toLocaleString()} {state.settings.currencySymbol}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 stagger-children">
        <Card className="bg-gradient-to-br from-indigo-500 to-indigo-600 border-none text-white shadow-indigo-500/20 shadow-lg">
          <CardContent className="p-6 relative overflow-hidden">
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <p className="text-indigo-100 text-sm mb-1 font-medium">إجمالي المبيعات التراكمية</p>
                <p className="text-3xl font-bold">{totalSalesAmount.toLocaleString()} <span className="text-xl font-normal opacity-80">{state.settings.currencySymbol}</span></p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                <CurrencyDollarIcon className="w-6 h-6" />
              </div>
            </div>
            <div className="absolute -left-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm mb-1">عدد الفواتير المسجلة</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{totalSalesCount}</p>
            </div>
            <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center shrink-0">
              <ShoppingCartIcon className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm mb-1">متوسط قيمة الفاتورة</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{avgSale.toLocaleString()} {state.settings.currencySymbol}</p>
            </div>
            <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-full flex items-center justify-center shrink-0">
              <PresentationChartLineIcon className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      <Card>
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
          <PresentationChartLineIcon className="w-5 h-5 text-indigo-500" />
          <h3 className="font-bold text-slate-800 dark:text-slate-200">مقارنة المبيعات والمشتريات (آخر 30 يوم)</h3>
        </div>
        <CardContent className="p-6">
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySalesData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
                <RechartsTooltip cursor={{fill: 'rgba(226, 232, 240, 0.4)'}} content={<CustomTooltip />} />
                <Bar dataKey="sales" name="المبيعات" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={40} />
                <Bar dataKey="purchases" name="المشتريات" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
