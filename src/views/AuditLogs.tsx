import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { Clock, Filter, Download, RefreshCw } from "lucide-react";
import { ControlPanel } from "../components/Common/ControlPanel";
import { AuditLogTable, AuditLog } from "../components/Common/AuditLogTable";
import { authFetch } from "../services/api";
import PageLoader from "../components/Common/PageLoader";
import { Select as AntSelect, DatePicker, Button } from "antd";
import dayjs from "dayjs";

export default function AuditLogs() {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterAction, setFilterAction] = useState<string | undefined>();
  const [filterEntityType, setFilterEntityType] = useState<string | undefined>();
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);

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
      toast.error("Failed to load audit logs");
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
      ["Action", "Entity Type", "Entity Name", "User", "Timestamp"].join(","),
      ...logs.map(log => [
        log.action,
        log.entityType,
        log.entityName || "",
        log.userName,
        new Date(log.createdAt).toISOString(),
      ].join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Audit logs exported");
  };

  const actionOptions = [
    { value: "create", label: "Create" },
    { value: "update", label: "Update" },
    { value: "delete", label: "Delete" },
    { value: "login", label: "Login" },
    { value: "logout", label: "Logout" },
  ];

  const entityTypeOptions = [
    { value: "User", label: "User" },
    { value: "Group", label: "Group" },
    { value: "Meeting", label: "Meeting" },
    { value: "ActionItem", label: "Action Item" },
    { value: "Department", label: "Department" },
    { value: "Tag", label: "Tag" },
  ];

  if (loading) return <PageLoader />;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)] m-0 p-0 overflow-hidden">
      <ControlPanel
        title="Audit Logs"
        breadcrumbs={[{ label: "Administration" }, { label: "Audit Logs" }]}
      />

      <div className="p-4 overflow-hidden flex-1 flex flex-col">
        {/* Filters */}
        <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 p-4 mb-4">
          <div className="flex items-center gap-3">
            <Filter className="h-4 w-4 text-slate-400" />
            <span className="text-sm font-bold text-slate-700 dark:text-slate-200">Filters:</span>
            
            <AntSelect
              placeholder="Filter by action"
              value={filterAction}
              onChange={setFilterAction}
              allowClear
              options={actionOptions}
              className="w-40"
              size="small"
            />
            
            <AntSelect
              placeholder="Filter by entity"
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

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3 mb-4">
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Logs</span>
              <Clock className="h-4 w-4 text-slate-400" />
            </div>
            <div className="text-2xl font-bold text-slate-700 dark:text-slate-200 mt-1">{logs.length}</div>
          </div>
          
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Today</span>
              <Clock className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold text-slate-700 dark:text-slate-200 mt-1">
              {logs.filter(l => {
                const today = new Date();
                const logDate = new Date(l.createdAt);
                return logDate.toDateString() === today.toDateString();
              }).length}
            </div>
          </div>
          
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">This Week</span>
              <Clock className="h-4 w-4 text-blue-500" />
            </div>
            <div className="text-2xl font-bold text-slate-700 dark:text-slate-200 mt-1">
              {logs.filter(l => {
                const weekAgo = new Date();
                weekAgo.setDate(weekAgo.getDate() - 7);
                return new Date(l.createdAt) >= weekAgo;
              }).length}
            </div>
          </div>
          
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Unique Users</span>
              <Clock className="h-4 w-4 text-purple-500" />
            </div>
            <div className="text-2xl font-bold text-slate-700 dark:text-slate-200 mt-1">
              {new Set(logs.map(l => l.userId)).size}
            </div>
          </div>
        </div>

        {/* Logs Table */}
        <div className="flex-1 min-h-0 bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 overflow-hidden">
          <AuditLogTable logs={logs} />
        </div>
      </div>
    </div>
  );
}
