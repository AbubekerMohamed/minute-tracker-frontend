import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Building2,
  CheckSquare,
  Calendar,
  AlertTriangle,
  TrendingUp,
  Clock,
  PlayCircle,
  CheckCircle2,
  XCircle,
  CalendarClock,
  BarChart3,
  ExternalLink,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { authFetch } from "../services/api";
import { ActionItem, Meeting } from "../types";
import PageLoader from "../components/Common/PageLoader";
import { useViewMode } from "../contexts/ViewModeContext";
import { Users } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  "not-started": "#94a3b8",
  "in-progress": "#f59e0b",
  completed: "#10b981",
  overdue: "#f43f5e",
};

const MEETING_STATUS_META = {
  scheduled: {
    label: "Scheduled",
    color: "text-blue-500",
    bg: "bg-blue-50 dark:bg-blue-900/30",
    icon: Calendar,
  },
  "in-progress": {
    label: "In Progress",
    color: "text-amber-500",
    bg: "bg-amber-50 dark:bg-amber-900/30",
    icon: PlayCircle,
  },
  completed: {
    label: "Completed",
    color: "text-emerald-500",
    bg: "bg-emerald-50 dark:bg-emerald-900/30",
    icon: CheckCircle2,
  },
  cancelled: {
    label: "Cancelled",
    color: "text-rose-400",
    bg: "bg-rose-50 dark:bg-rose-900/30",
    icon: XCircle,
  },
};

const SmartLinkButton: React.FC<{
  label: string;
  count: number;
  onClick: () => void;
  colorClass: string;
}> = ({ label, count, onClick, colorClass }) => (
  <button
    onClick={onClick}
    className={`flex items-center justify-between gap-4 px-4 py-3 rounded-[6px] border transition-all hover:shadow-md active:scale-95 ${colorClass}`}
  >
    <span className="text-[12px] font-bold uppercase tracking-wider">
      {label}
    </span>
    <div className="flex items-center gap-1.5">
      <span className="text-[20px] font-black leading-none">{count}</span>
      <ExternalLink className="h-3.5 w-3.5 opacity-60" />
    </div>
  </button>
);

