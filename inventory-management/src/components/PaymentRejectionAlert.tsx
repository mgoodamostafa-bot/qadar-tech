import React, { useEffect, useState } from "react";
import { collection, query, where, orderBy, limit, getDocs } from "firebase/firestore";
import { centralDb } from "../firebase";
import { ExclamationTriangleIcon, XMarkIcon } from "@heroicons/react/24/outline";

export default function PaymentRejectionAlert() {
  const [show, setShow] = useState(false);
  const [storeName, setStoreName] = useState("");

  useEffect(() => {
    const checkRejection = async () => {
      const licenseKey = localStorage.getItem("qedar-license-key");
      const config = localStorage.getItem("qedar-db-config");
      
      if (!licenseKey || !config) return;

      try {
        const parsed = JSON.parse(config);
        setStoreName(parsed.storeName || "متجرك");

        const q = query(
          collection(centralDb, "paymentRequests"),
          where("licenseKey", "==", licenseKey),
          where("status", "==", "rejected"),
          orderBy("createdAt", "desc"),
          limit(1)
        );

        const snap = await getDocs(q);
        if (!snap.empty) {
          // Check if we already dismissed this alert for this specific request
          const reqId = snap.docs[0].id;
          const dismissedId = sessionStorage.getItem("dismissed-rejection-id");
          if (dismissedId !== reqId) {
            setShow(true);
            sessionStorage.setItem("current-rejection-id", reqId);
          }
        }
      } catch (err) {
        console.error("Error checking payment rejection:", err);
      }
    };

    checkRejection();
  }, []);

  if (!show) return null;

  const handleDismiss = () => {
    setShow(false);
    const reqId = sessionStorage.getItem("current-rejection-id");
    if (reqId) {
      sessionStorage.setItem("dismissed-rejection-id", reqId);
    }
  };

  const handleContact = () => {
    const message = encodeURIComponent(`مرحباً، تم رفض طلب الدفع الخاص بي في نظام قيدار (${storeName}). برجاء المساعدة.`);
    const finalLink = `https://wa.me/201026040854?text=${message}`;
    window.open(finalLink, '_blank');
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 bg-rose-500/10 border border-rose-500/20 backdrop-blur-md rounded-2xl p-4 shadow-2xl z-[60] animate-fade-in-up">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-rose-500/20 rounded-lg shrink-0">
          <ExclamationTriangleIcon className="w-6 h-6 text-rose-400" />
        </div>
        <div className="flex-1">
          <h4 className="text-rose-400 font-bold mb-1">تم رفض طلب الدفع الأخير!</h4>
          <p className="text-slate-300 text-xs mb-3 leading-relaxed">
            عذراً، لم يتم قبول الإيصال أو حدثت مشكلة في تأكيد التحويل. يرجى التواصل معنا لحل المشكلة وتفعيل اشتراكك.
          </p>
          <div className="flex gap-2">
            <button 
              onClick={handleContact}
              className="flex-1 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold py-2 px-3 rounded-lg transition-colors"
            >
              تواصل معنا
            </button>
            <button 
              onClick={handleDismiss}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-lg transition-colors"
            >
              إخفاء
            </button>
          </div>
        </div>
        <button onClick={handleDismiss} className="text-slate-500 hover:text-slate-300 transition-colors">
          <XMarkIcon className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
