import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import {
  Clock,
  Filter,
  Download,
  RefreshCw,
  Calendar,
  CheckSquare,
  User,
  FileText,
  Building2,
  MessageSquare,
  ChevronRight,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { format } from "date-fns";
import { ControlPanel } from "../components/Common/ControlPanel";
import { authFetch } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import PageLoader from "../components/Common/PageLoader";
import { Select as AntSelect, DatePicker, Button } from "antd";
import dayjs from "dayjs";
import {
  formatActivityMessage,
  getActionBadge,
  getActivityIconHint,
} from "../utils/formatActivity";

const ICON_MAP: Record<string, React.ElementType> = {
  calendar: Calendar,
  "check-square": CheckSquare,
  user: User,
  "file-text": FileText,
  building: Building2,
  clock: Clock,
  download: Download,
  message: MessageSquare,
};

export default function AuditLogs() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSuperAdmin = Boolean((user as any)?.isSuperAdmin);

  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterAction, setFilterAction] = useState<string | undefined>();
  const [filterEntityType, setFilterEntityType] = useState<
    string | undefined
  >();
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(
    null,
  );

  // Delete confirmation state
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterAction) params.append("action", filterAction);
      if (filterEntityType) params.append("entityType", filterEntityType);
      if (dateRange) {
        params.append("startDate", dateRange[0].toISOString());
        params.append("endDate", dateRange[1].toISOString());
      }

      const res = await authFetch(`/api/audit-logs?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(Array.isArray(data) ? data : []);
      } else {
        setLogs([]);
      }
    } catch (error) {
      console.error("Failed to fetch audit logs:", error);
      toast.error("Failed to load activity logs");
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [filterAction, filterEntityType, dateRange]);

  const handleExport = () => {
    const csv = [
      ["Activity", "Entity Type", "Entity", "User", "Timestamp"].join(","),
      ...logs.map((log) =>
        [
          `"${formatActivityMessage(log.action, log.entityType, log.entityName, log.details).replace(/"/g, '""')}"`,
          log.entityType,
          log.entityName || log.entityId,
          log.userName,
          new Date(log.createdAt || log.timestamp).toISOString(),
        ].join(","),
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `activity-log-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Activity log exported");
  };

  const confirmDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setPendingDelete(id);
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await authFetch(`/api/audit-logs/${pendingDelete}`, {
        method: "DELETE",
      });
      if (res.ok || res.status === 204) {
        setLogs((prev) => prev.filter((l) => l.id !== pendingDelete));
        toast.success("Activity entry deleted");
      } else {
        const body = await res.json().catch(() => ({}));
        toast.error(body.message || "Failed to delete entry");
      }
    } catch {
      toast.error("Failed to delete entry");
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const actionOptions = [
    { value: "meeting_create", label: "Meeting Created" },
    { value: "meeting_update", label: "Meeting Updated" },
    { value: "meeting_delete", label: "Meeting Deleted" },
    { value: "action_item_create", label: "Task Created" },
    { value: "action_item_update", label: "Task Updated" },
    { value: "action_item_complete", label: "Task Completed" },
    { value: "action_item_delete", label: "Task Deleted" },
    { value: "report_generate", label: "Report Generated" },
    { value: "report_download", label: "Report Downloaded" },
    { value: "user_login", label: "User Login" },
    { value: "user_logout", label: "User Logout" },
    { value: "department_create", label: "Department Created" },
    { value: "department_member_add", label: "Member Added" },
    { value: "comment_create", label: "Comment Added" },
  ];

  const entityTypeOptions = [
    { value: "Meeting", label: "Meeting" },
    { value: "ActionItem", label: "Task" },
    { value: "Report", label: "Report" },
    { value: "Department", label: "Department" },
    { value: "User", label: "User" },
    { value: "ActionItemComment", label: "Comment" },
  ];

  if (loading) return <PageLoader />;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)] m-0 p-0 overflow-hidden">
      <ControlPanel
        title="Activity Log"
        breadcrumbs={[{ label: "Administration" }, { label: "Activity Log" }]}
      />

      <div className="p-4 overflow-hidden flex-1 flex flex-col">
        {/* Filters */}
        <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 p-4 mb-4">
          <div className="flex flex-wrap items-center gap-3">
            <Filter className="h-4 w-4 text-slate-400 flex-shrink-0" />
            <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Filters:
            </span>

            <AntSelect
              placeholder="Filter by event"
              value={filterAction}
              onChange={setFilterAction}
              allowClear
              options={actionOptions}
              className="w-48"
              size="small"
            />

            <AntSelect
              placeholder="Filter by type"
              value={filterEntityType}
              onChange={setFilterEntityType}
              allowClear
              options={entityTypeOptions}
              className="w-40"
              size="small"
            />

            <DatePicker.RangePicker
              value={dateRange}
              onChange={setDateRange}
              size="small"
              className="w-56"
            />

            <div className="flex-1" />

            <Button
              icon={<RefreshCw className="h-4 w-4" />}
              onClick={fetchLogs}
              size="small"
            >
              Refresh
            </Button>

            <Button
              icon={<Download className="h-4 w-4" />}
              onClick={handleExport}
              size="small"
            >
              Export CSV
            </Button>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          {[
            {
              label: "Total Events",
              value: logs.length,
              color: "text-slate-400",
            },
            {
              label: "Today",
              value: logs.filter(
                (l) =>
                  new Date(l.createdAt || l.timestamp).toDateString() ===
                  new Date().toDateString(),
              ).length,
              color: "text-emerald-500",
            },
            {
              label: "This Week",
              value: logs.filter((l) => {
                const weekAgo = new Date();
                weekAgo.setDate(weekAgo.getDate() - 7);
                return new Date(l.createdAt || l.timestamp) >= weekAgo;
              }).length,
              color: "text-blue-500",
            },
            {
              label: "Unique Users",
              value: new Set(logs.map((l) => l.userId)).size,
              color: "text-purple-500",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 p-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  {stat.label}
                </span>
                <Clock className={`h-4 w-4 ${stat.color}`} />
              </div>
              <div className="text-2xl font-bold text-slate-700 dark:text-slate-200 mt-1">
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Logs list */}
        <div className="flex-1 min-h-0 bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col">
          {logs.length === 0 ? (
            <div className="flex-1 flex items-center justify-center flex-col gap-3 py-16">
              <Clock className="h-10 w-10 text-slate-200 dark:text-slate-700" />
              <p className="text-[13px] text-slate-500 font-medium">
                No activity logs found.
              </p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700/50">
              {logs.map((log) => {
                const ts = log.createdAt || log.timestamp;
                const iconHint = getActivityIconHint(
                  log.action,
                  log.entityType,
                );
                const ActivityIcon = ICON_MAP[iconHint] ?? Clock;
                const badge = getActionBadge(log.action);
                const message = formatActivityMessage(
                  log.action,
                  log.entityType,
                  log.entityName,
                  log.details,
                );
                const canDelete =
                  isSuperAdmin || log.userId === (user as any)?.id;

                return (
                  <div
                    key={log.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate(`/activities/${log.id}`)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && navigate(`/activities/${log.id}`)
                    }
                    className="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors cursor-pointer group flex items-center gap-3"
                  >
                    {/* Icon */}
                    <div className="p-1.5 rounded-[4px] bg-slate-100 dark:bg-slate-700 text-slate-400 group-hover:bg-[var(--color-primary)]/10 group-hover:text-[var(--color-primary)] transition-colors flex-shrink-0">
                      <ActivityIcon className="h-4 w-4" />
                    </div>

                    {/* User avatar initial */}
                    <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-600 flex items-center justify-center text-[11px] font-bold text-slate-600 dark:text-slate-300 flex-shrink-0">
                      {(log.userName || "S").charAt(0).toUpperCase()}
                    </div>

                    {/* Main content */}
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-slate-700 dark:text-slate-200 truncate">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {log.userName || "System"}
                        </span>
                        <span className="mx-1.5 text-slate-500">{message}</span>
                      </p>
                      {log.entityName && (
                        <p className="text-[11px] text-slate-400 truncate font-medium mt-0.5">
                          {log.entityType} · {log.entityName}
                        </p>
                      )}
                    </div>

                    {/* Badge */}
                    <span
                      className={`hidden sm:inline-flex text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.className} flex-shrink-0`}
                    >
                      {badge.label}
                    </span>

                    {/* Timestamp */}
                    <span className="text-[11px] font-bold text-slate-400 whitespace-nowrap flex-shrink-0">
                      {ts ? format(new Date(ts), "MMM d, HH:mm") : "—"}
                    </span>

                    {/* Delete button (visible on hover for authorised users) */}
                    {canDelete && (
                      <button
                        onClick={(e) => confirmDelete(e, log.id)}
                        aria-label="Delete activity entry"
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-[4px] text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 flex-shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}

                    <ChevronRight className="h-3.5 w-3.5 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Delete confirmation dialog */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
        >
          <div className="bg-white dark:bg-slate-800 rounded-[10px] border border-slate-200 dark:border-slate-700 shadow-xl p-6 max-w-sm w-full mx-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-rose-50 dark:bg-rose-900/30 rounded-full">
                <AlertTriangle className="h-5 w-5 text-rose-500" />
              </div>
              <h2
                id="confirm-delete-title"
                className="text-[15px] font-bold text-slate-800 dark:text-white"
              >
                Delete activity entry?
              </h2>
            </div>
            <p className="text-[13px] text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
              This will permanently remove the activity record. This action
              cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setPendingDelete(null)}
                disabled={deleting}
                className="px-4 py-2 text-[13px] font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 rounded-[6px] hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 text-[13px] font-bold text-white bg-rose-500 hover:bg-rose-600 disabled:opacity-60 rounded-[6px] transition-colors flex items-center gap-2"
              >
                {deleting ? (
                  <>
                    <span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Deleting…
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Yes, delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
