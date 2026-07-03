import React, { useState, useRef, useEffect } from "react";
import { XMarkIcon, PhotoIcon, SparklesIcon, CheckIcon, TrashIcon, ArrowPathIcon } from "@heroicons/react/24/outline";
import { extractInvoiceData } from "../services/aiScannerService";
import { useApp } from "../context/AppContext";

interface SmartInvoiceScannerModalProps {
  onClose: () => void;
  onImport: (items: any[]) => void;
}

export default function SmartInvoiceScannerModal({ onClose, onImport }: SmartInvoiceScannerModalProps) {
  const { state } = useApp();
  const apiKey = state.settings.geminiApiKey || "";
  
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState<"upload" | "processing" | "review">("upload");
  const [extractedItems, setExtractedItems] = useState<any[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!apiKey) {
      setError("لم يتم تكوين مفتاح API. يرجى إضافته من إعدادات الذكاء الاصطناعي.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      setImage(base64);
      processImage(base64);
    };
    reader.readAsDataURL(file);
  };

  const processImage = async (base64Str: string) => {
    setStep("processing");
    setError("");
    try {
      const items = await extractInvoiceData(base64Str, apiKey);
      
      // Auto-match with existing products if possible
      const matchedItems = items.map((item: any) => {
        const matchedProduct = state.products.find(
          (p) => p.name.includes(item.name) || item.name.includes(p.name)
        );
        return {
          id: Math.random().toString(36).substring(7),
          originalName: item.name,
          matchedProductId: matchedProduct ? matchedProduct.id : "NEW_PRODUCT",
          quantity: Number(item.quantity) || 1,
          price: Number(item.price) || 0,
        };
      });

      setExtractedItems(matchedItems);
      setStep("review");
    } catch (err: any) {
      setError(err.message || "فشل تحليل الفاتورة.");
      setStep("upload");
    }
  };

  const updateItem = (id: string, field: string, value: any) => {
    setExtractedItems(items => items.map(item => 
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  const removeItem = (id: string) => {
    setExtractedItems(items => items.filter(item => item.id !== id));
  };

  const handleConfirm = () => {
    // Filter out invalid items and pass them back
    const finalItems = extractedItems.filter(item => item.matchedProductId && item.quantity > 0);
    if (finalItems.length === 0) {
      setError("يرجى ربط منتج واحد على الأقل بالمخزن لتتمكن من الاستيراد.");
      return;
    }
    
    // Map to standard purchase format
    const purchaseItems = finalItems.map(item => {
      if (item.matchedProductId === 'NEW_PRODUCT') {
        return {
          productId: `NEW_${item.id}`,
          productName: item.originalName,
          quantity: item.quantity,
          purchasePrice: item.price,
          isNewProduct: true
        };
      } else {
        const product = state.products.find(p => p.id === item.matchedProductId);
        return {
          productId: product?.id,
          productName: product?.name,
          quantity: item.quantity,
          purchasePrice: item.price,
          isNewProduct: false
        };
      }
    });

    onImport(purchaseItems);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in" dir="rtl">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 md:p-6 border-b border-slate-800 bg-slate-800/30">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 rounded-xl">
              <SparklesIcon className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white">القارئ الذكي للفواتير (AI)</h2>
              <p className="text-sm text-slate-400 mt-1">استخراج تلقائي للأصناف والأسعار من صورة الفاتورة</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors">
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {error && (
            <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-sm">
              {error}
            </div>
          )}

          {step === "upload" && (
            <div 
              className="border-2 border-dashed border-slate-700 rounded-2xl p-12 flex flex-col items-center justify-center text-center cursor-pointer hover:border-emerald-500/50 hover:bg-slate-800/30 transition-all"
              onClick={() => fileInputRef.current?.click()}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*"
                onChange={handleImageUpload}
              />
              <PhotoIcon className="w-16 h-16 text-slate-500 mb-4" />
              <h3 className="text-lg font-bold text-white mb-2">اضغط هنا لرفع صورة الفاتورة</h3>
              <p className="text-sm text-slate-400">أو يمكنك التقاط صورة باستخدام كاميرا الجوال</p>
              
              {!apiKey && (
                <div className="mt-6 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-400 text-xs text-right w-full max-w-md">
                  <span className="font-bold">تنبيه:</span> لم تقم بتكوين مفتاح Gemini API. الميزة معطلة مؤقتاً.
                </div>
              )}
            </div>
          )}

          {step === "processing" && (
            <div className="py-20 flex flex-col items-center justify-center space-y-6">
              <div className="relative">
                <div className="w-20 h-20 border-4 border-slate-800 rounded-full"></div>
                <div className="w-20 h-20 border-4 border-emerald-500 rounded-full border-t-transparent animate-spin absolute top-0"></div>
                <SparklesIcon className="w-8 h-8 text-emerald-500 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-pulse" />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-bold text-emerald-400 mb-2">جاري قراءة الفاتورة بالذكاء الاصطناعي...</h3>
                <p className="text-sm text-slate-400">يتم الآن تحليل المنتجات، الكميات، والأسعار</p>
              </div>
            </div>
          )}

          {step === "review" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white">مراجعة البيانات المستخرجة ({extractedItems.length} صنف)</h3>
                <button 
                  onClick={() => setStep("upload")}
                  className="text-sm text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                >
                  <ArrowPathIcon className="w-4 h-4" /> إعادة رفع صورة أخرى
                </button>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-right">
                    <thead className="bg-slate-900 border-b border-slate-800 text-slate-400">
                      <tr>
                        <th className="p-4 font-medium">الاسم في الفاتورة</th>
                        <th className="p-4 font-medium">الربط بمنتج المخزن</th>
                        <th className="p-4 font-medium w-24">الكمية</th>
                        <th className="p-4 font-medium w-32">السعر للوحدة</th>
                        <th className="p-4 font-medium w-16">إجراء</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {extractedItems.map(item => (
                        <tr key={item.id} className="hover:bg-slate-800/30">
                          <td className="p-4">
                            <div className="font-bold text-slate-300">{item.originalName}</div>
                          </td>
                          <td className="p-4">
                            <select 
                              value={item.matchedProductId}
                              onChange={(e) => updateItem(item.id, 'matchedProductId', e.target.value)}
                              className={`w-full bg-slate-900 border ${item.matchedProductId ? 'border-emerald-500/50 text-emerald-400' : 'border-rose-500/50 text-rose-400'} rounded-lg px-3 py-2 text-sm focus:border-emerald-500`}
                            >
                              <option value="">-- يرجى اختيار منتج من المخزن --</option>
                              <option value="NEW_PRODUCT" className="text-emerald-400 font-bold">+ إضافة كمنتج جديد</option>
                              {state.products.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                              ))}
                            </select>
                          </td>
                          <td className="p-4">
                            <input 
                              type="number"
                              min="0"
                              step="any"
                              value={item.quantity}
                              onChange={(e) => updateItem(item.id, 'quantity', Number(e.target.value))}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:border-emerald-500"
                            />
                          </td>
                          <td className="p-4">
                            <input 
                              type="number"
                              min="0"
                              step="any"
                              value={item.price}
                              onChange={(e) => updateItem(item.id, 'price', Number(e.target.value))}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:border-emerald-500"
                            />
                          </td>
                          <td className="p-4">
                            <button 
                              onClick={() => removeItem(item.id)}
                              className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                            >
                              <TrashIcon className="w-5 h-5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 flex items-start gap-3">
                <CheckIcon className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-sm text-emerald-400/80">
                  <p className="font-bold text-emerald-400 mb-1">الخطوة الأخيرة</p>
                  <p>تأكد من ربط جميع الأصناف بمنتجات المخزن (القائمة المنسدلة الخضراء). سيتم تجاهل أي صنف غير مربوط عند الاستيراد.</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {step === "review" && (
          <div className="p-4 md:p-6 border-t border-slate-800 bg-slate-900 flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl font-bold text-slate-300 hover:bg-slate-800 transition-colors"
            >
              إلغاء
            </button>
            <button
              onClick={handleConfirm}
              className="px-6 py-2.5 rounded-xl font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2"
            >
              <CheckIcon className="w-5 h-5" />
              تأكيد واستيراد للفاتورة
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
