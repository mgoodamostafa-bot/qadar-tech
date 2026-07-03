import { ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";

export interface Column<T> {
  key: string;
  label: string;
  render?: (item: T) => ReactNode;
  exportValue?: (item: T) => any;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyField: keyof T;
  onRowClick?: (item: T) => void;
  actions?: (item: T) => ReactNode;
  emptyMessage?: string;
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  pageSize?: number;
  onPageSizeChange?: (size: number) => void;
  exportFileName?: string;
  loading?: boolean;
}

export default function DataTable<T extends { id: string }>({
  columns,
  data,
  keyField,
  onRowClick,
  actions,
  emptyMessage = "لا توجد بيانات",
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  pageSize = 10,
  onPageSizeChange,
  exportFileName,
  loading = false,
}: DataTableProps<T>) {
  const pageCount = Math.max(1, Math.ceil(data.length / pageSize));
  const actualTotalPages = Math.max(1, pageCount);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, data.length);
  const paginatedData = data.slice(startIndex, endIndex);

  const exportToExcel = () => {
    const formattedData = data.map((item) => {
      const row: Record<string, any> = {};
      columns.forEach((col) => {
        const value = item[col.key as keyof T];
        if (col.exportValue) {
          row[col.label] = col.exportValue(item);
        } else if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
          row[col.label] = value;
        } else {
          row[col.label] = value !== undefined && value !== null ? String(value) : "";
        }
      });
      return row;
    });

    import("xlsx").then((XLSX) => {
      const ws = XLSX.utils.json_to_sheet(formattedData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, exportFileName || "بيانات");
      if (!ws["!views"]) ws["!views"] = [];
      ws["!views"].push({ RTL: true });
      XLSX.writeFile(wb, `${exportFileName || "export"}.xlsx`);
    }).catch((err) => {
      console.error("Failed to load xlsx library", err);
    });
  };

  if (loading) {
    return (
      <div className="qd-table-wrapper w-full">
        <table className="qd-table w-full">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={col.className}>{col.label}</th>
              ))}
              {actions && <th>إجراءات</th>}
            </tr>
          </thead>
          <tbody>
            {[...Array(pageSize)].map((_, i) => (
              <tr key={i}>
                {columns.map((col, j) => (
                  <td key={j} className={col.className}>
                    <div className="qd-skeleton qd-skeleton--text w-3/4"></div>
                  </td>
                ))}
                {actions && (
                  <td>
                    <div className="qd-skeleton qd-skeleton--text w-8"></div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="qd-empty-state">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
          <svg
            className="w-8 h-8 text-slate-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
            />
          </svg>
        </div>
        <p className="text-slate-500 dark:text-slate-400 text-lg">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="qd-table-wrapper">
      {/* Responsive Table View */}
      <div className="overflow-x-auto">
        <table className="qd-table w-full whitespace-nowrap">
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={col.className || ""}
                >
                  {col.label}
                </th>
              ))}
              {actions && (
                <th>
                  إجراءات
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((item, index) => (
              <tr
                key={String(item[keyField])}
                onClick={() => onRowClick?.(item)}
                className={`transition-colors ${
                  onRowClick ? "cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50" : ""
                }`}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={col.className || ""}
                  >
                    {col.render
                      ? col.render(item)
                      : (item[col.key as keyof T] as ReactNode)}
                  </td>
                ))}
                {actions && (
                  <td onClick={(e) => e.stopPropagation()}>
                    {actions(item)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row items-center justify-between p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 gap-4">
        <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
          <span className="text-sm text-slate-500">
            عرض {startIndex + 1} - {endIndex} من {data.length}
          </span>
          {onPageSizeChange && (
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="qd-select py-1 px-2 text-sm w-auto"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          )}
          {exportFileName && (
            <button
              onClick={exportToExcel}
              className="qd-btn qd-btn--sm bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 01-2-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              تصدير
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onPageChange?.(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRightIcon className="w-5 h-5" />
          </button>
          <span className="px-3 py-1 text-sm font-medium dark:text-slate-300">
            {currentPage} / {actualTotalPages}
          </span>
          <button
            onClick={() => onPageChange?.(currentPage + 1)}
            disabled={currentPage === actualTotalPages}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeftIcon className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}