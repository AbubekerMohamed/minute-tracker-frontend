import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import {
  CheckSquare,
  Calendar,
  AlertTriangle,
  TrendingUp,
  Building2,
  Clock,
  PlayCircle,
  CheckCircle2,
  XCircle,
  CalendarClock,
} from "lucide-react";
import { StatCard } from "../components/Dashboard/StatCard";
import { TaskChart } from "../components/Dashboard/TaskChart";
import { RecentActivity } from "../components/Dashboard/RecentActivity";
import { ActionItem, Meeting } from "../types";
import PageLoader from "../components/Common/PageLoader";
import { authFetch } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useViewMode } from "../contexts/ViewModeContext";
import { Users } from "lucide-react";

export const Dashboard: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { viewMode } = useViewMode();
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [departments, setDepartments] = useState<
    { id: string; name: string }[]
  >([]);
  const [selectedDeptId, setSelectedDeptId] = useState<string>("__ALL__");
  const [loading, setLoading] = useState(true);

  const isSuperAdmin = Boolean((user as any)?.isSuperAdmin);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const vmParam = viewMode === "member" ? "?viewMode=member" : "";
        const [aiRes, mtRes, deptRes] = await Promise.all([
          authFetch(`/api/action-items${vmParam}`),
          authFetch(`/api/meetings${vmParam}`),
          authFetch("/api/departments/accessible"),
        ]);
        const aiJson = aiRes.ok ? await aiRes.json().catch(() => []) : [];
        const mtJson = mtRes.ok ? await mtRes.json().catch(() => []) : [];
        const deptJson = deptRes.ok ? await deptRes.json().catch(() => []) : [];
        setActionItems(Array.isArray(aiJson) ? aiJson : []);
        setMeetings(Array.isArray(mtJson) ? mtJson : []);
        setDepartments(
          Array.isArray(deptJson)
            ? deptJson.map((d: any) => ({ id: d.id, name: d.name }))
            : [],
        );
      } catch {
        setActionItems([]);
        setMeetings([]);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [viewMode]);

  // Scope data to what the current user can see.
  // In member mode the backend already filtered to pure-attendee data.
  const visibleActionItems = useMemo(
    () =>
      isSuperAdmin || viewMode === "member"
        ? actionItems
        : actionItems.filter((item) =>
            item.assignees?.some((a) => a.id === user?.id),
          ),
    [actionItems, isSuperAdmin, viewMode, user?.id],
  );

  const visibleMeetings = useMemo(
    () =>
      isSuperAdmin || viewMode === "member"
        ? meetings
        : meetings.filter((m) => m.attendees?.some((a) => a.id === user?.id)),
    [meetings, isSuperAdmin, viewMode, user?.id],
  );

  // FEAT-3: Department filter — depends on visibleActionItems / visibleMeetings, so declared after them
  const filteredByDept = useMemo(() => {
    if (selectedDeptId === "__ALL__")
      return { actionItems: visibleActionItems, meetings: visibleMeetings };
    const deptMeetingIds = new Set(
      visibleMeetings
        .filter(
          (m) =>
            (m.departmentId || (m.department as any)?.id) === selectedDeptId,
        )
        .map((m) => m.id),
    );
    return {
      actionItems: visibleActionItems.filter((ai) =>
        deptMeetingIds.has(ai.meetingId),
      ),
      meetings: visibleMeetings.filter((m) => deptMeetingIds.has(m.id)),
    };
  }, [selectedDeptId, visibleActionItems, visibleMeetings]);

  const stats = useMemo(() => {
    const source = filteredByDept.actionItems;
    const total = source.length;
    const completed = source.filter((i) => i.status === "completed").length;
    const overdue = source.filter((i) => {
      const isOverdueByStatus = i.status === "overdue";
      const isOverdueByDeadline =
        new Date(i.deadline) < new Date() && i.status !== "completed";
      return isOverdueByStatus || isOverdueByDeadline;
    }).length;
    const notStarted = source.filter((i) => i.status === "not-started").length;
    const inProgress = source.filter((i) => i.status === "in-progress").length;

    // Meeting status breakdown
    const mtSource = filteredByDept.meetings;
    const meetingStats = {
      total: mtSource.length,
      scheduled: mtSource.filter((m) => m.status === "scheduled").length,
      inProgress: mtSource.filter((m) => m.status === "in-progress").length,
      completed: mtSource.filter((m) => m.status === "completed").length,
      cancelled: mtSource.filter((m) => m.status === "cancelled").length,
    };

    return { total, completed, overdue, notStarted, inProgress, meetingStats };
  }, [filteredByDept]);

  const departmentalBreakdown = useMemo(() => {
    return departments.map((dept) => {
      // Get all meetings for this department
      const deptMeetings = visibleMeetings.filter(
        (m) => (m.departmentId || (m.department as any)?.id) === dept.id,
      );
      const deptMeetingIds = new Set(deptMeetings.map((m) => m.id));

      // Get all action items from those meetings
      const deptActionItems = visibleActionItems.filter((ai) =>
        deptMeetingIds.has(ai.meetingId),
      );

      const openTasks = deptActionItems.filter(
        (ai) => ai.status !== "completed",
      ).length;
      const totalTasks = deptActionItems.length;
      const completedTasks = deptActionItems.filter(
        (ai) => ai.status === "completed",
      ).length;
      const successRate =
        totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      const trend = successRate >= 75 ? "up" : "down";

      return {
        id: dept.id,
        name: dept.name,
        tasks: openTasks,
        totalTasks,
        completedTasks,
        meetingsCount: deptMeetings.length,
        rate: `${successRate}%`,
        trend,
      };
    });
  }, [departments, visibleMeetings, visibleActionItems]);

  if (loading) return <PageLoader />;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--theme-background)] font-sans text-[14px]">
      <main className="p-6 space-y-6 max-w-7xl mx-auto w-full">
        {/* FEAT-3: Department filter */}
        {departments.length > 0 && (
          <div className="flex items-center gap-3 flex-wrap">
            <Building2 className="h-4 w-4 text-slate-400 flex-shrink-0" />
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              {t("Filter by Department:")}
            </span>
            {viewMode === "member" && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[var(--color-primary)]/10 text-[var(--color-primary)] text-[11px] font-black uppercase tracking-wider border border-[var(--color-primary)]/20">
                <Users className="h-3 w-3" />
                {t("As Member")}
              </span>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedDeptId("__ALL__")}
                className={`px-3 py-1 rounded-[4px] text-[11px] font-bold transition-colors ${
                  selectedDeptId === "__ALL__"
                    ? "bg-[var(--color-primary)] text-white"
                    : "bg-[#F0EEE6] dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-[#E8E6DD]"
                }`}
              >
                {t("All")}
              </button>
              {departments.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setSelectedDeptId(d.id)}
                  className={`px-3 py-1 rounded-[4px] text-[11px] font-bold transition-colors ${
                    selectedDeptId === d.id
                      ? "bg-[var(--color-primary)] text-white"
                      : "bg-[#F0EEE6] dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-[#E8E6DD]"
                  }`}
                >
                  {d.name}
                </button>
              ))}
            </div>
          </div>
        )}
        {/* KPI Stat Row — task cards */}
        <div
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4"
          data-tour="dashboard-kpi"
        >
          <StatCard
            title={t("All Tasks")}
            value={stats.total.toString()}
            icon={CheckSquare}
            trend={{ value: 12, isUp: true }}
            onClick={() => navigate("/tasks")}
          />
          <StatCard
            title={t("Not Started")}
            value={stats.notStarted.toString()}
            icon={Clock}
            trend={{ value: 0, isUp: false }}
            onClick={() => navigate("/tasks?filter=Not+Started")}
          />
          <StatCard
            title={t("In Progress")}
            value={stats.inProgress.toString()}
            icon={PlayCircle}
            trend={{ value: 0, isUp: true }}
            onClick={() => navigate("/tasks?filter=In+Progress")}
          />
          <StatCard
            title={t("Completed")}
            value={stats.completed.toString()}
            icon={TrendingUp}
            trend={{ value: 8, isUp: true }}
            onClick={() => navigate("/tasks?filter=Completed")}
          />
          <StatCard
            title={t("Overdue")}
            value={stats.overdue.toString()}
            icon={AlertTriangle}
            trend={{ value: 5, isUp: false }}
            onClick={() => navigate("/tasks?filter=Overdue")}
          />
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-12 gap-6">
          {/* Primary Charts (8-column) */}
          <div
            className="col-span-12 lg:col-span-8 space-y-6"
            data-tour="dashboard-chart"
          >
            <div className="bg-[var(--theme-surface)] rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm p-4">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-slate-800 dark:text-white uppercase text-[12px] tracking-widest">
                  {t("Task Performance Analysis")}
                </h3>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-[var(--theme-primary)]"></div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      {t("Total")}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 ml-3">
                    <div className="w-2.5 h-2.5 rounded-full bg-slate-400"></div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      {t("Not Started")}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 ml-3">
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-500"></div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      {t("In Progress")}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 ml-3">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      {t("Completed")}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 ml-3">
                    <div className="w-2.5 h-2.5 rounded-full bg-rose-500"></div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      {t("Overdue")}
                    </span>
                  </div>
                </div>
              </div>
              <div className="h-[320px]">
                <TaskChart actionItems={filteredByDept.actionItems} />
              </div>
            </div>

            {/* Performance Metrics Table / Grid */}
            <div className="bg-[var(--theme-surface)] rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-[#FAF9F5]/50 dark:bg-slate-900/50">
                <h3 className="font-bold text-slate-800 dark:text-white uppercase text-[12px] tracking-widest">
                  {t("Departmental Breakdown")}
                </h3>
                <button
                  onClick={() => navigate("/departments")}
                  className="text-[11px] font-black text-[var(--theme-primary)] uppercase tracking-wider hover:underline"
                >
                  {t("View All")}
                </button>
              </div>
              <div className="p-0 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[var(--theme-surface)] dark:bg-slate-800 text-slate-400 dark:text-slate-500 text-[11px] font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="px-4 py-3 font-semibold">
                        {t("Department")}
                      </th>
                      <th className="px-4 py-3 font-semibold">
                        {t("Open Tasks")}
                      </th>
                      <th className="px-4 py-3 font-semibold">
                        {t("Meetings")}
                      </th>
                      <th className="px-4 py-3 font-semibold">
                        {t("Success Rate")}
                      </th>
                      <th className="px-4 py-3 font-semibold">{t("Trend")}</th>
                    </tr>
                  </thead>
                  <tbody className="text-[13px] divide-y divide-slate-100 dark:divide-slate-800">
                    {departmentalBreakdown.length > 0 ? (
                      departmentalBreakdown.map((row) => (
                        <tr
                          key={row.id}
                          onClick={() =>
                            navigate(`/departments/${row.id}/overview`)
                          }
                          className="group hover:bg-[#FAF9F5] dark:hover:bg-slate-700/30 transition-colors cursor-pointer"
                        >
                          <td className="px-4 py-3 font-bold text-slate-700 dark:text-slate-300">
                            {row.name}
                          </td>
                          <td className="px-4 py-3">{row.tasks}</td>
                          <td className="px-4 py-3 text-slate-500">
                            {row.meetingsCount}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-24 h-1.5 bg-[#F0EEE6] dark:bg-slate-700 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[var(--theme-primary)]"
                                  style={{ width: row.rate }}
                                ></div>
                              </div>
                              <span className="font-bold text-[11px] text-slate-600 dark:text-slate-400">
                                {row.rate}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={
                                row.trend === "up"
                                  ? "text-emerald-500"
                                  : "text-rose-500"
                              }
                            >
                              {row.trend === "up" ? (
                                <TrendingUp className="h-4 w-4" />
                              ) : (
                                <TrendingUp className="h-4 w-4 rotate-180" />
                              )}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-8 text-center text-slate-400"
                        >
                          {t("No departments available")}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Activity Feed (4-column) */}
          <div
            className="col-span-12 lg:col-span-4"
            data-tour="dashboard-activity"
          >
            <RecentActivity />
          </div>
        </div>
        {/* Meetings status card — wide, primary-bordered */}
        <div
          className="rounded-[6px] border-2 border-[var(--color-primary)]/40 bg-[var(--theme-surface)] dark:bg-slate-800 shadow-sm overflow-hidden"
          data-tour="dashboard-meetings"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3 bg-[var(--color-primary)]/5 dark:bg-[var(--color-primary)]/10 border-b border-[var(--color-primary)]/20">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[var(--color-primary)]" />
              <h3 className="text-[12px] font-black text-slate-700 dark:text-white uppercase tracking-widest">
                {t("Meetings Overview")}
              </h3>
            </div>
            <button
              onClick={() => navigate("/meetings")}
              className="text-[11px] font-black text-[var(--color-primary)] uppercase tracking-wider hover:underline"
            >
              {t("View All")}
            </button>
          </div>

          {/* Status columns */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-slate-100 dark:divide-slate-700">
            {/* Scheduled */}
            <button
              onClick={() => navigate("/meetings")}
              className="flex flex-col items-center gap-2 px-4 py-5 hover:bg-blue-50/60 dark:hover:bg-blue-900/10 transition-colors group"
            >
              <div className="p-2.5 rounded-[6px] bg-blue-50 dark:bg-blue-900/30 group-hover:scale-110 transition-transform">
                <Calendar className="h-5 w-5 text-blue-500" />
              </div>
              <span className="text-[26px] font-black text-slate-800 dark:text-white leading-none">
                {stats.meetingStats.scheduled}
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                {t("Scheduled")}
              </span>
              {/* thin accent bar */}
              <div className="w-8 h-0.5 rounded-full bg-blue-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>

            {/* In Progress */}
            <button
              onClick={() => navigate("/meetings")}
              className="flex flex-col items-center gap-2 px-4 py-5 hover:bg-amber-50/60 dark:hover:bg-amber-900/10 transition-colors group"
            >
              <div className="p-2.5 rounded-[6px] bg-amber-50 dark:bg-amber-900/30 group-hover:scale-110 transition-transform">
                <PlayCircle className="h-5 w-5 text-amber-500" />
              </div>
              <span className="text-[26px] font-black text-slate-800 dark:text-white leading-none">
                {stats.meetingStats.inProgress}
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                {t("In Progress")}
              </span>
              <div className="w-8 h-0.5 rounded-full bg-amber-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>

            {/* Completed */}
            <button
              onClick={() => navigate("/meetings")}
              className="flex flex-col items-center gap-2 px-4 py-5 hover:bg-emerald-50/60 dark:hover:bg-emerald-900/10 transition-colors group"
            >
              <div className="p-2.5 rounded-[6px] bg-emerald-50 dark:bg-emerald-900/30 group-hover:scale-110 transition-transform">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              </div>
              <span className="text-[26px] font-black text-slate-800 dark:text-white leading-none">
                {stats.meetingStats.completed}
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                {t("Completed")}
              </span>
              <div className="w-8 h-0.5 rounded-full bg-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>

            {/* Cancelled */}
            <button
              onClick={() => navigate("/meetings")}
              className="flex flex-col items-center gap-2 px-4 py-5 hover:bg-rose-50/60 dark:hover:bg-rose-900/10 transition-colors group"
            >
              <div className="p-2.5 rounded-[6px] bg-rose-50 dark:bg-rose-900/30 group-hover:scale-110 transition-transform">
                <XCircle className="h-5 w-5 text-rose-400" />
              </div>
              <span className="text-[26px] font-black text-slate-800 dark:text-white leading-none">
                {stats.meetingStats.cancelled}
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                {t("Cancelled")}
              </span>
              <div className="w-8 h-0.5 rounded-full bg-rose-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          </div>

          {/* Total bar */}
          <div className="px-5 py-2.5 border-t border-[var(--color-primary)]/10 bg-[var(--color-primary)]/5 dark:bg-[var(--color-primary)]/10 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {t("Total Meetings")}
            </span>
            <span className="text-[13px] font-black text-[var(--color-primary)]">
              {stats.meetingStats.total}
            </span>
          </div>
        </div>
      </main>
    </div>
  );
};
