import React from "react";
import { User, Calendar, AlertTriangle, Clock } from "lucide-react";
import { ActionItem } from "../../types";
import { format, isAfter } from "date-fns";
import {
  getProgressColor,
  getStatusColor,
} from "../../utils/extensionFuns";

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
  const isOverdue =
    new Date(actionItem.deadline) < new Date() &&
    actionItem.status !== "completed";
  const isDueSoon =
    isAfter(new Date(actionItem.deadline), new Date()) &&
    isAfter(
      new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      new Date(actionItem.deadline)
    );

  return (
    <div
      className="bg-[var(--sheet-bg)] dark:bg-slate-800 rounded-[4px] border border-slate-200 dark:border-slate-700 p-3 hover:shadow-sm hover:border-slate-300 transition-all cursor-pointer h-full flex flex-col"
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-2">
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
                const extra =
                  names.length > 2 ? `, +${names.length - 2}` : "";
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
                {format(new Date(actionItem.deadline), "MMM d, yyyy")}
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end space-y-1.5 ml-3">
          <div className="flex items-center gap-0.5">
            {["low", "medium", "high", "critical"].map((p, i) => (
              <span
                key={p}
                className={`text-[12px] ${
                  i <= ["low", "medium", "high", "critical"].indexOf(actionItem.priority)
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
              actionItem.status
            )}`}
          >
            {actionItem.status.replace("-", " ")}
          </span>
        </div>
      </div>

      {actionItem.tags && actionItem.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {actionItem.tags.map(tag => (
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

      {(isOverdue || isDueSoon) && (
        <div
          className={`flex items-center gap-1.5 mb-2 px-2 py-1 rounded-[3px] text-[11px] ${
            isOverdue
              ? "bg-red-50 text-red-600 border border-red-100 dark:bg-red-900/30 dark:border-red-800"
              : "bg-amber-50 text-amber-600 border border-amber-100 dark:bg-amber-900/30 dark:border-amber-800"
          }`}
        >
          <AlertTriangle className="h-3 w-3" />
          <span>{isOverdue ? "Overdue" : "Due soon"}</span>
        </div>
      )}

      <div className="mb-2 mt-auto">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
          <span>Progress</span>
          <span className="tabular-nums">{progressPercent}%</span>
        </div>
        <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1.5">
          <div
            className={`h-1.5 rounded-full transition-all duration-300 ${getProgressColor(
              progressPercent,
              actionItem.status
            )}`}
            style={{ width: `${progressPercent}%` }}
          ></div>
        </div>
      </div>

      {actionItem.remarks && (
        <div className="bg-slate-50 dark:bg-slate-900 rounded-[3px] p-2 border border-slate-100 dark:border-slate-700 mt-1">
          <div className="text-[11px] text-slate-600 dark:text-slate-400">
            <span className="text-slate-400">Latest: </span>
            <div
              className="prose prose-xs max-w-none line-clamp-2 inline"
              dangerouslySetInnerHTML={{ __html: actionItem.remarks }}
            />
          </div>
        </div>
      )}

      {actionItem.isRolledOver && (
        <div className="mt-2 inline-flex items-center px-2 py-0.5 rounded-[3px] text-[10px] font-medium bg-orange-50 text-orange-600 border border-orange-100 dark:bg-orange-900/30 dark:text-orange-400">
          Rolled over
        </div>
      )}
    </div>
  );
};
