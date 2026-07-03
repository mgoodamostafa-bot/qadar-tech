import { useState } from "react";
import JSZip from "jszip";
import * as XLSX from "xlsx";
import {
  ChartBarIcon,
  CubeIcon,
  CurrencyDollarIcon,
  ShoppingCartIcon,
  ArrowTrendingUpIcon,
  DocumentArrowDownIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";

import { useApp } from "../context/AppContext";
import { showToast } from "../components/Toast";
import { PageHeader, Card, Button } from "../components/ui";

// Import new modular reports
import StockReport from "../components/reports/StockReport";
import SalesReport from "../components/reports/SalesReport";
import ProfitReport from "../components/reports/ProfitReport";
import MonthlyReport from "../components/reports/MonthlyReport";

type ReportType = "stock" | "sales" | "profit" | "monthly" | "export";

export default function Reports() {
  const { state } = useApp();
  const [selectedReport, setSelectedReport] = useState<ReportType>("stock");
  const [exportLoading, setExportLoading] = useState(false);
  const [exportProgress, setExportProgress] = useState("");

  const handleZipExport = async () => {
    setExportLoading(true);
    setExportProgress("جاري تهيئة تصدير الأرشيف الكامل...");
    
    try {
      // Dynamically import to avoid large bundle size initially
      const { generateFullArchive } = await import("../utils/exportArchive");
      
      const zipBlob = await generateFullArchive(state, setExportProgress);
      
      // Download
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `أرشيف_النظام_الكامل_${new Date().toISOString().split('T')[0]}.zip`;
      a.click();
      
      showToast("success", "تم تصدير وتنزيل الأرشيف الكامل بنجاح!");
    } catch (err: any) {
      console.error(err);
      showToast("error", "فشل تصدير الأرشيف: " + (err.message || err));
    } finally {
      setExportLoading(false);
      setExportProgress("");
    }
  };

  const reports = [
    { id: "stock", label: "تقرير المخزون", icon: CubeIcon },
    { id: "sales", label: "تقرير المبيعات", icon: ShoppingCartIcon },
    { id: "profit", label: "تقرير الأرباح والتوقعات", icon: ArrowTrendingUpIcon },
    { id: "monthly", label: "التقرير الشهري والتصدير", icon: DocumentTextIcon },
  ];

  return (
    <div className="space-y-6 pb-20">
      <PageHeader
        title="مركز التقارير والتحليلات"
        description="نظرة شاملة على أداء المتجر وحركة المخزون والمبيعات"
        actions={
          <Button variant="secondary" onClick={handleZipExport} disabled={exportLoading}>
            <DocumentArrowDownIcon className="w-5 h-5 ml-2 text-slate-500" />
            {exportLoading ? exportProgress : "تصدير الأرشيف الكامل (ZIP)"}
          </Button>
        }
      >
        <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-2 pt-2">
          {reports.map((report) => (
            <button
              key={report.id}
              onClick={() => setSelectedReport(report.id as ReportType)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap shrink-0 ${
                selectedReport === report.id
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20"
                  : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/80"
              }`}
            >
              <report.icon className={`w-5 h-5 ${selectedReport === report.id ? 'text-white' : 'text-slate-400 dark:text-slate-500'}`} />
              {report.label}
            </button>
          ))}
        </div>
      </PageHeader>

      {/* Report Content */}
      <div className="mt-6">
        {selectedReport === "stock" && <StockReport />}
        {selectedReport === "sales" && <SalesReport />}
        {selectedReport === "profit" && <ProfitReport />}
        {selectedReport === "monthly" && <MonthlyReport />}
      </div>
    </div>
  );
}
