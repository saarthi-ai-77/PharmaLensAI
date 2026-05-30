import React from "react";

interface KPICardProps {
  title: string;
  value: string | number;
  change?: number;
  changeType?: "increase" | "decrease" | "neutral";
  icon: React.ReactNode;
  subtitle?: string;
}

export default function KPICard({
  title,
  value,
  change,
  changeType = "neutral",
  icon,
  subtitle,
}: KPICardProps) {
  const isPositive = changeType === "increase" || (change !== undefined && change > 0);
  const isNegative = changeType === "decrease" || (change !== undefined && change < 0);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60 p-6 shadow-xl backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-indigo-500/40 hover:shadow-indigo-500/10">
      {/* Background Glow */}
      <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-indigo-500/5 blur-2xl transition-all duration-300 group-hover:bg-indigo-500/10" />

      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-400">{title}</span>
        <div className="rounded-xl bg-slate-800/80 p-2 text-indigo-400 border border-white/5">
          {icon}
        </div>
      </div>

      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight text-white">{value}</span>
        {change !== undefined && (
          <span
            className={`flex items-center text-xs font-semibold px-2 py-0.5 rounded-full ${
              isPositive
                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                : isNegative
                ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                : "bg-slate-500/10 text-slate-400 border border-slate-500/20"
            }`}
          >
            {isPositive ? "↑" : isNegative ? "↓" : "•"} {Math.abs(change).toFixed(2)}%
          </span>
        )}
      </div>

      {subtitle && (
        <p className="mt-1.5 text-xs text-slate-500">{subtitle}</p>
      )}
    </div>
  );
}
