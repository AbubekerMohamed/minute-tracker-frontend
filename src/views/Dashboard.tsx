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
  const [loading, setLoading] = useState(true);
  const backendBaseUrl =
    import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:4000";

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [aiRes, mtRes] = await Promise.all([
          authFetch("/api/action-items"),
          authFetch("/api/meetings"),
        ]);
        const aiJson = aiRes.ok ? await aiRes.json().catch(() => []) : [];
        const mtJson = mtRes.ok ? await mtRes.json().catch(() => []) : [];
        setActionItems(Array.isArray(aiJson) ? aiJson : []);
        setMeetings(Array.isArray(mtJson) ? mtJson : []);
      } catch (err) {
        console.error("Failed to fetch dashboard data", err);
        setActionItems([]);
        setMeetings([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, [backendBaseUrl]);

  if (loading) return <AppLoader />;

  // Filter data based on user role
  const isAdmin = user?.role === "admin";

  // For editors, only show their assigned action items and attended meetings
  const visibleActionItems = isAdmin
    ? actionItems
    : actionItems.filter(
        (item) =>
          Array.isArray(item.assignees) &&
          item.assignees.some((assignee) => assignee.id === user?.id)
      );

  const visibleMeetings = isAdmin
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

  // Calculate realistic trends based on actual data
  const inProgressTasks = visibleActionItems.filter(
    (item) => item.status === "in-progress"
  ).length;

  const notStartedTasks = visibleActionItems.filter(
    (item) => item.status === "not-started"
  ).length;

  // Calculate meaningful trends based on current data
  // For total tasks, show the percentage of active tasks (in-progress + not-started)
  const activeTasks = inProgressTasks + notStartedTasks;
  const totalTasksTrend =
    totalTasks > 0 ? Math.round((activeTasks / totalTasks) * 100) : 0;

  // For completed tasks, show the actual completion rate
  const completedTasksTrend = completionRate;

  // For overdue tasks, show the percentage of overdue tasks relative to total
  const overdueTasksTrend =
    totalTasks > 0 ? Math.round((overdueTasks / totalTasks) * 100) : 0;

  // For meetings, show the percentage of completed meetings
  const completedMeetings = visibleMeetings.filter(
    (m) => m.status === "completed"
  ).length;
  const meetingsTrend =
    totalMeetings > 0
      ? Math.round((completedMeetings / totalMeetings) * 100)
      : 0;

  return (
    <div className="space-y-2">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title={isAdmin ? t("Total Action Items") : t("My Action Items")}
          value={totalTasks.toString()}
          icon={CheckSquare}
          color="blue"
          trend={{ value: totalTasksTrend, isPositive: totalTasks > 0 }}
        />
        <StatCard
          title={isAdmin ? t("Completed Tasks") : t("My Completed Tasks")}
          value={completedTasks.toString()}
          icon={TrendingUp}
          color="green"
          trend={{ value: completedTasksTrend, isPositive: completedTasks > 0 }}
        />
        <StatCard
          title={isAdmin ? t("Overdue Tasks") : t("My Overdue Tasks")}
          value={overdueTasks.toString()}
          icon={AlertTriangle}
          color="red"
          trend={{ value: overdueTasksTrend, isPositive: false }}
        />
        <StatCard
          title={isAdmin ? t("Total Meetings") : t("My Meetings")}
          value={totalMeetings.toString()}
          icon={Calendar}
          color="teal"
          trend={{ value: meetingsTrend, isPositive: totalMeetings > 0 }}
        />
      </div>

      {/* Progress Overview */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          {t("Overall Progress")}
        </h2>
        <div className="flex items-center space-x-4">
          <div className="flex-1">
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span>{t("Task Completion Rate")}</span>
              <span className="font-medium">{completionRate}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-green-600 h-3 rounded-full transition-all duration-500"
                style={{ width: `${completionRate}%` }}
              ></div>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-gray-900">
              {completedTasks}/{totalTasks}
            </p>
            <p className="text-sm text-gray-600">{t("Tasks Completed")}</p>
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
