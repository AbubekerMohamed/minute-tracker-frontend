import React from "react";
import { User, Calendar, AlertTriangle, Clock } from "lucide-react";
import { ActionItem } from "../../types";
import { format, isAfter } from "date-fns";
import { getProgressColor } from "../../utils/extensionFuns";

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

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "critical":
        return "bg-purple-100 text-purple-800";
      case "high":
        return "bg-red-100 text-red-800";
      case "medium":
        return "bg-yellow-100 text-yellow-800";
      case "low":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "in-progress":
        return "bg-blue-100 text-blue-800";
      case "overdue":
        return "bg-red-100 text-red-800";
      case "not-started":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div
      className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-teal-100 p-6 hover:shadow-md hover:border-teal-300 transition-all cursor-pointer h-full flex flex-col"
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1 min-w-0">
          <p className="text-lg font-medium text-gray-900 dark:text-gray-300 mb-2 line-clamp-2">
            {actionItem.description}
          </p>
          <div className="flex flex-col text-sm text-gray-600 dark:text-gray-300 space-y-2">
            <div className="flex items-center gap-2 min-w-0">
              <User className="h-4 w-4 text-teal-600 dark:text-teal-300 shrink-0" />
              {(() => {
                const names = (actionItem.assignees || []).map((a) => a.name);
                const shown = names.slice(0, 2).join(", ");
                const extra =
                  names.length > 2 ? `, and ${names.length - 2} others` : "";
                return (
                  <span className="truncate" title={names.join(", ")}>
                    {shown}
                    {extra}
                  </span>
                );
              })()}
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-teal-600 dark:text-teal-300 shrink-0" />
              <span
                className={`whitespace-nowrap ${
                  isOverdue ? "text-red-600 font-medium" : ""
                }`}
              >
                {format(new Date(actionItem.deadline), "MMM d, yyyy")}
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end space-y-2 ml-4">
          <span
            className={`px-3 py-1 rounded-full text-xs font-medium capitalize text-gray-700  ${getPriorityColor(
              actionItem.priority
            )}`}
          >
            {actionItem.priority}
          </span>
          <span
            className={`px-3 py-1 rounded-full text-xs font-medium capitalize text-gray-700  ${getStatusColor(
              actionItem.status
            )}`}
          >
            {actionItem.status.replace("-", " ")}
          </span>
        </div>
      </div>

      {(isOverdue || isDueSoon) && (
        <div
          className={`flex items-center space-x-2 mb-4 p-3 rounded-lg ${
            isOverdue
              ? "bg-red-50 border border-red-200 dark:bg-red-900 dark:border-red-800"
              : "bg-yellow-50 border border-yellow-200 dark:bg-yellow-900 dark:border-yellow-800"
          }`}
        >
          <AlertTriangle
            className={`h-4 w-4 ${
              isOverdue
                ? "text-red-500 dark:text-red-500"
                : "text-yellow-500 dark:text-yellow-500"
            }`}
          />
          <span
            className={`text-sm font-medium ${
              isOverdue
                ? "text-red-700 dark:text-red-700"
                : "text-yellow-700 dark:text-yellow-700"
            }`}
          >
            {isOverdue ? "Overdue" : "Due soon"}
          </span>
          <Clock
            className={`h-4 w-4 ${
              isOverdue
                ? "text-red-500 dark:text-red-500"
                : "text-yellow-500 dark:text-yellow-500"
            }`}
          />
        </div>
      )}

      <div className="mb-4">
        <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-300 mb-2">
          <span>Progress</span>
          <span className="font-medium">{progressPercent}%</span>
        </div>
        <div className="w-full bg-teal-50 dark:bg-teal-900 dark:border-teal-800 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-300 ${getProgressColor(
              progressPercent,
              actionItem.status
            )}`}
            style={{ width: `${progressPercent}%` }}
          ></div>
        </div>
      </div>

      {actionItem.remarks && (
        <div className="bg-blue-50 dark:bg-blue-900 dark:border-blue-800 rounded-lg p-3 border border-teal-100">
          <div className="text-sm text-gray-700 dark:text-gray-300">
            <span className="font-medium">Latest update: </span>
            <div
              className="prose max-w-none line-clamp-2"
              dangerouslySetInnerHTML={{ __html: actionItem.remarks }}
            />
          </div>
        </div>
      )}

      {actionItem.isRolledOver && (
        <div className="mt-3 inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-orange-100 dark:bg-orange-900 dark:text-orange-800">
          Rolled over from previous meeting
        </div>
      )}
    </div>
  );
};
