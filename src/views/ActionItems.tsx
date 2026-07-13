import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  User as UserIcon,
  Filter as FilterIcon,
  Users,
} from "lucide-react";

import { ListLayout } from "../components/Common/ListLayout";
import { KanbanBoard } from "../components/Common/KanbanBoard";
import { CalendarView } from "../components/Common/CalendarView";
import { GanttView } from "../components/Common/GanttView";
import { MapView } from "../components/Common/MapView";
import { PivotView } from "../components/Common/PivotView";
import { ControlPanel, ViewMode } from "../components/Common/ControlPanel";
import { ListView, StatusPill, Column } from "../components/Common/ListView";
import { KanbanView, KanbanCardFooter } from "../components/Common/KanbanView";
import { ActivityView, Activity } from "../components/Common/ActivityView";
import { CalendarEvent } from "../components/Common/CalendarView";
import { UserAvatar } from "../components/Common/UserAvatar";
import { getAvatarUrl } from "../services/appwrite";
import { AddTaskModal } from "../components/ActionItems/AddTaskModal";
import { Meeting } from "../types";
import { EmptyState } from "../components/Common/EmptyState";
import { CheckSquare } from "lucide-react";

import { ActionItem } from "../types";
import { useAuth } from "../hooks/useAuth";
import { authFetch } from "../services/api";
import PageLoader from "../components/Common/PageLoader";
import { getPriorityColor, getStatusColor } from "../utils/extensionFuns";
import { useViewMode } from "../contexts/ViewModeContext";

type DepartmentLite = { id: string; name: string };
const ALL_DEPTS = "__ALL__";

