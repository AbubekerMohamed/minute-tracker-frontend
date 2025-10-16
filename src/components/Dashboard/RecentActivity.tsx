import React, { useEffect, useState } from "react";
import { Clock, User, Calendar, CheckSquare } from "lucide-react";
import { format } from "date-fns";
import { AuditLog, User as UserType } from "../../types";
import { authFetch } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";

export const RecentActivity: React.FC = () => {
  const { user } = useAuth();
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [users, setUsers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [logsRes, usersRes] = await Promise.all([
          authFetch("/api/audit-logs"),
          authFetch("/api/users"),
        ]);

        const logs = logsRes.ok ? await logsRes.json() : [];
        const usersData = usersRes.ok ? await usersRes.json() : [];

        setAuditLogs(Array.isArray(logs) ? logs : []);
        setUsers(Array.isArray(usersData) ? usersData : []);
      } catch (error) {
        console.error("Failed to fetch activity data:", error);
        setAuditLogs([]);
        setUsers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getActivityIcon = (action: string) => {
    if (action.includes("meeting")) return Calendar;
    if (action.includes("action")) return CheckSquare;
    if (action.includes("user")) return User;
    return Clock;
  };

  // Filter audit logs based on super-admin status; fall back if user-specific logs are absent
  const isAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );
  const myLogs = auditLogs.filter((log) => log.userId === user?.id);
  const visibleLogs = isAdmin
    ? auditLogs
    : myLogs.length > 0
    ? myLogs
    : auditLogs;

  // Normalize timestamp field (support createdAt/updatedAt fallback) and sort recent first
  const recentLogs = visibleLogs
    .map((log) => {
      const ts =
        (log as unknown as { timestamp?: string }).timestamp ||
        (log as unknown as { createdAt?: string }).createdAt ||
        (log as unknown as { updatedAt?: string }).updatedAt ||
        "";
      return { ...log, _ts: ts } as AuditLog & { _ts: string };
    })
    .sort((a, b) => new Date(b._ts).getTime() - new Date(a._ts).getTime())
    .slice(0, 5);

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Recent Activity
        </h3>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex items-start space-x-3 animate-pulse">
              <div className="bg-gray-200 p-2 rounded-lg w-8 h-8"></div>
              <div className="flex-1">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-4">
        {isAdmin ? "Recent Activity" : "My Recent Activity"}
      </h3>
      <div className="space-y-4">
        {recentLogs.length > 0 ? (
          recentLogs.map((log) => {
            const logUser = users.find((u) => u.id === log.userId);
            const ActivityIcon = getActivityIcon(log.action);

            return (
              <div key={log.id} className="flex items-start space-x-3">
                <div className="bg-blue-50 p-2 rounded-lg">
                  <ActivityIcon className="h-4 w-4 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900">
                    <span className="font-medium">
                      {logUser?.name || "Unknown User"}
                    </span>{" "}
                    {log.action}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {format(new Date(log.timestamp), "MMM d, yyyy at h:mm a")}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-8">
            <Clock className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-300">
              No recent activity
            </p>
          </div>
        )}
      </div>
      {recentLogs.length > 0 && (
        <button className="w-full mt-4 text-sm text-blue-600 hover:text-blue-700 font-medium">
          View all activity
        </button>
      )}
    </div>
  );
};
