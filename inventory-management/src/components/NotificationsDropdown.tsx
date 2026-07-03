import React, { useState, useEffect, useRef } from "react";
import { collection, query, orderBy, onSnapshot, limit } from "firebase/firestore";
import { centralDb } from "../firebase";
import { BellIcon, MegaphoneIcon } from "@heroicons/react/24/outline";

export default function NotificationsDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  const licenseKey = localStorage.getItem("qedar-license-key") || "";

  useEffect(() => {
    const savedReads = localStorage.getItem("read-notifications");
    if (savedReads) {
      try {
        setReadIds(JSON.parse(savedReads));
      } catch(e) {
        console.error("Failed to parse read-notifications", e);
      }
    }

    const q = query(
      collection(centralDb, "announcements"),
      orderBy("createdAt", "desc"),
      limit(20)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const activeAnns = snapshot.docs
          .map(doc => ({ id: doc.id, ...(doc.data() as any) }))
          .filter(ann => ann.active === true)
          .filter(ann => !ann.target || ann.target === "all" || ann.target === licenseKey);
        
        setAnnouncements(activeAnns);
      } else {
        setAnnouncements([]);
      }
    });

    const handleSync = () => {
      const savedReads = localStorage.getItem("read-notifications");
      if (savedReads) {
        try {
          setReadIds(JSON.parse(savedReads));
        } catch(e) {
          console.error("Failed to parse read-notifications", e);
        }
      }
    };
    window.addEventListener("read-notifications-changed", handleSync);

    return () => {
      unsubscribe();
      window.removeEventListener("read-notifications-changed", handleSync);
    };
  }, [licenseKey]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAsRead = (id: string) => {
    const currentStr = localStorage.getItem("read-notifications");
    let currentReads: string[] = [];
    if (currentStr) {
      try { currentReads = JSON.parse(currentStr); } catch(e) { console.error(e); }
    }
    if (!currentReads.includes(id)) {
      const newReads = [...currentReads, id];
      setReadIds(newReads);
      localStorage.setItem("read-notifications", JSON.stringify(newReads));
      window.dispatchEvent(new Event("read-notifications-changed"));
    }
  };

  const handleMarkAllAsRead = () => {
    const currentStr = localStorage.getItem("read-notifications");
    let currentReads: string[] = [];
    if (currentStr) {
      try { currentReads = JSON.parse(currentStr); } catch(e) { console.error(e); }
    }
    const allIds = announcements.map(a => a.id);
    const newReads = Array.from(new Set([...currentReads, ...allIds]));
    setReadIds(newReads);
    localStorage.setItem("read-notifications", JSON.stringify(newReads));
    window.dispatchEvent(new Event("read-notifications-changed"));
  };

  const unreadCount = announcements.filter(a => !readIds.includes(a.id)).length;

  const getIconColor = (type: string) => {
    switch (type) {
      case 'success': return "text-emerald-500 bg-emerald-500/10";
      case 'warning': return "text-amber-500 bg-amber-500/10";
      case 'offer': return "text-purple-500 bg-purple-500/10";
      default: return "text-blue-500 bg-blue-500/10";
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
        title="إشعارات النظام"
      >
        <BellIcon className="w-6 h-6" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-slate-900"></span>
        )}
      </button>

      {isOpen && (
        <div className="fixed top-[70px] left-4 right-4 sm:absolute sm:top-full sm:right-0 sm:left-auto sm:mt-2 sm:w-80 bg-slate-900 border border-slate-700 rounded-2xl shadow-xl overflow-hidden z-[100] animate-fade-in-down" dir="rtl">
          <div className="p-3 border-b border-slate-800 flex justify-between items-center bg-slate-800/50">
            <h3 className="font-bold text-white text-sm">الإشعارات</h3>
            {unreadCount > 0 && (
              <button 
                onClick={handleMarkAllAsRead}
                className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                تحديد الكل كمقروء
              </button>
            )}
          </div>
          
          <div className="max-h-80 overflow-y-auto custom-scrollbar">
            {announcements.length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-sm">
                لا توجد إشعارات حالياً
              </div>
            ) : (
              <div className="divide-y divide-slate-800">
                {announcements.map((ann) => {
                  const isRead = readIds.includes(ann.id);
                  return (
                    <div 
                      key={ann.id} 
                      onClick={() => handleMarkAsRead(ann.id)}
                      className={`p-3 cursor-pointer transition-colors flex gap-3 ${
                        isRead ? 'bg-slate-900/50 opacity-70 hover:bg-slate-800/50' : 'bg-slate-800/30 hover:bg-slate-800/80'
                      }`}
                    >
                      <div className={`shrink-0 p-2 rounded-xl h-fit ${getIconColor(ann.type)}`}>
                        <MegaphoneIcon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 text-right">
                        <h4 className={`text-sm mb-1 ${isRead ? 'text-slate-300 font-medium' : 'text-white font-bold'}`}>
                          {ann.title}
                        </h4>
                        <p className="text-xs text-slate-400 leading-relaxed whitespace-pre-wrap">
                          {ann.message}
                        </p>
                        <span className="text-[10px] text-slate-500 mt-2 block font-mono">
                          {new Date(ann.createdAt).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' })}
                        </span>
                      </div>
                      {!isRead && (
                        <div className="shrink-0 self-center">
                          <span className="w-2 h-2 rounded-full bg-indigo-500 block"></span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
