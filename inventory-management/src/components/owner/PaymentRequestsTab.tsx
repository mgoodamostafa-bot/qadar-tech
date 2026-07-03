import React, { useState, useEffect } from "react";
import { collection, query, orderBy, onSnapshot, doc, updateDoc, getDoc, deleteDoc, addDoc } from "firebase/firestore";
import { centralDb } from "../../firebase";
import { CheckCircleIcon, XCircleIcon, ClockIcon, TrashIcon } from "@heroicons/react/24/outline";

export default function PaymentRequestsTab() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(centralDb, "paymentRequests"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reqs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRequests(reqs);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleApprove = async (req: any) => {
    if (!confirm(`هل أنت متأكد من الموافقة على الدفع وتجديد ترخيص ${req.storeName}؟`)) return;

    try {
      // 1. Update the request status
      await updateDoc(doc(centralDb, "paymentRequests", req.id), { status: "approved" });

      // 2. Update the license
      const licenseRef = doc(centralDb, "licenses", req.licenseKey);
      const licenseSnap = await getDoc(licenseRef);
      
      if (licenseSnap.exists()) {
        const currentData = licenseSnap.data();
        
        // Calculate new expiry date (e.g. adding 1 year from now)
        const newExpiry = new Date();
        newExpiry.setFullYear(newExpiry.getFullYear() + 1);

        await updateDoc(licenseRef, {
          status: "active",
          expiryDate: newExpiry.toISOString(),
        });
        
        // إرسال إشعار للمتجر بنجاح العملية
        await addDoc(collection(centralDb, "announcements"), {
          title: "تم تفعيل الاشتراك بنجاح 🎉",
          message: `تم الموافقة على الدفع وتجديد ترخيص متجرك ${req.storeName} بنجاح. شكراً لثقتكم بنا!`,
          type: "success",
          target: req.licenseKey,
          active: true,
          createdAt: new Date().toISOString()
        });

        alert("تمت الموافقة وتجديد الترخيص بنجاح!");
      } else {
        alert("لم يتم العثور على الترخيص المطابق للطلب.");
      }
    } catch (err: any) {
      alert("حدث خطأ أثناء الموافقة: " + err.message);
    }
  };

  const handleReject = async (req: any) => {
    if (!confirm("هل أنت متأكد من رفض طلب الدفع؟")) return;
    try {
      await updateDoc(doc(centralDb, "paymentRequests", req.id), { status: "rejected" });
      
      // إرسال إشعار بفشل العملية
      await addDoc(collection(centralDb, "announcements"), {
        title: "فشل تأكيد عملية الدفع ❌",
        message: `عذراً، تعذر تأكيد عملية الدفع لمتجرك ${req.storeName}. يرجى مراجعة بيانات الدفع (الرقم أو الإيصال) والمحاولة مرة أخرى أو التواصل مع الدعم الفني.`,
        type: "warning",
        target: req.licenseKey,
        active: true,
        createdAt: new Date().toISOString()
      });
      
    } catch (err: any) {
      alert("حدث خطأ أثناء الرفض: " + err.message);
    }
  };

  const handleDelete = async (reqId: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا الطلب نهائياً؟ لا يمكن التراجع عن هذا الإجراء.")) return;
    try {
      await deleteDoc(doc(centralDb, "paymentRequests", reqId));
    } catch (err: any) {
      alert("حدث خطأ أثناء الحذف: " + err.message);
    }
  };

  if (loading) {
    return <div className="text-center py-10 text-emerald-500 animate-pulse font-bold">جاري تحميل الطلبات...</div>;
  }

  return (
    <div className="space-y-6 owner-stagger-fade">
      <div className="bg-slate-900 border border-emerald-500/20 rounded-2xl shadow-lg p-6">
        <h2 className="text-xl font-black text-emerald-400 mb-6">طلبات فودافون كاش المعلقة</h2>
        
        {requests.length === 0 ? (
          <div className="text-center py-10 bg-slate-800/50 rounded-xl border border-slate-700 border-dashed">
            <p className="text-slate-400">لا توجد طلبات دفع حالياً.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right text-slate-300">
              <thead className="text-xs text-emerald-400 uppercase bg-emerald-500/10 border-b border-emerald-500/20">
                <tr>
                  <th className="px-4 py-3 rounded-tr-xl">المتجر / الترخيص</th>
                  <th className="px-4 py-3">المبلغ (ج.م)</th>
                  <th className="px-4 py-3">رقم المحول</th>
                  <th className="px-4 py-3">رقم العملية</th>
                  <th className="px-4 py-3">الإيصال</th>
                  <th className="px-4 py-3">التاريخ</th>
                  <th className="px-4 py-3">الحالة</th>
                  <th className="px-4 py-3 rounded-tl-xl">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-4 py-4">
                      <div className="font-bold text-white">{req.storeName}</div>
                      <div className="text-xs text-slate-500 font-mono mt-1">{req.licenseKey}</div>
                    </td>
                    <td className="px-4 py-4 font-bold text-emerald-400">{req.amount}</td>
                    <td className="px-4 py-4 font-mono text-slate-400">{req.senderPhone}</td>
                    <td className="px-4 py-4 font-mono text-slate-400">{req.transactionId}</td>
                    <td className="px-4 py-4 text-center">
                      {req.receiptImage ? (
                        <button 
                          onClick={() => setPreviewImage(req.receiptImage)}
                          className="w-10 h-10 rounded-lg overflow-hidden border border-slate-700 hover:border-emerald-500 transition-colors cursor-zoom-in inline-block"
                        >
                          <img src={req.receiptImage} alt="Receipt" className="w-full h-full object-cover" />
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500">لا يوجد</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-400">
                      {new Date(req.createdAt).toLocaleString('ar-EG')}
                    </td>
                    <td className="px-4 py-4">
                      {req.status === 'pending' && <span className="inline-flex items-center gap-1 text-orange-400 bg-orange-400/10 px-2 py-1 rounded-full text-xs font-bold"><ClockIcon className="w-3 h-3" /> قيد المراجعة</span>}
                      {req.status === 'approved' && <span className="inline-flex items-center gap-1 text-emerald-400 bg-emerald-400/10 px-2 py-1 rounded-full text-xs font-bold"><CheckCircleIcon className="w-3 h-3" /> تم القبول</span>}
                      {req.status === 'rejected' && <span className="inline-flex items-center gap-1 text-rose-400 bg-rose-400/10 px-2 py-1 rounded-full text-xs font-bold"><XCircleIcon className="w-3 h-3" /> مرفوض</span>}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex gap-2">
                        {req.status === 'pending' && (
                          <>
                            <button onClick={() => handleApprove(req)} className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg transition-colors" title="قبول وتجديد">
                              <CheckCircleIcon className="w-5 h-5" />
                            </button>
                            <button onClick={() => handleReject(req)} className="p-1.5 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 rounded-lg transition-colors" title="رفض">
                              <XCircleIcon className="w-5 h-5" />
                            </button>
                          </>
                        )}
                        <button onClick={() => handleDelete(req.id)} className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg transition-colors" title="حذف نهائي">
                          <TrashIcon className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {previewImage && (
        <div className="fixed inset-0 bg-slate-950/90 z-50 flex items-center justify-center p-4" onClick={() => setPreviewImage(null)}>
          <div className="relative max-w-3xl w-full max-h-screen p-4 flex flex-col items-center justify-center">
            <button 
              onClick={() => setPreviewImage(null)}
              className="absolute top-0 right-0 p-2 bg-slate-800 text-white rounded-full hover:bg-slate-700 m-4 shadow-lg"
            >
              <XCircleIcon className="w-8 h-8" />
            </button>
            <img src={previewImage} alt="Receipt Preview" className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl border border-slate-800" />
          </div>
        </div>
      )}
    </div>
  );
}
