import React, { useEffect, useMemo, useState } from "react";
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
  const [ownedDepartmentIds, setOwnedDepartmentIds] = useState<string[]>([]);
  const [ownedDepartments, setOwnedDepartments] = useState<
    { id: string; name?: string }[]
  >([]);
  const [deptLoading, setDeptLoading] = useState<boolean>(true);
  const [selectedOwnedDeptId, setSelectedOwnedDeptId] = useState<string>("");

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

  // Determine which departments the current user owns
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setDeptLoading(true);
        const accessibleRes = await authFetch("/api/departments/accessible");
        const accessible = accessibleRes.ok ? await accessibleRes.json() : [];
        const ids: string[] = Array.isArray(accessible)
          ? (accessible
              .map((d: unknown) =>
                d &&
                typeof d === "object" &&
                (d as { id?: unknown }).id &&
                typeof (d as { id?: unknown }).id === "string"
                  ? ((d as { id: string }).id as string)
                  : null
              )
              .filter(Boolean) as string[])
          : [];
        // Build quick map for id -> name from accessible response
        const idToName = new Map<string, string | undefined>();
        if (Array.isArray(accessible)) {
          for (const d of accessible) {
            if (d && typeof d === "object") {
              const id = (d as { id?: unknown }).id;
              const name = (d as { name?: unknown }).name;
              if (typeof id === "string")
                idToName.set(id, typeof name === "string" ? name : undefined);
            }
          }
        }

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

  // Render loader within JSX to avoid conditional hook ordering warnings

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

  // Map meetingId -> departmentId for quick lookups
  const meetingIdToDepartmentId = useMemo(() => {
    const map = new Map<string, string | undefined>();
    for (const m of meetings) {
      map.set(m.id, m.departmentId || m.department?.id);
    }
    return map;
  }, [meetings]);

  // Action items belonging to owned departments (for owners' team performance)
  const ownedDeptActionItems = useMemo(() => {
    if (!ownedDepartmentIds.length) return [] as ActionItem[];
    const ownedSet = new Set(ownedDepartmentIds);
    return actionItems.filter((ai) => {
      const deptId = meetingIdToDepartmentId.get(ai.meetingId);
      return deptId ? ownedSet.has(deptId) : false;
    });
  }, [actionItems, meetingIdToDepartmentId, ownedDepartmentIds]);

  // Optionally filter by selected department
  const filteredOwnedDeptActionItems = useMemo(() => {
    if (!selectedOwnedDeptId) return ownedDeptActionItems;
    return ownedDeptActionItems.filter((ai) => {
      const deptId = meetingIdToDepartmentId.get(ai.meetingId);
      return deptId === selectedOwnedDeptId;
    });
  }, [ownedDeptActionItems, meetingIdToDepartmentId, selectedOwnedDeptId]);

  // Meetings belonging to owned departments (for owners' downloadable reports)
  const ownedDeptMeetings = useMemo(() => {
    if (!ownedDepartmentIds.length) return [] as Meeting[];
    const ownedSet = new Set(ownedDepartmentIds);
    return meetings.filter((m) => {
      const deptId = m.departmentId || m.department?.id;
      return deptId ? ownedSet.has(deptId) : false;
    });
  }, [meetings, ownedDepartmentIds]);

  const filteredOwnedDeptMeetings = useMemo(() => {
    if (!selectedOwnedDeptId) return ownedDeptMeetings;
    return ownedDeptMeetings.filter((m) => {
      const deptId = m.departmentId || m.department?.id;
      return deptId === selectedOwnedDeptId;
    });
  }, [ownedDeptMeetings, selectedOwnedDeptId]);

  // User workload analysis - show all users for super admin, otherwise only current user
  const userWorkload = isSuperAdmin
    ? users
        .map((u) => {
          const assignedTasks = actionItems.filter(
            (item: ActionItem) =>
              Array.isArray(item.assignees) &&
              item.assignees.some((assignee) => assignee.id === u.id)
          );
          const completedByUser = assignedTasks.filter(
            (item: ActionItem) => item.status === "completed"
          ).length;
          return {
            user: u,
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

  // Owner-scoped team performance (aggregated by assignee within owned departments)
  const ownerTeamPerformance = useMemo(() => {
    const source = filteredOwnedDeptActionItems;
    if (!source.length)
      return [] as {
        user: User;
        assigned: number;
        completed: number;
        completionRate: number;
      }[];
    const perUser: Map<
      string,
      { user: User; assigned: number; completed: number }
    > = new Map();
    for (const item of source) {
      const isCompleted = item.status === "completed";
      for (const a of item.assignees || []) {
        const entry = perUser.get(a.id) || {
          user: a,
          assigned: 0,
          completed: 0,
        };
        entry.assigned += 1;
        if (isCompleted) entry.completed += 1;
        perUser.set(a.id, entry);
      }
    }
    const rows = Array.from(perUser.values()).map((entry) => ({
      user: entry.user,
      assigned: entry.assigned,
      completed: entry.completed,
      completionRate:
        entry.assigned > 0
          ? Math.round((entry.completed / entry.assigned) * 100)
          : 0,
    }));
    return rows.sort((a, b) => b.assigned - a.assigned);
  }, [filteredOwnedDeptActionItems]);

  return (
    <div className="space-y-6">
      {loading && <AppLoader />}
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

      {/* If the user owns departments, show team performance for those departments */}
      {!isSuperAdmin && !deptLoading && ownedDepartmentIds.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-300 mb-4">
            {t("My Departments Team Performance")}
          </h3>
          {ownedDepartments.length > 1 && (
            <div className="mb-4 flex items-center gap-3">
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
          {ownerTeamPerformance.length === 0 ? (
            <div className="text-sm text-gray-600 dark:text-gray-300">
              {t("No action items found for your departments yet.")}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("Team Member")}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t("Assigned Tasks")}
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
                  {ownerTeamPerformance.map((item) => (
                    <tr key={item.user.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {item.user.avatar ? (
                            <img
                              className="h-8 w-8 rounded-full"
                              src={
                                getAvatarUrl(item.user.avatar) ||
                                item.user.avatar
                              }
                              alt={item.user.name}
                            />
                          ) : (
                            <img
                              className="h-8 w-8 rounded-full"
                              src={
                                "https://ui-avatars.com/api/?name=" +
                                item.user.name
                              }
                              alt={item.user.name}
                            />
                          )}
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900 dark:text-gray-300">
                              {item.user.name}
                            </div>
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
          )}
        </div>
      )}
      {/* Department Reports - visible for owners, scoped to their departments */}
      {!isSuperAdmin && !deptLoading && ownedDepartmentIds.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-4">
            {t("Department Reports")}
          </h3>
          <div className="space-y-4">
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
            <div className="mb-3">
              <input
                placeholder={
                  t("Search meetings by title or reference...") as string
                }
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="border border-teal-600 focus:border-teal-900 dark:border-teal-300 dark:focus:border-teal-300 dark:bg-gray-800 dark:text-gray-300 rounded px-2 py-1 w-full"
              />
            </div>
            {filteredOwnedDeptMeetings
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
                            <span>{t("Download Report")}</span>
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
