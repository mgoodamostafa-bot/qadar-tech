import React, { useEffect, useState } from "react";
import { collection, query, limit, orderBy, onSnapshot } from "firebase/firestore";
import { centralDb } from "../firebase";
import { MegaphoneIcon, XMarkIcon } from "@heroicons/react/24/outline";

export default function AnnouncementsBanner() {
  const [announcement, setAnnouncement] = useState<any | null>(null);

  useEffect(() => {
    const q = query(
      collection(centralDb, "announcements"),
      orderBy("createdAt", "desc"),
      limit(5)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        // Find the most recent active announcement
        const activeAnn = snapshot.docs.find(doc => doc.data().active === true);
        
        if (activeAnn) {
          const latestAnn = activeAnn.data();
          latestAnn.id = activeAnn.id;
          
          // Check if user already dismissed this specific announcement
          const dismissed = localStorage.getItem(`dismissed-announcement-${latestAnn.id}`);
          if (!dismissed) {
            setAnnouncement(latestAnn);
          } else {
            setAnnouncement(null);
          }
        } else {
          setAnnouncement(null);
        }
      } else {
        setAnnouncement(null);
      }
    }, (error) => {
      console.error("Error fetching announcements:", error);
    });

    return () => unsubscribe();
  }, []);

  if (!announcement) return null;

  const handleDismiss = () => {
    localStorage.setItem(`dismissed-announcement-${announcement.id}`, "true");
    setAnnouncement(null);
  };

  const colors = {
    info: "bg-blue-500/10 border-blue-500/20 text-blue-400",
    success: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
    warning: "bg-amber-500/10 border-amber-500/20 text-amber-400",
    offer: "bg-purple-500/10 border-purple-500/20 text-purple-400"
  };

  const bgClasses = colors[announcement.type as keyof typeof colors] || colors.info;

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-2xl animate-fade-in-down">
      <div className={`backdrop-blur-md border rounded-2xl p-4 shadow-2xl flex items-start gap-4 ${bgClasses}`}>
        <div className="shrink-0 p-2 bg-white/10 rounded-xl">
          <MegaphoneIcon className="w-6 h-6" />
        </div>
        <div className="flex-1 pt-1">
          <h4 className="font-bold mb-1 text-sm">{announcement.title}</h4>
          <p className="text-xs opacity-90 leading-relaxed">{announcement.message}</p>
        </div>
        <button 
          onClick={handleDismiss} 
          className="shrink-0 p-1 hover:bg-white/10 rounded-lg transition-colors mt-0.5"
        >
          <XMarkIcon className="w-5 h-5 opacity-80" />
        </button>
      </div>
    </div>
  );
}
