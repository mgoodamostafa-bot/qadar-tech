import { useState } from "react";
import { useApp } from "../context/AppContext";
import { PageHeader, Button, Input, Card, CardContent } from "../components/ui";
import { ClockIcon, LockClosedIcon, LockOpenIcon } from "@heroicons/react/24/outline";
import { showToast } from "../components/Toast";

export default function CashierShiftsPage() {
  const { state, openCashierShift, closeCashierShift } = useApp();
  const { cashierShifts, currentUser, settings } = state;

  const [startingCash, setStartingCash] = useState("");
  const [actualCash, setActualCash] = useState("");
  const [notes, setNotes] = useState("");

  const activeShift = cashierShifts.find(
    (s) => s.status === "open" && s.cashierId === currentUser?.id
  );

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startingCash || isNaN(Number(startingCash))) {
      showToast("error", "يرجى إدخال مبلغ صحيح للعهدة الافتتاحية");
      return;
    }

    if (!currentUser) return;

    await openCashierShift({
      cashierId: currentUser.id,
      cashierName: currentUser.name,
      startTime: new Date().toISOString(),
      startingCash: Number(startingCash),
      notes: notes || "",
    });

    setStartingCash("");
    setNotes("");
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShift) return;
    if (!actualCash || isNaN(Number(actualCash))) {
      showToast("error", "يرجى إدخال المبلغ الفعلي في الدرج");
      return;
    }

    if (confirm("هل أنت متأكد من إغلاق الشيفت الآن؟")) {
      await closeCashierShift(
        activeShift.id,
        Number(actualCash),
        notes,
        activeShift
      );
      setActualCash("");
      setNotes("");
    }
  };

  const myPastShifts = cashierShifts
    .filter((s) => s.cashierId === currentUser?.id && s.status === "closed")
    .sort(
      (a, b) =>
        new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
    );

  return (
    <div className="space-y-6">
      <PageHeader
        title="ورديات الكاشير"
        description="بدء وإغلاق الشيفت اليومي وحساب العهدة"
      />

      {activeShift ? (
        <div className="bg-slate-800 border border-emerald-500/30 p-8 rounded-3xl shadow-xl shadow-emerald-500/5">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 flex items-center justify-center rounded-2xl">
              <LockOpenIcon className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-white">الشيفت مفتوح حالياً</h2>
              <p className="text-slate-400 mt-1">
                بدأ في: {new Date(activeShift.startTime).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-700">
              <span className="text-slate-400 text-sm block mb-1">
                العهدة الافتتاحية
              </span>
              <span className="text-xl font-bold text-white">
                {activeShift.startingCash} {settings.currencySymbol}
              </span>
            </div>
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-700">
              <span className="text-slate-400 text-sm block mb-1">
                المبيعات النقدية (الدرج)
              </span>
              <span className="text-xl font-bold text-emerald-400">
                {activeShift.totalSalesCash} {settings.currencySymbol}
              </span>
            </div>
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-700">
              <span className="text-slate-400 text-sm block mb-1">
                المصروفات النقدية (الدرج)
              </span>
              <span className="text-xl font-bold text-rose-400">
                {activeShift.totalExpensesCash} {settings.currencySymbol}
              </span>
            </div>
          </div>

          <form onSubmit={handleCloseShift} className="space-y-6 bg-slate-900/50 p-6 rounded-3xl border border-slate-700">
            <h3 className="text-lg font-bold text-white">إغلاق الشيفت</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-slate-400 text-sm mb-2">
                  النقدية المتوقعة بالدرج
                </label>
                <input
                  type="text"
                  value={`${activeShift.expectedCash} ${settings.currencySymbol}`}
                  disabled
                  className="w-full bg-slate-800 border border-slate-600 rounded-xl px-4 py-3 text-white font-bold opacity-70 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-slate-400 text-sm mb-2">
                  النقدية الفعلية بالدرج (العد الفعلي)
                </label>
                <input
                  type="number"
                  value={actualCash}
                  onChange={(e) => setActualCash(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-slate-800 border border-slate-600 rounded-xl px-4 py-3 text-white font-bold focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 text-sm mb-2">ملاحظات (اختياري)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-slate-800 border border-slate-600 rounded-xl px-4 py-3 text-white h-24"
                placeholder="أسباب العجز أو الزيادة، أو أي ملاحظات أخرى..."
              />
            </div>

            <button
              type="submit"
              className="w-full bg-rose-500 text-white font-bold py-4 rounded-xl hover:bg-rose-600 transition shadow-lg shadow-rose-500/20 flex items-center justify-center gap-2"
            >
              <LockClosedIcon className="w-6 h-6" />
              <span>تقفيل الدرج وإنهاء الشيفت</span>
            </button>
          </form>
        </div>
      ) : (
        <div className="bg-slate-800 border border-slate-700 p-8 rounded-3xl shadow-xl max-w-lg mx-auto mt-12 text-center">
          <div className="w-20 h-20 bg-slate-900 text-slate-400 flex items-center justify-center rounded-3xl mx-auto mb-6 shadow-inner">
            <ClockIcon className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-black text-white mb-2">
            بدء وردية جديدة
          </h2>
          <p className="text-slate-400 mb-8">
            أنت لست في شيفت حالياً. قم بفتح شيفت جديد لتتمكن من تسجيل المبيعات
            واستلام العهدة.
          </p>

          <form onSubmit={handleOpenShift} className="space-y-4 text-right">
            <div>
              <label className="block text-slate-400 text-sm mb-2 font-bold">
                عهدة الدرج الافتتاحية (Cash in Drawer)
              </label>
              <input
                type="number"
                value={startingCash}
                onChange={(e) => setStartingCash(e.target.value)}
                placeholder="0"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-4 text-white font-black text-xl text-center focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                required
                min="0"
              />
            </div>
            <div>
              <label className="block text-slate-400 text-sm mb-2">
                ملاحظات البداية (اختياري)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-emerald-500 text-white font-bold py-4 rounded-xl hover:bg-emerald-600 transition shadow-lg shadow-emerald-500/20 text-lg mt-4"
            >
              بدء الشيفت
            </button>
          </form>
        </div>
      )}

      {myPastShifts.length > 0 && (
        <div className="mt-12">
          <h3 className="text-xl font-bold text-white mb-6">سجل وردياتك السابقة</h3>
          <div className="space-y-4">
            {myPastShifts.map((shift) => (
              <div
                key={shift.id}
                className="bg-slate-800 border border-slate-700 p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4"
              >
                <div>
                  <p className="text-white font-bold">
                    شيفت {new Date(shift.startTime).toLocaleDateString()}
                  </p>
                  <p className="text-slate-400 text-sm">
                    {new Date(shift.startTime).toLocaleTimeString()} -{" "}
                    {shift.endTime
                      ? new Date(shift.endTime).toLocaleTimeString()
                      : ""}
                  </p>
                </div>
                <div className="flex gap-6">
                  <div className="text-center">
                    <p className="text-slate-400 text-xs">المبيعات</p>
                    <p className="text-emerald-400 font-bold">
                      {shift.totalSalesCash}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-slate-400 text-xs">المتوقع</p>
                    <p className="text-white font-bold">{shift.expectedCash}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-slate-400 text-xs">الفعلي</p>
                    <p className="text-white font-bold">{shift.actualCash}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-slate-400 text-xs">الفرق</p>
                    <p
                      className={`font-bold ${
                        (shift.difference || 0) < 0
                          ? "text-rose-400"
                          : (shift.difference || 0) > 0
                          ? "text-amber-400"
                          : "text-emerald-400"
                      }`}
                      dir="ltr"
                    >
                      {shift.difference}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
