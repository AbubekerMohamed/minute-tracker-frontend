import React from "react";
import { Calendar, Clock, AlertTriangle, User } from "lucide-react";
import { ActionItem } from "../../types";
import { format, addDays } from "date-fns";
import { useNavigate } from "react-router-dom";
import { getProgressColor } from "../../utils/extensionFuns";
interface UpcomingDeadlinesProps {
  actionItems: ActionItem[];
}

export const UpcomingDeadlines: React.FC<UpcomingDeadlinesProps> = ({
  actionItems,
}) => {
  // Filter for tasks that are not completed and have deadlines within the next 7 days or are overdue
  const upcomingTasks = actionItems
    .filter((item) => {
      if (item.status === "completed") return false;

      const deadline = new Date(item.deadline);
      const now = new Date();
      const sevenDaysFromNow = addDays(now, 7);

      // Include overdue tasks and tasks due within 7 days
      return deadline <= sevenDaysFromNow;
    })
    .sort((a, b) => {
      const deadlineA = new Date(a.deadline);
      const deadlineB = new Date(b.deadline);
      const now = new Date();

      // Sort overdue tasks first, then by deadline
      const isOverdueA = deadlineA < now;
      const isOverdueB = deadlineB < now;

      if (isOverdueA && !isOverdueB) return -1;
      if (!isOverdueA && isOverdueB) return 1;

      return deadlineA.getTime() - deadlineB.getTime();
    });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "critical":
        return "text-purple-600 bg-purple-100";
      case "high":
        return "text-red-600 bg-red-100";
      case "medium":
        return "text-yellow-600 bg-yellow-100";
      case "low":
        return "text-green-600 bg-green-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  const navigate = useNavigate();
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Upcoming Deadlines
        </h3>
        <Clock className="h-5 w-5 text-gray-400" />
      </div>

      <div className="space-y-4">
        {upcomingTasks.slice(0, 5).map((task) => {
          const isOverdue = new Date(task.deadline) < new Date();
          const progressRaw = Number(task.progress ?? 0);
          let progressPercent =
            progressRaw <= 1
              ? Math.round(progressRaw * 100)
              : Math.round(progressRaw);
          if (progressPercent < 0) progressPercent = 0;
          if (progressPercent > 100) progressPercent = 100;
          return (
            <div
              key={task.id}
              onClick={() => {
                navigate(`/actions/${task.id}`);
              }}
              className="border-l-4 cursor-pointer hover:bg-teal-100 border-teal-500 pl-4 py-2"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100 line-clamp-2">
                    {task.description}
                  </p>
                  <div className="flex items-center space-x-4 mt-2">
                    <div className="flex items-center space-x-1">
                      <User className="h-3 w-3 text-gray-400" />
                      <span className="text-xs text-gray-600 dark:text-gray-300">
                        {task.assignees && task.assignees.length > 0
                          ? task.assignees.map((a) => a.name).join(", ")
                          : "Unassigned"}
                      </span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Calendar className="h-3 w-3 text-gray-400" />
                      <span
                        className={`text-xs ${
                          isOverdue
                            ? "text-red-600 font-medium"
                            : "text-gray-600 dark:text-gray-300"
                        }`}
                      >
                        {format(new Date(task.deadline), "MMM d, yyyy")}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end space-y-1">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(
                      task.priority
                    )}`}
                  >
                    {task.priority}
                  </span>
                  {isOverdue && (
                    <div className="flex items-center space-x-1">
                      <AlertTriangle className="h-3 w-3 text-red-500" />
                      <span className="text-xs text-red-600 font-medium">
                        Overdue
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-2">
                <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300 mb-1">
                  <span>Progress</span>
                  <span>{progressPercent}%</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
                  <div
                    className={` h-1.5 rounded-full transition-all duration-300 ${getProgressColor(
                      progressPercent,
                      task.status
                    )}`}
                    style={{ width: `${progressPercent}%` }}
                  ></div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {upcomingTasks.length === 0 && (
        <div className="text-center py-8">
          <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-300">
            No upcoming deadlines
          </p>
        </div>
      )}
    </div>
  );
};
