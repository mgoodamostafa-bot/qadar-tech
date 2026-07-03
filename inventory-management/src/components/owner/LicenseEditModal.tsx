import React, { useState } from "react";
import { XMarkIcon, ShieldCheckIcon, DocumentTextIcon, ChartBarIcon, ArrowPathIcon } from "@heroicons/react/24/outline";
import { getCountFromServer, collection, getFirestore } from "firebase/firestore";
import { initializeApp, getApps } from "firebase/app";
import { TRIAL_FIREBASE_CONFIG } from "../../config/trialConfig";
import { assignAndMigrateDatabase } from "../../services/migrationService";

interface LicenseEditModalProps {
  show: boolean;
  onClose: () => void;
  onSave: (e: React.FormEvent) => void;
  license: any;
  editClientName: string;
  setEditClientName: (v: string) => void;
  editLicenseType: string;
  setEditLicenseType: (v: string) => void;
  editStoreDomain: string;
  setEditStoreDomain: (v: string) => void;
  editExpiryDate: string;
  setEditExpiryDate: (v: string) => void;
  editPlanId: string;
  setEditPlanId: (v: string) => void;
  editStatus: string;
  setEditStatus: (v: string) => void;
  editFirebaseConfig: string;
  setEditFirebaseConfig: (v: string) => void;
  editMaxUsers: number;
  setEditMaxUsers: (v: number) => void;
  editMaxWarehouses: number;
  setEditMaxWarehouses: (v: number) => void;
  editMaxProducts: number;
  setEditMaxProducts: (v: number) => void;
  editPermissions: {
    whatsapp: boolean;
    telegram: boolean;
    pdfExport: boolean;
    advancedReports: boolean;
    loyaltySystem: boolean;
    customSubdomain: boolean;
  };
  setEditPermissions: (v: any) => void;
  editWhatsappLimit: number;
  setEditWhatsappLimit: (v: number) => void;
  editTelegramLimit: number;
  setEditTelegramLimit: (v: number) => void;
  plans: any[];
  loading: boolean;
}

