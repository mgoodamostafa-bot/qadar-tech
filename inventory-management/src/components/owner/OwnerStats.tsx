import React from "react";
import { KeyIcon, CheckCircleIcon, XCircleIcon, UsersIcon } from "@heroicons/react/24/outline";

interface OwnerStatsProps {
  totalLicenses: number;
  activeLicenses: number;
  expiredLicenses: number;
  totalRegistrations: number;
}

export default function OwnerStats({ totalLicenses, activeLicenses, expiredLicenses, totalRegistrations }: OwnerStatsProps) {
  const stats = [
    { 
      label: "إجمالي المشتركين", 
      value: totalLicenses, 
      icon: <KeyIcon className="w-6 h-6" />, 
      gradient: "from-blue-500/20 to-indigo-500/5",
      border: "border-blue-500/20",
      text: "text-blue-400",
      bg: "bg-blue-500/10"
    },
    { 
      label: "نشط حالياً", 
      value: activeLicenses, 
      icon: <CheckCircleIcon className="w-6 h-6" />, 
      gradient: "from-emerald-500/20 to-green-500/5",
      border: "border-emerald-500/20",
      text: "text-emerald-400",
      bg: "bg-emerald-500/10"
    },
    { 
      label: "منتهي / متوقف", 
      value: expiredLicenses, 
      icon: <XCircleIcon className="w-6 h-6" />, 
      gradient: "from-rose-500/20 to-pink-500/5",
      border: "border-rose-500/20",
      text: "text-rose-400",
      bg: "bg-rose-500/10"
    },
    { 
      label: "تسجيلات ذاتية", 
      value: totalRegistrations, 
      icon: <UsersIcon className="w-6 h-6" />, 
      gradient: "from-amber-500/20 to-orange-500/5",
      border: "border-amber-500/20",
      text: "text-amber-400",
      bg: "bg-amber-500/10"
    }
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 owner-stagger-fade">
      {stats.map((stat, idx) => (
        <div key={idx} className={`relative overflow-hidden bg-slate-900/50 backdrop-blur-xl border ${stat.border} p-5 rounded-2xl transition-transform hover:-translate-y-1 duration-300`}>
          <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-50`}></div>
          <div className="relative z-10 flex items-start justify-between">
            <div>
              <p className="text-slate-400 text-xs font-medium mb-1">{stat.label}</p>
              <h4 className={`text-2xl sm:text-3xl font-black ${stat.text}`}>{stat.value}</h4>
            </div>
            <div className={`w-10 h-10 rounded-xl ${stat.bg} ${stat.text} flex items-center justify-center`}>
              {stat.icon}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