const DepartmentOverview: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { viewMode } = useViewMode();

  const [deptName, setDeptName] = useState<string>("");
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    const vmParam = viewMode === "member" ? "?viewMode=member" : "";
    Promise.all([
      authFetch(`/api/departments/${id}`),
      authFetch(`/api/action-items${vmParam}`),
      authFetch(`/api/meetings${vmParam}`),
    ])
      .then(async ([dRes, aiRes, mtRes]) => {
        const dJson = dRes.ok ? await dRes.json().catch(() => null) : null;
        const aiJson = aiRes.ok ? await aiRes.json().catch(() => []) : [];
        const mtJson = mtRes.ok ? await mtRes.json().catch(() => []) : [];
        setDeptName(dJson?.name ?? "Department");
        setActionItems(Array.isArray(aiJson) ? aiJson : []);
        setMeetings(Array.isArray(mtJson) ? mtJson : []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id, viewMode]);

  // Filter to this department's meetings
  const deptMeetings = useMemo(
    () =>
      meetings.filter(
        (m) => (m.departmentId || (m.department as any)?.id) === id,
      ),
    [meetings, id],
  );

  const deptMeetingIds = useMemo(
    () => new Set(deptMeetings.map((m) => m.id)),
    [deptMeetings],
  );

  // Filter action items to those belonging to this department's meetings
  const deptActionItems = useMemo(
    () => actionItems.filter((ai) => deptMeetingIds.has(ai.meetingId)),
    [actionItems, deptMeetingIds],
  );

  // Task distribution stats
  const taskStats = useMemo(() => {
    const total = deptActionItems.length;
    const notStarted = deptActionItems.filter(
      (i) => i.status === "not-started",
    ).length;
    const inProgress = deptActionItems.filter(
      (i) => i.status === "in-progress",
    ).length;
    const completed = deptActionItems.filter(
      (i) => i.status === "completed",
    ).length;
    const overdue = deptActionItems.filter((i) => {
      return (
        i.status === "overdue" ||
        (new Date(i.deadline) < new Date() && i.status !== "completed")
      );
    }).length;
    return { total, notStarted, inProgress, completed, overdue };
  }, [deptActionItems]);

  // Meeting stats
  const meetingStats = useMemo(() => {
    const total = deptMeetings.length;
    const scheduled = deptMeetings.filter(
      (m) => m.status === "scheduled",
    ).length;
    const inProgress = deptMeetings.filter(
      (m) => m.status === "in-progress",
    ).length;
    const completed = deptMeetings.filter(
      (m) => m.status === "completed",
    ).length;
    const cancelled = deptMeetings.filter(
      (m) => m.status === "cancelled",
    ).length;
    return { total, scheduled, inProgress, completed, cancelled };
  }, [deptMeetings]);

  const chartData = [
    { name: t("Total"), value: taskStats.total },
    { name: t("Not Started"), value: taskStats.notStarted },
    { name: t("In Progress"), value: taskStats.inProgress },
    { name: t("Completed"), value: taskStats.completed },
    { name: t("Overdue"), value: taskStats.overdue },
  ];

  const chartColors = [
    "var(--color-primary)",
    "#94a3b8",
    "#f59e0b",
    "#10b981",
    "#f43f5e",
  ];

  const successRate =
    taskStats.total > 0
      ? Math.round((taskStats.completed / taskStats.total) * 100)
      : 0;

  if (loading) return <PageLoader />;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--theme-background)]">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-[var(--form-bg)] border-b border-slate-200 dark:border-slate-700 px-4 py-2 flex items-center gap-3 shadow-sm">
        <button
          onClick={() => navigate(-1)}
          className="p-1.5 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <Building2 className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
        <h1 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-tight">
          {deptName}
        </h1>
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider ml-1">
          — {t("Overview")}
        </span>
        {viewMode === "member" && (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[var(--color-primary)]/10 text-[var(--color-primary)] text-[11px] font-black uppercase tracking-wider border border-[var(--color-primary)]/20 ml-2">
            <Users className="h-3 w-3" />
            {t("As Member")}
          </span>
        )}
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => navigate(`/departments/${id}/analytics`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[11px] font-bold text-[var(--color-primary)] border border-[var(--color-primary)]/30 hover:bg-[var(--color-primary)]/5 transition-colors"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            {t("Analytics")}
          </button>
          <button
            onClick={() => navigate(`/departments/${id}/details`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[11px] font-bold text-slate-500 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            {t("Manage")}
          </button>
        </div>
      </div>

      <div className="p-6 space-y-6 max-w-6xl mx-auto w-full">
        {/* Smart Link Buttons — task quick-nav */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <SmartLinkButton
            label={t("All Tasks")}
            count={taskStats.total}
            onClick={() => navigate("/tasks")}
            colorClass="bg-[var(--theme-surface)] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-[var(--color-primary)]"
          />
          <SmartLinkButton
            label={t("Not Started")}
            count={taskStats.notStarted}
            onClick={() => navigate("/tasks?filter=Not+Started")}
            colorClass="bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-400"
          />
          <SmartLinkButton
            label={t("In Progress")}
            count={taskStats.inProgress}
            onClick={() => navigate("/tasks?filter=In+Progress")}
            colorClass="bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 hover:border-amber-500"
          />
          <SmartLinkButton
            label={t("Completed")}
            count={taskStats.completed}
            onClick={() => navigate("/tasks?filter=Completed")}
            colorClass="bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:border-emerald-500"
          />
          <SmartLinkButton
            label={t("Overdue")}
            count={taskStats.overdue}
            onClick={() => navigate("/tasks?filter=Overdue")}
            colorClass="bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:border-rose-500"
          />
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-12 gap-6">
          {/* Task distribution chart — 8 cols */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            <div className="bg-[var(--theme-surface)] rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm p-5">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-bold text-slate-800 dark:text-white uppercase text-[12px] tracking-widest">
                  {t("Task Distribution")}
                </h3>
                {/* Legend */}
                <div className="flex flex-wrap items-center gap-3">
                  {chartData.map((d, i) => (
                    <div key={d.name} className="flex items-center gap-1.5">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: chartColors[i] }}
                      />
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        {d.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    barSize={40}
                  >
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 11, fontWeight: 600 }}
                      dy={10}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#64748b", fontSize: 11, fontWeight: 600 }}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(0,0,0,0.02)" }}
                      contentStyle={{
                        borderRadius: "6px",
                        border: "1px solid var(--border-input, #e2e8f0)",
                        backgroundColor: "var(--theme-surface, #ffffff)",
                        boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                        fontSize: "12px",
                        fontWeight: "bold",
                        color: "var(--text-main, #0f172a)",
                      }}
                    />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {chartData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={chartColors[index % chartColors.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Completion rate bar */}
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    {t("Completion Rate")}
                  </span>
                  <span className="text-[13px] font-black text-[var(--color-primary)]">
                    {successRate}%
                  </span>
                </div>
                <div className="w-full h-2 bg-[#F0EEE6] dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[var(--color-primary)] transition-all duration-700"
                    style={{ width: `${successRate}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Meetings list */}
            <div className="bg-[var(--theme-surface)] rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-[#FAF9F5]/50 dark:bg-slate-900/50">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  <h3 className="font-bold text-slate-800 dark:text-white uppercase text-[12px] tracking-widest">
                    {t("Meetings")}
                    <span className="ml-2 text-[11px] text-slate-400 font-bold">
                      ({meetingStats.total})
                    </span>
                  </h3>
                </div>
                <button
                  onClick={() => navigate("/meetings")}
                  className="text-[11px] font-black text-[var(--color-primary)] uppercase tracking-wider hover:underline"
                >
                  {t("View All")}
                </button>
              </div>

              {deptMeetings.length === 0 ? (
                <div className="px-4 py-8 text-center text-slate-400 text-[13px]">
                  {t("No meetings found")}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[400px] overflow-y-auto">
                  {deptMeetings.map((meeting) => {
                    const meta =
                      MEETING_STATUS_META[meeting.status] ??
                      MEETING_STATUS_META.scheduled;
                    const StatusIcon = meta.icon;
                    const taskCount = actionItems.filter(
                      (ai) => ai.meetingId === meeting.id,
                    ).length;
                    return (
                      <div
                        key={meeting.id}
                        onClick={() => navigate(`/meetings/${meeting.id}`)}
                        className="flex items-center justify-between px-4 py-3 hover:bg-[#FAF9F5] dark:hover:bg-slate-700/30 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`p-1.5 rounded-[4px] ${meta.bg} shrink-0`}
                          >
                            <StatusIcon
                              className={`h-3.5 w-3.5 ${meta.color}`}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[13px] font-bold text-slate-800 dark:text-white truncate">
                              {meeting.title || t("Untitled")}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {meeting.reference && (
                                <span className="mr-2">
                                  #{meeting.reference}
                                </span>
                              )}
                              {meeting.startTime
                                ? new Date(
                                    meeting.startTime,
                                  ).toLocaleDateString()
                                : ""}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0 ml-3">
                          <div className="flex items-center gap-1 text-[11px] text-slate-400 font-bold">
                            <CheckSquare className="h-3 w-3" />
                            {taskCount}
                          </div>
                          <span
                            className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${meta.bg} ${meta.color}`}
                          >
                            {t(meta.label)}
                          </span>
                          <ExternalLink className="h-3.5 w-3.5 text-slate-300 group-hover:text-[var(--color-primary)] transition-colors" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Meeting status summary — 4 cols */}
          <div className="col-span-12 lg:col-span-4 space-y-4">
            {/* Meeting status tiles */}
            <div className="bg-[var(--theme-surface)] rounded-[6px] border-2 border-[var(--color-primary)]/40 shadow-sm overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 bg-[var(--color-primary)]/5 border-b border-[var(--color-primary)]/20">
                <CalendarClock className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                <h3 className="text-[11px] font-black text-slate-700 dark:text-white uppercase tracking-widest">
                  {t("Meetings Overview")}
                </h3>
              </div>
              <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 dark:divide-slate-700">
                {(
                  [
                    "scheduled",
                    "in-progress",
                    "completed",
                    "cancelled",
                  ] as const
                ).map((status) => {
                  const meta = MEETING_STATUS_META[status];
                  const StatusIcon = meta.icon;
                  const count =
                    meetingStats[
                      status === "in-progress" ? "inProgress" : status
                    ];
                  return (
                    <button
                      key={status}
                      onClick={() => navigate("/meetings")}
                      className="flex flex-col items-center gap-1.5 px-3 py-4 hover:bg-slate-50/60 dark:hover:bg-slate-700/20 transition-colors group"
                    >
                      <div
                        className={`p-2 rounded-[6px] ${meta.bg} group-hover:scale-110 transition-transform`}
                      >
                        <StatusIcon className={`h-4 w-4 ${meta.color}`} />
                      </div>
                      <span className="text-[22px] font-black text-slate-800 dark:text-white leading-none">
                        {count}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">
                        {t(meta.label)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="px-4 py-2 border-t border-[var(--color-primary)]/10 bg-[var(--color-primary)]/5 flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  {t("Total Meetings")}
                </span>
                <span className="text-[13px] font-black text-[var(--color-primary)]">
                  {meetingStats.total}
                </span>
              </div>
            </div>

            {/* Task summary tiles */}
            <div className="bg-[var(--theme-surface)] rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 bg-[#FAF9F5]/50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
                <CheckSquare className="h-3.5 w-3.5 text-slate-400" />
                <h3 className="text-[11px] font-black text-slate-700 dark:text-white uppercase tracking-widest">
                  {t("Task Summary")}
                </h3>
              </div>
              <div className="p-3 space-y-2">
                {[
                  {
                    label: t("Not Started"),
                    count: taskStats.notStarted,
                    color: "#94a3b8",
                    icon: Clock,
                    nav: "/tasks?filter=Not+Started",
                  },
                  {
                    label: t("In Progress"),
                    count: taskStats.inProgress,
                    color: "#f59e0b",
                    icon: PlayCircle,
                    nav: "/tasks?filter=In+Progress",
                  },
                  {
                    label: t("Completed"),
                    count: taskStats.completed,
                    color: "#10b981",
                    icon: CheckCircle2,
                    nav: "/tasks?filter=Completed",
                  },
                  {
                    label: t("Overdue"),
                    count: taskStats.overdue,
                    color: "#f43f5e",
                    icon: AlertTriangle,
                    nav: "/tasks?filter=Overdue",
                  },
                ].map(({ label, count, color, icon: Icon, nav }) => (
                  <button
                    key={label}
                    onClick={() => navigate(nav)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-[4px] hover:bg-[#FAF9F5] dark:hover:bg-slate-700/30 transition-colors group"
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="h-3.5 w-3.5" style={{ color }} />
                      <span className="text-[12px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
                        {label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="text-[15px] font-black"
                        style={{ color }}
                      >
                        {count}
                      </span>
                      <ExternalLink className="h-3 w-3 text-slate-300 group-hover:text-slate-500 transition-colors" />
                    </div>
                  </button>
                ))}
              </div>
              <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-[#FAF9F5]/50 dark:bg-slate-900/50 flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  {t("All Tasks")}
                </span>
                <span className="text-[13px] font-black text-slate-600 dark:text-slate-300">
                  {taskStats.total}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DepartmentOverview;
