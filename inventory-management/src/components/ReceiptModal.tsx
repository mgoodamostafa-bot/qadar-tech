import { useState, useEffect, useRef } from "react";
import Modal from "./Modal";
import { 
  PrinterIcon, 
  ArrowDownTrayIcon, 
  ShareIcon, 
  SunIcon, 
  MoonIcon, 
  ShieldCheckIcon,
  ClockIcon,
  CreditCardIcon,
  QrCodeIcon
} from "@heroicons/react/24/outline";
import { Sale } from "../data/types";
import { useApp } from "../context/AppContext";
import { showToast } from "./Toast";
import QRCode from "qrcode";
import JsBarcode from "jsbarcode";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { printElementViaBluetooth } from "../utils/bluetoothPrinter";

// ZATCA Tag-Length-Value (TLV) Base64 encoder for Saudi tax compliance
function getZatcaQrValue(sellerName: string, vatNumber: string, timestamp: string, total: number, vat: number): string {
  if (!vatNumber) {
    return `Store: ${sellerName}\nTime: ${timestamp}\nTotal: ${total.toFixed(2)}`;
  }

  const encodeTLV = (tag: number, value: string): Uint8Array => {
    const encoder = new TextEncoder();
    const valBytes = encoder.encode(value);
    const tagLength = valBytes.length;
    const tlv = new Uint8Array(2 + tagLength);
    tlv[0] = tag;
    tlv[1] = tagLength;
    tlv.set(valBytes, 2);
    return tlv;
  };

  try {
    const tlv1 = encodeTLV(1, sellerName);
    const tlv2 = encodeTLV(2, vatNumber);
    const tlv3 = encodeTLV(3, timestamp);
    const tlv4 = encodeTLV(4, total.toFixed(2));
    const tlv5 = encodeTLV(5, vat.toFixed(2));

    const totalLength = tlv1.length + tlv2.length + tlv3.length + tlv4.length + tlv5.length;
    const combinedBytes = new Uint8Array(totalLength);
    let offset = 0;
    [tlv1, tlv2, tlv3, tlv4, tlv5].forEach(bytes => {
      combinedBytes.set(bytes, offset);
      offset += bytes.length;
    });

    let binary = '';
    const len = combinedBytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(combinedBytes[i]);
    }
    return window.btoa(binary);
  } catch (e) {
    console.error("ZATCA TLV encoding failed, falling back to standard text:", e);
    return `Store: ${sellerName}\nTime: ${timestamp}\nTotal: ${total.toFixed(2)}`;
  }
}

// Reusable SVG QR Code Renderer
function InvoiceQRCode({ value, size = 100 }: { value: string; size?: number }) {
  const [qrUrl, setQrUrl] = useState<string>("");

  useEffect(() => {
    if (value) {
      QRCode.toDataURL(value, {
        width: size,
        margin: 1,
        color: {
          dark: "#000000",
          light: "#ffffff"
        }
      })
      .then(url => setQrUrl(url))
      .catch(err => console.error("QR Code generation error:", err));
    }
  }, [value, size]);

  if (!qrUrl) {
    return <div className="animate-pulse bg-slate-100 rounded mx-auto" style={{ width: size, height: size }} />;
  }

  return (
    <img 
      src={qrUrl} 
      alt="ZATCA Compliance QR Code" 
      width={size} 
      height={size} 
      className="mx-auto object-contain print:grayscale" 
    />
  );
}

// Reusable Barcode Renderer using JsBarcode
function InvoiceBarcode({ value }: { value: string }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (svgRef.current && value) {
      try {
        JsBarcode(svgRef.current, value, {
          format: "CODE128",
          width: 1.2,
          height: 32,
          displayValue: false,
          margin: 0,
          background: "transparent",
          lineColor: "#000000"
        });
      } catch (err) {
        console.error("Barcode generation error:", err);
      }
    }
  }, [value]);

  return <svg ref={svgRef} className="mx-auto max-w-full" />;
}

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  sale: Sale | null;
}