export default function LicenseEditModal({
  show, onClose, onSave, license,
  editClientName, setEditClientName,
  editLicenseType, setEditLicenseType,
  editStoreDomain, setEditStoreDomain,
  editExpiryDate, setEditExpiryDate,
  editPlanId, setEditPlanId,
  editStatus, setEditStatus,
  editFirebaseConfig, setEditFirebaseConfig,
  editMaxUsers, setEditMaxUsers,
  editMaxWarehouses, setEditMaxWarehouses,
  editMaxProducts, setEditMaxProducts,
  editWhatsappLimit, setEditWhatsappLimit,
  editTelegramLimit, setEditTelegramLimit,
  editPermissions, setEditPermissions,
  plans, loading
}: LicenseEditModalProps) {
  const [usageLoading, setUsageLoading] = useState(false);
  const [usageStats, setUsageStats] = useState<{ products: number; users: number; warehouses: number; invoices: number } | null>(null);
  const [usageError, setUsageError] = useState("");
  const [migrationLoading, setMigrationLoading] = useState(false);
  const [migrationStatus, setMigrationStatus] = useState("");

  const handleAssignAndMigrate = async () => {
    if (!window.confirm("هل أنت متأكد من سحب قاعدة بيانات من المخزون ونقل البيانات إلى قاعدة مستقلة؟")) return;
    setMigrationLoading(true);
    try {
      const newConfig = await assignAndMigrateDatabase(
        license.licenseKey, 
        editClientName, 
        license.tenantId || license.licenseKey, 
        setMigrationStatus
      );
      setEditFirebaseConfig(JSON.stringify(newConfig, null, 2));
      if (editLicenseType === "trial") {
        setEditLicenseType("subscription");
      }
      alert("تمت العملية بنجاح! اضغط 'حفظ التعديلات' لتطبيق القاعدة الجديدة.");
    } catch (err: any) {
      alert("خطأ: " + err.message);
    }
    setMigrationLoading(false);
    setMigrationStatus("");
  };

  const handleCheckUsage = async () => {
    setUsageLoading(true);
    setUsageError("");
    setUsageStats(null);
    try {
      let targetDb;
      let isShared = false;
      const tenantId = license.tenantId || "default";

      if (license.isAutoTrial || !license.firebaseConfig?.projectId || license.firebaseConfig.projectId === "m-gg-7c988") {
        isShared = true;
        const appName = `usage-trial`;
        const app = getApps().find(a => a.name === appName) || initializeApp(TRIAL_FIREBASE_CONFIG, appName);
        targetDb = getFirestore(app);
      } else {
        const appName = `usage-${license.firebaseConfig.projectId}`;
        const app = getApps().find(a => a.name === appName) || initializeApp(license.firebaseConfig, appName);
        targetDb = getFirestore(app);
      }

      const productsPath = isShared ? `tenants/${tenantId}/products` : "products";
      const usersPath = isShared ? `tenants/${tenantId}/users` : "users";
      const warehousesPath = isShared ? `tenants/${tenantId}/warehouses` : "warehouses";
      const invoicesPath = isShared ? `tenants/${tenantId}/invoices` : "invoices";

      const productsCount = await getCountFromServer(collection(targetDb, productsPath));
      const usersCount = await getCountFromServer(collection(targetDb, usersPath));
      const warehousesCount = await getCountFromServer(collection(targetDb, warehousesPath));
      const invoicesCount = await getCountFromServer(collection(targetDb, invoicesPath));

      setUsageStats({
        products: productsCount.data().count,
        users: usersCount.data().count,
        warehouses: warehousesCount.data().count,
        invoices: invoicesCount.data().count
      });
    } catch (err: any) {
      console.error(err);
      setUsageError("فشل الاتصال بجلب البيانات. تأكد من صحة إعدادات Firebase الخاصة بالعميل.");
    }
    setUsageLoading(false);
  };

  const handleAddDuration = (months: number) => {
    const baseDate = editExpiryDate ? new Date(editExpiryDate) : new Date();
    const start = baseDate.getTime() < new Date().getTime() ? new Date() : baseDate;
    start.setMonth(start.getMonth() + months);
    // Format to YYYY-MM-DD
    const yyyy = start.getFullYear();
    const mm = String(start.getMonth() + 1).padStart(2, '0');
    const dd = String(start.getDate()).padStart(2, '0');
    setEditExpiryDate(`${yyyy}-${mm}-${dd}`);
  };

  if (!show || !license) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-white/[0.08] rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl shadow-cyan-500/10">
        <div className="sticky top-0 bg-slate-900/90 backdrop-blur px-6 py-4 border-b border-white/[0.06] flex justify-between items-center z-10">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <ShieldCheckIcon className="w-5 h-5 text-cyan-400" />
            تعديل ترخيص: {license.clientName}
          </h3>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white bg-slate-800 rounded-xl transition-colors">
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSave} className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* General Info */}
            <div className="space-y-5">
              <div className="flex items-center gap-2 text-cyan-400 mb-4 border-b border-white/[0.04] pb-2">
                <DocumentTextIcon className="w-5 h-5" />
                <h4 className="font-semibold text-sm">البيانات الأساسية</h4>
              </div>
              
              <div>
                <label className="block text-slate-400 text-xs mb-1.5">اسم العميل/المتجر</label>
                <input 
                  type="text" 
                  value={editClientName}
                  onChange={e => setEditClientName(e.target.value)}
                  className="w-full bg-slate-950 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-400 text-xs mb-1.5">النطاق المخصص (Subdomain)</label>
                <div className="relative">
                  <input 
                    type="text" 
                    value={editStoreDomain}
                    onChange={e => setEditStoreDomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                    dir="ltr"
                    className="w-full bg-slate-950 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500 pl-24"
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xs pointer-events-none" dir="ltr">.qedar.tech</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 text-xs mb-1.5">نوع الترخيص</label>
                  <select
                    value={editLicenseType}
                    onChange={e => setEditLicenseType(e.target.value)}
                    className="w-full bg-slate-950 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500"
                  >
                    <option value="trial">تجريبي</option>
                    <option value="subscription">اشتراك مؤقت</option>
                    <option value="permanent">دائم</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 text-xs mb-1.5">الحالة</label>
                  <select
                    value={editStatus}
                    onChange={e => setEditStatus(e.target.value)}
                    className="w-full bg-slate-950 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500"
                  >
                    <option value="active">نشط</option>
                    <option value="inactive">متوقف</option>
                  </select>
                </div>
              </div>

              {(editLicenseType === "trial" || editLicenseType === "subscription") && (
                <div>
                  <label className="block text-slate-400 text-xs mb-1.5">تاريخ الانتهاء</label>
                  <input 
                    type="date" 
                    value={editExpiryDate}
                    onChange={e => setEditExpiryDate(e.target.value)}
                    className="w-full bg-slate-950 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500"
                    required={editLicenseType === "trial" || editLicenseType === "subscription"}
                  />
                  {editLicenseType === "subscription" && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      <button type="button" onClick={() => handleAddDuration(1)} className="px-2.5 py-1 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 border border-cyan-500/20 rounded-lg text-[10px] font-bold transition-colors">شهر</button>
                      <button type="button" onClick={() => handleAddDuration(2)} className="px-2.5 py-1 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 border border-cyan-500/20 rounded-lg text-[10px] font-bold transition-colors">شهرين</button>
                      <button type="button" onClick={() => handleAddDuration(3)} className="px-2.5 py-1 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 border border-cyan-500/20 rounded-lg text-[10px] font-bold transition-colors">3 أشهر</button>
                      <button type="button" onClick={() => handleAddDuration(6)} className="px-2.5 py-1 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 border border-cyan-500/20 rounded-lg text-[10px] font-bold transition-colors">6 أشهر</button>
                      <button type="button" onClick={() => handleAddDuration(12)} className="px-2.5 py-1 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 border border-cyan-500/20 rounded-lg text-[10px] font-bold transition-colors">سنة</button>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-slate-400 text-xs mb-1.5">تغيير الباقة</label>
                <select
                  value={editPlanId}
                  onChange={e => setEditPlanId(e.target.value)}
                  className="w-full bg-slate-950 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-500"
                >
                  {plans.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Config & Quotas */}
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2 text-amber-400 mb-4 border-b border-white/[0.04] pb-2">
                <div className="flex items-center gap-2">
                  <ChartBarIcon className="w-5 h-5" />
                  <h4 className="font-semibold text-sm">حدود الاستخدام ومراقبة البيانات</h4>
                </div>
                <button
                  type="button"
                  onClick={handleCheckUsage}
                  disabled={usageLoading}
                  className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 rounded-lg text-xs font-medium transition-colors disabled:opacity-50"
                >
                  <ArrowPathIcon className={`w-3.5 h-3.5 ${usageLoading ? "animate-spin" : ""}`} />
                  فحص الاستهلاك الفعلي
                </button>
              </div>

              {usageError && (
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 rounded-xl text-xs mb-4">
                  {usageError}
                </div>
              )}

              {usageStats && (
                <div className="bg-slate-950 border border-white/[0.04] rounded-xl p-4 mb-5 space-y-4">
                  <div className="flex justify-between items-center mb-1">
                    <h5 className="text-xs text-slate-400">الاستهلاك الفعلي المباشر</h5>
                    <span className="text-[10px] text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full">مُحدث الآن</span>
                  </div>
                  
                  {/* Products Bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300">المنتجات</span>
                      <span className="text-white font-mono">{usageStats.products} / {editMaxProducts}</span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${usageStats.products >= editMaxProducts ? "bg-rose-500" : usageStats.products > editMaxProducts * 0.8 ? "bg-amber-500" : "bg-cyan-500"}`} style={{ width: `${Math.min(100, (usageStats.products / editMaxProducts) * 100)}%` }}></div>
                    </div>
                  </div>

                  {/* Users Bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300">المستخدمين (العمال)</span>
                      <span className="text-white font-mono">{usageStats.users} / {editMaxUsers}</span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${usageStats.users >= editMaxUsers ? "bg-rose-500" : usageStats.users > editMaxUsers * 0.8 ? "bg-amber-500" : "bg-cyan-500"}`} style={{ width: `${Math.min(100, (usageStats.users / editMaxUsers) * 100)}%` }}></div>
                    </div>
                  </div>

                  {/* Warehouses Bar */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300">المخازن/الفروع</span>
                      <span className="text-white font-mono">{usageStats.warehouses} / {editMaxWarehouses}</span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${usageStats.warehouses >= editMaxWarehouses ? "bg-rose-500" : usageStats.warehouses > editMaxWarehouses * 0.8 ? "bg-amber-500" : "bg-cyan-500"}`} style={{ width: `${Math.min(100, (usageStats.warehouses / editMaxWarehouses) * 100)}%` }}></div>
                    </div>
                  </div>
                  
                  {/* Invoices (No strict quota yet, just stats) */}
                  <div className="pt-2 border-t border-white/[0.04] flex justify-between text-xs">
                    <span className="text-slate-400">إجمالي الفواتير المسجلة</span>
                    <span className="text-white font-mono">{usageStats.invoices} فاتورة</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 text-[10px] mb-1.5">المستخدمين (العمال)</label>
                  <input 
                    type="number" 
                    min="1"
                    value={editMaxUsers}
                    onChange={e => setEditMaxUsers(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-400 text-[10px] mb-1.5">المخازن/الفروع</label>
                  <input 
                    type="number" 
                    min="1"
                    value={editMaxWarehouses}
                    onChange={e => setEditMaxWarehouses(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-400 text-[10px] mb-1.5">حد المنتجات المسموح</label>
                  <input 
                    type="number" 
                    min="1"
                    value={editMaxProducts}
                    onChange={e => setEditMaxProducts(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-white/[0.06] text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>
              </div>

              {/* Feature Toggles */}
              <div className="bg-slate-950/50 border border-white/[0.04] rounded-xl p-4 mt-4 space-y-3">
                <h5 className="text-xs text-cyan-400 font-semibold mb-3 border-b border-white/[0.04] pb-2">صلاحيات المميزات (تجاوز الباقة)</h5>
                
                {[
                  { id: 'whatsapp', label: 'تفعيل بوت الواتساب' },
                  { id: 'telegram', label: 'تفعيل بوت التليجرام' },
                  { id: 'pdfExport', label: 'تصدير الفواتير PDF/Excel' },
                  { id: 'advancedReports', label: 'التقارير المتقدمة' },
                  { id: 'loyaltySystem', label: 'نظام ولاء العملاء' },
                  { id: 'customSubdomain', label: 'النطاق المخصص (Subdomain)' },
                ].map(feature => (
                  <div key={feature.id} className="flex flex-col gap-2 border-b border-white/[0.02] pb-3 mb-2 last:border-0 last:pb-0 last:mb-0">
                    <label className="flex items-center justify-between cursor-pointer group">
                      <span className="text-sm text-slate-300 group-hover:text-white transition-colors">{feature.label}</span>
                      <div className="relative">
                        <input 
                          type="checkbox" 
                          className="sr-only" 
                          checked={!!editPermissions[feature.id as keyof typeof editPermissions]}
                          onChange={(e) => setEditPermissions({ ...editPermissions, [feature.id]: e.target.checked })}
                        />
                        <div className={`block w-10 h-6 rounded-full transition-colors ${editPermissions[feature.id as keyof typeof editPermissions] ? 'bg-emerald-500' : 'bg-slate-700'}`}></div>
                        <div className={`absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${editPermissions[feature.id as keyof typeof editPermissions] ? 'translate-x-4' : ''}`}></div>
                      </div>
                    </label>

                    {/* Show Limit Input for Bots if enabled */}
                    {feature.id === 'whatsapp' && editPermissions.whatsapp && (
                      <div className="flex items-center gap-3 bg-slate-900/50 p-2 rounded-lg">
                        <span className="text-[10px] text-slate-400">الحد الأقصى للرسائل شهرياً</span>
                        <input 
                          type="number" 
                          value={editWhatsappLimit}
                          onChange={e => setEditWhatsappLimit(Number(e.target.value))}
                          className="flex-1 bg-slate-950 border border-white/[0.06] text-white rounded text-xs px-2 py-1 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    )}
                    {feature.id === 'telegram' && editPermissions.telegram && (
                      <div className="flex items-center gap-3 bg-slate-900/50 p-2 rounded-lg">
                        <span className="text-[10px] text-slate-400">الحد الأقصى للرسائل شهرياً</span>
                        <input 
                          type="number" 
                          value={editTelegramLimit}
                          onChange={e => setEditTelegramLimit(Number(e.target.value))}
                          className="flex-1 bg-slate-950 border border-white/[0.06] text-white rounded text-xs px-2 py-1 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-slate-400 text-xs mb-1.5">إعدادات قاعدة البيانات (Firebase Config)</label>
                <textarea 
                  value={editFirebaseConfig}
                  onChange={e => setEditFirebaseConfig(e.target.value)}
                  dir="ltr"
                  className="w-full bg-slate-950 border border-white/[0.06] text-emerald-400 font-mono text-xs rounded-xl px-3 py-2 h-32 focus:outline-none focus:border-cyan-500 text-left resize-none"
                  placeholder='{"apiKey": "...", "projectId": "..."}'
                />
                
                <div className="mt-3 flex flex-col items-start gap-2">
                  <p className="text-[10px] text-slate-500">يجب أن تكون بتنسيق JSON صحيح أو كود JS العادي.</p>
                  
                  {license?.isAutoTrial && (
                    <div className="w-full bg-indigo-500/10 border border-indigo-500/20 p-3 rounded-xl">
                      <p className="text-xs text-indigo-400 mb-2 font-medium">هذا الحساب يستخدم القاعدة التجريبية المشتركة.</p>
                      <button
                        type="button"
                        onClick={handleAssignAndMigrate}
                        disabled={migrationLoading}
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
                      >
                        {migrationLoading ? (
                          <>
                            <ArrowPathIcon className="w-4 h-4 animate-spin" />
                            {migrationStatus || "جاري المعالجة..."}
                          </>
                        ) : (
                          "تخصيص قاعدة من المخزون ونقل البيانات تلقائياً"
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex gap-3 border-t border-white/[0.06] pt-5">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-sm font-bold rounded-xl transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50 flex justify-center items-center gap-2"
            >
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : "حفظ التعديلات"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
