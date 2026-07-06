import React from "react";
import {
  Calendar,
  CheckSquare,
  NotebookTabs,
  MapPin,
  Building2,
} from "lucide-react";
import { Meeting } from "../../types";
import { format } from "date-fns";
import {
  getMeetingStatusColor,
  getProgressColor,
} from "../../utils/extensionFuns";

interface MeetingCardProps {
  meeting: Meeting;
  onClick: () => void;
}

export const MeetingCard: React.FC<MeetingCardProps> = ({
  meeting,
  onClick,
}) => {
  const actionItems = meeting.actionItems || [];
  const completedActions = actionItems.filter(
    (item) => item.status === "completed"
  ).length;
  const totalActions = actionItems.length;
  const completionRate =
    totalActions > 0 ? Math.round((completedActions / totalActions) * 100) : 0;

  return (
    <div
      className="bg-[var(--theme-surface)] dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow cursor-pointer"
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-1 dark:text-gray-300">
            {meeting.title}
          </h3>
          {meeting.department?.name && (
            <div className="flex items-center space-x-1">
              <Building2 className="h-4 w-4 text-gray-500 dark:text-gray-300" />
              <div className="text-xs text-gray-500 mb-1 dark:text-gray-300">
                Belongs to Dept:{" "}
              </div>
              <div className="text-xs text-gray-500 mb-1 dark:text-gray-300">
                {meeting.department.name}
              </div>
            </div>
          )}
          <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-300">
            <div className="flex items-center space-x-1">
              <Calendar className="h-4 w-4" />
              <span>
                {meeting.startTime
                  ? format(new Date(meeting.startTime), "MMM d, yyyy")
                  : "TBD"}
              </span>
            </div>

            {meeting.venue && (
              <div className="flex items-center space-x-1">
                <MapPin className="h-4 w-4" />
                <span>{meeting.venue}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <p className="text-gray-700 text-sm mb-4 line-clamp-2 h-10 dark:text-gray-300">
        {meeting.summary}
      </p>

      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-1 flex-1 overflow-hidden">
            <NotebookTabs className="h-4 w-4 flex-shrink-0 text-gray-400" />
            <span className="text-sm text-gray-600 dark:text-gray-300 font-medium truncate max-w-[150px]" title={meeting.reference}>
              {meeting.reference}
            </span>
          </div>
          <div className="flex items-center space-x-1 flex-shrink-0">
            <CheckSquare className="h-4 w-4 text-gray-400" />
            <span className="text-sm text-gray-600 dark:text-gray-300">
              {completedActions}/{totalActions} actions completed
            </span>
          </div>
        </div>

        {totalActions > 0 && (
          <div className="flex flex-col items-center space-x-2">
            <div className="w-16 bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
              <div
                className={`h-2.5 rounded-full ${getProgressColor(
                  completionRate,
                  meeting.status
                )}`}
                style={{ width: `${completionRate}%` }}
              ></div>
            </div>
            <span className="text-xs text-gray-500 mt-1 dark:text-gray-300">
              Progress: {completionRate}%
            </span>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
        <div className="flex -space-x-2">
          {(meeting.attendees || []).slice(0, 2).map((attendee) => {
            const hasAvatar = !!attendee.avatar;
            const initials = attendee.name
              ? attendee.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .substring(0, 2)
                  .toUpperCase()
              : "U";

            return hasAvatar ? (
              <img
                key={attendee.id}
                className="h-8 w-8 rounded-full border-2 border-white dark:border-gray-800 object-cover z-10"
                src={attendee.avatar}
                alt={attendee.name}
                title={attendee.name}
              />
            ) : (
              <div
                key={attendee.id}
                className="h-8 w-8 rounded-full border-2 border-white dark:border-gray-800 bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-200 flex items-center justify-center text-xs font-semibold z-10"
                title={attendee.name}
              >
                {initials}
              </div>
            );
          })}
          {(meeting.attendees || []).length > 2 && (
            <div className="h-8 w-8 rounded-full border-2 border-white dark:border-gray-800 bg-gray-100 dark:bg-gray-700 flex items-center justify-center z-0">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
                +{(meeting.attendees || []).length - 2}
              </span>
            </div>
          )}
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium  capitalize ${getMeetingStatusColor(
            meeting.status
          )}`}
        >
          {meeting.status}
        </span>
      </div>
    </div>
  );
};
