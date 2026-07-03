import { useState } from "react";
import { useApp } from "../context/AppContext";
import { PageHeader, Button, Input, Card, CardContent } from "../components/ui";
import { PlusIcon, CalculatorIcon, ArrowPathIcon } from "@heroicons/react/24/outline";

export default function AccountingPage() {
  const { state, initializeAccounts, addJournalEntry } = useApp();
  const { accounts, journalEntries } = state;
  const [activeTab, setActiveTab] = useState<"accounts" | "journal">("accounts");

  const [debitAcc, setDebitAcc] = useState("");
  const [creditAcc, setCreditAcc] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const handleInit = async () => {
    if (confirm("هل أنت متأكد من تهيئة الدليل المحاسبي الافتراضي؟")) {
      await initializeAccounts();
    }
  };

  const handleAddManualEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!debitAcc || !creditAcc || !amount || !description) return;
    
    const debitAccount = accounts.find(a => a.id === debitAcc);
    const creditAccount = accounts.find(a => a.id === creditAcc);

    if (!debitAccount || !creditAccount) return;

    await addJournalEntry({
      date: new Date().toISOString(),
      description,
      referenceType: 'manual',
      createdBy: state.currentUser?.id || 'system',
      lines: [
        { accountId: debitAcc, accountName: debitAccount.name, debit: Number(amount), credit: 0 },
        { accountId: creditAcc, accountName: creditAccount.name, debit: 0, credit: Number(amount) },
      ]
    });

    setDebitAcc("");
    setCreditAcc("");
    setAmount("");
    setDescription("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="الحسابات العامة"
        description="الدليل المحاسبي والقيود اليومية"
      />

      {accounts.length === 0 && (
        <div className="bg-amber-500/10 border border-amber-500/20 text-amber-500 p-6 rounded-3xl flex flex-col items-center justify-center space-y-4">
          <p className="font-bold text-lg">لم يتم تهيئة الدليل المحاسبي بعد</p>
          <button
            onClick={handleInit}
            className="bg-amber-500 text-white px-6 py-3 rounded-2xl hover:bg-amber-600 transition-colors shadow-lg shadow-amber-500/20 flex items-center gap-2"
          >
            <ArrowPathIcon className="w-5 h-5" />
            <span>تهيئة الدليل الافتراضي</span>
          </button>
        </div>
      )}

      {accounts.length > 0 && (
        <>
          <div className="flex space-x-4 space-x-reverse mb-6">
            <button
              onClick={() => setActiveTab("accounts")}
              className={`px-6 py-2 rounded-full font-bold transition-all ${
                activeTab === "accounts"
                  ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20"
                  : "bg-slate-800 text-slate-400 hover:bg-slate-700"
              }`}
            >
              شجرة الحسابات
            </button>
            <button
              onClick={() => setActiveTab("journal")}
              className={`px-6 py-2 rounded-full font-bold transition-all ${
                activeTab === "journal"
                  ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/20"
                  : "bg-slate-800 text-slate-400 hover:bg-slate-700"
              }`}
            >
              القيود اليومية
            </button>
          </div>

          {activeTab === "accounts" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="bg-slate-800 border border-slate-700/50 p-6 rounded-3xl shadow-xl flex flex-col justify-between"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <span className="text-slate-400 text-sm font-mono block">
                        #{acc.code}
                      </span>
                      <h3 className="text-xl font-bold text-white mt-1">
                        {acc.name}
                      </h3>
                      <span className="inline-block mt-2 text-xs font-bold px-2 py-1 bg-slate-700 text-slate-300 rounded-lg">
                        {acc.type === "asset" && "أصل"}
                        {acc.type === "liability" && "خصم"}
                        {acc.type === "equity" && "حقوق ملكية"}
                        {acc.type === "revenue" && "إيراد"}
                        {acc.type === "expense" && "مصروف"}
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-slate-700/50 flex justify-between items-center">
                    <span className="text-slate-400">الرصيد:</span>
                    <span
                      className={`text-2xl font-black ${
                        acc.balance >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                      dir="ltr"
                    >
                      {acc.balance.toLocaleString()} {state.settings.currencySymbol}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "journal" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1">
                <form
                  onSubmit={handleAddManualEntry}
                  className="bg-slate-800 border border-slate-700/50 p-6 rounded-3xl shadow-xl space-y-4 sticky top-6"
                >
                  <h3 className="text-lg font-bold text-white mb-4">
                    تسجيل قيد يدوي
                  </h3>
                  <div>
                    <label className="block text-slate-400 text-sm mb-1">
                      حساب المدين (من)
                    </label>
                    <select
                      value={debitAcc}
                      onChange={(e) => setDebitAcc(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white"
                      required
                    >
                      <option value="">اختر حساب...</option>
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 text-sm mb-1">
                      حساب الدائن (إلى)
                    </label>
                    <select
                      value={creditAcc}
                      onChange={(e) => setCreditAcc(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white"
                      required
                    >
                      <option value="">اختر حساب...</option>
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 text-sm mb-1">
                      المبلغ
                    </label>
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white"
                      required
                      min="0.01"
                      step="0.01"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-sm mb-1">
                      البيان
                    </label>
                    <input
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-indigo-500 text-white font-bold py-3 rounded-xl hover:bg-indigo-600 transition flex items-center justify-center gap-2"
                  >
                    <PlusIcon className="w-5 h-5" />
                    <span>حفظ القيد</span>
                  </button>
                </form>
              </div>

              <div className="lg:col-span-2 space-y-4">
                {journalEntries.length === 0 ? (
                  <div className="bg-slate-800 border border-slate-700/50 p-12 rounded-3xl text-center">
                    <p className="text-slate-400">لا توجد قيود يومية مسجلة بعد.</p>
                  </div>
                ) : (
                  journalEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="bg-slate-800 border border-slate-700/50 p-6 rounded-3xl shadow-lg"
                    >
                      <div className="flex justify-between items-start border-b border-slate-700/50 pb-4 mb-4">
                        <div>
                          <h4 className="text-white font-bold">
                            {entry.description}
                          </h4>
                          <span className="text-slate-400 text-sm mt-1 block">
                            {new Date(entry.date).toLocaleString()}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-xs bg-slate-700 text-slate-300 px-2 py-1 rounded-lg">
                            قيد #{entry.id.slice(-6)}
                          </span>
                        </div>
                      </div>

                      <table className="w-full text-right text-sm">
                        <thead className="text-slate-400 bg-slate-900/50">
                          <tr>
                            <th className="py-2 px-4 rounded-r-lg">الحساب</th>
                            <th className="py-2 px-4">مدين</th>
                            <th className="py-2 px-4 rounded-l-lg">دائن</th>
                          </tr>
                        </thead>
                        <tbody>
                          {entry.lines.map((line, idx) => (
                            <tr key={idx} className="border-b border-slate-700/30 last:border-0">
                              <td className="py-3 px-4 text-white">
                                {line.accountName}
                              </td>
                              <td className="py-3 px-4 text-emerald-400 font-bold" dir="ltr">
                                {line.debit > 0 ? line.debit.toLocaleString() : "-"}
                              </td>
                              <td className="py-3 px-4 text-rose-400 font-bold" dir="ltr">
                                {line.credit > 0 ? line.credit.toLocaleString() : "-"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="border-t border-slate-700 font-bold bg-slate-900/30">
                          <tr>
                            <td className="py-3 px-4 text-slate-300">الإجمالي</td>
                            <td className="py-3 px-4 text-white" dir="ltr">
                              {entry.totalDebit.toLocaleString()}
                            </td>
                            <td className="py-3 px-4 text-white" dir="ltr">
                              {entry.totalCredit.toLocaleString()}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
