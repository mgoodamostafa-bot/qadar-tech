import React, { useState, useEffect } from "react";
import { collection, getDocs, addDoc, serverTimestamp, query, orderBy } from "firebase/firestore";
import { centralDb } from "../../firebase";
import { PlusIcon, ServerIcon, CheckCircleIcon, ClockIcon } from "@heroicons/react/24/outline";

interface DbPoolItem {
  id: string;
  config: any;
  status: "waiting" | "used";
  assignedTo?: string;
  assignedAt?: any;
  createdAt: any;
}

export default function DbPoolTab() {
  const [pools, setPools] = useState<DbPoolItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newConfig, setNewConfig] = useState("");
  const [addLoading, setAddLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchPools = async () => {
    setLoading(true);
    try {
      const q = query(collection(centralDb, "dbPool"), orderBy("createdAt", "desc"));
      const snapshot = await getDocs(q);
      const data: DbPoolItem[] = [];
      snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as DbPoolItem);
      });
      setPools(data);
    } catch (err) {
      console.error(err);
      setError("فشل جلب بيانات المخزون.");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPools();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    setError("");

    try {
      let parsedConfig;
      try {
        parsedConfig = JSON.parse(newConfig.trim());
      } catch (err) {
        const cleanJS = newConfig
          .replace(/const\s+\w+\s*=\s*/, "")
          .replace(/const\s+firebaseConfig\s*=\s*/, "")
          .replace(/let\s+firebaseConfig\s*=\s*/, "")
          .replace(/var\s+firebaseConfig\s*=\s*/, "")
          .replace(/;/g, "")
          .trim();
        const fn = new Function(`return ${cleanJS};`);
        parsedConfig = fn();
      }

      if (!parsedConfig || !parsedConfig.projectId || !parsedConfig.apiKey) {
        throw new Error("Missing projectId or apiKey");
      }

      await addDoc(collection(centralDb, "dbPool"), {
        config: parsedConfig,
        status: "waiting",
        createdAt: serverTimestamp(),
      });

      setNewConfig("");
      setShowAdd(false);
      fetchPools();
    } catch (err: any) {
      setError(err.message || "حدث خطأ أثناء الإضافة");
    }
    setAddLoading(false);
  };

  const waitingCount = pools.filter((p) => p.status === "waiting").length;
  const usedCount = pools.filter((p) => p.status === "used").length;

  return (
    <div className="space-y-6">
      {/* Header & Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-white/[0.06] p-5 rounded-2xl flex items-center gap-4">
          <div className="bg-cyan-500/10 p-3 rounded-xl text-cyan-400">
            <ServerIcon className="w-8 h-8" />
          </div>
          <div>
            <p className="text-slate-400 text-sm">إجمالي القواعد</p>
            <p className="text-2xl font-bold text-white">{pools.length}</p>
          </div>
        </div>
        <div className="bg-slate-900 border border-white/[0.06] p-5 rounded-2xl flex items-center gap-4 relative overflow-hidden">
          <div className="bg-emerald-500/10 p-3 rounded-xl text-emerald-400 z-10">
            <ClockIcon className="w-8 h-8" />
          </div>
          <div className="z-10">
            <p className="text-slate-400 text-sm">متاحة (في الانتظار)</p>
            <p className="text-2xl font-bold text-white">{waitingCount}</p>
          </div>
          {waitingCount < 3 && !loading && (
            <div className="absolute inset-0 border-2 border-rose-500/50 rounded-2xl animate-pulse"></div>
          )}
        </div>
        <div className="bg-slate-900 border border-white/[0.06] p-5 rounded-2xl flex items-center gap-4">
          <div className="bg-amber-500/10 p-3 rounded-xl text-amber-400">
            <CheckCircleIcon className="w-8 h-8" />
          </div>
          <div>
            <p className="text-slate-400 text-sm">مستخدمة (مخصصة)</p>
            <p className="text-2xl font-bold text-white">{usedCount}</p>
          </div>
        </div>
      </div>

      {waitingCount < 3 && !loading && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-xl text-sm flex items-center gap-2">
          <ClockIcon className="w-5 h-5" />
          <span>تنبيه: مخزون القواعد المتاحة منخفض جداً! يرجى إضافة مشاريع Firebase جديدة لتجنب توقف التخصيص التلقائي.</span>
        </div>
      )}

      {/* Add New Section */}
      <div className="bg-slate-900 border border-white/[0.06] rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/[0.06] flex justify-between items-center">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            مخزون القواعد (DB Pool)
          </h2>
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 rounded-xl text-sm font-bold transition-colors"
          >
            <PlusIcon className="w-4 h-4" />
            إضافة قاعدة جديدة
          </button>
        </div>

        {showAdd && (
          <form onSubmit={handleAdd} className="p-6 bg-slate-950/50 border-b border-white/[0.06]">
            {error && (
              <div className="bg-rose-500/10 text-rose-400 p-3 rounded-lg text-xs mb-4">
                {error}
              </div>
            )}
            <div className="mb-4">
              <label className="block text-slate-400 text-xs mb-1.5">إعدادات قاعدة البيانات (Firebase Config JSON)</label>
              <textarea
                value={newConfig}
                onChange={(e) => setNewConfig(e.target.value)}
                dir="ltr"
                required
                className="w-full bg-slate-950 border border-white/[0.06] text-emerald-400 font-mono text-xs rounded-xl px-4 py-3 h-32 focus:outline-none focus:border-cyan-500 text-left resize-none"
                placeholder={'{\n  apiKey: "...",\n  projectId: "...",\n  ...\n}'}
              />
              <p className="text-[10px] text-slate-500 mt-1">يمكنك لصق كود JS العادي من Firebase مباشرة هنا.</p>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 hover:text-white rounded-lg text-sm transition-colors"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={addLoading}
                className="px-6 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg text-sm transition-colors disabled:opacity-50"
              >
                {addLoading ? "جاري الإضافة..." : "حفظ في المخزون"}
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead>
              <tr className="bg-slate-950/50 text-slate-400 text-xs border-b border-white/[0.06]">
                <th className="p-4 font-medium">مُعرف المشروع (Project ID)</th>
                <th className="p-4 font-medium">الحالة</th>
                <th className="p-4 font-medium">مخصصة لـ</th>
                <th className="p-4 font-medium">تاريخ الإضافة</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-500">
                    جاري التحميل...
                  </td>
                </tr>
              ) : pools.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-500">
                    لا توجد أي قواعد بيانات في المخزون
                  </td>
                </tr>
              ) : (
                pools.map((p) => (
                  <tr key={p.id} className="border-b border-white/[0.02] hover:bg-slate-800/30 transition-colors text-white">
                    <td className="p-4 font-mono text-xs text-emerald-400" dir="ltr">{p.config?.projectId}</td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-1 rounded-full text-[10px] font-bold ${
                          p.status === "waiting"
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-amber-500/10 text-amber-400"
                        }`}
                      >
                        {p.status === "waiting" ? "متاحة" : "مستخدمة"}
                      </span>
                    </td>
                    <td className="p-4 text-slate-300">
                      {p.assignedTo ? p.assignedTo : "-"}
                    </td>
                    <td className="p-4 text-xs text-slate-400" dir="ltr">
                      {p.createdAt?.toDate ? p.createdAt.toDate().toLocaleDateString("en-GB") : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
