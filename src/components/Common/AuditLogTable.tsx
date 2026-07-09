import React from "react";
import { Clock, User, FileText, Settings, Shield, Trash2, Edit, Plus } from "lucide-react";

export interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  entityName?: string;
  userId: string;
  userName: string;
  changes?: { field: string; oldValue: any; newValue: any }[];
  ipAddress?: string;
  createdAt: string;
}

interface AuditLogTableProps {
  logs: AuditLog[];
  onLogClick?: (log: AuditLog) => void;
  className?: string;
}

const getActionIcon = (action: string) => {
  const actionLower = action.toLowerCase();
  if (actionLower.includes("create") || actionLower.includes("add")) {
    return <Plus className="h-4 w-4 text-emerald-500" />;
  }
  if (actionLower.includes("update") || actionLower.includes("edit") || actionLower.includes("modify")) {
    return <Edit className="h-4 w-4 text-blue-500" />;
  }
  if (actionLower.includes("delete") || actionLower.includes("remove")) {
    return <Trash2 className="h-4 w-4 text-rose-500" />;
  }
  if (actionLower.includes("login") || actionLower.includes("auth")) {
    return <Shield className="h-4 w-4 text-purple-500" />;
  }
  if (actionLower.includes("setting") || actionLower.includes("config")) {
    return <Settings className="h-4 w-4 text-amber-500" />;
  }
  return <FileText className="h-4 w-4 text-slate-500" />;
};

const getActionColor = (action: string) => {
  const actionLower = action.toLowerCase();
  if (actionLower.includes("create") || actionLower.includes("add")) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800";
  }
  if (actionLower.includes("update") || actionLower.includes("edit") || actionLower.includes("modify")) {
    return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800";
  }
  if (actionLower.includes("delete") || actionLower.includes("remove")) {
    return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800";
  }
  if (actionLower.includes("login") || actionLower.includes("auth")) {
    return "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800";
  }
  return "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700";
};

export const AuditLogTable: React.FC<AuditLogTableProps> = ({
  logs,
  onLogClick,
  className = "",
}) => {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (logs.length === 0) {
    return (
      <div className={`text-center py-12 ${className}`}>
        <Clock className="h-12 w-12 text-slate-300 mx-auto mb-3" />
        <p className="text-sm text-slate-400">No audit logs found</p>
      </div>
    );
  }

  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-700">
            <th className="px-4 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Action
            </th>
            <th className="px-4 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Entity
            </th>
            <th className="px-4 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              User
            </th>
            <th className="px-4 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Changes
            </th>
            <th className="px-4 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Timestamp
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {logs.map((log) => (
            <tr
              key={log.id}
              className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${
                onLogClick ? "cursor-pointer" : ""
              }`}
              onClick={() => onLogClick?.(log)}
            >
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  {getActionIcon(log.action)}
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    {log.action}
                  </span>
                </div>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    {log.entityType}
                  </span>
                  {log.entityName && (
                    <span className="text-xs text-slate-400">{log.entityName}</span>
                  )}
                </div>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[10px] font-bold text-slate-600 dark:text-slate-300">
                    {log.userName.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm text-slate-700 dark:text-slate-200">
                    {log.userName}
                  </span>
                </div>
              </td>
              <td className="px-4 py-3">
                {log.changes && log.changes.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {log.changes.slice(0, 3).map((change, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                      >
                        {change.field}
                      </span>
                    ))}
                    {log.changes.length > 3 && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        +{log.changes.length - 3}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">No changes</span>
                )}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock className="h-3 w-3" />
                  {formatDate(log.createdAt)}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
