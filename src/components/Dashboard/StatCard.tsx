import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";
import React from "react";

interface StatCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  color?: "blue" | "teal" | "orange" | "red" | "green";
  trend?: {
    value: number;
    isUp: boolean;
  };
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon: Icon,
  trend,
  onClick,
}) => {
  return (
    <div
      className={`bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 p-4 shadow-sm hover:shadow-md transition-all duration-200 group ${onClick ? "cursor-pointer hover:border-[var(--color-primary)]" : ""}`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-[12px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {title}
          </p>
          <div className="flex items-baseline gap-2">
            <span className="text-[28px] font-bold text-slate-900 dark:text-white leading-tight">
              {value}
            </span>
            {trend && (
              <div
                className={`flex items-center text-[11px] font-bold ${trend.isUp ? "text-emerald-500" : "text-rose-500"}`}
              >
                {trend.isUp ? (
                  <TrendingUp className="h-3 w-3 mr-0.5" />
                ) : (
                  <TrendingDown className="h-3 w-3 mr-0.5" />
                )}
                {trend.value}%
              </div>
            )}
          </div>
        </div>
        <div className="p-2 rounded-[4px] bg-slate-50 dark:bg-slate-700/50 group-hover:bg-[var(--color-primary)] group-hover:text-white transition-colors duration-200">
          <Icon className="h-5 w-5 text-slate-400 group-hover:text-white" />
        </div>
      </div>
    </div>
  );
};
