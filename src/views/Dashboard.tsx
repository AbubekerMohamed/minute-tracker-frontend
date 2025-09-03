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

export const Dashboard: React.FC = () => {
  const { t } = useTranslation();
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

  const totalTasks = actionItems.length;
  const completedTasks = actionItems.filter(
    (item) => item.status === "completed"
  ).length;
  const overdueTasks = actionItems.filter(
    (item) => item.status === "overdue"
  ).length;
  const totalMeetings = meetings.length;

  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="space-y-2">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title={t("Total Action Items")}
          value={totalTasks.toString()}
          icon={CheckSquare}
          color="blue"
          trend={{ value: 12, isPositive: true }}
        />
        <StatCard
          title={t("Completed Tasks")}
          value={completedTasks.toString()}
          icon={TrendingUp}
          color="green"
          trend={{ value: 8, isPositive: true }}
        />
        <StatCard
          title={t("Overdue Tasks")}
          value={overdueTasks.toString()}
          icon={AlertTriangle}
          color="red"
          trend={{ value: 2, isPositive: false }}
        />
        <StatCard
          title={t("Total Meetings")}
          value={totalMeetings.toString()}
          icon={Calendar}
          color="teal"
          trend={{ value: 5, isPositive: true }}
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
      <TaskChart />

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <UpcomingDeadlines />
        <RecentActivity />
      </div>
    </div>
  );
};
