import React from "react";
import { Calendar, Clock, AlertTriangle, User } from "lucide-react";
import { mockActionItems } from "../../data/mockData";
import { format, isAfter, addDays } from "date-fns";

export const UpcomingDeadlines: React.FC = () => {
  const upcomingTasks = mockActionItems
    .filter(
      (item) =>
        item.status !== "completed" &&
        isAfter(addDays(new Date(), 7), new Date(item.deadline))
    )
    .sort(
      (a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
    );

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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "overdue":
        return "text-red-600";
      case "in-progress":
        return "text-teal-600";
      case "not-started":
        return "text-gray-600";
      default:
        return "text-gray-600";
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Upcoming Deadlines
        </h3>
        <Clock className="h-5 w-5 text-gray-400" />
      </div>

      <div className="space-y-4">
        {upcomingTasks.slice(0, 5).map((task) => {
          const isOverdue = new Date(task.deadline) < new Date();

          return (
            <div key={task.id} className="border-l-4 border-teal-500 pl-4 py-2">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900 line-clamp-2">
                    {task.description}
                  </p>
                  <div className="flex items-center space-x-4 mt-2">
                    <div className="flex items-center space-x-1">
                      <User className="h-3 w-3 text-gray-400" />
                      <span className="text-xs text-gray-600">
                        {task.assignee.name}
                      </span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Calendar className="h-3 w-3 text-gray-400" />
                      <span
                        className={`text-xs ${
                          isOverdue
                            ? "text-red-600 font-medium"
                            : "text-gray-600"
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
                <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                  <span>Progress</span>
                  <span>{task.progress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5">
                  <div
                    className="bg-teal-600 h-1.5 rounded-full transition-all duration-300"
                    style={{ width: `${task.progress}%` }}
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
          <p className="text-gray-500">No upcoming deadlines</p>
        </div>
      )}
    </div>
  );
};
