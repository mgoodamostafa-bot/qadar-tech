import {
  CubeIcon,
  CurrencyDollarIcon,
  ShoppingCartIcon,
  ArrowPathIcon,
  ExclamationTriangleIcon,
  ArrowTrendingUpIcon,
  HomeIcon,
  ChartBarIcon,
} from "@heroicons/react/24/outline";
import {
  AreaChart as RechartsAreaChart,
  Area as RechartsArea,
  XAxis as RechartsXAxis,
  YAxis as RechartsYAxis,
  CartesianGrid as RechartsCartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer as RechartsResponsiveContainer,
} from "recharts";
const AreaChart = RechartsAreaChart as any;
const Area = RechartsArea as any;
const XAxis = RechartsXAxis as any;
const YAxis = RechartsYAxis as any;
const CartesianGrid = RechartsCartesianGrid as any;
const Tooltip = RechartsTooltip as any;
const ResponsiveContainer = RechartsResponsiveContainer as any;

import StatCard from "../components/StatCard";
import { useApp } from "../context/AppContext";
import { Link } from "react-router-dom";
import { PageHeader, Card, CardHeader, CardTitle, CardContent, Button } from "../components/ui";

export default function Dashboard() {
  const { state, getTotalInventoryValue, getTodaySales, getTodayPurchases, getLowStockProducts, getCategoryName } = useApp();

  const todaySales = getTodaySales();
  const todayPurchases = getTodayPurchases();
  const inventoryValue = getTotalInventoryValue();
  const lowStockProducts = getLowStockProducts();

  // Calculate Net Profit
  const calculateNetProfit = () => {
    const salesCost = state.sales.reduce((sum, sale) => {
      return sum + sale.items.reduce((itemSum, item) => {
        const product = state.products.find(p => p.id === item.productId);
        if (!product) return itemSum;
        let itemQuantity = item.quantity;
        if (item.isSubUnit && product.conversionFactor) {
          itemQuantity = item.quantity / product.conversionFactor;
        }
        const costPrice = product.wholesalePrice || 0;
        return itemSum + (costPrice * itemQuantity);
      }, 0);
    }, 0);
    const totalSalesRevenue = state.sales.reduce((sum, s) => sum + s.total, 0);
    const salesGrossProfit = totalSalesRevenue - salesCost;
    const totalExpenses = state.expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalCommissions = state.sales.reduce((sum, s) => sum + (s.representativeCommission || 0), 0);
    const totalDamagesCost = state.damages.reduce((sum, d) => sum + (d.costPrice * d.quantity), 0);

    return salesGrossProfit - totalExpenses - totalCommissions - totalDamagesCost;
  };

  const netProfit = calculateNetProfit();

  // Calculate today's sales trend compared to yesterday
  const getSalesTrend = () => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const yesterdayStart = new Date(yesterday.setHours(0, 0, 0, 0)).getTime();
    const yesterdayEnd = new Date(yesterday.setHours(23, 59, 59, 999)).getTime();

    const yesterdaySales = state.sales
      .filter((s) => {
        const saleDate = new Date(s.createdAt).getTime();
        return saleDate >= yesterdayStart && saleDate <= yesterdayEnd;
      })
      .reduce((sum, s) => sum + s.total, 0);

    if (yesterdaySales === 0) {
      return todaySales > 0 ? 100 : 0;
    }
    const percentChange = ((todaySales - yesterdaySales) / yesterdaySales) * 100;
    return Math.round(percentChange);
  };

  const salesTrend = getSalesTrend();

  // Calculate weekly sales & purchases data
  const getWeeklySalesData = () => {
    const days = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
    const today = new Date();
    const data = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dayStart = new Date(date.setHours(0, 0, 0, 0)).getTime();
      const dayEnd = new Date(date.setHours(23, 59, 59, 999)).getTime();

      const daySales = state.sales
        .filter((s) => {
          const saleDate = new Date(s.createdAt).getTime();
          return saleDate >= dayStart && saleDate <= dayEnd;
        })
        .reduce((sum, s) => sum + s.total, 0);

      const dayPurchases = state.purchases
        .filter((p) => {
          const purchaseDate = new Date(p.createdAt).getTime();
          return purchaseDate >= dayStart && purchaseDate <= dayEnd;
        })
        .reduce((sum, p) => sum + p.total, 0);

      data.push({
        name: days[date.getDay()],
        sales: Math.round(daySales),
        purchases: Math.round(dayPurchases),
      });
    }
    return data;
  };

  const weeklyData = getWeeklySalesData();

  // Generate sparkline data for today's sales (mock 12 data points over the day)
  const salesSparkline = Array.from({length: 12}, (_, i) => Math.random() * todaySales * 0.1 + todaySales * 0.05);

  const recentSales = state.sales.slice(0, 5);
  const currencySymbol = state.settings?.currencySymbol || "ج.م";

  const getSmartRecommendations = () => {
    const recs = [];
    if (lowStockProducts.length > 0) {
      recs.push({
        id: "reorder",
        type: "warning",
        title: "إعادة طلب بضاعة",
        text: `لديك ${lowStockProducts.length} منتجات تقترب كميتها من النفاد.`,
        actionText: "طلب شراء",
        actionPath: "/purchases/new"
      });
    }
    // Advanced AI Logic for Dead Stock & Bundles
    const productSalesCount = {} as Record<string, number>;
    state.sales.forEach(s => {
      s.items.forEach(item => {
        productSalesCount[item.productId] = (productSalesCount[item.productId] || 0) + Number(item.quantity);
      });
    });
    
    let bestSellingProductId: string | null = null;
    let maxSales = 0;
    Object.entries(productSalesCount).forEach(([id, qty]) => {
      if (qty > maxSales) {
        maxSales = qty;
        bestSellingProductId = id;
      }
    });

    const bestSellingProduct = state.products.find(p => p.id === bestSellingProductId);
    const activeProductIdsInSales = new Set(Object.keys(productSalesCount));
    const deadStock = state.products.filter(p => !activeProductIdsInSales.has(p.id) && p.quantity > 0);
    
    if (deadStock.length > 0 && bestSellingProduct) {
      const deadProduct = deadStock[0]; // Highlight the first dead product
      recs.push({
        id: "deadstock",
        type: "info", // "info" will render cyan normally, let's use warning for dead stock
        title: "💡 اقتراح ترويجي ذكي (AI)",
        text: `المنتج "${deadProduct.name}" لم يسجل مبيعات. ينصح النظام بعمل عرض يربطه مع "${bestSellingProduct.name}" (الأكثر مبيعاً) للتخلص من المخزون الراكد!`,
        actionText: "إنشاء العرض",
        actionPath: "/products"
      });
    } else if (deadStock.length > 0) {
      recs.push({
        id: "deadstock",
        type: "warning",
        title: "تنبيه بضائع راكدة",
        text: `يوجد ${deadStock.length} منتجات لم تسجل مبيعات منذ فترة.`,
        actionText: "مراجعة المنتجات",
        actionPath: "/products"
      });
    }
    if (recs.length === 0) {
      recs.push({
        id: "default",
        type: "success",
        title: "النظام يعمل بشكل ممتاز",
        text: "لا توجد أي إشعارات سلبية. أداؤك ممتاز!",
        actionText: "التقارير",
        actionPath: "/reports"
      });
    }
    return recs;
  };
  const currentHour = new Date().getHours();
  const isMorning = currentHour >= 5 && currentHour < 12;
  const isAfternoon = currentHour >= 12 && currentHour < 17;
  const greetingText = isMorning ? "صباح الخير" : "مساء الخير";
  const greetingIcon = isMorning ? "🌅" : (isAfternoon ? "☀️" : "🌙");

  return (
    <div className="space-y-6">
      {/* Premium Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-5 relative overflow-hidden shadow-lg">
        <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/20 rounded-full blur-3xl -mt-16 -mr-16"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-500/20 rounded-full blur-3xl -mb-16 -ml-16"></div>
        <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
              {greetingText} يا {state.currentUser?.name?.split(' ')[0] || 'مدير'} {greetingIcon}
            </h1>
            <p className="text-slate-300 text-sm">
              مبيعاتك اليوم {salesTrend > 0 ? 'أعلى' : 'أقل'} بـ {Math.abs(salesTrend)}% من الأمس. {salesTrend > 0 ? 'عمل رائع، استمر!' : 'نتمنى لك يوماً أفضل!'}
            </p>
          </div>
          <div className="flex gap-2">
            <Link to="/sales/new">
              <Button size="sm" className="bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20">
                فاتورة بيع +
              </Button>
            </Link>
            {(state.currentUser?.permissions?.includes('all') || state.currentUser?.permissions?.includes('products') || state.currentUser?.permissions?.includes('manage_products')) && (
              <Link to="/products/new">
                <Button size="sm" className="bg-cyan-500 hover:bg-cyan-600 text-white border-0">
                  منتج جديد
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {state.currentUser?.role === 'admin' && (!state.settings?.logo || !state.settings?.storeName || state.settings?.storeName === "متجري" || state.settings?.storeName === "محلي") && (
        <Card className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-700/50 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-2 h-full bg-amber-400"></div>
          <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center shrink-0">
                <span className="text-2xl">⚙️</span>
              </div>
              <div>
                <h3 className="font-bold text-amber-900 dark:text-amber-400 text-lg mb-1">
                  أكمل إعدادات متجرك لتبدو فواتيرك احترافية!
                </h3>
                <p className="text-amber-700 dark:text-amber-500/80 text-sm">
                  لم تقم بإضافة شعار (Logo) أو اسم حقيقي لمتجرك حتى الآن. قم بضبطها الآن لتظهر للعملاء بشكل مميز.
                </p>
              </div>
            </div>
            <Link to="/settings" className="shrink-0 w-full sm:w-auto">
              <Button className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-white border-0 shadow-sm">
                الذهاب للإعدادات ←
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {state.products.length === 0 && (
        <Card className="bg-gradient-to-l from-indigo-600 to-cyan-600 border-0 text-white overflow-hidden relative stagger-children animate-fade-in shadow-xl">
          <div className="absolute inset-0 bg-[url('/noise.svg')] opacity-10 mix-blend-overlay"></div>
          <CardHeader>
            <CardTitle className="text-white text-xl flex items-center gap-2">
              <span>👋</span> أهلاً بك في نظام الإدارة السحابي!
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-indigo-100 text-sm mb-6 max-w-2xl leading-relaxed">
              تم ربط متجرك بنجاح. اتبع الخطوات التالية للبدء:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Link to="/products/new" className="bg-white/10 hover:bg-white/20 backdrop-blur-sm p-4 rounded-xl border border-white/10 transition-colors group">
                <span className="text-2xl mb-2 block">📦</span>
                <h3 className="font-bold mb-1">1. أضف المنتجات</h3>
                <p className="text-xs text-indigo-100 group-hover:text-white mb-3">ابدأ بإضافة بضائعك إلى المخزن.</p>
                <span className="text-xs font-bold text-cyan-300">أضف منتج ←</span>
              </Link>
              <Link to="/sales/new" className="bg-white/10 hover:bg-white/20 backdrop-blur-sm p-4 rounded-xl border border-white/10 transition-colors group">
                <span className="text-2xl mb-2 block">🛒</span>
                <h3 className="font-bold mb-1">2. سجل المبيعات</h3>
                <p className="text-xs text-indigo-100 group-hover:text-white mb-3">شاشة POS سريعة لإنشاء الفواتير.</p>
                <span className="text-xs font-bold text-cyan-300">نقطة البيع ←</span>
              </Link>
              <Link to="/settings" className="bg-white/10 hover:bg-white/20 backdrop-blur-sm p-4 rounded-xl border border-white/10 transition-colors group">
                <span className="text-2xl mb-2 block">⚙️</span>
                <h3 className="font-bold mb-1">3. إعدادات المتجر</h3>
                <p className="text-xs text-indigo-100 group-hover:text-white mb-3">اضبط اسم المتجر وشكل الفاتورة.</p>
                <span className="text-xs font-bold text-cyan-300">تخصيص النظام ←</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 stagger-children">
        <StatCard
          title="مبيعات اليوم"
          value={`${todaySales.toLocaleString()} ${currencySymbol}`}
          icon={<ShoppingCartIcon className="w-6 h-6" />}
          color="cyan"
          trend={{ value: Math.abs(salesTrend), isPositive: salesTrend >= 0 }}
          sparklineData={salesSparkline}
        />
        <StatCard
          title="صافي الربح"
          value={`${netProfit.toLocaleString()} ${currencySymbol}`}
          icon={<ArrowTrendingUpIcon className="w-6 h-6" />}
          color={netProfit >= 0 ? "green" : "red"}
          subtitle="بعد المصاريف والهالك"
        />
        <StatCard
          title="قيمة المخزون"
          value={`${inventoryValue.toLocaleString()} ${currencySymbol}`}
          icon={<CurrencyDollarIcon className="w-6 h-6" />}
          color="purple"
        />
        <StatCard
          title="إجمالي المنتجات"
          value={state.products.length}
          icon={<CubeIcon className="w-6 h-6" />}
          color="blue"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-slide-up animate-delay-200">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>حركة البيع والشراء</CardTitle>
              <p className="text-sm text-slate-500 mt-1">المبيعات مقابل المشتريات لآخر 7 أيام</p>
            </div>
            <ChartBarIcon className="w-8 h-8 text-cyan-500/50" />
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorPurchases" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-slate-200)" opacity={0.5} />
                  <XAxis dataKey="name" tick={{ fill: "var(--color-slate-500)", fontSize: 12 }} axisLine={false} tickLine={false} dy={10} />
                  <YAxis tick={{ fill: "var(--color-slate-500)", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(15, 23, 42, 0.9)",
                      backdropFilter: "blur(8px)",
                      borderColor: "rgba(255,255,255,0.1)",
                      borderRadius: "1rem",
                      color: "#fff",
                      boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.3)"
                    }}
                    itemStyle={{ color: "#fff", fontWeight: "bold" }}
                    formatter={(value: number) => [`${value.toLocaleString()} ${currencySymbol}`, ""]}
                  />
                  <Area type="monotone" dataKey="purchases" name="المشتريات" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorPurchases)" />
                  <Area type="monotone" dataKey="sales" name="المبيعات" stroke="#06b6d4" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-0 text-white relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/20 rounded-full blur-2xl -mr-10 -mt-10 animate-pulse"></div>
          <CardHeader className="flex flex-row items-center justify-between pb-2 border-b-0 relative z-10">
            <CardTitle className="text-white flex items-center gap-2">
              <span className="text-xl">✨</span> ذكاء الأعمال (AI Insights)
            </CardTitle>
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-purple-500"></span>
            </span>
          </CardHeader>
          <CardContent className="pt-4 flex flex-col gap-4 relative z-10">
            {getSmartRecommendations().map((rec, i) => (
              <div key={rec.id} className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm animate-slide-left hover:bg-white/10 transition-colors group" style={{ animationDelay: `${i * 100}ms` }}>
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-2 h-2 rounded-full ${
                    rec.type === 'warning' ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]' :
                    rec.type === 'danger' ? 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.8)]' :
                    rec.type === 'success' ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' :
                    'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]'
                  }`} />
                  <h3 className="font-semibold text-sm text-white">{rec.title}</h3>
                </div>
                <p className="text-xs text-slate-300 mb-4">{rec.text}</p>
                <Link to={rec.actionPath}>
                  <Button variant="secondary" size="sm" className="w-full text-xs h-8 bg-white/10 text-white hover:bg-white/20 border-0 group-hover:bg-cyan-500 transition-all">
                    {rec.actionText}
                  </Button>
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="animate-slide-up animate-delay-300">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>آخر المبيعات</CardTitle>
          <Link to="/sales">
            <Button variant="ghost" size="sm">عرض الكل</Button>
          </Link>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="qd-table w-full text-sm">
            <thead>
              <tr>
                <th>رقم الفاتورة</th>
                <th>العميل</th>
                <th>عدد المنتجات</th>
                <th>الإجمالي</th>
                <th>التاريخ</th>
              </tr>
            </thead>
            <tbody>
              {recentSales.map((sale) => (
                <tr key={sale.id} className="cursor-pointer hover:bg-slate-50">
                  <td className="font-mono text-slate-500">#{sale.invoiceNumber || sale.id.slice(-6).toUpperCase()}</td>
                  <td className="font-medium text-slate-800">{sale.customerName || "عميل عام"}</td>
                  <td>{sale.items.length} منتج</td>
                  <td className="font-bold text-emerald-600 tabular-nums">{sale.total.toLocaleString()} {currencySymbol}</td>
                  <td className="text-slate-500">{new Date(sale.createdAt).toLocaleString("ar-EG")}</td>
                </tr>
              ))}
              {recentSales.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-slate-500">لا توجد مبيعات مسجلة حتى الآن</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}