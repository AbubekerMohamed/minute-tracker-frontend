import React, { useEffect, useState } from "react";
import { Clock, User, Calendar, CheckSquare, ChevronRight } from "lucide-react";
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
      } catch {
        setAuditLogs([]);
        setUsers([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getActivityIcon = (action: string) => {
    if (action.toLowerCase().includes("meeting")) return Calendar;
    if (action.toLowerCase().includes("action")) return CheckSquare;
    if (action.toLowerCase().includes("user")) return User;
    return Clock;
  };

  const isAdmin = Boolean((user as any)?.isSuperAdmin);
  const visibleLogs = auditLogs
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 8);

  if (loading) {
    return (
      <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">
           <h3 className="font-bold text-slate-800 dark:text-white uppercase text-[12px] tracking-widest">Recent Activity</h3>
        </div>
        <div className="p-4 space-y-4 animate-pulse">
           {[...Array(5)].map((_, i) => (
             <div key={i} className="h-8 bg-slate-100 dark:bg-slate-700 rounded w-full"></div>
           ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col h-full">
      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
        <h3 className="font-bold text-slate-800 dark:text-white uppercase text-[12px] tracking-widest">
          Activity Feed
        </h3>
        <button className="text-[11px] font-black text-[var(--color-primary)] uppercase hover:underline">Full Audit</button>
      </div>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {visibleLogs.length > 0 ? (
          <div className="divide-y divide-slate-50 dark:divide-slate-700/50">
            {visibleLogs.map((log) => {
              const logUser = users.find((u) => u.id === log.userId);
              const ActivityIcon = getActivityIcon(log.action);

              return (
                <div 
                  key={log.id} 
                  className="px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors cursor-pointer group flex items-start gap-3"
                >
                  <div className="mt-0.5 p-1.5 rounded-[4px] bg-slate-100 dark:bg-slate-700 text-slate-400 group-hover:bg-[var(--color-primary)]/10 group-hover:text-[var(--color-primary)] transition-colors">
                    <ActivityIcon className="h-3.5 w-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] text-slate-700 dark:text-slate-200 truncate">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {logUser?.name || "System"}
                        </span>
                        <span className="mx-1 text-slate-400 font-medium">{log.action}</span>
                      </p>
                      <span className="text-[11px] font-bold text-slate-400 whitespace-nowrap uppercase tracking-tighter">
                        {format(new Date(log.timestamp), "HH:mm")}
                      </span>
                    </div>
                    <p className="text-[12px] text-slate-400 truncate font-medium mt-0.5">
                      {format(new Date(log.timestamp), "MMM d, yyyy")} • Internal System
                    </p>
                  </div>
                  <ChevronRight className="h-3 w-3 text-slate-300 mt-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center">
            <Clock className="h-8 w-8 text-slate-200 mx-auto mb-2" />
            <p className="text-[13px] text-slate-500 font-medium">No recent signals detected.</p>
          </div>
        )}
      </div>

      <div className="p-3 border-t border-slate-50 dark:border-slate-700/50 bg-slate-50/30 dark:bg-slate-900/10">
         <button className="w-full py-1.5 text-[12px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors border border-slate-200 dark:border-slate-700 rounded-[4px] bg-[var(--theme-surface)] dark:bg-slate-800 shadow-sm">
            Load More Activity
         </button>
      </div>
    </div>
  );
};
