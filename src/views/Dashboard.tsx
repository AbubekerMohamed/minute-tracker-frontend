import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckSquare, Calendar, AlertTriangle, TrendingUp } from "lucide-react";
import { StatCard } from "../components/Dashboard/StatCard";
import { TaskChart } from "../components/Dashboard/TaskChart";
import { RecentActivity } from "../components/Dashboard/RecentActivity";
import { UpcomingDeadlines } from "../components/Dashboard/UpcomingDeadlines";
import { ActionItem, Meeting } from "../types";
import AppLoader from "../components/Common/Loader";
import { authFetch } from "../services/api";
import { useAuth } from "../hooks/useAuth";

export const Dashboard: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [departmentsCount, setDepartmentsCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const backendBaseUrl =
    import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:4000";

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [aiRes, mtRes, deptRes] = await Promise.all([
          authFetch("/api/action-items"),
          authFetch("/api/meetings"),
          authFetch("/api/departments/accessible"),
        ]);
        const aiJson = aiRes.ok ? await aiRes.json().catch(() => []) : [];
        const mtJson = mtRes.ok ? await mtRes.json().catch(() => []) : [];
        const deptJson = deptRes.ok ? await deptRes.json().catch(() => []) : [];
        setActionItems(Array.isArray(aiJson) ? aiJson : []);
        setMeetings(Array.isArray(mtJson) ? mtJson : []);
        setDepartmentsCount(Array.isArray(deptJson) ? deptJson.length : 0);
      } catch (err) {
        console.error("Failed to fetch dashboard data", err);
        setActionItems([]);
        setMeetings([]);
        setDepartmentsCount(0);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, [backendBaseUrl]);

  if (loading) return <AppLoader />;

  // Filter data based on user privilege
  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );

  // For non-super-admins, only show their assigned action items and attended meetings
  const visibleActionItems = isSuperAdmin
    ? actionItems
    : actionItems.filter(
        (item) =>
          Array.isArray(item.assignees) &&
          item.assignees.some((assignee) => assignee.id === user?.id)
      );

  const visibleMeetings = isSuperAdmin
    ? meetings
    : meetings.filter((meeting) =>
        meeting.attendees.some((attendee) => attendee.id === user?.id)
      );

  const totalTasks = visibleActionItems.length;
  const completedTasks = visibleActionItems.filter(
    (item) => item.status === "completed"
  ).length;
  const overdueTasks = visibleActionItems.filter((item) => {
    const isOverdueByStatus = item.status === "overdue";
    const isOverdueByDeadline =
      new Date(item.deadline) < new Date() && item.status !== "completed";
    return isOverdueByStatus || isOverdueByDeadline;
  }).length;
  const totalMeetings = visibleMeetings.length;

  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="space-y-2 bg-white dark:bg-gray-800">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <StatCard
          title={isSuperAdmin ? t("Total Action Items") : t("My Action Items")}
          value={totalTasks.toString()}
          icon={CheckSquare}
          color="blue"
        />
        <StatCard
          title={isSuperAdmin ? t("Completed Tasks") : t("My Completed Tasks")}
          value={completedTasks.toString()}
          icon={TrendingUp}
          color="green"
        />
        <StatCard
          title={isSuperAdmin ? t("Overdue Tasks") : t("My Overdue Tasks")}
          value={overdueTasks.toString()}
          icon={AlertTriangle}
          color="red"
        />
        <StatCard
          title={isSuperAdmin ? t("Total Meetings") : t("My Meetings")}
          value={totalMeetings.toString()}
          icon={Calendar}
          color="teal"
        />
        <StatCard
          title={t("Departments")}
          value={departmentsCount.toString()}
          icon={Calendar}
          color="orange"
        />
      </div>

      {/* Progress Overview */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-50 mb-4">
          {t("Overall Progress")}
        </h2>
        <div className="flex items-center space-x-4">
          <div className="flex-1">
            <div className="flex justify-between text-sm text-gray-600 dark:text-gray-300 mb-2">
              <span>{t("Task Completion Rate")}</span>
              <span className="font-medium">{completionRate}%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
              <div
                className="bg-green-600 h-3 rounded-full transition-all duration-500"
                style={{ width: `${completionRate}%` }}
              ></div>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {completedTasks}/{totalTasks}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {t("Tasks Completed")}
            </p>
          </div>
        </div>
      </div>

      {/* Charts */}
      <TaskChart actionItems={visibleActionItems} />

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <UpcomingDeadlines actionItems={visibleActionItems} />
        <RecentActivity />
      </div>
    </div>
  );
};
