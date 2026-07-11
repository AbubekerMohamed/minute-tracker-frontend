import React from "react";
import {
  User,
  Calendar,
  AlertTriangle,
  MapPin,
  CheckCircle2,
} from "lucide-react";
import { ActionItem } from "../../types";
import { format, isAfter, differenceInDays } from "date-fns";
import { getProgressColor, getStatusColor } from "../../utils/extensionFuns";
import { Progress } from "antd";

interface ActionItemCardProps {
  actionItem: ActionItem;
  onClick: () => void;
}

export const ActionItemCard: React.FC<ActionItemCardProps> = ({
  actionItem,
  onClick,
}) => {
  const progressRaw = Number(actionItem.progress ?? 0);
  let progressPercent =
    progressRaw <= 1 ? Math.round(progressRaw * 100) : Math.round(progressRaw);
  if (progressPercent < 0) progressPercent = 0;
  if (progressPercent > 100) progressPercent = 100;

  const now = new Date();
  const deadline = new Date(actionItem.deadline);
  const isOverdue = deadline < now && actionItem.status !== "completed";
  const isDueSoon =
    isAfter(deadline, now) &&
    isAfter(new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), deadline);
  const isInProgress = actionItem.status === "in-progress";
  const isCompleted = actionItem.status === "completed";

  // Overdue day count: prefer the server-stored counter, fall back to live calc
  const overdueDays =
    actionItem.overdueDays != null && actionItem.overdueDays > 0
      ? actionItem.overdueDays
      : isOverdue
        ? Math.max(1, differenceInDays(now, deadline))
        : 0;

  // Days late at completion
  const completedLateDays = actionItem.completedLateDays;

  // Circular progress stroke colour
  const circleColor =
    progressPercent >= 100
      ? "#10b981" // green
      : progressPercent >= 60
        ? "#0d9488" // teal-600
        : progressPercent >= 30
          ? "#f59e0b" // amber
          : "#ef4444"; // red

  return (
    <div
      className="bg-[var(--sheet-bg)] dark:bg-slate-800 rounded-[4px] border border-slate-200 dark:border-slate-700 p-3 hover:shadow-sm hover:border-slate-300 transition-all cursor-pointer h-full flex flex-col"
      onClick={onClick}
    >
      {/* Top row: description + priority stars + status badge */}
      <div className="flex items-start justify-between mb-2 gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-[13px] text-slate-800 dark:text-slate-200 mb-1.5 line-clamp-2 leading-snug">
            {actionItem.description}
          </p>
          <div className="flex flex-col text-[12px] text-slate-500 dark:text-slate-400 space-y-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              {(() => {
                const names = (actionItem.assignees || []).map((a) => a.name);
                const shown = names.slice(0, 2).join(", ");
                const extra = names.length > 2 ? `, +${names.length - 2}` : "";
                return (
                  <span className="truncate" title={names.join(", ")}>
                    {shown}
                    {extra}
                  </span>
                );
              })()}
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span
                className={`whitespace-nowrap ${
                  isOverdue ? "text-red-500" : ""
                }`}
              >
                {format(deadline, "MMM d, yyyy")}
              </span>
            </div>
            {actionItem.location && (
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span className="truncate" title={actionItem.location}>
                  {actionItem.location}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right column: stars + status badge + circular progress for in-progress */}
        <div className="flex flex-col items-end gap-1.5 ml-1 shrink-0">
          <div className="flex items-center gap-0.5">
            {["low", "medium", "high", "critical"].map((p, i) => (
              <span
                key={p}
                className={`text-[12px] ${
                  i <=
                  ["low", "medium", "high", "critical"].indexOf(
                    actionItem.priority,
                  )
                    ? "text-yellow-400"
                    : "text-gray-200 dark:text-gray-700"
                }`}
              >
                ★
              </span>
            ))}
          </div>
          <span
            className={`px-2 py-0.5 rounded-[3px] text-[10px] font-medium capitalize ${getStatusColor(
              actionItem.status,
            )}`}
          >
            {actionItem.status.replace("-", " ")}
          </span>

          {/* Circular progress — only when in-progress */}
          {isInProgress && (
            <Progress
              type="circle"
              percent={progressPercent}
              size={44}
              strokeColor={circleColor}
              strokeWidth={8}
              trailColor="var(--color-trail, #e2e8f0)"
              format={(pct: number | undefined) => (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: circleColor,
                    lineHeight: 1,
                  }}
                >
                  {pct ?? 0}%
                </span>
              )}
            />
          )}
        </div>
      </div>

      {/* Tags */}
      {actionItem.tags && actionItem.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {actionItem.tags.map((tag) => (
            <span
              key={tag.id}
              className="px-1.5 py-0.5 rounded-[2px] text-[9px] font-semibold text-white uppercase"
              style={{ backgroundColor: tag.color }}
            >
              {tag.name}
            </span>
          ))}
        </div>
      )}

      {/* Status banners */}
      {isCompleted && completedLateDays != null && completedLateDays > 0 && (
        <div className="flex items-center gap-1.5 mb-2 px-2 py-1 rounded-[3px] text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-400">
          <CheckCircle2 className="h-3 w-3 shrink-0" />
          <span>
            Completed <span className="font-semibold">{completedLateDays}</span>{" "}
            {completedLateDays === 1 ? "day" : "days"} late
          </span>
        </div>
      )}

      {!isCompleted && isOverdue && overdueDays > 0 && (
        <div className="flex items-center gap-1.5 mb-2 px-2 py-1 rounded-[3px] text-[11px] bg-red-50 text-red-600 border border-red-100 dark:bg-red-900/30 dark:border-red-800">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          <span>
            Overdue by <span className="font-semibold">{overdueDays}</span>{" "}
            {overdueDays === 1 ? "day" : "days"}
          </span>
        </div>
      )}

      {!isCompleted && !isOverdue && isDueSoon && (
        <div className="flex items-center gap-1.5 mb-2 px-2 py-1 rounded-[3px] text-[11px] bg-amber-50 text-amber-600 border border-amber-100 dark:bg-amber-900/30 dark:border-amber-800">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          <span>Due soon</span>
        </div>
      )}

      {/* Linear progress bar — shown for all statuses except in-progress (which uses circle) */}
      {!isInProgress && (
        <div className="mb-2 mt-auto">
          <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
            <span>Progress</span>
            <span className="tabular-nums">{progressPercent}%</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1.5">
            <div
              className={`h-1.5 rounded-full transition-all duration-300 ${getProgressColor(
                progressPercent,
                actionItem.status,
              )}`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Rolled over badge */}
      {actionItem.isRolledOver && (
        <div className="mt-auto inline-flex items-center px-2 py-0.5 rounded-[3px] text-[10px] font-medium bg-orange-50 text-orange-600 border border-orange-100 dark:bg-orange-900/30 dark:text-orange-400">
          Rolled over
        </div>
      )}
    </div>
  );
};
