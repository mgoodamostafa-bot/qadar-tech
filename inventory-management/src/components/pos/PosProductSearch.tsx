import React, { useState, useEffect } from "react";
import { MagnifyingGlassIcon, PlusIcon, MicrophoneIcon } from "@heroicons/react/24/outline";
import { MicrophoneIcon as MicrophoneIconSolid } from "@heroicons/react/24/solid";
import { Product } from "../../data/types";
import { showToast } from "../Toast";

interface PosProductSearchProps {
  productSearch: string;
  setProductSearch: (val: string) => void;
  filteredProductOptions: Product[];
  handleProductSearchKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  selectedProduct: string;
  setSelectedProduct: (val: string) => void;
  addItemToSale: () => void;
  onInstantAdd: (p: Product) => void;
}

export function PosProductSearch({
  productSearch,
  setProductSearch,
  filteredProductOptions,
  handleProductSearchKeyDown,
  selectedProduct,
  setSelectedProduct,
  addItemToSale,
  onInstantAdd,
}: PosProductSearchProps) {
  const [isListening, setIsListening] = useState(false);

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast("error", "متصفحك لا يدعم التعرف الصوتي. يرجى استخدام Google Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'ar-SA';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
      showToast("success", "تحدث الآن...");
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript.toLowerCase();
      
      // 1. Find product by name
      const matchedProduct = filteredProductOptions.find(p => transcript.includes(p.name.toLowerCase()));
      
      if (matchedProduct) {
        onInstantAdd(matchedProduct);
        showToast("success", `تمت إضافة: ${matchedProduct.name}`);
      } else {
        showToast("error", `لم يتم العثور على منتج يطابق: ${transcript}`);
      }
    };

    recognition.onerror = (event: any) => {
      console.error(event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  return (
    <div className="qd-card p-5 space-y-4 border-t-4 border-cyan-500 relative overflow-hidden">
      {/* Background glow when listening */}
      {isListening && (
        <div className="absolute inset-0 bg-cyan-500/10 animate-pulse pointer-events-none"></div>
      )}
      
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-2">
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          إضافة منتجات للفاتورة
        </h2>
        <button
          type="button"
          onClick={startListening}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
            isListening 
              ? 'bg-red-100 text-red-600 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.5)]' 
              : 'bg-cyan-100 text-cyan-700 hover:bg-cyan-200'
          }`}
        >
          {isListening ? (
            <>
              <MicrophoneIconSolid className="w-4 h-4 animate-bounce" />
              جاري الاستماع...
            </>
          ) : (
            <>
              <MicrophoneIcon className="w-4 h-4" />
              تحدث للمساعد الصوتي
            </>
          )}
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="relative">
          <label className="block text-xs font-semibold text-slate-500 mb-1.5">البحث السريع (الاسم أو الباركود)</label>
          <div className="relative">
            <MagnifyingGlassIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="ابحث هنا واضغط Enter للإضافة السريعة..."
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              onKeyDown={handleProductSearchKeyDown}
              className="qd-input pl-4 pr-9 py-2"
            />
            {productSearch && (
              <button
                type="button"
                onClick={() => setProductSearch("")}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded text-2xs hover:bg-slate-300 transition-colors"
              >
                مسح
              </button>
            )}
          </div>
          
          {productSearch && (
            <div className="absolute right-0 left-0 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl max-h-60 overflow-y-auto mt-1 z-30 divide-y divide-slate-100 dark:divide-slate-700/50">
              {filteredProductOptions.length === 0 ? (
                <div className="p-3 text-slate-500 text-sm text-center">لا توجد منتجات مطابقة</div>
              ) : (
                filteredProductOptions.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onInstantAdd(p)}
                    className="w-full text-right px-4 py-3 hover:bg-cyan-50 dark:hover:bg-cyan-900/20 text-slate-700 dark:text-slate-200 text-sm flex justify-between items-center transition-colors"
                  >
                    <span className="font-medium">{p.name}</span>
                    <span className="text-xs font-bold text-cyan-700 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-900/30 px-2 py-0.5 rounded">
                      {p.retailPrice} ج.م (متاح: {p.quantity})
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1.5">أو تصفح واختر من القائمة</label>
          <div className="flex gap-2">
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="qd-select flex-1"
            >
              <option value="">اختر منتج يدوياً...</option>
              {filteredProductOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} - {p.retailPrice} ج.م (متاح: {p.quantity})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addItemToSale}
              className="qd-btn qd-btn--primary px-3"
            >
              <PlusIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
