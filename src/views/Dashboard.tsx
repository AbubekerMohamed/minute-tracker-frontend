import React, { useEffect, useMemo, useState } from "react";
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
  const backendBaseUrl = "";
  const [ownedDepartmentIds, setOwnedDepartmentIds] = useState<string[]>([]);
  const [ownedDepartments, setOwnedDepartments] = useState<
    { id: string; name?: string }[]
  >([]);
  const [deptLoading, setDeptLoading] = useState<boolean>(true);
  const [selectedOwnedDeptId, setSelectedOwnedDeptId] = useState<string>("");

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

  // Determine owned departments (ids + names)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setDeptLoading(true);
        const accessibleRes = await authFetch("/api/departments/accessible");
        const accessible = accessibleRes.ok ? await accessibleRes.json() : [];
        const idToName = new Map<string, string | undefined>();
        const ids: string[] = Array.isArray(accessible)
          ? (accessible
              .map((d: unknown) => {
                if (!d || typeof d !== "object") return null;
                const id = (d as { id?: unknown }).id;
                const name = (d as { name?: unknown }).name;
                if (typeof id === "string") {
                  idToName.set(id, typeof name === "string" ? name : undefined);
                  return id;
                }
                return null;
              })
              .filter(Boolean) as string[])
          : [];
        const roles = await Promise.all(
          ids.map(async (id) => {
            const r = await authFetch(`/api/departments/${id}/my-role`);
            const body = r.ok ? await r.json().catch(() => null) : null;
            const role =
              body && typeof body === "object"
                ? (body as { role?: string }).role
                : undefined;
            return { id, role } as { id: string; role?: string };
          })
        );
        const owned = roles.filter((x) => x.role === "owner");
        if (!cancelled) {
          setOwnedDepartmentIds(owned.map((x) => x.id));
          setOwnedDepartments(
            owned.map((x) => ({ id: x.id, name: idToName.get(x.id) }))
          );
        }
      } catch {
        if (!cancelled) {
          setOwnedDepartmentIds([]);
          setOwnedDepartments([]);
        }
      } finally {
        if (!cancelled) setDeptLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Avoid early-returns to keep hook order stable; render loader inline below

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

  // Owner-scoped data (aggregate across owned departments or single selected)
  const meetingIdToDepartmentId = useMemo(() => {
    const map = new Map<string, string | undefined>();
    for (const m of meetings) map.set(m.id, m.departmentId || m.department?.id);
    return map;
  }, [meetings]);

  const ownedDeptActionItems = useMemo(() => {
    if (!ownedDepartmentIds.length) return [] as ActionItem[];
    const ownedSet = new Set(ownedDepartmentIds);
    return actionItems.filter((ai) => {
      const deptId = meetingIdToDepartmentId.get(ai.meetingId);
      return deptId ? ownedSet.has(deptId) : false;
    });
  }, [actionItems, meetingIdToDepartmentId, ownedDepartmentIds]);

  const ownedDeptMeetings = useMemo(() => {
    if (!ownedDepartmentIds.length) return [] as Meeting[];
    const ownedSet = new Set(ownedDepartmentIds);
    return meetings.filter((m) => {
      const deptId = m.departmentId || m.department?.id;
      return deptId ? ownedSet.has(deptId) : false;
    });
  }, [meetings, ownedDepartmentIds]);

  const filteredOwnedDeptActionItems = useMemo(() => {
    if (!selectedOwnedDeptId) return ownedDeptActionItems;
    return ownedDeptActionItems.filter((ai) => {
      const deptId = meetingIdToDepartmentId.get(ai.meetingId);
      return deptId === selectedOwnedDeptId;
    });
  }, [ownedDeptActionItems, meetingIdToDepartmentId, selectedOwnedDeptId]);

  const filteredOwnedDeptMeetings = useMemo(() => {
    if (!selectedOwnedDeptId) return ownedDeptMeetings;
    return ownedDeptMeetings.filter((m) => {
      const deptId = m.departmentId || m.department?.id;
      return deptId === selectedOwnedDeptId;
    });
  }, [ownedDeptMeetings, selectedOwnedDeptId]);

  const ownerTotalTasks = filteredOwnedDeptActionItems.length;
  const ownerCompletedTasks = filteredOwnedDeptActionItems.filter(
    (i) => i.status === "completed"
  ).length;
  const ownerOverdueTasks = filteredOwnedDeptActionItems.filter((item) => {
    const isOverdueByStatus = item.status === "overdue";
    const isOverdueByDeadline =
      new Date(item.deadline) < new Date() && item.status !== "completed";
    return isOverdueByStatus || isOverdueByDeadline;
  }).length;
  const ownerTotalMeetings = filteredOwnedDeptMeetings.length;
  // Note: ownerCompletionRate currently not displayed; compute later if needed

  return (
    <div className="space-y-2 bg-white dark:bg-gray-800">
      {loading && <AppLoader />}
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
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-300 mb-3">
            {t("My Upcoming Deadlines")}
          </h3>
          <UpcomingDeadlines actionItems={visibleActionItems} />
        </div>
        <RecentActivity />
      </div>
      {/* Owner Department Selector and Stats */}
      {!deptLoading && ownedDepartments.length > 0 && (
        <div className="bg-teal-50 dark:bg-teal-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-50">
              {t("My Departments Overview")}
            </h2>
            {ownedDepartments.length > 1 && (
              <div className="flex items-center gap-3">
                <label className="text-sm text-gray-700 dark:text-gray-300">
                  {t("Department")}
                </label>
                <select
                  value={selectedOwnedDeptId}
                  onChange={(e) => setSelectedOwnedDeptId(e.target.value)}
                  className="border rounded px-2 py-1 text-sm dark:bg-gray-700 dark:text-gray-300"
                >
                  <option value="">{t("All")}</option>
                  {ownedDepartments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name || d.id}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title={t("Dept Action Items")}
              value={ownerTotalTasks.toString()}
              icon={CheckSquare}
              color="blue"
            />
            <StatCard
              title={t("Dept Completed Tasks")}
              value={ownerCompletedTasks.toString()}
              icon={TrendingUp}
              color="green"
            />
            <StatCard
              title={t("Dept Overdue Tasks")}
              value={ownerOverdueTasks.toString()}
              icon={AlertTriangle}
              color="red"
            />
            <StatCard
              title={t("Dept Meetings")}
              value={ownerTotalMeetings.toString()}
              icon={Calendar}
              color="teal"
            />
          </div>
          {/* Dept Overall Progress */}
          <div className="mt-6 bg-white dark:bg-gray-900 rounded-xl border border-teal-200 dark:border-teal-700 p-4">
            <h3 className="text-lg font-semibold text-teal-800 dark:text-teal-300 mb-3">
              {t("Department Overall Progress")}
            </h3>
            <div className="flex items-center space-x-4">
              <div className="flex-1">
                <div className="flex justify-between text-sm text-teal-800 dark:text-teal-300 mb-2">
                  <span>{t("Task Completion Rate")}</span>
                  <span className="font-medium">
                    {ownerTotalTasks > 0
                      ? Math.round(
                          (ownerCompletedTasks / ownerTotalTasks) * 100
                        )
                      : 0}
                    %
                  </span>
                </div>
                <div className="w-full bg-teal-100 dark:bg-teal-950 rounded-full h-3">
                  <div
                    className="bg-teal-600 h-3 rounded-full transition-all duration-500"
                    style={{
                      width: `${
                        ownerTotalTasks > 0
                          ? Math.round(
                              (ownerCompletedTasks / ownerTotalTasks) * 100
                            )
                          : 0
                      }%`,
                    }}
                  ></div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-teal-800 dark:text-teal-200">
                  {ownerCompletedTasks}/{ownerTotalTasks}
                </p>
                <p className="text-sm text-teal-700 dark:text-teal-300">
                  {t("Dept Tasks Completed")}
                </p>
              </div>
            </div>
          </div>

          {/* Owner Task Chart */}
          <div className="mt-6 bg-white dark:bg-gray-900 rounded-xl border border-teal-200 dark:border-teal-700 p-4">
            <h3 className="text-lg font-semibold text-teal-800 dark:text-teal-300 mb-3">
              {t("Department Task Distribution")}
            </h3>
            <TaskChart actionItems={filteredOwnedDeptActionItems} />
          </div>

          {/* Department Bottom Row */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-teal-200 dark:border-teal-700 p-4">
              <h3 className="text-lg font-semibold text-teal-800 dark:text-teal-300 mb-3">
                {t("Upcoming Dept Deadlines")}
              </h3>
              <UpcomingDeadlines actionItems={filteredOwnedDeptActionItems} />
            </div>
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-teal-200 dark:border-teal-700 p-4">
              <h3 className="text-lg font-semibold text-teal-800 dark:text-teal-300 mb-3">
                {t("Department Recent Activity")}
              </h3>
              {(() => {
                const items = [
                  ...filteredOwnedDeptActionItems.map((i) => ({
                    id: `ai-${i.id}`,
                    type: "action-item" as const,
                    title: i.description,
                    date: new Date(i.updatedAt || i.createdAt),
                    href: `/actions/${i.id}`,
                  })),
                  ...filteredOwnedDeptMeetings.map((m) => ({
                    id: `mt-${m.id}`,
                    type: "meeting" as const,
                    title: m.title,
                    date: new Date(m.updatedAt || m.createdAt),
                    href: `/meetings/${m.id}`,
                  })),
                ]
                  .sort((a, b) => b.date.getTime() - a.date.getTime())
                  .slice(0, 5);
                return items.length ? (
                  <ul className="space-y-3">
                    {items.map((it) => (
                      <li key={it.id}>
                        <button
                          type="button"
                          onClick={() => (window.location.href = it.href)}
                          className="w-full text-left border-l-4 hover:bg-teal-100 border-teal-500 pl-4 py-2"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <p className="text-sm font-medium text-gray-900 dark:text-gray-100 line-clamp-2">
                                {it.title}
                              </p>
                              <div className="flex items-center space-x-4 mt-2">
                                <span className="inline-block px-2 py-0.5 rounded-full text-xs bg-teal-100 text-teal-800 dark:bg-teal-800 dark:text-teal-100">
                                  {it.type === "action-item"
                                    ? t("Action")
                                    : t("Meeting")}
                                </span>
                                <span className="text-xs text-gray-600 dark:text-gray-300">
                                  {it.date.toLocaleString()}
                                </span>
                              </div>
                            </div>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-sm text-teal-700 dark:text-teal-300">
                    {t("No recent department activity")}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
