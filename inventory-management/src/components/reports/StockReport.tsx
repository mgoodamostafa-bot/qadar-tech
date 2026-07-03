import React from "react";
import { useApp } from "../../context/AppContext";
import { Card, CardContent } from "../ui";
import { CubeIcon, ExclamationTriangleIcon, ExclamationCircleIcon, ChartPieIcon } from "@heroicons/react/24/outline";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4"];

export default function StockReport() {
  const { state, getCategoryName, getTotalInventoryValue } = useApp();

  const totalProducts = state.products.length;
  const inventoryValue = getTotalInventoryValue();
  const lowStockProducts = state.products.filter((p) => p.quantity <= p.reorderLevel && p.quantity > 0);
  const outOfStockProducts = state.products.filter((p) => p.quantity === 0);

  // Category Distribution
  const categoryData = React.useMemo(() => {
    const categoryTotals: { [key: string]: number } = {};
    state.products.forEach((product) => {
      const catName = getCategoryName(product.category);
      categoryTotals[catName] = (categoryTotals[catName] || 0) + product.quantity * product.wholesalePrice;
    });
    return Object.entries(categoryTotals)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [state.products, getCategoryName]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 text-sm dir-rtl">
          <p className="font-bold text-slate-800 dark:text-slate-200 mb-1">{payload[0].name}</p>
          <p className="text-emerald-600 dark:text-emerald-400 font-bold mb-1">
            القيمة: {payload[0].value.toLocaleString()} {state.settings.currencySymbol}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 stagger-children">
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm mb-1">إجمالي المنتجات المسجلة</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{totalProducts}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center shrink-0">
              <CubeIcon className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 border-none text-white shadow-emerald-500/20 shadow-lg">
          <CardContent className="p-6 relative overflow-hidden">
            <div className="relative z-10">
              <p className="text-emerald-100 text-sm mb-1 font-medium">قيمة المخزون (بالجملة)</p>
              <p className="text-2xl font-bold">{inventoryValue.toLocaleString()} {state.settings.currencySymbol}</p>
            </div>
            <div className="absolute -left-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm mb-1">منتجات منخفضة المخزون</p>
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{lowStockProducts.length}</p>
            </div>
            <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-full flex items-center justify-center shrink-0">
              <ExclamationTriangleIcon className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm mb-1">نواقص (رصيد صفر)</p>
              <p className="text-2xl font-bold text-rose-600 dark:text-rose-400">{outOfStockProducts.length}</p>
            </div>
            <div className="w-12 h-12 bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-full flex items-center justify-center shrink-0">
              <ExclamationCircleIcon className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category Chart */}
        <Card className="lg:col-span-1 flex flex-col">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <ChartPieIcon className="w-5 h-5 text-indigo-500" />
            <h3 className="font-bold text-slate-800 dark:text-slate-200">توزيع المخزون حسب التصنيف</h3>
          </div>
          <CardContent className="p-6 flex-1 flex flex-col justify-center items-center">
            {categoryData.length > 0 ? (
              <div className="w-full h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="text-center text-slate-500">لا توجد بيانات</div>
            )}
          </CardContent>
        </Card>

        {/* Low Stock Table */}
        <Card className="lg:col-span-2 flex flex-col">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <ExclamationTriangleIcon className="w-5 h-5 text-amber-500" />
            <h3 className="font-bold text-slate-800 dark:text-slate-200">المنتجات التي تحتاج لإعادة طلب</h3>
          </div>
          <CardContent className="p-0 flex-1 overflow-auto max-h-[350px]">
            {lowStockProducts.length === 0 && outOfStockProducts.length === 0 ? (
              <p className="text-slate-500 text-center py-12">جميع المنتجات متوفرة بكميات كافية وآمنة</p>
            ) : (
              <table className="w-full text-right qd-table">
                <thead className="bg-slate-50 dark:bg-slate-800/50 sticky top-0">
                  <tr>
                    <th className="py-3 px-4 font-semibold text-slate-600 dark:text-slate-400">المنتج</th>
                    <th className="py-3 px-4 font-semibold text-slate-600 dark:text-slate-400">التصنيف</th>
                    <th className="py-3 px-4 font-semibold text-slate-600 dark:text-slate-400">الرصيد الحالي</th>
                    <th className="py-3 px-4 font-semibold text-slate-600 dark:text-slate-400">حد الطلب الآمن</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {[...outOfStockProducts, ...lowStockProducts].map((product) => (
                    <tr key={product.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200">{product.name}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400 text-sm">{getCategoryName(product.category)}</td>
                      <td className="py-3 px-4">
                        <span className={`font-bold px-2 py-1 rounded-md text-sm ${
                          product.quantity === 0 
                            ? "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400" 
                            : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                        }`}>
                          {product.quantity}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{product.reorderLevel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
