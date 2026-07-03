import { useApp } from "../context/AppContext";
import { 
  BellIcon, 
  ExclamationTriangleIcon, 
  ClockIcon,
  ArchiveBoxIcon,
  ArrowRightIcon
} from "@heroicons/react/24/outline";
import { Link } from "react-router-dom";

export default function Alerts() {
  const { state, getCategoryName } = useApp();

  // Get low stock products (< 5 or <= reorderLevel)
  const lowStockProducts = state.products.filter(p => p.quantity < 5 || p.quantity <= p.reorderLevel);

  // Get products near expiry (next 30 days)
  const today = new Date();
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(today.getDate() + 30);
  
  const todayStr = today.toISOString().split('T')[0];
  const thirtyDaysStr = thirtyDaysFromNow.toISOString().split('T')[0];

  const nearExpiryProducts = state.products.filter(p => 
    p.expiryDate && p.expiryDate >= todayStr && p.expiryDate <= thirtyDaysStr && p.quantity > 0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <BellIcon className="w-8 h-8 text-blue-600" />
            مركز التنبيهات
          </h1>
          <p className="text-slate-500 mt-1">متابعة النواقص والمنتجات القريبة من الانتهاء</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Low Stock Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-amber-50/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg">
                <ExclamationTriangleIcon className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-800">نواقص المخزون</h2>
                <p className="text-xs text-amber-600 font-medium">أقل من 5 قطع أو وصل لحد الطلب</p>
              </div>
            </div>
            <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm font-bold">
              {lowStockProducts.length}
            </span>
          </div>

          <div className="p-4 space-y-3">
            {lowStockProducts.length === 0 ? (
              <div className="text-center py-12">
                <ArchiveBoxIcon className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                <p className="text-slate-400">لا توجد نواقص حالياً</p>
              </div>
            ) : (
              lowStockProducts.map(product => (
                <div key={product.id} className="group flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-white hover:shadow-md transition-all border border-transparent hover:border-amber-200">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-xl font-bold ${product.quantity === 0 ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
                      {product.quantity}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">{product.name}</h3>
                      <p className="text-xs text-slate-500">{getCategoryName(product.category)} | حد الطلب: {product.reorderLevel}</p>
                    </div>
                  </div>
                  <Link 
                    to={`/products`} 
                    className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <ArrowRightIcon className="w-5 h-5 rotate-180" />
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Near Expiry Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-purple-50/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <ClockIcon className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-800">قرب انتهاء الصلاحية</h2>
                <p className="text-xs text-purple-600 font-medium">المنتجات التي ستنتهي خلال 30 يوم</p>
              </div>
            </div>
            <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-bold">
              {nearExpiryProducts.length}
            </span>
          </div>

          <div className="p-4 space-y-3">
            {nearExpiryProducts.length === 0 ? (
              <div className="text-center py-12">
                <ClockIcon className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                <p className="text-slate-400">لا توجد منتجات قريبة من الانتهاء</p>
              </div>
            ) : (
              nearExpiryProducts.map(product => {
                const expiryDate = new Date(product.expiryDate!);
                const diffDays = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                
                return (
                  <div key={product.id} className="group flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-white hover:shadow-md transition-all border border-transparent hover:border-purple-200">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-purple-100 rounded-lg flex flex-col items-center justify-center">
                        <span className="text-xs text-purple-600 font-bold">باقي</span>
                        <span className="text-sm font-black text-purple-800">{diffDays}</span>
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800">{product.name}</h3>
                        <p className="text-xs text-slate-500">تاريخ الصلاحية: {product.expiryDate} | الكمية: {product.quantity}</p>
                      </div>
                    </div>
                    <Link 
                      to={`/products`} 
                      className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    >
                      <ArrowRightIcon className="w-5 h-5 rotate-180" />
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Info Card */}
      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6 flex items-start gap-4">
        <BellIcon className="w-6 h-6 text-blue-600 mt-1" />
        <div>
          <h3 className="font-bold text-blue-900">كيف يعمل هذا المركز؟</h3>
          <p className="text-sm text-blue-700 mt-1 leading-relaxed">
            يتم مراقبة المخزون تلقائياً، عندما يقل منتج عن 5 قطع أو يصل لـ "حد الطلب" يظهر هنا. 
            أما بالنسبة للصلاحية، يتم تنبيهك قبل 30 يوم من الانتهاء، <span className="font-bold">وفور انتهاء التاريخ يتم نقل المنتج تلقائياً إلى صفحة الهالك وتصفير كميته في المخزن.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
