import { ReactNode, useEffect, useRef, useState } from "react";
import { ArrowUpIcon, ArrowDownIcon } from "@heroicons/react/24/outline";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
    label?: string;
  };
  color?: "blue" | "green" | "amber" | "red" | "cyan" | "purple";
  subtitle?: string;
  sparklineData?: number[];
  loading?: boolean;
  onClick?: () => void;
}

const colorClasses = {
  blue: {
    bg: "bg-blue-500/10 shadow-[inset_0_0_12px_rgba(59,130,246,0.1)]",
    icon: "text-blue-600 drop-shadow-[0_0_8px_rgba(59,130,246,0.6)]",
    border: "border-blue-500/20",
    sparkline: "#3b82f6",
    gradient: "from-blue-500/10 via-transparent to-transparent",
    hoverShadow: "hover:shadow-blue-500/20",
  },
  cyan: {
    bg: "bg-cyan-500/10 shadow-[inset_0_0_12px_rgba(6,182,212,0.1)]",
    icon: "text-cyan-600 drop-shadow-[0_0_8px_rgba(6,182,212,0.6)]",
    border: "border-cyan-500/20",
    sparkline: "#06b6d4",
    gradient: "from-cyan-500/10 via-transparent to-transparent",
    hoverShadow: "hover:shadow-cyan-500/20",
  },
  green: {
    bg: "bg-emerald-500/10 shadow-[inset_0_0_12px_rgba(16,185,129,0.1)]",
    icon: "text-emerald-600 drop-shadow-[0_0_8px_rgba(16,185,129,0.6)]",
    border: "border-emerald-500/20",
    sparkline: "#10b981",
    gradient: "from-emerald-500/10 via-transparent to-transparent",
    hoverShadow: "hover:shadow-emerald-500/20",
  },
  amber: {
    bg: "bg-amber-500/10 shadow-[inset_0_0_12px_rgba(245,158,11,0.1)]",
    icon: "text-amber-600 drop-shadow-[0_0_8px_rgba(245,158,11,0.6)]",
    border: "border-amber-500/20",
    sparkline: "#f59e0b",
    gradient: "from-amber-500/10 via-transparent to-transparent",
    hoverShadow: "hover:shadow-amber-500/20",
  },
  red: {
    bg: "bg-red-500/10 shadow-[inset_0_0_12px_rgba(239,68,68,0.1)]",
    icon: "text-red-600 drop-shadow-[0_0_8px_rgba(239,68,68,0.6)]",
    border: "border-red-500/20",
    sparkline: "#ef4444",
    gradient: "from-red-500/10 via-transparent to-transparent",
    hoverShadow: "hover:shadow-red-500/20",
  },
  purple: {
    bg: "bg-purple-500/10 shadow-[inset_0_0_12px_rgba(168,85,247,0.1)]",
    icon: "text-purple-600 drop-shadow-[0_0_8px_rgba(168,85,247,0.6)]",
    border: "border-purple-500/20",
    sparkline: "#a855f7",
    gradient: "from-purple-500/10 via-transparent to-transparent",
    hoverShadow: "hover:shadow-purple-500/20",
  },
};

function MiniSparkline({ data, color, height = 32 }: { data: number[]; color: string; height?: number }) {
  if (!data || data.length < 2) return null;

  const width = 80;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const padding = 2;

  const points = data.map((val, i) => {
    const x = (i / (data.length - 1)) * (width - padding * 2) + padding;
    const y = height - ((val - min) / range) * (height - padding * 2) - padding;
    return `${x},${y}`;
  });

  const linePath = `M ${points.join(" L ")}`;
  const areaPath = `${linePath} L ${width - padding},${height} L ${padding},${height} Z`;

  return (
    <svg width={width} height={height} className="overflow-visible opacity-60">
      <defs>
        <linearGradient id={`spark-grad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={areaPath}
        fill={`url(#spark-grad-${color.replace('#', '')})`}
        className="transition-all duration-700"
      />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="transition-all duration-700"
        style={{
          strokeDasharray: 200,
          strokeDashoffset: 0,
          animation: "sparklineDraw 1s ease-out forwards",
        }}
      />
    </svg>
  );
}

function AnimatedValue({ value }: { value: string | number }) {
  const [display, setDisplay] = useState(value);
  const prevValue = useRef(value);

  useEffect(() => {
    if (typeof value === "number" && typeof prevValue.current === "number") {
      const start = prevValue.current;
      const end = value;
      const duration = 600;
      const startTime = performance.now();

      const animate = (currentTime: number) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
        const current = Math.round(start + (end - start) * eased);
        setDisplay(current);
        if (progress < 1) requestAnimationFrame(animate);
      };

      requestAnimationFrame(animate);
    } else {
      setDisplay(value);
    }
    prevValue.current = value;
  }, [value]);

  return <>{display}</>;
}

export default function StatCard({
  title,
  value,
  icon,
  trend,
  color = "blue",
  subtitle,
  sparklineData,
  loading = false,
  onClick,
}: StatCardProps) {
  const colors = colorClasses[color];

  if (loading) {
    return (
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 animate-pulse">
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-3">
            <div className="h-4 bg-slate-200 rounded w-20" />
            <div className="h-7 bg-slate-200 rounded w-28" />
            <div className="h-3 bg-slate-200 rounded w-16" />
          </div>
          <div className="w-12 h-12 bg-slate-200 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`bg-white/80 backdrop-blur-xl rounded-2xl p-6 shadow-sm border ${colors.border} ${colors.hoverShadow} hover:-translate-y-1 hover:shadow-xl transition-all duration-500 relative overflow-hidden group ${
        onClick ? "cursor-pointer" : ""
      }`}
      onClick={onClick}
      style={{ animation: "fadeIn 0.4s ease-out both" }}
    >
      {/* Subtle gradient background */}
      <div className={`absolute inset-0 bg-gradient-to-br ${colors.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />

      <div className="relative flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-slate-500 text-sm font-medium mb-1 truncate">{title}</p>
          <p className="text-2xl font-bold text-slate-800 mb-1 tabular-nums">
            <AnimatedValue value={value} />
          </p>
          {subtitle && (
            <p className="text-slate-400 text-xs truncate">{subtitle}</p>
          )}
          {trend && (
            <div
              className={`flex items-center gap-1 mt-2 text-sm ${
                trend.isPositive ? "text-emerald-600" : "text-red-600"
              }`}
            >
              {trend.isPositive ? (
                <ArrowUpIcon className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownIcon className="w-3.5 h-3.5" />
              )}
              <span className="font-semibold tabular-nums">{trend.value}%</span>
              <span className="text-slate-400 text-xs">
                {trend.label || "من الأسبوع الماضي"}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className={`p-3 rounded-xl ${colors.bg} transition-transform duration-300 group-hover:scale-110`}>
            {icon}
          </div>
          {sparklineData && sparklineData.length > 1 && (
            <MiniSparkline data={sparklineData} color={colors.sparkline} />
          )}
        </div>
      </div>
    </div>
  );
}

// Add sparkline animation keyframes
const style = document.createElement("style");
style.textContent = `
  @keyframes sparklineDraw {
    from { stroke-dashoffset: 200; }
    to { stroke-dashoffset: 0; }
  }
`;
if (typeof document !== "undefined" && !document.querySelector("[data-sparkline-style]")) {
  style.setAttribute("data-sparkline-style", "");
  document.head.appendChild(style);
}