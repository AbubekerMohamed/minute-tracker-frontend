import React, { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Download } from "lucide-react";
import { format } from "date-fns";
import { User, ActionItem, Meeting } from "../types";
import AppLoader from "../components/Common/Loader";
import { authFetch } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useTranslation } from "react-i18next";
import { getAvatarUrl } from "../services/appwrite";
import { filterAssignableUsers } from "../utils/userFilter";

export const Reports: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const backendBaseUrl = "";
  const [query, setQuery] = useState("");

  useEffect(() => {
    Promise.all([
      authFetch("/api/action-items").then((res) => (res.ok ? res.json() : [])),
      authFetch("/api/meetings").then((res) => (res.ok ? res.json() : [])),
      authFetch("/api/users").then((res) => (res.ok ? res.json() : [])),
    ]).then(([ai, mt, us]) => {
      setActionItems(Array.isArray(ai) ? ai : []);
      setMeetings(Array.isArray(mt) ? mt : []);
      setUsers(filterAssignableUsers(Array.isArray(us) ? us : []));
      setLoading(false);
    });
  }, [backendBaseUrl]);

  if (loading) return <AppLoader />;

  // Get current user's assigned tasks
  const currentUserTasks = user
    ? actionItems.filter(
        (item: ActionItem) =>
          Array.isArray(item.assignees) &&
          item.assignees.some((assignee) => assignee.id === user.id)
      )
    : [];

  // Calculate stats based on user privilege
  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );

  const totalTasks = isSuperAdmin
    ? actionItems.length
    : currentUserTasks.length;
  const completedTasks = isSuperAdmin
    ? actionItems.filter((item: ActionItem) => item.status === "completed")
        .length
    : currentUserTasks.filter((item: ActionItem) => item.status === "completed")
        .length;
  const overdueTasks = isSuperAdmin
    ? actionItems.filter((item: ActionItem) => {
        const isOverdueByStatus = item.status === "overdue";
        const isOverdueByDeadline =
          new Date(item.deadline) < new Date() && item.status !== "completed";
        return isOverdueByStatus || isOverdueByDeadline;
      }).length
    : currentUserTasks.filter((item: ActionItem) => {
        const isOverdueByStatus = item.status === "overdue";
        const isOverdueByDeadline =
          new Date(item.deadline) < new Date() && item.status !== "completed";
        return isOverdueByStatus || isOverdueByDeadline;
      }).length;
  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Get meetings for current user (if not super admin, only meetings they attended)
  const userMeetings = isSuperAdmin
    ? meetings
    : meetings.filter((meeting) =>
        meeting.attendees.some((attendee) => attendee.id === user?.id)
      );

  // User workload analysis - show all users for super admin, otherwise only current user
  const userWorkload = isSuperAdmin
    ? users
        .map((user) => {
          const assignedTasks = actionItems.filter(
            (item: ActionItem) =>
              Array.isArray(item.assignees) &&
              item.assignees.some((assignee) => assignee.id === user.id)
          );
          const completedByUser = assignedTasks.filter(
            (item: ActionItem) => item.status === "completed"
          ).length;
          return {
            user,
            assigned: assignedTasks.length,
            completed: completedByUser,
            completionRate:
              assignedTasks.length > 0
                ? Math.round((completedByUser / assignedTasks.length) * 100)
                : 0,
          };
        })
        .filter((item) => item.assigned > 0)
    : user
    ? [
        {
          user,
          assigned: currentUserTasks.length,
          completed: currentUserTasks.filter(
            (item: ActionItem) => item.status === "completed"
          ).length,
          completionRate:
            currentUserTasks.length > 0
              ? Math.round(
                  (currentUserTasks.filter(
                    (item: ActionItem) => item.status === "completed"
                  ).length /
                    currentUserTasks.length) *
                    100
                )
              : 0,
        },
      ].filter((item) => item.assigned > 0)
    : [];

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-300">
            {isSuperAdmin ? "Total Meetings" : "My Meetings"}
          </h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-300 mt-2">
            {userMeetings.length}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-300">
            {isSuperAdmin ? "Total Action Items" : "My Action Items"}
          </h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-300 mt-2">
            {totalTasks}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-300">
            {isSuperAdmin ? "Completion Rate" : "My Completion Rate"}
          </h3>
          <p className="text-2xl font-bold text-green-600 dark:text-green-300 mt-2">
            {completionRate}%
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-300">
            {isSuperAdmin ? t("Overdue Tasks") : t("My Overdue Tasks")}
          </h3>
          <p className="text-2xl font-bold text-red-600 dark:text-red-300 mt-2">
            {overdueTasks}
          </p>
        </div>
      </div>

      {/* Team Performance Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-300 mb-4">
          {isSuperAdmin
            ? t("Team Performance Overview")
            : t("My Performance Overview")}
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {isSuperAdmin ? t("Team Member") : t("Name")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {isSuperAdmin ? t("Assigned Tasks") : t("My Tasks")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t("Completed")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t("Completion Rate")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t("Performance")}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200">
              {userWorkload.map((item) => (
                <tr key={item.user.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {item.user.avatar ? (
                        <img
                          className="h-8 w-8 rounded-full"
                          src={
                            getAvatarUrl(item.user.avatar) || item.user.avatar
                          }
                          alt={item.user.name}
                        />
                      ) : (
                        <img
                          className="h-8 w-8 rounded-full"
                          src={
                            "https://ui-avatars.com/api/?name=" + item.user.name
                          }
                          alt={item.user.name}
                        />
                      )}

                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-300">
                          {item.user.name}
                        </div>
                        <div className="text-sm text-gray-500 capitalize dark:text-gray-300"></div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-300">
                    {item.assigned}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-300">
                    {item.completed}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-16 bg-gray-200 dark:bg-gray-800 rounded-full h-2 mr-2">
                        <div
                          className="bg-green-600 h-2 rounded-full"
                          style={{ width: `${item.completionRate}%` }}
                        ></div>
                      </div>
                      <span className="text-sm text-gray-900 dark:text-gray-300">
                        {item.completionRate}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded-full ${
                        item.completionRate >= 80
                          ? "bg-green-100 text-green-800"
                          : item.completionRate >= 60
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {item.completionRate >= 80
                        ? "Excellent"
                        : item.completionRate >= 60
                        ? "Good"
                        : "Needs Improvement"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Meetings Summary - Admin Only */}
      {isSuperAdmin && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-4">
            Recent Meetings Summary
          </h3>
          <div className="space-y-4">
            <div className="mb-3">
              <input
                placeholder="Search meetings by title or reference..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="border border-teal-600 focus:border-teal-900 dark:border-teal-300 dark:focus:border-teal-300 dark:bg-gray-800 dark:text-gray-300 rounded px-2 py-1 w-full"
              />
            </div>
            {meetings
              .filter(
                (m) =>
                  (m.title || "").toLowerCase().includes(query.toLowerCase()) ||
                  (m.reference || "")
                    .toLowerCase()
                    .includes(query.toLowerCase())
              )
              .map((meeting) => {
                const completedActions = meeting.actionItems.filter(
                  (item) => item.status === "completed"
                ).length;
                const totalActions = meeting.actionItems.length;
                const completionRate =
                  totalActions > 0
                    ? Math.round((completedActions / totalActions) * 100)
                    : 0;

                return (
                  <div
                    key={meeting.id}
                    className="border border-gray-200 rounded-lg p-4"
                  >
                    <div className="flex items-start justify-between">
                      <div className="">
                        <h4 className="font-medium text-gray-900 dark:text-gray-300">
                          {meeting.title}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                          {meeting.startTime
                            ? format(new Date(meeting.startTime), "MMM d, yyyy")
                            : "TBD"}{" "}
                          • {meeting.reference}
                          {meeting.venue && ` • ${meeting.venue}`}
                        </p>
                        <p className="text-sm text-gray-700 dark:text-gray-300  mt-2 max-w-md line-clamp-2">
                          {meeting.summary}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-gray-600 dark:text-gray-300">
                          {completedActions}/{totalActions} actions completed
                        </div>
                        <div className="flex items-center mt-1">
                          <div className="w-16 bg-gray-200 dark:bg-gray-800 rounded-full h-2 mr-2">
                            <div
                              className="bg-green-600 h-2 rounded-full"
                              style={{ width: `${completionRate}%` }}
                            ></div>
                          </div>
                          <span className="text-sm font-medium dark:text-gray-300">
                            {completionRate}%
                          </span>
                        </div>
                        <div className="mt-3">
                          <button
                            onClick={async () => {
                              try {
                                console.log("Downloading report...");
                                const res = await authFetch(
                                  `/api/meetings-reports/${meeting.id}/download`
                                );
                                if (!res.ok) throw new Error("Download failed");
                                const blob = await res.blob();
                                const url = window.URL.createObjectURL(blob);
                                const a = document.createElement("a");
                                a.href = url;
                                a.download = `meeting-${
                                  meeting.reference || meeting.id
                                }.docx`;
                                document.body.appendChild(a);
                                a.click();
                                a.remove();
                                window.URL.revokeObjectURL(url);
                              } catch (err) {
                                console.error("Error downloading report:", err);
                                toast.error("Failed to download report");
                              }
                            }}
                            className="flex items-center space-x-1 bg-green-600 text-white dark:text-gray-300 px-3 py-2 rounded-lg text-sm hover:bg-green-700 transition-colors"
                          >
                            <Download className="h-4 w-4" />
                            <span>Download Report</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
};
