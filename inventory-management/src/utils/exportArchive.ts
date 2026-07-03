import JSZip from "jszip";
import * as XLSX from "xlsx";
import { AppState } from "../types";

// Helper to save Excel to JSZip
const addExcelToZip = (zip: JSZip, folderName: string | null, fileName: string, data: any[]) => {
  if (data.length === 0) return;
  const sheet = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, "البيانات");
  const buffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  
  if (folderName) {
    zip.folder(folderName)?.file(fileName + ".xlsx", buffer);
  } else {
    zip.file(fileName + ".xlsx", buffer);
  }
};

export const generateFullArchive = async (
  state: AppState, 
  setProgress: (msg: string) => void
): Promise<Blob> => {
  const zip = new JSZip();

  // 1. العملاء (Customers)
  setProgress("جاري تجميع بيانات وفواتير العملاء...");
  const customersFolder = zip.folder("العملاء");
  if (customersFolder) {
    for (const customer of state.customers) {
      const customerFolder = customersFolder.folder(customer.name);
      if (!customerFolder) continue;

      // بيانات العميل
      addExcelToZip(customerFolder, null, "بيانات_العميل_وملخص_الحساب", [{
        "اسم العميل": customer.name,
        "رقم الهاتف": customer.phone || "غير متوفر",
        "العنوان": customer.address || "غير متوفر",
        "إجمالي المشتريات": customer.totalPurchases || 0,
        "الديون المستحقة": customer.balance || 0,
        "نقاط الولاء": customer.loyaltyPoints || 0
      }]);

      // فواتير المبيعات الخاصة بالعميل
      const customerSales = state.sales.filter(s => s.customerName === customer.name || s.customerId === customer.id);
      if (customerSales.length > 0) {
        const salesFolder = customerFolder.folder("فواتير_المبيعات");
        if (salesFolder) {
          for (const sale of customerSales) {
            const invoiceNum = sale.invoiceNumber || sale.id.slice(-6).toUpperCase();
            
            // تفاصيل الفاتورة كملف مستقل
            const saleDetails = sale.items.map(item => ({
              "المنتج": item.productName,
              "الكمية": item.quantity,
              "الوحدة": item.selectedUnit || "غير محدد",
              "السعر": item.price,
              "الخصم (%)": item.discount,
              "الإجمالي": (item.price * item.quantity) * (1 - item.discount / 100)
            }));
            
            // إضافة سطر الإجماليات
            saleDetails.push({
              "المنتج": "--- الإجمالي ---",
              "الكمية": "",
              "الوحدة": "",
              "السعر": "",
              "الخصم (%)": sale.discount,
              "الإجمالي": sale.total
            } as any);

            addExcelToZip(salesFolder, null, `فاتورة_رقم_${invoiceNum}`, saleDetails);
          }
        }
      }

      // مرتجعات العميل
      const customerReturns = state.returns.filter(r => r.customerOrSupplierName === customer.name);
      if (customerReturns.length > 0) {
        const returnsFolder = customerFolder.folder("المرتجعات");
        if (returnsFolder) {
          for (const ret of customerReturns) {
            const returnDetails = ret.items.map(item => ({
              "المنتج": item.productName,
              "الكمية المسترجعة": item.quantity,
              "المبلغ المسترجع": item.price * item.quantity
            }));
            addExcelToZip(returnsFolder, null, `مرتجع_${ret.id.slice(-6)}`, returnDetails);
          }
        }
      }
    }
  }

  // 2. الموردين (Suppliers)
  setProgress("جاري تجميع بيانات وفواتير الموردين...");
  const suppliersFolder = zip.folder("الموردين");
  if (suppliersFolder) {
    for (const supplier of state.suppliers) {
      const supplierFolder = suppliersFolder.folder(supplier.name);
      if (!supplierFolder) continue;

      addExcelToZip(supplierFolder, null, "بيانات_المورد_وملخص_الحساب", [{
        "اسم المورد": supplier.name,
        "رقم الهاتف": supplier.phone || "غير متوفر",
        "الديون المستحقة": supplier.balance || 0
      }]);

      const supplierPurchases = state.purchases.filter(p => p.supplierName === supplier.name || p.supplierId === supplier.id);
      if (supplierPurchases.length > 0) {
        const purchasesFolder = supplierFolder.folder("فواتير_المشتريات");
        if (purchasesFolder) {
          for (const purchase of supplierPurchases) {
            const purchaseNum = purchase.id.slice(-6).toUpperCase();
            const purchaseDetails = purchase.items.map(item => ({
              "المنتج": item.productName,
              "الكمية": item.quantity,
              "سعر الشراء": item.price,
              "الإجمالي": item.price * item.quantity
            }));
            addExcelToZip(purchasesFolder, null, `إذن_شراء_${purchaseNum}`, purchaseDetails);
          }
        }
      }
    }
  }

  // 3. المنتجات والمخزون
  setProgress("جاري تجميع سجلات المنتجات...");
  const productsData = state.products.map(p => ({
    "الاسم": p.name,
    "القسم": p.category,
    "الكمية الحالية": p.quantity,
    "الوحدة الأساسية": p.unit || "غير محدد",
    "سعر الجملة": p.wholesalePrice,
    "سعر التجزئة": p.retailPrice,
    "حد إعادة الطلب": p.reorderLevel,
    "الباركود": p.barcode || "غير متوفر"
  }));
  addExcelToZip(zip, "المنتجات_والمخزون", "قائمة_المنتجات_بالمخزن", productsData);

  // تحويلات المخازن
  if (state.stockTransfers && state.stockTransfers.length > 0) {
    const transfersData = state.stockTransfers.map(t => ({
      "المنتج": state.products.find(p => p.id === t.productId)?.name || "منتج محذوف",
      "الكمية": t.quantity,
      "من مخزن": state.stores.find(s => s.id === t.fromStoreId)?.name || "غير محدد",
      "إلى مخزن": state.stores.find(s => s.id === t.toStoreId)?.name || "غير محدد",
      "التاريخ": new Date(t.date).toLocaleString("ar-EG"),
      "ملاحظات": t.notes || ""
    }));
    addExcelToZip(zip, "المنتجات_والمخزون", "سجل_تحويلات_المخازن", transfersData);
  }

  // 4. المصروفات
  setProgress("جاري تجميع المصروفات...");
  if (state.expenses && state.expenses.length > 0) {
    const expensesData = state.expenses.map(e => ({
      "التصنيف": e.type,
      "المبلغ": e.amount,
      "التاريخ": new Date(e.date).toLocaleString("ar-EG"),
      "ملاحظات": e.description || ""
    }));
    addExcelToZip(zip, "المصروفات", "سجل_المصروفات", expensesData);
  }

  // 5. التوالف
  setProgress("جاري تجميع سجل التوالف...");
  if (state.damages && state.damages.length > 0) {
    const damagesData = state.damages.map(d => ({
      "المنتج": d.productName || state.products.find(p => p.id === d.productId)?.name || "غير محدد",
      "الكمية": d.quantity,
      "السبب": d.reason,
      "التاريخ": new Date(d.date).toLocaleString("ar-EG"),
      "التكلفة المسجلة": d.costPrice || 0
    }));
    addExcelToZip(zip, "التوالف", "سجل_التوالف", damagesData);
  }

  // 6. الديون
  setProgress("جاري تجميع سجل الديون...");
  if (state.debts && state.debts.length > 0) {
    const debtsData = state.debts.map(d => ({
      "الاسم": d.personName,
      "النوع": d.type === 'customer' ? 'عميل' : d.type === 'supplier' ? 'مورد' : 'عامل',
      "المبلغ": d.amount,
      "الوصف": d.description,
      "تاريخ الاستحقاق": d.dueDate ? new Date(d.dueDate).toLocaleString("ar-EG") : "غير محدد",
      "الحالة": d.status === 'paid' ? 'تم السداد' : d.status === 'partial' ? 'سداد جزئي' : 'غير مسدد'
    }));
    addExcelToZip(zip, "الديون", "سجل_الديون", debtsData);
  }

  // 7. إدارة النظام (Users, Shifts, Attendance, Logs)
  setProgress("جاري تجميع سجلات إدارة النظام...");
  const adminFolder = "إدارة_النظام";
  
  if (state.users && state.users.length > 0) {
    const usersData = state.users.map(u => ({
      "الاسم": u.name,
      "الصلاحية": u.role === 'admin' ? 'مدير' : u.role === 'manager' ? 'مشرف' : 'كاشير',
      "حالة الحساب": u.active !== false ? 'نشط' : 'معطل'
    }));
    addExcelToZip(zip, adminFolder, "قائمة_المستخدمين", usersData);
  }

  if (state.cashierShifts && state.cashierShifts.length > 0) {
    const shiftsData = state.cashierShifts.map(s => ({
      "اسم الكاشير": s.cashierName,
      "بداية الوردية": new Date(s.startTime).toLocaleString("ar-EG"),
      "نهاية الوردية": s.endTime ? new Date(s.endTime).toLocaleString("ar-EG") : "مستمرة",
      "المبلغ المبدئي": s.startingCash,
      "إجمالي المبيعات النقدية": s.totalSalesCash || 0,
      "العجز/الزيادة": (s.totalSalesCash + s.startingCash) - s.expectedCash || 0
    }));
    addExcelToZip(zip, adminFolder, "سجل_الورديات", shiftsData);
  }

  if (state.attendance && state.attendance.length > 0) {
    const attendanceData = state.attendance.map(a => ({
      "اسم الموظف": a.userName,
      "تاريخ الحضور": new Date(a.loginTime).toLocaleString("ar-EG"),
      "تاريخ الانصراف": a.logoutTime ? new Date(a.logoutTime).toLocaleString("ar-EG") : "لم ينصرف",
      "حالة التسجيل": a.status === 'approved' ? "معتمد" : "قيد الانتظار"
    }));
    addExcelToZip(zip, adminFolder, "سجل_الحضور_والانصراف", attendanceData);
  }

  if (state.auditLogs && state.auditLogs.length > 0) {
    const logsData = state.auditLogs.map(l => ({
      "المستخدم": l.userName,
      "الحدث": l.action,
      "التفاصيل": l.details,
      "التاريخ": new Date(l.createdAt).toLocaleString("ar-EG")
    }));
    addExcelToZip(zip, adminFolder, "سجل_النشاطات", logsData);
  }

  setProgress("جاري ضغط الملفات النهائية... قد يستغرق هذا بضع ثوانٍ");
  
  // Await the generateAsync
  const content = await zip.generateAsync({ type: "blob" });
  return content;
};