export default function ReceiptModal({ isOpen, onClose, sale }: ReceiptModalProps) {
  const { state } = useApp();
  const [paperSize, setPaperSize] = useState<'58mm' | '80mm' | 'A4-Dense'>('80mm');
  const [previewTheme, setPreviewTheme] = useState<'light' | 'dark'>('light');
  const [denseMode, setDenseMode] = useState<'compact' | 'comfortable'>('compact');
  const [denseOrientation, setDenseOrientation] = useState<'portrait' | 'landscape'>('portrait');

  useEffect(() => {
    if (isOpen && state.settings.invoiceSize) {
      setPaperSize(state.settings.invoiceSize as any);
    }
  }, [isOpen, state.settings.invoiceSize]);

  if (!sale) return null;

  const accentColor = state.settings.receiptColor || "slate";
  const notes = state.settings.receiptNotes || "";
  const currencySymbol = state.settings.currencySymbol || "ج.م";
  const vatRate = state.settings.taxRate || 0;

  // Retrieve customer details
  const customer = sale.customerId ? state.customers.find(c => c.id === sale.customerId) : null;
  const showBalance = state.settings.showCustomerBalance !== false && sale.customerId;
  const prevBal = showBalance ? ((sale as any).previousBalance || 0) : 0;
  const grandTotal = sale.total + prevBal;
  const finalRemaining = grandTotal - sale.paid;

  // ZATCA QR Code Data
  const cleanStoreName = state.settings.storeName || "Qedar Tech ERP";
  const cleanVatNumber = state.settings.taxNumber || "";
  const isoTimestamp = sale.createdAt ? new Date(sale.createdAt).toISOString() : new Date().toISOString();
  const zatcaQrStr = getZatcaQrValue(cleanStoreName, cleanVatNumber, isoTimestamp, sale.total, sale.tax);

  // Digital Signature Hash Key
  const getInvoiceHash = (id: string) => {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      const char = id.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return `SIG-${Math.abs(hash).toString(16).toUpperCase()}`;
  };
  const digitalSignature = getInvoiceHash(sale.id);

  const printReceipt = () => {
    window.print();
  };

  const exportPDF = async () => {
    const element = document.getElementById("receipt-content");
    if (!element) return;
    
    showToast("info", "جاري تحضير ملف PDF...");
    const invoiceNum = sale.invoiceNumber || sale.id.slice(-6).toUpperCase();
    
    try {
      const originalMaxHeight = element.style.maxHeight;
      const originalOverflow = element.style.overflow;
      element.style.maxHeight = 'none';
      element.style.overflow = 'visible';

      // Reverting to html2canvas. To fix the RTL bug, we will refactor tables to CSS Grid/Flexbox
      const canvas = await html2canvas(element, { 
        scale: 2, 
        useCORS: true, 
        backgroundColor: '#ffffff'
      });
      
      element.style.maxHeight = originalMaxHeight;
      element.style.overflow = originalOverflow;

      const imgData = canvas.toDataURL('image/jpeg', 1.0);
      let pdf;
      
      if (paperSize === 'A4-Dense') {
        pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4'
        });
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
      } else {
        const pdfWidth = paperSize === '80mm' ? 80 : 58;
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        
        pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: [pdfWidth, pdfHeight]
        });
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
      }
      
      pdf.save(`فاتورة_مبيعات_${invoiceNum}.pdf`);
      showToast("success", "تم تنزيل الفاتورة بصيغة PDF بنجاح.");
    } catch (err) {
      console.error(err);
      showToast("error", "حدث خطأ أثناء التصدير.");
    }
  };

  const buildWhatsAppMessage = (): string => {
    const storeName = state.settings.storeName || "المتجر";
    const invoiceNum = sale.invoiceNumber || sale.id.slice(-6).toUpperCase();
    const dateStr = new Date(sale.createdAt).toLocaleString("ar-EG", { dateStyle: "long", timeStyle: "short" });

    let msg = `🧾 فاتورة من ${storeName}\n`;
    msg += `──────────────\n`;
    msg += `رقم الفاتورة: #${invoiceNum}\n`;
    msg += `التاريخ: ${dateStr}\n`;
    msg += `العميل: ${sale.customerName}\n`;
    msg += `──────────────\n`;
    msg += `المنتجات:\n`;

    sale.items.forEach((item, index) => {
      const itemTotal = (item.price * item.quantity) * (1 - item.discount / 100);
      msg += `🔹 ${item.productName} × ${item.quantity} = ${itemTotal.toLocaleString()} ${currencySymbol}`;
      if (item.discount > 0) msg += ` (خصم ${item.discount}%)`;
      msg += `\n`;
    });

    msg += `──────────────\n`;
    msg += `الإجمالي المستحق: ${sale.total.toLocaleString()} ${currencySymbol}\n`;
    msg += `المدفوع: ${sale.paid.toLocaleString()} ${currencySymbol}\n`;
    msg += `المتبقي: ${finalRemaining.toLocaleString()} ${currencySymbol}\n`;
    msg += `──────────────\n`;
    msg += `شكراً لتعاملكم معنا ❤️`;
    return msg;
  };

  const handleWhatsAppShare = () => {
    const message = buildWhatsAppMessage();
    const encodedMessage = encodeURIComponent(message);
    let phoneNumber = customer?.phone ? customer.phone.replace(/[\s\-()]/g, "") : "";
    if (phoneNumber && !phoneNumber.startsWith("+")) {
      phoneNumber = phoneNumber.replace(/^0/, "");
    } else if (phoneNumber) {
      phoneNumber = phoneNumber.replace(/^\+/, "");
    }

    const waUrl = phoneNumber
      ? `https://wa.me/${phoneNumber}?text=${encodedMessage}`
      : `https://wa.me/?text=${encodedMessage}`;

    window.open(waUrl, "_blank");
  };

  // Color theme definitions for accent tags
  const themeClasses = {
    slate: { primary: "#0f172a", text: "text-slate-800", bg: "bg-slate-900", border: "border-slate-300", accentBg: "bg-slate-50", textAccent: "text-slate-900" },
    blue: { primary: "#2563eb", text: "text-blue-800", bg: "bg-blue-600", border: "border-blue-200", accentBg: "bg-blue-50/50", textAccent: "text-blue-600" },
    emerald: { primary: "#059669", text: "text-emerald-800", bg: "bg-emerald-600", border: "border-emerald-200", accentBg: "bg-emerald-50/50", textAccent: "text-emerald-600" },
    cyan: { primary: "#0891b2", text: "text-cyan-800", bg: "bg-cyan-600", border: "border-cyan-200", accentBg: "bg-cyan-50/50", textAccent: "text-cyan-600" },
    purple: { primary: "#7c3aed", text: "text-purple-800", bg: "bg-purple-600", border: "border-purple-200", accentBg: "bg-purple-50/50", textAccent: "text-purple-600" }
  };
  const activeTheme = themeClasses[accentColor] || themeClasses.slate;

  // Print specific styles
  const isDenseLayout = paperSize === 'A4-Dense';
  const densePageWidth = isDenseLayout ? (denseOrientation === 'landscape' ? '297mm' : '210mm') : '210mm';

  const printStyles = `
    @media print {
      @page {
        margin: ${isDenseLayout ? '4mm' : '0'};
        size: ${isDenseLayout ? `A4 ${denseOrientation}` : paperSize === '80mm' ? '80mm auto' : '58mm auto'};
      }
      
      * {
        overflow: visible !important;
        max-height: none !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }

      html, body {
        margin: 0 !important;
        padding: 0 !important;
        width: ${isDenseLayout ? densePageWidth : paperSize === '80mm' ? '80mm' : '58mm'} !important;
        background: white !important;
        color: black !important;
      }
      
      body * { visibility: hidden !important; }
      
      #receipt-content, #receipt-content * { 
        visibility: visible !important; 
        color: black !important;
      }
      
      #receipt-content { 
        position: absolute !important;
        left: 0 !important;
        right: 0 !important;
        top: 0 !important;
        width: ${isDenseLayout ? '100%' : paperSize === '80mm' ? '80mm' : '58mm'} !important;
        padding: ${isDenseLayout ? '0' : '2mm'} !important;
        margin: 0 !important;
        background: white !important;
        font-size: ${isDenseLayout ? (denseMode === 'compact' ? '9px' : '10.5px') : paperSize === '80mm' ? '12px' : '10px'} !important;
        line-height: ${isDenseLayout ? '1.2' : '1.35'};
        border: none !important;
        box-shadow: none !important;
      }
      
      .print-hide { display: none !important; }
      
      div[role="dialog"], .modal-overlay, .modal-container, .fixed { 
        position: static !important;
        background: transparent !important; 
        box-shadow: none !important; 
        border: none !important; 
        padding: 0 !important; 
        margin: 0 !important;
        display: block !important;
      }
    }
  `;

  // ==================== LAYOUT 4: EGYPTIAN DENSE A4 INVOICE ====================
  const renderA4DenseLayout = () => {
    const getProductSKU = (productId: string) => {
      const product = state.products.find(p => p.id === productId);
      return product?.barcode || "---";
    };

    const isCompact = denseMode === 'compact';
    const paddingClass = isCompact ? "py-0.5 px-1 text-[9px]" : "py-1.5 px-2 text-[10.5px]";

    return (
      <div 
        className="w-full text-slate-900 bg-white font-sans flex flex-col justify-between" 
        style={{ 
          minHeight: (paperSize === 'A4-Dense' && denseOrientation === 'portrait') ? '270mm' : 'auto', 
          boxSizing: "border-box", 
          padding: "4px", 
          fontFamily: "'Cairo', sans-serif" 
        }}
      >
        <div className="flex-grow">
          {/* Minimal Egyptian Header */}
          <div className="flex justify-between items-center border-b border-slate-300 pb-2 mb-2">
            <div className="flex items-center gap-3">
              {state.settings.logo ? (
                <img
                  src={state.settings.logo}
                  alt="Logo"
                  className="h-10 w-auto object-contain print:grayscale"
                />
              ) : (
                <div 
                  className="w-8 h-8 rounded flex items-center justify-center font-black text-white text-base bg-slate-900 shadow-2xs"
                >
                  {state.settings.storeName.charAt(0)}
                </div>
              )}
              <div>
                <h2 className="text-sm font-black tracking-wide leading-tight text-slate-900">
                  {state.settings.storeName}
                </h2>
                <p className="text-[8px] text-slate-500 font-semibold leading-none mt-0.5">
                  {state.settings.storeAddress ? `📍 ${state.settings.storeAddress}` : ""} 
                  {state.settings.storePhone ? ` • 📞 ${state.settings.storePhone}` : ""}
                </p>
              </div>
            </div>

            <div className="text-center">
              <h1 className="text-base font-black tracking-wide leading-none text-slate-900">
                فاتورة مبيعات
              </h1>
            </div>
          </div>

          {/* Grid metadata table for maximum density */}
          <table className="w-full text-right border-collapse text-[9.5px] font-semibold mb-2 border border-slate-300">
            <tbody>
              <tr className="border-b border-slate-300 bg-slate-50/50">
                <td className="p-1 w-1/4 border-l border-slate-300"><strong>رقم الفاتورة:</strong> <span dir="ltr" className="font-mono">#{sale.invoiceNumber || sale.id.slice(-6).toUpperCase()}</span></td>
                <td className="p-1 w-1/4 border-l border-slate-300"><strong>التاريخ والوقت:</strong> <span dir="ltr" className="font-mono">{new Date(sale.createdAt).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" })}</span></td>
                <td className="p-1 w-1/4 border-l border-slate-300"><strong>المخزن/الفرع:</strong> {(state.settings as any).defaultWarehouse || "المخزن الرئيسي"}</td>
                <td className="p-1 w-1/4"><strong>المندوب المسؤول:</strong> {sale.representativeName || "بدون مندوب"}</td>
              </tr>
              <tr>
                <td className="p-1 border-l border-slate-300" colSpan={2}><strong>اسم العميل:</strong> {sale.customerName}</td>
                <td className="p-1 border-l border-slate-300"><strong>الرقم الضريبي للمتجر:</strong> <span dir="ltr" className="font-mono">{state.settings.taxNumber || "---"}</span></td>
                <td className="p-1"><strong>هاتف العميل:</strong> <span dir="ltr" className="font-mono">{customer?.phone || "---"}</span></td>
              </tr>
            </tbody>
          </table>

          {/* Product table occupying 85-90% of page */}
          <div className="overflow-hidden border border-slate-300 rounded-sm">
            <table className="w-full text-right border-collapse" dir="ltr">
              <thead>
                <tr className="text-[9.5px] font-bold text-slate-900 border-b border-slate-350 bg-slate-100">
                  <th className={`${paddingClass} text-left w-20`}>الإجمالي</th>
                  {vatRate > 0 && <th className={`${paddingClass} text-left w-14 border-r border-slate-300`}>الضريبة</th>}
                  <th className={`${paddingClass} text-left w-12 border-r border-slate-300`}>الخصم</th>
                  <th className={`${paddingClass} text-left w-16 border-r border-slate-300`}>السعر</th>
                  <th className={`${paddingClass} text-center w-12 border-r border-slate-300`}>الكمية</th>
                  <th className={`${paddingClass} text-center w-12 border-r border-slate-300`}>الوحدة</th>
                  <th className={`${paddingClass} border-r border-slate-300 text-right`}>اسم الصنف</th>
                  <th className={`${paddingClass} w-24 text-center border-r border-slate-300`}>الباركود</th>
                  <th className={`${paddingClass} text-center w-6 border-r border-slate-300`}>#</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {sale.items.map((item, idx) => {
                  const itemSubtotal = (item.price * item.quantity) * (1 - item.discount / 100);
                  const itemTax = itemSubtotal * (vatRate / 100);
                  const itemTotal = itemSubtotal + itemTax;
                  const sku = getProductSKU(item.productId);
                  const selectedUnit = (item as any).selectedUnit || "قطعة";
                  
                  return (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className={`${paddingClass} text-left font-mono font-bold text-slate-950`} dir="ltr">
                        {itemTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      {vatRate > 0 && (
                        <td className={`${paddingClass} text-left font-mono text-slate-500 border-r border-slate-200`} dir="ltr">
                          {itemTax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      )}
                      <td className={`${paddingClass} text-left font-mono text-rose-600 border-r border-slate-200`} dir="ltr">
                        {item.discount > 0 ? `${item.discount}%` : '0%'}
                      </td>
                      <td className={`${paddingClass} text-left font-mono border-r border-slate-200`} dir="ltr">
                        {item.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className={`${paddingClass} text-center font-bold text-slate-950 font-mono border-r border-slate-200`}>{item.quantity}</td>
                      <td className={`${paddingClass} text-center text-slate-500 border-r border-slate-200`}>{selectedUnit}</td>
                      <td className={`${paddingClass} font-bold text-slate-900 border-r border-slate-200 text-right`}>{item.productName}</td>
                      <td className={`${paddingClass} text-center font-mono text-slate-600 break-all border-r border-slate-200`}>{sku}</td>
                      <td className={`${paddingClass} text-center text-slate-400 font-mono border-r border-slate-200`}>{idx + 1}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Summary Section */}
          <div className="flex justify-between items-start mt-2 pt-2 border-t border-slate-300">
            {/* Left side: Invoice details and payment method */}
            <div className="text-[9.5px] text-slate-500 font-bold space-y-1">
              <div className="flex gap-2">
                <span className="text-slate-600">طريقة الدفع:</span>
                <span className="text-slate-900">{sale.paymentMethod === 'cash' ? 'نقداً' :
                 sale.paymentMethod === 'card' ? 'شبكة' :
                 sale.paymentMethod === 'transfer' ? 'تحويل بنكي' : 'متعدد'}</span>
              </div>
              {sale.notes && (
                <div className="max-w-xs mt-1 text-right">
                  <span className="text-slate-600 block">ملاحظات:</span>
                  <span className="text-slate-800 font-normal leading-tight block">{sale.notes}</span>
                </div>
              )}
            </div>
            
            {/* Right side: Compact Totals table */}
            <div className="w-64 border border-slate-300 rounded overflow-hidden divide-y divide-slate-200 text-[9.5px]">
              <div className="flex justify-between py-0.5 px-2 bg-slate-50/50">
                <span>الإجمالي قبل الخصم:</span>
                <span className="font-mono" dir="ltr">{sale.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              {sale.discount > 0 && (
                <div className="flex justify-between py-0.5 px-2 text-rose-700 bg-rose-50/20">
                  <span>الخصم الإجمالي:</span>
                  <span className="font-mono font-bold" dir="ltr">-{sale.discount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              )}
              {sale.tax > 0 && (
                <div className="flex justify-between py-0.5 px-2 text-slate-600">
                  <span>الضريبة ({vatRate}%):</span>
                  <span className="font-mono" dir="ltr">{sale.tax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              )}
              <div className="flex justify-between py-1 px-2 bg-slate-900 text-white font-bold">
                <span>الصافي النهائي ({currencySymbol}):</span>
                <span className="font-mono" dir="ltr">{grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Minimal Footer */}
        <div className="mt-4 border-t border-slate-200 pt-2 flex justify-between items-center text-[9px] text-slate-500 font-bold">
          <span>شكراً لتعاملكم معنا</span>
          <span>توقيع العميل: _____________________</span>
          <span>توقيع المستلم: _____________________</span>
        </div>
      </div>
    );
  };

  // ==================== LAYOUT 1: 58MM THERMAL RECEIPT (NEW DESIGN) ====================
  const render56mmLayout = () => {
    const totalQty = sale.items.reduce((sum, item) => sum + item.quantity, 0);

    return (
      <div className="w-full text-black bg-white select-none p-0.5 font-sans leading-tight" style={{ fontFamily: "Arial, sans-serif" }}>
        {/* Header Store Name */}
        <div className="text-center mb-1">
          <h2 className="text-sm font-bold">{cleanStoreName}</h2>
          <h3 className="text-[10px] font-bold">{state.settings.storeAddress || "للمواد الغذائية"}</h3>
          {state.settings.storePhone && <p className="text-[10px] font-bold mt-0.5" dir="ltr">{state.settings.storePhone}</p>}
          <div className="flex justify-center mt-1">
            <span className="border border-black px-2 py-0.5 text-[10px] font-bold">بيان أسعار</span>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 text-[9px] font-bold mt-2 mb-1 gap-x-1 gap-y-0.5 text-right">
          <div>العميل : {sale.customerName}</div>
          <div>الوقت: {new Date(sale.createdAt).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}</div>
          <div>الهاتف: {customer?.phone || "---"}</div>
          <div>الكود: {sale.invoiceNumber || sale.id.slice(-4).toUpperCase()}</div>
          <div>العنوان: {customer?.address || "---"}</div>
          <div>التاريخ: {new Date(sale.createdAt).toLocaleDateString("ar-EG")}</div>
        </div>

        {/* Products Table */}
        <div className="w-full flex flex-col border border-black mb-2 text-[9px] font-bold" dir="ltr">
          {/* Header */}
          <div className="flex border-b border-black bg-gray-100">
            <div className="w-[25%] border-r border-black p-0.5 flex items-center justify-center overflow-hidden">إجمالي</div>
            <div className="w-[15%] border-r border-black p-0.5 flex items-center justify-center overflow-hidden">سعر</div>
            <div className="w-[12%] border-r border-black p-0.5 flex items-center justify-center overflow-hidden">كمية</div>
            <div className="w-[38%] border-r border-black p-0.5 flex items-center justify-end pr-1 overflow-hidden">صنف</div>
            <div className="w-[10%] p-0.5 flex items-center justify-center overflow-hidden">م</div>
          </div>
          {/* Body */}
          {sale.items.map((item, idx) => {
            const itemTotal = (item.price * item.quantity) * (1 - item.discount / 100);
            return (
              <div key={idx} className="flex border-b border-black last:border-b-0">
                <div className="w-[25%] border-r border-black p-0.5 flex items-center justify-center overflow-hidden leading-none break-all">{itemTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                <div className="w-[15%] border-r border-black p-0.5 flex items-center justify-center overflow-hidden leading-none break-all">{item.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                <div className="w-[12%] border-r border-black p-0.5 flex items-center justify-center overflow-hidden leading-none break-all">{item.quantity}</div>
                <div className="w-[38%] border-r border-black p-0.5 flex items-center justify-end pr-1 text-right break-words leading-tight">{item.productName}</div>
                <div className="w-[10%] p-0.5 flex items-center justify-center overflow-hidden leading-none">{idx + 1}</div>
              </div>
            );
          })}
          {/* Footer */}
          <div className="flex border-t border-black">
            <div className="w-[25%] border-r border-black p-0.5 flex items-center justify-center text-[10px]">{sale.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <div className="w-[15%] border-r border-black p-0.5 flex items-center justify-center"></div>
            <div className="w-[12%] border-r border-black p-0.5 flex items-center justify-center text-[10px]">{totalQty}</div>
            <div className="w-[48%] p-0.5 flex items-center justify-center text-[10px]">الاجمالي</div>
          </div>
        </div>

        {/* Totals Summary Table */}
        <div className="flex justify-center mb-2" dir="ltr">
          <div className="w-[85%] flex flex-col border border-black text-[9px] font-bold">
            <div className="flex border-b border-black">
              <div className="w-1/2 border-r border-black p-0.5 flex items-center justify-center">{prevBal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              <div className="w-1/2 p-0.5 flex items-center justify-end pr-2">الرصيد السابق</div>
            </div>
            <div className="flex border-b border-black">
              <div className="w-1/2 border-r border-black p-0.5 flex items-center justify-center">{sale.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              <div className="w-1/2 p-0.5 flex items-center justify-end pr-2">قيمة الفاتورة</div>
            </div>
            <div className="flex">
              <div className="w-1/2 border-r border-black p-0.5 flex items-center justify-center text-[10px]">{grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              <div className="w-1/2 p-0.5 flex items-center justify-end pr-2 text-[10px]">المطلوب</div>
            </div>
          </div>
        </div>

        {/* Footer Notes */}
        <div className="text-center text-[9px] font-bold space-y-1 mt-2">
          <p>المدير العام</p>
          <p>الاستبدال او المرتجع خلال 14 يوم من تاريخ الفاتورة</p>
          <p>{state.settings.receiptFooter || "حلويات وشيبسيات وكراتيهات وعصائر"}</p>
        </div>
      </div>
    );
  };

  // ==================== LAYOUT 2: 80MM PREMIUM POS RECEIPT (NEW DESIGN) ====================
  const render80mmLayout = () => {
    const totalQty = sale.items.reduce((sum, item) => sum + item.quantity, 0);

    return (
      <div className="w-full text-black bg-white select-none p-1.5 font-sans leading-tight" style={{ fontFamily: "Arial, sans-serif" }}>
        {/* Header Store Name */}
        <div className="text-center mb-2">
          <h2 className="text-lg font-bold">{cleanStoreName}</h2>
          <h3 className="text-sm font-bold">{state.settings.storeAddress || "للمواد الغذائية"}</h3>
          {state.settings.storePhone && <p className="text-sm font-bold mt-1" dir="ltr">{state.settings.storePhone}</p>}
          <div className="flex justify-center mt-2">
            <span className="border border-black px-4 py-1 text-xs font-bold">بيان أسعار</span>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 text-xs font-bold mt-3 mb-2 gap-x-2 gap-y-1 text-right px-1">
          <div>العميل : {sale.customerName}</div>
          <div>الوقت: {new Date(sale.createdAt).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}</div>
          <div>الهاتف: {customer?.phone || "---"}</div>
          <div>الكود: {sale.invoiceNumber || sale.id.slice(-4).toUpperCase()}</div>
          <div>العنوان: {customer?.address || "---"}</div>
          <div>التاريخ: {new Date(sale.createdAt).toLocaleDateString("ar-EG")}</div>
        </div>

        {/* Products Table */}
        <div className="w-full flex flex-col border border-black mb-3 text-xs font-bold" dir="ltr">
          {/* Header */}
          <div className="flex border-b border-black bg-gray-100">
            <div className="w-[22%] border-r border-black p-1 flex items-center justify-center overflow-hidden">إجمالي</div>
            <div className="w-[15%] border-r border-black p-1 flex items-center justify-center overflow-hidden">سعر</div>
            <div className="w-[15%] border-r border-black p-1 flex items-center justify-center overflow-hidden">كمية</div>
            <div className="w-[40%] border-r border-black p-1 flex items-center justify-end pr-2 overflow-hidden">صنف</div>
            <div className="w-[8%] p-1 flex items-center justify-center overflow-hidden">م</div>
          </div>
          {/* Body */}
          {sale.items.map((item, idx) => {
            const itemTotal = (item.price * item.quantity) * (1 - item.discount / 100);
            return (
              <div key={idx} className="flex border-b border-black last:border-b-0">
                <div className="w-[22%] border-r border-black p-1 flex items-center justify-center overflow-hidden leading-none break-all">{itemTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                <div className="w-[15%] border-r border-black p-1 flex items-center justify-center overflow-hidden leading-none break-all">{item.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                <div className="w-[15%] border-r border-black p-1 flex items-center justify-center overflow-hidden leading-none break-all">{item.quantity}</div>
                <div className="w-[40%] border-r border-black p-1 flex items-center justify-end pr-2 text-right break-words leading-tight">{item.productName}</div>
                <div className="w-[8%] p-1 flex items-center justify-center overflow-hidden leading-none">{idx + 1}</div>
              </div>
            );
          })}
          {/* Footer */}
          <div className="flex border-t border-black">
            <div className="w-[22%] border-r border-black p-1 flex items-center justify-center text-base">{sale.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <div className="w-[15%] border-r border-black p-1 flex items-center justify-center"></div>
            <div className="w-[15%] border-r border-black p-1 flex items-center justify-center text-base">{totalQty}</div>
            <div className="w-[48%] p-1 flex items-center justify-center text-base">الاجمالي</div>
          </div>
        </div>

        {/* Totals Summary Table */}
        <div className="flex justify-center mb-3 mt-4" dir="ltr">
          <div className="w-[75%] flex flex-col border border-black text-sm font-bold">
            <div className="flex border-b border-black">
              <div className="w-1/2 border-r border-black p-1 flex items-center justify-center">{prevBal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              <div className="w-1/2 p-1 flex items-center justify-end pr-2">الرصيد السابق</div>
            </div>
            <div className="flex border-b border-black">
              <div className="w-1/2 border-r border-black p-1 flex items-center justify-center">{sale.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              <div className="w-1/2 p-1 flex items-center justify-end pr-2">قيمة الفاتورة</div>
            </div>
            <div className="flex">
              <div className="w-1/2 border-r border-black p-1 flex items-center justify-center text-base">{grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              <div className="w-1/2 p-1 flex items-center justify-end pr-2 text-base">المطلوب</div>
            </div>
          </div>
        </div>

        {/* Footer Notes */}
        <div className="text-center text-xs font-bold space-y-1.5 mt-4">
          <p>المدير العام</p>
          <p>الاستبدال او المرتجع خلال 21 يوم من تاريخ الفاتورة</p>
          <p>{state.settings.receiptFooter || "حلويات وشيبسيات وكراتيهات وعصائر"}</p>
        </div>
      </div>
    );
  };

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose} 
      title="معاينة وتصميم فاتورة البيع المتقدمة" 
      size={paperSize === 'A4-Dense' ? '2xl' : 'md'}
    >
      <style>{printStyles}</style>

      {/* Control Panel (Switch Mode & Dark/Light Toggle) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between p-3.5 bg-slate-50 rounded-xl mb-6 border border-slate-200 gap-4 print-hide">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-slate-700">تصميم الفاتورة:</span>
          <div className="flex gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs">
            <button
              onClick={() => setPaperSize('58mm')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                paperSize === '58mm' ? 'bg-slate-900 text-white shadow-xs' : 'bg-transparent text-slate-600 hover:bg-slate-50'
              }`}
            >
              58mm
            </button>
            <button
              onClick={() => setPaperSize('80mm')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                paperSize === '80mm' ? 'bg-slate-900 text-white shadow-xs' : 'bg-transparent text-slate-600 hover:bg-slate-50'
              }`}
            >
              80mm
            </button>

            <button
              onClick={() => setPaperSize('A4-Dense')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                paperSize === 'A4-Dense' ? 'bg-slate-900 text-white shadow-xs' : 'bg-transparent text-slate-600 hover:bg-slate-50'
              }`}
            >
              A4 مكثف (مخازن)
            </button>
          </div>
        </div>

        {/* Dark/Light mode preview background wrapper */}
        <div className="flex items-center justify-between sm:justify-end gap-3">
          <span className="text-xs font-bold text-slate-700">مظهر المعاينة:</span>
          <button
            onClick={() => setPreviewTheme(previewTheme === 'light' ? 'dark' : 'light')}
            className="p-2 bg-white rounded-lg border border-slate-200 shadow-2xs text-slate-700 hover:bg-slate-50 transition-all flex items-center gap-1.5"
            title="تغيير ثيم لوحة المعاينة"
          >
            {previewTheme === 'light' ? (
              <>
                <MoonIcon className="w-4 h-4 text-slate-500" />
                <span className="text-2xs font-bold">معاينة مظلمة</span>
              </>
            ) : (
              <>
                <SunIcon className="w-4 h-4 text-amber-500" />
                <span className="text-2xs font-bold">معاينة مضيئة</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Extra settings for dense layout */}
      {paperSize === 'A4-Dense' && (
        <div className="flex flex-wrap items-center gap-6 p-3 bg-slate-50 rounded-xl mb-4 border border-slate-200 print-hide text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-700">اتجاه الطباعة / Orientation:</span>
            <div className="flex gap-1 bg-white p-0.5 rounded border border-slate-200 shadow-3xs">
              <button
                onClick={() => setDenseOrientation('portrait')}
                className={`px-2.5 py-1 rounded text-2xs font-bold transition-all ${
                  denseOrientation === 'portrait' ? 'bg-slate-900 text-white shadow-xs' : 'bg-transparent text-slate-600 hover:bg-slate-50'
                }`}
              >
                طولي (Portrait)
              </button>
              <button
                onClick={() => setDenseOrientation('landscape')}
                className={`px-2.5 py-1 rounded text-2xs font-bold transition-all ${
                  denseOrientation === 'landscape' ? 'bg-slate-900 text-white shadow-xs' : 'bg-transparent text-slate-600 hover:bg-slate-50'
                }`}
              >
                عرضي (Landscape)
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-700">كثافة الصفوف / Density:</span>
            <div className="flex gap-1 bg-white p-0.5 rounded border border-slate-200 shadow-3xs">
              <button
                onClick={() => setDenseMode('compact')}
                className={`px-2.5 py-1 rounded text-2xs font-bold transition-all ${
                  denseMode === 'compact' ? 'bg-slate-900 text-white shadow-xs' : 'bg-transparent text-slate-600 hover:bg-slate-50'
                }`}
              >
                مكتظ (Compact)
              </button>
              <button
                onClick={() => setDenseMode('comfortable')}
                className={`px-2.5 py-1 rounded text-2xs font-bold transition-all ${
                  denseMode === 'comfortable' ? 'bg-slate-900 text-white shadow-xs' : 'bg-transparent text-slate-600 hover:bg-slate-50'
                }`}
              >
                مريح (Comfortable)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Preview Container (Virtual paper background) */}
      <div 
        className={`p-6 md:p-8 rounded-xl transition-all duration-300 overflow-x-auto ${
          previewTheme === 'dark' ? 'bg-slate-950 border border-slate-800 shadow-inner' : 'bg-slate-100 border border-slate-200'
        }`}
      >
        <div 
          id="receipt-content" 
          className={`mx-auto shadow-2xl transition-all duration-300 bg-white text-black text-center ${
            paperSize === 'A4-Dense'
              ? denseOrientation === 'landscape'
                ? 'p-4 border border-slate-200 rounded-lg max-w-full'
                : 'p-4 border border-slate-200 rounded-lg max-w-full'
              : paperSize === '80mm'
                ? 'p-4 border border-slate-200 rounded-lg'
                : 'p-3 border border-slate-200 rounded-sm'
          }`}
          style={{
            width: paperSize === 'A4-Dense' ? (denseOrientation === 'landscape' ? '297mm' : '210mm') : (paperSize === '80mm' ? '78mm' : '56mm'),
            padding: paperSize === 'A4-Dense' ? '10mm' : '4mm',
            direction: 'rtl'
          }}
        >
          {paperSize === 'A4-Dense'
            ? renderA4DenseLayout()
            : paperSize === '80mm' 
              ? render80mmLayout() 
              : render56mmLayout()}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center pt-6 mt-6 border-t border-slate-200 print-hide gap-3 flex-col sm:flex-row flex-wrap">
        <button
          onClick={printReceipt}
          className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 hover:bg-slate-850 text-white rounded-xl transition-all font-bold text-sm shadow-md active:scale-98 min-w-[140px]"
        >
          <PrinterIcon className="w-5 h-5" />
          طباعة سريعة
        </button>

        <button
          onClick={() => printElementViaBluetooth("receipt-content", paperSize === '80mm' ? 576 : 384)}
          className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all font-bold text-sm shadow-md active:scale-98 min-w-[140px]"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18.5l4-4L12 10.5M12 10.5l4-4-4-4v16M12 10.5L8 14.5M12 10.5L8 6.5" />
          </svg>
          طباعة بلوتوث
        </button>

        <button
          onClick={exportPDF}
          className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all font-bold text-sm shadow-md active:scale-98"
        >
          <ArrowDownTrayIcon className="w-5 h-5" />
          تصدير PDF
        </button>
        
        <button
          onClick={handleWhatsAppShare}
          className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-[#25D366] hover:bg-[#1da851] text-white rounded-xl transition-all font-bold text-sm shadow-md active:scale-98"
        >
          <ShareIcon className="w-5 h-5" />
          مشاركة واتساب
        </button>
      </div>
    </Modal>
  );
}