export const ActionItems: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const meetingIdParam = queryParams.get("meetingId");

  const [view, setView] = useState<ViewMode>("kanban");
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentLite[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<
    string | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [searchChips, setSearchChips] = useState<string[]>([]);
  const [userMeetings, setUserMeetings] = useState<Meeting[]>([]);
  const [isAddTaskModalOpen, setIsAddTaskModalOpen] = useState(false);

  const isSuperAdmin = Boolean((user as any)?.isSuperAdmin);
  const { viewMode } = useViewMode();

  useEffect(() => {
    const fetchBase = async () => {
      try {
        const vmParam = viewMode === "member" ? "&viewMode=member" : "";
        const [deptRes, aiRes, meetingsRes] = await Promise.all([
          authFetch("/api/departments/accessible"),
          authFetch(
            `/api/action-items${vmParam ? `?${vmParam.slice(1)}` : ""}`,
          ),
          authFetch("/api/meetings"),
        ]);

        const deptsData = deptRes.ok ? await deptRes.json() : [];
        const aiData = aiRes.ok ? await aiRes.json() : [];
        const meetingsData = meetingsRes.ok ? await meetingsRes.json() : [];

        const withAll = [
          { id: ALL_DEPTS, name: t("All") as string },
          ...deptsData.map((d: any) => ({ id: d.id, name: d.name })),
        ];
        setDepartments(withAll);
        if (withAll.length > 0) setSelectedDepartmentId(withAll[0].id);
        setActionItems(Array.isArray(aiData) ? aiData : []);

        // Filter meetings: created by user AND (in-progress or completed)
        if (Array.isArray(meetingsData)) {
          const eligibleMeetings = meetingsData.filter(
            (m: Meeting) =>
              m.createdBy?.id === user?.id &&
              (m.status === "in-progress" || m.status === "completed"),
          );
          setUserMeetings(eligibleMeetings);
        }
      } catch {
        setActionItems([]);
      } finally {
        setLoading(false);
      }
    };
    fetchBase();
  }, [t, user?.id, viewMode]);

  // Handle filter from URL query parameter.
  useEffect(() => {
    const filterParam = queryParams.get("filter");
    if (filterParam) {
      setSearchChips([filterParam]);
    }
  }, [location.search]);

  const filteredItems = useMemo(() => {
    // In member mode the backend already scoped to pure-attendee meetings/tasks.
    // In all mode, non-superAdmins see only tasks assigned to them (or admin-dept tasks).
    let items =
      isSuperAdmin || viewMode === "member"
        ? actionItems
        : actionItems.filter((it) =>
            it.assignees?.some((a) => a.id === user?.id),
          );

    if (selectedDepartmentId && selectedDepartmentId !== ALL_DEPTS) {
      items = items.filter(
        (it) => (it as any).meeting?.departmentId === selectedDepartmentId,
      );
    }

    if (meetingIdParam) {
      items = items.filter((it) => (it as any).meetingId === meetingIdParam);
    }

    if (searchChips.length > 0) {
      items = items.filter((it) =>
        searchChips.every((chip) => {
          const lowerChip = chip.toLowerCase();

          // Predefined Filters Logic
          if (lowerChip === "my tasks")
            return it.assignees?.some((a) => a.id === user?.id);
          if (lowerChip === "overdue")
            return (
              it.status === "overdue" ||
              (new Date(it.deadline) < new Date() && it.status !== "completed")
            );
          if (lowerChip === "high priority")
            return it.priority === "high" || it.priority === "critical";
          if (lowerChip === "completed") return it.status === "completed";
          if (lowerChip === "not started") return it.status === "not-started";
          if (lowerChip === "in progress") return it.status === "in-progress";

          // Group By prefix (UI only for now)
          if (lowerChip.startsWith("group by:")) return true;

          return (
            it.description?.toLowerCase().includes(lowerChip) ||
            it.status?.toLowerCase().includes(lowerChip) ||
            it.priority?.toLowerCase().includes(lowerChip) ||
            it.location?.toLowerCase().includes(lowerChip)
          );
        }),
      );
    }

    return items.sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime(),
    );
  }, [actionItems, isSuperAdmin, user?.id, selectedDepartmentId, searchChips]);

  const handleMove = async (itemId: string, fromCol: string, toCol: string) => {
    try {
      const res = await authFetch(`/api/action-items/${itemId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: toCol }),
      });
      if (res.ok) {
        const updated = await res.json();
        setActionItems((prev) =>
          prev.map((it) => (it.id === itemId ? updated : it)),
        );
      }
    } catch {
      // Silently fail or toast
    }
  };

  // --- View Mappings ---

  const listColumns: Column<ActionItem>[] = [
    { header: t("Task"), key: "description", className: "font-bold" },
    {
      header: t("Assignees"),
      key: "assignees",
      render: (it) => (
        <div className="flex items-center gap-1">
          {it.assignees?.map((a, i) => (
            <UserAvatar
              key={i}
              name={a.name}
              avatar={a.avatar ? getAvatarUrl(a.avatar) : undefined}
              size="xs"
              className="-ml-2 first:ml-0 ring-2 ring-white dark:ring-slate-800"
            />
          ))}
        </div>
      ),
    },
    {
      header: t("Priority"),
      key: "priority",
      render: (it) => (
        <div className="flex items-center gap-0.5">
          {["low", "medium", "high", "critical"].map((p, i) => (
            <span
              key={p}
              className={`text-[14px] ${
                i <= ["low", "medium", "high", "critical"].indexOf(it.priority)
                  ? "text-yellow-400"
                  : "text-gray-200 dark:text-gray-700"
              }`}
            >
              ★
            </span>
          ))}
        </div>
      ),
    },
    {
      header: t("Tags"),
      key: "tags",
      render: (it) => (
        <div className="flex flex-wrap gap-1">
          {it.tags?.map((t) => (
            <span
              key={t.id}
              className="px-1.5 py-0.5 rounded text-[9px] font-bold text-white uppercase"
              style={{ backgroundColor: t.color }}
            >
              {t.name}
            </span>
          ))}
        </div>
      ),
    },
    {
      header: t("Deadline"),
      key: "deadline",
      render: (it) =>
        it.deadline ? new Date(it.deadline).toLocaleDateString() : "-",
    },
    {
      header: t("Status"),
      key: "status",
      render: (it) => {
        const typeMap: Record<string, any> = {
          completed: "success",
          "in-progress": "primary",
          overdue: "danger",
          "not-started": "neutral",
        };
        return (
          <StatusPill
            label={it.status}
            type={typeMap[it.status] || "neutral"}
          />
        );
      },
    },
  ];

  const kanbanColumns = useMemo(() => {
    const groupByChip = searchChips.find((c) =>
      c.toLowerCase().startsWith("group by:"),
    );
    const groupBy = groupByChip
      ? groupByChip.split(":")[1].trim().toLowerCase()
      : "status";

    if (groupBy === "priority") {
      const priorities = ["low", "medium", "high", "critical"];
      return priorities.map((p) => ({
        id: p,
        title: t("{{priority}} Priority", {
          priority: p.charAt(0).toUpperCase() + p.slice(1),
        }),
        items: filteredItems.filter((it) => it.priority === p),
      }));
    }

    if (groupBy === "meeting") {
      const meetingsMap: Record<
        string,
        { id: string; title: string; items: ActionItem[] }
      > = {};
      filteredItems.forEach((it) => {
        const m = (it as any).meeting;
        const mid = m?.id || "unassociated";
        const mtitle = m?.title || t("No Meeting");
        if (!meetingsMap[mid]) {
          meetingsMap[mid] = { id: mid, title: mtitle, items: [] };
        }
        meetingsMap[mid].items.push(it);
      });
      return Object.values(meetingsMap);
    }

    if (groupBy === "assignee") {
      const assigneeMap: Record<
        string,
        { id: string; title: string; items: ActionItem[] }
      > = {};
      filteredItems.forEach((it) => {
        if (!it.assignees || it.assignees.length === 0) {
          const id = "unassigned";
          if (!assigneeMap[id])
            assigneeMap[id] = { id, title: t("Unassigned"), items: [] };
          assigneeMap[id].items.push(it);
        } else {
          it.assignees.forEach((a) => {
            if (!assigneeMap[a.id])
              assigneeMap[a.id] = { id: a.id, title: a.name, items: [] };
            assigneeMap[a.id].items.push(it);
          });
        }
      });
      return Object.values(assigneeMap);
    }

    if (groupBy === "deadline") {
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const todayEnd = new Date(now);
      todayEnd.setHours(23, 59, 59, 999);

      const nextWeek = new Date(now);
      nextWeek.setDate(now.getDate() + 7);

      const buckets = [
        { id: "overdue", title: t("Overdue"), items: [] as ActionItem[] },
        { id: "today", title: t("Today"), items: [] as ActionItem[] },
        { id: "this-week", title: t("Next 7 Days"), items: [] as ActionItem[] },
        { id: "future", title: t("Future"), items: [] as ActionItem[] },
        {
          id: "no-deadline",
          title: t("No Deadline"),
          items: [] as ActionItem[],
        },
      ];

      filteredItems.forEach((it) => {
        if (!it.deadline) {
          buckets[4].items.push(it);
        } else {
          const d = new Date(it.deadline);
          if (d < now) buckets[0].items.push(it);
          else if (d <= todayEnd) buckets[1].items.push(it);
          else if (d <= nextWeek) buckets[2].items.push(it);
          else buckets[3].items.push(it);
        }
      });

      return buckets.filter((b) => b.items.length > 0);
    }

    // Default: Group by Status
    const stages = ["not-started", "in-progress", "completed", "overdue"];
    return stages.map((s) => ({
      id: s,
      title: s.replace("-", " "),
      items: filteredItems.filter((it) => it.status === s),
    }));
  }, [filteredItems, searchChips]);

  const calendarEvents: CalendarEvent[] = filteredItems.map((it) => ({
    id: it.id,
    title: it.description || t("Untitled"),
    start: it.deadline ? new Date(it.deadline) : new Date(),
    color:
      it.priority === "critical"
        ? "#f43f5e"
        : it.priority === "high"
          ? "#f59e0b"
          : "var(--color-primary)",
  }));

  // Multi-selection state for list view
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);

  const handleSelect = (id: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((mid) => mid !== id) : [...prev, id],
    );
  };

  const handleSelectAll = () => {
    if (selectedItemIds.length === filteredItems.length) {
      setSelectedItemIds([]);
    } else {
      setSelectedItemIds(filteredItems.map((it) => it.id));
    }
  };

  const handleBulkDelete = async () => {
    if (
      !window.confirm(
        `Are you sure you want to delete ${selectedItemIds.length} tasks?`,
      )
    )
      return;
    setLoading(true);
    try {
      await Promise.all(
        selectedItemIds.map((id) =>
          authFetch(`/api/action-items/${id}`, { method: "DELETE" }),
        ),
      );
      setActionItems((prev) =>
        prev.filter((it) => !selectedItemIds.includes(it.id)),
      );
      setSelectedItemIds([]);
      toast.success("Tasks deleted successfully");
    } catch {
      toast.error("Failed to delete some tasks");
    } finally {
      setLoading(false);
    }
  };

  const handleBulkExport = () => {
    const selected = filteredItems.filter((it) =>
      selectedItemIds.includes(it.id),
    );
    const csv = [
      ["Task", "Priority", "Deadline", "Status"],
      ...selected.map((it) => [
        it.description,
        it.priority,
        it.deadline,
        it.status,
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tasks_export_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    toast.success("Export generated");
  };

  if (loading) return <PageLoader />;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)] m-0 p-0 overflow-hidden">
      <ControlPanel
        title="Tasks"
        breadcrumbs={[{ label: "Operations" }, { label: "Tasks" }]}
        activeView={view}
        onViewChange={setView}
        onSearch={setSearchChips}
        placeholder="Search tasks..."
        availableFilters={["My Tasks", "Overdue", "High Priority", "Completed"]}
        availableGroupBy={[
          "Assignee",
          "Status",
          "Priority",
          "Deadline",
          "Meeting",
        ]}
      />

      <div className="p-4 overflow-hidden flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <select
              value={selectedDepartmentId || ""}
              onChange={(e) => setSelectedDepartmentId(e.target.value)}
              className="px-3 py-1.5 bg-[var(--sheet-bg)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[13px] font-medium text-slate-700 dark:text-slate-300 outline-none focus:border-[var(--color-primary)] transition-all"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            {viewMode === "member" && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[var(--color-primary)]/10 text-[var(--color-primary)] text-[11px] font-black uppercase tracking-wider border border-[var(--color-primary)]/20">
                <Users className="h-3 w-3" />
                {t("As Member")}
              </span>
            )}

            {userMeetings.length > 0 && (
              <button
                onClick={() => setIsAddTaskModalOpen(true)}
                className="flex items-center gap-2 px-4 py-1.5 bg-[var(--color-primary)] text-white rounded-[4px] text-[12px] font-semibold hover:opacity-90 shadow-sm transition-all"
              >
                <Plus className="h-4 w-4" />
                Add Task
              </button>
            )}

            {selectedItemIds.length > 0 && view === "list" && (
              <div className="flex items-center gap-2 animate-in fade-in zoom-in duration-200">
                <span className="text-[12px] font-medium text-slate-500 mr-2">
                  {selectedItemIds.length} selected
                </span>
                <button
                  onClick={handleBulkExport}
                  className="px-3 py-1.5 bg-[#F0EEE6] dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-[4px] text-[12px] font-medium hover:bg-[#E8E6DD] transition-colors"
                >
                  Export
                </button>
                <button
                  onClick={handleBulkDelete}
                  className="px-3 py-1.5 bg-rose-50 text-rose-600 rounded-[4px] text-[12px] font-medium hover:bg-rose-100 transition-colors"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {filteredItems.length === 0 ? (
            <EmptyState
              title={t("No Tasks Found")}
              description={t(
                "There are no action items matching your search or filters.",
              )}
              icon={CheckSquare}
              actionLabel={userMeetings.length > 0 ? t("Add Task") : undefined}
              onAction={() => setIsAddTaskModalOpen(true)}
              actionIcon={Plus}
            />
          ) : (
            <>
              {view === "list" && (
                <ListView
                  data={filteredItems}
                  columns={listColumns}
                  onRowClick={(it) => navigate(`/tasks/${it.id}`)}
                  selectedIds={selectedItemIds}
                  onSelect={handleSelect}
                  onSelectAll={handleSelectAll}
                />
              )}

              {view === "kanban" && (
                <KanbanView
                  columns={kanbanColumns}
                  onMove={handleMove}
                  renderCard={(it) => (
                    <div
                      onClick={() => navigate(`/tasks/${it.id}`)}
                      className="cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <StatusPill
                          label={it.priority}
                          type={
                            it.priority === "critical" ? "danger" : "primary"
                          }
                        />
                        <button className="text-slate-300 hover:text-slate-500">
                          <Clock className="h-4 w-4" />
                        </button>
                      </div>
                      <h4 className="text-[13px] text-slate-800 dark:text-white leading-snug mb-2 line-clamp-2">
                        {it.description}
                      </h4>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium uppercase tracking-tight">
                        <Clock className="h-3.5 w-3.5 text-emerald-500" />
                        <span>
                          Deadline:{" "}
                          {it.deadline
                            ? new Date(it.deadline).toLocaleDateString()
                            : "-"}
                        </span>
                      </div>
                      <KanbanCardFooter
                        userName={it.assignees?.[0]?.name}
                        avatarUrl={
                          it.assignees?.[0]?.avatar
                            ? getAvatarUrl(it.assignees[0].avatar)
                            : undefined
                        }
                      />
                    </div>
                  )}
                />
              )}

              {view === "activity" && (
                <ActivityView
                  data={filteredItems}
                  getActivities={(it) => [
                    {
                      id: `${it.id}-t`,
                      type: "todo",
                      dueDate: it.deadline || "",
                      status:
                        it.status === "completed" ? "completed" : "planned",
                    },
                  ]}
                  renderTitle={(it) => (
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-2 rounded-[4px] ${it.status === "completed" ? "bg-emerald-50 text-emerald-500" : "bg-[var(--form-bg)] text-slate-400"}`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </div>
                      <span className="text-[14px] text-slate-800 dark:text-white truncate max-w-[200px]">
                        {it.description}
                      </span>
                    </div>
                  )}
                />
              )}

              {view === "calendar" && (
                <CalendarView
                  events={calendarEvents}
                  onEventClick={(e) => navigate(`/tasks/${e.id}`)}
                />
              )}

              {view === "gantt" && (
                <GanttView
                  tasks={filteredItems}
                  onTaskClick={(t) => navigate(`/tasks/${t.id}`)}
                />
              )}

              {view === "map" && (
                <MapView
                  tasks={filteredItems}
                  onTaskClick={(t) => navigate(`/tasks/${t.id}`)}
                />
              )}

              {view === "pivot" && <PivotView tasks={filteredItems} />}
            </>
          )}
        </div>
      </div>
      <AddTaskModal
        isOpen={isAddTaskModalOpen}
        onClose={() => setIsAddTaskModalOpen(false)}
        userMeetings={userMeetings}
        onSuccess={(newItem) => setActionItems((prev) => [newItem, ...prev])}
      />
    </div>
  );
};
