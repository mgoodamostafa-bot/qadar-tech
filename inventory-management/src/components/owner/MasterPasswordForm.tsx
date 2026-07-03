import React from "react";
import { ShieldCheckIcon } from "@heroicons/react/24/outline";

interface MasterPasswordFormProps {
  show: boolean;
  onSave: (password: string) => void;
  onClose: () => void;
  loading: boolean;
}

export default function MasterPasswordForm({ show, onSave, onClose, loading }: MasterPasswordFormProps) {
  const [newPassword, setNewPassword] = React.useState("");

  if (!show) return null;

  return (
    <div className="bg-slate-900/50 backdrop-blur-xl border border-amber-500/30 p-6 rounded-2xl shadow-lg shadow-amber-500/5 owner-stagger-fade">
      <div className="flex items-center gap-2 mb-4 text-amber-400">
        <ShieldCheckIcon className="w-5 h-5" />
        <h3 className="font-bold">تغيير كلمة المرور الرئيسية</h3>
      </div>
      <p className="text-slate-400 text-xs mb-4">أدخل كلمة المرور الجديدة التي سيتم استخدامها لدخول هذه اللوحة مستقبلاً.</p>
      
      <div className="flex gap-2">
        <input 
          type="text" 
          dir="ltr"
          placeholder="كلمة المرور الجديدة..."
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="flex-1 bg-slate-950 border border-white/[0.06] rounded-xl px-4 py-2 text-white text-left focus:outline-none focus:border-amber-500 transition-colors"
        />
        <button 
          onClick={() => onSave(newPassword)}
          disabled={loading || !newPassword.trim()}
          className="px-6 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold rounded-xl transition-colors shadow-lg shadow-amber-500/20 disabled:opacity-50"
        >
          {loading ? <div className="w-4 h-4 border-2 border-slate-900/30 border-t-slate-900 rounded-full animate-spin mx-auto"></div> : "حفظ وتشفير"}
        </button>
        <button 
          onClick={onClose}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-bold rounded-xl transition-colors"
        >
          إلغاء
        </button>
      </div>
    </div>
  );
}
