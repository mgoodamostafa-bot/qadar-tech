import React, { useState } from "react";
import { XMarkIcon, CurrencyDollarIcon, PaperAirplaneIcon } from "@heroicons/react/24/outline";
import { addDoc, collection } from "firebase/firestore";
import { centralDb } from "../firebase";

interface PaymentRequestModalProps {
  show: boolean;
  onClose: () => void;
  vodafoneCashNumber: string;
  licenseKey: string | null;
  storeName: string;
}

export default function PaymentRequestModal({ show, onClose, vodafoneCashNumber, licenseKey, storeName }: PaymentRequestModalProps) {
  const [plan, setPlan] = useState("");
  const [amount, setAmount] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [receiptImage, setReceiptImage] = useState<string | null>(null);
  const [receiptFileName, setReceiptFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  if (!show) return null;

  const handlePlanChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedPlan = e.target.value;
    setPlan(selectedPlan);
    if (selectedPlan === "monthly") setAmount("200");
    else if (selectedPlan === "yearly") setAmount("2000");
    else if (selectedPlan === "lifetime") setAmount("5000");
    else setAmount("");
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("حجم الصورة كبير جداً. أقصى حجم هو 5 ميجابايت.");
      return;
    }

    setReceiptFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }
        canvas.width = width;
        canvas.height = height;
        ctx?.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.6);
        setReceiptImage(dataUrl);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !senderPhone || !plan || !receiptImage) {
      alert("الرجاء إكمال جميع البيانات المطلوبة وإرفاق صورة الإيصال.");
      return;
    }

    setLoading(true);
    try {
      const generatedTxId = `TR-${Math.floor(100000 + Math.random() * 900000)}`;
      await addDoc(collection(centralDb, "paymentRequests"), {
        licenseKey: licenseKey || "unknown",
        storeName: storeName || "مجهول",
        amount: Number(amount),
        plan: plan,
        senderPhone: senderPhone.trim(),
        transactionId: generatedTxId,
        receiptImage: receiptImage,
        status: "pending",
        createdAt: new Date().toISOString(),
      });
      setSuccess(true);
    } catch (err: any) {
      alert("حدث خطأ أثناء إرسال الطلب: " + err.message);
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh] animate-fade-in-up">
        <div className="flex items-center justify-between p-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2 text-white">
            <CurrencyDollarIcon className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold">طلب تجديد / ترقية عبر فودافون كاش</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 transition-colors">
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {success ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-500/20">
              <PaperAirplaneIcon className="w-8 h-8 text-emerald-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">تم إرسال الطلب بنجاح!</h3>
            <p className="text-slate-400 text-sm mb-6">سيتم مراجعة طلبك وتفعيل الاشتراك في أقرب وقت. شكراً لثقتكم بنا.</p>
            <button
              onClick={onClose}
              className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-bold transition-colors"
            >
              إغلاق
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto overflow-x-hidden">
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-center">
              <p className="text-slate-300 text-sm mb-1">يرجى التحويل إلى الرقم التالي:</p>
              <p className="text-2xl font-black text-emerald-400 tracking-wider" dir="ltr">{vodafoneCashNumber || "غير متوفر"}</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-slate-400 text-xs mb-1.5">الباقة المطلوبة</label>
                <select
                  required
                  value={plan}
                  onChange={handlePlanChange}
                  className="w-full bg-slate-950 border border-white/[0.06] rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                >
                  <option value="" disabled>اختر الباقة...</option>
                  <option value="monthly">باقة شهرية (200 ج.م)</option>
                  <option value="yearly">باقة سنوية (2000 ج.م)</option>
                  <option value="lifetime">مدى الحياة (5000 ج.م)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 text-xs mb-1.5">المبلغ المحول (ج.م)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-slate-950 border border-white/[0.06] rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                  placeholder="مثال: 500"
                />
              </div>

              <div>
                <label className="block text-slate-400 text-xs mb-1.5">رقم الموبايل الذي تم التحويل منه</label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-white/[0.06] rounded-xl px-4 py-2.5 text-white text-left focus:outline-none focus:border-emerald-500 transition-colors"
                  placeholder="01xxxxxxxxx"
                />
              </div>

              <div>
                <label className="block text-slate-400 text-xs mb-1.5">صورة إيصال التحويل (مطلوبة)</label>
                <input
                  type="file"
                  accept="image/*"
                  required
                  onChange={handleImageChange}
                  className="w-full bg-slate-950 border border-white/[0.06] rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-emerald-500/10 file:text-emerald-400 hover:file:bg-emerald-500/20"
                />
                {receiptImage && (
                  <div className="mt-2 text-xs text-emerald-400 flex items-center gap-1">
                    <span>تم إرفاق الصورة: {receiptFileName}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 flex flex-col gap-3">
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={loading || !vodafoneCashNumber}
                  className="flex-1 py-2 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 flex justify-center items-center"
                >
                  {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : "تأكيد وإرسال الطلب"}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  const message = encodeURIComponent(`مرحباً، لدي مشكلة في دفع وتجديد الاشتراك الخاص بمتجري (${storeName}).`);
                  const finalLink = `https://wa.me/201026040854?text=${message}`;
                  window.open(finalLink, '_blank');
                }}
                className="w-full py-2 bg-slate-800/50 hover:bg-slate-800 text-slate-400 hover:text-white text-xs font-semibold rounded-xl transition-colors"
              >
                توجد مشكلة؟ تواصل معنا
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
