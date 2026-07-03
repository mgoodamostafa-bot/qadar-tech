import React, { useState, useEffect } from "react";
import { collection, query, orderBy, onSnapshot, addDoc, updateDoc, doc, deleteDoc } from "firebase/firestore";
import { centralDb } from "../../firebase";
import { MegaphoneIcon, PlusIcon, TrashIcon, EyeSlashIcon, EyeIcon } from "@heroicons/react/24/outline";

export default function AnnouncementsTab() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState("info");
  const [targetStore, setTargetStore] = useState("all");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const q = query(collection(centralDb, "announcements"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAnnouncements(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !message) return;

    setSubmitting(true);
    try {
      await addDoc(collection(centralDb, "announcements"), {
        title,
        message,
        type,
        target: targetStore.trim() || "all",
        active: true,
        createdAt: new Date().toISOString()
      });
      setTitle("");
      setMessage("");
      setType("info");
      setTargetStore("all");
    } catch (error: any) {
      alert("حدث خطأ أثناء إضافة الإعلان: " + error.message);
    }
    setSubmitting(false);
  };

  const toggleActive = async (id: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(centralDb, "announcements", id), { active: !currentStatus });
    } catch (error: any) {
      alert("حدث خطأ: " + error.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا الإعلان نهائياً؟")) return;
    try {
      await deleteDoc(doc(centralDb, "announcements", id));
    } catch (error: any) {
      alert("حدث خطأ: " + error.message);
    }
  };

  return (
    <div className="space-y-6 owner-stagger-fade">
      {/* Add Announcement Form */}
      <div className="bg-slate-900 border border-emerald-500/20 rounded-2xl shadow-lg p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-emerald-500/10 rounded-lg">
            <MegaphoneIcon className="w-6 h-6 text-emerald-400" />
          </div>
          <h2 className="text-xl font-black text-emerald-400">إضافة إعلان جديد</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">عنوان الإعلان</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-950 border border-white/[0.06] rounded-xl px-4 py-2 text-white focus:border-emerald-500 transition-colors"
                placeholder="مثال: تحديث جديد للنظام..."
              />
            </div>
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">نوع الإعلان</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full bg-slate-950 border border-white/[0.06] rounded-xl px-4 py-2 text-white focus:border-emerald-500 transition-colors"
              >
                <option value="info">معلومة عامة (أزرق)</option>
                <option value="success">نجاح / إضافة جديدة (أخضر)</option>
                <option value="warning">تنبيه / تحذير صيانة (أصفر)</option>
                <option value="offer">عرض خاص (بنفسجي)</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">المستلم</label>
              <input
                type="text"
                value={targetStore}
                onChange={(e) => setTargetStore(e.target.value)}
                className="w-full bg-slate-950 border border-white/[0.06] rounded-xl px-4 py-2 text-white focus:border-emerald-500 transition-colors font-mono text-sm"
                placeholder="all للجميع، أو مفتاح الترخيص"
              />
            </div>
          </div>
          <div>
            <label className="block text-slate-400 text-xs mb-1.5">نص الإعلان</label>
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full bg-slate-950 border border-white/[0.06] rounded-xl px-4 py-2 text-white focus:border-emerald-500 transition-colors"
              placeholder="اكتب تفاصيل الإعلان هنا..."
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-6 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl transition-colors disabled:opacity-50"
            >
              {submitting ? "جاري الإضافة..." : (
                <>
                  <PlusIcon className="w-5 h-5" />
                  <span>نشر الإعلان لجميع المتاجر</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Announcements List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-lg p-6">
        <h2 className="text-lg font-bold text-white mb-6">الإعلانات السابقة</h2>
        
        {loading ? (
          <div className="text-center py-10 text-emerald-500 animate-pulse">جاري التحميل...</div>
        ) : announcements.length === 0 ? (
          <div className="text-center py-10 bg-slate-800/50 rounded-xl border border-slate-700 border-dashed">
            <p className="text-slate-400">لا توجد إعلانات سابقة.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {announcements.map((ann) => (
              <div key={ann.id} className={`flex items-start justify-between p-4 rounded-xl border ${ann.active ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-950/50 border-slate-800/50 opacity-60'}`}>
                <div className="flex-1 pr-4">
                  <div className="flex items-center gap-3 mb-1">
                    <h3 className="font-bold text-white text-lg">{ann.title}</h3>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      ann.type === 'info' ? 'bg-blue-500/20 text-blue-400' :
                      ann.type === 'success' ? 'bg-emerald-500/20 text-emerald-400' :
                      ann.type === 'warning' ? 'bg-amber-500/20 text-amber-400' :
                      'bg-purple-500/20 text-purple-400'
                    }`}>
                      {ann.type === 'info' ? 'معلومة' : ann.type === 'success' ? 'تحديث' : ann.type === 'warning' ? 'تنبيه' : 'عرض خاص'}
                    </span>
                    {!ann.active && <span className="text-[10px] px-2 py-0.5 bg-rose-500/20 text-rose-400 rounded-full font-bold">مخفي</span>}
                    {ann.target && ann.target !== "all" && (
                      <span className="text-[10px] px-2 py-0.5 bg-indigo-500/20 text-indigo-400 rounded-full font-mono">لمتجر مخصص</span>
                    )}
                  </div>
                  <p className="text-sm text-slate-300">{ann.message}</p>
                  <div className="text-xs text-slate-500 mt-2 font-mono">{new Date(ann.createdAt).toLocaleString('ar-EG')}</div>
                </div>
                
                <div className="flex flex-col gap-2 shrink-0">
                  <button 
                    onClick={() => toggleActive(ann.id, ann.active)}
                    className={`p-2 rounded-lg transition-colors ${ann.active ? 'bg-slate-700 hover:bg-slate-600 text-slate-300' : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400'}`}
                    title={ann.active ? 'إخفاء الإعلان' : 'إظهار الإعلان'}
                  >
                    {ann.active ? <EyeSlashIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                  </button>
                  <button 
                    onClick={() => handleDelete(ann.id)}
                    className="p-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg transition-colors"
                    title="حذف نهائي"
                  >
                    <TrashIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
