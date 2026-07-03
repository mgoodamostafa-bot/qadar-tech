import { useApp } from "../../context/AppContext";
import { Card, CardContent } from "../ui";
import { ArrowTrendingUpIcon, BanknotesIcon, CubeIcon, CurrencyDollarIcon, PresentationChartLineIcon } from "@heroicons/react/24/outline";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from "recharts";

export default function ProfitReport() {
  const { state, getTotalInventoryValue } = useApp();

  const totalSales = state.sales.reduce((sum, s) => sum + s.total, 0);
  const totalPurchases = state.purchases.reduce((sum, p) => sum + p.total, 0);
  const inventoryValue = getTotalInventoryValue();
  const estimatedRevenue = state.products.reduce((sum, p) => sum + p.quantity * p.retailPrice, 0);
  
  const estimatedProfit = estimatedRevenue - inventoryValue;

  const pieData = [
    { name: "قيمة المخزون الحالية (التكلفة)", value: inventoryValue, color: "#3b82f6" },
    { name: "الأرباح المحتملة (الفرق)", value: estimatedProfit > 0 ? estimatedProfit : 0, color: "#10b981" },
  ];

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 text-sm dir-rtl">
          <p className="font-bold text-slate-800 dark:text-slate-200 mb-1">{payload[0].name}</p>
          <p className="font-bold mb-1" style={{ color: payload[0].payload.color }}>
            {payload[0].value.toLocaleString()} {state.settings.currencySymbol}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
        <Card>
          <CardContent className="p-6 flex flex-col justify-center">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
                <BanknotesIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p className="text-slate-500 text-sm font-semibold">إجمالي المبيعات</p>
            </div>
            <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{totalSales.toLocaleString()} {state.settings.currencySymbol}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex flex-col justify-center">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center shrink-0">
                <CurrencyDollarIcon className="w-5 h-5 text-rose-600 dark:text-rose-400" />
              </div>
              <p className="text-slate-500 text-sm font-semibold">إجمالي المشتريات</p>
            </div>
            <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{totalPurchases.toLocaleString()} {state.settings.currencySymbol}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex flex-col justify-center">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
                <CubeIcon className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              </div>
              <p className="text-slate-500 text-sm font-semibold">قيمة المخزون (بالتكلفة)</p>
            </div>
            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{inventoryValue.toLocaleString()} {state.settings.currencySymbol}</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 border-none shadow-lg shadow-emerald-500/20 text-white">
          <CardContent className="p-6 relative overflow-hidden flex flex-col justify-center h-full">
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-2">
                <PresentationChartLineIcon className="w-5 h-5 text-emerald-100" />
                <p className="text-emerald-100 text-sm font-semibold">القيمة التقديرية (سعر البيع)</p>
              </div>
              <p className="text-2xl font-bold">{estimatedRevenue.toLocaleString()} {state.settings.currencySymbol}</p>
            </div>
            <div className="absolute -left-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profit Chart */}
        <Card className="flex flex-col">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <ArrowTrendingUpIcon className="w-5 h-5 text-emerald-500" />
            <h3 className="font-bold text-slate-800 dark:text-slate-200">تحليل القيمة والأرباح المحتملة للمخزون</h3>
          </div>
          <CardContent className="p-6 flex-1 flex flex-col justify-center items-center">
            <div className="w-full h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={110}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Legend layout="horizontal" verticalAlign="bottom" align="center" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Detailed Explanation */}
        <Card>
          <div className="p-5 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-bold text-slate-800 dark:text-slate-200">مؤشرات الربحية</h3>
          </div>
          <CardContent className="p-6 space-y-4">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="flex justify-between items-center mb-2">
                <span className="font-semibold text-slate-700 dark:text-slate-300">معدل العائد المتوقع على المخزون (ROI):</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {inventoryValue > 0 ? ((estimatedProfit / inventoryValue) * 100).toFixed(1) : 0}%
                </span>
              </div>
              <p className="text-xs text-slate-500">يمثل هذا الرقم نسبة الأرباح المتوقعة مقارنة بتكلفة البضاعة الموجودة في المخزن حالياً.</p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="flex justify-between items-center mb-2">
                <span className="font-semibold text-slate-700 dark:text-slate-300">الأرباح التقديرية المتبقية:</span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {estimatedProfit.toLocaleString()} {state.settings.currencySymbol}
                </span>
              </div>
              <p className="text-xs text-slate-500">الأرباح الصافية التي ستحصل عليها عند بيع جميع الكميات المتوفرة حالياً في المخزن بأسعار البيع المحددة لها.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
