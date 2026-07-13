import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { useTranslation } from "react-i18next";
import {
  Plus,
  MoreVertical,
  Calendar as CalendarIcon,
  Users,
} from "lucide-react";

import { ControlPanel, ViewMode } from "../components/Common/ControlPanel";
import { ListView, StatusPill, Column } from "../components/Common/ListView";
import { KanbanView, KanbanCardFooter } from "../components/Common/KanbanView";
import { ActivityView, Activity } from "../components/Common/ActivityView";
import { CalendarView, CalendarEvent } from "../components/Common/CalendarView";

import { Meeting } from "../types";
import { useAuth } from "../hooks/useAuth";
import { authFetch } from "../services/api";
import PageLoader from "../components/Common/PageLoader";
import { UserAvatar } from "../components/Common/UserAvatar";
import { getAvatarUrl } from "../services/appwrite";
import { EmptyState } from "../components/Common/EmptyState";
import { useViewMode } from "../contexts/ViewModeContext";

type DepartmentLite = { id: string; name: string };
const ALL_DEPTS = "__ALL__";

export const Meetings: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { viewMode } = useViewMode();

  const [view, setView] = useState<ViewMode>("kanban");
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [departments, setDepartments] = useState<DepartmentLite[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<
    string | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [searchChips, setSearchChips] = useState<string[]>([]);

  // Initial data load
  useEffect(() => {
    const fetchBaseData = async () => {
      try {
        const deptRes = await authFetch("/api/departments/accessible");

        const deptsData = deptRes.ok ? await deptRes.json() : [];

        const withAll = [
          { id: ALL_DEPTS, name: t("All") as string },
          ...deptsData.map((d: any) => ({ id: d.id, name: d.name })),
        ];
        setDepartments(withAll);
        if (withAll.length > 0) setSelectedDepartmentId(withAll[0].id);
      } catch (err) {
        toast.error(t("Failed to load initial data"));
      }
    };
    fetchBaseData();
  }, [t]);

  // Fetch meetings based on department and viewMode
  useEffect(() => {
    if (!selectedDepartmentId) return;
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedDepartmentId !== ALL_DEPTS) {
      params.set("departmentId", selectedDepartmentId);
    }
    if (viewMode === "member") {
      params.set("viewMode", "member");
    }
    const url = `/api/meetings${params.toString() ? `?${params.toString()}` : ""}`;

    authFetch(url)
      .then(async (res) => (res.ok ? await res.json() : []))
      .then((data) => setMeetings(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }, [selectedDepartmentId, viewMode]);

  // Filter meetings based on search chips
  const filteredMeetings = useMemo(() => {
    return meetings.filter((m) => {
      if (searchChips.length === 0) return true;
      return searchChips.every((chip) => {
        const lowerChip = chip.toLowerCase();

        // Predefined Filters
        if (lowerChip === "my meetings") return m.createdBy?.id === user?.id;
        if (lowerChip === "scheduled") return m.status === "scheduled";
        if (lowerChip === "in progress") return m.status === "in-progress";
        if (lowerChip === "completed") return m.status === "completed";

        // Group By prefix
        if (lowerChip.startsWith("group by:")) return true;

        return (
          m.title?.toLowerCase().includes(lowerChip) ||
          m.reference?.toLowerCase().includes(lowerChip) ||
          m.status?.toLowerCase().includes(lowerChip)
        );
      });
    });
  }, [meetings, searchChips]);

  const handleMove = async (
    itemId: string,
    _fromCol: string,
    toCol: string,
  ) => {
    try {
      const res = await authFetch(`/api/meetings/${itemId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: toCol }),
      });
      if (res.ok) {
        const updated = await res.json();
        setMeetings((prev) => prev.map((m) => (m.id === itemId ? updated : m)));
        toast.success(t("Meeting moved to {{status}}", { status: toCol }));
      }
    } catch {
      toast.error(t("Failed to move meeting"));
    }
  };

  // --- View Mappings ---

  // 1. List View Columns
  const listColumns: Column<Meeting>[] = [
    {
      header: t("Reference"),
      key: "reference",
      className: "font-bold text-[var(--color-primary)]",
    },
    { header: t("Meeting Title"), key: "title" },
    {
      header: t("Start Time"),
      key: "startTime",
      render: (m) =>
        m.startTime ? new Date(m.startTime).toLocaleString() : "-",
    },
    {
      header: t("Department"),
      key: "department",
      render: (m) => m.department?.name || "-",
    },
    {
      header: t("Attendees"),
      key: "attendees",
      render: (m) => (
        <div className="flex items-center gap-1">
          {m.attendees?.map((a, i) => (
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
      header: t("Status"),
      key: "status",
      render: (m) => {
        const typeMap: Record<string, any> = {
          scheduled: "primary",
          completed: "success",
          cancelled: "danger",
        };
        return (
          <StatusPill
            label={m.status || "draft"}
            type={typeMap[m.status || ""] || "neutral"}
          />
        );
      },
    },
  ];

  // 2. Kanban Board Columns
  const kanbanColumns = useMemo(() => {
    const groupByChip = searchChips.find((c) =>
      c.toLowerCase().startsWith("group by:"),
    );
    const groupBy = groupByChip
      ? groupByChip.split(":")[1].trim().toLowerCase()
      : "status";

    if (groupBy === "department") {
      const deptMap: Record<
        string,
        { id: string; title: string; items: Meeting[] }
      > = {};
      filteredMeetings.forEach((m) => {
        const did = m.department?.id || "no-dept";
        const dname = m.department?.name || "No Department";
        if (!deptMap[did]) deptMap[did] = { id: did, title: dname, items: [] };
        deptMap[did].items.push(m);
      });
      return Object.values(deptMap);
    }

    if (groupBy === "created by") {
      const creatorMap: Record<
        string,
        { id: string; title: string; items: Meeting[] }
      > = {};
      filteredMeetings.forEach((m) => {
        const uid = m.createdBy?.id || "unknown";
        const uname = m.createdBy?.name || "Unknown Creator";
        if (!creatorMap[uid])
          creatorMap[uid] = { id: uid, title: uname, items: [] };
        creatorMap[uid].items.push(m);
      });
      return Object.values(creatorMap);
    }

    if (groupBy === "venue") {
      const venueMap: Record<
        string,
        { id: string; title: string; items: Meeting[] }
      > = {};
      filteredMeetings.forEach((m) => {
        const v = m.venue || "No Venue";
        if (!venueMap[v]) venueMap[v] = { id: v, title: v, items: [] };
        venueMap[v].items.push(m);
      });
      return Object.values(venueMap);
    }

    const stages = ["scheduled", "in-progress", "completed", "cancelled"];
    return stages.map((s) => ({
      id: s,
      title: s.charAt(0).toUpperCase() + s.slice(1).replace("-", " "),
      items: filteredMeetings.filter((m) => m.status === s),
    }));
  }, [filteredMeetings, searchChips]);

  // Multi-selection state for list view
  const [selectedMeetingIds, setSelectedMeetingIds] = useState<string[]>([]);

  const handleSelect = (id: string) => {
    setSelectedMeetingIds((prev) =>
      prev.includes(id) ? prev.filter((mid) => mid !== id) : [...prev, id],
    );
  };

  const handleSelectAll = () => {
    if (selectedMeetingIds.length === filteredMeetings.length) {
      setSelectedMeetingIds([]);
    } else {
      setSelectedMeetingIds(filteredMeetings.map((m) => m.id));
    }
  };

  const handleBulkDelete = async () => {
    if (
      !window.confirm(
        `Are you sure you want to delete ${selectedMeetingIds.length} meetings?`,
      )
    )
      return;
    setLoading(true);
    try {
      await Promise.all(
        selectedMeetingIds.map((id) =>
          authFetch(`/api/meetings/${id}`, { method: "DELETE" }),
        ),
      );
      setMeetings((prev) =>
        prev.filter((m) => !selectedMeetingIds.includes(m.id)),
      );
      setSelectedMeetingIds([]);
      toast.success("Meetings deleted successfully");
    } catch {
      toast.error("Failed to delete some meetings");
    } finally {
      setLoading(false);
    }
  };

  const handleBulkExport = () => {
    const selected = filteredMeetings.filter((m) =>
      selectedMeetingIds.includes(m.id),
    );
    const csv = [
      ["Reference", "Title", "Date", "Status"],
      ...selected.map((m) => [m.reference, m.title, m.startTime, m.status]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `meetings_export_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    toast.success("Export generated");
  };

  // 3. Activity Matrix
  const getActivityData = (m: Meeting): Activity[] => {
    // Mocking activities for demonstration based on meeting properties
    return [
      {
        id: `${m.id}-e`,
        type: "email",
        dueDate: "2024-05-01",
        status: m.status === "completed" ? "completed" : "planned",
      },
      {
        id: `${m.id}-m`,
        type: "meeting",
        dueDate: m.startTime || "",
        status: "today",
      },
    ];
  };

  // 4. Calendar Events
  const calendarEvents: CalendarEvent[] = filteredMeetings.map((m) => ({
    id: m.id,
    title: m.title || "Untitled",
    start: m.startTime ? new Date(m.startTime) : new Date(),
    color: m.status === "completed" ? "#10b981" : "var(--color-primary)",
  }));

  if (loading) return <PageLoader />;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)] m-0 p-0 overflow-hidden">
      <ControlPanel
        title="Meetings"
        breadcrumbs={[{ label: "Operations" }, { label: "Meetings" }]}
        activeView={view}
        onViewChange={setView}
        onSearch={setSearchChips}
        placeholder="Search meetings..."
        availableFilters={[
          "My Meetings",
          "Scheduled",
          "In Progress",
          "Completed",
        ]}
        availableGroupBy={["Status", "Department", "Created By", "Venue"]}
      />

      <div className="p-2 overflow-hidden flex-1 flex flex-col">
        {/* Secondary Actions Row */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <select
              value={selectedDepartmentId || ""}
              onChange={(e) => setSelectedDepartmentId(e.target.value)}
              className="px-3 py-1.5 bg-[var(--theme-surface)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[13px] font-bold text-slate-700 dark:text-slate-300 outline-none focus:border-[var(--color-primary)] transition-all shadow-sm"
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

            {selectedMeetingIds.length > 0 && view === "list" && (
              <div className="flex items-center gap-2 animate-in fade-in zoom-in duration-200">
                <span className="text-[12px] font-bold text-slate-500 mr-2">
                  {selectedMeetingIds.length} selected
                </span>
                <button
                  onClick={handleBulkExport}
                  className="px-3 py-1.5 bg-[#F0EEE6] dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-[4px] text-[12px] font-bold hover:bg-[#E8E6DD] transition-colors"
                >
                  Export
                </button>
                <button
                  onClick={handleBulkDelete}
                  className="px-3 py-1.5 bg-rose-50 text-rose-600 rounded-[4px] text-[12px] font-bold hover:bg-rose-100 transition-colors"
                >
                  Delete
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => navigate("/meetings/new")}
            className="flex items-center gap-2 px-4 py-1.5 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-black hover:opacity-90 shadow-md shadow-[var(--color-primary)]/20 transition-all active:scale-95"
            data-tour="meetings-new-btn"
          >
            <Plus className="h-4 w-4 stroke-[3px]" />
            NEW MEETING
          </button>
        </div>

        {/* Dynamic View Content */}
        <div className="flex-1 min-h-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {filteredMeetings.length === 0 ? (
            <EmptyState
              title={t("No Meetings Found")}
              description={t(
                "There are no meetings matching your search or filters. Create a new meeting to get started.",
              )}
              icon={CalendarIcon}
              actionLabel={t("New Meeting")}
              onAction={() => navigate("/meetings/new")}
              actionIcon={Plus}
            />
          ) : (
            <>
              {view === "list" && (
                <ListView
                  data={filteredMeetings}
                  columns={listColumns}
                  onRowClick={(m) => navigate(`/meetings/${m.id}`)}
                  selectedIds={selectedMeetingIds}
                  onSelect={handleSelect}
                  onSelectAll={handleSelectAll}
                />
              )}

              {view === "kanban" && (
                <KanbanView
                  columns={kanbanColumns}
                  onMove={handleMove}
                  renderCard={(m) => {
                    // Calculate duration
                    let duration = "";
                    if (m.startTime && m.endTime) {
                      const start = new Date(m.startTime);
                      const end = new Date(m.endTime);
                      const diffMs = end.getTime() - start.getTime();
                      const diffMins = Math.round(diffMs / 60000);
                      const hours = Math.floor(diffMins / 60);
                      const mins = diffMins % 60;
                      if (diffMins > 0) {
                        duration = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
                      }
                    }

                    // Format date with time
                    const formattedDateTime = m.startTime
                      ? new Date(m.startTime).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : "-";

                    return (
                      <div
                        onClick={() => navigate(`/meetings/${m.id}`)}
                        className="cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-3">
                          {/* Left column: ID and Title */}
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] font-black text-[var(--color-primary)] uppercase tracking-tighter">
                                {m.reference}
                              </span>
                              <button className="text-slate-300 hover:text-slate-500">
                                <MoreVertical className="h-4 w-4" />
                              </button>
                            </div>
                            <h4 className="text-[13px] font-bold text-slate-800 dark:text-white leading-tight mb-1">
                              {m.title}
                            </h4>
                          </div>

                          {/* Right column: Date, Duration, Tasks */}
                          <div className="flex flex-col items-end gap-1">
                            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-tight text-right">
                              {formattedDateTime}
                            </p>
                            {duration && (
                              <span className="text-[10px] font-semibold text-[var(--color-primary)] bg-[var(--color-primary)]/10 px-1.5 py-0.5 rounded">
                                {duration}
                              </span>
                            )}
                            {m.actionItems && m.actionItems.length > 0 ? (
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">
                                  Tasks:
                                </span>
                                <span className="text-[10px] font-bold text-[var(--color-primary)] bg-[var(--color-primary)]/10 px-1.5 py-0.5 rounded-full">
                                  {m.actionItems.length}
                                </span>
                              </div>
                            ) : (
                              <span className="text-[10px] font-medium text-slate-400 italic">
                                No tasks yet
                              </span>
                            )}
                          </div>
                        </div>
                        <KanbanCardFooter
                          userName={m.createdBy?.name}
                          avatarUrl={
                            m.createdBy?.avatar
                              ? getAvatarUrl(m.createdBy.avatar)
                              : undefined
                          }
                          attendees={m.attendees?.map((a) => ({
                            name: a.name,
                            avatar: a.avatar ? getAvatarUrl(a.avatar) : undefined
                          }))}
                        />
                      </div>
                    );
                  }}
                />
              )}

              {view === "activity" && (
                <ActivityView
                  data={filteredMeetings}
                  getActivities={getActivityData}
                  renderTitle={(m) => (
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-[4px] bg-[#FAF9F5] dark:bg-slate-900 border border-slate-100 dark:border-slate-700">
                        <CalendarIcon className="h-4 w-4 text-[var(--color-primary)]" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[14px] text-slate-900 dark:text-white leading-none mb-1">
                          {m.title}
                        </span>
                        <span className="text-[11px] text-slate-400 font-bold uppercase tracking-tight">
                          {m.reference}
                        </span>
                      </div>
                    </div>
                  )}
                />
              )}

              {view === "calendar" && (
                <CalendarView
                  events={calendarEvents}
                  onEventClick={(e) => navigate(`/meetings/${e.id}`)}
                  onSlotClick={(date) => {
                    toast.success(`Quick create for ${date.toDateString()}`);
                  }}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
