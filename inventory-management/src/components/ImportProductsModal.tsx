import React, { useState, useRef } from "react";
import * as XLSX from "xlsx";
import { v4 as uuidv4 } from "uuid";
import { UIModal as Modal } from "./ui/Modal";
import { Button, Input } from "./ui";
import { DocumentArrowUpIcon, ExclamationTriangleIcon, CheckCircleIcon } from "@heroicons/react/24/outline";
import { Product } from "../data/types";
import { useApp } from "../context/AppContext";
import { showToast } from "./Toast";

interface ImportProductsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ImportProductsModal({ isOpen, onClose }: ImportProductsModalProps) {
  const { state, addBulkProducts } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<Omit<Product, "id" | "createdAt">[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      parseExcel(selectedFile);
    }
  };

  const generateBarcode = () => {
    return Math.floor(10000000 + Math.random() * 90000000).toString();
  };

  const parseExcel = (file: File) => {
    setIsParsing(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: "binary" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const json = XLSX.utils.sheet_to_json<any>(worksheet);

        const products: Omit<Product, "id" | "createdAt">[] = [];

        json.forEach((row, index) => {
          // محاولة استخراج الحقول بناءً على المسميات المتوقعة
          const name = row['اسم المنتج'] || row['الاسم'] || row['name'] || `منتج مستورد ${index + 1}`;
          const categoryName = row['القسم'] || row['التصنيف'] || row['category'] || 'غير مصنف';
          
          // البحث عن التصنيف أو استخدام غير مصنف
          const category = state.categories.find(c => c.name === categoryName)?.id || categoryName;

          const quantity = Number(row['الكمية'] || row['quantity'] || row['qty']) || 0;
          const wholesalePrice = Number(row['سعر الشراء'] || row['التكلفة'] || row['cost']) || 0;
          const retailPrice = Number(row['سعر البيع'] || row['السعر'] || row['price']) || 0;
          const reorderLevel = Number(row['حد الطلب'] || row['reorderLevel'] || row['minQuantity']) || 5;
          const barcode = row['الباركود'] || row['barcode'] ? String(row['الباركود'] || row['barcode']) : generateBarcode();

          products.push({
            name: String(name),
            category,
            quantity,
            wholesalePrice,
            retailPrice,
            reorderLevel,
            barcode,
            unit: 'قطعة',
          });
        });

        setParsedData(products);
      } catch (error) {
        console.error(error);
        showToast("error", "حدث خطأ أثناء قراءة الملف. تأكد من صيغة الملف.");
      } finally {
        setIsParsing(false);
      }
    };
    reader.onerror = () => {
      showToast("error", "فشل قراءة الملف.");
      setIsParsing(false);
    };
    reader.readAsBinaryString(file);
  };

  const handleImport = async () => {
    if (parsedData.length === 0) return;
    
    setIsImporting(true);
    try {
      await addBulkProducts(parsedData);
      showToast("success", `تم استيراد ${parsedData.length} منتج بنجاح`);
      handleClose();
    } catch (error) {
      console.error(error);
      showToast("error", "حدث خطأ أثناء حفظ المنتجات.");
    } finally {
      setIsImporting(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setParsedData([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="استيراد المنتجات من إكسيل"
      size="xl"
    >
      <div className="space-y-6">
        {/* منطقة رفع الملف */}
        {!file && (
          <div 
            className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-12 flex flex-col items-center justify-center text-center hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <DocumentArrowUpIcon className="w-12 h-12 text-slate-400 mb-4" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">
              اضغط لرفع ملف Excel أو CSV
            </h3>
            <p className="text-slate-500 text-sm max-w-md">
              يجب أن يحتوي الملف على الأعمدة: اسم المنتج، القسم، الكمية، سعر الشراء، سعر البيع، حد الطلب، الباركود.
            </p>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
              className="hidden"
            />
          </div>
        )}

        {/* حالة القراءة */}
        {isParsing && (
          <div className="py-12 flex flex-col items-center justify-center">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-slate-600 dark:text-slate-400">جاري معالجة الملف...</p>
          </div>
        )}

        {/* معاينة البيانات */}
        {parsedData.length > 0 && !isParsing && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-emerald-50 dark:bg-emerald-500/10 p-4 rounded-lg text-emerald-700 dark:text-emerald-400">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircleIcon className="w-6 h-6" />
                <span>تم قراءة {parsedData.length} منتج جاهز للاستيراد.</span>
              </div>
              <Button size="sm" variant="outline" onClick={() => {
                setFile(null);
                setParsedData([]);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}>
                تغيير الملف
              </Button>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
              <div className="overflow-x-auto max-h-[400px]">
                <table className="w-full text-sm text-right">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 sticky top-0 shadow-sm">
                    <tr>
                      <th className="px-4 py-3 font-medium">اسم المنتج</th>
                      <th className="px-4 py-3 font-medium">القسم</th>
                      <th className="px-4 py-3 font-medium">الكمية</th>
                      <th className="px-4 py-3 font-medium">سعر الشراء</th>
                      <th className="px-4 py-3 font-medium">سعر البيع</th>
                      <th className="px-4 py-3 font-medium">الباركود</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {parsedData.slice(0, 50).map((product, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-3 font-medium">{product.name}</td>
                        <td className="px-4 py-3 text-slate-500">{product.category}</td>
                        <td className="px-4 py-3">{product.quantity}</td>
                        <td className="px-4 py-3 text-rose-600">{product.wholesalePrice}</td>
                        <td className="px-4 py-3 text-emerald-600">{product.retailPrice}</td>
                        <td className="px-4 py-3 font-mono text-slate-500">{product.barcode}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {parsedData.length > 50 && (
                <div className="p-3 text-center text-xs text-slate-500 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  تم عرض أول 50 منتج فقط لمعاينة البيانات.
                </div>
              )}
            </div>
            
            {/* التنبيهات والأخطاء المحتملة */}
            <div className="bg-amber-50 dark:bg-amber-500/10 p-4 rounded-lg text-amber-700 dark:text-amber-400 text-sm flex gap-3">
              <ExclamationTriangleIcon className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-bold mb-1">ملاحظات هامة قبل الاستيراد:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>إذا كان الباركود مفقوداً في الملف، سيتم إنشاء باركود تلقائي.</li>
                  <li>إذا كان القسم غير موجود بالنظام، سيتم حفظه باسمه أو تحويله إلى "غير مصنف".</li>
                  <li>تأكد من أن الأسعار والكميات مكتوبة بشكل أرقام وليس نصوص.</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button variant="outline" onClick={handleClose} disabled={isImporting}>
            إلغاء
          </Button>
          <Button 
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
            onClick={handleImport}
            disabled={parsedData.length === 0 || isParsing || isImporting}
          >
            {isImporting ? "جاري الاستيراد..." : `تأكيد استيراد (${parsedData.length}) منتج`}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
