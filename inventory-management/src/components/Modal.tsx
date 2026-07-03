import { ReactNode, useEffect } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
}

const sizeClasses = {
  sm: "max-w-2xl",
  md: "max-w-4xl",
  lg: "max-w-6xl",
  xl: "max-w-7xl",
  "2xl": "max-w-[95vw]",
};

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = "md",
}: ModalProps) {
  useEffect(() => {
    if (isOpen) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[400] bg-slate-50 flex flex-col h-screen overflow-y-auto animate-in fade-in duration-200" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between p-4 md:p-6 border-b border-slate-200 bg-white shadow-sm flex-shrink-0">
        <div className="flex items-center gap-3">
          <h2 className="text-xl md:text-2xl font-black text-slate-800">{title}</h2>
        </div>
        <button
          onClick={onClose}
          className="p-2 px-4 hover:bg-slate-100 rounded-xl transition-colors border border-slate-200 flex items-center gap-2 text-slate-500 hover:text-slate-800 font-bold text-sm"
        >
          <XMarkIcon className="w-5 h-5 text-slate-400" />
          <span>العودة للقائمة</span>
        </button>
      </div>

      {/* Content Container - No white card constraint, looks like a page */}
      <div className="flex-1 p-4 md:p-8 bg-transparent">
        <div className="w-full">
          {children}
        </div>
      </div>
    </div>
  );
}