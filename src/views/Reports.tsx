import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import {
  Download,
  TrendingUp,
  Users as UsersIcon,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  AlertCircle,
  ChevronDown,
  Filter,
  BarChart3,
  FileText,
  Search,
} from "lucide-react";
import { format } from "date-fns";
import { User, ActionItem, Meeting } from "../types";
import PageLoader from "../components/Common/PageLoader";
import { authFetch } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useTranslation } from "react-i18next";
import { getAvatarUrl } from "../services/appwrite";
import { filterAssignableUsers } from "../utils/userFilter";
import { ControlPanel } from "../components/Common/ControlPanel";
import { StatusPill } from "../components/Common/ListView";
import { UserAvatar } from "../components/Common/UserAvatar";
import { exportMeetingToPDF } from "../utils/pdfExport";

export const Reports: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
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
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setDeptLoading(true);
        const accessibleRes = await authFetch("/api/departments/accessible");
        const accessible = accessibleRes.ok ? await accessibleRes.json() : [];
        const ids: string[] = Array.isArray(accessible)
          ? accessible.map((d: any) => d.id).filter(Boolean)
          : [];

        const idToName = new Map<string, string | undefined>();
        if (Array.isArray(accessible)) {
          for (const d of accessible) {
            if (d?.id) idToName.set(d.id, d.name);
          }
        }

        const roles = await Promise.all(
          ids.map(async (id) => {
            const r = await authFetch(`/api/departments/${id}/my-role`);
            const body = r.ok ? await r.json().catch(() => null) : null;
            return { id, role: body?.role } as { id: string; role?: string };
          }),
        );
        const owned = roles.filter((x) => x.role === "owner");
        if (!cancelled) {
          setOwnedDepartmentIds(owned.map((x) => x.id));
          setOwnedDepartments(
            owned.map((x) => ({ id: x.id, name: idToName.get(x.id) })),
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

  const isSuperAdmin = Boolean((user as any)?.isSuperAdmin);

  const currentUserTasks = useMemo(
    () =>
      user
        ? actionItems.filter((item) =>
            item.assignees?.some((a) => a.id === user.id),
          )
        : [],
    [actionItems, user],
  );

  const stats = useMemo(() => {
    const source = isSuperAdmin ? actionItems : currentUserTasks;
    const total = source.length;
    const completed = source.filter((i) => i.status === "completed").length;
    const overdue = source.filter((i) => {
      const isOverdueByStatus = i.status === "overdue";
      const isOverdueByDeadline =
        new Date(i.deadline) < new Date() && i.status !== "completed";
      return isOverdueByStatus || isOverdueByDeadline;
    }).length;
    return {
      total,
      completed,
      overdue,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  }, [isSuperAdmin, actionItems, currentUserTasks]);

  const meetingIdToDepartmentId = useMemo(() => {
    const map = new Map<string, string | undefined>();
    for (const m of meetings) map.set(m.id, m.departmentId || m.department?.id);
    return map;
  }, [meetings]);

  const filteredOwnedDeptActionItems = useMemo(() => {
    if (!ownedDepartmentIds.length) return [];
    const ownedSet = new Set(ownedDepartmentIds);
    return actionItems.filter((ai) => {
      const deptId = meetingIdToDepartmentId.get(ai.meetingId);
      const matchesDept = selectedOwnedDeptId
        ? deptId === selectedOwnedDeptId
        : deptId
          ? ownedSet.has(deptId)
          : false;
      return matchesDept;
    });
  }, [
    actionItems,
    meetingIdToDepartmentId,
    ownedDepartmentIds,
    selectedOwnedDeptId,
  ]);

  const filteredOwnedDeptMeetings = useMemo(() => {
    if (!ownedDepartmentIds.length) return [];
    const ownedSet = new Set(ownedDepartmentIds);
    return meetings.filter((m) => {
      const deptId = m.departmentId || m.department?.id;
      const matchesDept = selectedOwnedDeptId
        ? deptId === selectedOwnedDeptId
        : deptId
          ? ownedSet.has(deptId)
          : false;
      const matchesQuery =
        !query ||
        m.title?.toLowerCase().includes(query.toLowerCase()) ||
        m.reference?.toLowerCase().includes(query.toLowerCase());
      return matchesDept && matchesQuery;
    });
  }, [meetings, ownedDepartmentIds, selectedOwnedDeptId, query]);

  const ownerTeamPerformance = useMemo(() => {
    if (!filteredOwnedDeptActionItems.length) return [];
    const perUser = new Map<
      string,
      { user: User; assigned: number; completed: number }
    >();
    for (const item of filteredOwnedDeptActionItems) {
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
    return Array.from(perUser.values())
      .map((e) => ({
        ...e,
        completionRate:
          e.assigned > 0 ? Math.round((e.completed / e.assigned) * 100) : 0,
      }))
      .sort((a, b) => b.assigned - a.assigned);
  }, [filteredOwnedDeptActionItems]);

  const userWorkload = useMemo(() => {
    const sourceUsers = isSuperAdmin ? users : user ? [user] : [];
    return sourceUsers
      .map((u) => {
        const assignedTasks = actionItems.filter((item) =>
          item.assignees?.some((a) => a.id === u.id),
        );
        const completed = assignedTasks.filter(
          (item) => item.status === "completed",
        ).length;
        return {
          user: u,
          assigned: assignedTasks.length,
          completed,
          completionRate:
            assignedTasks.length > 0
              ? Math.round((completed / assignedTasks.length) * 100)
              : 0,
        };
      })
      .filter((i) => i.assigned > 0);
  }, [isSuperAdmin, users, user, actionItems]);

  if (loading) return <PageLoader />;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)] m-0 p-0 overflow-hidden">
      <ControlPanel
        title="Performance Reports"
        breadcrumbs={[{ label: "Analysis" }, { label: "Reports" }]}
        onSearch={(chips) => setQuery(chips.join(" "))}
        placeholder="Search reports..."
      />

      <div className="p-6 overflow-auto flex-1 space-y-6">
        {/* KPI Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            {
              label: "Total Meetings",
              value: meetings.length,
              icon: CalendarIcon,
              color: "blue",
            },
            {
              label: "Action Items",
              value: stats.total,
              icon: CheckCircle2,
              color: "teal",
            },
            {
              label: "Completion Rate",
              value: `${stats.completionRate}%`,
              icon: TrendingUp,
              color: "emerald",
            },
            {
              label: "Overdue Tasks",
              value: stats.overdue,
              icon: AlertCircle,
              color: "rose",
            },
          ].map((stat, i) => (
            <div
              key={i}
              className="bg-[var(--theme-surface)] dark:bg-slate-800 p-5 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  className={`p-2 rounded-[4px] bg-${stat.color}-50 dark:bg-${stat.color}-900/30`}
                >
                  <stat.icon className={`h-4 w-4 text-${stat.color}-600`} />
                </div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  {stat.label}
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-white">
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-12 gap-6">
          {/* Main Performance Column */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <BarChart3 className="h-5 w-5 text-[var(--color-primary)]" />
                  <h3 className="text-[14px] font-bold text-slate-800 dark:text-white uppercase tracking-tight">
                    Team Workload Analysis
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-tighter">
                    {userWorkload.length} ANALYSED
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#FAF9F5]/50 dark:bg-slate-900/50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                        Member
                      </th>
                      <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                        Assigned
                      </th>
                      <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                        Completed
                      </th>
                      <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                        Performance
                      </th>
                    </tr>
                  </thead>
                  <tbody className="text-[13px]">
                    {userWorkload.map((item, i) => (
                      <tr
                        key={i}
                        onClick={() =>
                          navigate(`/users/${item.user.id}/analytics`)
                        }
                        className="group hover:bg-[#FAF9F5] dark:hover:bg-slate-700/30 transition-colors cursor-pointer"
                      >
                        <td className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                          <div className="flex items-center gap-3">
                            <UserAvatar
                              name={item.user.name}
                              avatar={
                                item.user.avatar
                                  ? getAvatarUrl(item.user.avatar)
                                  : undefined
                              }
                              size="xs"
                            />
                            <span className="font-bold text-slate-700 dark:text-slate-300 group-hover:text-[var(--color-primary)] transition-colors">
                              {item.user.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3 border-b border-slate-100 dark:border-slate-700 font-medium">
                          {item.assigned}
                        </td>
                        <td className="px-5 py-3 border-b border-slate-100 dark:border-slate-700 font-medium text-emerald-600">
                          {item.completed}
                        </td>
                        <td className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                          <div className="flex items-center gap-3">
                            <div className="flex-1 h-1.5 bg-[#F0EEE6] dark:bg-slate-700 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[var(--color-primary)] transition-all"
                                style={{ width: `${item.completionRate}%` }}
                              ></div>
                            </div>
                            <span className="text-[11px] font-black w-8">
                              {item.completionRate}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent Meeting Reports */}
            <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-[var(--color-primary)]" />
                  <h3 className="text-[14px] font-bold text-slate-800 dark:text-white uppercase tracking-tight">
                    Recent Meeting Summaries
                  </h3>
                </div>
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Quick find..."
                    className="pl-7 pr-3 py-1 bg-[#FAF9F5] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[11px] w-48 outline-none focus:border-[var(--color-primary)]"
                  />
                </div>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                {filteredOwnedDeptMeetings.slice(0, 10).map((meeting, i) => {
                  const completed =
                    meeting.actionItems?.filter(
                      (ai) => ai.status === "completed",
                    ).length || 0;
                  const total = meeting.actionItems?.length || 0;
                  const rate =
                    total > 0 ? Math.round((completed / total) * 100) : 0;
                  return (
                    <div
                      key={i}
                      className="px-5 py-4 flex items-center justify-between hover:bg-[#FAF9F5] dark:hover:bg-slate-700/30 transition-colors"
                    >
                      <div className="flex-1 min-w-0 mr-4">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">
                            {meeting.reference}
                          </span>
                          <div className="w-1 h-1 rounded-full bg-slate-300" />
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">
                            {format(new Date(meeting.startTime), "MMM d, yyyy")}
                          </span>
                        </div>
                        <h4 className="text-[14px] font-bold text-slate-800 dark:text-white truncate">
                          {meeting.title}
                        </h4>
                        <p className="text-[12px] text-slate-400 line-clamp-1">
                          {meeting.summary ||
                            "No summary provided for this meeting."}
                        </p>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="hidden md:flex flex-col items-end">
                          <span className="text-[11px] font-black text-slate-500 uppercase">
                            {completed}/{total} COMPLETED
                          </span>
                          <div className="w-24 h-1 bg-[#F0EEE6] dark:bg-slate-700 rounded-full mt-1 overflow-hidden">
                            <div
                              className="h-full bg-emerald-500"
                              style={{ width: `${rate}%` }}
                            ></div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {/* DOCX */}
                          <button
                            title="Download DOCX"
                            onClick={async () => {
                              try {
                                toast.loading(t("Preparing report..."), {
                                  id: "dl",
                                });
                                const res = await authFetch(
                                  `/api/meetings-reports/${meeting.id}/download`,
                                );
                                if (!res.ok) throw new Error();
                                const blob = await res.blob();
                                const url = window.URL.createObjectURL(blob);
                                const a = document.createElement("a");
                                a.href = url;
                                a.download = `meeting-${meeting.reference}.docx`;
                                a.click();
                                toast.success(t("Report downloaded"), {
                                  id: "dl",
                                });
                              } catch {
                                toast.error(t("Download failed"), { id: "dl" });
                              }
                            }}
                            className="p-2 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-emerald-600 rounded-[4px] transition-colors border border-emerald-100 dark:border-emerald-800"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                          {/* FEAT-2: PDF export */}
                          <button
                            title="Export PDF"
                            onClick={() =>
                              exportMeetingToPDF({
                                id: meeting.id,
                                title: meeting.title,
                                reference: meeting.reference,
                                startTime: meeting.startTime,
                                endTime: meeting.endTime,
                                venue: meeting.venue,
                                summary: meeting.summary,
                                attendees: meeting.attendees,
                                agendas: (meeting as any).agendas,
                                documents: (meeting as any).documents,
                                actionItems: meeting.actionItems,
                              })
                            }
                            className="p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-blue-500 rounded-[4px] transition-colors border border-blue-100 dark:border-blue-800"
                          >
                            <FileText className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sidebar / Filters */}
          <div className="col-span-12 lg:col-span-4 space-y-6">
            <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm p-5">
              <h3 className="text-[12px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                <Filter className="h-3.5 w-3.5" />
                Filter Analytics
              </h3>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-tight">
                    Scope Department
                  </label>
                  <select
                    value={selectedOwnedDeptId}
                    onChange={(e) => setSelectedOwnedDeptId(e.target.value)}
                    className="w-full bg-[#FAF9F5] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2 rounded-[4px] text-[13px] outline-none focus:border-[var(--color-primary)]"
                  >
                    <option value="">All Accessible</option>
                    {ownedDepartments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name || "Unnamed Dept"}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-700/50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-slate-500 uppercase">
                      Analysis Period
                    </span>
                    <span className="text-[11px] font-black text-[var(--color-primary)]">
                      LAST 30 DAYS
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button className="px-3 py-1.5 bg-[#F0EEE6] dark:bg-slate-700 rounded-[4px] text-[11px] font-bold text-slate-600 hover:bg-[#E8E6DD] transition-colors">
                      YTD
                    </button>
                    <button className="px-3 py-1.5 bg-[#F0EEE6] dark:bg-slate-700 rounded-[4px] text-[11px] font-bold text-slate-600 hover:bg-[#E8E6DD] transition-colors">
                      Q1 2026
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[var(--color-primary)] rounded-[6px] p-5 text-white shadow-lg shadow-[var(--color-primary)]/20 relative overflow-hidden group">
              <BarChart3 className="absolute -right-4 -bottom-4 h-24 w-24 text-white/10 group-hover:scale-110 transition-transform" />
              <h3 className="text-[16px] font-black mb-1 relative z-10">
                Export Executive Digest
              </h3>
              <p className="text-[12px] text-white/80 mb-4 relative z-10 leading-relaxed">
                Generate a comprehensive performance overview of all departments
                in PDF format.
              </p>
              <button
                onClick={() => {
                  // Build a combined digest across all filtered meetings
                  const digestMeeting = {
                    id: "digest",
                    title: "Executive Performance Digest",
                    reference: `DIGEST-${new Date().toISOString().slice(0, 10)}`,
                    startTime: new Date().toISOString(),
                    summary: `Performance overview for ${selectedOwnedDeptId ? ownedDepartments.find((d) => d.id === selectedOwnedDeptId)?.name || "selected department" : "all departments"}.`,
                    attendees: [],
                    agendas: [],
                    documents: [],
                    actionItems: filteredOwnedDeptActionItems.map((ai) => ({
                      description: ai.description,
                      status: ai.status,
                      priority: ai.priority,
                      deadline: ai.deadline,
                    })),
                  };
                  exportMeetingToPDF(digestMeeting);
                }}
                className="w-full bg-[var(--theme-surface)] text-[var(--color-primary)] py-2 rounded-[4px] text-[13px] font-black shadow-xl hover:translate-y-[-1px] active:translate-y-0 transition-all relative z-10"
              >
                GENERATE PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
